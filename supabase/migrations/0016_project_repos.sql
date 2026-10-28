-- Un proyecto puede tener varios repositorios de GitHub (web, Android, iOS, API…): cada uno con su etiqueta.
-- repos = [{ "url": "https://github.com/cuenta/repo", "label": "Android" }]
alter table public.projects
  add column repos jsonb not null default '[]' check (jsonb_typeof(repos) = 'array');

update public.projects
set repos = jsonb_build_array(jsonb_build_object('url', repo_url, 'label', ''))
where repo_url is not null;

alter table public.projects drop column repo_url;

-- La copia de datos de GitHub cambia de forma (ahora es una lista de repositorios): se vuelve a traer desde el panel.
update public.projects set github_data = null, github_synced_at = null;
