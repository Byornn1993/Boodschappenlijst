# B lists (Boodschappenlijst): werkafspraken voor Claude

Dit bestand wordt bij elke sessie in deze map automatisch gelezen. Houd het actueel.
Nieuw hier? Lees eerst [HANDOVER.md](HANDOVER.md): wat de app is, hoe hij werkt, wat er nog moet. De versiegeschiedenis staat in [LOGBOEK.md](LOGBOEK.md): elke nieuwe versie krijgt daar bovenaan een korte uitleg; HANDOVER.md alleen aanpassen als de huidige stand verandert (en de lijst "Laatste vijf versies" bijwerken).

## Werkmap en data
- Werk **altijd** in `C:\Users\Gebruiker\OneDrive\Documenten\Magnus Opus\Ordo app` (git, branch `main`).
- Alles wat bij dit project hoort, staat in deze map: code, migraties, tests, documentatie. Maak geen bestanden erbuiten. Tijdelijke testbestanden zet je in `tests/`; persoonlijke data (exports, imports) in `import/` (staat in `.gitignore`).
- De echte data staat in Supabase (project `mngqptjikxeihmmnibio`, tabellen `lists_…`), niet in bestanden.
- Live: https://byornn1993.github.io/Boodschappenlijst/ (repo `Byornn1993/Boodschappenlijst`, **publiek**).

## Wie en hoe
- Eigenaar: Bjorn (nl-BE, geen programmeur). Communiceer in het **Nederlands**: eenvoudig, kort en concreet.
- Neem technische beslissingen zelf en bouw door. Vraag alleen bij echte keuzes voor Bjorn, of bij productie- en data-ingrepen.
- Vraagt Bjorn eerst te sparren of iets te laten zien, toon dan een voorbeeld (mockup) en wacht op zijn akkoord.
- Zeg na elke wijziging kort wat er veranderd is en hoe hij het kan testen.
- Rapporteer eerlijk wat getest is en wat niet (bv. "niet op een echte iPhone getest").
- Eén logische wijziging per commit, Nederlandse commitboodschap, eindigend met de Co-Authored-By-regel.

## Stijl (Bjorns voorkeuren)
- Huisstijl "vallei" (sinds 29/12, alle apps): bergfoto, glazen panelen, dunne grote titels. Gekozen/hoofdknop = #E3EAF8 (donker) of #2B3C5E (licht); goud (#F0C987 / #7A5517) alleen voor vandaag en nu. Variabelen: blok "Huisstijl vallei" onderaan de stijl. Donker en licht thema.
- Mobiel eerst (iPhone, ook vanaf het beginscherm), maar ook goed op de laptop. Tikvlakken minstens 44 px.
- Eenvoud boven extra's. "Ongedaan maken" in plaats van bevestigingsvensters.
- Menubalk onderaan, ook op de laptop. Twee lijsten op één pagina: telefoon = schakelaar, laptop = twee kolommen.
- Be Strong, Be finance en Our Network hebben nog de oude gouden stijl; ze volgen later. `--surface` blijft dekkend.

## Harde regels
- **Geen productiemigratie zonder expliciet "ja" van Bjorn.** Schrijf ze in `supabase/migrations/00X_….sql`, test ze met een script in `tests/db/`, leg uit wat ze doet. Daarna (met zijn ok): uitvoeren in de SQL Editor via zijn Chrome, voor en na tellen, datum in `supabase/migrations/LOG.md`.
- **Pushen doet Bjorn zelf (afspraak 5/12):** Claude commit lokaal na een groene rooktest en zegt Bjorn dat hij `..\Push Ordo.cmd` kan dubbelklikken. Claude pusht niet zelf.
- **Volgorde:** nieuwe kolom of tabel eerst in de database, dan pas de app pushen.
- Secret/service role key, databasewachtwoord en wachtwoorden van Bjorn of Stéphanie: **nooit vragen, nooit invullen, nooit in de code**. De publishable key mag publiek. Geen e-mailadressen in de code (repo is publiek).
- Geen accounts aanmaken en geen wachtwoorden kiezen: dat doet Bjorn zelf in Supabase.
- Het Supabase-project is **gedeeld**: Be Strong (geen prefix) is eigenaar, Our Network gebruikt `net_`. Raak alleen `lists_`-tabellen en -functies aan; zie `SUPABASE_SHARED.md`. Bjorn Finance is een ander project: nooit aanraken.
- Niets schrappen zonder het eerst te vragen. Geen nieuwe dependencies tenzij ze duidelijk iets oplossen.

## Codekwaliteit (vanilla JS, aanvulling op `../CLAUDE.md`)
- **Geen bouwstap:** gewone HTML, CSS en JavaScript in `index.html`. Geen frameworks, bundlers of TypeScript.
- **Variabelen:** in nieuwe code `const` en `let`, geen `var`.
- **Kleuren:** alleen via de bestaande CSS-variabelen.
- **Knoppen en gebeurtenissen:**
  - via `addEventListener` of het `el()`-patroon, geen `onclick="…"` in de HTML;
  - geen nieuwe inline `style="…"`, behalve voor berekende waarden.
- **Gebruikersinvoer:** via `textContent`. In `innerHTML` alleen vaste opmaak of iconen, of tekst die door de escape-hulp gaat (`esc()` in Aurum).
- **Plaats:** nieuwe code komt bij de verwante code in het bestand, met een korte commentaarkop per blok.

## Testen
- Browser: `node tests/test-server.mjs` (of `preview_start` met `lists-test`), dan http://localhost:5181/stub of /stub2, wachtwoord `goed`. Voor en na: service worker afmelden en caches en storage wissen.
- Database: `node tests/db/migratie-00X.mjs` (PGlite uit `..\Athanor app\node_modules`).
- Na een push: controleer de live versie met `?v=<commit>` (GitHub Pages bewaart ±10 minuten).
- Node staat in `C:\Program Files\nodejs`. Geen Python: scripts met node.

## Valkuilen
Zie HANDOVER.md, sectie 9. De belangrijkste: `.wrap { min-height: 100lvh }` op aanraakschermen niet weghalen (iPhone-menubalk), `lists_my_household()` moet `volatile` blijven, en verhoog `CACHE` in `sw.js` als de lijst met bestanden verandert.

## Rooktest vóór elke push (sinds 5/12/2026)
`node tests/rooktest.mjs` (Playwright + Chromium nodig, draait in de cloudwerkruimte: kopieer de map Ordo app erheen). Test gsm staand, gsm liggend en laptop licht/donker met de nagebootste database: inloggen, alle tabbladen, taak in de agenda (tik op lege plek), taak toevoegen/afvinken/terugzetten, boodschap, vast item, Huisvader-klus, Papieren (foto's klein en één keer opgehaald, taak in de Brain dump), vinkjes meteen bewaard, meer dan 1000 taken, december na nieuwjaar, openen zonder internet, hangende verbinding, taakblad op twee toestellen, middernacht, herhaling verzetten, uur en datum typen, Google Agenda die half antwoordt, stoppen met delen, pdf openen, geen JS-fouten, niets scrolt zijwaarts. **Alleen pushen bij 'Klaar om te pushen'.** Nieuwe functie? Breid de test uit.
