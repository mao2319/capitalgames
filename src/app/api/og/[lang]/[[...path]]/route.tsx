import { ImageResponse } from "next/og";
import { hasLocale } from "@/i18n/config";
import { getPage } from "@/lib/pages";

/** Imagen para compartir (1200 × 630) de cada página. El texto sale del contenido: no acepta texto libre por la URL. */
export async function GET(_: Request, { params }: { params: Promise<{ lang: string; path?: string[] }> }) {
  const { lang, path } = await params;
  const page = hasLocale(lang) ? await getPage(lang, path?.join("/") ?? "home") : null;
  if (!page) return new Response("Not found", { status: 404 });
  const heading = page.kind === "home" ? "Capital Games Colombia" : page.name;
  const dot = (background: string) => <div style={{ width: 20, height: 20, borderRadius: 10, background }} />;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#070A1F", color: "#F3EFE4", padding: 72 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24, fontSize: 30 }}>
          <div style={{ width: 144, height: 64, borderRadius: 9, background: "#F3EFE4", display: "flex", padding: 9 }}>
            <div style={{ flex: 1, background: "#0E1233", borderRadius: 5, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 12px" }}>
              <div style={{ width: 30, height: 12, borderRadius: 3, background: "#F3EFE4" }} />
              <div style={{ display: "flex", gap: 6 }}>{dot("#E5352B")}{dot("#19B5FF")}</div>
            </div>
          </div>
          {page.kind === "home" ? "Bogotá, Colombia" : "Capital Games Colombia"}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: heading.length > 40 ? 64 : 84, lineHeight: 1.05 }}>{heading}</div>
          <div style={{ fontSize: 32, lineHeight: 1.35, color: "#C9CEE6" }}>{page.description.slice(0, 170)}</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, headers: { "cache-control": "public, max-age=0, s-maxage=86400, stale-while-revalidate=604800" } },
  );
}
