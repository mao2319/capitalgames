import type { Dictionary } from "@/i18n/dictionaries";
import { SITE } from "@/lib/site";
import styles from "./Footer.module.css";

export function Footer({ t }: { t: Dictionary["footer"] }) {
  return (
    <footer className={styles.footer}>
      <span>© 2026 {t.rights} · {t.location}</span>
      <span className={styles.links}>
        <a href={SITE.instagram} rel="noopener">Instagram</a>
        <a href={SITE.tiktok} rel="noopener">TikTok</a>
        {/* Privacidad y Términos se enlazan cuando existan las páginas (fase 4). */}
      </span>
    </footer>
  );
}
