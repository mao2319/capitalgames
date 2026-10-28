import type { SocialItem } from "@/content/editable";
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
  const saved = (data?.value as { items?: SocialItem[] } | null)?.items;
  // Si nunca se guardó una lista, se parte de las dos redes que el sitio muestra por defecto.
  const initial: SocialItem[] = Array.isArray(saved)
    ? saved
    : [{ name: "Instagram", url: SITE.instagram }, { name: "TikTok", url: SITE.tiktok }];

  return (
    <>
      <h1>Redes sociales</h1>
      <p className={styles.hint}>
        Las redes que se muestran en el pie de página y en «Hablemos desde Bogotá». Añade las que quieras (Facebook, YouTube,
        LinkedIn, X…), ordénalas o quita las que no uses. El texto y el enlace de los botones de contacto están en <b>Textos y botones</b>.
      </p>
      <Collapsible title="Redes sociales" summary={`${initial.length} ${initial.length === 1 ? "red" : "redes"} en el sitio`} defaultOpen>
        <SocialForm initial={initial} />
      </Collapsible>
    </>
  );
}
