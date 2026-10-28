import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Staff = {
  supabase: Awaited<ReturnType<typeof createClient>>;
  email: string;
  role: "admin" | "editor";
};

/**
 * Exige un usuario con rol de equipo (admin o editor). Se usa en el panel y en cada acción del servidor:
 * la comprobación del proxy no basta, porque las acciones pueden invocarse directamente.
 */
export async function requireStaff(): Promise<Staff> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { data: profile } = await supabase.from("profiles").select("email,role").eq("id", user.id).maybeSingle();
  if (!profile) {
    await supabase.auth.signOut();
    redirect("/admin/login?error=permiso");
  }
  return { supabase, email: profile.email, role: profile.role };
}
