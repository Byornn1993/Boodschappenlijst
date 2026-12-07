-- Ordo (B lists): Huisvader krijgt een beschrijving en subtaken (Bjorns keuze 7/12/2026, optie C).
-- Uitvoeren in "Ecosysteem 2" (Be Strong), één keer, na Bjorns uitdrukkelijke "ja". Alleen twee kolommen erbij: er gaat niets verloren.
-- subtasks = zelfde vorm als lists_tasks.subtasks: [{ "id": "...", "name": "...", "done": false }]
begin;
alter table public.lists_house
  add column notes text check (char_length(notes) <= 4000),
  add column subtasks jsonb not null default '[]'::jsonb check (jsonb_typeof(subtasks) = 'array');
commit;
