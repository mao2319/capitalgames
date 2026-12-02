# Capital Games Colombia: plan del sitio web

Estado: borrador v1 para aprobación. Fecha: 2026-10-27.

## 1. Resumen

Sitio bilingüe (ES/EN) de Capital Games Colombia, estudio de Bogotá que hace juegos y software a la medida. Tiene una web pública orientada a SEO y a agentes de IA, y un panel `/admin` con un módulo de gestión por cada componente del sitio.

**Concepto creativo: "El sistema solar de Capital Games".**
Capital Games es el Sol. Cada línea de productos es un planeta en su órbita. Los servicios son las rutas que unen los planetas. Bogotá es el punto de lanzamiento, marcado sobre la Tierra. El home es un mapa orbital que se puede explorar, no una cuadrícula de tarjetas.

### Supuestos (corrígeme si alguno está mal)
- WhatsApp: `+57 301 622 6348` (enlace `wa.me/573016226348`).
- "Ventas365" y "Market de ventas en línea" son un solo producto: **Ventas365 Market**. Son 5 productos en total.
- Dominio: pendiente. El plan asume `capitalgames.co` o similar.
- Contenido legal (privacidad y términos) lo redactamos nosotros como plantilla. Debe revisarlo un abogado.

## 2. Stack y decisión clave

| Capa | Tecnología | Nota |
| --- | --- | --- |
| Frontend | **React + TypeScript con Next.js (App Router)** | Next.js es React. Se elige sobre un SPA con Vite porque el SEO y la lectura por agentes de IA necesitan HTML renderizado en servidor (SSG/ISR). |
| i18n | `next-intl`, rutas `/es/...` y `/en/...` | `hreflang`, selector de idioma y detección por navegador. |
| Datos y auth | **Supabase** (Postgres, Auth, Storage, RLS) | Auth solo para el admin. El público lee contenido publicado. |
| Correo | **Resend** | Dominio verificado con SPF, DKIM y DMARC. Correo al equipo y confirmación al visitante. |
| Hosting | **Vercel** | Previews por rama, ISR con revalidación desde el admin. |
| Animación | CSS y SVG, con `three.js` o `@react-three/fiber` solo en el hero | Carga diferida y fallback estático. |
| Validación | Zod + React Hook Form | Mismos esquemas en cliente y servidor. |
| Pruebas | Vitest + Playwright | |

**Decisión que necesito de ti:** si prefieres Vite puro (SPA), el SEO queda más débil y habría que prerenderizar. Recomiendo Next.js.

## 3. Arquitectura de información (categorización)

```
Capital Games Colombia (el Sol)
├── Juegos y entretenimiento
│   ├── Patria Milagro Game          (producto)
│   ├── Desarrollo de juegos         (servicio)
│   └── Juegos para empresas         (servicio)
├── Software a la medida             (servicio)
├── Apps móviles
│   ├── Aplicaciones para Apple      (servicio)
│   └── Aplicaciones para Android    (servicio)
└── Plataforma 365 (productos de software)
    ├── Comercio:  Ventas365 Market, Domicilios365
    ├── Gestión:   Negocios365 Sistema POS
    └── Seguros:   Cotizador Seguros365
```

Cada ítem es una fila de la tabla `services` o `products`, con una categoría. Así la navegación, los filtros y los enlaces internos salen de la base de datos.

### Mapa del sitio (`/es` y `/en`)
- `/` Home
- `/servicios` y `/servicios/[slug]` (6 páginas)
- `/productos` y `/productos/[slug]` (5 páginas, agrupadas por categoría)
- `/juegos` (hub de juegos con Patria Milagro Game)
- `/nosotros`
- `/blog` y `/blog/[slug]`
- `/contacto` (formulario, WhatsApp, mapa de Bogotá)
- `/privacidad`, `/terminos`
- `/admin/*` (privado, `noindex`)

## 4. Dirección de diseño

**Skills que se usan (ya instaladas):** `impeccable` (sistema de diseño, jerarquía, accesibilidad, pulido), `taste-skill` (anti-genérico, dirección de arte) y `ui-ux-pro-max` (paletas, fuentes, guías UX). Proceso: `impeccable shape` para el brief, `taste-skill` para la dirección y el bucle de captura y corrección, `impeccable audit` y `polish` antes de entregar.

**Para que no parezca hecho por IA:**
- Sin hero de degradado morado, sin cuadrícula de tres tarjetas iguales, sin emojis como íconos, sin "glassmorphism" por defecto.
- Un solo gesto central y memorable (el mapa orbital), con tipografía editorial fuerte y mucho espacio negativo.
- Composición asimétrica. Cada sección usa un diseño distinto.
- Textos escritos a mano, concretos y con voz propia, no frases de relleno.

**Paleta (a validar con contraste WCAG AA):**
- Espacio: azul tinta casi negro `#070B1A`
- Sol: ámbar y oro `#FFB400` / `#FF7A00`
- Tierra: azul océano `#2E7BFF`
- Acentos: amarillo bandera de Colombia, usado con moderación, y blanco estelar `#F4F1E8`

**Tipografía:** un display con carácter (candidatos: Unbounded, Bricolage Grotesque o Syne) y un texto limpio (Instrument Sans o Inter Tight). Se fija en la fase de diseño.

**Logo:** una "C" que es una órbita abierta, con un punto-planeta que hace de "G" o de ojo. Versiones: marca completa, monograma (favicon e ícono de app), y variante de una tinta. Se entrega en SVG. Antes de desarrollar se hacen 3 propuestas y eliges una.

**Home, de arriba abajo:**
1. **Hero orbital.** Sol central, 5 planetas (uno por producto) en órbitas. Al pasar el cursor, cada planeta muestra su nombre y un enlace. Titular con la propuesta de valor.
2. **Qué hacemos.** Servicios como "rutas" entre planetas, en una disposición editorial, no en tarjetas.
3. **Productos 365.** Una constelación: Ventas365 Market, Domicilios365, Negocios365 POS y Cotizador Seguros365, con filtro por categoría.
4. **Patria Milagro Game.** Sección grande y propia, con capturas o tráiler.
5. **Cómo trabajamos.** Una línea de órbita con 3 o 4 pasos.
6. **Clientes y casos.** Se llena desde el admin.
7. **Desde Bogotá.** La Tierra con el punto de Bogotá, el contacto, WhatsApp y las redes (Instagram y TikTok `@capital.games.colombia`).
8. **CTA final** y pie de página.

**Móvil:** menú hamburguesa en pantalla completa con las mismas categorías. El hero orbital pasa a una versión simplificada y vertical. Se respeta `prefers-reduced-motion`, con un fallback estático.

**Ideas tomadas de colombiagames.com** (solo estructura, nunca textos, imágenes ni código): servicios en bloques con CTA de cotización, proceso de 3 pasos, avance del blog en el home, pie con datos de contacto y enlaces legales, y un enfoque de generación de clientes potenciales. Se diferencia en que aquí hay productos propios, es bilingüe de verdad y tiene un concepto visual propio.

## 5. Módulos de administración (`/admin`)

Un módulo por cada componente público. Todos tienen: lista con búsqueda y filtros, crear/editar/borrar, estado Borrador/Publicado, campos ES/EN lado a lado, vista previa y revalidación automática del sitio al guardar.

| Módulo | Qué gestiona |
| --- | --- |
| Dashboard | Leads nuevos, borradores pendientes, atajos |
| Categorías | Árbol, orden, ícono |
| Servicios | Textos ES/EN, imagen, orden, destacado |
| Productos | Ficha, características, capturas, enlaces (demo, tienda) |
| Juegos | Ficha de juego, galería, tráiler, plataformas |
| Blog | Editor de artículos (Markdown), portada, etiquetas, SEO |
| Clientes y casos | Logos, testimonios |
| Leads / Contactos | Bandeja de mensajes del formulario, estado, notas, exportar CSV |
| Medios | Biblioteca de imágenes en Supabase Storage |
| SEO | Título, descripción, imagen OG y `noindex` por página |
| Ajustes del sitio | Contacto, redes, WhatsApp, textos del pie y del hero |
| Usuarios y roles | Admin, Editor |

## 6. Modelo de datos (Supabase)

Tablas principales, con columnas `_es` y `_en` para los textos:
`categories`, `services`, `products`, `product_features`, `games`, `posts`, `clients`, `testimonials`, `media`, `leads`, `page_seo`, `site_settings`, `profiles` (rol).

Reglas RLS:
- Lectura pública solo de filas con `status = 'published'`.
- Escritura únicamente para `admin` y `editor`.
- `leads`: inserción anónima solo a través de la ruta del servidor, con validación y límite de peticiones. Lectura solo para admin.
- Protección anti-spam en el formulario: honeypot y Cloudflare Turnstile.

## 7. Correo con Resend
- Formulario de contacto: llega al correo del equipo (`mauricio.campos.oviedo@gmail.com`, configurable en Ajustes) y el visitante recibe una confirmación en su idioma.
- Plantillas con React Email, bilingües.
- Respuesta a un lead desde el admin (fase opcional).
- Dominio propio con SPF, DKIM y DMARC para evitar spam.

## 8. SEO y visibilidad para agentes de IA

**Buscadores**
- Renderizado en servidor (SSG/ISR), `title` y `description` únicos por página, `canonical`, `hreflang` ES/EN.
- `sitemap.xml` dinámico (con alternativas de idioma) y `robots.txt`.
- Datos estructurados JSON-LD: `Organization`, `WebSite`, `LocalBusiness` (Bogotá), `SoftwareApplication` por producto, `VideoGame` para Patria Milagro Game, `Service`, `FAQPage`, `BreadcrumbList`, `BlogPosting`.
- Imágenes OG dinámicas por página.
- Core Web Vitals: imágenes `next/image`, fuentes con `display: swap`, hero 3D cargado de forma diferida.
- Alta en Google Search Console y Bing Webmaster, con IndexNow.
- Ficha de Google Business Profile para Bogotá.
- Estrategia de contenido: 1 o 2 artículos al mes sobre juegos, software a la medida y POS/domicilios en Colombia.

**Agentes de IA (GEO)**
- `/llms.txt` y `/llms-full.txt` con el resumen del sitio y enlaces a lo importante.
- Versión Markdown limpia de las páginas clave.
- `robots.txt` que permite GPTBot, ClaudeBot, PerplexityBot, Google-Extended y similares.
- HTML semántico, sección de preguntas frecuentes y datos de entidad coherentes (nombre, dirección, redes) en todas partes.
- Todo el contenido importante en HTML, nunca solo dentro del canvas 3D.

## 9. Fases y estimación de esfuerzo

Estimación para **un desarrollador full-stack con Claude Code**, en horas netas. No incluye redacción final de contenido ni producción de capturas, tráiler ni fotos.

| # | Fase | Entregables | Horas |
| --- | --- | --- | --- |
| 0 | Descubrimiento | Aprobación del plan, contenido base, assets de Patria Milagro | 10–14 |
| 1 | Marca y diseño | Logo (3 propuestas y 1 final), tokens, tipografía, home en diseño | 24–32 |
| 2 | Base técnica | Next.js, TypeScript, i18n, Vercel, CI, Supabase, entornos | 12–16 |
| 3 | Base de datos | Esquema, RLS, migraciones, datos semilla | 12–16 |
| 4 | Sitio público | Home con hero orbital (28–40), servicios (14–18), productos (18–24), juegos (8–10), nosotros y contacto (10–12), blog (10–14), legales (4), pie y menú (8–10) | 100–130 |
| 5 | Panel admin | Auth, layout, 12 módulos CRUD, medios, revalidación | 60–76 |
| 6 | Correo | Resend, plantillas, anti-spam | 8–12 |
| 7 | SEO y GEO | Metadatos, JSON-LD, sitemap, `llms.txt`, OG | 16–22 |
| 8 | Contenido ES/EN | Carga y traducción de textos | 12–18 |
| 9 | QA | Playwright, accesibilidad AA, rendimiento, móvil, revisión con `impeccable` | 20–26 |
| 10 | Lanzamiento | Dominio, DNS, correo, Search Console, monitoreo | 8–10 |
| | **Total** | | **≈ 280–370 h** |

**Calendario:** unas **6 a 8 semanas** con un desarrollador a tiempo completo, o 10 a 12 semanas a medio tiempo.

### Versión MVP (3 a 4 semanas, ≈ 150–190 h)
Home con hero orbital, páginas de servicios y productos, contacto con Resend, admin mínimo (productos, servicios, leads, ajustes), ES/EN, SEO base. El blog, los casos de éxito y el resto del admin se añaden después.

## 10. Costos mensuales aproximados (verificar precios vigentes)
- Vercel Pro: ~USD 20. El plan gratis no permite uso comercial.
- Supabase: gratis al inicio, Pro ~USD 25 cuando crezca.
- Resend: plan gratis suficiente para empezar.
- Dominio: ~USD 15–25 al año.

## 11. Riesgos
- **Hero 3D pesado.** Se mitiga con carga diferida, versión estática en móvil y presupuesto de rendimiento.
- **Contenido ausente** (textos, capturas, tráiler de Patria Milagro Game). Es lo que más suele retrasar el proyecto.
- **Traducción.** Revisión humana del inglés recomendada.
- **Semejanza con colombiagames.com.** Solo se toma la estructura general. Textos, imágenes y estilo visual son propios.
- **Marcas.** Verificar que "Capital Games" y los nombres "365" no choquen con marcas registradas en Colombia (SIC).

## 12. Próximos pasos
1. Confirmas los supuestos de la sección 1 y la decisión de Next.js.
2. Me envías el dominio, el logo actual si existe y los materiales de Patria Milagro Game.
3. Arranco la fase 1 con tres propuestas de logo y el home en diseño.

---

## Estado del proyecto (2026-10-28)

| Fase | Estado |
| --- | --- |
| 0 Descubrimiento | En curso: faltan capturas, tráiler, dominio y clientes reales |
| 1 Marca y diseño | Hecha: logo Control NES, home con control de videojuegos (carpeta `design/`) |
| 2 Base técnica | Hecha: Next.js 16, TypeScript, ES/EN, CI |
| 3 Base de datos | Hecha y **aplicada** a Supabase (proyecto `portalcapitalgames`): 10 migraciones, reglas de seguridad probadas |
| 4 Sitio público | En curso: home completo en React y en línea. Faltan páginas de servicios, productos, juego, nosotros, blog, contacto con formulario y legales |
| 5 Panel admin | En curso. Ya administrable: **orden y visibilidad de las secciones**, **textos y botones** de cada sección (menú, portada, Plataforma 365, juego, tres pasos con pasos editables, contacto, pie y el juego del pie), **productos** (con enlace, banners de escritorio y móvil y enlace del clic en el banner), **control remoto**, **Lo que construimos**, **clientes** (logo, nombre y reseña) y **redes sociales**. Cada bloque del panel se pliega y despliega. Faltan juegos, blog, mensajes, biblioteca de imágenes y SEO |
| 6 Correo | Pendiente: necesita dominio verificado en Resend |
| 7 a 10 | Pendientes |

## Infraestructura

- **Código:** https://github.com/mao2319/capitalgames (rama `main`; cada push despliega).
- **Sitio:** https://capitalgamescolombia.com (provisional, redirige: https://capitalgames.vercel.app) (proyecto `capital-games/capitalgames` en Vercel, plan Hobby).
- **Base de datos:** Supabase `portalcapitalgames` (`meaqxggfisnpylqdesql`).
- **Administrador:** `/admin`, usuario `mauricio.campos.oviedo@gmail.com`. La clave se guarda solo en `.env.local` y se crea con `npm run admin:create`.
- **Vínculos de producto, banners, control remoto, botones de contacto, redes y servicios:** todo se edita en `/admin`. Las imágenes se suben al bucket público `media` de Supabase Storage (carpeta `products/`).
- **Vínculos de producto:** se editan en `/admin/productos`. Valores por defecto: Ventas365 Market `https://ventas365.app`, Domicilios365 `https://ventas365.app/domicilios`, Negocios365 `https://ventas365.app/negocios`, Cotizador Seguros365 `https://seguros365-front.vercel.app/`, Patria Milagro Game `https://www.patriamilagrogame.com/`.

Decisión técnica de la fase 2: el multiidioma usa el patrón nativo de Next.js (`proxy.ts` + `app/[lang]` + diccionarios JSON) en vez de `next-intl`.
