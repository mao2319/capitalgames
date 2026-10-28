import { PAD_BUTTONS, type PadKey } from "@/content/catalog";
import { requireStaff } from "@/lib/admin";
import { Collapsible } from "../../Collapsible";
import { PadForm, type PadProduct } from "./PadForm";
import styles from "../../admin.module.css";

export const metadata = { title: "Control remoto" };

export default async function PadPage() {
  const { supabase } = await requireStaff();
  const [products, pad] = await Promise.all([
    supabase.from("products").select("id,name,color,status").order("sort_order"),
    supabase.from("pad_buttons").select("button,product_id"),
  ]);
  if (products.error || pad.error) return <p className={styles.error}>No se pudo cargar el control.</p>;

  const list: PadProduct[] = products.data.map((p) => ({ id: p.id, name: p.name, color: p.color ?? "#19B5FF", published: p.status === "published" }));
  const assigned = Object.fromEntries(PAD_BUTTONS.map((k) => [k, pad.data.find((r) => r.button === k)?.product_id ?? null])) as Record<PadKey, string | null>;

  return (
    <>
      <h1>Control remoto</h1>
      <p className={styles.hint}>
        Elige qué producto abre cada botón del control del inicio (START, A, B, X, Y, los gatillos L y R, y las palancas L3 y R3). Un producto solo puede estar en un botón. Los productos
        que no tienen botón se ven igual con la cruceta y con la rotación automática. Cada producto trae su propio banner
        de escritorio y móvil: los cambias en <b>Productos</b>. Un producto en borrador no se muestra aunque tenga botón.
      </p>
      <Collapsible title="Botones del control" summary="Qué producto abre cada botón" defaultOpen>
        <PadForm products={list} assigned={assigned} />
      </Collapsible>
    </>
  );
}
