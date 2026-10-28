-- Datos de GitHub de cada proyecto, traídos de la API de GitHub desde /admin/proyectos ("Conectar con GitHub").
-- Es una copia de lo que GitHub informa públicamente (o con el permiso de lectura del token del servidor); no guarda claves.
alter table public.projects
  add column github_data jsonb check (github_data is null or jsonb_typeof(github_data) = 'object'),
  add column github_synced_at timestamptz;

comment on column public.projects.github_data is 'Cuenta y repositorio según GitHub: descripción, lenguajes, último commit, issues, visibilidad.';
