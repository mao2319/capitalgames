import Link from "next/link";
import { Suspense } from "react";
import { requireStaff } from "@/lib/admin";
import { signOut } from "../actions";
import styles from "../admin.module.css";

// Leer la sesión usa cookies, así que va dentro de Suspense (Cache Components).
async function Shell({ children }: { children: React.ReactNode }) {
  const { email, role } = await requireStaff();
  return (
    <div className={styles.shell}>
      <aside className={styles.side}>
        <div className={styles.sideTop}>
          <Link href="/admin" className={styles.brand}>Administración</Link>
          <form action={signOut} className={styles.signOut}>
            <button type="submit">Cerrar sesión</button>
          </form>
        </div>
        <nav aria-label="Módulos" className={styles.nav}>
          <Link href="/admin">Inicio</Link>
          <Link href="/admin/orden">Orden de secciones</Link>
          <Link href="/admin/textos">Textos y botones</Link>
          <Link href="/admin/productos">Productos</Link>
          <Link href="/admin/control">Control remoto</Link>
          <Link href="/admin/servicios">Lo que construimos</Link>
          <Link href="/admin/clientes">Clientes</Link>
          <Link href="/admin/contacto">Redes sociales</Link>
          <Link href="/admin/blog">Blog</Link>
          <Link href="/admin/paginas">Páginas y SEO</Link>
          <Link href="/admin/proyectos">Proyectos</Link>
          <Link href="/admin/letsgo">Lets Go MyCar</Link>
        </nav>
        <div className={styles.user}>
          <span>{email}</span>
          <small>{role === "admin" ? "Administrador" : "Editor"}</small>
        </div>
      </aside>
      <main className={styles.main}>{children}</main>
    </div>
  );
}

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p className={styles.loading}>Cargando…</p>}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}
