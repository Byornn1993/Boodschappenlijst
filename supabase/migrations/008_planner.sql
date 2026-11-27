-- B Lists: Thuis wordt een planner in de stijl van Ellie (dagkolommen + Brain dump)
-- Uitvoeren in het Supabase-project "Ecosysteem 2" (Be Strong), één keer.
-- Voegt alleen nieuwe kolommen toe aan lists_tasks. Geen enkele bestaande taak verandert:
--   later = true  -> staat in de Brain dump (zoals vroeger "Later")
--   later = false -> staat op een dag; zonder dag (alle bestaande taken) = vandaag
-- RLS, rechten, de trigger en Realtime van lists_tasks blijven zoals ze zijn.

begin;

alter table public.lists_tasks
  add column day date,                                   -- geplande dag, leeg = vandaag (of Brain dump als later = true)
  add column start_time time,                            -- begintijd, leeg = geen vast uur
  add column minutes integer check (minutes between 1 and 1440), -- hoe lang het duurt
  add column notes text check (char_length(notes) <= 4000),
  add column subtasks jsonb not null default '[]'::jsonb check (jsonb_typeof(subtasks) = 'array'),
  add column label text check (char_length(label) between 1 and 40),
  add column repeat text check (repeat in ('day', 'weekday', 'week', 'month'));

create index lists_tasks_user_day_idx on public.lists_tasks (user_id, day);

commit;
