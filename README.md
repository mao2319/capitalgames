# Capital Games Colombia: sitio web

Next.js 16 (App Router) + React 19 + TypeScript. Contenido en Supabase, correo con Resend, despliegue en Vercel.
Plan completo: `docs/PLAN-WEB.md`. Diseño y concepto del home: `design/` y `docs/BRIEF-HOME.md`.

> Esta versión de Next.js tiene cambios respecto a lo habitual (por ejemplo `proxy.ts` en lugar de `middleware.ts`).
> La documentación vigente está en `node_modules/next/dist/docs/`.

## Arrancar

```bash
npm install
cp .env.example .env.local   # completa los valores
npm run dev                  # http://localhost:3000
```

Comprobaciones antes de subir cambios: `npm run lint`, `npx tsc --noEmit`, `npm run build`.

## Estructura

| Ruta | Qué hay |
| --- | --- |
| `src/proxy.ts` | Redirige `/` a `/es` o `/en` según cookie `cg-lang` o `Accept-Language`. |
| `src/app/[lang]/` | Todas las páginas públicas. `lang` es un parámetro raíz (`next/root-params`). |
| `src/i18n/` | `config.ts` (idiomas), `dictionaries.ts` y `dictionaries/es.json`, `en.json`. |
| `src/components/` | Encabezado con menú hamburguesa y cambio de idioma, pie de página, logo. |
| `src/lib/supabase/` | `client.ts` (navegador), `server.ts` (sesión del admin), `public.ts` (lectura anónima de contenido publicado). |
| `src/lib/resend.ts` | Cliente de Resend, solo servidor. |
| `src/lib/env.ts` | Validación de variables de entorno con Zod. |

## Idiomas

Español (por defecto) e inglés. Para añadir un texto: agrégalo en `es.json` y en `en.json`; TypeScript falla si falta una clave en inglés.

## Despliegue en Vercel

1. Importa el repositorio y fija **Root Directory** en `web`.
2. Carga las variables de `.env.example` en *Settings > Environment Variables*, separadas por Production y Preview.
3. Vercel Pro es necesario para uso comercial.
4. Cuando haya dominio: añádelo en *Domains*, actualiza `NEXT_PUBLIC_SITE_URL` y verifica el dominio de envío en Resend (SPF, DKIM, DMARC).

## Panel de administración

Va en `/admin`, fuera del prefijo de idioma (el proxy ya lo excluye). Se construye en la fase 5.
