import type { Dictionary } from "@/i18n/dictionaries";
import type { ResolvedSocial } from "@/lib/settings";
import styles from "./Footer.module.css";

export function Footer({ t, social }: { t: Dictionary["footer"]; social: ResolvedSocial }) {
  return (
    <footer className={styles.footer}>
      <span>© 2026 {t.rights} · {t.location}</span>
      <span className={styles.links}>
        <a href={social.instagram.url} rel="noopener">Instagram</a>
        <a href={social.tiktok.url} rel="noopener">TikTok</a>
        {/* Privacidad y Términos se enlazan cuando existan las páginas (fase 4). */}
      </span>
    </footer>
  );
}
