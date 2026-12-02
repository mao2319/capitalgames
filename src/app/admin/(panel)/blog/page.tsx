import { requireStaff } from "@/lib/admin";
import { Collapsible } from "../../Collapsible";
import { PostForm, type PostRow } from "./PostForm";
import styles from "../../admin.module.css";

export const metadata = { title: "Blog" };

/** Día en Bogotá (UTC-5, sin horario de verano) para el campo de fecha. */
const dayOf = (iso: string | null) => (iso ? new Date(new Date(iso).getTime() - 5 * 3600_000).toISOString().slice(0, 10) : undefined);

export default async function BlogPage() {
  const { supabase } = await requireStaff();
  const { data, error } = await supabase
    .from("posts")
    .select("id,slug,title_es,title_en,excerpt_es,excerpt_en,body_es,body_en,tags,published_at,status")
    .order("created_at", { ascending: false });
  if (error) return <p className={styles.error}>No se pudieron cargar los artículos.</p>;
  const rows = data as PostRow[];

  return (
    <>
      <h1>Blog</h1>
      <p className={styles.hint}>El blog aparece en el sitio cuando hay al menos un artículo publicado. Con una fecha futura, el artículo se publica ese día.</p>
      <div className={styles.cards}>
        <Collapsible title="+ Nuevo artículo" summary="Título, resumen y texto en español e inglés"><PostForm /></Collapsible>
        {rows.map((p) => (
          <Collapsible key={p.id} title={p.title_es} summary={`/blog/${p.slug}`} badge={p.status === "published" ? "Publicado" : "Borrador"}>
            <PostForm post={p} date={dayOf(p.published_at)} />
          </Collapsible>
        ))}
      </div>
    </>
  );
}
