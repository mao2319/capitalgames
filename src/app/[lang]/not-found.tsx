import Link from "next/link";
import { PAGE_UI } from "@/content/pages";
import { getLocale } from "@/i18n/dictionaries";

export default async function NotFound() {
  const locale = await getLocale();
  const t = PAGE_UI[locale];
  return (
    <section style={{ minHeight: "70vh", display: "grid", placeContent: "center", gap: 24, justifyItems: "center", padding: "120px var(--gutter)", textAlign: "center" }}>
      <h1>{t.notFound}</h1>
      <Link className="btn btn-sun" href={`/${locale}`}>{t.back}</Link>
    </section>
  );
}
