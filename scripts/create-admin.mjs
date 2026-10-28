// Crea (o confirma) el usuario administrador del sitio.
//   1. Escribe ADMIN_EMAIL y ADMIN_PASSWORD en .env.local (ese archivo no se sube a Git).
//   2. npm run admin:create
// Si el usuario ya existe no cambia su clave, salvo que uses --reset-password.
import { createClient } from "@supabase/supabase-js";

class UserError extends Error {}
function fail(message) {
  throw new UserError(message);
}

async function main() {
  const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key, ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = process.env;
  const reset = process.argv.includes("--reset-password");

  if (!url || !key) fail("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local.");
  if (!email) fail("Falta ADMIN_EMAIL en .env.local.");

  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  // ¿Ya existe?
  let user = null;
  for (let page = 1; !user; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error) fail(`No se pudo listar usuarios: ${error.message}`);
    user = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase()) ?? null;
    if (data.users.length < 200) break;
  }

  if (!user) {
    if (!password || password.length < 8) fail("Escribe ADMIN_PASSWORD en .env.local (mínimo 8 caracteres) y vuelve a ejecutar.");
    if (password.length < 12) console.warn("Aviso: te recomiendo una clave de 12 caracteres o más para el administrador.");
  const { data, error } = await supabase.auth.admin.createUser({ email, password, email_confirm: true });
    if (error) fail(`No se pudo crear el usuario: ${error.message}`);
    user = data.user;
    console.log(`Usuario creado: ${email}`);
  } else if (reset) {
    if (!password || password.length < 8) fail("Escribe ADMIN_PASSWORD en .env.local (mínimo 8 caracteres).");
    const { error } = await supabase.auth.admin.updateUserById(user.id, { password });
    if (error) fail(`No se pudo cambiar la clave: ${error.message}`);
    console.log("Clave actualizada.");
  } else {
    console.log(`El usuario ${email} ya existía; su clave no se tocó.`);
  }

  const { error: profileError } = await supabase
    .from("profiles")
    .upsert({ id: user.id, email, role: "admin" }, { onConflict: "id" });
  if (profileError) fail(`No se pudo asignar el rol de administrador: ${profileError.message}`);
  console.log("Rol de administrador asignado.");
}

main().catch((e) => {
  console.error(e instanceof UserError ? `Error: ${e.message}` : e);
  process.exitCode = 1;
});
