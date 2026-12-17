import { match } from "@formatjs/intl-localematcher";
import Negotiator from "negotiator";
import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, hasLocale, LANG_COOKIE, locales } from "@/i18n/config";
import { adminSession } from "@/lib/supabase/proxy";

function preferredLocale(request: NextRequest) {
  const saved = request.cookies.get(LANG_COOKIE)?.value;
  if (saved && hasLocale(saved)) return saved;
  const headers = { "accept-language": request.headers.get("accept-language") ?? "" };
  try {
    return match(new Negotiator({ headers }).languages(), [...locales], defaultLocale);
  } catch {
    return defaultLocale;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // El panel de administración va sin prefijo de idioma y exige sesión.
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return adminSession(request);
  // Viaje compartido desde la app: enlace privado, sin prefijo de idioma.
  if (pathname.startsWith("/viaje/")) return;
  // Invitaciones a salas de radio (enlace de la app): fuera de /[lang], como /viaje.
  if (pathname.startsWith("/sala/")) return;

  if (locales.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`))) return;
  request.nextUrl.pathname = `/${preferredLocale(request)}${pathname}`;
  return NextResponse.redirect(request.nextUrl);
}

export const config = {
  // Sin proxy: recursos internos, API y archivos con extensión (imágenes, iconos, etc.).
  matcher: ["/((?!_next|api|.*\\..*).*)"],
};
