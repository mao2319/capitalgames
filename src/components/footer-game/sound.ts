/**
 * Sonido del juego de naves, sintetizado con Web Audio (sin archivos): láser, explosiones, golpe a la nave,
 * fin de partida y el bajo descendente de cuatro notas de los arcades clásicos, que se acelera con el puntaje.
 *
 * Los navegadores bloquean el audio hasta que la persona interactúa: el contexto se crea y se activa en el
 * primer clic o toque (unlock). Antes de eso el juego es silencioso, y silenciar se recuerda entre visitas.
 */

const STORAGE_KEY = "cg-sound";
const VOLUME = 0.22;
// Bajo del arcade: cuatro notas que descienden y se repiten.
const BASS = [110, 103.83, 98, 92.5];

type AudioCtor = typeof AudioContext;

export function readMuted(): boolean {
  try { return localStorage.getItem(STORAGE_KEY) === "0"; } catch { return false; }
}

export class GameSound {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private muted: boolean;
  private ambientOn = false;
  private timer = 0;
  private beat = 0;
  private tempo = 0.85;

  constructor(muted = readMuted()) { this.muted = muted; }

  get isMuted() { return this.muted; }

  /** Crea o reanuda el contexto de audio. Llamar dentro de un gesto de la persona (clic o toque). */
  unlock() {
    if (!this.ctx) {
      const Ctor: AudioCtor | undefined = window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : VOLUME;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    try { localStorage.setItem(STORAGE_KEY, muted ? "0" : "1"); } catch { /* sin almacenamiento: no se recuerda */ }
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(muted ? 0 : VOLUME, this.ctx.currentTime, 0.02);
  }

  close() {
    this.stopAmbient();
    if (this.ctx) void this.ctx.close();
    this.ctx = null; this.master = null;
  }

  private ready() { return !!this.ctx && !!this.master && !this.muted && this.ctx.state === "running"; }

  private tone(from: number, to: number, dur: number, type: OscillatorType, vol: number, delay = 0) {
    if (!this.ready()) return;
    const ctx = this.ctx!, t = ctx.currentTime + delay;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(this.master!);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  private noise(dur: number, vol: number, cutFrom: number, cutTo: number) {
    if (!this.ready()) return;
    const ctx = this.ctx!, t = ctx.currentTime;
    const buffer = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * dur)), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buffer;
    const filter = ctx.createBiquadFilter(); filter.type = "lowpass";
    filter.frequency.setValueAtTime(cutFrom, t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, cutTo), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(g).connect(this.master!);
    src.start(t);
  }

  /** Disparo: el láser de onda cuadrada que cae de agudo a grave. */
  shoot() { this.tone(1150, 170, 0.12, "square", 0.22); }

  /** Impacto que no destruye (meteoro grande): un golpe seco. */
  tick() { this.tone(260, 120, 0.06, "square", 0.14); }

  /** Explosión: ruido con filtro que se cierra y un retumbo grave. `power` va de 0.3 (chica) a 1.4 (la nave). */
  explode(power = 1) {
    this.noise(0.22 + 0.4 * power, 0.5, 3400, 160);
    this.tone(150, 38, 0.18 + 0.3 * power, "sawtooth", 0.22 * Math.min(1, power));
  }

  /** La nave recibe un golpe. */
  hit() {
    this.explode(1.4);
    this.tone(480, 55, 0.55, "sawtooth", 0.26);
  }

  /** Fin de la partida: cuatro notas que descienden. */
  over() {
    [392, 330, 262, 196].forEach((f, i) => this.tone(f, f * 0.96, 0.24, "square", 0.22, i * 0.26));
  }

  // ---------------------------------------------------------------- ambiente
  /** Más rápido cuanto más alto el nivel (1 a 2): de un pulso cada 0,85 s a uno cada 0,32 s. */
  setLevel(level: number) { this.tempo = Math.max(0.32, 0.85 / Math.max(1, level * 1.35)); }

  startAmbient() {
    if (this.ambientOn) return;
    this.ambientOn = true;
    const step = () => {
      if (!this.ambientOn) return;
      this.tone(BASS[this.beat % BASS.length], BASS[this.beat % BASS.length] * 0.98, 0.11, "square", 0.2);
      this.beat += 1;
      this.timer = window.setTimeout(step, this.tempo * 1000);
    };
    step();
  }

  stopAmbient() {
    this.ambientOn = false;
    window.clearTimeout(this.timer);
  }
}
