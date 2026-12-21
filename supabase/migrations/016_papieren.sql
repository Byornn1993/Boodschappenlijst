-- Ordo (B lists): nieuwe lijst Papieren (administratie) met foto's of scans, Bjorns keuze 21/12/2026.
-- Uitvoeren in "Ecosysteem 2" (Be Strong), één keer, na Bjorns uitdrukkelijke "ja". Er verandert niets aan bestaande tabellen.
--
-- 1. lists_docs: garanties, contracten, verzekeringen en belastingpapieren, alleen van jezelf (zoals Huisvader, niet gedeeld).
--    kind = garantie | contract | verzekering | belasting; begins/ends = datums; notice = opzegtermijn in maanden;
--    renew = verlengt vanzelf (jaarlijks); amount + per = bedrag en hoe vaak; task_id = Planner-taak via "Plan in" (geen foreign key);
--    files = lijst bijlagen [{id, name, type, size, path, at, w, h}]. Het bestand zelf staat in Storage, niet in de tabel.
-- 2. Storage-bucket lists-docs (privé, max. 5 MB per bestand, alleen jpeg, png, webp en pdf).
--    Elk bestand staat onder <user_id>/...; je kunt alleen je eigen map lezen, schrijven en wissen.
begin;

create table public.lists_docs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 200),
  kind text not null default 'contract' check (kind in ('garantie', 'contract', 'verzekering', 'belasting')),
  party text check (char_length(party) <= 200),
  ref text check (char_length(ref) <= 200),
  begins date,
  ends date,
  notice smallint not null default 0 check (notice between 0 and 24),
  renew boolean not null default false,
  amount numeric(12, 2) check (amount >= 0),
  per text not null default 'maand' check (per in ('maand', 'kwartaal', 'jaar', 'eenmalig')),
  notes text check (char_length(notes) <= 4000),
  files jsonb not null default '[]'::jsonb check (jsonb_typeof(files) = 'array' and jsonb_array_length(files) <= 40),
  task_id uuid,
  sort_order double precision,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index lists_docs_user_id_idx on public.lists_docs (user_id);
create trigger lists_set_updated_at before insert or update on public.lists_docs
  for each row execute function public.lists_set_updated_at();

alter table public.lists_docs enable row level security;
revoke all on table public.lists_docs from anon, public;
grant select, insert, update, delete on table public.lists_docs to authenticated;
revoke truncate, references, trigger on table public.lists_docs from authenticated;
create policy lists_docs_select on public.lists_docs for select to authenticated
  using (user_id = (select auth.uid()));
create policy lists_docs_insert on public.lists_docs for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy lists_docs_update on public.lists_docs for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy lists_docs_delete on public.lists_docs for delete to authenticated
  using (user_id = (select auth.uid()));
alter publication supabase_realtime add table public.lists_docs;

-- Bijlagen: privé-bucket, map per gebruiker
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('lists-docs', 'lists-docs', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
  on conflict (id) do nothing;
create policy lists_docs_files_select on storage.objects for select to authenticated
  using (bucket_id = 'lists-docs' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy lists_docs_files_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'lists-docs' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy lists_docs_files_update on storage.objects for update to authenticated
  using (bucket_id = 'lists-docs' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'lists-docs' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy lists_docs_files_delete on storage.objects for delete to authenticated
  using (bucket_id = 'lists-docs' and (storage.foldername(name))[1] = (select auth.uid())::text);

commit;
