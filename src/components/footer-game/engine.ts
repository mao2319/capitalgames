/**
 * Motor del juego de naves del pie de página: una nave, meteoros y naves enemigas que caen al azar.
 * No usa librerías. Todo está en píxeles CSS; el lienzo se escala por la densidad de la pantalla.
 */

import type { GameSound } from "./sound";

type Vec = { x: number; y: number };
type Bullet = Vec & { vy: number };
type Meteor = Vec & { vx: number; vy: number; r: number; rot: number; vr: number; hp: number; shape: number[]; craters: [number, number, number][] };
type Enemy = Vec & { vx: number; vy: number; t: number; phase: number; r: number };
type Particle = Vec & { vx: number; vy: number; life: number; max: number; color: string; size: number };

export type GameLabels = { score: string; over: string; again: string };

const PAPER = "#F3EFE4";
const NEON = "#19B5FF";
const RED = "#E5352B";
const MAX_LIVES = 3;

const rand = (a: number, b: number) => a + Math.random() * (b - a);

export class SpaceGame {
  private ctx: CanvasRenderingContext2D;
  private w = 0;
  private h = 0;
  /** Espacio libre abajo (controles táctiles y texto del pie), donde la nave no debe ir. */
  private bottomPad = 0;
  private dpr = 1;
  private raf = 0;
  private last = 0;
  private running = false;

  private ship: Vec = { x: 0, y: 0 };
  private target: Vec | null = null;
  private moveDir: -1 | 0 | 1 = 0;
  /** Táctil: posición horizontal a la que el dedo lleva la nave (null si no hay dedo arrastrando). */
  private dragX: number | null = null;
  /** Hasta que el jugador arrastre por primera vez, se dibujan flechas que indican que la nave se puede mover. */
  private movedByTouch = false;
  private firing = false;
  private overLink = false;

  private bullets: Bullet[] = [];
  private meteors: Meteor[] = [];
  private enemies: Enemy[] = [];
  private parts: Particle[] = [];
  private stars: { x: number; y: number; s: number; v: number }[] = [];

  private cooldown = 0;
  private spawn = 0.8;
  private invuln = 0;
  private score = 0;
  private lives = MAX_LIVES;
  private over = false;
  private t = 0;

  constructor(private canvas: HTMLCanvasElement, private touch: boolean, private labels: GameLabels, private sound?: GameSound) {
    this.ctx = canvas.getContext("2d")!;
  }

  resize(w: number, h: number, bottomPad = 0) {
    this.bottomPad = bottomPad;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = w; this.h = h;
    this.canvas.width = Math.round(w * this.dpr); this.canvas.height = Math.round(h * this.dpr);
    this.stars = Array.from({ length: Math.round((w * h) / 4500) }, () => ({ x: rand(0, w), y: rand(0, h), s: rand(0.6, 1.8), v: rand(8, 40) }));
    if (!this.ship.x) this.ship = { x: w / 2, y: this.shipRestY() };
    if (this.touch) this.ship.y = this.shipRestY();
  }

  private shipRestY() { return this.touch ? Math.max(this.h * 0.3, this.h - this.bottomPad - 24) : this.h * 0.72; }

  setPointer(p: Vec | null) { this.target = p; }
  setMove(dir: -1 | 0 | 1) { this.moveDir = dir; }
  /** Posición horizontal actual de la nave (para arrastrarla con el dedo en relación a donde está). */
  get shipX() { return this.ship.x; }
  setDragX(x: number | null) { this.dragX = x; if (x !== null) this.movedByTouch = true; }
  setFiring(on: boolean) { this.firing = on; }
  setOverLink(v: boolean) { this.overLink = v; }

  /** Un disparo (clic). Si la partida terminó, reinicia. */
  fire() {
    if (this.over) { this.restart(); return; }
    if (this.cooldown > 0) return;
    this.cooldown = 0.14;
    this.bullets.push({ x: this.ship.x, y: this.ship.y - 18, vy: -640 });
    this.sound?.shoot();
  }

  restart() {
    this.bullets = []; this.meteors = []; this.enemies = []; this.parts = [];
    this.score = 0; this.lives = MAX_LIVES; this.over = false; this.invuln = 1.2; this.spawn = 0.8;
    this.sound?.startAmbient();
  }

  start() {
    if (this.running) return;
    this.running = true; this.last = 0;
    if (!this.over) this.sound?.startAmbient();
    this.raf = requestAnimationFrame(this.loop);
  }

  stop() {
    this.running = false;
    this.sound?.stopAmbient();
    cancelAnimationFrame(this.raf);
  }

  private loop = (now: number) => {
    if (!this.running) return;
    const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 0;
    this.last = now;
    this.update(dt);
    this.draw();
    this.raf = requestAnimationFrame(this.loop);
  };

  // ---------------------------------------------------------------- lógica
  private update(dt: number) {
    this.t += dt;
    for (const s of this.stars) { s.y += s.v * dt; if (s.y > this.h) { s.y = 0; s.x = rand(0, this.w); } }

    // La nave sigue al puntero (computador) o se mueve con los botones (táctil).
    const margin = 18;
    if (this.touch) {
      if (this.dragX !== null) {
        const k = 1 - Math.pow(0.00001, dt);
        this.ship.x += (Math.max(margin, Math.min(this.w - margin, this.dragX)) - this.ship.x) * k;
      } else {
        this.ship.x = Math.max(margin, Math.min(this.w - margin, this.ship.x + this.moveDir * 360 * dt));
      }
      this.ship.y = this.shipRestY();
    } else if (this.target) {
      const k = 1 - Math.pow(0.0005, dt);
      this.ship.x += (Math.max(margin, Math.min(this.w - margin, this.target.x)) - this.ship.x) * k;
      this.ship.y += (Math.max(this.h * 0.25, Math.min(this.h - margin, this.target.y)) - this.ship.y) * k;
    }

    this.cooldown = Math.max(0, this.cooldown - dt);
    this.invuln = Math.max(0, this.invuln - dt);
    if (this.firing && !this.over) this.fire();

    if (this.over) { this.stepParts(dt); return; }

    // Aparición al azar: más rápido a medida que sube el puntaje.
    const level = 1 + Math.min(this.score / 900, 1);
    this.sound?.setLevel(level);
    this.spawn -= dt;
    if (this.spawn <= 0) {
      this.spawn = rand(0.55, 1.25) / level;
      if (Math.random() < 0.68) this.addMeteor(level);
      else this.addEnemy(level);
    }

    for (const b of this.bullets) b.y += b.vy * dt;
    this.bullets = this.bullets.filter((b) => b.y > -20);

    for (const m of this.meteors) { m.x += m.vx * dt; m.y += m.vy * dt; m.rot += m.vr * dt; }
    for (const e of this.enemies) { e.t += dt; e.y += e.vy * dt; e.x += Math.sin(e.t * 2.2 + e.phase) * 70 * dt + e.vx * dt; }

    // Disparos contra meteoros y naves.
    for (const b of this.bullets) {
      for (const m of this.meteors) {
        if (m.hp > 0 && Math.hypot(b.x - m.x, b.y - m.y) < m.r + 3) {
          b.y = -100; m.hp -= 1;
          this.burst(b.x, b.y + 100, 4, "#9aa3d9");
          if (m.hp <= 0) { this.score += m.r > 22 ? 25 : 10; this.burst(m.x, m.y, Math.round(m.r), "#c9cee6"); this.sound?.explode(m.r / 32 + 0.2); }
          else this.sound?.tick();
        }
      }
      for (const e of this.enemies) {
        if (e.r > 0 && Math.hypot(b.x - e.x, b.y - e.y) < e.r + 3) {
          b.y = -100; e.r = 0; this.score += 50; this.burst(e.x, e.y, 22, RED); this.burst(e.x, e.y, 10, NEON); this.sound?.explode(0.9);
        }
      }
    }
    this.meteors = this.meteors.filter((m) => m.hp > 0 && m.y < this.h + 50 && m.x > -60 && m.x < this.w + 60);
    this.enemies = this.enemies.filter((e) => e.r > 0 && e.y < this.h + 40);

    // Choques con la nave.
    if (this.invuln <= 0) {
      const hit =
        this.meteors.find((m) => Math.hypot(this.ship.x - m.x, this.ship.y - m.y) < m.r + 10) ??
        this.enemies.find((e) => Math.hypot(this.ship.x - e.x, this.ship.y - e.y) < e.r + 10);
      if (hit) {
        this.lives -= 1; this.invuln = 1.6;
        this.burst(this.ship.x, this.ship.y, 26, "#ffb300"); this.burst(this.ship.x, this.ship.y, 14, PAPER);
        if ("hp" in hit) hit.hp = 0; else hit.r = 0;
        this.sound?.hit();
        if (this.lives <= 0) { this.over = true; this.sound?.stopAmbient(); this.sound?.over(); }
      }
    }
    this.stepParts(dt);
  }

  private stepParts(dt: number) {
    for (const p of this.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
    this.parts = this.parts.filter((p) => p.life > 0);
  }

  private burst(x: number, y: number, n: number, color: string) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2), v = rand(30, 190);
      this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.3, 0.8), max: 0.8, color, size: rand(1, 2.8) });
    }
  }

  private addMeteor(level: number) {
    const r = rand(11, 32);
    const n = 9;
    this.meteors.push({
      x: rand(30, this.w - 30), y: -r, vx: rand(-40, 40), vy: rand(70, 150) * level, r,
      rot: rand(0, 6.28), vr: rand(-1.6, 1.6), hp: r > 22 ? 2 : 1,
      shape: Array.from({ length: n }, () => rand(0.78, 1.12)),
      craters: Array.from({ length: 3 }, () => [rand(-0.5, 0.5), rand(-0.5, 0.5), rand(0.1, 0.22)] as [number, number, number]),
    });
  }

  private addEnemy(level: number) {
    this.enemies.push({ x: rand(40, this.w - 40), y: -20, vx: rand(-25, 25), vy: rand(55, 95) * level, t: 0, phase: rand(0, 6.28), r: 16 });
  }

  // ---------------------------------------------------------------- dibujo
  private draw() {
    const c = this.ctx;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.clearRect(0, 0, this.w, this.h);

    c.fillStyle = "rgba(243,239,228,0.75)";
    for (const s of this.stars) c.fillRect(s.x, s.y, s.s, s.s);

    for (const m of this.meteors) this.drawMeteor(m);
    for (const e of this.enemies) this.drawEnemy(e);

    c.shadowColor = NEON; c.shadowBlur = 8; c.strokeStyle = NEON; c.lineWidth = 2.4; c.lineCap = "round";
    for (const b of this.bullets) { c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x, b.y + 12); c.stroke(); }
    c.shadowBlur = 0;

    for (const p of this.parts) { c.globalAlpha = Math.max(0, p.life / p.max); c.fillStyle = p.color; c.fillRect(p.x, p.y, p.size, p.size); }
    c.globalAlpha = 1;

    if (!this.over && !(this.invuln > 0 && Math.floor(this.t * 12) % 2 === 0)) this.drawShip(this.ship.x, this.ship.y, this.overLink ? 0.35 : 1);

    if (this.touch && !this.movedByTouch && !this.over) this.drawSwipeHint();

    this.drawHud();
  }

  /** Dos flechas que laten a los lados de la nave: invitan a deslizar el dedo para moverla. */
  private drawSwipeHint() {
    const c = this.ctx;
    const pulse = (Math.sin(this.t * 4) + 1) / 2;
    const gap = 40 + pulse * 10, x = this.ship.x, y = this.ship.y - 2;
    c.save();
    c.globalAlpha = 0.45 + pulse * 0.5; c.strokeStyle = NEON; c.lineWidth = 3; c.lineCap = "round"; c.lineJoin = "round";
    c.shadowColor = NEON; c.shadowBlur = 8;
    for (const dir of [-1, 1]) {
      const ax = x + dir * gap;
      c.beginPath(); c.moveTo(ax - dir * 6, y - 11); c.lineTo(ax + dir * 6, y); c.lineTo(ax - dir * 6, y + 11); c.stroke();
      c.beginPath(); c.moveTo(ax - dir * 18, y - 11); c.lineTo(ax - dir * 6, y); c.lineTo(ax - dir * 18, y + 11); c.stroke();
    }
    c.restore();
  }

  private drawShip(x: number, y: number, alpha: number, scale = 1) {
    const c = this.ctx;
    c.save(); c.translate(x, y); c.scale(scale, scale); c.globalAlpha = alpha;
    const flame = 7 + Math.sin(this.t * 40) * 3;
    c.fillStyle = "#ff9a3c"; c.beginPath(); c.moveTo(-4, 8); c.lineTo(0, 8 + flame); c.lineTo(4, 8); c.closePath(); c.fill();
    c.fillStyle = PAPER; c.beginPath(); c.moveTo(0, -17); c.lineTo(13, 12); c.lineTo(0, 6); c.lineTo(-13, 12); c.closePath(); c.fill();
    c.fillStyle = RED; c.beginPath(); c.moveTo(-13, 12); c.lineTo(-8, 4); c.lineTo(-5, 10); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(13, 12); c.lineTo(8, 4); c.lineTo(5, 10); c.closePath(); c.fill();
    c.fillStyle = NEON; c.beginPath(); c.arc(0, -2, 3.6, 0, 6.28); c.fill();
    c.restore();
  }

  private drawMeteor(m: Meteor) {
    const c = this.ctx;
    c.save(); c.translate(m.x, m.y); c.rotate(m.rot);
    c.beginPath();
    m.shape.forEach((k, i) => {
      const a = (i / m.shape.length) * 6.283;
      const px = Math.cos(a) * m.r * k, py = Math.sin(a) * m.r * k;
      if (i) c.lineTo(px, py); else c.moveTo(px, py);
    });
    c.closePath(); c.fillStyle = "#4a5080"; c.fill(); c.lineWidth = 1.6; c.strokeStyle = "#8b92c8"; c.stroke();
    c.fillStyle = "rgba(10,14,40,0.45)";
    for (const [cx, cy, cr] of m.craters) { c.beginPath(); c.arc(cx * m.r, cy * m.r, cr * m.r, 0, 6.28); c.fill(); }
    c.restore();
  }

  private drawEnemy(e: Enemy) {
    const c = this.ctx;
    c.save(); c.translate(e.x, e.y);
    c.fillStyle = RED; c.beginPath(); c.ellipse(0, 3, 17, 7, 0, 0, 6.28); c.fill();
    c.fillStyle = NEON; c.beginPath(); c.arc(0, -1, 7, Math.PI, 0); c.fill();
    c.fillStyle = PAPER;
    for (const dx of [-9, 0, 9]) { c.beginPath(); c.arc(dx, 4, 1.8, 0, 6.28); c.fill(); }
    c.restore();
  }

  private drawHud() {
    const c = this.ctx;
    c.font = "700 14px Inter, system-ui, sans-serif"; c.textBaseline = "top";
    c.fillStyle = PAPER; c.textAlign = "right";
    c.fillText(`${this.labels.score}: ${this.score}`, this.w - 14, 14);
    for (let i = 0; i < this.lives; i++) this.drawShip(24 + i * 26, 28, 0.9, 0.7);
    if (this.over) {
      c.textAlign = "center"; c.font = "800 22px Inter, system-ui, sans-serif";
      c.fillText(this.labels.over, this.w / 2, this.h * 0.34);
      c.font = "600 14px Inter, system-ui, sans-serif"; c.fillStyle = "#c9cee6";
      c.fillText(this.labels.again, this.w / 2, this.h * 0.34 + 34);
    }
  }
}
