-- Juegos nuevos de Lets Go MyCar editables en el panel: Chistes y Audiolibros.
alter table public.letsgo_knowledge drop constraint if exists letsgo_knowledge_name_check;
alter table public.letsgo_knowledge add constraint letsgo_knowledge_name_check
  check (name in ('trivia', 'millionaire', 'hangman', 'genie', 'animals', 'films', 'ispy', 'jokes', 'audiobooks'));
