-- Ordo (B lists): gegevens van een training bij een taak, Bjorns vraag 23/12/2026.
-- Uitvoeren in "Ecosysteem 2" (Be Strong), na Bjorns uitdrukkelijke "ja". Herhaalbaar. Er verandert geen enkele taak.
-- training = { template: template uit Athanor, check: goed | slecht | pijn | ziek | kort, pain: plek, on: dag van het antwoord, was: duur vóór "Kort" }.
-- Athanor leest deze kolom, alleen Ordo schrijft ze. De regels van lists_tasks (alleen je eigen taken) gelden ook hier.
begin;
alter table public.lists_tasks add column if not exists training jsonb;
alter table public.lists_tasks drop constraint if exists lists_tasks_training_check;
alter table public.lists_tasks add constraint lists_tasks_training_check check (training is null or jsonb_typeof(training) = 'object');
commit;
