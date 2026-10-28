import "server-only";

/** Lo que se guarda de GitHub en la ficha de un proyecto. */
export type GithubRepoData = {
  fullName: string; url: string; description: string | null; private: boolean; archived: boolean;
  defaultBranch: string; stars: number; openIssues: number; pushedAt: string | null;
  languages: { name: string; percent: number }[];
  lastCommit: { message: string; author: string | null; date: string | null; url: string } | null;
};
export type GithubData = {
  account: { login: string; type: string; url: string; avatar: string; name: string | null; publicRepos: number };
  repos: GithubRepoData[];
};
export type GithubRepoItem = { name: string; url: string; description: string | null; language: string | null; pushedAt: string | null; private: boolean; archived: boolean; fork: boolean };

export const ACCOUNT_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
const REPO_RE = /^[A-Za-z0-9._-]{1,100}$/;

export class GithubError extends Error {}

const API = "https://api.github.com";

/** Llama a la API de GitHub. El token (opcional) solo vive en el servidor y solo se envía a api.github.com. */
export async function gh<T>(path: string, raw = false): Promise<T> {
  const token = process.env.GITHUB_TOKEN;
  let res: Response;
  try {
    res = await fetch(API + path, {
      headers: {
        Accept: raw ? "application/vnd.github.raw+json" : "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "capital-games-portal",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new GithubError("No se pudo contactar a GitHub. Inténtalo de nuevo en un momento.");
  }
  if (res.status === 404) throw new GithubError("GitHub no encontró esa cuenta o repositorio (si es privado, el servidor necesita un token con permiso de lectura).");
  if (res.status === 401) throw new GithubError("El token de GitHub del servidor no es válido.");
  if (res.status === 403 || res.status === 429) {
    // 403 puede ser el límite de consultas o un token sin permiso sobre ese repositorio; se distinguen por el encabezado y el mensaje.
    if (res.headers.get("x-ratelimit-remaining") === "0" || res.status === 429) {
      throw new GithubError("GitHub limitó las consultas. Espera unos minutos o configura GITHUB_TOKEN en el servidor.");
    }
    const body = (await res.text().catch(() => "")).toLowerCase();
    if (body.includes("not accessible")) {
      throw new GithubError("El token de GitHub no tiene permiso para leer el contenido de este repositorio. Crea un token clásico con el permiso «repo», o uno de acceso fino con «Contents: Read-only» sobre los repositorios.");
    }
    throw new GithubError("GitHub rechazó la consulta (403). Revisa los permisos del token.");
  }
  if (!res.ok) throw new GithubError(`GitHub respondió con un error (${res.status}).`);
  return (raw ? await res.text() : await res.json()) as T;
}

type RawUser = { login: string; type: string; html_url: string; avatar_url: string; name: string | null; public_repos: number };
type RawRepo = {
  name: string; full_name: string; html_url: string; description: string | null; language: string | null; pushed_at: string | null;
  private: boolean; archived: boolean; fork?: boolean; default_branch: string; stargazers_count: number; open_issues_count: number;
};

async function getAccount(account: string): Promise<RawUser> {
  if (!ACCOUNT_RE.test(account)) throw new GithubError("El nombre de la cuenta de GitHub no es válido.");
  return gh<RawUser>(`/users/${account}`);
}

/** Repositorios de la cuenta, los más recientes primero (los privados solo si el token del servidor es de esa cuenta). */
export async function listRepos(account: string): Promise<GithubRepoItem[]> {
  const user = await getAccount(account);
  let path = `/users/${user.login}/repos?per_page=100&sort=pushed`;
  if (user.type === "Organization") path = `/orgs/${user.login}/repos?per_page=100&sort=pushed`;
  else if (process.env.GITHUB_TOKEN) {
    const me = await gh<{ login: string }>("/user").catch(() => null);
    if (me?.login.toLowerCase() === user.login.toLowerCase()) path = "/user/repos?per_page=100&sort=pushed&affiliation=owner";
  }
  const repos = await gh<RawRepo[]>(path);
  return repos.map((r) => ({ name: r.name, url: r.html_url, description: r.description, language: r.language, pushedAt: r.pushed_at, private: r.private, archived: r.archived, fork: !!r.fork }));
}

async function repoDetails(owner: string, repoName: string): Promise<GithubRepoData> {
  if (!REPO_RE.test(repoName)) throw new GithubError(`El nombre del repositorio «${repoName}» no es válido.`);
  const base = `/repos/${owner}/${repoName}`;
  const [repo, languages, commits] = await Promise.all([
    gh<RawRepo>(base),
    gh<Record<string, number>>(`${base}/languages`).catch(() => ({}) as Record<string, number>),
    gh<{ html_url: string; commit: { message: string; author: { name: string; date: string } | null } }[]>(`${base}/commits?per_page=1`).catch(() => []),
  ]);
  const total = Object.values(languages).reduce((a, b) => a + b, 0) || 1;
  const last = commits[0];
  return {
    fullName: repo.full_name, url: repo.html_url, description: repo.description, private: repo.private, archived: repo.archived,
    defaultBranch: repo.default_branch, stars: repo.stargazers_count, openIssues: repo.open_issues_count, pushedAt: repo.pushed_at,
    languages: Object.entries(languages).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([name, bytes]) => ({ name, percent: Math.round((bytes / total) * 100) })),
    lastCommit: last
      ? { message: last.commit.message.split(/\r?\n/)[0].slice(0, 160), author: last.commit.author?.name ?? null, date: last.commit.author?.date ?? null, url: last.html_url }
      : null,
  };
}

/** Datos de la cuenta y de cada uno de sus repositorios indicados (un proyecto puede tener varios: web, Android, iOS…). */
export async function syncGithub(account: string, repoNames: string[]): Promise<GithubData> {
  const user = await getAccount(account);
  const repos = await Promise.all(repoNames.map((n) => repoDetails(user.login, n)));
  return {
    account: { login: user.login, type: user.type, url: user.html_url, avatar: user.avatar_url, name: user.name, publicRepos: user.public_repos },
    repos,
  };
}

/** Saca "usuario" y "repositorio" de una dirección de github.com; null si no lo es. */
export function parseRepoUrl(url: string | null): { owner: string; repo: string } | null {
  const m = url?.match(/^https:\/\/github\.com\/([A-Za-z0-9-]+)\/([A-Za-z0-9._-]+?)(?:\.git)?\/?$/);
  return m ? { owner: m[1], repo: m[2] } : null;
}
