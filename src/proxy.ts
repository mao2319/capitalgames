import { match } from "@formatjs/intl-localematcher";
import Negotiator from "negotiator";
import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, hasLocale, LANG_COOKIE, locales } from "@/i18n/config";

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

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (locales.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`))) return;
  request.nextUrl.pathname = `/${preferredLocale(request)}${pathname}`;
  return NextResponse.redirect(request.nextUrl);
}

export const config = {
  // Sin prefijo de idioma: recursos internos, API, panel /admin y archivos con extensión.
  matcher: ["/((?!_next|api|admin|.*\\..*).*)"],
};
