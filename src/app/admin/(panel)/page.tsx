import Link from "next/link";
import { requireStaff } from "@/lib/admin";
import styles from "../admin.module.css";

export const metadata = { title: "Inicio" };

export default async function Dashboard() {
  const { supabase } = await requireStaff();

  const [all, live, leads] = await Promise.all([
    supabase.from("products").select("*", { count: "exact", head: true }),
    supabase.from("products").select("*", { count: "exact", head: true }).eq("status", "published"),
    supabase.from("leads").select("*", { count: "exact", head: true }).eq("status", "new"),
  ]);
  const products = all.count ?? 0;
  const published = live.count ?? 0;
  const newLeads = leads.count ?? 0;

  return (
    <>
      <h1>Inicio</h1>
      <div className={styles.stats}>
        <div><b>{published}</b><span>productos publicados de {products}</span></div>
        <div><b>{newLeads}</b><span>mensajes nuevos</span></div>
      </div>
      <h2>Qué puedes hacer aquí</h2>
      <ul className={styles.list}>
        <li>
          <Link href="/admin/productos">Productos</Link>: nombre, descripción, color, estado y el enlace al portal de
          cada producto (Plataforma 365 y Patria Milagro Game).
        </li>
      </ul>
      <p className={styles.hint}>
        Pronto: servicios, juegos, blog, clientes, mensajes, imágenes, SEO y ajustes del sitio.
      </p>
    </>
  );
}
