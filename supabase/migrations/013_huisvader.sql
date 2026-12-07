-- Ordo (B lists): nieuwe lijst Huisvader, Challenges en Later kopen weg (Bjorns keuze 7/12/2026).
-- Uitvoeren in het Supabase-project "Ecosysteem 2" (Be Strong), één keer, PAS NA een back-up van
-- lists_challenges en lists_wishlist (B lists/import/) en Bjorns uitdrukkelijke "ja": de twee tabellen worden gewist.
--
-- 1. lists_house: klussen in en rond het huis, alleen van jezelf (zoals de Planner, niet gedeeld).
--    kind = onderhoud | herstelling | nieuw; yearly = komt een jaar na het afvinken vanzelf terug;
--    task_id = de Planner-taak die via "Plan in" gemaakt is (geen foreign key: taak wissen laat de klus staan).
-- 2. lists_tasks.link: 'ch' en 'buy' bestaan niet meer, 'house' komt erbij. Taken die aan Challenges of
--    Later kopen gekoppeld waren, blijven staan zonder koppeling.
-- 3. lists_challenges en lists_wishlist (en hun policies, triggers, Realtime) verdwijnen.
begin;

create table public.lists_house (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 200),
  kind text not null default 'onderhoud' check (kind in ('onderhoud', 'herstelling', 'nieuw')),
  yearly boolean not null default false,
  done boolean not null default false,
  done_at timestamptz,
  sort_order double precision,
  task_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index lists_house_user_id_idx on public.lists_house (user_id);
create trigger lists_set_updated_at before insert or update on public.lists_house
  for each row execute function public.lists_set_updated_at();

alter table public.lists_house enable row level security;
revoke all on table public.lists_house from anon, public;
grant select, insert, update, delete on table public.lists_house to authenticated;
revoke truncate, references, trigger on table public.lists_house from authenticated;
create policy lists_house_select on public.lists_house for select to authenticated
  using (user_id = (select auth.uid()));
create policy lists_house_insert on public.lists_house for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy lists_house_update on public.lists_house for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy lists_house_delete on public.lists_house for delete to authenticated
  using (user_id = (select auth.uid()));
alter publication supabase_realtime add table public.lists_house;

update public.lists_tasks set link = null where link in ('ch', 'buy');
alter table public.lists_tasks drop constraint lists_tasks_link_check;
alter table public.lists_tasks add constraint lists_tasks_link_check check (link in ('list', 'house'));

-- Bjorns keuze 7/12: wat nog niet gekocht was in Later kopen, gaat mee naar Huisvader als "nieuw".
insert into public.lists_house (user_id, name, kind, sort_order, created_at)
  select user_id, name, 'nieuw', sort_order, created_at from public.lists_wishlist where not bought;

drop table public.lists_challenges;
drop table public.lists_wishlist;

commit;
