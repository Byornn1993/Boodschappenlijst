# Uitgevoerde migraties

Noteer hier de datum nadat een bestand is uitgevoerd in de SQL Editor van het Supabase-project Be Strong.

| Bestand | Uitgevoerd op | Door |
|---|---|---|
| `001_basis.sql` | 2026-11-05 | Claude, via Chrome |
| `002_rechten_aanscherpen.sql` | 2026-11-05 | Claude, via Chrome |
| `003_volgorde.sql` | 2026-11-07 | Claude, via Chrome |
| `004_taken.sql` | 2026-11-09 | Claude, via Chrome |
| `005_delen.sql` | 2026-11-12 | Claude, via Chrome |
| `006_taken_later.sql` | 2026-11-17 | Claude, via Chrome |
| `007_challenges_sales.sql` | 2026-11-18 | Claude, via Chrome |
| `008_planner.sql` | 2026-11-27 | Claude, via Supabase-connector (15 taken voor en na, inhoud gelijk) |
| `009_taken_archief.sql` | 2026-11-28 | Claude, via Supabase-connector (19 taken voor en na, inhoud gelijk, 0 gearchiveerd) |
| `010_agenda.sql` | 2026-11-30 | Claude, via Supabase-connector (taken 27, items 54, challenges 9, wensen 4: voor en na gelijk; nieuwe tabel leeg, RLS aan, 4 policies, in realtime). Edge function `lists-gcal` v1 gedeployd (verify_jwt aan) |
| (edge function `lists-gcal` v2) | 2026-11-30 | Claude: oplossing geheugen/CPU-limiet bij grote agenda |
| `011_agenda_verborgen.sql` | 2026-11-30 | Claude, via Supabase-connector (3 agenda's, na: allemaal hidden = leeg) |
| `012_winkel.sql` | 2026-11-30 | Claude, via Supabase-connector na Bjorns ja (items 56, taken 40, challenges 9, wensen 4: voor en na gelijk, inhoud items gelijk; na: alle 56 shop leeg = Overal) |
| `013_huisvader.sql` | 2026-12-07 | Claude, via Supabase-connector na Bjorns ja (back-up in `import/`). Voor: taken 71, items 44, challenges 9, wensen 3 (geen taken gekoppeld). Na: taken 71, items 44, lists_house 3 (de 3 wensen als "nieuw"), RLS aan, 4 policies, in Realtime, oude tabellen weg |
| `014_huisvader_details.sql` | 2026-12-07 | Claude, via Supabase-connector na Bjorns ja. Alleen 2 kolommen erbij (notes, subtasks). Na: 5 klussen (alle met lege beschrijving en subtaken), 73 taken |
| 015_om_de_twee_weken.sql | 9 december 2026 | Toegelaten herhalingen van lists_tasks: tenday (om de 10 dagen) en biweek (om de 2 weken) erbij. Gecontroleerd: 94 taken voor en na, regel lists_tasks_repeat_check vernieuwd. Uitgevoerd door Claude via de Supabase-koppeling, na Bjorns "ja". |
| `016_papieren.sql` | 2026-12-21 | Claude, via Supabase-connector na Bjorns ja. Nieuwe tabel lists_docs (RLS aan, 4 policies, in Realtime) en privé-bucket lists-docs (5 MB, jpeg/png/webp/pdf) met 4 policies op storage.objects (alleen eigen map). Voor en na: taken 185, items 76, klussen 5, agenda's 3; lists_docs 0. Security-advisor: niets nieuws. |
| `017_trainingen.sql` | 2026-12-24 | Claude, via Supabase-connector na Bjorns ja. Kolom training (jsonb, leeg) op lists_tasks, met controle dat het een object is. Voor en na: 212 taken, inhoud gelijk. |
| `018_overslaan.sql` | 2026-12-24 | Claude, via Supabase-connector na Bjorns ja. Kolom skips (jsonb, leeg) op lists_tasks, met controle dat het een lijst is. Daarna, ook met zijn ja, de Upper-reeks hersteld (woensdag vanaf 30/12, niet op 3/2) en de dubbele reeks gewist. |
| `019_agenda_samen.sql` | 2026-12-29 | Claude, via Supabase-connector na Bjorns ja. Nieuwe tabel lists_agendas (RLS aan, 4 policies, in Realtime) en functies lists_shares_with en lists_samen_vink. Voor en na: 232 taken (inhoud gelijk), 90 items, 5 klussen. Daarna één rij voor elk van de twee huisgenoten, delen aan, Stéphanie in het roze. Rechten nagekeken met een teruggedraaide proef. |
| `020_agenda_zetten.sql` | 2026-12-29 | Claude, via Supabase-connector na Bjorns ja. Kolom added_by (leeg) met index op lists_tasks en functies lists_samen_zet en lists_samen_weg (enkel voor aangemelde gebruikers). Voor en na: 232 taken, inhoud gelijk. Rechten nagekeken in beide richtingen met een teruggedraaide proef. |
