import { ext } from "@/components/ext";
import type { HomeProduct, PadSlots } from "@/content/catalog";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { button, loc, type Raw } from "@/lib/settings";
import { whatsappUrl } from "@/lib/site";
import { HeroStage } from "./HeroStage";
import { Sky } from "./Sky";
import styles from "./hero.module.css";

/** Portada. Todos los textos y los dos botones se editan en /admin (Textos y botones > Inicio). */
export function Hero({ locale, t, raw, products, slots }: { locale: Locale; t: Dictionary; raw: Raw; products: readonly HomeProduct[]; slots: PadSlots }) {
  const primary = button(raw, "hero", "btn1_label", "btn1_url", locale, { label: t.cta.whatsapp, href: whatsappUrl() });
  const secondary = button(raw, "hero", "btn2_label", "btn2_url", locale, { label: t.cta.products, href: "#productos" });
  const stageLabels = { ...t.hero, padHint: loc(raw, "hero", "hint", locale, t.hero.padHint) };

  return (
    <section className={styles.hero} id="inicio" aria-labelledby="titulo">
      <Sky />
      <div className={styles.inner}>
        <div className={styles.copy}>
          <h1 id="titulo">
            {loc(raw, "hero", "line1", locale, t.hero.line1)}
            <br />
            <em>{loc(raw, "hero", "line2", locale, t.hero.line2)}</em>
          </h1>
          <p>{loc(raw, "hero", "text", locale, t.hero.text)}</p>
          <div className={styles.cta}>
            <a className="btn btn-sun" href={primary.href} {...ext(primary.external)}>{primary.label}</a>
            <a className="btn btn-line" href={secondary.href} {...ext(secondary.external)}>{secondary.label}</a>
          </div>
        </div>
        {products.length > 0 && <HeroStage locale={locale} labels={stageLabels} products={products} slots={slots} />}
      </div>
    </section>
  );
}
