import { requireStaff } from "@/lib/admin";
import { Collapsible } from "../../Collapsible";
import { ClientForm, type ClientRow } from "./ClientForm";
import styles from "../../admin.module.css";

export const metadata = { title: "Clientes" };

export default async function ClientsPage() {
  const { supabase } = await requireStaff();
  const { data, error } = await supabase
    .from("clients")
    .select("id,name,logo_path,review_es,review_en,url,status,sort_order")
    .order("sort_order");
  if (error) return <p className={styles.error}>No se pudieron cargar los clientes.</p>;

  const rows = data as ClientRow[];
  const nextOrder = rows.reduce((m, r) => Math.max(m, r.sort_order), 0) + 10;

  return (
    <>
      <h1>Clientes</h1>
      <p className={styles.hint}>
        La sección «Nuestros clientes» del inicio: cada cliente con su logo, su nombre y su reseña. La sección solo se
        muestra cuando hay al menos un cliente publicado, y no se inventa ninguno. El título y el texto de la sección se
        editan en <b>Textos y botones</b>; su lugar en la página, en <b>Orden de secciones</b>.
      </p>

      <div className={styles.cards}>
        <Collapsible title="+ Nuevo cliente" summary="Logo, nombre y reseña en español e inglés">
          <ClientForm mode="create" nextOrder={nextOrder} />
        </Collapsible>
      </div>

      <h2>Clientes ({rows.length})</h2>
      {rows.length === 0 ? (
        <p className={styles.hint}>Todavía no hay clientes. Crea el primero con «Nuevo cliente».</p>
      ) : (
        <div className={styles.cards}>
          {rows.map((c) => (
            <Collapsible
              key={c.id}
              title={c.name}
              summary={(c.review_es ?? "").slice(0, 90) + ((c.review_es ?? "").length > 90 ? "…" : "")}
              badge={c.status === "published" ? "Publicado" : "Borrador"}
            >
              <ClientForm mode="edit" client={c} />
            </Collapsible>
          ))}
        </div>
      )}
    </>
  );
}
