import Link from "next/link";
import type { SocialLink } from "@/lib/settings";
import { FooterGame, type FooterGameLabels } from "./footer-game/FooterGame";
import styles from "./Footer.module.css";

export function Footer({
  pages, rights, location, social, gameEnabled, game,
}: {
  pages: { label: string; links: { href: string; name: string }[] };
  rights: string;
  location: string;
  social: SocialLink[];
  /** Se puede apagar en /admin > Textos y botones > Pie de página. */
  gameEnabled: boolean;
  game: FooterGameLabels;
}) {
  return (
    <FooterGame enabled={gameEnabled} labels={game}>
      <nav className={styles.pages} aria-label={pages.label}>
        {pages.links.map((l) => <Link key={l.href} href={l.href}>{l.name}</Link>)}
      </nav>
      <span>© 2026 {rights} · {location}</span>
      <span className={styles.links}>
        {social.map((n) => (
          <a key={n.url} href={n.url} target="_blank" rel="noopener noreferrer">{n.name}</a>
        ))}
      </span>
    </FooterGame>
  );
}
