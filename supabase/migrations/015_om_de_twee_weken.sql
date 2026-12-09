-- Ordo (B lists): taken kunnen ook "om de 10 dagen" (werkcyclus) en "om de 2 weken" (huisvuil en PMD) herhalen, 9/12/2026.
-- Uitvoeren in "Ecosysteem 2" (Be Strong), na Bjorns uitdrukkelijke "ja". Herhaalbaar.
-- Alleen de toegelaten waarden van lists_tasks.repeat worden uitgebreid met 'tenday' en 'biweek'. Er verandert geen enkele taak.
begin;
alter table public.lists_tasks drop constraint if exists lists_tasks_repeat_check;
alter table public.lists_tasks add constraint lists_tasks_repeat_check check (repeat in ('day', 'weekday', 'week', 'tenday', 'biweek', 'month'));
commit;
