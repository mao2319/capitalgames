import { COMPANY_SECTION } from "@/content/editable";
import { requireStaff } from "@/lib/admin";
import { listPages, PAGE_PREFIX, type Page } from "@/lib/pages";
import { Collapsible } from "../../Collapsible";
import { ContentForm } from "../textos/ContentForm";
import { PageForm } from "./PageForm";
import styles from "../../admin.module.css";

export const metadata = { title: "Páginas y SEO" };

export default async function PagesAdmin() {
  const { supabase, role } = await requireStaff();
  if (role !== "admin") {
    return (
      <>
        <h1>Páginas y SEO</h1>
        <p className={styles.hint}>Solo un administrador puede cambiar las páginas y su SEO.</p>
      </>
    );
  }
  const [es, en, { data }, saved] = await Promise.all([
    listPages("es", true), listPages("en", true),
    supabase.from("site_settings").select("value").eq("key", COMPANY_SECTION.key).maybeSingle(),
    supabase.from("site_settings").select("key,value").like("key", `${PAGE_PREFIX}%`),
  ]);
  if (saved.error) return <p className={styles.error}>No se pudieron cargar las páginas.</p>;
  const savedNoindex = new Set(saved.data.filter((r) => r.value?.noindex === true).map((r) => r.key));
  const values = (p: Page) => ({ title: p.title, description: p.description, body: p.body });

  return (
    <>
      <h1>Páginas y SEO</h1>
      <p className={styles.hint}>
        Cómo aparece cada página en Google, en redes y en los asistentes de IA, y el texto de las páginas interiores.
        Privacidad y Términos se publican cuando les escribes el texto; el blog, cuando tiene un artículo publicado.
        El sitemap, llms.txt y los datos estructurados se actualizan solos.
      </p>
      <div className={styles.cards}>
        <Collapsible title={COMPANY_SECTION.title} summary={COMPANY_SECTION.description}>
          <ContentForm def={COMPANY_SECTION} values={(data?.value ?? {}) as Record<string, unknown>} />
        </Collapsible>
        {es.filter((p) => p.kind !== "post").map((p) => (
          <Collapsible key={p.key} title={p.kind === "home" ? "Inicio" : p.name} summary={p.kind === "home" ? "/" : `/${p.key}`}
            badge={p.kind === "legal" && !p.body ? "Sin publicar" : p.noindex ? "Oculta en buscadores" : undefined}>
            <PageForm pageKey={p.key} noindex={savedNoindex.has(PAGE_PREFIX + p.key)}
              hasBody={p.kind !== "home" && p.kind !== "blog"} isFaq={p.kind === "faq"}
              values={{ es: values(p), en: values(en.find((x) => x.key === p.key) ?? p) }} />
          </Collapsible>
        ))}
      </div>
    </>
  );
}
