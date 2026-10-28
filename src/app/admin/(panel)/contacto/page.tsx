import { requireStaff } from "@/lib/admin";
import { SITE } from "@/lib/site";
import { CtaForm, SocialForm } from "./ContactForms";
import styles from "../../admin.module.css";

export const metadata = { title: "Contacto y redes" };

type Btn = { label_es?: string; label_en?: string; url?: string; title_es?: string; title_en?: string };

export default async function ContactPage() {
  const { supabase, role } = await requireStaff();
  if (role !== "admin") {
    return (
      <>
        <h1>Contacto y redes</h1>
        <p className={styles.hint}>Solo un administrador puede cambiar los botones de contacto y las redes sociales.</p>
      </>
    );
  }

  const { data } = await supabase.from("site_settings").select("key,value").in("key", ["cta", "social"]);
  const get = (key: string) => (data?.find((r) => r.key === key)?.value ?? {}) as Record<string, unknown>;
  const cta = get("cta") as { hero_whatsapp?: Btn; contact?: Btn };
  const social = get("social") as { instagram?: string; tiktok?: string };

  return (
    <>
      <h1>Contacto y redes</h1>
      <p className={styles.hint}>Texto y enlace de los botones de contacto del inicio, y las redes sociales. Los cambios se ven al guardar.</p>
      <div className={styles.cards}>
        <CtaForm hero={cta.hero_whatsapp ?? {}} contact={cta.contact ?? {}} />
        <SocialForm instagram={social.instagram ?? SITE.instagram} tiktok={social.tiktok ?? SITE.tiktok} />
      </div>
    </>
  );
}
