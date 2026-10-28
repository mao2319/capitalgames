/** Agrupa los repositorios de una cuenta en proyectos: ventas365.android y ventas365.apple son un solo proyecto «Ventas365». */

export type GroupRepo = { name: string; url: string; label: string; description: string | null; private: boolean };
export type RepoGroup = { name: string; slug: string; repos: GroupRepo[] };

// Sufijos que indican la plataforma de un repositorio, y la etiqueta que se le da.
const PLATFORM: Record<string, string> = {
  android: "Android", ios: "iOS", apple: "iOS", iphone: "iOS", swift: "iOS",
  web: "Web", front: "Web", frontend: "Web", site: "Web", portal: "Web",
  api: "API / Backend", back: "API / Backend", backend: "API / Backend", server: "API / Backend",
  unity: "Unity", game: "Juego", admin: "Administración", docs: "Documentación",
};

/** Separa «patriamilagroweb» en base «patriamilagro» y plataforma «web»; también «ventas365.android» o «ventas-365-ios». */
function split(repoName: string): { base: string; platform: string | null } {
  const lower = repoName.toLowerCase();
  const tokens = lower.split(/[-_.]+/).filter(Boolean);
  if (tokens.length > 1 && PLATFORM[tokens[tokens.length - 1]]) {
    return { base: tokens.slice(0, -1).join("-"), platform: tokens[tokens.length - 1] };
  }
  // Sufijo pegado al nombre, solo si queda una base razonable (patriamilagroweb → patriamilagro + web).
  for (const word of Object.keys(PLATFORM).sort((a, b) => b.length - a.length)) {
    if (tokens.length === 1 && lower.endsWith(word) && lower.length - word.length >= 5) {
      return { base: lower.slice(0, -word.length), platform: word };
    }
  }
  return { base: tokens.join("-") || lower, platform: null };
}

export const slugify = (text: string) =>
  text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

const pretty = (base: string) => base.split("-").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");

/** Agrupa por base del nombre. Los grupos quedan en el orden del primer repositorio (los más recientes primero). */
export function groupRepos(repos: { name: string; url: string; description: string | null; private: boolean }[]): RepoGroup[] {
  const groups = new Map<string, RepoGroup>();
  for (const r of repos) {
    const { base, platform } = split(r.name);
    const slug = slugify(base) || slugify(r.name);
    const g = groups.get(slug) ?? { name: pretty(base || r.name), slug, repos: [] };
    g.repos.push({ name: r.name, url: r.url, label: platform ? PLATFORM[platform] : "", description: r.description, private: r.private });
    groups.set(slug, g);
  }
  return [...groups.values()];
}
