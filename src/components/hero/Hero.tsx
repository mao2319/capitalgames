import type { HomeProduct, PadSlots } from "@/content/catalog";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries";
import { ext } from "@/components/ext";
import type { ResolvedButton } from "@/lib/settings";
import { HeroStage } from "./HeroStage";
import { Sky } from "./Sky";
import styles from "./hero.module.css";

export function Hero({ locale, t, products, slots, cta }: { locale: Locale; t: Dictionary; products: readonly HomeProduct[]; slots: PadSlots; cta: ResolvedButton }) {
  return (
    <section className={styles.hero} id="inicio" aria-labelledby="titulo">
      <Sky />
      <div className={styles.inner}>
        <div className={styles.copy}>
          <h1 id="titulo">
            {t.hero.line1}
            <br />
            <em>{t.hero.line2}</em>
          </h1>
          <p>{t.hero.text}</p>
          <div className={styles.cta}>
            <a className="btn btn-sun" href={cta.href} {...ext(cta.external)}>{cta.label}</a>
            <a className="btn btn-line" href="#productos">{t.cta.products}</a>
          </div>
        </div>
        {products.length > 0 && <HeroStage locale={locale} labels={t.hero} products={products} slots={slots} />}
      </div>
    </section>
  );
}
