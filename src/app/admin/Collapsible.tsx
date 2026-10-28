import type { CSSProperties, ReactNode } from "react";
import styles from "./admin.module.css";

/**
 * Bloque que se pliega y se despliega (con <details>, sin JavaScript), para ver solo la parte que se está
 * administrando. `summary` es una línea de resumen visible aun con el bloque cerrado.
 */
export function Collapsible({
  title, summary, badge, tone, accent, defaultOpen = false, nested = false, children,
}: {
  title: ReactNode;
  summary?: ReactNode;
  badge?: ReactNode;
  /** Color de la etiqueta según el estado: production, development, planned, paused, retired. */
  tone?: "production" | "development" | "planned" | "paused" | "retired";
  /** Color del título (cualquier color CSS), para distinguir secciones. */
  accent?: string;
  defaultOpen?: boolean;
  nested?: boolean;
  children: ReactNode;
}) {
  return (
    <details className={`${styles.fold} ${nested ? styles.foldNested : ""}`} open={defaultOpen} style={accent ? ({ "--accent": accent } as CSSProperties) : undefined}>
      <summary>
        <span className={styles.foldHead}>
          <span className={styles.foldTitle}>{title}</span>
          {summary && <span className={styles.foldSummary}>{summary}</span>}
        </span>
        {badge && <span className={`${styles.badge} ${tone ? styles[`tone_${tone}`] : ""}`}>{badge}</span>}
        <span className={styles.chevron} aria-hidden="true" />
      </summary>
      <div className={styles.foldBody}>{children}</div>
    </details>
  );
}
