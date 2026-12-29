-- Ordo (B lists): elkaars agenda zien in de Planner, elk met een eigen kleur. Bjorns vraag 29/12/2026.
-- Uitvoeren in "Ecosysteem 2" (Be Strong), één keer, na Bjorns uitdrukkelijke "ja". Er verandert niets aan bestaande tabellen of rijen.
--
-- lists_agendas: één rij per gebruiker (id = de gebruiker zelf).
--   name = hoe de ander je ziet, color = je eigen kleur (null = de Ordo-kleur), shared = mag de ander je agenda zien (standaard niet).
--   events = kopie van wat er op je dagen staat, door Ordo zelf bijgehouden: lijst van [dag, begin, minuten, naam, kleur, vlaggen, id, herhaling, overgeslagen].
--   Notities, subtaken, Brain dump, trainingsantwoorden en de geheime Google-adressen staan er niet in; lists_tasks zelf blijft privé.
-- Lezen: je eigen rij, en die van wie in je huishouden zit als shared aan staat. Schrijven: alleen je eigen rij.
-- lists_samen_vink: een taak van je huisgenoot afvinken of terug openzetten, alleen als die zijn agenda met jou deelt. Meer kan de functie niet aanpassen.
begin;

create table public.lists_agendas (
  id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  color text check (color in ('rood', 'roze', 'paars', 'blauw', 'turkoois', 'groen')),
  shared boolean not null default false,
  events jsonb not null default '[]'::jsonb check (jsonb_typeof(events) = 'array' and octet_length(events::text) <= 600000),
  created_at timestamptz not null default now(), -- verwacht door lists_set_updated_at
  updated_at timestamptz not null default now()
);
create trigger lists_set_updated_at before insert or update on public.lists_agendas
  for each row execute function public.lists_set_updated_at();

-- Zit deze gebruiker in mijn huishouden? (security definer: de ledentabel zelf is voor niemand leesbaar)
create function public.lists_shares_with(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.lists_household_members a
    join public.lists_household_members b on b.household_id = a.household_id
    where a.user_id = auth.uid() and b.user_id = p_user)
$$;
revoke all on function public.lists_shares_with(uuid) from anon, public;
grant execute on function public.lists_shares_with(uuid) to authenticated;

alter table public.lists_agendas enable row level security;
revoke all on table public.lists_agendas from anon, authenticated, public;
grant select, insert, update, delete on table public.lists_agendas to authenticated;
create policy lists_agendas_select on public.lists_agendas for select to authenticated
  using (id = (select auth.uid()) or (shared and public.lists_shares_with(id)));
create policy lists_agendas_insert on public.lists_agendas for insert to authenticated
  with check (id = (select auth.uid()));
create policy lists_agendas_update on public.lists_agendas for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy lists_agendas_delete on public.lists_agendas for delete to authenticated
  using (id = (select auth.uid()));
-- Vlag 1 in events = klaar. p_next + p_next_id: de volgende keer van een herhalende taak, die meteen klaargezet wordt (zoals Ordo zelf doet).
-- Terug openzetten met p_next_id haalt die volgende keer weer weg en geeft de taak haar herhaling terug.
create function public.lists_samen_vink(p_task uuid, p_done boolean, p_day date default null, p_next date default null, p_next_id uuid default null)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  t public.lists_tasks;
  back text;
begin
  select k.* into t from public.lists_tasks k
    where k.id = p_task and not k.later and not k.archived and public.lists_shares_with(k.user_id)
      and exists (select 1 from public.lists_agendas a where a.id = k.user_id and a.shared)
    for update;
  if t.id is null or p_done is null then raise exception 'Deze taak kun je niet afvinken.' using errcode = '42501'; end if;
  if t.done = p_done then return; end if; -- al gebeurd, bv. op het andere toestel
  if p_done then
    if t.repeat is not null then
      if p_next is null or p_next_id is null or p_next <= coalesce(t.day, p_day, p_next - 1) then raise exception 'De volgende keer ontbreekt.' using errcode = '22023'; end if;
      insert into public.lists_tasks (id, user_id, name, link, later, day, start_time, minutes, notes, label, repeat, subtasks, skips, training, sort_order)
      values (p_next_id, t.user_id, t.name, t.link, false, p_next, t.start_time, t.minutes, t.notes, t.label, t.repeat,
        (select coalesce(jsonb_agg(x.s || '{"done": false}'::jsonb order by x.n), '[]'::jsonb) from jsonb_array_elements(t.subtasks) with ordinality x(s, n)),
        (select jsonb_agg(x.d order by x.d) from jsonb_array_elements_text(coalesce(t.skips, '[]'::jsonb)) x(d) where x.d > p_next::text),
        case when t.training ? 'template' then jsonb_build_object('template', t.training -> 'template') end, t.sort_order);
    end if;
    update public.lists_tasks set done = true, done_at = now(), day = coalesce(t.day, p_day), repeat = null where id = t.id;
  else
    if p_next_id is not null then
      delete from public.lists_tasks n where n.id = p_next_id and n.user_id = t.user_id and n.name = t.name and not n.done returning n.repeat into back;
    end if;
    update public.lists_tasks set done = false, done_at = null, repeat = coalesce(back, t.repeat) where id = t.id;
  end if;
  -- Een klus uit Huisvader volgt haar taak, zoals in Ordo zelf
  update public.lists_house h set done = p_done, done_at = case when p_done then now() end where h.task_id = t.id and h.user_id = t.user_id and h.done <> p_done;
  -- De kopie meteen bijwerken: het toestel van de ander staat misschien uit
  update public.lists_agendas a set events = (
    select coalesce(jsonb_agg(case when x.e ->> 6 = p_task::text
      then jsonb_set(x.e, '{5}', to_jsonb(case when p_done then (x.e ->> 5)::int | 1 else (x.e ->> 5)::int & ~1 end)) else x.e end order by x.n), '[]'::jsonb)
    from jsonb_array_elements(a.events) with ordinality x(e, n))
    where a.id = t.user_id;
end
$$;
revoke all on function public.lists_samen_vink(uuid, boolean, date, date, uuid) from anon, public;
grant execute on function public.lists_samen_vink(uuid, boolean, date, date, uuid) to authenticated;

alter publication supabase_realtime add table public.lists_agendas;

commit;
