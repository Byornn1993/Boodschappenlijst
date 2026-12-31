# Overdracht: B lists (Boodschappenlijst)

> **Naam vanaf 28/11/2026: Ordo** (van *ordo ab chao*, orde uit chaos; heette even Grimoire) (deel van het ecosysteem Magnum Opus). Zichtbaar in titel, beginscherm en merk; map, webadres, database en back-up-sleutels heten nog B lists.

Dit document is bedoeld voor een nieuwe Claude-sessie zonder voorkennis. Lees dit eerst, daarna `CLAUDE.md` (werkafspraken) en `SUPABASE_SHARED.md` (regels voor de gedeelde database).

- **Projectmap:** `C:\Users\Gebruiker\OneDrive\Documenten\Magnus Opus\Ordo app`
- **Live:** https://byornn1993.github.io/Boodschappenlijst/
- **Code:** https://github.com/Byornn1993/Boodschappenlijst (publiek, branch `main`)
- **Stand van dit document:** 29 december 2026

---

## 1. Wat is het

B lists (in de app heet hij "Boodschappenlijst", op het beginscherm "Boodschappen") is een persoonlijke lijstjes-app van Bjorn. Hij staat als app op zijn iPhone en wordt ook op de laptop gebruikt. Er zijn vijf lijsten:

| Tabblad | Wat | Gedeeld? |
|---|---|---|
| **Planner** (vroeger Thuis) | Planner in de stijl van Ellie: **Brain dump** (zonder dag) + een kolom per dag, met begintijd, duur, eigen kleur, subtaken, notities en herhalen. Drie weergaven: **Overzicht** (je dag in één oogopslag), **Kalender** (week met uren) en **Taken** (dagkolommen + tijdlijn). Een taak kan gekoppeld zijn aan een andere lijst (bv. "Winkelen" aan Boodschappen). Het vergrootglas zoekt in alle taken en klussen, ook wat al klaar of opgeruimd is. | Nee, privé |
| **Boodschappen** | Wat je nu moet kopen. Afvinken = "In mandje", sorteren per afdeling, suggesties van eerder gebruikte items. | **Ja**, met het huishouden |
| **Vast** | Vaste items die je met één knop op Boodschappen zet. | **Ja**, met het huishouden |
| **Papieren** (sinds 21/12) | Administratie: garanties, contracten, verzekeringen, belastingpapieren met foto's of pdf. Let op = wat binnen 60 dagen afloopt of opgezegd moet worden; Plan in → taak (zonder uur) in de Planner. Bij een garantie stelt Ordo de einddatum voor: twee jaar na aankoop. Foto's staan in Storage (bucket `lists-docs`), niet in de tabel; na de eerste keer bekijken ook op het toestel zelf. | Nee, privé |
| **Huisvader** (sinds 7/12) | Klussen in en rond het huis: soort (onderhoud/herstelling/nieuw), ↻ jaarlijks (komt een jaar na afvinken terug), 📅 Plan in → taak in de Planner (link `house`, `task_id` op de klus); taak afvinken = klus klaar. Challenges en Later kopen zijn op 7/12 gewist (back-up in `import/`). | Nee, privé |

Bjorn deelt Boodschappen en Vast met zijn vriendin Stéphanie (zij heeft een eigen account). Sinds v151 zien ze ook elkaars agenda in de Planner (⋮ → Samen plannen) en kunnen ze elkaars taken afvinken. Huisvader en Papieren zijn van ieder apart.

---

## 2. Huidige status

**Laatste versie: lists-v155 (31/12/2026).** De volledige versiegeschiedenis (wat er per versie veranderde, hoe het getest is) staat in [LOGBOEK.md](LOGBOEK.md). Lees die alleen als je de geschiedenis van een onderdeel nodig hebt.

Laatste vijf versies:
- **lists-v155** (31/12): klare taken van de ander zijn ook op de tijdlijn doorstreept. Geen databasewijziging.
- **lists-v154** (29/12): iets in elkaars agenda zetten vanaf de pagina van de ander (`added_by`, migratie 020, eerst de database en dan de app).
- **lists-v153** (29/12): kop op de gsm weer onder de waas van iOS (30 px onder de veilige zone, niet verlagen), ook in de vensters. Geen databasewijziging.
- **lists-v152** (29/12): Overzicht op de gsm: minder lege ruimte bovenaan en doorscrollen tot de laatste regel. Geen databasewijziging.
- **lists-v151** (29/12): Samen plannen, elkaars agenda zien met een eigen kleur per persoon (tabel `lists_agendas`, migratie 019, eerst de database en dan de app).
- **lists-v150** (29/12): dagbalk op de gsm herbouwd (één week, eigen veegbeweging), omdat een tik op de iPhone op een andere week terechtkwam. Geen databasewijziging.
- **lists-v149** (29/12): nieuwe huisstijl "vallei" (bergfoto, glas) in heel Ordo, weergave Overzicht in de Planner, paneel rechts ook in smallere vensters. Geen databasewijziging.
- **lists-v148** (24/12): komende keren van een herhaling (↻) zijn te verslepen in de agenda, alleen voor die dag. Geen databasewijziging.
- **lists-v147** (24/12): bij een herhaling één komende dag verwijderen (kolom `skips`, migratie 018).
- **lists-v146** (24/12): ook wekelijkse en zelf ingetypte trainingen ("GYM: ...") schuiven mee met een dienst; met iemand erbij ("met Dylan") blijven ze staan.
- **lists-v145** (24/12): na een nachtdienst kan een training vanaf 11:00 (Bjorn slaapt tot 10:00).
- **lists-v144** (23/12): trainingen uit Athanor: inplannen rond je diensten (menu), "Hoe gaat het?" bij je training van vandaag, en een training schuift vanzelf als er een dienst op komt. Migratie 017.
- **lists-v143** (23/12): herhalingen staan in de agenda in dezelfde volle kleur als een gewone taak; alleen de ↻ toont dat ze terugkomen.
- **lists-v142** (23/12): het vaste werkrooster is weg uit Ordo; Bjorn zet zijn diensten zelf in de agenda. Ook uit de Wand-app (nachtstand daar nu vast 23:00–06:30).
- **lists-v141** (22/12): vier ideeën van Bjorn uit de controle: kleuren in de agenda (Google in de Ordo-kleur, diensten donkerblauw, eigen kleur per taak), zoeken in je taken, reservekopie met één knop en de garantie die zichzelf uitrekent. Ook: pijltjes op de laptop tellen elke klik, en in het blad van een klus of document kun je vlot van veld naar veld.
- **lists-v140** (22/12): negen kleinere dingen uit de grondige controle: klus en taak lopen gelijk, melding als iets al op je lijst staat, mandje blijft afgevinkt, Papieren waarschuwt ook na de opzegdatum, Analytics vergelijkt evenveel dagen, leesbare knoppen in het lichte thema, venster Plan in, menu's op een liggende gsm, winkels bij beginnen met delen.
- **lists-v139** (22/12): de overige elf fouten uit de grondige controle: openen zonder internet, open taakblad op twee toestellen, middernacht, "Alleen deze keer" bij een herhalende taak, Google-agenda die niet antwoordt, smalle gsm-balk, uur en datum typen, hangende verbinding, winkels na stoppen met delen, pdf openen.
- **lists-v138** (22/12): vijf fouten uit de grondige controle: vinkjes meteen bewaard en niet meer terugspringen, december bereikbaar na nieuwjaar, meer dan 1000 taken, taak uit Papieren in de Brain dump, lichtere foto's die één keer per toestel opgehaald worden.
- **lists-v137** (21/12): afgevinkte taken kun je in de agenda nog verschuiven.
- **lists-v136** (21/12): autoscroll bij slepen op de gsm nog eens gehalveerd (hoogstens 2 uur per seconde).
- **lists-v135** (21/12): agenda scrolt op de gsm veel trager als je een blok naar de rand sleept (snelheid per seconde, loopt rustig op).
- **lists-v134** (21/12): Papieren: foto eerst als heel blad, tikken = inzoomen en scrollen.
- **lists-v133** (21/12): nieuw tabblad **Papieren** (garanties, contracten, verzekeringen, belastingen met foto's in Supabase Storage, Let op binnen 60 dagen, Plan in met alleen een dag). Migratie 016.
- **lists-v132** (20/12): opstartscherm zonder slogan "Orde uit chaos" en nog maar 1x per dag (daarna opent de app meteen).
- **lists-v131** (17/12): menubalk verdeelt de 4 tabbladen gelijkmatig (4 kolommen i.p.v. 5).
- **lists-v130** (17/12): taakblad met afvinkvakje + pijltje (i.p.v. Klaar); takenlijst volgt de volgorde van de agenda.
- **lists-v129** (16/12): Wand: kaarten Afspraken en Taken, apps openen binnen de wand, screensaver met eigen foto; Ordo zonder opstartscherm in een frame.
- **lists-v128** (15/12): nieuwe aparte app **Wand** in `wand/` (iPad aan de muur: klok, rooster, weer, agenda, to-do's en boodschappen afvinken, Athanor-grafieken); `sw.js` laat `/wand/` met rust.
- **lists-v127** (15/12): Planner: knop Achterstallig met glazen paneel (afvinken, naar vandaag, naar die dag).
- **lists-v126** (12/12): Huisvader: Opruimen naast de soortfilter (jaarlijkse klussen blijven).
- **lists-v125** (11/12): unslop-ronde: goud alleen voor hoofdknop/selectie/vinkje, alle lijsten als rijen, geen bolletje voor vaste items.
- **lists-v123** (10/12): taakblad: Begint om = tijdveld + Geen uur; Label weg.
- **lists-v122** (10/12): panelen een tintje voller.
- **lists-v121** (10/12): achtergrond nog 2 tintjes zachter (82%).
- **lists-v120** (10/12): achtergrond nog iets zachter (72%).
- **lists-v119** (10/12): achtergrond nog een tikkeltje zachter.
- **lists-v118** (10/12): achtergrond een tint zachter voor meer contrast.
- **lists-v117** (10/12): hoogtelijnen-achtergrond (donker + licht, gsm gedraaid) achter alle panelen.
- **lists-v116** (9/12): afvallabel ook voor Karton.
- **lists-v115** (9/12): afvalkalender (label Huisvuil · PMD op de ophaaldag) en herhalen om de 10 dagen / om de 2 weken (migratie 015).
- **lists-v114** (7/12): Kalender op de laptop opent op maandag niet meer op de vorige week.
- **lists-v113** (7/12): Unslop-ronde: zinsletters i.p.v. HOOFDLETTER-labels, stillere winkel- en tijdlabels, geen gouden streep op taakkaarten, lijnicoontjes i.p.v. emoji.
- **lists-v112** (7/12): Huisvader op de gsm: korte regels, tik = glazen blad met beschrijving en subtaken (migratie 014).
- **lists-v111** (7/12): agenda scrolt niet meer door als je een taak naar de Brain dump of het paneel rechts sleept.
- **lists-v110** (7/12): Huisvader in plaats van Challenges en Later kopen (migratie 013); opstartbeeld altijd bij GitHub navragen (`splash-seizoen-4`).
- **lists-v108** (5/12): één rustig ritme voor openen en sluiten (menuutjes .16 s, bladen en panelen .3 s).
- **lists-v107** (5/12): schermbreedtes vastgelegd (420 / 600 / 720 / 900 / 1180 / 1240).
- **lists-v106** (5/12): afrondingen op één schaal (menubalk en bladen 28 px).
- **lists-v105** (5/12): nieuw agendablok: duur kiezen (klikken en slepen op de laptop, greepje onderaan op gsm en laptop), daarna het onderwerp typen.

Onderhoud: zie het onderhoudsplan van 5/12 (Claude-project, `rapporten/2026-12-05-ordo-onderhoudsplan.md`). Op 5/12 door Bjorn goed bevonden: slepen (sleepmotor v109), nieuw agendablok (v105), opstartscherm 3x per dag. Nog niet apart bevestigd: Google-afspraken verslepen (v96), panelen openschuiven op de laptop (v88).

**Werkt en staat live:**
- Inloggen met het Be Strong-account (dezelfde Supabase-login, nieuwe accounts maken kan alleen Bjorn in Supabase).
- Alle vijf lijsten: toevoegen, aanpassen (✎), verwijderen met "Ongedaan maken", afvinken, verslepen in eigen volgorde, vegen op de telefoon (rechts = afvinken, links = weghalen).
- Planner (vervangt Thuis Vandaag/Later): klaar op 27 november, database (migratie 008) uitgevoerd op 27 november. Live sinds 27 november. Details: [LOGBOEK.md](LOGBOEK.md), onderaan.
- Delen van Boodschappen en Vast: uitnodigen op e-mailadres via de knop **Delen** onderaan, de ander accepteert of weigert, "Stoppen met delen" geeft ieder een eigen kopie. De databasefuncties kijken niet naar de winkels; de app onthoudt ze en zet ze terug, bij beginnen en bij stoppen (`keepShops`). Live sinds 12 november.
- Werkt offline: wijzigingen gaan in een wachtrij op het toestel en worden verstuurd zodra er bereik is. De app zelf opent ook zonder bereik (service worker) en toont dan de laatst bekende lijsten, ook als de login intussen verlopen is.
- Realtime: wijzigingen op het ene toestel verschijnen meteen op het andere (en bij Stéphanie).
- Licht en donker thema, huisstijl "vallei" (sinds v149). Gsm: menubalk onderaan (staand) of icoonstrook links (liggend). Laptop: zijbalk links (zie hieronder).
- **Design-standaard (28/11, avond, `lists-v26`):** Ordo volgt nu `../DESIGN-STANDAARD.md` (Aurum als norm). Alleen CSS + een ondertitel, geen nieuwe functies, geen databasewijziging. Details: [LOGBOEK.md](LOGBOEK.md), onderaan.

**Nog niet echt getest (eerlijk):**
- Vandaag/Later en Persoonlijk/Sales zijn alleen met nep-gegevens getest en live op de laptop bekeken, nog niet op Bjorns iPhone. Bjorn gaat het evalueren.
- Vegen is nooit met een echte vinger op een iPhone getest, alleen nagebootst.
- Of Stéphanie de uitnodiging echt heeft geaccepteerd, is niet gecontroleerd. Controle: in de SQL Editor `select household_id, count(*) from public.lists_household_members group by 1;` (2 leden in één huishouden = gekoppeld).

**Half af / ideeën die besproken zijn:**
- Op een smalle telefoon zijn de regels bij Thuis druk (✎, 🗑, pijltje, greepje). Voorstel als Bjorn dat vindt: het sleepgreepje op de telefoon weglaten.
- Afdeling per item zelf kiezen (nu raadt de app de afdeling op naam). Dat vraagt een extra kolom in `lists_items`.

---

## 3. Mappenstructuur

```
B lists/
├─ index.html              De hele app: HTML, CSS en JavaScript in één bestand (± 5100 regels)
├─ sw.js                   Service worker: app opent offline, updates komen meteen door
├─ manifest.webmanifest    PWA-instellingen (naam, kleuren, iconen)
├─ icon.svg, apple-touch-icon.png, pwa-192.png, pwa-512.png   App-iconen
├─ README.md               Korte uitleg hoe de code in elkaar zit
├─ SUPABASE_SHARED.md      Afspraken over het gedeelde Supabase-project (kopie staat ook in Be Strong en Our Network)
├─ HANDOVER.md             Dit document (huidige stand)
├─ LOGBOEK.md              Versiegeschiedenis, nieuwste bovenaan
├─ tests/rooktest.mjs      Rooktest vóór elke push (zie CLAUDE.md)
├─ CLAUDE.md               Werkafspraken voor Claude
├─ supabase/migrations/    Alle databasewijzigingen, op volgorde (001 t/m 007) + LOG.md (wanneer uitgevoerd)
├─ tests/
│  ├─ test-server.mjs      Lokale testserver op poort 5181 (echte pagina met nep-database)
│  ├─ stub.js              Nep-Supabase voor één gebruiker
│  ├─ stub2.js             Nep-Supabase met meerdere gebruikers, huishoudens en Delen
│  └─ db/migratie-00X.mjs  Tests van de migraties 005, 006 en 007 op PGlite (Postgres in Node)
├─ .claude/launch.json     Startinstelling voor de testserver (naam "lists-test")
└─ (import/ verplaatst naar ../Archief/ordo-import-2026-11 op 5/12/2026)
```

**Opbouw van `index.html`, van boven naar onder:**
1. **Stijl:** kleuren als CSS-variabelen (`--bg`, `--card`, `--accent`, …), donker standaard, licht via `data-theme`.
2. **HTML:** kop, menubalk (`.tabs`), per tabblad een `<section>` (`viewTask`, `viewList`, `viewStd`, `viewCh`, `viewBuy`), login, het blok Delen en de melding onderaan (`.toast`).
3. **Algemene hulpjes:** `pref`/`keep` (bewaren op het toestel), `say` (melding met "Ongedaan maken"), tabbladen (`setView`), thema.
4. **Regels in een lijst:** `btn`, `checkbox`, `swipe` (vegen), `grip` + `reorder` (verslepen).
5. **Per lijst** een `render…`-functie: `renderTasks`, `renderShopping`, `renderHouse`. Aanpassen gebeurt in de regel zelf met `editForm`. Bij Boodschappen horen `AISLES` (afdelingen) en `suggest` (suggesties).
6. **Opslaan:** `collection()` per tabel. Wat je ziet = laatst opgehaalde data (`base`) + wachtende wijzigingen (`queue`). `flush()` stuurt de wachtrij op volgorde naar Supabase.
7. **Delen:** `loadShare`, `renderShare` en de knoppen; de app roept alleen databasefuncties aan.
8. **Verbinding:** Realtime-kanaal, opnieuw verbinden na de achtergrond, inloggen en uitloggen.

---

## 4. Technologie

- **Gewone HTML, CSS en JavaScript.** Geen framework, geen build-stap, geen npm-pakketten in de app zelf.
- **supabase-js 2.117.3** via de CDN van jsDelivr, met een integrity-hash (SRI) in `index.html`.
- **Supabase** (Postgres met Row Level Security, Auth en Realtime) als database en login.
- **GitHub Pages** als hosting (rechtstreeks vanaf `main`, map `/`).
- **Service worker** (`sw.js`), cache-naam `lists-v26` (28/11).
- **Tests:** Node (staat in `C:\Program Files\nodejs`) en PGlite, dat geleend wordt uit `..\Athanor app\node_modules`. Er is geen Python op deze pc.

---

## 5. Starten, testen en uitrollen

**Lokaal bekijken met nep-gegevens (raakt de echte data niet):**
1. Start de testserver: `node tests/test-server.mjs` (of in Claude Code: `preview_start` met `lists-test`).
2. Open http://localhost:5181/stub (één gebruiker) of http://localhost:5181/stub2 (meerdere gebruikers, voor Delen). Inloggen met een willekeurig e-mailadres en wachtwoord **goed**.
3. Let op: de service worker bewaart ook `stub.js`. Voor en na het testen in de console: service worker afmelden en caches wissen (`navigator.serviceWorker.getRegistrations()` → `unregister()`, `caches.keys()` → `caches.delete()`), en `localStorage`/`sessionStorage` leegmaken.
4. Test op telefoonbreedte (375 en 320 pixels) én laptopbreedte (721, 860, 1280 pixels).

**Databasewijziging testen:**
- Schrijf de migratie in `supabase/migrations/00X_naam.sql`, in één `begin; … commit;`.
- Maak een test zoals `tests/db/migratie-007.mjs` en draai `node tests/db/migratie-00X.mjs`. Die bouwt een lege Postgres op met alle eerdere migraties, zet er voorbeelddata in en controleert de nieuwe.

**Uitrollen:**
1. Alleen code: committen en `git push` naar `main`. GitHub Pages zet hem binnen 1 à 2 minuten live.
2. Met databasewijziging: **eerst Bjorns expliciete "ja"**. Daarna:
   1. tel vooraf wat er in de tabel staat (`select count(*) …`);
   2. voer de migratie uit in de Supabase SQL Editor via Chrome (zie hieronder);
   3. tel opnieuw en vergelijk;
   4. pas dan de app pushen (anders stuurt de nieuwe app kolommen die nog niet bestaan);
   5. zet de datum in `supabase/migrations/LOG.md`.
3. Controleren of het live staat: `https://byornn1993.github.io/Boodschappenlijst/?v=<commit>` (GitHub Pages bewaart pagina's ongeveer 10 minuten; `?v=` omzeilt dat). Op de telefoon: app volledig afsluiten en opnieuw openen.

**SQL Editor via Chrome (zo is het steeds gedaan):** open `https://supabase.com/dashboard/project/mngqptjikxeihmmnibio/sql/new`, zet de tekst met `monaco.editor.getEditors()[0].setValue(sql)`, controleer met een SHA-256 van `getValue()` dat de tekst exact gelijk is aan het bestand, klik op **Run**. Een waarschuwing "Potential issues" bij bewuste stappen (drop policy, update zonder where) mag je bevestigen. Na afloop vraagt Chrome bij het sluiten "Leave site?": laat Bjorn dat tabblad zelf sluiten.

---

## 6. Data

**Waar:** in het Supabase-project **Be Strong** (`mngqptjikxeihmmnibio`), schema `public`, alle tabellen met prefix `lists_`. Er staat geen data in bestanden of Excel. Op het toestel bewaart de app alleen een kopie (localStorage, en de foto's van Papieren in Cache Storage) voor offline gebruik.

| Tabel | Inhoud | Belangrijke kolommen |
|---|---|---|
| `lists_items` | Boodschappen en Vast (één item kan op beide staan) | `name`, `on_list`, `done`, `standard`, `list_order`, `std_order`, `household_id` (gedeeld), `user_id` (wie het aanmaakte) |
| `lists_tasks` | Planner | `name`, `link` (`list`/`ch`/`buy` of leeg), `later` (Brain dump), `day` (geplande dag, leeg = vandaag), `start_time`, `minutes`, `label` (sinds v141 de kleur: `rood`, `roze`, `paars`, `blauw`, `turkoois`, `groen`, leeg = Ordo-kleur; een ouder label houdt zijn eigen kleur), `notes`, `subtasks` (jsonb-lijst `{id,name,done}`), `repeat` (`day`/`weekday`/`week`/`month`), `skips` (jsonb-lijst van dagen die uit een herhaling gehaald zijn, sinds v147), `training` (jsonb, sinds v144: `{template, check, pain, on, was, moved, keep}`, uitleg bij "Trainingen" in `index.html`; Athanor leest ze), `done`, `done_at`, `sort_order` |
| `lists_docs` | Papieren | `name`, `kind` (garantie/contract/verzekering/belasting), `party`, `ref`, `begins`, `ends`, `notice` (maanden), `renew`, `amount`, `per`, `notes`, `files` (jsonb-lijst `{id,name,type,size,path,at}`; bestand in Storage `lists-docs/<user_id>/…`), `task_id` |
| `lists_house` | Huisvader | `name`, `kind` (onderhoud/herstelling/nieuw), `yearly`, `done`, `done_at`, `sort_order`, `task_id` (gekoppelde Planner-taak), `notes`, `subtasks` (zelfde vorm als bij taken) |
| `lists_households` | Huishoudens (voor Delen) | `id` |
| `lists_household_members` | Wie in welk huishouden zit (één per gebruiker) | `user_id`, `household_id` |
| `lists_invites` | Openstaande uitnodigingen | `email`, `household_id`, `user_id` (wie uitnodigde) |

- De vier lijsttabellen hebben `id`, `user_id`, `created_at` en `updated_at` (automatisch via trigger `lists_set_updated_at`). De drie deel-tabellen hebben alleen `created_at`.
- **Beveiliging:** RLS staat overal aan. Planner en Huisvader: alleen je eigen rijen (`user_id = auth.uid()`). `lists_agendas` (v151): je eigen rij, en die van je huisgenoot als die `shared` aan heeft; schrijven alleen je eigen rij. Boodschappen en Vast: alle rijen van je huishouden (`household_id = lists_my_household()`). De drie deel-tabellen zijn niet rechtstreeks bereikbaar, alleen via de functies `lists_share_status`, `lists_invite`, `lists_cancel_invite`, `lists_decline_invite`, `lists_accept_invite` en `lists_leave`.
- **Volgorde** in lijsten: getallen (`*_order`), bij verslepen krijgt een item het gemiddelde van zijn buren.
- **Migraties:** `001` basis, `002` rechten, `003` volgorde, `004` Thuis, `005` Delen, `006` Vandaag/Later, `007` Persoonlijk/Sales, `008` Planner, `009` archief. Alle negen zijn op productie uitgevoerd (zie `LOG.md`).

---

## 7. Instellingen en omgevingsvariabelen

Er zijn **geen** omgevingsvariabelen en geen `.env`. In `index.html` staan:
- `SUPABASE_URL` (het adres van het project);
- `SUPABASE_KEY`: de **publishable key**. Die mag openbaar, de beveiliging zit in RLS.

**Nooit** in de code of in een chat: de secret/service role key, het databasewachtwoord of wachtwoorden van Bjorn of Stéphanie. Ook geen e-mailadressen in de code, want de repo is publiek.

Op het toestel (localStorage): `lists-auth` (login), `lists-queue-<gebruiker>` (wachtrij), `lists-cache-<gebruiker>` (offline kopie), `lists-tab`, `lists-theme`, `lists-aisle`, `lists-pl-mode` (Kalender/Taken), `lists-ch-pane`, `lists-swipe-tip`. (`lists-task-pane` wordt niet meer gebruikt.) Foto's van Papieren: Cache Storage `ordo-papieren-1` (leeg na uitloggen).

---

## 8. Beslissingen en waarom

- **Eén HTML-bestand, geen framework:** eenvoudig te begrijpen en uit te rollen, geen build nodig.
- **Supabase van Be Strong delen (prefix `lists_`):** het gratis plan staat maar twee projecten toe (Be Strong en Bjorn Finance). Afspraken staan in `SUPABASE_SHARED.md`.
- **Eén login voor Be Strong en B lists:** uitloggen gebeurt alleen lokaal (`scope: "local"`), zodat de andere app ingelogd blijft.
- **Offline-wachtrij in plaats van rechtstreeks opslaan:** in de winkel is het bereik slecht. Toevoegen gebeurt als `upsert`, zodat een dubbel verstuurde wijziging geen fout geeft.
- **"Ongedaan maken" in plaats van bevestigingsvensters:** sneller en minder storend. Uitzondering: een herhalende taak verzetten of verwijderen vraagt "Alleen deze keer" of "Deze en volgende keren", zoals bij Google-afspraken (22/12).
- **Uur of duur typen in "+ Taak toevoegen" (22/12):** 1u t/m 6u (en 24u) is een duur, 7u t/m 23u een uur van de dag, met "om" ervoor altijd een uur. Bij twijfel (bedragen, datums, "tot 18u") blijft het tekst. Zie `parseQuick()`.
- **Kleuren in de agenda (22/12, Bjorns wens):** Google-afspraken staan in de Ordo-kleur en blijven Google volgen; pas als je er een in Ordo wijzigt, wordt het een eigen taak. Ochtend-, middag- en nachtdienst (naam begint zo) zijn altijd donkerblauw (`--shift`), tenzij je die taak zelf een kleur geeft. De kleur per Google-agenda (`color` in `lists_calendar_feeds`) gebruikt alleen het wandscherm nog.
- **Reservekopie (⋮, 22/12):** één webpagina die je in elke browser opent, met foto's en pdf's erin en onderaan alles als JSON (id's en kolommen van de database). De geheime adressen van de Google-agenda's zitten er bewust niet in. Wie het bestand heeft, kan alles lezen.
- **Van de lijst halen = item bewaren (verborgen):** zo ontstaan de suggesties. Pas het ✕ bij een suggestie verwijdert echt.
- **Delen via huishoudens en databasefuncties:** de database beslist wie wat ziet. Uitnodigen gaat op e-mailadres zonder code (Bjorns wens). Alleen wie met dat adres inlogt, kan accepteren.
- **Vandaag/Later en Persoonlijk/Sales:** op de telefoon één lijst tegelijk met een schakelaar (Bjorn koos dat boven twee smalle kolommen), op de laptop naast elkaar. Geen automatisch verschuiven om middernacht en geen labeltjes zoals "van gisteren" (Bjorns wens). Gekoppelde taken staan altijd bij Vandaag (afgedwongen in de database).
- **Planner zoals Ellie, in eigen huisstijl (27 nov):** Bjorn wil uiteindelijk Google Agenda kunnen laten vallen. Fase 1 = basis Ellie (dit), fase 2 meldingen is geschrapt (gebruikt hij niet), fase 3 = delen met Stéphanie + ploegenrooster. Alle nieuwe kolommen zijn optioneel zodat de oude app-versie bleef werken tot de push. Doorschuiven naar vandaag schrijft niets naar de database; dat gebeurt pas bij een handeling.
- **Navigatie (28/11 avond, vervangt "menubalk onderaan, ook op de laptop"):** Bjorn koos voor één familie met Aurum: zijbalk links vanaf 900 px, in de Planner een icoonstrook van 64 px (keuze B). Gsm ongewijzigd.
- **Huisstijl "vallei" (29/12, Bjorn: "ik wil dit als algemene huisstyl"; vervangt goud/antraciet):** bergfoto op een vaste laag (`.vl-foto`), glazen panelen, wit (donker) of staalblauw (licht) voor gekozen, goud alleen voor vandaag en nu. Alles onderaan de stijl in `index.html`. De andere apps volgen nog.

---

## 9. Bekende valkuilen

- **iPhone, toets "Gereed" verstuurt een formulier niet altijd (28/11):** in de Planner staat daarom een +-knop naast elk invoerveld (`.pl-addbtn`, op aanraakschermen altijd zichtbaar). Bij toevoegen eerst het veld leegmaken en dan pas `addTask`, anders zet het hertekenen (dat getypte tekst bewaart) de oude tekst terug.
- **iPhone, menubalk zweeft (opnieuw gebeurd op 28/11 na de app-shell):** met `body { position: fixed }` en `100dvh` eindigt de beginschermapp boven de onderrand. Op aanraakschermen staan `html`, `body` en `.wrap` daarom op `100lvh` en is body niet fixed. Niet terugzetten naar dvh.
- **Naam bleef "Grimoire" bij installeren (28/11):** de service worker gaf `manifest.webmanifest` uit de cache. Nu haalt `sw.js` het manifest altijd eerst van het netwerk (`fresh()`). Bij een naams- of icoonwijziging: CACHE verhogen en opnieuw installeren.
- **iPhone zoomt in op invoervelden < 16px (28/11):** op `(pointer: coarse)` zijn alle `input/textarea/select` minstens 16px; `.tl-input` is daarvoor 34px hoog.
- **Menubalk bleef weg na toevoegen in de kalender (28/11):** een invoerveld dat uit de pagina verdwijnt geeft op iOS geen `focusout`, waardoor `body.typing` bleef staan. `syncTyping()` kijkt nu naar `document.activeElement` (ook via MutationObserver en visualViewport) en zet de pagina terug op 0. Stand toen: CACHE `lists-v25`.
- **Thema-tokens staan op twee plaatsen** voor licht: in `@media (prefers-color-scheme: light)` (automatisch) én in `:root[data-theme="light"]` (gekozen). Een nieuw token (zoals `--side`, 28/11) moet in beide, anders klopt het alleen in één van de twee (zo bleef de zijbalk donker in het gekozen lichte thema; opgelost in `lists-v27`).
- **Inline `style="display:flex"` op de lijstblokken** (`#viewList > div` enz.): wie die met CSS wil overschrijven (raster op de laptop), heeft `!important` nodig.
- **iPhone, menubalk zweeft bij korte pagina's:** op het beginscherm zet iOS een vaste balk niet tegen de onderrand als de pagina korter is dan het scherm. Oplossing: `.wrap { min-height: 100lvh }` op aanraakschermen. Niet weghalen.
- **iPhone, `background-attachment: fixed` werkt niet:** daarom staat de gloed op `body::before`. `body` moet doorzichtig blijven.
- **GitHub Pages bewaart pagina's ±10 minuten:** daarom haalt de service worker de pagina altijd met `cache: "no-cache"` op en herlaadt hij één keer bij een nieuwe versie. Verhoog `CACHE` in `sw.js` als de lijst met bestanden verandert.
- **Supabase geeft hoogstens 1000 rijen per vraag, zonder dat te melden (22/12):** tabellen altijd ophalen met `fetchAll()`, nooit met een losse `select("*")`.
- **Een vraag zonder antwoord blijft op een gsm soms eeuwig hangen (22/12):** alles naar Supabase loopt daarom via `sbFetch` (stopt na 20 s) en wordt opnieuw geprobeerd met `tryLater`. Supabase wacht zelf een minuut na een mislukte vernieuwing van de login; `tryLater` en `resume()` slaan die pauze over (`lastRefreshFailure`).
- **"Geen sessie" is niet hetzelfde als uitgelogd (22/12):** zonder internet meldt Supabase ook geen sessie. Kijk naar `savedUser()`: staat de login nog op het toestel, dan is de gebruiker ingelogd.
- **Bewaarplekken (Cache Storage) zijn gedeeld met de andere apps op hetzelfde webadres:** `sw.js` van Ordo wist alleen de eigen, die van Aurum wist ze bij elke nieuwe versie allemaal. Ordo haalt de foto's van Papieren dan gewoon opnieuw op.
- **Volgorde migratie en push:** nieuwe kolommen of tabellen eerst in de database, dan pas de app pushen.
- **`lists_my_household()` moet `volatile` blijven:** anders weigert de database het allereerste item van een nieuwe gebruiker.
- **Nieuwe accounts:** registreren staat uit. Een account maakt Bjorn zelf in Supabase (Authentication → Users → Add user, met "Auto Confirm"). Claude maakt geen accounts aan en kiest geen wachtwoorden.
- **Testen in de browser:** de service worker cachet ook de nep-database. Na het wijzigen van een stub twee keer herladen, en na het testen de service worker afmelden.
- **Schermafbeeldingen in het testvenster** zijn soms geschaald of lopen vast als het venster verborgen is: meet dan met JavaScript (`getBoundingClientRect`).
- **Git op Windows** meldt "LF will be replaced by CRLF": onschuldig.

---

## 10. Volgende stappen

1. **Bjorns evaluatie van de Planner** op iPhone en laptop verwerken.
2. **Fase 3 Planner:** delen met Stéphanie (Bjorn zet zijn diensten sinds v142 zelf in de agenda).
3. **Controleren of Delen met Stéphanie echt werkt:** zijn ze één huishouden (query in sectie 2)? Zo niet: Bjorn nodigt opnieuw uit via **Delen**, Stéphanie accepteert op haar gsm.
5. **Afdeling per item kunnen kiezen** (optioneel, vraagt een nieuwe migratie met een kolom in `lists_items`).

---

## 11. Samenhang met de andere apps

Alle apps staan in `C:\Users\Gebruiker\OneDrive\Documenten\Magnus Opus\` en hebben dezelfde huisstijl.

| App | Map | Verband met B lists |
|---|---|---|
| **Be Strong** (fitness) | `Magnus Opus\Athanor app` | **Eigenaar van het Supabase-project.** B lists is een gast-app met prefix `lists_`. Zelfde login. Raak nooit Be Strong-tabellen of -functies aan. `SUPABASE_SHARED.md` staat in alle drie de repo's (Be Strong, B lists, Our Network): pas je hem aan, doe dat in alle drie. Be Strong levert ook PGlite voor de migratietests. |
| **Our Network** | `Magnus Opus\Unio app` | Ook een gast-app in hetzelfde Supabase-project, met prefix `net_`. Nooit aanraken. |
| **Be finance** (Bjorn Finance) | `Magnus Opus\Aurum app` | Eigen, apart Supabase-project. Geen verband met de data van B lists. Nooit aanraken. |

Bijnamen die Bjorn gebruikt: "B lists" of "Be list" = deze app, "B strong" = Be Strong, "B finance" = Be finance.
