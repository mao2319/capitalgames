import { llmsIndex, textResponse } from "@/lib/agents";
import { listPages } from "@/lib/pages";
import { abs } from "@/lib/seo";
import { getSiteSettings } from "@/lib/settings";

export async function GET() {
  const [pages, raw] = await Promise.all([listPages("es"), getSiteSettings()]);
  return textResponse(`${llmsIndex(pages, raw, "es")}\n## Optional\n\n- [Todo el contenido en un archivo](${abs("/llms-full.txt")})\n- [English version](${abs("/en/index.md")})\n`);
}
