import Link from "next/link";
import { requireStaff } from "@/lib/admin";
import styles from "../admin.module.css";

export const metadata = { title: "Inicio" };

export default async function Dashboard() {
  const { supabase } = await requireStaff();

  const [all, live, services, leads] = await Promise.all([
    supabase.from("products").select("*", { count: "exact", head: true }),
    supabase.from("products").select("*", { count: "exact", head: true }).eq("status", "published"),
    supabase.from("services").select("*", { count: "exact", head: true }).eq("status", "published"),
    supabase.from("leads").select("*", { count: "exact", head: true }).eq("status", "new"),
  ]);

  return (
    <>
      <h1>Inicio</h1>
      <div className={styles.stats}>
        <div><b>{live.count ?? 0}</b><span>productos publicados de {all.count ?? 0}</span></div>
        <div><b>{services.count ?? 0}</b><span>servicios publicados</span></div>
        <div><b>{leads.count ?? 0}</b><span>mensajes nuevos</span></div>
      </div>

      <h2>Qué puedes hacer aquí</h2>
      <nav aria-label="Atajos" className={styles.modules}>
        <Link href="/admin/orden"><b>Orden de secciones</b><span>Subir, bajar y ocultar las secciones del inicio.</span></Link>
        <Link href="/admin/textos"><b>Textos y botones</b><span>Los textos, botones y enlaces de cada sección, en español y en inglés.</span></Link>
        <Link href="/admin/productos"><b>Productos</b><span>Crear y editar productos y categorías de Plataforma 365, con su enlace y sus banners de escritorio y móvil.</span></Link>
        <Link href="/admin/control"><b>Control remoto</b><span>Elegir qué producto abre cada botón (START, A, B, X, Y, L, R, L3, R3), con vista previa.</span></Link>
        <Link href="/admin/servicios"><b>Lo que construimos</b><span>Categorías y servicios de esa sección del inicio.</span></Link>
        <Link href="/admin/clientes"><b>Clientes</b><span>Nuestros clientes: logo, nombre y reseña de cada uno.</span></Link>
        <Link href="/admin/contacto"><b>Redes sociales</b><span>Los enlaces de Instagram y TikTok.</span></Link>
        <Link href="/admin/proyectos"><b>Proyectos</b><span>Información interna de cada proyecto: estado, tecnologías, repositorio, dominios y administradores.</span></Link>
      </nav>
      <p className={styles.hint}>Pronto: juegos, blog, clientes, mensajes, imágenes y SEO.</p>
    </>
  );
}
