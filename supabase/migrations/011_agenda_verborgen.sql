-- Ordo (B lists): Google-afspraken verbergen in Ordo (ze blijven in Google staan).
-- Uitvoeren in het Supabase-project "Ecosysteem 2" (Be Strong), één keer. Voegt alleen een kolom toe; bestaande agenda's: niets verborgen.
-- hidden = lijst met sleutels: een uid van één keer ("<uid>@<datum/tijd>" of een losse uid), of "s:<uid>" voor een hele reeks.
begin;
alter table public.lists_calendar_feeds add column hidden text[] not null default '{}'
  check (cardinality(hidden) <= 2000);
commit;
