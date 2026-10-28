import type { ReactNode } from "react";
import styles from "./admin.module.css";

/**
 * Bloque que se pliega y se despliega (con <details>, sin JavaScript), para ver solo la parte que se está
 * administrando. `summary` es una línea de resumen visible aun con el bloque cerrado.
 */
export function Collapsible({
  title, summary, badge, defaultOpen = false, nested = false, children,
}: {
  title: ReactNode;
  summary?: ReactNode;
  badge?: ReactNode;
  defaultOpen?: boolean;
  nested?: boolean;
  children: ReactNode;
}) {
  return (
    <details className={`${styles.fold} ${nested ? styles.foldNested : ""}`} open={defaultOpen}>
      <summary>
        <span className={styles.foldHead}>
          <span className={styles.foldTitle}>{title}</span>
          {summary && <span className={styles.foldSummary}>{summary}</span>}
        </span>
        {badge && <span className={styles.badge}>{badge}</span>}
        <span className={styles.chevron} aria-hidden="true" />
      </summary>
      <div className={styles.foldBody}>{children}</div>
    </details>
  );
}
