# Overdracht: B lists (Boodschappenlijst)

> **Naam vanaf 28/11/2026: Ordo** (van *ordo ab chao*, orde uit chaos; heette even Grimoire) (deel van het ecosysteem Magnum Opus). Zichtbaar in titel, beginscherm en merk; map, webadres, database en back-up-sleutels heten nog B lists.

Dit document is bedoeld voor een nieuwe Claude-sessie zonder voorkennis. Lees dit eerst, daarna `CLAUDE.md` (werkafspraken) en `SUPABASE_SHARED.md` (regels voor de gedeelde database).

- **Projectmap:** `C:\Users\Gebruiker\OneDrive\Documenten\Magnus Opus\B lists`
- **Live:** https://byornn1993.github.io/Boodschappenlijst/
- **Code:** https://github.com/Byornn1993/Boodschappenlijst (publiek, branch `main`)
- **Stand van dit document:** 3 december 2026

---

## 1. Wat is het

B lists (in de app heet hij "Boodschappenlijst", op het beginscherm "Boodschappen") is een persoonlijke lijstjes-app van Bjorn. Hij staat als app op zijn iPhone en wordt ook op de laptop gebruikt. Er zijn vijf lijsten:

| Tabblad | Wat | Gedeeld? |
|---|---|---|
| **Planner** (vroeger Thuis) | Planner in de stijl van Ellie: **Brain dump** (zonder dag) + een kolom per dag, met begintijd, duur, label, subtaken, notities en herhalen. Twee weergaven: **Kalender** (week met uren) en **Taken** (dagkolommen + tijdlijn). Een taak kan gekoppeld zijn aan een andere lijst (bv. "Winkelen" aan Boodschappen). | Nee, privé |
| **Boodschappen** | Wat je nu moet kopen. Afvinken = "In mandje", sorteren per afdeling, suggesties van eerder gebruikte items. | **Ja**, met het huishouden |
| **Vast** | Vaste items die je met één knop op Boodschappen zet. | **Ja**, met het huishouden |
| **Challenges** | Uitdagingen met een vinkje of met een doel en +1-teller, in twee lijsten: **Persoonlijk** en **Sales**. | Nee, privé |
| **Later kopen** | Verlanglijst met prijs, ★ voorrang en totaal. | Nee, privé |

Bjorn deelt Boodschappen en Vast met zijn vriendin Stéphanie (zij heeft een eigen account). Haar Thuis, Challenges en Later kopen zijn van haar alleen.

---

## 2. Huidige status

**lists-v97 (3/12, verbeterplan stap 9, Bjorns keuze A):** in Boodschappen is het label VAST vervangen door een klein gouden puntje voor de naam (`.vast-dot`, grijs bij afgevinkt, schermlezer: "vast item"). Op 390 px breekt "Melk" niet meer af. Op een heel smalle gsm (360 px) kan een langer woord zoals "Tomaten" nog afbreken. Stap 9 verder: opstartscherm blijft zoals het is (Bjorns keuze). CACHE `lists-v97`.

**lists-v96 (3/12, verbeterplan stap 7 deel 1):** één sleepmotor `tlDrag(e, b, o)` voor de tijdlijn; `blockDrag` (eigen taken: verplaatsen + onderrand) en `gBlockDrag` (Google-afspraak → Ordo-taak) geven alleen nog `onDrop`/`onResize` mee. Getest v94 ↔ v96: muis verplaatsen, langer maken, klein tikje opent het blad, vinger op de gsm (lang indrukken + schuiven): database identiek. **Google-blokken verslepen niet getest** (geen Google-afspraken in de testomgeving): Bjorn test op de iPhone. Deel 2 (lijstgreepje `dragStart`, kaarten `cardDrag`, vegen) bewust nog niet: verschillen meer, pas na Bjorns iPhone-test van deel 1. CACHE `lists-v96`.

**lists-v95 (3/12, verbeterplan stap 8):** de twee grootste functies opgesplitst, alleen verplaatst. `renderShopping` → `shopSequence` (volgorde met kopjes), `drawShopList`, `shopItemLi` (één regel Boodschappen), `drawStdList`, `stdItemLi` (één vast item, laptop/tablet). `drawSheet` → `sheetTop`, `sheetWhen`, `sheetTime` (Begint om + Duur), `sheetLabel`, `sheetRepeatLink`, `sheetSubtasks`, `sheetNotes`, `sheetFoot`, met bouwstenen `shSec`/`shRow`/`shTog`. Getest: 30 stappen (Boodschappen, Vast, taakblad op laptop en gsm) op v94 en v95, scherm en database identiek. Nog te doen: stap 7 (één sleepmotor, apart en met iPhone-test) en stap 9 (Bjorns keuzes). CACHE `lists-v95`.

**lists-v94 (3/12, verbeterplan stap 6):** één helper `dismissable({ close, open?, outside?, esc?, scroll?, resize? })` (bij het winkelmenuutje) vervangt 12 losse luisteraars voor ernaast tikken, Escape, scrollen en draaien: winkelmenuutje, Vast-blad (gsm), ⋮-menu, Analytics, Google Agenda-venster, taakblad en rechtsklikmenu. Volgorde = volgorde van aanmelden, zoals vroeger. Nieuw menuutje? Meld het aan met `dismissable(...)` in plaats van eigen luisteraars. Maandpaneel en herhaal-keuzevenster houden hun tijdelijke luisteraars. Getest: 19 handelingen (openen, ernaast tikken, Escape, scrollen, venster verkleinen; laptop + gsm) op v92 en v94 identiek; de test ving eerst een fout (Escape sloot Analytics niet meer), die is opgelost. CACHE `lists-v94`.

**lists-v93 (3/12, verbeterplan stap 5):** alle mediaregels van het script in één object `MQ` (begin van het script: `narrow`, `noSide`, `wideList`, `compactLand`, `touch`, `hover`, `mouse`, `reduce`, `lightOS`); 20 losse `matchMedia`-aanroepen vervangen. Bovenaan de stijl een lijst met de gebruikte schermbreedtes (CSS kent geen variabelen in `@media`): pas CSS en `MQ` samen aan. Waarden ongewijzigd (720/721, 900, 1180, 1240; hoogte 500/540). Getest samen met v94: berekende stijl van elk element gelijk aan v92 in 64 combinaties (licht/donker, 7 maten incl. 1200 en 1260 px, 5 tabbladen). CACHE `lists-v93`.

**lists-v92 (3/12, verbeterplan stap 4):** 198 stijlregels weg die door een latere regel altijd overschreven werden (zelfde selector, later, altijd geldig, zelfde eigenschap): vooral de menubalk (`.tabs`, 53), het taakblad (`.sheet`, `.sh-*`, 58), de melding, `.wrap` en `h1`. Fallbacks (dvh/lvh, color-mix, -webkit-) en `!important` niet aangeraakt. Controle: berekende stijl van elk element en `::before`/`::after` vergeleken met v91 in 46 combinaties (licht/donker, 5 maten, 5 tabbladen): identiek. Let op: de levende regels voor de menubalk staan nog op meerdere plekken (basis + glazen menubalk + per schermbreedte); dat samenbrengen hoort bij stap 5. CACHE `lists-v92`.

**lists-v91 (3/12, verbeterplan stap 3):** ontwerpvariabelen in `:root`. Lettergroottes: 25 losse waarden → schaal `--fs-micro` (9) t/m `--fs-title` (30), elke waarde afgerond naar de dichtstbijzijnde stap (hooguit ±0,7 px; invoervelden blijven 16 px). Afrondingen 6–24 px → `--r-xs/sm/md/r/lg/xl/2xl` (8/10/12/14/18/22/24). Bewegingen: 6 curves → `--ease-out`, `--ease-in-out`, `--ease-std`, `--ease-in`. Bovenste lagen: `--z-nav` … `--z-splash` (zelfde waarden). Nieuwe stijl: gebruik de variabelen, geen losse getallen. Zichtbaar: tekst en hoeken minimaal anders, niets verspringt. CACHE `lists-v91`.

**lists-v90 (3/12, verbeterplan stap 2):** het lichte thema staat nog maar **één keer** in de CSS (`:root[data-theme="light"]`, ook voor het glas). `data-theme` is nu altijd `light` of `dark`, ook bij "automatisch": een klein script in `<head>` zet het vóór de eerste tekening, `applyTheme()` houdt het bij (ook als het toestel wisselt). Neveneffect (verbetering): bij "automatisch" op een licht toestel gebruikten het uitklapmenu van de Planner (laptop) en de laadbalkjes nog de donkere stijl; nu de lichte. Getest in Chromium: licht/donker/automatisch op 4 maten × 5 tabbladen, schermvergelijking met v89 identiek behalve dat ene uitklapmenu; automatisch volgt het toestel. Niet op de iPhone getest. CACHE `lists-v90`.

**lists-v89 (3/12, verbeterplan stap 1, rapport `rapporten/2026-12-03-ordo-codeanalyse.md` in het Claude-project):** opruimen zonder zichtbaar effect. Versiemarkeringen ("lists-vNN (Bjorn): …") uit de opmerkingen gehaald, de uitleg zelf blijft; de geschiedenis staat in git en hier. README bijgewerkt (Ordo, Planner, winkels, Google Agenda). Ongebruikte stijl `.qgroup` weg. iOS-opstartbeelden `splash/splash-*.png` verliesvrij gecomprimeerd (24,2 → 14,8 MB, pixel-identiek). Schermvergelijking voor/na: identiek. CACHE `lists-v89`.

**Volgende stappen verbeterplan:** 3 ontwerpvariabelen (lettergroottes, afrondingen, bewegingen, lagen), 4 CSS-lagen samenvoegen, 5 schermbreedtes centraliseren, 6 één helper voor menuutjes, 7 één sleepmotor (iPhone-test verplicht), 8 grote functies opsplitsen, 9 Bjorns keuzes (opstartscherm korter, animaties rustiger). Gezien bij het testen: op een smalle gsm (390 px) breekt een korte naam in Boodschappen af ("Mel k") als er een VAST- en winkelpil naast staan.

**lists-v88 (3/12, Bjorns filmpje "werkt niet netjes", na voorbeeld `Design apps`/chat: nu vs nieuw):** schuiven van Brain dump / paneel rechts: de agenda in het midden **rekt mee** in plaats van eerst extra dagen te tonen en aan het einde te verspringen. `plStretch()` past per beeld (requestAnimationFrame, 0,48 s, ease-out) de breedte van de dagkolommen en spacers aan (Kalender: `calW`, Taken: `COL_W`/`--col-w`) en houdt de eerste zichtbare dag vast (`plAnchor()`, als kommagetal); na het schuiven wordt het bord opgebouwd en met `plRestore()` exact op dezelfde plek gezet (vroeger sprong het naar de afgeronde `plStart`). Getest in Chromium 1440×900: Kalender en Taken, beide panelen, positie na elke klik identiek, geen JS-fouten. Niet op Bjorns laptop getest. CACHE `lists-v88`.

**lists-v87 (3/12, Bjorns vraag + filmpje):** op de laptop schuiven **Brain dump (links) en het paneel rechts vloeiend weg en terug** met de knoppen linksboven en rechtsboven (0,48 s), in plaats van te verspringen. `plSlide()`: de kolom krimpt/groeit via een overgang op `grid-template-columns`, het paneel houdt zijn breedte en glijdt buiten beeld (links met translateX, rechts vanzelf), de agenda in het midden schuift mee (marge vangt de tussenruimte op); daarna bouwt `renderTasks()` het bord zoals altijd. Gsm ongewijzigd. Getest in Chromium 1440×900 (Taken en Kalender, beide panelen apart en samen, geen JS-fouten); niet op Bjorns laptop getest. CACHE `lists-v87`.

**lists-v86 (3/12):** herfst **terug naar het originele design** (Bjorns keuze 3/12: minder blaadjes vond hij mooier): beelden overdag = origineel, nacht = origineel maar even licht als de andere seizoenen (zelfde lichtere nachtlaag, toegepast op de originele beelden). Winter A en lichtere nacht in alle seizoenen blijven. Bewaarplek nu `splash-seizoen-3` (oude worden opgeruimd), zodat toestellen die de herfst al ophaalden het origineel terugkrijgen. CACHE `lists-v86`.

**lists-v85 (3/12):** nieuwe opstartbeelden (Bjorns keuze 3/12 na voorbeelden in `Design apps/`): **nacht duidelijk lichter in alle seizoenen** (de vermenigvuldig-laag `nightOv` 45 % naar wit gemengd; lucht, maan en sterren blijven donker), **herfst**: 22 extra vallende bladeren gelijkmatig verspreid (dubbel zoveel als voorheen, ook onder het logo; logovlak blijft vrij) + hoopjes blad onder de bomen + dichter bladertapijt vooraan, **winter**: meer sneeuw in drie lagen + sneeuwkristallen + fijne sneeuwspikkels op de grond. Lente- en zomerbeelden overdag ongewijzigd. Bron gsm: `Design apps/ordo-opstartscherm-seizoenen.html` + `Design apps/seizoen-details.py` (`python seizoen-details.py 0.45`, variant A); laptop: bestaande beelden bewerkt (nacht: per lijn gedeeld door de oude en vermenigvuldigd met de lichtere laag; herfst/winter: extra laag erbovenop). Zelfde beelden in alle vier de apps. Bewaarplek opstartbeelden hernoemd naar **`splash-seizoen-2`** zodat toestellen de nieuwe beelden één keer opnieuw ophalen; oude `splash-seizoen` wordt opgeruimd. Niet op een echte iPhone getest. CACHE `lists-v85`.

**lists-v84 (2/12, Bjorn: "in- en uitschuiven iets vertragen"):** maandpaneel openen 0,7 s (was 0,46 s, zachtere curve), inhoud schuift mee in 0,6 s na 0,1 s, sluiten 0,5 s (was 0,34 s). CACHE `lists-v84`.

**lists-v83 (2/12, Bjorns schermopname: maandpaneel moet vloeiender open en toe):** oorzaak: op Bjorns iPhone staat "Verminder beweging" aan, en het paneel sloeg dan elke animatie over (verscheen en verdween in één beeldje). Nu altijd geanimeerd: openen = van boven naar beneden openvouwen (`clip-path` + `translateY`, 0,46 s) met de inhoud die zacht mee inschuift (`.opening`, alleen bij openen), sluiten = omhoog dichtvouwen (0,34 s, element pas daarna weg). Ook het schuiven tussen maanden (`mpSlide`) speelt nu bij "Verminder beweging". Getest met /stub 393×852 touch, licht thema, reduced-motion aan: beeldjes tijdens openen/sluiten, vegen naar januari; geen JS-fouten. Niet op een echte iPhone getest. CACHE `lists-v83`.

**lists-v82 (2/12, Bjorn: "ga terug naar vorige versie van glazig niveau"):** maandpaneel terug op het glas van v80 (`var(--glass)`, blur 30 px, `--gl-line`, geen tekstschaduw). Het meeschuiven bij vegen van v81 blijft. Getest met /stub 393×852 touch: vegen en pijltjes werken, geen JS-fouten. CACHE `lists-v82`.

**lists-v81 (2/12, Bjorns vragen over het maandpaneel):** (1) **Vegen schuift echt:** de maand volgt je vinger (`mpSwipe`); ≥ 22 % van de breedte of een snelle veeg → hij schuift weg en de volgende/vorige maand schuift van de andere kant binnen (`mpSlide`), anders veert hij terug; aan het begin/einde van het bereik stroef en altijd terug. Pijltjes en maandknoppen gebruiken dezelfde schuifbeweging. De tik na een veeg kiest geen dag (`mpNoTap`). (2) **Meer glazig:** paneel veel doorzichtiger (30 % van `--bg` + lichte glans), vervaging 12 px i.p.v. 30 px, gouden rand en lichtrand; zachte tekstschaduw houdt de cijfers leesbaar. Getest met /stub 393×852 touch (CDP), donker en licht: kleine veeg veert terug, grote veeg links → januari, rechts → december, pijltje; geen JS-fouten. Niet op een echte iPhone getest. CACHE `lists-v81`.

**lists-v80 (2/12, Bjorns vraag "knop om door de maanden te scrollen + glazen uitklapmenu zoals Google Agenda"; probleem: verder vooruit plannen):** maandkiezer. **Gsm:** in de Planner is de titel de maand van de gekozen dag ("December ▾", jaartal erbij als het niet dit jaar is; `planTitle()`); de naam Ordo staat daar dus niet meer (wel op de andere pagina's). **Laptop:** het datumbereik (`#plRange`, nu een knop) toont ▾. Tik/klik → glazen paneel `#monthPanel` (`openMonthPanel`/`drawMonthPanel`): maandraster ma–zo met puntjes per dag (`mpDots`: Ordo-taken in labelkleur of goud, Google-afspraken in de kleur van hun agenda, max 3 + "+"), pijltjes en vegen (links/rechts) voor vorige/volgende maand, een veegbare rij maandknoppen met jaartal bij elk nieuw jaar (bereik = laptopbereik `RANGE_START`–`RANGE_END`, nu jan 2026 – dec 2028), en Vandaag. Dag kiezen (`mpPick`): gsm = die dag; laptop = `plSel` + de week van die dag in beeld. Sluit bij tik ernaast, Esc, wisselen van pagina of venstergrootte. Laden pas na `window.mpReady` (anders TDZ bij de eerste `setView`). Getest met /stub 393×852 touch en 1440×900 muis: openen, >, maandknop mrt, 15 maart kiezen, sluiten, titel terug op Boodschappen; geen JS-fouten. Niet op een echte iPhone getest. CACHE `lists-v80`. **Gemaakt in de GitHub-kopie** (laptopmap was die dag niet bereikbaar): laptop eerst `git pull`.

**lists-v79 (2/12, Bjorns schermopname: na + bij een subtaak bleef het toetsenbord open):** algemene regel op aanraakschermen (`pointer: coarse`): **na elke actie sluit het iPhone-toetsenbord**. Op de iPhone krijgt een knop geen focus, dus het tekstveld bleef actief. Drie luisteraars op `document` (vlak boven `swipe()`): `click` op iets dat geen tekstveld/keuzelijst (of label ervan) is, `submit` van elk formulier, en Enter in een tekstveld → `closeKeyboard()` = `activeElement.blur()` in een `setTimeout(0)`, dus ná de eigen code (ook als die het veld opnieuw focust, zoals subtaak +). In een ander tekstveld tikken laat het toetsenbord open. Laptop ongewijzigd. Gevolg: ook na een boodschap of suggestie toevoegen sluit het toetsenbord (Bjorns keuze: "bij alle acties"). Getest met /stub 393×852 touch: subtaak via + en Enter, label typen + stapper, wisselen naar notities (blijft open), boodschap met Enter; geen JS-fouten. CACHE `lists-v79`.

**lists-v78 (2/12, Bjorns vraag "animatie vinkje en doorstrepen en terug ook op de iPhone, overal waar het kan"):** (1) De animatie (vakje veert, streep links → rechts, vervagen; en omgekeerd) speelt nu **ook bij "Verminder beweging"** (iOS Toegankelijkheid; `prefers-reduced-motion`). Vroeger sloegen `withFlair`, `undoWithFlair` en `tlFlair` en de CSS alles over, waarschijnlijk de reden dat Bjorn het op de iPhone niet zag. Bij die instelling blijven alleen het verschuiven (`.leaving` transform) en de zwevende "Alles in je mandje" uit. (2) **Boodschappen vegen** (In mandje / Terug op lijst) = `cb.click()`, dus met animatie (zoals Taken, Challenges en Later kopen al deden). (3) **Subtaken in het taakblad**: vakje veert + gouden streep over de tekst (`.sh-sname::after`, lengte = tekstbreedte via `subTextW` met canvas), terug trekt de streep zich in; geen `line-through` meer. Getest met /stub 393×852 touch en reduced-motion aan: taakstreep 1 % → 85 % → 100 %, subtaak heen en terug, vegen bij Melk → just-done → in mandje; geen JS-fouten. Niet op een echte iPhone getest. CACHE `lists-v78`.

**lists-v77 (2/12, Bjorns melding van de gsm, vier punten):**
- **Subtaken invullen:** toevoegen zit nu in een `<form class="sh-addsub">` met knop **+** (de iPhone-toets verstuurt een formulier betrouwbaar; vroeger alleen `keydown Enter`). Nieuwe subtaak komt erbij zonder het blad opnieuw te tekenen (`subLi`), dus het veld houdt de focus en het toetsenbord blijft open. Tekst die nog in het veld staat wordt bewaard bij ernaast tikken (`onblur`, regel verschijnt pas na 350 ms zodat de knop Klaar niet onder je vinger wegschuift) en bij sluiten (`sheetPending` in `closeSheet`). Afvinken en ✕ van een subtaak tekenen het blad ook niet meer opnieuw.
- **Uur en duur (de gele eitjes):** sectie **Begint om** = veegbare rij uur-eitjes 00u–23u (gekozen uur in het midden) + kwartieren :00/:15/:30/:45 + het iPhone-tijdveld voor een precies uur + Geen uur. Sectie **Duur** = 15 min … 3u + een −/+ stapper per 15 min (15 min–12u). Een tik zet alleen de knoppen om (`syncTime`), geen nieuw blad, dus niets verspringt; bewaart meteen. Het blad opent nu altijd bovenaan (scrollTop na tonen).
- **Meescrollen tijdens slepen:** `tlAutoScroll(ev, again)` draait nu een eigen lus (`requestAnimationFrame`) zolang de vinger/muis in de randzone staat (gsm 70 px, laptop 44 px; sneller dichter bij de rand), ook zonder te bewegen; de onderrand houdt rekening met de zwevende menubalk. Na elke stap zet `again()` het spookblok opnieuw onder je vinger. Voor Ordo-blokken (`blockDrag`) en Google-blokken (`gBlockDrag`); stopt bij loslaten (`tlAutoStop`).
- **iPhone-functies tijdens vasthouden:** in de Planner op aanraakschermen geen tekstselectie/vergrootglas/callout (`#viewTask` user-select none, invoervelden uitgezonderd), `body.press-active` tijdens lang indrukken, selectie wissen bij het starten; `html { touch-action: manipulation }` (geen dubbeltik-zoom) en `maximum-scale=1` in de viewport (geen automatisch inzoomen; knijpen kan op iOS nog).
Getest met /stub op 393×852 met echte aanraakgebeurtenissen (CDP): subtaak via Enter, via +, via ernaast tikken + Klaar (blad sluit en bewaart); 14u + :45 → 14:45, +15 +15 → 1u30, 30 min; blok vasthouden en vinger stil aan de onderrand → agenda scrolt 463 → 712 px door en blok landt op 23:30; klassen opgeruimd; geen JS-fouten. Niet op een echte iPhone getest (vooral selectie/zoom alleen daar te controleren). CACHE `lists-v77`.

**lists-v76 (2/12):** opstartbeelden **zuinig met data** (Bjorns keuze: altijd internet, offline hoeft niet per se). Niet meer vooraf in de SHELL; `splash()` in `sw.js` haalt een beeld pas op als het getoond wordt (alleen het huidige seizoen, gsm of laptop, licht of donker) en bewaart het in een eigen bewaarplek **`splash-seizoen`** die een update overleeft (wordt niet gewist bij een nieuwe CACHE). Elk beeld wordt dus maar één keer gedownload (± 150–570 kB). Eerste keer van een nieuw seizoen zonder internet = effen donker scherm met logo. Getest in Chromium: alleen herfst/bg-nacht.jpg (gsm) of herfst/bg-laptop-nacht.jpg (laptop) opgehaald; na een versie-update komt het beeld uit `splash-seizoen`. CACHE `lists-v76`.

**lists-v75 (2/12, Bjorns vraag + schermopname):** de **geïnstalleerde app op de laptop opent gemaximaliseerd**. Oorzaak: Chrome/Edge onthoudt per app de venstergrootte; na het herinstalleren voor de naam Ordo (28/11) opende Ordo in een klein standaardvenster, Aurum (nooit herinstalleerd) schermvullend. Nu: klein script vóór het seizoensscript na `#splash`: als losse app (`display-mode: standalone`), met muis (`pointer: fine`) en niet op iPhone/iPad (`navigator.standalone`), en het venster kleiner is dan het scherm → `moveTo(availLeft, availTop)` + `resizeTo(availWidth, availHeight)` (zo groot als het scherm, taakbalk blijft zichtbaar). In een gewoon browsertabblad doet de browser niets (mag niet). Niet op Bjorns laptop getest (headless Chromium kan geen app-venster nabootsen). CACHE `lists-v75`.

**lists-v74 (2/12, Bjorns vraag + keuze na voorbeeld):** opstartscherm **volgt het seizoen** op datum: **lente vanaf 20/3, zomer vanaf 21/6, herfst vanaf 23/9, winter vanaf 21/12** (tot 19/3), en blijft **3,69 s** staan (`min` in `hideSplash`, was 4 s; vangnet 4,5 s ongewijzigd). Het script direct na `#splash` zet vóór het eerste beeld `.s-lente`, `.s-herfst` of `.s-winter` (zomer = geen klasse = de bestaande beelden `splash/bg-*.jpg`); datum = klok van het toestel. Beelden per seizoen in `splash/<seizoen>/`: `bg-nacht.jpg`, `bg-dag.jpg` (1290×2796) en `bg-laptop-nacht.jpg`, `bg-laptop-dag.jpg` (2880×1800), zelfde tekening als zomer maar herkleurd (lente: bloesembomen, roze/gele bloemen, blaadjes; herfst: oranje/rode bomen, goudgras, vallende en liggende bladeren; winter: sneeuw, besneeuwde bomen, berijpt gras, sneeuwvlokken, koele nachthorizon). Bron: `Design apps/ordo-opstartscherm-seizoenen.html` (gsm, met seizoenknoppen); gemaakt met een script dat de zomertekening (`ordo-opstartscherm-voorbeeld.html` / `-laptop.html`) herkleurt. CSS-blok "lists-v74" direct na de laptopregel van v68. **Testen:** `?seizoen=lente|zomer|herfst|winter` achter het adres. `sw.js`: gsm-beelden van alle seizoenen in de SHELL (± 1,3 MB extra bij installatie, zodat de wissel ook offline werkt); laptopbeelden bij eerste gebruik. `tests/test-server.mjs` geeft nu ook `splash/<map>/…` door. Getest met /stub (393×852 touch en 1440×900, licht en donker, 4 seizoenen): juiste achtergrond, wegvagen start na ± 3,72 s; datumgrenzen met nagebootste klok (20/12 herfst, 21/12 winter, 19/3 winter, 20/3 lente, 20/6 lente, 21/6 zomer, 22/9 zomer, 23/9 herfst); geen JS-fouten. **Let op:** de iOS-opstartbeelden (`splash/splash-<w>x<h>.png`, wat iOS heel even toont vóór de pagina laadt) zijn nog de zomernacht; iOS leest die alleen bij installatie, dus niet per seizoen te wisselen. Niet op een echte iPhone getest. CACHE `lists-v74`.

**lists-v73 (2/12, Bjorns vraag):** laptop, Boodschappen → Snel toevoegen: vaste items weer **hernoemen** en **volgorde slepen** (wat v72 had weggenomen). Hernoemen: muis over een vast chipje → menuutje heeft nu een **potloodje** (`.sp-edit`, `openShopPop(it, pill, trash, edit)`) → de naam wordt een invoerveld in het chipje (`renameChip`): Enter of klik ernaast = bewaren (met controle op dubbele naam), Esc = annuleren. Alleen voor vaste items, niet voor "eerder gekocht". Volgorde: een vast chipje op een ander vast chipje laten vallen → links/rechts van dat chipje (gouden invoegstreepje `.ins-before`/`.ins-after`), `moveStd` past `stdOrder` aan via `reorder` over alle vaste items (dezelfde volgorde als vroeger op de Vast-pagina en op de gsm) en neemt de winkel van dat chipje over. Laten vallen op een leeg stuk van een vak = alleen winkel wisselen (ongewijzigd). Legende: "Muis erover = winkel, naam of wissen · slepen = volgorde of ander vak". Getest met /stub 1440×900: hernoemen, Esc, slepen binnen Lidl, naar een chipje in Action, naar een leeg stuk Overal; geen JS-fouten. CACHE `lists-v73`.

**lists-v72 (2/12, Bjorns vraag):** op de laptop (≥ 1240 px breed en > 500 px hoog, dezelfde grens als Snel toevoegen) staat bovenaan de rechterkolom van **Boodschappen** een toevoegbalk **"Nieuw vast item, bv. melk"** (`#addStdQ`, `#inStdQ`, suggesties in `#suggStdQ`), boven Snel toevoegen. Nieuw vast item krijgt de winkel van de filter bovenaan (Alles = Overal); `addToStd(name, shopQ)`. De **Vast-pagina is op de laptop verborgen** (`#tabStd` display none in die media query; `setView("std")` wordt daar `list`, ook als het venster breder wordt). Op gsm en tablet (< 1240 px) blijft Vast zoals het was. Hernoemen en volgorde: zie v73. Getest met /stub 1440×900 (Vast-tab weg, opgeslagen tab std → Boodschappen, Bananen toegevoegd als vast in Overal, suggesties) en 393×852 (Vast ongewijzigd); geen JS-fouten. CACHE `lists-v72`.

**lists-v71 (2/12, Bjorns vraag):** de subtaakteller (bv. 0/3) staat nu ook op het **agendablok** (Kalender en Tijdlijn), zelfde telling als in de takenkolom. Hoog blok: pilletje naast de tijd (in `.tl-meta`). Kort blok: rechtsboven in de hoek (naam krijgt ruimte via `padding-right`). Alles af = goud (`.tl-sub.all`). Smal blok (≤ 130 px, laptop-weekweergave) via container query: zonder icoontje. Herhaling-voorbeeldblokken tonen 0/n. Ook in de tooltip. Helper `tlSub(t, b, meta)` vlak boven `block()`; CSS-blok "lists-v71". Getest met /stub (1440×900 en 393×852 touch): 4 tellers juist (0/2, 0/1, 1/3, 1/1 goud), geen JS-fouten. Niet op een echte iPhone getest. CACHE `lists-v71`.

**lists-v70 (1/12, Bjorns vraag):** afvinken in de takenkolom → het blok van dezelfde taak in de agenda (`.tl-block[data-id]`, Kalender en het Tijdlijn-paneel) speelt **tegelijk dezelfde animatie**: streep links → rechts (0,55 s vanaf 0,1 s, kleur `--champ`) en vervagen naar 0,5. Terug openzetten: streep trekt zich terug (0,5 s). `tlFlair(t, cls)` + `undoTaskWithFlair`; de naam in het blok staat nu in `<span class="nm">` en de streep is een achtergrondlijn i.p.v. `text-decoration` (CSS-blok "lists-v70"). Respecteert "beperk beweging". Getest 1440×900 (Taken + Tijdlijn): na 0,33 s streep 30 % in kolom én blok, na 0,83 s 100 %, opgeslagen na 1,15 s; terug open idem; geen JS-fouten. CACHE `lists-v70`.

**lists-v69 (1/12, Bjorns vraag):** open taken schuiven **niet meer door naar vandaag**: ze blijven in de lijst én in de agenda op de dag waarop ze gepland zijn (`where()`: open taak = `t.day || today()`; voorheen ging een voorbije dag naar vandaag). Gevolgen: afvinken op een voorbije dag laat de taak op die dag staan (`setDone` verplaatst niets meer); het oranje label op zo'n taak heet nu "Niet afgevinkt" (was "sinds <datum>"); taken zonder dag komen nog steeds op vandaag. Herhalingen: geen voorbeeldblokjes meer op voorbije dagen (`repIndex`), en een oude herhaling afvinken zet de volgende keer op de eerste herhaaldag vanaf vandaag (niet in het verleden). Getest (stub, 1440×900): open 29/11 blijft 29/11, agendataak 30/11 blijft 30/11, dagelijks sinds 28/11 afgevinkt → nieuwe op 1/12; geen JS-fouten. CACHE `lists-v69`.

**lists-v68 (1/12, Bjorns vraag + keuze na voorbeeld laptop):** opstartscherm minstens **4 s** (gsm en laptop; `min` in `hideSplash`). Op een liggend scherm (`orientation: landscape`: laptop, liggende gsm) een eigen breed landschap: `splash/bg-laptop-nacht.jpg` / `bg-laptop-dag.jpg` (2880×1800, grote wolk boven het logo + twee kleinere, grote bosjes in de hoeken). Niet in de SHELL van `sw.js` (anders downloadt de gsm ze ook); de service worker bewaart ze bij het eerste gebruik. Bron: `Claude outputs/ordo-opstartscherm-laptop.html`. CACHE `lists-v68`.

**lists-v67 (1/12, Bjorns vraag "zorg dat ik over dit vak ook kan swipen"):** gsm, Planner (Kalender én Taken): zijwaarts vegen over het dagvak (`#plBoard`) = volgende dag (naar links) / vorige dag (naar rechts), via `shiftDays`. Het vak volgt de vinger (licht vervagend); ≥ 70 px of een snelle veeg (> 30 px binnen 260 ms) → schuift weg, nieuwe dag schuift binnen; anders veert het terug. Omhoog/omlaag blijft gewoon scrollen (`touch-action: pan-y` op het bord, alleen ≤ 720 px). Niet tijdens slepen (`dragging`/`touchDragging`), niet vanaf een taak met eigen veegactie (`li.swipeable`), niet in de Brain dump. Respecteert "beperk beweging" (dan meteen wisselen). Code: IIFE `daySwipe` vlak voor `$("plPrev").onclick`; CSS-blok "lists-v67". Getest 393×852 met echte aanraakgebeurtenissen (CDP): links → +1 dag, rechts → −1 dag, te kort en verticaal → geen wissel, snelle korte veeg → wissel; geen JS-fouten. Niet op een echte iPhone getest. CACHE `lists-v67`.

**lists-v66 (1/12, Bjorns vraag "maak er 3 seconden van"):** opstartscherm blijft minstens 3 s staan (was 2 s; `min` in `hideSplash`). Het vangnet van 4,5 s roept `hideSplash` aan, dat nog steeds de 3 s respecteert. CACHE `lists-v66`.

**lists-v65 (1/12, Bjorns keuze na voorbeeld "maak Ellie na"):** opstartscherm met een geschilderd landschap (lucht, één wolk bovenaan, heuvels in 5 lagen met bosjes, gras en bloemen, korrel + drukraster) achter het bestaande logo + "Ordo" + "Orde uit chaos." + laadlijntje (animatie ongewijzigd). De achtergrond is een **vaste afbeelding** (Bjorn: wolk niet animeren, "als foto is prima"): `splash/bg-nacht.jpg` (donker thema, standaard) en `splash/bg-dag.jpg` (licht thema), 1290×2796, `background-size: cover`. Het script direct na `#splash` leest `lists-theme` uit localStorage (zelfde regel als `applyTheme`, standaard donker) en zet `.day`. Tekst crème met zachte schaduw. Beide in de SHELL van `sw.js` (offline). iOS-opstartbeelden `splash/splash-<w>x<h>.png` opnieuw gemaakt: nachtlandschap + leeg logovlak op het midden (± 1–2,8 MB per stuk i.p.v. ± 130 kB; iOS haalt alleen het eigen formaat). Met licht thema toont iOS dus eerst heel even de nachtversie. Bron van de tekening: `Claude outputs/ordo-opstartscherm-voorbeeld.html`. `tests/test-server.mjs` geeft nu ook `splash/*.png|jpg` door. Getest 393×852 touch (donker + licht): juiste achtergrond, verdwijnt na ± 2 s, geen JS-fouten. Niet op een echte iPhone getest; nieuwe iOS-opstartbeelden soms pas na verwijderen + opnieuw toevoegen aan het beginscherm. CACHE `lists-v65`.

**lists-v64 (1/12, Bjorns vraag):** dagbalk bovenaan de Planner op de gsm is veegbaar met de vinger (`#plWeekScroll` in `renderWeek`): 4 weken terug tot 16 weken vooruit rond de gekozen dag, 7 dagen in beeld, rastert per dag (scroll-snap). De scrollpositie blijft behouden bij opnieuw tekenen; alleen als de gekozen dag buiten beeld valt (Vandaag, pijltjes) schuift de balk naar die week. Op de 1e van de maand staat de maand klein boven de dag. Dump blijft vast rechts. Ploeglabels (OD/MD/ND) passen erboven (`padding-top` op de veegbalk). Getest 393×852 touch: vegen, dag tikken (geen sprong), Vandaag; geen JS-fouten. CACHE `lists-v64`.

**lists-v63 (1/12):** Opstartscherm (1/12, Bjorns schermopname): het logo sprong de eerste 2–3 beeldjes ± 30 pt omlaag. Oorzaak: bij het openen is de app op de iPhone (status bar black-translucent) heel even minder hoog, en `top: 50%` volgde dat. Nu staan logo en tekst op `--sp-cy` = screen.height / 2 (gezet door een klein script direct na `#splash`, alleen als losse app op een aanraakscherm in staande stand); verder ongewijzigd. Aurum (status bar default) had dit niet. Getest met nagebootst kleiner venster: verschil 0. Niet op een echte iPhone getest. CACHE `lists-v63`.

**lists-v62 (30/11, Bjorns vraag "vertraag een klein beetje"):** opstartscherm trager zodat logo en animatie duidelijk zijn: vinkje tekent in 0,85 s (vanaf 0,25 s), naam vanaf 1 s, zin vanaf 1,22 s, laadlijntje vanaf 1,5 s; minstens 2 s zichtbaar (was 1,2 s), maximaal 4,5 s. Athanor en Unio kregen een opstartscherm in dezelfde stijl. CACHE `lists-v62`.

**lists-v61 (30/11, Bjorn):** het vinkje op het opstartscherm wordt weer getekend (stroke, zoals v45); de veer-versie uit v60 is weg. Systeemletter en rustiger wegvagen uit v60 blijven. CACHE `lists-v61`.

**lists-v60 (30/11, Bjorns keuze na voorbeeld + melding opstartscherm):**
- **Vast op de gsm (≤ 720 px) eenvoudig** (`drawStdPhone`, `#stdPhone`): bovenaan één winkel kiezen (Lidl · Action · Overal, cijfer = nog niet op je lijst; keuze bewaard in `lists-stdshop`); per item **+ Lijst / ✓ Op lijst** en **⋯** → glazen paneel onderaan (`openVSheet`): naam aanpassen, winkel kiezen, Verwijderen (met Ongedaan maken). Daaronder "Eerder gekocht" voor die winkel, en "Alle n vaste items op lijst". Een nieuw vast item krijgt de gekozen winkel. Geen kopjes, vakken of lang indrukken meer op de gsm; verslepen in Vast kan op de gsm niet meer (laptop wel). Laptop-Vast blijft zoals v58.
- **Opstartscherm hapert:** "Ordo" en "Orde uit chaos." nu in de systeemletter (Inter van Google kwam later binnen en deed de tekst verspringen); vinkje verschijnt met transform/opacity i.p.v. stroke-tekenen (loopt op de grafische kaart terwijl de app opstart); wegvagen alleen doorzichtigheid (geen scale) en pas twee beeldjes nadat de app eronder getekend is; de inschuif-animatie van de lijsten wordt overgeslagen als het opstartscherm er nog over ligt. Niet op een echte iPhone getest.
- Getest 393×852 touch: winkel kiezen, + Lijst, ⋯ → Action, Verwijderen, opstartscherm verdwijnt; geen JS-fouten. CACHE `lists-v60`.

**lists-v59 (30/11, Bjorns vraag):** muis over een chipje in Snel toevoegen (en over elke winkelpil) opent meteen het glazen winkelmenuutje (`hoverPop`, 0,14 s), nu met een **vuilbakje** achteraan (`openShopPop(it, anker, trash)`): chipje vast = vast item verwijderen, chipje eerder gekocht = vergeten, pil op de boodschappenlijst = van de lijst halen, pil in Vast = vast item verwijderen; altijd met Ongedaan maken. Klik op het chipje zelf = nog steeds op je lijst (menuutje sluit). Op de gsm: lang indrukken (chipje) of tik (pil), ook met vuilbakje. Slepen sluit het menuutje. Getest 1600×950 met muis, geen JS-fouten. CACHE `lists-v59`.

**lists-v58 (30/11, Bjorns vraag): Snel toevoegen en Vast per winkel.**
- **Laptop, Boodschappen → Snel toevoegen:** drie vakken **Lidl · Action · Overal** (`quickBoxes()`), elk met eerst de vaste items die nog niet op je lijst staan (volle rand) en dan "eerder gekocht" (stippelrand, max. 18 in totaal), legende bovenaan. Tik = op je lijst. Winkel wijzigen (wordt onthouden in `shop`): chipje **slepen naar een ander vak** (HTML5 drag & drop, alleen muis), **rechtermuisklik** of **lang indrukken** (gsm, 0,48 s) → het glazen winkelmenuutje (`openShopPop`). Bij een winkelfilter alleen dat vak + Overal.
- **Vast (gsm en laptop):** lijst per winkel met kopjes "Lidl · 2 nog niet op je lijst" / "… alles op je lijst"; binnen een winkel eerst wat nog niet op je lijst staat. Bovenaan "Eerder gekocht, per winkel" in dezelfde drie vakken (onder elkaar op de gsm), altijd alle winkels.
- Getest in Chromium (1600×950 muis: slepen Brood → Lidl, Catfood → Action, rechtermuisklik Melk → Lidl; 393×852 touch: lang indrukken Sandwich → Lidl, zonder dat het op de lijst komt). Geen JS-fouten. CACHE `lists-v58`.

**lists-v57 (30/11, Bjorns keuze A uit 4 voorbeelden):** in de Planner staat bij de Brain dump een geanimeerd lampje (goud, 5 stralen) in plaats van "zonder dag" (`ideaBulb()`, CSS-blok "lists-v57"). Stralen pulseren om en om naar buiten (1,6 s), de gloeidraad gloeit mee. Omdat de Planner vaak opnieuw tekent, krijgt elk lampje een negatieve vertraging volgens de klok (`--ib-t`), zodat de animatie doorloopt in plaats van te herstarten. Staat stil bij "beperk beweging"; schermlezer: "Ideeën zonder dag". Getest op 1440×900 en 393×852 (via "Dump"), geen JS-fouten. CACHE `lists-v57`.

**lists-v56 (30/11, Bjorns keuze na voorbeeld): Snel toevoegen + slimme Vast-lijst.**
- **Laptop (≥ 1240 px), Boodschappen:** de lege rechterkolom is nu "Snel toevoegen": vaste items die nog niet op je lijst staan + "Eerder gekocht" (andere items die al eens op je lijst stonden, laatst gebruikt eerst, max. 10; er wordt geen aantal keer gekocht bijgehouden, dus geen "vaak") + knop "Alle vaste items op lijst". Eén tik = op je lijst met de winkel die het item al heeft; volgt het winkelfilter. Daaronder "In mandje". Opbouw: `#listMain` (links) en `#listSide` (rechts) zijn `display: contents` op smallere schermen, dus de volgorde op de gsm is ongewijzigd; `drawQuick()`, `quickChip()`, `recentItems()`. "Laatst gebruikt" komt uit `updated_at`, bewaard in `updAt` (geen veld op het item, anders zou het mee opgeslagen worden).
- **Vast (gsm en laptop), Boodschappen en Vast blijven aparte tabbladen op de gsm:** lijst in twee groepen "Nog niet op je lijst · n" en "Al op je lijst · n" (verslepen binnen elke groep), bovenaan "Eerder gekocht" + "Alle n vaste items op lijst" (`#stdRecent`; laptop rechts onder het invoerveld, verdwijnt zolang er suggesties staan). Knop per item korter: "+ Lijst" / "✓ Lijst" (de naam brak op de gsm letter per letter door de winkelpil).
- Getest in Chromium (1600×950 muis, 393×852 touch): chips zetten items op de lijst, groepen kloppen, geen JS-fouten. CACHE `lists-v56`.

**lists-v55 (30/11, Bjorns vragen):**
- **Planner op de laptop:** muis over de icoonstrook links → die klapt open tot een glazen paneel (236 px) met de namen en het logo met "Ordo", over de kalender heen (de kalender verspringt niet). Muis weg → terug de icoonstrook. Alleen in de Planner, alleen met muis (`hover: hover` + `pointer: fine`); met Tab (toetsenbord) gaat hij ook open (`:has(:focus-visible)`, niet `:focus-within`, anders bleef hij open na een klik). CSS-blok "lists-v55" achteraan het hoofd-stijlblok. Let op: er staat op regel 25 een klein ander `<style>`-blok; nieuwe CSS hoort in het grote blok, anders wint de oudere regel.
- **Winkel kiezen met een glazen menuutje:** muis over de winkelpil (laptop, na 0,12 s) of tik erop (gsm) → klein glazen menu Lidl · Action · Overal, huidige in goud; één klik/tik kiest (`openShopPop`, `setShop`, `#shopPop`). Sluit bij muis weg (0,22 s), buiten tikken, scrollen of Escape. Vervangt het rondwisselen per tik uit v54.
- Getest in Chromium: laptop 1440×900 met muis (open/dicht, iconen blijven op 41 px, inhoud schuift niet, ook licht thema), gsm 393×852 met touch (tik → menu → Lidl opgeslagen, buiten tikken sluit). Geen JS-fouten. CACHE `lists-v55`.

**lists-v54 (30/11, Bjorns vraag "niet alles is voor de Lidl"): winkel per boodschappen-item.** Migratie `012_winkel.sql` (uitgevoerd 30/11 na Bjorns ja; test `tests/db/migratie-012.mjs`): kolom `shop text` op `lists_items` (leeg = **Overal**, max 40 tekens). Bestaande items bleven op Overal (Bjorns keuze). In de app: `SHOPS = ["Lidl", "Action"]` (nieuwe winkel = alleen daar toevoegen). Balk onder het invoerveld **Alles · Lidl · Action** met aantallen (`#shopBar`, keuze bewaard in `lists-shop`); bij een winkel zie je die winkel + Overal, en een nieuw item krijgt die winkel. Zodra iets een winkel heeft, staan er kopjes per winkel (Lidl, Action, Overal); "Per afdeling" werkt daarbinnen, verslepen binnen dezelfde groep. Op elk open item en in Vast een pil met de winkel: tik = Overal → Lidl → Action → Overal (`cycleShop`). Lege staat in een filter: "Niets nodig in de Action". Getest in Chromium (393×852, nep-database), geen JS-fouten. CACHE `lists-v54`.
Hapering (Bjorns schermopname 14:12, vóór v53): bij "Opslaan…" (korter dan "Gesynchroniseerd") paste de syncregel naast de titel, waardoor de kop een rij kromp en alles even omhoog sprong. Sinds v53 staat de syncregel altijd op een eigen rij (`header .meta { flex-basis: 100% }`); getest: kophoogte blijft gelijk bij Opslaan…, Offline, Verbinden… en Gesynchroniseerd.

**lists-v53 (30/11, Bjorns keuze B):** wazige kop op de iPhone verholpen. Oorzaak: iOS 26 legt bij `apple-mobile-web-app-status-bar-style` = `black-translucent` een vervaging (Liquid Glass, randeffect) onder de statusbalk die ±30 pt in de pagina loopt; Aurum gebruikt `default` en heeft er geen last van. Op de gsm (≤ 720 px) krijgt `.wrap` nu `padding-top: max(14px, safe-area + min(30px, safe-area))` (in de browser zonder veilige zone blijft het 14 px), en ⋮ (`#btnMenu`) staat absoluut naast het zonnetje (`right: 48px`), sync-regel op een eigen rij. Ook de Planner zakt mee. Getest met nagebootste veilige zone van 62 px op 440×956: Boodschappen, Later kopen, Planner en het menu. Nog bevestigen op de iPhone. (De wijziging in v52 was dus niet de oorzaak; die blijft staan, ze is onschadelijk.)

**lists-v52 (30/11):** geen scale()-animaties meer in het thema-icoon (Bjorns screenshot: titel en knop bovenaan wazig op de iPhone; waarschijnlijk tekende Safari de kop op de laagste schaal van de animatie). Stralen krimpen nu via `stroke-dasharray` (8 losse stralen met `pathLength="1"`, getekend van binnen naar buiten), sterretjes groeien via `stroke-width` en draaien; maan blijft wiegen (alleen rotatie). Nog te bevestigen op de iPhone.

**lists-v51 (30/11, Bjorn: "maan niet duidelijk"):** maan wiegt sterker en sneller (−18° tot +14°, 3 s) en deint 1,8 px op en neer; sterretjes ploppen op (schaal 0 → 1,35 → 1 met kwartdraai), om de 0,4 s een ander, cyclus 2 s.

**lists-v50 (30/11, Bjorns vraag):** zonnestralen langer (van 2 naar 3,5 eenheden, reiken tot de rand van het 24-vak) en de maan heeft 5 sterretjes in verschillende groottes (`.st.s1`–`.s5`, telkens ~0,5 s later twinkelend).

**lists-v49 (30/11, Bjorns keuze uit voorbeeld):** themaknop rechtsboven leeft. Zon (donker thema) = variant B: de 4 straalparen worden om beurten korter en vager (2,4 s, telkens 0,6 s later). Maan (licht thema) = variant C: wiegt ±9° (4 s) met twee sterretjes die om beurten twinkelen. SVG in `applyTheme()` (`.ry`, `.mn`, `.st`), CSS onder `.themebtn` (`thRay`, `thRock`, `thTwinkle`); staat stil bij "minder beweging". Getest op 393×852 en 1440×900 met nep-Supabase, geen JS-fouten.

**lists-v48 (30/11, Bjorn: "voelt te snel"):** na het afvinken blijft het doorstreepte item 1,15 s staan (`FLAIR_DONE_MS`, was 0,56 s); de laatste 0,22 s vaagt het zacht weg (`.leaving`) en schuift dan naar Klaar. Terug openzetten: 0,6 s (`FLAIR_UNDO_MS`). CACHE `lists-v48`.

**lists-v47 (30/11, Bjorns vraag): ook terug openzetten is geanimeerd.** Een afgevinkt item/taak opnieuw aanvinken (`undoWithFlair`): de streep trekt zich terug van rechts naar links (0,5 s), de tekst wordt weer helder, het vakje veert; pas na 0,56 s wordt opgeslagen en schuift het terug naar de open lijst. Geldt in Planner, Boodschappen, Challenges en Later kopen. Getest: streep 100% → 0% in 0,5 s, daarna echt open. CACHE `lists-v47`.

**lists-v46 (30/11, Bjorns vraag "trek dit door de hele app"):** de bevestiging bij afvinken nu ook in Boodschappen, Challenges (Persoonlijk/Sales, met vinkje) en Later kopen: `withFlair(li, fn)` speelt eerst de animatie (vakje veert, gouden ring, streep links→rechts via `.name .nm` in `nameLabel`) en slaat pas na 0,56 s op. Laatste item op de boodschappenlijst afgevinkt → "✦ Alles in je mandje ✦" (`flourish`). Typografie, skeletons en opstartscherm gelden al voor de hele app. Getest (393×852), geen JS-fouten. CACHE `lists-v46`.

**lists-v42 t/m v45 (30/11): premium, stap per stap** (ontwerp goedgekeurd door Bjorn; voorbeeld: `Claude outputs`/chat `ordo-premium-ontwerp.html`).
- **v42 typografie:** Inter variabel met optische maat (`opsz`), titel 30/700 (gsm 28), kop 20/650, sectiekopjes 11/700 goud in hoofdletters, kaartnaam 15.5/500, klein 12.5; vaste cijferbreedte (tabular-nums) op tijden, aantallen, bedragen, tijdlijn.
- **v43 bevestiging:** afvinken in de Planner (`doneWithFlair`): vakje veert in met gouden ring (`ckPop`, `ckRing`), streep trekt zich links→rechts door de naam (achtergrondlijn op `.name .nm`, 0,55 s), na 0,56 s pas `setDone` (render wacht via `animHold`). Laatste open taak van vandaag → kort "✦ Alles klaar voor vandaag ✦" (`allDoneCheck`). Respecteert 'beperk beweging'. Alleen Planner-kaarten (lijsten zoals Boodschappen niet).
- **v44 skeletons:** `#loading` = gouden glans-skelet (titel + 4 kaarten) i.p.v. "Laden…"; tekst blijft voor schermlezers en wordt zichtbaar bij offline. `body.not-loaded` verbergt de lijsten tot alles er is (inlogscherm nooit), daarna schuiven ze in (`just-loaded`). Zie je alleen bij eerste keer laden/zonder cache.
- **v45 opstartscherm:** `#splash` bovenaan `<body>`: donker vlak, logovlak precies in het midden, vinkje tekent zich, "Ordo" + "Orde uit chaos." + gouden laadlijntje; minstens 1,2 s, weg zodra lijsten of inlogscherm klaar zijn (`hideSplash`, max 4 s). iOS-opstartbeelden `splash/splash-<w>x<h>.png` (11 iPhone-formaten, alleen het lege logovlak op #101418, zodat de animatie naadloos aansluit) via `apple-touch-startup-image`. iOS neemt nieuwe opstartbeelden soms pas over na het verwijderen en opnieuw toevoegen van de app aan het beginscherm.
- Getest in Chromium (393×852, 1440×900): typografie, afvinken (animatie, daarna echt klaar, terugzetten), Alles klaar, skeletons met trage nep-database, opstartscherm (login en met sessie), geen JS-fouten. CACHE `lists-v45`.

**lists-v41 (30/11, Bjorns vraag): gsm rechtop tot onderaan.** Sinds de zwevende glazen balk (v29) hield de pagina twee keer ruimte vrij (`.wrap` padding-bottom 108 px + `.scroller` 96 px): onderaan ~2 cm leeg. Nu `.wrap` zonder ruimte onderaan; in de Planner lopen dagkolom en kalender door tot de onderrand en schuiven onder de glazen balk door (`.pl-body` en `.tl-scroll` krijgen onderaan `--tabs-h` ruimte). Getest 393×852 en 430×932. CACHE `lists-v41`.

**lists-v40 (30/11, Bjorns vraag): taakblad slaat meteen op + linkerklik op Google = taakblad.**
- Elke wijziging in het taakblad wordt meteen uitgevoerd (`sheetSave()`): knoppen en keuzelijsten direct (aan het eind van `drawSheet`), tekstvelden na 400 ms pauze (`sheetSoon`), begintijd alleen als het uur volledig is (leegmaken = Geen uur). Sluiten (Klaar, ✕, naast het blad, Escape) bewaart wat nog wachtte; één melding bij sluiten.
- Linkerklik op een Google-blok, -chip of -regel opent hetzelfde taakblad (`openGSheet`), ingevuld met naam, dag, uur, duur en plaats (in notities), met een gekleurde uitleg bovenaan. Eerste wijziging = nieuwe Ordo-taak + deze keer verborgen in Ordo (Google ongewijzigd); volgende wijzigingen passen die taak aan. Openen zonder te wijzigen doet niets. Verwijderen = verbergen (bij herhaling eerst het keuzevenster). Details blijft via rechtermuisklik.
- Getest (1440×900 en 390×844): duur, koppeling, label, dag live opgeslagen terwijl het blad open blijft; Google → taak bij eerste wijziging, tweede wijziging past dezelfde taak aan; geen JS-fouten. CACHE `lists-v40`.

**lists-v39 (30/11, Bjorns vraag): Google-blokken verslepen (muis + vinger).** Gekopieerde afspraken (gewone taken) konden al verslepen; nu ook het Google-blok zelf. `gBlockDrag()`: laptop slepen met de muis, gsm lang indrukken en schuiven. Bij loslaten: nieuwe Ordo-taak op dat uur/die dag (zelfde duur) + deze keer van de Google-afspraak verborgen in Ordo (`hidden`). Google verandert niet (alleen lezen); melding zegt dat. Ongedaan maken haalt de taak weg en zet de afspraak terug. Gewone klik = details zoals voordien. Getest op 1440×900 en 390×844, geen JS-fouten. CACHE `lists-v39`.

**lists-v38 (30/11, Bjorns melding "herhalen doet niets"): herhalingen vooruit tonen.** Opslaan van Herhalen werkte wel, maar een herhalende taak bestaat maar één keer in de database en de volgende kwam pas bij afvinken: in de kalender zag je dus niets. Nu rekent `repIndex()` de komende keren uit (tot `RANGE_END`) en tonen tijdlijn/kalender (gestreepte blokken `↻`, `repBlock`), dagkolommen (`repList`) en gsm "Zonder uur" ze als voorbeeld. Tik = de taak openen. Ze worden echt zoals vroeger: bij afvinken (setDone). In het taakblad staat een korte uitleg onder Herhalen. Geen databasewijziging. Getest: wekelijks + dagelijks, afvinken verschuift de voorbeelden, geen JS-fouten. CACHE `lists-v38`.

**lists-v37 (30/11, Bjorns vraag): Google-afspraken verbergen + slepen met de vinger.**
- Migratie `011_agenda_verborgen.sql` (uitgevoerd 30/11 na Bjorns keuze "verbergen, synct"; getest met `tests/db/migratie-011.mjs`): kolom `hidden text[]` (max 2000) op `lists_calendar_feeds`. Sleutels: uid van één keer, `s:<reeks>` = alle keren, `f:<reeks>|<begin>` = deze en volgende keren. Reeks = uid zonder `@<datum>` (`gSeries`).
- Menu Google-afspraak: knop **Verwijderen** = verbergen in Ordo (in Google blijft alles). Bij een herhalende afspraak eerst een glazen keuzevenster zoals in Ellie (`gRecur`): Alleen deze keer / Deze en volgende keren / Alle keren in de reeks, Annuleren / Doorgaan. Ongedaan maken via de melding; alles terugzetten via ⋮ → Google Agenda ("N verborgen · terugzetten").
- Verplaatsen van Google-afspraken zelf kan niet (alleen lezen); kopieën in de Planner zijn gewone taken.
- **Slepen met de vinger** (gsm, Kalender/tijdlijn): taakblok lang indrukken → menu verschijnt; blijf je vinger houden en schuif je, dan verdwijnt het menu en verplaats je het blok naar een ander uur (zelfde logica als de muis, `blockDrag(e, b, t, true)`; `touchmove` geblokkeerd tijdens het slepen zodat de pagina niet scrolt). Duur aanpassen blijft alleen met de muis.
- Getest: keuzevenster (laptop), verbergen deze/volgende/alle + annuleren, vinger-slepen 10:00 → 12:15 (390×844), kort tikken opent nog de taak, geen JS-fouten. CACHE `lists-v37`.

**lists-v36 (30/11, Bjorns vraag): menu ook op Google-afspraken.** Rechtermuisklik (laptop) of lang indrukken (gsm) op een Google-blok, -chip of -regel opent hetzelfde glazen menu, maar met **Kopieer naar**: Planner (taak op die dag, met uur en duur), Boodschappen, Later kopen, Challenges · Persoonlijk / Sales; daaronder Details en Openen in Google Agenda. De afspraak blijft in Google staan (alleen lezen); Ongedaan maken haalt de kopie weg. `copyToList()` is afgesplitst uit `moveToList()`; `ctxOpen()` kiest taak- of Google-menu; Google-elementen hebben `data-g` = feed|uid. Getest (1440×900 muis, 390×844 touch), geen JS-fouten. CACHE `lists-v36`.

**lists-v35 (30/11, Bjorns vraag): taakblad compact.** Glas, gouden pillen en doorschijnende velden blijven, maar de indeling is weer die van vroeger (geen tegels per sectie, geen "TAAK"-label/greepje, kop en voet niet meer vast, sectienamen klein): alles in één oogopslag. CSS-blok "lists-v35" overschrijft het taakblad-deel van v33. CACHE `lists-v35`.

**lists-v34 (30/11, Bjorns vraag): Google Agenda in de Planner (alleen lezen). Migratie 010 + edge function `lists-gcal` uitgevoerd op 30/11 (Bjorns ja); app live na `Push Ordo.cmd`.** Bjorns keuzes: koppelen via het **geheime iCal-adres** (geen Google-login), afspraken als **aparte laag** (geen taken, geen dubbels), agenda's **Hoofdagenda en Schat** (niet BEZET).
- Database: migratie `010_agenda.sql` = tabel `lists_calendar_feeds` (naam, url, kleur, enabled, sort_order; RLS eigen rijen; url moet beginnen met `https://calendar.google.com/calendar/ical/`; in realtime). Getest: `node tests/db/migratie-010.mjs` (PGlite, alles OK).
- Edge function `lists-gcal` (`supabase/functions/lists-gcal/index.ts` + `expand.js`): POST `{from,to}` met de login van de gebruiker, leest de adressen met RLS (nooit service key), haalt ze bij Google op (alleen calendar.google.com, timeout 10 s), klapt herhalingen uit met ical.js 2.2.1 (EXDATE, verplaatste/geschrapte keren, tijdzones), geeft `{events, errors}`; het adres komt nooit terug in het antwoord. Max 400 dagen. Uitklappen getest met `tests/agenda-expand.mjs` (vraagt ical.js, zie bovenaan het bestand).
- App: ⋮ → **Google Agenda** (glazen venster): agenda koppelen (naam + geheim adres), kleur wisselen (bolletje), tonen aan/uit, loskoppelen (met Ongedaan maken), status + Nu verversen, uitleg waar het adres staat. Afspraken: blokken op de tijdlijn in de kleur van de agenda (gestreept, niet versleepbaar, delen de rijen met taken), hele-dag-afspraken als chip in de weekkop (laptop) en bij "Zonder uur" (gsm), bovenaan elke dagkolom als regels. Tik = detailvenster (agenda, titel, tijd, plaats, Openen in Google Agenda). Venster: 60 dagen terug tot 180 dagen vooruit rond de bekeken dag; verversen bij openen, terugkomen (na 5 min) en elke 10 min; laatste stand bewaard op het toestel (`lists-gcal-<user>`), dus ook offline zichtbaar.
- **Edge function v2 (30/11):** v1 liep vast op Bjorns grote hoofdagenda ("Memory limit exceeded" / "CPU Time exceeded", status 546). v2: `slim()` dunt de iCal-tekst eerst uit (alleen afspraken rond de periode, lange velden eruit), dagelijkse/wekelijkse herhalingen zonder COUNT springen vooruit tot vlak voor de periode, agenda's na elkaar i.p.v. tegelijk. Lokale test met een nep-agenda van 17 MB (30.000 afspraken + 40 herhalingen sinds 2014): 0,4 s, 62 MB.
- **Volgorde uitrollen:** 1) migratie 010 op productie (tellen voor/na), 2) edge function deployen (verify_jwt aan), 3) pas dan `Push Ordo.cmd` (anders zoekt de app een tabel die nog niet bestaat en staat de status op Offline), 4) Bjorn plakt zelf de geheime adressen van Hoofdagenda en Schat in Ordo (Claude ziet ze nooit).
- Getest met `tests/stub.js` (nep-edge function met afspraken rond vandaag) op 1440×900 en 390×844: koppelen, fout adres geweigerd, kleuren, aan/uit, blokken, chips, detailvenster, geen JS-fouten. CACHE `lists-v34`.

**lists-v33 (30/11, design, Bjorns keuze A): premium glas voor alle panelen en menu's.** CSS-blok "lists-v33" onderaan de stijl (tokens `--gl-*`). Taakblad: doorschijnend glas met gouden rand, klein gouden "TAAK" boven de titel, rond glazen sluitknopje, kop en voet (Verwijderen/Klaar) blijven staan bij scrollen, secties als glazen tegels met gouden sectienaam + lijntje, gekozen pil goud verloop met gloed, doorschijnende invulvelden met gouden focusrand. Gsm rechtop: blad met greepje en ronde hoeken 28 px. Laptop: **zwevend paneel** (480 px, 16 px van de randen, radius 26). Gsm liggend (≤ 500 px hoog): zelfde zwevend paneel, compacter (min(440 px, 58vw), 8 px marge, safe area rechts). Achtergrond achter blad en Analytics licht wazig. Zelfde glas voor ⋮-menu en Verplaats naar… (radius 20, gouden hover, openingsanimatie), Analytics (zwevend glaspaneel), Delen in de Planner en de melding onderaan. Getest in Chromium op 1440×900, 390×844 en 844×390, licht en donker; lang indrukken + menu werkt ook liggend. Geen JS-wijziging. CACHE `lists-v33`.

**lists-v32 (30/11, Bjorns vraag): taakblad schuift rustig in.** Gsm: het blad met taakdetails glijdt van onderen omhoog (0,46 s, iOS-achtige curve) en bij sluiten weer naar beneden (0,28 s); laptop: zelfde paneel schuift van rechts in en uit. Achtergrond fadet mee. `hideSheet()` zet klasse `closing` en verbergt pas na de animatie; een taak opnieuw openen tijdens het sluiten werkt gewoon. Geen animatie bij 'beperk beweging'. Getest in Chromium (390×844, 1440×900), geen JS-fouten. CACHE `lists-v32`.

**lists-v31 (30/11, Bjorns vraag): Verplaats naar…** Laptop: rechtermuisklik op een taak (kaart in Brain dump/dagkolom of blok in de kalender). Gsm: taak ± 0,5 s lang indrukken (trilt kort waar het toestel dat kan). Er opent een klein glazen menu (`#ctxMenu`, `openCtx()`) met **Verplaats naar** Boodschappen / Later kopen / Challenges · Persoonlijk / Challenges · Sales, plus Openen en Verwijderen. `moveToList(t, k)` maakt een nieuwe regel met dezelfde naam in die lijst (bestaat het boodschappenitem al, dan komt dat terug op de lijst) en wist de taak; **Ongedaan maken** zet beide terug. Subtaken en notitie gaan niet mee (de melding zegt dat). Lang indrukken stopt bij > 8 px bewegen (scrollen/vegen blijven werken); vegen start niet als het menu open is; de tik bij het loslaten opent de taak niet (`eatClick()`). Kalenderblokken hebben nu `data-id`. Geen databasewijziging. Getest met `tests/test-server.mjs` /stub in Chromium (1440×900 muis, 390×844 touch): menu, alle 4 bestemmingen, Ongedaan maken, gewone tik opent nog de taak, vegen vinkt nog af, geen JS-fouten. Nog niet op de iPhone. CACHE `lists-v31`.

**lists-v30 (29/11, Bjorns vraag): pagina's schuiven opzij** bij het wisselen van lijst, zoals Aurum v68. `slideView(k)` (View Transitions-API) rond `setView`; richting volgens `VIEW_ORDER` (= volgorde van `VIEWS`, menubalk). `.wrap` schuift (`page`, groep zonder morph, `overflow:hidden`); `.tabs` (`nav`) en `.side-brand` (`brand`) springen meteen naar hun nieuwe vorm (Planner-strook ↔ brede zijbalk). Geen animatie zonder API (iOS < 18) of met 'beperk beweging'. Getest met video-opname via `tests/test-server.mjs` /stub (390×844 en 1440×900), geen JS-fouten.

**lists-v29 (29/11, design, Bjorns keuze): glazen menubalk zoals Aurum v66/v67.** Positie ongewijzigd. Gsm rechtop: zwevende balk onderaan (12 px van de randen, radius 30, `backdrop-filter: blur(24px) saturate(170%)`, dunne gouden rand, lichtrand, schaduw); actief icoon goud met gloed + gouden puntje (`::after`); oude gouden streep (`::before`) en de onzichtbare verlenging onder de balk (`.tabs::after`) uit. Tablet rechtop (721–899): zelfde balk, gecentreerd, 540 px. Liggend/laag scherm: zwevende strook links (64 px). Laptop: zwevend glaspaneel links met tekst (236 px, 16 px van de randen, logo erin); Planner: zwevende icoonstrook van 68 px. Tokens `--glass*` + `--glass-gold` (licht/donker). CSS-blok "lists-v29" onderaan de stijl. Getest met `tests/test-server.mjs` (/stub, nepdata) in headless Chromium op 390×844, 844×390 en 1440×900, licht en donker. Nog niet op de iPhone.

**Werkt en staat live:**
- Inloggen met het Be Strong-account (dezelfde Supabase-login, nieuwe accounts maken kan alleen Bjorn in Supabase).
- Alle vijf lijsten: toevoegen, aanpassen (✎), verwijderen met "Ongedaan maken", afvinken, verslepen in eigen volgorde, vegen op de telefoon (rechts = afvinken, links = weghalen).
- Planner (vervangt Thuis Vandaag/Later): klaar op 27 november, database (migratie 008) uitgevoerd op 27 november. Live zodra Bjorn `Push B lists.cmd` heeft gedubbelklikt.
  - Brain dump = `later = true`. Op een dag = `later = false` + `day`. Open taak zonder dag of van een voorbije dag staat bij vandaag (alleen in beeld, met "sinds …"); afvinken zet `day` op de dag van afvinken.
  - Laptop: kaarten met de muis slepen tussen kolommen en naar de tijdlijn; blokken op de tijdlijn verslepen en aan de onderrand de duur trekken; klik op een leeg uur = taak typen.
  - Laptop: in Taken én Kalender lopen de dagen door van 1 januari van dit jaar tot en met 31 december 2028 (`RANGE_START`/`RANGE_END`). Alleen de dagen in beeld worden getekend, lege blokken links en rechts houden de schuifbalk juist. Pijltjes = een week verder. Bij openen, bij wisselen Kalender/Taken en met Vandaag staat **gisteren** links, zodat gisteren, vandaag en morgen altijd in beeld zijn (Bjorns wens, 27/11).
  - Telefoon: één dag met weekbalk + knop Dump; Kalender toont de dag met uren en "Zonder uur"-knopjes. Slepen op de tijdlijn alleen met de muis.
  - Snel toevoegen: `14:30 Tandarts 45m`. Herhalen: bij afvinken komt de volgende meteen op de volgende dag (dag/werkdagen/week/maand).
  - Afgevinkte taken blijven staan tot Bjorn op **Opruimen** drukt (logboek voor de weekreview).
  - **Laptop schermvullend (27/11, zoals Ellie):** in de Planner geen maximale breedte, compacte kop, kalender tot net boven de menubalk, uren 64 px hoog (gsm 52 px, `HPX`), kolombreedte in Taken past zich aan (`COL_W` 250–340 px), Brain dump/paneel rechts breder vanaf 1500 px.
  - **Panelen wegschuiven (28/11, zoals Ellie):** knop links naast de pijltjes verbergt/toont de Brain dump, knop rechts naast Kalender/Taken het paneel rechts. Onthouden per toestel (`lists-pl-hide-dump`, `lists-pl-hide-side`). Alleen op de laptop.
  - **App-shell (28/11, Bjorns specificatie "voelt als native app"):** `html`/`body` scrollen nooit (`overflow: hidden`, `overscroll-behavior: none`, body `position: fixed`). `.wrap` is `100dvh` hoog: kop vast, daaronder `<main id="scroller">` die als enige scrolt (lijsttabbladen). In de Planner scrollt zelfs die niet: alleen de dagkolommen (`.pl-body`, kop + invoerveld blijven staan), het kalenderraster (`.tl-scroll`) en de panelen. Code die vroeger de pagina scrolde gebruikt nu `scrollParent()` / `#scroller`. Safe areas via `env(safe-area-inset-*)` op `.wrap` (meta `viewport-fit=cover`, `black-translucent` en manifest `standalone` stonden al goed).
  - **Compacte landscape** (`(orientation: landscape) and (max-height: 500px)`, JS `compactLand`): menubalk = smalle strook links met alleen iconen (namen alleen voor schermlezers); in de Planner verdwijnt de kop en schuiven sync, thema, Delen en Uitloggen in de bovenbalk (`placeChrome()`); bovenste 20 px vrij voor iOS; uren 40 px hoog. In de Planner staan Delen/Uitloggen altijd klein bovenaan; het deelvenster zweeft dan rechtsboven. Afspraken: titel tot 2 regels, tijd alleen als het blok hoog genoeg is (≥ 38 px).
  - **Controle iPhone-formaten (28/11):** getest met een meetscript (390×844, 430×932, 844×390, 932×430, 780×360; alle tabbladen): niets buiten beeld, pagina scrolt nooit. Horizontaal gebruiken alle lijsten de volle breedte (`.wrap` zonder max-width). Planner-bovenbalk: knoppen worden iconen (Delen, Uitloggen, Opruimen, Kalender/Taken; namen blijven voor schermlezers in `.lbl`), datum valt weg onder 900 px breed, balk kan in het uiterste geval zijwaarts schuiven. Rechtop staan navigatie, Opruimen en Kalender/Taken op één rij. Onder de menubalk loopt de balkkleur door (`.tabs::after`, `html` achtergrond) zodat er op iOS geen lichte strook onder blijft. Lijsten in de Planner vervagen onderaan.
  - Er bestaat (nog) geen `design.md`; de huisstijl staat in deze HANDOVER (sectie Beslissingen) en in de projectinstructies.
  - **Gsm horizontaal (28/11, eerste versie, deels vervangen door de app-shell):** bij een breed maar laag scherm (`min-width: 721px` en `max-height: 540px`) staat de menubalk als smalle strook links, kolommen zijn zo hoog als hun inhoud (de pagina scrolt), kalenderuren 44 px. Kaarten krimpen nooit meer in elkaar (`flex-shrink: 0`).
  - **Werkrooster (27/11):** vaste cyclus van 10 dagen vanaf 5 januari 2027 tot en met 31 december 2028: 2× OD (07–15), 2× MD (15–23), 2× ND (23–07 de dag erna), 4× vrij. Staat als rekenregel in `index.html` (`ROSTER_START`, `ROSTER_END`, `ROSTER_CYCLE`, `SHIFTS`), niet in de database. Getoond als gestreepte band op de tijdlijn (nacht loopt door tot 07:00 de volgende dag), labeltje in de dagkoppen (OD/MD/ND/Vrij) en op de weekbalk van de gsm. Uitzonderingen (verlof, ruilen) kunnen nog niet; dat vraagt later een kleine tabel.
  - **Zijwaarts scrollen in Taken (28/11, `panDays()`):** muis slepen op een lege plek (niet op een taak), scrollwiel boven de dagkoppen, vinger/touchpad vegen, Shift+wiel en kantelwiel ook boven een takenlijst (`overscroll-behavior` alleen in y-richting op `.pl-body`) (kaart-veegacties zijn uit binnen `.pl-days`, `touch-action: pan-x pan-y`).
  - **Menu en Analytics (28/11):** knop ⋮ rechtsboven (`#btnMenu`, `#appMenu`) met Analytics, Thema, Delen, Uitloggen; de losse knoppen Thema/Delen/Uitloggen zijn verborgen (bestaan nog, het menu klikt ze aan). Analytics (`#analytics`, `drawAnalytics()`): periodes deze week/maand/dit jaar/vorig jaar; taken gedaan + vergelijking, gemiddeld per week, meest actieve dag, staafgrafiek, verdeling per label (% of aantal), lijst afgevinkte taken. Telt op `done_at` (of `day`). Bjorn: "vooral leuk", geen prioriteit.
  - **Opruimen = archiveren (migratie 009, 28/11):** kolom `archived boolean not null default false`. `allTasks` = alle taken (Analytics), `tasks` = zonder gearchiveerde (planner). Opruimen zet `archived = true` (met Ongedaan maken); vegen/Verwijderen wist nog echt. Alles wat vóór 28/11 opgeruimd werd, is weg.
  - **Opruimen** archiveert alleen afgevinkte taken **zonder uur**. Taken met een uur staan in de kalender en blijven altijd staan als geschiedenis (Bjorns wens, 27/11); weghalen kan enkel per taak.
- Challenges: Persoonlijk en Sales (zelfde opbouw). Live sinds 18 november.
- Delen van Boodschappen en Vast: uitnodigen op e-mailadres via de knop **Delen** onderaan, de ander accepteert of weigert, "Stoppen met delen" geeft ieder een eigen kopie. Live sinds 12 november.
- Werkt offline: wijzigingen gaan in een wachtrij op het toestel en worden verstuurd zodra er bereik is. De app zelf opent ook zonder bereik (service worker).
- Realtime: wijzigingen op het ene toestel verschijnen meteen op het andere (en bij Stéphanie).
- Licht en donker thema, huisstijl goud/antraciet. Gsm: menubalk onderaan (staand) of icoonstrook links (liggend). Laptop: zijbalk links (zie hieronder).
- **Design-standaard (28/11, avond, `lists-v26`):** Ordo volgt nu `../DESIGN-STANDAARD.md` (Aurum als norm). Alleen CSS + een ondertitel, geen nieuwe functies, geen databasewijziging.
  - Vanaf 900 px breed (en niet de liggende gsm, `min-height: 501px`): de menubalk wordt een **vaste zijbalk links** van 240 px met logo, naam "Ordo" en "Orde uit chaos." bovenaan (`.side-brand`, `--nav-w`). In de **Planner** is het een icoonstrook van 64 px (Bjorns keuze B), zodat de kalender zijn breedte houdt. De kalender loopt nu tot de onderrand.
  - Inhoud tot 1800 px breed met 32 px zijmarge (was 540 px, Challenges 960 px).
  - Vanaf 1240 px: **Boodschappen** = "Op je lijst" links, "In mandje" + "Vaste items op lijst" rechts. **Vast** = lijst links, invoerveld rechts. **Later kopen** = lijst links, totaal + Gekocht rechts. Kolommen max. 760 px. Tussen 900 en 1240 px één kolom (max. 760 px), Challenges dan onder elkaar.
  - **Themaknop rechtsboven (28/11, Bjorns keuze):** in de paginakop helemaal rechts een vierkant knopje (radius 12 px): zon in donker, maan in licht; één tik = licht ↔ donker (stand "automatisch" kan niet meer via de knop, een oude "auto"-keuze blijft werken tot je tikt). De oude themaknop is weg uit het ⋮-menu (`#mnTheme`). Knop `#btnThemeTgl`, icoon gezet in `applyTheme()`. Op de gsm staat hij absoluut rechtsboven naast de titel (Planner: op de rij). CACHE `lists-v28`.
  - Ondertitel onder de titel (`#subtitle`, `setSub()`), bv. "7 op je lijst · 2 in mandje"; alleen op de laptop, de gsm-kop blijft compact.
  - Verslepen in een lijst houdt alleen nog rekening met de menubalk als die onderaan staat (`barH`).
  - Getest met nepdata op 1920/1440/1280/1024 en gsm 390×844 / 844×390, licht en donker: de gsm-schermen zijn **pixel-identiek** aan vóór de wijziging.

**Nog niet echt getest (eerlijk):**
- Vandaag/Later en Persoonlijk/Sales zijn alleen met nep-gegevens getest en live op de laptop bekeken, nog niet op Bjorns iPhone. Bjorn gaat het evalueren.
- Vegen is nooit met een echte vinger op een iPhone getest, alleen nagebootst.
- Of Stéphanie de uitnodiging echt heeft geaccepteerd, is niet gecontroleerd. Controle: in de SQL Editor `select household_id, count(*) from public.lists_household_members group by 1;` (2 leden in één huishouden = gekoppeld).

**Half af / ideeën die besproken zijn:**
- Een challenge verplaatsen tussen Persoonlijk en Sales kan nog niet. Voorstel: een keuze in het aanpasformulier (✎), want naast een challenge staan op de telefoon al vijf knoppen.
- Op een smalle telefoon zijn de regels bij Thuis druk (✎, 🗑, pijltje, greepje). Voorstel als Bjorn dat vindt: het sleepgreepje op de telefoon weglaten.
- Afdeling per item zelf kiezen (nu raadt de app de afdeling op naam). Dat vraagt een extra kolom in `lists_items`.

---

## 3. Mappenstructuur

```
B lists/
├─ index.html              De hele app: HTML, CSS en JavaScript in één bestand (± 1550 regels)
├─ sw.js                   Service worker: app opent offline, updates komen meteen door
├─ manifest.webmanifest    PWA-instellingen (naam, kleuren, iconen)
├─ icon.svg, apple-touch-icon.png, pwa-192.png, pwa-512.png   App-iconen
├─ README.md               Korte uitleg hoe de code in elkaar zit
├─ SUPABASE_SHARED.md      Afspraken over het gedeelde Supabase-project (kopie staat ook in Be Strong en Our Network)
├─ HANDOVER.md             Dit document
├─ CLAUDE.md               Werkafspraken voor Claude
├─ supabase/migrations/    Alle databasewijzigingen, op volgorde (001 t/m 007) + LOG.md (wanneer uitgevoerd)
├─ tests/
│  ├─ test-server.mjs      Lokale testserver op poort 5181 (echte pagina met nep-database)
│  ├─ stub.js              Nep-Supabase voor één gebruiker
│  ├─ stub2.js             Nep-Supabase met meerdere gebruikers, huishoudens en Delen
│  └─ db/migratie-00X.mjs  Tests van de migraties 005, 006 en 007 op PGlite (Postgres in Node)
├─ .claude/launch.json     Startinstelling voor de testserver (naam "lists-test")
└─ import/                 Persoonlijke data van de eenmalige overzetting uit het oude artifact. Staat in .gitignore: NOOIT committen.
```

**Opbouw van `index.html`, van boven naar onder:**
1. **Stijl:** kleuren als CSS-variabelen (`--bg`, `--card`, `--accent`, …), donker standaard, licht via `data-theme`.
2. **HTML:** kop, menubalk (`.tabs`), per tabblad een `<section>` (`viewTask`, `viewList`, `viewStd`, `viewCh`, `viewBuy`), login, het blok Delen en de melding onderaan (`.toast`).
3. **Algemene hulpjes:** `pref`/`keep` (bewaren op het toestel), `say` (melding met "Ongedaan maken"), tabbladen (`setView`), thema.
4. **Regels in een lijst:** `btn`, `checkbox`, `swipe` (vegen), `grip` + `reorder` (verslepen).
5. **Per lijst** een `render…`-functie: `renderTasks`, `renderShopping`, `renderChallenges`, `renderBuys`. Aanpassen gebeurt in de regel zelf met `editForm`. Bij Boodschappen horen `AISLES` (afdelingen) en `suggest` (suggesties).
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
- **Tests:** Node (staat in `C:\Program Files\nodejs`) en PGlite, dat geleend wordt uit `..\Be strong\node_modules`. Er is geen Python op deze pc.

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

**Waar:** in het Supabase-project **Be Strong** (`mngqptjikxeihmmnibio`), schema `public`, alle tabellen met prefix `lists_`. Er staat geen data in bestanden of Excel. Op het toestel bewaart de app alleen een kopie (localStorage) voor offline gebruik.

| Tabel | Inhoud | Belangrijke kolommen |
|---|---|---|
| `lists_items` | Boodschappen en Vast (één item kan op beide staan) | `name`, `on_list`, `done`, `standard`, `list_order`, `std_order`, `household_id` (gedeeld), `user_id` (wie het aanmaakte) |
| `lists_tasks` | Planner | `name`, `link` (`list`/`ch`/`buy` of leeg), `later` (Brain dump), `day` (geplande dag, leeg = vandaag), `start_time`, `minutes`, `label`, `notes`, `subtasks` (jsonb-lijst `{id,name,done}`), `repeat` (`day`/`weekday`/`week`/`month`), `done`, `done_at`, `sort_order` |
| `lists_challenges` | Challenges | `name`, `goal` (leeg = vinkje), `count`, `sales` (Persoonlijk/Sales), `done`, `done_at`, `sort_order` |
| `lists_wishlist` | Later kopen | `name`, `price` (euro), `priority` (★), `bought`, `bought_at`, `sort_order` |
| `lists_households` | Huishoudens (voor Delen) | `id` |
| `lists_household_members` | Wie in welk huishouden zit (één per gebruiker) | `user_id`, `household_id` |
| `lists_invites` | Openstaande uitnodigingen | `email`, `household_id`, `user_id` (wie uitnodigde) |

- De vier lijsttabellen hebben `id`, `user_id`, `created_at` en `updated_at` (automatisch via trigger `lists_set_updated_at`). De drie deel-tabellen hebben alleen `created_at`.
- **Beveiliging:** RLS staat overal aan. Thuis, Challenges en Later kopen: alleen je eigen rijen (`user_id = auth.uid()`). Boodschappen en Vast: alle rijen van je huishouden (`household_id = lists_my_household()`). De drie deel-tabellen zijn niet rechtstreeks bereikbaar, alleen via de functies `lists_share_status`, `lists_invite`, `lists_cancel_invite`, `lists_decline_invite`, `lists_accept_invite` en `lists_leave`.
- **Volgorde** in lijsten: getallen (`*_order`), bij verslepen krijgt een item het gemiddelde van zijn buren.
- **Migraties:** `001` basis, `002` rechten, `003` volgorde, `004` Thuis, `005` Delen, `006` Vandaag/Later, `007` Persoonlijk/Sales, `008` Planner, `009` archief. Alle negen zijn op productie uitgevoerd (zie `LOG.md`).

---

## 7. Instellingen en omgevingsvariabelen

Er zijn **geen** omgevingsvariabelen en geen `.env`. In `index.html` staan:
- `SUPABASE_URL` (het adres van het project);
- `SUPABASE_KEY`: de **publishable key**. Die mag openbaar, de beveiliging zit in RLS.

**Nooit** in de code of in een chat: de secret/service role key, het databasewachtwoord of wachtwoorden van Bjorn of Stéphanie. Ook geen e-mailadressen in de code, want de repo is publiek.

Op het toestel (localStorage): `lists-auth` (login), `lists-queue-<gebruiker>` (wachtrij), `lists-cache-<gebruiker>` (offline kopie), `lists-tab`, `lists-theme`, `lists-aisle`, `lists-pl-mode` (Kalender/Taken), `lists-ch-pane`, `lists-swipe-tip`. (`lists-task-pane` wordt niet meer gebruikt.)

---

## 8. Beslissingen en waarom

- **Eén HTML-bestand, geen framework:** eenvoudig te begrijpen en uit te rollen, geen build nodig.
- **Supabase van Be Strong delen (prefix `lists_`):** het gratis plan staat maar twee projecten toe (Be Strong en Bjorn Finance). Afspraken staan in `SUPABASE_SHARED.md`.
- **Eén login voor Be Strong en B lists:** uitloggen gebeurt alleen lokaal (`scope: "local"`), zodat de andere app ingelogd blijft.
- **Offline-wachtrij in plaats van rechtstreeks opslaan:** in de winkel is het bereik slecht. Toevoegen gebeurt als `upsert`, zodat een dubbel verstuurde wijziging geen fout geeft.
- **"Ongedaan maken" in plaats van bevestigingsvensters:** sneller en minder storend.
- **Van de lijst halen = item bewaren (verborgen):** zo ontstaan de suggesties. Pas het ✕ bij een suggestie verwijdert echt.
- **Delen via huishoudens en databasefuncties:** de database beslist wie wat ziet. Uitnodigen gaat op e-mailadres zonder code (Bjorns wens). Alleen wie met dat adres inlogt, kan accepteren.
- **Vandaag/Later en Persoonlijk/Sales:** op de telefoon één lijst tegelijk met een schakelaar (Bjorn koos dat boven twee smalle kolommen), op de laptop naast elkaar. Geen automatisch verschuiven om middernacht en geen labeltjes zoals "van gisteren" (Bjorns wens). Gekoppelde taken staan altijd bij Vandaag (afgedwongen in de database).
- **Planner zoals Ellie, in eigen huisstijl (27 nov):** Bjorn wil uiteindelijk Google Agenda kunnen laten vallen. Fase 1 = basis Ellie (dit), fase 2 meldingen is geschrapt (gebruikt hij niet), fase 3 = delen met Stéphanie + ploegenrooster. Alle nieuwe kolommen zijn optioneel zodat de oude app-versie bleef werken tot de push. Doorschuiven naar vandaag schrijft niets naar de database; dat gebeurt pas bij een handeling.
- **Navigatie (28/11 avond, vervangt "menubalk onderaan, ook op de laptop"):** Bjorn koos voor één familie met Aurum: zijbalk links vanaf 900 px, in de Planner een icoonstrook van 64 px (keuze B). Gsm ongewijzigd.
- **Huisstijl:** kleuren #101418, #2C3E50, #B08D57, #DCC9A6, #FBF6EE; achtergrondgloed op een vaste laag; doorschijnende kaarten met gouden rand. Dezelfde stijl als Be Strong en Be finance.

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
- **Volgorde migratie en push:** nieuwe kolommen of tabellen eerst in de database, dan pas de app pushen.
- **`lists_my_household()` moet `volatile` blijven:** anders weigert de database het allereerste item van een nieuwe gebruiker.
- **Nieuwe accounts:** registreren staat uit. Een account maakt Bjorn zelf in Supabase (Authentication → Users → Add user, met "Auto Confirm"). Claude maakt geen accounts aan en kiest geen wachtwoorden.
- **Testen in de browser:** de service worker cachet ook de nep-database. Na het wijzigen van een stub twee keer herladen, en na het testen de service worker afmelden.
- **Schermafbeeldingen in het testvenster** zijn soms geschaald of lopen vast als het venster verborgen is: meet dan met JavaScript (`getBoundingClientRect`).
- **Git op Windows** meldt "LF will be replaced by CRLF": onschuldig.

---

## 10. Volgende stappen

1. **Bjorns evaluatie van de Planner** op iPhone en laptop verwerken (de echte data ziet hij pas na de push).
2. **Fase 3 Planner:** delen met Stéphanie (rooster staat er al in). Eventueel: uitzonderingen op het rooster (verlof, wissels).
3. **Controleren of Delen met Stéphanie echt werkt:** zijn ze één huishouden (query in sectie 2)? Zo niet: Bjorn nodigt opnieuw uit via **Delen**, Stéphanie accepteert op haar gsm.
4. **Challenge verplaatsen tussen Persoonlijk en Sales** via het aanpasformulier (✎). Alleen app-code, geen databasewijziging.
5. **Afdeling per item kunnen kiezen** (optioneel, vraagt een nieuwe migratie met een kolom in `lists_items`).

---

## 11. Samenhang met de andere apps

Alle apps staan in `C:\Users\Gebruiker\OneDrive\Documenten\Magnus Opus\` en hebben dezelfde huisstijl.

| App | Map | Verband met B lists |
|---|---|---|
| **Be Strong** (fitness) | `Magnus Opus\Be strong` | **Eigenaar van het Supabase-project.** B lists is een gast-app met prefix `lists_`. Zelfde login. Raak nooit Be Strong-tabellen of -functies aan. `SUPABASE_SHARED.md` staat in alle drie de repo's (Be Strong, B lists, Our Network): pas je hem aan, doe dat in alle drie. Be Strong levert ook PGlite voor de migratietests. |
| **Our Network** | `Magnus Opus\Our Network` | Ook een gast-app in hetzelfde Supabase-project, met prefix `net_`. Nooit aanraken. |
| **Be finance** (Bjorn Finance) | `Magnus Opus\Be finance` | Eigen, apart Supabase-project. Geen verband met de data van B lists. Nooit aanraken. |

Bijnamen die Bjorn gebruikt: "B lists" of "Be list" = deze app, "B strong" = Be Strong, "B finance" = Be finance.
