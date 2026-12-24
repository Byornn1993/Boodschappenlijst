-- Ordo (B lists): één dag uit een herhaling halen, Bjorns vraag 24/12/2026.
-- Uitvoeren in "Ecosysteem 2" (Be Strong), na Bjorns uitdrukkelijke "ja". Herhaalbaar. Er verandert geen enkele taak.
-- skips = lijst van dagen ("2027-02-03") waarop een herhalende taak niet komt. null = geen.
begin;
alter table public.lists_tasks add column if not exists skips jsonb;
alter table public.lists_tasks drop constraint if exists lists_tasks_skips_check;
alter table public.lists_tasks add constraint lists_tasks_skips_check check (skips is null or jsonb_typeof(skips) = 'array');
commit;
