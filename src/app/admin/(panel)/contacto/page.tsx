import { requireStaff } from "@/lib/admin";
import { SITE } from "@/lib/site";
import { Collapsible } from "../../Collapsible";
import { SocialForm } from "./ContactForms";
import styles from "../../admin.module.css";

export const metadata = { title: "Redes sociales" };

export default async function SocialPage() {
  const { supabase, role } = await requireStaff();
  if (role !== "admin") {
    return (
      <>
        <h1>Redes sociales</h1>
        <p className={styles.hint}>Solo un administrador puede cambiar las redes sociales.</p>
      </>
    );
  }

  const { data } = await supabase.from("site_settings").select("value").eq("key", "social").maybeSingle();
  const social = (data?.value ?? {}) as { instagram?: string; tiktok?: string };

  return (
    <>
      <h1>Redes sociales</h1>
      <p className={styles.hint}>Los enlaces a Instagram y TikTok. El texto y el enlace de los botones de contacto están en <b>Textos y botones</b>.</p>
      <Collapsible title="Instagram y TikTok" summary="Pie de página y sección de contacto" defaultOpen>
        <SocialForm instagram={social.instagram ?? SITE.instagram} tiktok={social.tiktok ?? SITE.tiktok} />
      </Collapsible>
    </>
  );
}
