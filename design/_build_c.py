import re
"""Genera home-concept-c.html: la versión B con un control de videojuegos como selector de producto."""
b = open('home-concept-b.html', encoding='utf-8').read()

# --- HTML: el selector de chips pasa a ser el control
b = b.replace('<div class="chips" role="group" aria-label="Productos" id="chips"></div>',
              '<div class="pad" id="pad" role="group" aria-label="Productos"></div>')

# --- CSS del control
css = r'''
/* ---------- control de videojuegos ---------- */
.stage{max-width:680px}
.pad{position:relative;z-index:3;max-width:440px;margin:-26px auto 0}
.pad svg{width:100%;height:auto;display:block;overflow:visible}
.gb{cursor:pointer;outline:none}
.gb .face{transition:transform .12s var(--ease)}
.gb.press .face,.gb:active .face{transform:translateY(2px)}
.gb .ring{fill:none;stroke:var(--paper);stroke-width:2.5;opacity:0;transition:opacity .2s}
.gb[aria-pressed=true] .ring{opacity:1}
.gb:focus-visible .ring{opacity:1;stroke:var(--sun);stroke-width:3}
.gb .lt{font-family:Unbounded,sans-serif;font-weight:700;font-size:12px;fill:#0a0e28;pointer-events:none}
.sg,.pip{fill:#19B5FF;opacity:.12}
.sg.on,.pip.on{opacity:1;filter:drop-shadow(0 0 2px rgba(25,181,255,1)) drop-shadow(0 0 5px rgba(0,112,209,.8))}
.pad-hint{margin-top:4px;text-align:center;font-size:.82rem;color:var(--paper-dim)}
'''
b = b.replace("/* ---------- servicios ---------- */", css + "\n/* ---------- servicios ---------- */", 1)

# --- JS: el control sustituye a los chips
i0 = b.index("function chips(){")
i1 = b.index("function loop(){")
pad_js = r'''function segs(x,y){
  const w=9,h=16,t=2.2,m=h/2;
  const R=[[x+1.2,y,w-2.4,t],[x+w-t,y+1.2,t,m-1.8],[x+w-t,y+m+.6,t,m-1.8],[x+1.2,y+h-t,w-2.4,t],[x,y+m+.6,t,m-1.8],[x,y+1.2,t,m-1.8],[x+1.2,y+m-t/2,w-2.4,t]];
  return `<g class="dg">${R.map(r=>`<rect class="sg" x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]}" rx=".8"/>`).join('')}</g>`;
}
function padSVG(){
  const c=i=>PRODS[i].c;
  const face=(i,x,y,l)=>`<g class="gb" data-i="${i}" role="button" tabindex="0" aria-label="${PRODS[i].name}" aria-pressed="${i===cur}"><title>${PRODS[i].name}</title><circle class="ring" cx="${x}" cy="${y}" r="19"/><g class="face"><circle cx="${x}" cy="${y+3}" r="14" fill="#05071a" opacity=".55"/><circle cx="${x}" cy="${y}" r="14" fill="${c(i)}"/><circle cx="${x}" cy="${y}" r="14" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1"/><text class="lt" x="${x}" y="${y+4.2}" text-anchor="middle">${l}</text></g></g>`;
  const dp=(d,x,y,w,h,aria)=>`<g class="gb dp" data-dir="${d}" role="button" tabindex="0" aria-label="${aria}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#0a0e28" stroke="#3a4180" stroke-width="1.2"/></g>`;
  const A=lang==='es'?['Anterior','Siguiente']:['Previous','Next'];
  return `<svg viewBox="0 0 440 215" aria-hidden="false">
    <rect x="62" y="26" width="86" height="16" rx="8" fill="#0d1233" stroke="#3a4180" stroke-width="1.2"/>
    <rect x="292" y="26" width="86" height="16" rx="8" fill="#0d1233" stroke="#3a4180" stroke-width="1.2"/>
    <path d="M112 46H328C392 46 424 88 416 140C410 180 382 198 354 182C332 170 322 152 300 152H140C118 152 108 170 86 182C58 198 30 180 24 140C16 88 48 46 112 46Z" fill="#151a45" stroke="#4a529a" stroke-width="1.6"/>
    <path d="M118 52H322" stroke="#fff" stroke-opacity=".08" stroke-width="3" stroke-linecap="round"/>
    <!-- cruceta: izquierda/arriba = anterior, derecha/abajo = siguiente -->
    <g transform="translate(0 0)">
      ${dp(-1,88,76,34,18,A[0])}${dp(1,88,116,34,18,A[1])}
      <rect x="78" y="94" width="54" height="22" rx="4" fill="#0a0e28" stroke="#3a4180" stroke-width="1.2" pointer-events="none"/>
      <rect x="94" y="78" width="22" height="54" rx="4" fill="#0a0e28" stroke="#3a4180" stroke-width="1.2" pointer-events="none"/>
      <path d="M96 105 l-7 0 M121 105 l7 0 M105 85 l0 -0 M105 126 l0 0" stroke="#7882d0" stroke-width="0" />
      <path d="M99 105 l6 -5 v10z M111 105 l-6 5 v-10z" fill="#7882d0" pointer-events="none"/>
    </g>
    <!-- START = Patria Milagro Game -->
    <g class="gb" data-i="0" role="button" tabindex="0" aria-label="${PRODS[0].name}" aria-pressed="${cur===0}"><title>${PRODS[0].name}</title>
      <rect class="ring" x="177" y="69" width="86" height="34" rx="17"/>
      <g class="face"><rect x="182" y="76" width="76" height="24" rx="12" fill="#05071a" opacity=".55"/><rect x="182" y="73" width="76" height="24" rx="12" fill="${c(0)}"/>
      <path d="M200 78.5l9 6.5-9 6.5z" fill="#fff"/><text class="lt" x="232" y="89" text-anchor="middle" style="fill:#fff;font-size:11px">START</text></g></g>
    <!-- marca -->
    <g transform="translate(211 50) scale(.15)" pointer-events="none"><path d="M92.7 30.6A44 44 0 1 0 104 60L64 60" fill="none" stroke="#F3EFE4" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/><circle cx="58" cy="60" r="13" fill="#FFB300"/><circle cx="92.7" cy="30.6" r="8" fill="#E5352B"/></g>

    <!-- pantalla LED: cuenta atrás hasta el siguiente producto -->
    <g id="led" pointer-events="none" aria-hidden="true">
      <rect x="188" y="111" width="64" height="33" rx="6" fill="#030813" stroke="#4a529a" stroke-width="1.4"/>
      <rect x="190.5" y="113.5" width="59" height="28" rx="4" fill="none" stroke="#000" stroke-opacity=".6"/>
      ${segs(207,116)}${segs(224,116)}
      ${[0,1,2,3,4].map(i=>`<circle class="pip" cx="${204+i*8}" cy="137.5" r="2"/>`).join('')}
    </g>
    <!-- palancas decorativas -->
    <circle cx="170" cy="132" r="12" fill="#0a0e28" stroke="#3a4180" stroke-width="1.2" pointer-events="none"/><circle cx="170" cy="132" r="6" fill="#1a2050" pointer-events="none"/>
    <circle cx="270" cy="132" r="12" fill="#0a0e28" stroke="#3a4180" stroke-width="1.2" pointer-events="none"/><circle cx="270" cy="132" r="6" fill="#1a2050" pointer-events="none"/>
    <!-- botones: X arriba, Y izquierda, A derecha, B abajo = productos 365 -->
    ${face(3,336,76,'X')}${face(4,306,104,'Y')}${face(1,366,104,'A')}${face(2,336,132,'B')}
  </svg>`;
}

const SEG={0:'abcdef',1:'bc',2:'abdeg',3:'abcdg',4:'bcfg',5:'acdfg',6:'acdefg',7:'abc',8:'abcdefg',9:'abcdfg','-':'g'};
let ledD=[],ledP=[];
function ledInit(){ ledD=[...document.querySelectorAll('#led .dg')]; ledP=[...document.querySelectorAll('#led .pip')]; }
function setDigit(el,ch){ const on=SEG[ch]||''; [...el.children].forEach((r,i)=>r.classList.toggle('on',on.includes('abcdefg'[i]))); }
// ms restantes hasta el siguiente producto; null = en pausa
function led(ms){
  if(!ledD.length)return;
  if(ms===null){ setDigit(ledD[0],'-'); setDigit(ledD[1],'-'); ledP.forEach(p=>p.classList.remove('on')); return }
  const n=Math.min(5,Math.max(0,Math.round(ms/1000)));   // 5,4,3,2,1,0: empieza con 5 puntos y se van apagando
  setDigit(ledD[0],0); setDigit(ledD[1],n);
  ledP.forEach((p,i)=>p.classList.toggle('on',i>=5-n));   // se apagan de izquierda a derecha
}
function pad(){
  const box=document.getElementById('pad'); box.innerHTML=padSVG()+`<p class="pad-hint">${lang==='es'?'Usa los botones o las flechas del teclado.':'Use the buttons or the arrow keys.'}</p>`;
  ledInit(); led(null);
  const press=g=>{g.classList.add('press');setTimeout(()=>g.classList.remove('press'),140)};
  box.querySelectorAll('.gb').forEach(g=>{
    const act=()=>{hold=true;press(g);
      if(g.dataset.dir)show((cur+Number(g.dataset.dir)+PRODS.length)%PRODS.length); else show(Number(g.dataset.i))};
    g.addEventListener('click',act);
    g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();act()}});
  });
}
document.getElementById('stage').addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();hold=true;
  const d=(e.key==='ArrowLeft'||e.key==='ArrowUp')?-1:1; show((cur+d+PRODS.length)%PRODS.length);
});
'''
b = b[:i0] + pad_js + b[i1:]

# show(): marcar el botón activo del control
b = b.replace("document.querySelectorAll('.chip').forEach((c,k)=>c.setAttribute('aria-pressed',k===i));",
              "document.querySelectorAll('.gb[data-i]').forEach(g=>g.setAttribute('aria-pressed',Number(g.dataset.i)===i));")
b = b.replace("chips(); setLang(lang);", "pad(); setLang(lang);")
# al cambiar de idioma hay que repintar el control (etiquetas y pista)
b = b.replace("  show(cur);\n}\ndocument.querySelectorAll('[data-lang]')", "  show(cur); if(document.getElementById('pad').firstChild)pad();\n}\ndocument.querySelectorAll('[data-lang]')", 1)

# --- rotación automática cada 5 s: el control "pulsa" el botón del producto que entra
b = b.replace("let lang='es', cur=0, timer=null, hold=false;", "let lang='es', cur=0, timer=null, hover=false, holdUntil=0;")
b = b.replace("hold=true;press(g);", "holdUntil=Date.now()+12000;press(g);")
b = b.replace("e.preventDefault();hold=true;", "e.preventDefault();holdUntil=Date.now()+12000;")
b = b.replace("addEventListener('mouseenter',()=>hold=true);", "addEventListener('mouseenter',()=>hover=true);")
b = b.replace("addEventListener('mouseleave',()=>hold=false);", "addEventListener('mouseleave',()=>hover=false);")
old_loop = "function loop(){ if(reduce)return; clearInterval(timer); timer=setInterval(()=>{ if(!hold&&!document.hidden) show((cur+1)%PRODS.length) },4200) }"
new_loop = """function pressAuto(i){
  const g=document.querySelector(`.gb[data-i="${i}"]`); if(!g)return;
  g.classList.add('press'); setTimeout(()=>g.classList.remove('press'),260);
}
let nextAt=0;
function tick(){
  const now=Date.now();
  if(reduce||hover||document.hidden||now<holdUntil){ nextAt=0; led(null); return }   // la persona manda: pausa al interactuar
  if(!nextAt) nextAt=now+5000;
  if(now>=nextAt){ const n=(cur+1)%PRODS.length; show(n); pressAuto(n); nextAt=now+5000; }
  led(nextAt-now);
}
function loop(){ clearInterval(timer); timer=setInterval(tick,100); }"""
assert old_loop in b
b = b.replace(old_loop, new_loop)

# --- sin sol: se quita el disco y la corona; el cielo gira alrededor del centro
a0 = b.index("  {  // sol: corona")
a1 = b.index("  buildSky();\n}", a0)
b = b[:a0] + b[a1:]
b = b.replace("S=mobile?{x:W*.96,y:H*1.02}:{x:W*.97,y:H*1.06};", "S={x:W*.5,y:H*.5};")
b = b.replace('  <svg id="sunsvg" aria-hidden="true"></svg>\n', '')
b = b.replace("const NS='http://www.w3.org/2000/svg', svg=document.getElementById('sunsvg'), hero=document.getElementById('inicio');", "const hero=document.getElementById('inicio');")
b = b.replace("function mk(tag,attrs,parent){const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);(parent||svg).appendChild(e);return e}\n", "")
b = b.replace("  svg.innerHTML=''; W=hero.clientWidth; H=hero.clientHeight; svg.setAttribute('viewBox',`0 0 ${W} ${H}`);\n  const mobile=W<860;\n  const sunR=mobile?W*.34:Math.min(W,H)*.3;\n", "  W=hero.clientWidth; H=hero.clientHeight;\n")
b = b.replace("function buildSun(){", "function buildHero(){").replace("buildSun", "buildHero")
# pausa al interactuar: el ritmo de 5 s se reinicia al terminar la pausa
b = b.replace("holdUntil=Date.now()+12000;", "userAct();")
b = b.replace("function pressAuto(i){", "function userAct(){holdUntil=Date.now()+12000;nextAt=0}\nfunction pressAuto(i){")

# --- acento azul neón en lugar de ámbar (el logo y los colores de cada producto no cambian)
assert "--sun:#FFB300; --sun-2:#FF6A13;" in b
b = b.replace("--sun:#FFB300; --sun-2:#FF6A13;", "--sun:#19B5FF; --sun-2:#0070D1;")
b = b.replace("/* ---------- servicios ---------- */", ".s-contact :focus-visible{outline-color:var(--deep)}\n/* ---------- servicios ---------- */", 1)

# --- tipografía: Inter en todo, como colombiagames.com (titulares 800, texto 400 a 700)
b = b.replace("family=Unbounded:wght@500;700&family=Figtree:wght@400;600;700", "family=Inter:wght@400;500;600;700;800")
b = b.replace("Unbounded", "Inter").replace("Figtree", "Inter")
b = b.replace("letter-spacing:-.035em", "letter-spacing:-.025em")
b = b.replace("h1,h2,h3,.disp{font-family:Inter,system-ui,sans-serif;font-weight:700;", "h1,h2,h3,.disp{font-family:Inter,system-ui,sans-serif;font-weight:800;")
b = b.replace(".hero h1{font-size:clamp(1.75rem,3.2vw,3.1rem);line-height:1.12}", ".hero h1{font-size:clamp(2rem,4.3vw,4rem);line-height:1.08}")

# --- Plataforma 365: sin planetas ni anillos; cada producto lleva la letra de su botón del control
for name, key in [("Ventas365 Market","A"),("Domicilios365","B"),("Negocios365 Sistema POS","X"),("Cotizador Seguros365","Y")]:
    b, n = re.subn(r'<span class="dot( ring)?"></span><div><b>' + re.escape(name), '<span class="key">%s</span><div><b>' % key + name, b)
    assert n == 1, name
b = b.replace("/* ---------- servicios ---------- */", """.s-365::before{display:none}
.prod .key{display:grid;margin:0;max-width:none;flex:none;width:clamp(38px,5vw,54px);aspect-ratio:1;border-radius:50%;background:var(--c);color:#0a0e28;display:grid;place-items:center;font-weight:800;font-size:clamp(1rem,2vw,1.35rem);box-shadow:0 3px 0 rgba(0,0,0,.5)}
/* ---------- servicios ---------- */""", 1)

# --- logo oficial: control NES (encabezado y marca dentro del control)
NES = '<rect x="8" y="20" width="144" height="60" rx="9" fill="#F3EFE4"/><rect x="17" y="29" width="126" height="42" rx="5" fill="#070A1F"/><rect x="29" y="44" width="28" height="12" rx="2.5" fill="#F3EFE4"/><rect x="37" y="36" width="12" height="28" rx="2.5" fill="#F3EFE4"/><rect x="68" y="55" width="14" height="5" rx="2.5" fill="#F3EFE4" opacity=".55"/><rect x="88" y="55" width="14" height="5" rx="2.5" fill="#F3EFE4" opacity=".55"/><circle cx="114" cy="53" r="8" fill="#E5352B"/><circle cx="133" cy="53" r="8" fill="#19B5FF"/>'
h0 = b.index('<a class="brand"'); h1 = b.index('</svg>', h0) + len('</svg>')
b = b[:h0] + '<a class="brand" href="#" aria-label="Capital Games Colombia">\n    <svg viewBox="0 0 160 100" aria-hidden="true">' + NES + '</svg>' + b[h1:]
b = b.replace(".brand svg{width:40px;height:40px}", ".brand svg{width:58px;height:36px}")
g0 = b.index('<g transform="translate(211 50) scale(.15)" pointer-events="none">'); g1 = b.index('</g>', g0) + 4
b = b[:g0] + '<g transform="translate(209 51) scale(.14)" pointer-events="none">' + NES + '</g>' + b[g1:]

b = b.replace("(versión B)", "(versión C: control)")
open('home-concept-c.html', 'w', encoding='utf-8').write(b)
print("ok", len(b))
