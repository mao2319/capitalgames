import type { SocialLink } from "@/lib/settings";
import { FooterGame, type FooterGameLabels } from "./footer-game/FooterGame";
import styles from "./Footer.module.css";

export function Footer({
  rights, location, social, gameEnabled, game,
}: {
  rights: string;
  location: string;
  social: SocialLink[];
  /** Se puede apagar en /admin > Textos y botones > Pie de página. */
  gameEnabled: boolean;
  game: FooterGameLabels;
}) {
  return (
    <FooterGame enabled={gameEnabled} labels={game}>
      <span>© 2026 {rights} · {location}</span>
      <span className={styles.links}>
        {social.map((n) => (
          <a key={n.url} href={n.url} target="_blank" rel="noopener noreferrer">{n.name}</a>
        ))}
        {/* Privacidad y Términos se enlazan cuando existan las páginas (fase 4). */}
      </span>
    </FooterGame>
  );
}
