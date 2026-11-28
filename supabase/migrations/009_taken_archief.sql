-- B Lists: Opruimen archiveert afgevinkte taken in plaats van ze te wissen, zodat Analytics het hele jaar kan tonen.
-- Uitvoeren in het Supabase-project "Ecosysteem 2" (Be Strong), één keer. Voegt alleen een kolom toe; bestaande taken: archived = false.
begin;
alter table public.lists_tasks add column archived boolean not null default false;
commit;
