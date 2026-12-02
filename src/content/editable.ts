/**
 * Qué se puede editar en /admin para cada sección del inicio. Es la única definición: el panel dibuja sus
 * formularios con ella, el servidor valida con ella y el sitio lee los valores con las mismas claves.
 * Los textos por defecto están en src/i18n/dictionaries/*.json y en la migración 0008.
 */

/** Secciones del inicio que se pueden ordenar y ocultar. El hero va siempre primero y el pie al final. */
export const SECTION_IDS = ["services", "process", "platform", "game", "clients", "contact"] as const;
export type SectionId = (typeof SECTION_IDS)[number];

export const SECTION_NAMES: Record<SectionId, string> = {
  services: "Lo que construimos",
  process: "De tu idea al lanzamiento, en tres pasos",
  platform: "Plataforma 365",
  game: "Patria Milagro Game",
  clients: "Nuestros clientes",
  contact: "Contacto (Hablemos desde Bogotá)",
};

/** Ancla de cada sección en la página. */
export const SECTION_ANCHORS: Record<SectionId, string> = {
  services: "servicios",
  process: "proceso",
  platform: "productos",
  game: "juego",
  clients: "clientes",
  contact: "contacto",
};

export type FieldKind = "text" | "textarea" | "link" | "image" | "digits" | "email" | "toggle";

export type Field = {
  key: string;
  label: string;
  kind: FieldKind;
  /** true = hay dos valores: <key>_es y <key>_en. */
  bilingual?: boolean;
  max: number;
  hint?: string;
};

export type EditableSection = {
  /** Clave en site_settings. */
  key: string;
  title: string;
  description: string;
  fields: Field[];
  /** La sección incluye una lista de pasos editable (título y texto en ES/EN). */
  steps?: boolean;
};

export const LINK_HINT =
  "Puede ser https://…, mailto:…, tel:… o un ancla como #contacto. Si lo dejas vacío, se usa el valor por defecto.";

export const EDITABLE_SECTIONS: EditableSection[] = [
  {
    key: "nav",
    title: "Menú de navegación",
    description: "Los nombres de los enlaces del encabezado y del menú móvil.",
    fields: [
      { key: "services", label: "Enlace a Lo que construimos", kind: "text", bilingual: true, max: 30 },
      { key: "products", label: "Enlace a Plataforma 365", kind: "text", bilingual: true, max: 30 },
      { key: "game", label: "Enlace al juego", kind: "text", bilingual: true, max: 30 },
      { key: "clients", label: "Enlace a Nuestros clientes", kind: "text", bilingual: true, max: 30 },
      { key: "contact", label: "Enlace a Contacto", kind: "text", bilingual: true, max: 30 },
    ],
  },
  {
    key: "hero",
    title: "Inicio (portada)",
    description: "El titular, el texto y los dos botones de la portada, y la ayuda del control remoto.",
    fields: [
      { key: "line1", label: "Titular, primera línea", kind: "text", bilingual: true, max: 80 },
      { key: "line2", label: "Titular, segunda línea (en color)", kind: "text", bilingual: true, max: 120 },
      { key: "text", label: "Texto de apoyo", kind: "textarea", bilingual: true, max: 320 },
      { key: "btn1_label", label: "Botón principal: texto", kind: "text", bilingual: true, max: 60 },
      { key: "btn1_url", label: "Botón principal: al hacer clic abre", kind: "link", max: 500, hint: LINK_HINT },
      { key: "btn2_label", label: "Botón secundario: texto", kind: "text", bilingual: true, max: 60 },
      { key: "btn2_url", label: "Botón secundario: al hacer clic abre", kind: "link", max: 500, hint: LINK_HINT },
      { key: "hint", label: "Ayuda bajo el control remoto", kind: "text", bilingual: true, max: 120 },
    ],
  },
  {
    key: "platform",
    title: "Plataforma 365",
    description: "Título y texto de la sección. Los productos se administran en Productos.",
    fields: [
      { key: "title", label: "Título", kind: "text", bilingual: true, max: 80 },
      { key: "lead", label: "Texto de apoyo", kind: "textarea", bilingual: true, max: 240 },
    ],
  },
  {
    key: "game",
    title: "Patria Milagro Game",
    description: "El texto, el botón y la imagen de la sección del juego. El nombre y el enlace del botón salen del producto en la categoría Juegos.",
    fields: [
      { key: "text", label: "Texto", kind: "textarea", bilingual: true, max: 320 },
      { key: "cta", label: "Botón: texto", kind: "text", bilingual: true, max: 60 },
      { key: "image", label: "Imagen de la sección (16:10 recomendado)", kind: "image", max: 300, hint: "Reemplaza el recuadro «espacio para el juego». PNG, JPG, WebP o AVIF, máx. 5 MB." },
    ],
  },
  {
    key: "clients",
    title: "Nuestros clientes",
    description: "Título y texto de la sección. Los clientes, con su logo y su reseña, se administran en Clientes.",
    fields: [
      { key: "title", label: "Título", kind: "text", bilingual: true, max: 80 },
      { key: "lead", label: "Texto de apoyo", kind: "textarea", bilingual: true, max: 240 },
    ],
  },
  {
    key: "process",
    title: "De tu idea al lanzamiento",
    description: "El título y los pasos de la sección. Puedes añadir, quitar y reordenar pasos.",
    steps: true,
    fields: [{ key: "title", label: "Título", kind: "text", bilingual: true, max: 100 }],
  },
  {
    key: "contact",
    title: "Contacto (Hablemos desde Bogotá)",
    description: "El título, el botón y los datos de contacto de esa sección.",
    fields: [
      { key: "title", label: "Título", kind: "text", bilingual: true, max: 80 },
      { key: "where", label: "Ubicación", kind: "text", bilingual: true, max: 100 },
      { key: "btn_label", label: "Botón: texto", kind: "text", bilingual: true, max: 60 },
      { key: "btn_url", label: "Botón: al hacer clic abre", kind: "link", max: 500, hint: LINK_HINT },
      { key: "whatsapp", label: "WhatsApp (solo números con indicativo)", kind: "digits", max: 15, hint: "Por ejemplo 573016226348. Con él se arma el enlace por defecto de WhatsApp." },
      { key: "whatsapp_display", label: "WhatsApp (cómo se muestra)", kind: "text", max: 30 },
      { key: "email", label: "Correo", kind: "email", max: 120 },
    ],
  },
  {
    key: "footer",
    title: "Pie de página",
    description: "El texto de derechos, la ubicación y el juego de naves que aparece al llegar al final de la página.",
    fields: [
      { key: "rights", label: "Nombre junto al año", kind: "text", bilingual: true, max: 80 },
      { key: "location", label: "Ubicación", kind: "text", bilingual: true, max: 100 },
      { key: "game_enabled", label: "Mostrar el juego de naves al llegar al final de la página", kind: "toggle", max: 1 },
      { key: "game_hint", label: "Texto de ayuda del juego (en computador)", kind: "text", bilingual: true, max: 120, hint: "Si lo dejas vacío se usa el texto por defecto." },
    ],
  },
];

/** Datos de la empresa para buscadores y agentes de IA. Se editan en /admin > Páginas y SEO. */
export const COMPANY_SECTION: EditableSection = {
  key: "company",
  title: "Datos de la empresa",
  description: "Lo que leen Google y los asistentes de IA sobre la empresa. Lo vacío no se publica.",
  fields: [
    { key: "definition", label: "Definición en 1 o 2 frases: qué es, dónde está, qué hace y para quién", kind: "textarea", bilingual: true, max: 500 },
    { key: "legal_name", label: "Razón social", kind: "text", max: 120 },
    { key: "founded", label: "Año de fundación", kind: "text", max: 10 },
    { key: "street", label: "Dirección (solo si quieres que sea pública)", kind: "text", max: 160 },
    { key: "same_as", label: "Otros perfiles oficiales, separados por espacios (LinkedIn, YouTube, Clutch, itch.io)", kind: "textarea", max: 1000 },
    { key: "google_verification", label: "Código de Google Search Console (etiqueta HTML)", kind: "text", max: 250, hint: "Pega la etiqueta meta completa o solo el valor de content." },
    { key: "bing_verification", label: "Código de Bing Webmaster", kind: "text", max: 250, hint: "Pega la etiqueta meta completa o solo el valor de content." },
    { key: "gtm_id", label: "Google Tag Manager: ID del contenedor", kind: "text", max: 30, hint: "Empieza por GTM-. Si Analytics ya está dentro de Tag Manager, deja vacío el campo de Analytics para no contar doble." },
    { key: "ga_id", label: "Google Analytics: ID de medición", kind: "text", max: 30, hint: "Empieza por G-." },
  ],
};

export type Step = { title_es: string; title_en: string; text_es: string; text_en: string };
export const MAX_STEPS = 6;

/** Redes sociales que se pueden elegir en /admin > Redes sociales; «Otra» permite escribir el nombre. */
export const SOCIAL_NETWORKS = [
  "Instagram", "TikTok", "Facebook", "YouTube", "X", "LinkedIn", "Threads", "Twitch",
  "Discord", "Telegram", "WhatsApp (canal)", "Pinterest", "Spotify", "GitHub",
] as const;
export const OTHER_NETWORK = "Otra";
export const MAX_SOCIALS = 12;
export type SocialItem = { name: string; url: string };
