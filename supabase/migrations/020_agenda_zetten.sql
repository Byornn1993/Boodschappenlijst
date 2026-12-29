-- Ordo (B lists): een taak in de agenda van je huisgenoot zetten. Bjorns vraag 29/12/2026.
-- Uitvoeren in "Ecosysteem 2" (Be Strong), één keer, na Bjorns uitdrukkelijke "ja". Er verandert geen enkele bestaande taak.
--
-- lists_tasks.added_by = wie de taak erin zette, als dat iemand anders is dan de eigenaar (leeg = jijzelf).
-- lists_samen_zet: nieuwe taak in de agenda van je huisgenoot, alleen als die zijn agenda met jou deelt. Daarna is het een gewone taak van die persoon.
-- lists_samen_weg: een taak die jij erin zette er weer uithalen, zolang ze niet afgevinkt is. Andere taken kan de functie niet wissen.
-- In events (019) betekent vlag 8: door de huisgenoot erin gezet.
begin;

alter table public.lists_tasks add column added_by uuid references auth.users (id) on delete set null;
create index lists_tasks_added_by_idx on public.lists_tasks (added_by) where added_by is not null;

create function public.lists_samen_zet(p_user uuid, p_id uuid, p_name text, p_day date, p_start time default null, p_minutes int default null, p_label text default null)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  v_name text := btrim(p_name);
  v_prev double precision;
  v_next double precision;
begin
  if me is null or p_user is null or p_user = me or not public.lists_shares_with(p_user)
    or not exists (select 1 from public.lists_agendas a where a.id = p_user and a.shared) then
    raise exception 'In deze agenda kun je niets zetten.' using errcode = '42501';
  end if;
  if p_id is null or p_day is null or p_day not between current_date - 400 and current_date + 4000 or coalesce(char_length(v_name), 0) not between 1 and 200
    or (p_label is not null and p_label not in ('rood', 'roze', 'paars', 'blauw', 'turkoois', 'groen')) then
    raise exception 'Deze taak klopt niet.' using errcode = '22023';
  end if;
  if (select count(*) from public.lists_tasks k where k.added_by = me and k.created_at > now() - interval '1 day') >= 200 then
    raise exception 'Te veel taken op één dag.' using errcode = '54000';
  end if;
  -- Met een uur: tussen de taken van die dag, op volgorde van uur. Zonder uur: onderaan.
  select max(k.sort_order) into v_prev from public.lists_tasks k
    where k.user_id = p_user and k.day = p_day and not k.later and not k.archived and (p_start is null or k.start_time <= p_start);
  select min(k.sort_order) into v_next from public.lists_tasks k
    where k.user_id = p_user and k.day = p_day and not k.later and not k.archived and k.sort_order > coalesce(v_prev, '-Infinity'::double precision);
  insert into public.lists_tasks (id, user_id, name, later, day, start_time, minutes, label, sort_order, added_by)
  values (p_id, p_user, v_name, false, p_day, p_start, p_minutes, p_label,
    case when v_prev is null and v_next is null then 1 when v_next is null then v_prev + 1 when v_prev is null then v_next - 1 else (v_prev + v_next) / 2 end, me);
  -- De kopie meteen bijwerken: het toestel van de ander staat misschien uit
  update public.lists_agendas a set events = a.events || jsonb_build_array(jsonb_build_array(p_day::text,
      case when p_start is null then null else (extract(hour from p_start) * 60 + extract(minute from p_start))::int end, p_minutes, v_name, coalesce(p_label, ''), 8, p_id::text))
    where a.id = p_user;
end
$$;
revoke all on function public.lists_samen_zet(uuid, uuid, text, date, time, int, text) from anon, public;
grant execute on function public.lists_samen_zet(uuid, uuid, text, date, time, int, text) to authenticated;

create function public.lists_samen_weg(p_task uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_owner uuid;
begin
  delete from public.lists_tasks k where k.id = p_task and k.added_by = auth.uid() and not k.done and public.lists_shares_with(k.user_id)
    returning k.user_id into v_owner;
  if v_owner is null then raise exception 'Deze taak kun je niet verwijderen.' using errcode = '42501'; end if;
  update public.lists_agendas a set events = (
    select coalesce(jsonb_agg(x.e order by x.n), '[]'::jsonb) from jsonb_array_elements(a.events) with ordinality x(e, n) where x.e ->> 6 is distinct from p_task::text)
    where a.id = v_owner;
end
$$;
revoke all on function public.lists_samen_weg(uuid) from anon, public;
grant execute on function public.lists_samen_weg(uuid) to authenticated;

commit;
