"""Genera home-concept-b.html (sin planetas) a partir del concepto A: reutiliza secciones, diccionarios y el sol."""
import re

a = open('home-concept.html', encoding='utf-8').read()

# --- piezas reutilizadas de A
T = a[a.index("const T={"):a.index("let lang='es'")]
SUN = a[a.index("  {  // sol: corona"):a.index("  PLANETS.forEach(p=>{", a.index("  {  // sol: corona"))]

SUN = SUN.replace("  planetDefs();\n", "")

# --- CSS: quitar el bloque del hero de A y poner el de B
css_a0 = a.index("/* ---------- hero ---------- */")
css_a1 = a.index("/* ---------- servicios ---------- */")
css_hero = r'''/* ---------- hero (versión B: pantallas de producto) ---------- */
.hero{position:relative;min-height:100svh;background:var(--space);overflow:hidden;isolation:isolate;display:flex;align-items:center}
#sky,#sunsvg{position:absolute;inset:0;width:100%;height:100%;display:block}
.hero-in{position:relative;z-index:2;width:100%;max-width:1680px;margin:0 auto;padding:clamp(104px,14vh,140px) var(--gutter) clamp(56px,8vh,90px);display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr);gap:clamp(28px,5vw,80px);align-items:center}
.hero h1{font-size:clamp(1.75rem,3.2vw,3.1rem);line-height:1.12}
.hero h1 em{font-style:normal;color:var(--sun)}
.hero-copy p{margin-top:22px;max-width:44ch;font-size:clamp(1rem,1.4vw,1.15rem);line-height:1.6;color:var(--paper-dim)}
.cta{display:flex;flex-wrap:wrap;gap:12px;margin-top:28px}
.btn{display:inline-flex;align-items:center;gap:10px;padding:14px 22px;border-radius:99px;font-weight:700;text-decoration:none;font-size:1rem;transition:transform .25s var(--ease),background .2s;min-height:48px}
.btn:active{transform:scale(.97)}
.btn.sun{background:var(--sun);color:var(--deep)}
.btn.sun:hover{background:#fff}
.btn.line{border:2px solid var(--paper)}
.btn.line:hover{background:var(--paper);color:var(--deep)}

.stage{position:relative;--c:var(--sun)}
.laptop{position:relative;background:#0a0e28;border-radius:14px 14px 6px 6px;padding:10px 10px 0;box-shadow:0 40px 80px -30px rgba(0,0,0,.8),0 0 0 1px rgba(243,239,228,.14)}
.laptop .scr{aspect-ratio:16/10;border-radius:6px;overflow:hidden;background:#fff;position:relative}
.laptop .base{height:12px;margin:0 -10px;background:linear-gradient(#161b40,#0a0e28);border-radius:0 0 14px 14px}
.devs{position:relative;margin-bottom:clamp(30px,4vw,48px)}
.phone{position:absolute;left:-7%;bottom:-9%;width:25%;background:#0a0e28;border-radius:20px;padding:6px;box-shadow:0 30px 60px -20px rgba(0,0,0,.85),0 0 0 1px rgba(243,239,228,.18)}
.phone .scr{aspect-ratio:9/18;border-radius:15px;overflow:hidden;background:#fff}
.scr svg{display:block;width:100%;height:100%}
.sample{position:absolute;right:10px;bottom:10px;font-size:11px;font-weight:600;padding:4px 9px;border-radius:99px;background:rgba(7,10,31,.85);color:var(--paper-dim)}
.cap{margin-top:0;display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 14px;min-height:3.2em}
.cap b{font-family:Unbounded,sans-serif;font-weight:700;font-size:1.15rem;letter-spacing:-.03em;display:flex;align-items:center;gap:10px}
.cap b::before{content:"";width:14px;height:14px;border-radius:50%;background:var(--c);flex:none}
.cap span{color:var(--paper-dim)}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.chip{all:unset;cursor:pointer;padding:9px 14px;min-height:40px;border-radius:99px;border:1.5px solid rgba(243,239,228,.28);font-weight:600;font-size:.88rem;display:inline-flex;align-items:center;gap:8px;transition:background .2s,border-color .2s}
.chip i{width:10px;height:10px;border-radius:50%;background:var(--cc)}
.chip:hover{border-color:var(--paper)}
.chip[aria-pressed=true]{background:var(--paper);color:var(--deep);border-color:var(--paper)}
.fade{animation:swap .5s var(--ease)}
@keyframes swap{from{opacity:.0;transform:translateY(6px)}to{opacity:1;transform:none}}
@media(max-width:860px){
  .hero{align-items:flex-start}
  .hero-in{grid-template-columns:1fr;gap:40px;padding-top:104px}
  .phone{left:auto;right:-2%;bottom:-8%;width:26%}
  .stage{margin:0 2% 24px 0}
}

'''
b = a[:css_a0] + css_hero + a[css_a1:]
# quitar estilos que ya no existen (tip, hint, planet) para no arrastrar código muerto
b = re.sub(r"\.tip\{.*?\n\.hint\{[^\n]*\n", "", b, flags=re.S)
b = re.sub(r"\.planet-g[^\n]*\n", "", b)
b = re.sub(r"\.halo\{[^\n]*\n", "", b)
b = re.sub(r"@keyframes breathe\{[^\n]*\n\.corona\{[^\n]*\n", "@keyframes breathe{0%,100%{opacity:.85}50%{opacity:1}}\n.corona{animation:breathe 7s ease-in-out infinite}\n", b)
b = b.replace("  .hero{min-height:1240px}\n  .planet-g text{display:none}.planet-g.on text{display:block}", "  .hero-in{grid-template-columns:1fr;padding-top:104px}\n  .phone{left:auto;right:-3%;bottom:-8%;width:27%}\n  .stage{margin:0 4% 24px 2%}")
b = b.replace("  .hint{bottom:16px}\n", "")

# --- HTML del hero
h0 = b.index("<!-- ================= HERO ================= -->")
h1 = b.index("<!-- ================= SERVICIOS")
hero_html = '''<!-- ================= HERO ================= -->
<section class="hero" id="inicio" aria-labelledby="h1">
  <canvas id="sky" aria-hidden="true"></canvas>
  <svg id="sunsvg" aria-hidden="true"></svg>
  <div class="hero-in">
    <div class="hero-copy">
      <h1 id="h1" data-i18n-html="hero.h1">Hacemos juegos.<br><em>Y software que mantiene tu negocio en órbita.</em></h1>
      <p data-i18n="hero.p">Estudio de Bogotá, Colombia.</p>
      <div class="cta">
        <a class="btn sun" href="https://wa.me/573016226348" data-i18n="cta.wa">Escríbenos por WhatsApp</a>
        <a class="btn line" href="#productos" data-i18n="cta.explore">Ver los productos</a>
      </div>
    </div>
    <div class="stage" id="stage">
      <div class="devs">
      <div class="laptop"><div class="scr" id="scrL"></div><span class="sample" data-i18n="sample">Vista de ejemplo · captura real pendiente</span><div class="base"></div></div>
      <div class="phone" aria-hidden="true"><div class="scr" id="scrP"></div></div>
      </div>
      <div class="cap" aria-live="polite"><b id="cap-name"></b><span id="cap-tag"></span></div>
      <div class="chips" role="group" aria-label="Productos" id="chips"></div>
    </div>
  </div>
</section>

'''
b = b[:h0] + hero_html + b[h1:]

# --- JS completo de B
s0 = b.index("<script>")
s1 = b.index("</script>", s0)
js = r'''<script>
document.documentElement.classList.add('js');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

const PRODS=[
  {id:'patria', name:'Patria Milagro Game',  c:'#E5352B', cat:{es:'Juegos y entretenimiento',en:'Games & entertainment'}, tag:{es:'Nuestro juego propio.',en:'Our own game.'}},
  {id:'ventas', name:'Ventas365 Market',     c:'#D9924A', cat:{es:'Comercio',en:'Commerce'}, tag:{es:'Tienda y mercado en línea para vender.',en:'Online store and marketplace to sell.'}},
  {id:'dom',    name:'Domicilios365',        c:'#E6C98A', cat:{es:'Comercio',en:'Commerce'}, tag:{es:'Pedidos y entregas a domicilio.',en:'Orders and home delivery.'}},
  {id:'pos',    name:'Negocios365 POS',      c:'#8AD7DC', cat:{es:'Gestión',en:'Management'}, tag:{es:'Punto de venta para tu negocio.',en:'Point of sale for your business.'}},
  {id:'seg',    name:'Cotizador Seguros365', c:'#4A78E8', cat:{es:'Seguros',en:'Insurance'}, tag:{es:'Cotiza seguros desde un solo lugar.',en:'Get insurance quotes in one place.'}}
];

__TBLOCK__
T.es.sample='Vista de ejemplo · captura real pendiente'; T.en.sample='Sample view · real screenshot pending';

let lang='es', cur=0, timer=null, hold=false;
try{lang=localStorage.getItem('cg-lang')||((navigator.language||'es').slice(0,2)==='en'?'en':'es')}catch(e){lang='es'}

/* ---------- pantallas de ejemplo (sintéticas, sin datos reales) ---------- */
const INK='#1b2040', SOFT='#e8eaf4', MID='#c5c9de';
function frame(c,body,w,h,side){
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice">
    <rect width="${w}" height="${h}" fill="#f6f7fb"/>
    <rect width="${w}" height="${side?10:9}" fill="${INK}"/><circle cx="6" cy="${side?5:4.5}" r="2" fill="${c}"/><rect x="12" y="${side?3.6:3.3}" width="26" height="2.6" rx="1.3" fill="#fff" opacity=".7"/>
    ${body}</svg>`;
}
const SCR={
  ventas:c=>frame(c,[0,1,2].map(i=>[0,1].map(j=>`<g transform="translate(${8+i*50} ${18+j*40})"><rect width="44" height="34" rx="3" fill="#fff" stroke="${MID}" stroke-width=".6"/><rect x="4" y="4" width="36" height="16" rx="2" fill="${i==1&&j==0?c:SOFT}"/><rect x="4" y="24" width="24" height="2.4" rx="1.2" fill="${INK}"/><rect x="4" y="28.5" width="14" height="2" rx="1" fill="${MID}"/></g>`).join('')).join('')+`<rect x="8" y="96" width="30" height="8" rx="4" fill="${c}"/>`,160,100,1),
  dom:c=>frame(c,[0,1,2,3].map(i=>`<g transform="translate(6 ${16+i*20})"><rect width="64" height="17" rx="3" fill="#fff" stroke="${MID}" stroke-width=".6"/><circle cx="9" cy="8.5" r="4.5" fill="${i==0?c:SOFT}"/><rect x="18" y="5" width="30" height="2.4" rx="1.2" fill="${INK}"/><rect x="18" y="10" width="20" height="2" rx="1" fill="${MID}"/></g>`).join('')+`<rect x="76" y="16" width="78" height="78" rx="4" fill="${SOFT}"/><path d="M84 84 L104 60 L124 66 L144 30" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="144" cy="30" r="4.5" fill="${INK}"/><circle cx="84" cy="84" r="3.5" fill="${c}"/>`,160,100,1),
  pos:c=>frame(c,[0,1,2,3].map(i=>[0,1,2].map(j=>`<rect x="${6+i*28}" y="${16+j*26}" width="24" height="22" rx="3" fill="${(i+j)%5==2?c:'#fff'}" stroke="${MID}" stroke-width=".6"/>`).join('')).join('')+`<rect x="122" y="14" width="34" height="84" rx="3" fill="#fff" stroke="${MID}" stroke-width=".6"/>`+[0,1,2,3,4].map(i=>`<rect x="127" y="${20+i*8}" width="${i%2?18:24}" height="2.4" rx="1.2" fill="${MID}"/>`).join('')+`<rect x="127" y="84" width="24" height="9" rx="4.5" fill="${c}"/>`,160,100,1),
  seg:c=>frame(c,`<line x1="30" y1="24" x2="130" y2="24" stroke="${MID}" stroke-width="1.4"/>`+[30,80,130].map((x,i)=>`<circle cx="${x}" cy="24" r="5" fill="${i==0?c:'#fff'}" stroke="${i==0?c:MID}" stroke-width="1"/>`).join('')+[0,1,2].map(i=>`<rect x="30" y="${38+i*17}" width="100" height="11" rx="3" fill="#fff" stroke="${MID}" stroke-width=".6"/>`).join('')+`<rect x="30" y="92" width="34" height="8" rx="4" fill="${c}"/>`,160,100,1),
  patria:c=>`<svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice"><rect width="160" height="100" fill="#0b1030"/>${[[12,14],[40,28],[70,10],[98,22],[128,12],[148,30],[24,44],[112,40]].map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="1.1" fill="#fff" opacity=".8"/>`).join('')}<circle cx="124" cy="26" r="11" fill="#FFB300"/><path d="M0 78 Q30 66 60 76 T120 74 T160 70 V100 H0Z" fill="#1a2250"/><path d="M0 88 Q40 80 80 88 T160 84 V100 H0Z" fill="#10163b"/><rect x="38" y="52" width="9" height="22" rx="2" fill="${c}"/><circle cx="42.5" cy="48" r="5" fill="#F3EFE4"/><rect x="8" y="8" width="44" height="5" rx="2.5" fill="#fff" opacity=".18"/><rect x="8" y="8" width="30" height="5" rx="2.5" fill="${c}"/></svg>`
};
const PH={
  ventas:c=>frame(c,[0,1].map(i=>[0,1].map(j=>`<g transform="translate(${6+j*26} ${16+i*40})"><rect width="22" height="34" rx="3" fill="#fff" stroke="${MID}" stroke-width=".6"/><rect x="3" y="3" width="16" height="16" rx="2" fill="${i==0&&j==1?c:SOFT}"/><rect x="3" y="23" width="12" height="2.2" rx="1" fill="${INK}"/></g>`).join('')).join(''),60,120),
  dom:c=>frame(c,`<rect x="5" y="14" width="50" height="40" rx="3" fill="${SOFT}"/><path d="M10 48 L26 32 L40 36 L50 20" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"/>`+[0,1].map(i=>`<rect x="5" y="${60+i*22}" width="50" height="18" rx="3" fill="#fff" stroke="${MID}" stroke-width=".6"/>`).join(''),60,120),
  pos:c=>frame(c,[0,1].map(i=>[0,1].map(j=>`<rect x="${5+j*26}" y="${14+i*24}" width="24" height="21" rx="3" fill="${(i+j)==1?c:'#fff'}" stroke="${MID}" stroke-width=".6"/>`).join('')).join('')+`<rect x="5" y="66" width="50" height="34" rx="3" fill="#fff" stroke="${MID}" stroke-width=".6"/><rect x="9" y="88" width="42" height="8" rx="4" fill="${c}"/>`,60,120),
  seg:c=>frame(c,[0,1,2].map(i=>`<rect x="6" y="${16+i*20}" width="48" height="14" rx="3" fill="#fff" stroke="${MID}" stroke-width=".6"/>`).join('')+`<rect x="6" y="84" width="48" height="10" rx="5" fill="${c}"/>`,60,120),
  patria:c=>`<svg viewBox="0 0 60 120" preserveAspectRatio="xMidYMid slice"><rect width="60" height="120" fill="#0b1030"/><circle cx="46" cy="22" r="8" fill="#FFB300"/>${[[10,12],[24,30],[40,50],[14,60],[50,70]].map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="1" fill="#fff" opacity=".8"/>`).join('')}<path d="M0 96 Q20 88 40 94 T60 92 V120 H0Z" fill="#1a2250"/><rect x="22" y="68" width="9" height="22" rx="2" fill="${c}"/><circle cx="26.5" cy="64" r="5" fill="#F3EFE4"/></svg>`
};

function show(i){
  cur=i; const p=PRODS[i];
  const st=document.getElementById('stage'); st.style.setProperty('--c',p.c);
  const L=document.getElementById('scrL'), P=document.getElementById('scrP');
  L.innerHTML=SCR[p.id](p.c); P.innerHTML=PH[p.id](p.c);
  for(const n of [L,P]){n.classList.remove('fade');void n.offsetWidth;n.classList.add('fade')}
  document.getElementById('cap-name').textContent=p.name;
  document.getElementById('cap-tag').textContent=p.cat[lang]+' · '+p.tag[lang];
  document.querySelectorAll('.chip').forEach((c,k)=>c.setAttribute('aria-pressed',k===i));
}
function chips(){
  const box=document.getElementById('chips'); box.innerHTML='';
  PRODS.forEach((p,i)=>{const b=document.createElement('button');b.className='chip';b.type='button';b.style.setProperty('--cc',p.c);
    b.innerHTML=`<i></i>${p.name}`;b.setAttribute('aria-pressed',i===cur);
    b.onclick=()=>{hold=true;show(i)}; b.onfocus=()=>{hold=true}; box.appendChild(b)});
}
function loop(){ if(reduce)return; clearInterval(timer); timer=setInterval(()=>{ if(!hold&&!document.hidden) show((cur+1)%PRODS.length) },4200) }
document.getElementById('stage').addEventListener('mouseenter',()=>hold=true);
document.getElementById('stage').addEventListener('mouseleave',()=>hold=false);

function setLang(l){
  lang=l; document.documentElement.lang=l;
  document.querySelectorAll('[data-i18n]').forEach(n=>{const v=T[l][n.dataset.i18n]; if(v) n.textContent=v});
  document.getElementById('h1').innerHTML=H1[l];
  document.querySelectorAll('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lang===l));
  try{localStorage.setItem('cg-lang',l)}catch(e){}
  show(cur);
}
document.querySelectorAll('[data-lang]').forEach(b=>b.onclick=()=>setLang(b.dataset.lang));

/* ---------- menú móvil, cabecera y reveal ---------- */
const burger=document.getElementById('burger'), sheet=document.getElementById('sheet');
function menu(open){burger.setAttribute('aria-expanded',open);sheet.classList.toggle('open',open);sheet.setAttribute('aria-hidden',!open);document.body.style.overflow=open?'hidden':''}
burger.onclick=()=>menu(burger.getAttribute('aria-expanded')!=='true');
sheet.querySelectorAll('a').forEach(a=>a.onclick=()=>menu(false));
addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
const top_=document.getElementById('top');
addEventListener('scroll',()=>top_.classList.toggle('solid',scrollY>40),{passive:true});
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.15});
document.querySelectorAll('.rv').forEach(n=>io.observe(n));

/* ---------- sol y cielo ---------- */
const NS='http://www.w3.org/2000/svg', svg=document.getElementById('sunsvg'), hero=document.getElementById('inicio');
let W,H,S;
function mk(tag,attrs,parent){const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);(parent||svg).appendChild(e);return e}
function buildSun(){
  svg.innerHTML=''; W=hero.clientWidth; H=hero.clientHeight; svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
  const mobile=W<860;
  const sunR=mobile?W*.34:Math.min(W,H)*.3;
  S=mobile?{x:W*.96,y:H*1.02}:{x:W*.97,y:H*1.06};
__SUN__
  buildSky();
}
__SKY__
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(buildSun,150)});
chips(); setLang(lang); buildSun(); loop();
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(buildSun);
</script>'''

# --- bloque del cielo de A (canvas)
sky_start = a.index("/* ---------- cielo: centelleo atmosférico ---------- */")
sky_end = a.index("let raf=0;", sky_start)
SKY = a[sky_start:sky_end]
SKY = SKY.replace("const sky=document.getElementById('sky')", "const sky=document.getElementById('sky')")
js = js.replace("__TBLOCK__", T).replace("__SUN__", SUN).replace("__SKY__", SKY)
b = b[:s0] + js + b[s1 + len("</script>"):]
b = b.replace("<title>Capital Games Colombia: concepto del home</title>", "<title>Capital Games Colombia: concepto del home (versión B)</title>")
open('home-concept-b.html', 'w', encoding='utf-8').write(b)
print("ok", len(b))
