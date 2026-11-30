-- Ordo (B lists): Google Agenda tonen in de Planner.
-- Uitvoeren in het Supabase-project "Ecosysteem 2" (Be Strong), één keer. Maakt alleen een nieuwe tabel; bestaande tabellen en data worden niet geraakt.
-- Per gebruiker de geheime iCal-adressen van zijn agenda's. Alleen de eigenaar kan ze lezen (RLS).
-- De edge function lists-gcal leest deze tabel met de login van de gebruiker en haalt de agenda's op (alleen lezen).

begin;

create table public.lists_calendar_feeds (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  url text not null check (url ~ '^https://calendar\.google\.com/calendar/ical/' and char_length(url) <= 600),
  color text check (color ~ '^#[0-9A-Fa-f]{6}$'),
  enabled boolean not null default true,
  sort_order double precision,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index lists_calendar_feeds_user_id_idx on public.lists_calendar_feeds (user_id);

create trigger lists_set_updated_at before insert or update on public.lists_calendar_feeds
  for each row execute function public.lists_set_updated_at();

alter table public.lists_calendar_feeds enable row level security;

revoke all on table public.lists_calendar_feeds from anon, authenticated, public;
grant select, insert, update, delete on table public.lists_calendar_feeds to authenticated;

create policy lists_calendar_feeds_select on public.lists_calendar_feeds for select to authenticated
  using (user_id = (select auth.uid()));
create policy lists_calendar_feeds_insert on public.lists_calendar_feeds for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy lists_calendar_feeds_update on public.lists_calendar_feeds for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy lists_calendar_feeds_delete on public.lists_calendar_feeds for delete to authenticated
  using (user_id = (select auth.uid()));

alter publication supabase_realtime add table public.lists_calendar_feeds;

commit;
