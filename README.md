# Ordo (repo: Boodschappenlijst)

Persoonlijke planner- en lijstjes-app van Bjorn, deel van het ecosysteem Magnum Opus. Eén HTML-pagina op GitHub Pages, met de data in het gedeelde Supabase-project (tabellen `lists_…`).

Vijf onderdelen: **Planner** (Brain dump, dagkolommen, Kalender en Taken met tijdlijn, Google Agenda als laag), **Boodschappen** (per winkel: Lidl, Action, Overal), **Vast** (vaste items; op de laptop zit Vast in Boodschappen), **Challenges** (Persoonlijk en Sales) en **Later kopen**.

- **Afspraken over de database:** [SUPABASE_SHARED.md](SUPABASE_SHARED.md)
- **Migraties:** `supabase/migrations/`, uitgevoerd in de SQL Editor en bijgehouden in `LOG.md`
- **Google Agenda:** edge function `supabase/functions/lists-gcal` (alleen lezen, via geheim iCal-adres)
- **Beveiliging:** de publishable key in `index.html` is openbaar bedoeld. Row Level Security beschermt de data. Zet hier nooit een secret of service role key.

## Hoe het in elkaar zit

Alles staat in `index.html`, in deze volgorde:

1. **Stijl:** huisstijlkleuren als variabelen, donker standaard, licht via `prefers-color-scheme` of `data-theme`. Glazen menubalk: gsm onderaan, liggend een strook links, laptop een zijbalk.
2. **Opstartscherm:** landschap per seizoen (beelden in `splash/<seizoen>/`, de zomer in `splash/`), iOS-opstartbeelden in `splash/splash-*.png`.
3. **Algemeen:** `pref`/`keep` (instellingen en bewaarde gegevens op het toestel), `say` (melding onderaan, eventueel met "Ongedaan maken"), tabbladen, thema en schuivende pagina's.
4. **Regels in een lijst:** knoppen, vinkjes met animatie, vegen (`swipe`), verslepen.
5. **Per lijst:** een `render…`-functie die de lijst tekent. De Planner heeft daarnaast de tijdlijn, het taakblad (`drawSheet`), de maandkiezer en Analytics.
6. **Opslaan:** `collection()` per tabel. Ophalen gaat met `fetchAll()`, in stukken van 1000 rijen (meer geeft Supabase niet per vraag). Wat je ziet = laatst opgehaalde data (`base`) + wachtende wijzigingen (`queue`). De wachtrij staat in localStorage en gaat via `flush()` op volgorde naar Supabase. Zonder bereik blijft hij bewaard.
7. **Delen:** Boodschappen en Vast horen bij een huishouden (`lists_items.household_id`). Planner, Challenges en Later kopen blijven van één gebruiker. Wie mag wat, staat in migratie 005.
8. **Verbinding:** Realtime-kanaal, opnieuw verbinden als de app terugkomt van de achtergrond, inloggen en uitloggen.

`sw.js` is de service worker. De pagina komt van het netwerk, en zonder bereik uit de cache. Verhoog `CACHE` bij elke nieuwe versie.

De geschiedenis van elke versie staat in git en in [HANDOVER.md](HANDOVER.md), niet in de code. Werkafspraken: [CLAUDE.md](CLAUDE.md).

## Testen

Er is geen build en geen testpakket. Test lokaal met een nagebootste Supabase: `node tests/test-server.mjs`, dan `/stub` of `/stub2` (wachtwoord `goed`). Migraties test je met `node tests/db/migratie-00X.mjs`. Controleer na het pushen de live versie met `?v=<commit>`, want GitHub Pages bewaart pagina's ongeveer 10 minuten.
