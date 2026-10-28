import type { ResolvedSocial } from "@/lib/settings";
import { FooterGame, type FooterGameLabels } from "./footer-game/FooterGame";
import styles from "./Footer.module.css";

export function Footer({
  rights, location, social, gameEnabled, game,
}: {
  rights: string;
  location: string;
  social: ResolvedSocial;
  /** Se puede apagar en /admin > Textos y botones > Pie de página. */
  gameEnabled: boolean;
  game: FooterGameLabels;
}) {
  return (
    <FooterGame enabled={gameEnabled} labels={game}>
      <span>© 2026 {rights} · {location}</span>
      <span className={styles.links}>
        <a href={social.instagram.url} rel="noopener">Instagram</a>
        <a href={social.tiktok.url} rel="noopener">TikTok</a>
        {/* Privacidad y Términos se enlazan cuando existan las páginas (fase 4). */}
      </span>
    </FooterGame>
  );
}
