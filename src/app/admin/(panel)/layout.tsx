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
        <Link href="/admin" className={styles.brand}>Administración</Link>
        <nav aria-label="Módulos">
          <Link href="/admin">Inicio</Link>
          <Link href="/admin/productos">Productos</Link>
        </nav>
        <div className={styles.user}>
          <span>{email}</span>
          <small>{role === "admin" ? "Administrador" : "Editor"}</small>
          <form action={signOut}><button type="submit">Cerrar sesión</button></form>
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
