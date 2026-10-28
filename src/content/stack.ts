/** Opciones de los selectores de la ficha de proyecto (/admin/proyectos). Siempre se pueden añadir otras a mano. */
export const STACK_OPTIONS = {
  frontend: ["React", "Next.js", "Vue", "Nuxt", "Angular", "Svelte", "Astro", "HTML / CSS / JS", "jQuery", "React Native", "Flutter", "Android (Kotlin/Java)", "iOS (Swift)", "Unity", "Godot", "TypeScript", "Tailwind CSS"],
  backend: ["Node.js", "Express", "NestJS", "Next.js (servidor)", "C# / .NET", "Go", "Python", "Django", "FastAPI", "Java / Spring", "PHP / Laravel", "Ruby on Rails", "Supabase Edge Functions"],
  databases: ["Supabase", "PostgreSQL", "MySQL", "MongoDB", "SQL Server", "SQLite", "Firebase", "Redis", "PlanetScale", "Neon"],
  email_services: ["Resend", "SendGrid", "Amazon SES", "Mailgun", "Postmark", "SMTP propio", "Gmail / Google Workspace"],
  deploy_platforms: ["Vercel", "Netlify", "Cloudflare", "AWS", "Google Cloud", "Azure", "Railway", "Render", "Fly.io", "DigitalOcean", "Servidor propio (VPS)", "Docker"],
} as const;

export type StackKey = keyof typeof STACK_OPTIONS;
export const STACK_KEYS = Object.keys(STACK_OPTIONS) as StackKey[];

export const STACK_LABEL: Record<StackKey, string> = {
  frontend: "Tecnologías de frontend",
  backend: "Tecnologías de backend",
  databases: "Bases de datos",
  email_services: "Envío de correos",
  deploy_platforms: "Plataformas de deploy",
};

export const PROJECT_STATUS = [
  { value: "production", label: "En producción" },
  { value: "development", label: "En desarrollo" },
  { value: "planned", label: "Planeado" },
  { value: "paused", label: "Pausado" },
  { value: "retired", label: "Retirado" },
] as const;
export type ProjectStatus = (typeof PROJECT_STATUS)[number]["value"];

/** Listas de filas de la ficha: cada una con sus columnas. */
export const ROW_LISTS = {
  domains: {
    title: "Dominios activos",
    add: "+ Añadir dominio",
    empty: "Sin dominios todavía.",
    cols: [
      { key: "domain", label: "Dominio", placeholder: "ventas365.app", required: true, max: 120 },
      { key: "platform", label: "Dónde está (Vercel, Cloudflare…)", placeholder: "Vercel", max: 60 },
      { key: "note", label: "Nota", placeholder: "Producción, provisional…", max: 200 },
    ],
  },
  db_users: {
    title: "Usuarios de base de datos",
    add: "+ Añadir usuario",
    empty: "Sin usuarios de base de datos registrados. Aquí va el nombre y el rol, nunca la contraseña.",
    cols: [
      { key: "name", label: "Usuario", placeholder: "app_readonly", required: true, max: 80 },
      { key: "role", label: "Rol o permisos", placeholder: "Solo lectura", max: 80 },
      { key: "note", label: "Nota", placeholder: "Dónde se usa", max: 200 },
    ],
  },
  admin_modules: {
    title: "Módulos de administración",
    add: "+ Añadir módulo",
    empty: "Sin módulos de administración registrados.",
    cols: [
      { key: "name", label: "Módulo", placeholder: "Pedidos, Catálogo…", required: true, max: 80 },
      { key: "url", label: "Dirección", placeholder: "https://…/admin/pedidos", max: 300, url: true },
      { key: "note", label: "Nota", placeholder: "Quién lo usa", max: 200 },
    ],
  },
  admins: {
    title: "Usuarios administradores",
    add: "+ Añadir administrador",
    empty: "Sin administradores registrados. Aquí va el nombre, el correo y el rol, nunca la contraseña.",
    cols: [
      { key: "name", label: "Nombre", placeholder: "Nombre y apellido", required: true, max: 80 },
      { key: "email", label: "Correo", placeholder: "correo@ejemplo.com", max: 120 },
      { key: "role", label: "Rol", placeholder: "Administrador, Soporte…", max: 60 },
    ],
  },
} as const;
export type RowListKey = keyof typeof ROW_LISTS;
export type RowItem = Record<string, string>;
