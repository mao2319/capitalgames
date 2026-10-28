import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Renueva la sesión de Supabase en cada petición a /admin (las cookies solo se pueden escribir aquí
 * y en las acciones del servidor) y envía a quien no ha iniciado sesión a /admin/login.
 */
export async function adminSession(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, anon, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(items) {
        items.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        items.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // getUser() valida el token con el servidor de Supabase; getSession() solo lee la cookie.
  const { data: { user } } = await supabase.auth.getUser();
  const { pathname } = request.nextUrl;
  const isLogin = pathname === "/admin/login";

  if (!user && !isLogin) return redirectTo(request, "/admin/login", response);
  if (user && isLogin) return redirectTo(request, "/admin", response);
  return response;
}

function redirectTo(request: NextRequest, path: string, from: NextResponse) {
  const target = request.nextUrl.clone();
  target.pathname = path;
  target.search = "";
  const redirect = NextResponse.redirect(target);
  from.cookies.getAll().forEach((c) => redirect.cookies.set(c));
  return redirect;
}
