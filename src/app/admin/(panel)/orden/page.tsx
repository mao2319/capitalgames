import { requireStaff } from "@/lib/admin";
import { layoutOf, type Raw } from "@/lib/settings";
import { Collapsible } from "../../Collapsible";
import { LayoutForm } from "./LayoutForm";
import styles from "../../admin.module.css";

export const metadata = { title: "Orden de secciones" };

export default async function OrderPage() {
  const { supabase, role } = await requireStaff();
  if (role !== "admin") {
    return (
      <>
        <h1>Orden de secciones</h1>
        <p className={styles.hint}>Solo un administrador puede cambiar el orden de las secciones.</p>
      </>
    );
  }

  const { data } = await supabase.from("site_settings").select("value").eq("key", "layout").maybeSingle();
  const { order, hidden } = layoutOf({ layout: (data?.value ?? {}) as Record<string, unknown> } as Raw);

  return (
    <>
      <h1>Orden de secciones</h1>
      <p className={styles.hint}>
        Cambia el orden en que aparecen las secciones del inicio y oculta las que no quieras mostrar. El menú de
        navegación sigue el mismo orden. Los cambios se ven al guardar.
      </p>
      <Collapsible title="Secciones del inicio" summary="Sube, baja y muestra u oculta cada sección" defaultOpen>
        <LayoutForm initialOrder={order} initialHidden={[...hidden]} />
      </Collapsible>
    </>
  );
}
