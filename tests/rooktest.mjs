// Rooktest vóór elke push (onderhoudsplan stap 3, 5/12/2026).
// Opent Ordo met de nagebootste database (tests/stub.js) op gsm staand, gsm liggend en laptop (donker + licht)
// en doet de dagelijkse handelingen: inloggen, alle tabbladen, taak toevoegen in de agenda en in Taken,
// afvinken en terug openzetten, boodschap toevoegen en afvinken, vast item, Huisvader (klus toevoegen, jaarlijks, Plan in → taak in de Planner, taak afvinken → klus klaar),
// Papieren (document toevoegen, foto naar de opslag, hoogstens 250 kB en één keer per toestel ophalen, Let op, Plan in zonder uur, Brain dump, wissen haalt de foto weg),
// vinkjes (meteen bewaard, springen niet terug), meer dan 1000 taken, en december na nieuwjaar (klok vooruit),
// openen zonder internet, een hangende verbinding, een taakblad dat op twee toestellen openstaat, middernacht, een herhaling verzetten,
// uur en datum typen, Google Agenda die half antwoordt, de smalle gsm-balk, stoppen met delen en een pdf openen,
// een klus en haar taak die samen open en dicht gaan, iets toevoegen dat al op de lijst staat, het mandje bij "Vaste items", winkels bij beginnen met delen,
// Papieren na de opzegdatum of over tijd, Analytics begin januari, het venster Plan in, menu's op een liggende gsm en leesbare letters in het lichte thema,
// kleuren in de agenda (Google, diensten, je eigen keuze), zoeken in je taken, de reservekopie, de garantie die zichzelf uitrekent,
// snel klikken op de pijltjes en vlot van veld naar veld of knop in het blad van een klus of document,
// trainingen inplannen rond je diensten, zeggen hoe het gaat, en een training die meeschuift met een nieuwe dienst.
// Overzicht (toevoegen, afvinken, andere dag, paneel rechts) en de panelen in een smal laptopvenster.
// Faalt bij een JavaScript-fout, een pagina die zijwaarts scrolt of een handeling die niet in de database komt.
//
// Starten (in de map B lists):  node tests/rooktest.mjs
// Nodig: Playwright met Chromium (npm i -g playwright && npx playwright install chromium).
// Schermafbeeldingen komen in tests/rooktest-uit/ (niet in git).
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); }
catch { ({ chromium } = require(join(process.env.HOME || '', '.npm-global/lib/node_modules/playwright'))); }

const here = dirname(fileURLToPath(import.meta.url));
const OUT = join(here, 'rooktest-uit');
mkdirSync(OUT, { recursive: true });
const URL = 'http://localhost:5181/stub';

const server = spawn(process.execPath, [join(here, 'test-server.mjs')], { stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ok) => server.stdout.once('data', ok));

const results = [];
const check = (name, ok, extra = '') => { results.push({ name, ok }); console.log(`${ok ? '  ok  ' : ' FOUT '} ${name}${extra ? ' — ' + extra : ''}`); };
const browser = await chromium.launch();

async function open(label, viewport, touch, theme, clock, view = 'tasks') { // view: null = zoals een toestel dat Ordo voor het eerst opent (Overzicht)
  // clock: bv. '2027-01-02T10:00:00' om op een andere dag te testen
  const ctx = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch, colorScheme: theme === 'light' ? 'light' : 'dark' });
  // Opstartscherm: vandaag al gezien, dus de app opent meteen (sneller testen), thema vooraf gekozen. De eenmalige veegtip (na 1,5 s) komt anders over een melding heen.
  await ctx.addInitScript((t) => {
    try { localStorage.setItem('lists-theme', t); localStorage.setItem('lists-swipe-tip', '1'); localStorage.setItem('mo-splash-ordo', (() => { const d = new Date(); if (d.getHours() < 5) d.setDate(d.getDate() - 1); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); })()); } catch (e) {}
  }, theme);
  if (view) await ctx.addInitScript((v) => { try { if (!localStorage.getItem('lists-pl-view')) localStorage.setItem('lists-pl-view', v); } catch (e) {} }, view);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
  if (clock) await page.clock.install({ time: new Date(clock) });
  await page.goto(URL);
  await page.fill('#inEmail', 'rooktest@voorbeeld.be');
  await page.fill('#inPassword', 'goed');
  await page.click('#btnLogin');
  await page.waitForSelector('#splash', { state: 'detached', timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(400);
  console.log(`\n${label}`);
  check(`${label}: inloggen, Planner zichtbaar`, await page.locator('#tabTask').isVisible());
  return { ctx, page, errors };
}

const db = (page, t) => page.evaluate((t) => window.__t.db[t], t);
const tap = (page, touch, sel) => (touch ? page.tap(sel) : page.click(sel));
const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1 && document.body.scrollWidth <= innerWidth + 1);

async function tabs(page, label, touch, size) {
  for (const id of ['tabTask', 'tabList', 'tabStd', 'tabHouse', 'tabDocs']) {
    const tab = page.locator('#' + id);
    if (!(await tab.isVisible())) continue; // laptop: Vast zit in Boodschappen
    await tap(page, touch, '#' + id);
    if (!touch) await page.mouse.move(760, 500); // muis van de zijbalk weg (die klapt open bij hover)
    await page.waitForTimeout(450);
    check(`${label}: tabblad ${id.slice(3)} opent zonder zijwaarts scrollen`, (await tab.getAttribute('aria-selected')) === 'true' && (await noSideScroll(page)));
    await page.screenshot({ path: join(OUT, `${size}-${id.slice(3)}.png`) });
  }
  await tap(page, touch, '#tabTask');
  await page.waitForTimeout(400);
}

async function addVia(page, sel, text) {
  await page.fill(sel, text);
  await page.press(sel, 'Enter');
  await page.waitForTimeout(250);
}

async function toggleTask(page, touch, name) {
  const li = page.locator('li', { hasText: name }).filter({ has: page.locator('.check') }).first();
  await (touch ? li.locator('.check').first().tap() : li.locator('.check').first().click());
  await page.waitForTimeout(1300); // afvink-animatie
}

// Een zichtbare agendakolom en het schermpunt van een uur erin (scrolt de agenda zo nodig tot dat uur).
async function slot(page, hour) {
  return page.evaluate((hour) => {
    const cols = [...document.querySelectorAll('.tl-col')].filter((c) => { const r = c.getBoundingClientRect(); return r.width && r.left >= 0 && r.right <= innerWidth; });
    if (!cols.length) return null;
    const sc = cols[0].closest('.tl-scroll') || document.querySelector('.tl-scroll');
    let y = cols[0].getBoundingClientRect().top + hour * HPX;
    if (sc && (y < 150 || y > innerHeight - 220)) sc.scrollTop += y - innerHeight / 3;
    for (const col of cols) { // de eerste kolom die echt bovenop ligt (niet onder de zijbalk of de urenstrook)
      const r = col.getBoundingClientRect(), x = r.left + r.width / 2; y = r.top + hour * HPX;
      if (document.elementFromPoint(x, y + 3) === col) return { x, y, hpx: HPX, day: col.dataset.day };
    }
    return null;
  }, hour);
}

// Vinger-slepen via Chromium (CDP): van (x, y) in stappen naar (x2, y2).
async function fingerDrag(ctx, page, x, y, x2, y2, { steps = 10, hold = 0 } = {}) {
  const cdp = await ctx.newCDPSession(page);
  const send = (type, px, py) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: px, y: py }] });
  await send('touchStart', x, y); if (hold) await page.waitForTimeout(hold);
  for (let i = 1; i <= steps; i++) { await send('touchMove', x + ((x2 - x) * i) / steps, y + ((y2 - y) * i) / steps); await page.waitForTimeout(25); }
  await send('touchEnd'); await page.waitForTimeout(450);
}

try {
  // ── Gsm staand: alle handelingen ──
  {
    const L = 'gsm staand 393×852', touch = true;
    const { ctx, page, errors } = await open(L, { width: 393, height: 852 }, touch, 'dark');

    // iOS legt een waas tot 28 px onder de veilige zone: kop en vensters moeten eronder beginnen (v53, fout van v152)
    check(`${L}: kop en vensters blijven onder de waas van iOS`, await page.evaluate(() => { const op = [...document.styleSheets].filter((x) => !x.href).flatMap((x) => [...x.cssRules]).filter((r) => r.media?.mediaText.includes('max-width: 720px')).flatMap((r) => [...r.cssRules]).filter((r) => r.style?.paddingTop.includes('min(30px')).map((r) => r.selectorText).join(); return ['.wrap', '.an-panel', '.doc-view-top'].every((q) => op.includes(q)); }));

    // Agenda: tik op een lege plek opent een invoerveld (de fout van v79–v101)
    await tap(page, touch, '#plModeCal'); await page.waitForTimeout(400);
    const col = page.locator('.tl-col').filter({ visible: true }).first();
    const box = await col.boundingBox();
    const y = Math.min(box.y + box.height - 20, 600);
    await page.touchscreen.tap(box.x + box.width / 2, y);
    await page.waitForTimeout(400);
    const inp = page.locator('.tl-input');
    const opened = (await inp.count()) > 0;
    check(`${L}: tik in de agenda opent een invoerveld`, opened);
    if (opened) {
      await inp.fill('Rooktest agenda'); await inp.press('Enter'); await page.waitForTimeout(400);
      const t = (await db(page, 'lists_tasks')).find((x) => x.name === 'Rooktest agenda');
      check(`${L}: agendataak bewaard met uur`, !!t && !!t.start_time, t ? `start ${t.start_time}` : 'niet gevonden');
    }


    // Nieuw blok: tik, greepje een uur omlaag trekken (vinger), dan pas typen (lists-v105)
    {
      // de taak van hierboven staat op een uur dat van de klok afhangt: niet erop tikken
      const p0 = await slot(page, await page.evaluate(() => tasks.some((t) => t.day === plDay && t.startTime >= '14:00' && t.startTime < '18:00') ? 20 : 16));
      if (p0) {
        await page.touchscreen.tap(p0.x, p0.y + 4); await page.waitForTimeout(400);
        const g = await page.locator('.tl-new .tl-new-grip').boundingBox();
        check(`${L}: nieuw agendablok met greepje`, !!g);
        if (g) {
          const cdp = await ctx.newCDPSession(page), gx = g.x + g.width / 2, gy = g.y + g.height / 2;
          const touch = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: gx, y }] });
          await touch('touchStart', gy);
          for (let i = 1; i <= 8; i++) { await touch('touchMove', gy + (p0.hpx * i) / 8); await page.waitForTimeout(30); }
          await touch('touchEnd', gy + p0.hpx); await page.waitForTimeout(300);
          const stillFocused = await page.evaluate(() => document.activeElement?.closest('.tl-new') != null);
          check(`${L}: tekstveld blijft actief na het slepen van het greepje`, stillFocused);
          await page.keyboard.type('Rooktest greepje'); await page.keyboard.press('Enter'); await page.waitForTimeout(400);
          const t2 = (await db(page, 'lists_tasks')).find((x) => x.name === 'Rooktest greepje');
          check(`${L}: greepje = langere duur bewaard`, !!t2 && t2.minutes === 90, t2 ? `${t2.start_time}, ${t2.minutes} min` : 'niet gevonden');
        }
      }
    }

    // Taken: toevoegen, afvinken, terug openzetten
    await tap(page, touch, '#plModeTasks'); await page.waitForTimeout(400);
    await addVia(page, 'input[placeholder="+ Taak toevoegen"] >> visible=true >> nth=0', 'Rooktest taak');
    let t = (await db(page, 'lists_tasks')).find((x) => x.name === 'Rooktest taak');
    check(`${L}: taak toevoegen`, !!t);
    await toggleTask(page, touch, 'Rooktest taak');
    t = (await db(page, 'lists_tasks')).find((x) => x.name === 'Rooktest taak');
    check(`${L}: taak afvinken`, !!t && t.done === true);
    await toggleTask(page, touch, 'Rooktest taak');
    t = (await db(page, 'lists_tasks')).find((x) => x.name === 'Rooktest taak');
    check(`${L}: taak terug openzetten`, !!t && t.done === false);

    // Boodschappen: toevoegen en afvinken
    await tap(page, touch, '#tabList'); await page.waitForTimeout(400);
    await addVia(page, '#inList', 'Rooktest melk');
    let it = (await db(page, 'lists_items')).find((x) => x.name === 'Rooktest melk');
    check(`${L}: boodschap toevoegen`, !!it && it.on_list === true);
    await toggleTask(page, touch, 'Rooktest melk');
    it = (await db(page, 'lists_items')).find((x) => x.name === 'Rooktest melk');
    check(`${L}: boodschap afvinken (in mandje)`, !!it && it.done === true);


    // Volgorde slepen met het greepje (twee boodschappen) en vegen naar rechts = afvinken
    await addVia(page, '#inList', 'Rooktest brood'); await addVia(page, '#inList', 'Rooktest kaas');
    {
      await page.evaluate(() => document.activeElement?.blur()); await page.waitForTimeout(300); // toetsenbord dicht: greepjes verschijnen
      const rowOf = (n) => page.locator('.list li:visible', { hasText: n }).first();
      const gA = await rowOf('Rooktest brood').locator('.grip').boundingBox(), gB = await rowOf('Rooktest kaas').locator('.grip').boundingBox();
      if (gA && gB) {
        const before = await page.evaluate(() => [...document.querySelectorAll('.list li .name')].map((n) => n.textContent.trim()).filter((n) => /Rooktest (brood|kaas)/.test(n)));
        await fingerDrag(ctx, page, gB.x + gB.width / 2, gB.y + gB.height / 2, gB.x + gB.width / 2, gA.y + 2, { steps: 12 });
        const after = await page.evaluate(() => [...document.querySelectorAll('.list li .name')].map((n) => n.textContent.trim()).filter((n) => /Rooktest (brood|kaas)/.test(n)));
        check(`${L}: volgorde slepen met het greepje`, before.join() !== after.join() && after[0] === 'Rooktest kaas', `${before.join(' > ')} → ${after.join(' > ')}`);
      } else check(`${L}: greepjes gevonden`, false);
      const row = await rowOf('Rooktest brood').boundingBox();
      await fingerDrag(ctx, page, row.x + 60, row.y + row.height / 2, row.x + 60 + 200, row.y + row.height / 2, { steps: 10 });
      await page.waitForTimeout(2600); // vegen → afvink-animatie → pas dan in de database
      const it2 = (await db(page, 'lists_items')).find((x) => x.name === 'Rooktest brood');
      check(`${L}: vegen naar rechts = in mandje`, !!it2 && it2.done === true);
    }

    // Vast, Challenges, Later kopen
    await tap(page, touch, '#tabStd'); await page.waitForTimeout(400);
    if (await page.locator('#inStd').isVisible()) {
      await addVia(page, '#inStd', 'Rooktest vast');
      check(`${L}: vast item toevoegen`, (await db(page, 'lists_items')).some((x) => x.name === 'Rooktest vast' && x.standard));
    }
    await tap(page, touch, '#tabHouse'); await page.waitForTimeout(500);
    await addVia(page, '#inHouse', 'Rooktest kraan');
    const hv = (await db(page, 'lists_house')).find((x) => x.name === 'Rooktest kraan');
    check(`${L}: Huisvader: klus toevoegen`, !!hv && hv.kind === 'onderhoud');
    // lists-v112: tik op de klus → glazen blad; twee subtaken toevoegen → teller 0/2 in de lijst
    await tap(page, touch, '#ulHouseOpen li:has-text("Rooktest kraan") .hv-open'); await page.waitForTimeout(450);
    check(`${L}: Huisvader: klus openen in het glazen blad`, await page.locator('#hvSheet').isVisible());
    await page.locator('#hvSheetBody .sh-row .toggle', { hasText: 'Herstelling' }).click();
    await page.locator('#hvSheetBody .hv-yr').click(); await page.waitForTimeout(300);
    const hvK = (await db(page, 'lists_house')).find((x) => x.name === 'Rooktest kraan');
    check(`${L}: Huisvader: soort en jaarlijks in het blad`, !!hvK && hvK.kind === 'herstelling' && hvK.yearly === true);
    for (const s of ['Badkamer', 'Keuken']) { await page.locator('#hv-saddsub').fill(s); await page.locator('#hv-saddsub').press('Enter'); await page.waitForTimeout(250); }
    await page.locator('#hv-snotes').fill('Lekt onder de lavabo'); await page.locator('#hv-sname').click(); await page.waitForTimeout(900);
    await page.waitForTimeout(400); await page.screenshot({ path: `${OUT}/gsm-staand-House-blad.png` });
    const hvS = (await db(page, 'lists_house')).find((x) => x.name === 'Rooktest kraan');
    check(`${L}: Huisvader: subtaken en beschrijving bewaard`, !!hvS && hvS.subtasks?.length === 2 && hvS.notes === 'Lekt onder de lavabo', JSON.stringify(hvS && { s: hvS.subtasks?.length, n: hvS.notes }));
    await page.locator('#hvSheetBody .hv-acts .btn', { hasText: 'Plan in' }).click(); await page.waitForTimeout(450);
    check(`${L}: Huisvader: teller 0/2 in de lijst`, (await page.locator('#ulHouseOpen li:has-text("Rooktest kraan") .hv-cnt').textContent().catch(() => '')) === '0/2');
    check(`${L}: Huisvader: Plan in opent`, await page.locator('#hvPlanDlg').isVisible());
    await tap(page, touch, '#hvPlanGo'); await page.waitForTimeout(500);
    const hv2 = (await db(page, 'lists_house')).find((x) => x.name === 'Rooktest kraan');
    const tk = (await db(page, 'lists_tasks')).find((x) => x.id === hv2?.task_id);
    check(`${L}: Huisvader: Plan in maakt een gekoppelde taak (met de subtaken)`, !!tk && tk.link === 'house' && !!tk.day && tk.subtasks?.length === 2);
    await page.evaluate((id) => { const t = tasks.find((x) => x.id === id); setDone(t, true); }, tk?.id);
    await page.waitForTimeout(500);
    const hv3 = (await db(page, 'lists_house')).find((x) => x.name === 'Rooktest kraan');
    check(`${L}: Huisvader: taak afgevinkt → klus klaar`, !!hv3 && hv3.done === true);
    // lists-v126: Opruimen naast de filter. Jaarlijkse klus blijft staan; gewone klaar-klus verdwijnt; Ongedaan maken zet ze terug.
    await page.evaluate(() => houseCol.add({ name: 'Rooktest opruimen', kind: 'onderhoud', yearly: false, done: true, doneAt: Date.now(), taskId: null, notes: null, subtasks: [], sortOrder: 0, created: Date.now() }, crypto.randomUUID()));
    await tap(page, touch, '#tabHouse'); await page.waitForTimeout(400);
    check(`${L}: Huisvader: Opruimen zichtbaar naast de filter`, await page.locator('#hvClear').isVisible());
    await tap(page, touch, '#hvClear'); await page.waitForTimeout(500);
    const hvAll = await db(page, 'lists_house');
    check(`${L}: Huisvader: Opruimen haalt klaar weg, jaarlijkse blijft`, !hvAll.some((x) => x.name === 'Rooktest opruimen') && hvAll.some((x) => x.name === 'Rooktest kraan'));
    check(`${L}: Huisvader: Opruimen verdwijnt als er niets meer op te ruimen is`, await page.locator('#hvClear').isHidden());
    await page.screenshot({ path: `${OUT}/gsm-staand-House-opruimen.png` });

    await tabs(page, L, touch, 'gsm-staand');
    check(`${L}: geen JavaScript-fouten`, errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ── Gsm: dagbalk boven de Planner (Bjorn 29/12: een tik kwam op een dag van een andere week terecht) ──
  {
    const L = 'gsm dagbalk', touch = true, { ctx, page, errors } = await open(L, { width: 393, height: 852 }, touch, 'light');
    await tap(page, touch, '#tabTask'); await page.evaluate(() => { setMode('cal'); }); await page.waitForTimeout(400);
    const staat = () => page.evaluate(() => { const r = document.querySelector('#plWeekScroll').getBoundingClientRect(), b = [...document.querySelectorAll('#plWeekScroll button')].filter((x) => { const q = x.getBoundingClientRect(); return getComputedStyle(x).visibility === 'visible' && q.left >= r.left - 1 && q.right <= r.right + 1; }); return { dagen: b.map((x) => x.dataset.k), aan: b.filter((x) => x.getAttribute('aria-pressed') === 'true').map((x) => x.dataset.k), dag: plDay, ma: mondayOf(plDay) }; });
    const tik = async (i) => { const q = await page.locator('#plWeekScroll .wk-pg:not(.vorig):not(.volgend) button').nth(i).boundingBox(); await page.touchscreen.tap(q.x + q.width / 2, q.y + q.height / 2); await page.waitForTimeout(120); };
    const veeg = async (naar) => { const q = await page.locator('#plWeekScroll').boundingBox(), y = q.y + q.height / 2, x = q.x + q.width / 2; await fingerDrag(ctx, page, x - naar * 90, y, x + naar * 90, y, { steps: 8, hold: 0 }); await page.waitForTimeout(500); };
    const fout = []; const zeven = async (wat) => { for (const i of [2, 3, 6, 0, 4, 5, 1]) { const voor = (await staat()).dagen; await tik(i); const na = await staat(); if (voor.length !== 7 || na.dag !== voor[i] || na.aan.join() !== voor[i] || na.dagen.join() !== voor.join()) fout.push(`${wat} ${i}: ${JSON.stringify(na)}`); } };
    await zeven('deze week'); const w0 = await staat();
    await veeg(-1); const w1 = await staat(); const dag1 = w1.dag === w0.dag && w1.aan.length === 0 && w1.dagen[0] > w0.dagen[6]; await page.evaluate(() => renderTasks()); const blijft = (await staat()).dagen.join() === w1.dagen.join(); await zeven('na vegen');
    await veeg(1); await veeg(1); const w2 = await staat(); await zeven('terug');
    check(`${L}: elke tik kiest de dag die je ziet, ook na vegen`, !fout.length, fout.slice(0, 2).join(' | '));
    check(`${L}: vegen toont een week verder of terug en laat de gekozen dag staan`, dag1 && blijft && w2.dagen[6] < w0.dagen[0], JSON.stringify([w0, w1, w2]).slice(0, 400));
    await tap(page, touch, '#plToday'); await page.waitForTimeout(150); const v = await staat(); await veeg(-1); await tap(page, touch, '#plToday'); await page.waitForTimeout(150); const v2 = await staat();
    check(`${L}: Vandaag brengt je altijd terug`, v.aan.length === 1 && v.dag === await page.evaluate(() => today()) && v2.dagen.join() === v.dagen.join() && v2.aan.length === 1);
    await page.evaluate(() => { for (let i = 0; i < 9; i++) shiftDays(1); }); const p9 = await staat(); check(`${L}: pijltjes: de balk volgt de dag`, p9.aan.join() === p9.dag && p9.dagen[0] === p9.ma);
    check(`${L}: geen JavaScript-fouten`, errors.length === 0, errors.slice(0, 3).join(' | ')); await ctx.close();
  }

  // ── Gsm liggend: tabbladen ──
  {
    const L = 'gsm liggend 852×393', touch = true;
    const { ctx, page, errors } = await open(L, { width: 852, height: 393 }, touch, 'dark');
    await tabs(page, L, touch, 'gsm-liggend');
    check(`${L}: geen JavaScript-fouten`, errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }

  // ── Laptop, donker en licht ──
  for (const theme of ['dark', 'light']) {
    const L = `laptop 1440×900 ${theme === 'dark' ? 'donker' : 'licht'}`, touch = false;
    const { ctx, page, errors } = await open(L, { width: 1440, height: 900 }, touch, theme);
    await tap(page, touch, '#plModeTasks'); await page.waitForTimeout(500);
    await addVia(page, 'input[placeholder="+ Alles wat in je hoofd zit"] >> visible=true >> nth=0', 'Rooktest brain dump');
    const t = (await db(page, 'lists_tasks')).find((x) => x.name === 'Rooktest brain dump');
    check(`${L}: Brain dump toevoegen`, !!t && t.later === true);
    // het eerste invoerveld dat echt in beeld staat (de dagkolommen lopen links en rechts buiten beeld door)
    await page.waitForTimeout(600);
    const n = await page.evaluate(() => [...document.querySelectorAll('input[placeholder="+ Taak toevoegen"]')].findIndex((e) => { const r = e.getBoundingClientRect(); if (!(r.width && r.left >= 0 && r.right <= innerWidth)) return false; const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!h && (h === e || e.contains(h)); })); // echt bovenop, niet half onder de Brain dump (10/12)
    await addVia(page, `input[placeholder="+ Taak toevoegen"] >> nth=${n}`, 'Rooktest dagtaak');
    const d = (await db(page, 'lists_tasks')).find((x) => x.name === 'Rooktest dagtaak');
    check(`${L}: taak op een dag toevoegen`, !!d && !!d.day);
    // Kaart slepen naar de volgende dagkolom (Taken)
    {
      const card = page.locator('li.card:visible', { hasText: 'Rooktest dagtaak' }).first();
      await card.scrollIntoViewIfNeeded().catch(() => {}); await card.waitFor({ state: 'visible', timeout: 4000 }).catch(() => {});
      const cb = await card.boundingBox();
      const day0 = (await db(page, 'lists_tasks')).find((x) => x.name === 'Rooktest dagtaak')?.day;
      const target = await page.evaluate((x) => { const cols = [...document.querySelectorAll('.pl-col')].map((c) => c.getBoundingClientRect()).filter((r) => r.left > x + 40 && r.right <= innerWidth); return cols[0] ? { x: cols[0].left + cols[0].width / 2, y: cols[0].top + 140 } : null; }, cb.x + cb.width);
      if (target) {
        await page.mouse.move(cb.x + 30, cb.y + cb.height / 2); await page.mouse.down();
        await page.mouse.move(target.x, target.y, { steps: 12 }); await page.mouse.up(); await page.waitForTimeout(500);
        const day1 = (await db(page, 'lists_tasks')).find((x) => x.name === 'Rooktest dagtaak')?.day;
        check(`${L}: kaart naar een andere dag slepen`, !!day1 && day1 !== day0, `${day0} → ${day1}`);
      } else check(`${L}: tweede dagkolom in beeld`, false);
    }
    // Kalender: klikken en slepen van 14:00 tot 15:30 = blok van 90 min, daarna typen (lists-v105)
    await tap(page, touch, '#plModeCal'); await page.waitForTimeout(600);
    {
      const p0 = await slot(page, 14);
      check(`${L}: kalenderkolom in beeld`, !!p0);
      if (p0) {
        await page.mouse.move(p0.x, p0.y + 2); await page.mouse.down();
        for (let i = 1; i <= 10; i++) await page.mouse.move(p0.x, p0.y + (p0.hpx * 1.5 * i) / 10 - 2);
        await page.mouse.up(); await page.waitForTimeout(300);
        check(`${L}: klik en sleep opent een nieuw blok`, (await page.locator('.tl-new').count()) === 1);
        await page.keyboard.type('Rooktest sleepblok'); await page.keyboard.press('Enter'); await page.waitForTimeout(400);
        const t3 = (await db(page, 'lists_tasks')).find((x) => x.name === 'Rooktest sleepblok');
        check(`${L}: sleepblok bewaard als 14:00, 90 min`, !!t3 && t3.start_time?.startsWith('14:00') && t3.minutes === 90, t3 ? `${t3.start_time}, ${t3.minutes} min` : 'niet gevonden');
        // Blok verslepen (1 uur later) en onderrand langer trekken (30 min)
        {
          const blk = page.locator('.tl-block', { hasText: 'Rooktest sleepblok' }).first();
          let bb = await blk.boundingBox();
          await page.mouse.move(bb.x + bb.width / 2, bb.y + 10); await page.mouse.down();
          await page.mouse.move(bb.x + bb.width / 2, bb.y + 10 + p0.hpx, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(500);
          let t5 = (await db(page, 'lists_tasks')).find((x) => x.name === 'Rooktest sleepblok');
          check(`${L}: blok verslepen naar 15:00`, !!t5 && t5.start_time?.startsWith('15:00'), t5?.start_time);
          bb = await page.locator('.tl-block', { hasText: 'Rooktest sleepblok' }).first().boundingBox();
          await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height - 2); await page.mouse.down();
          await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height - 2 + p0.hpx / 2, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(500);
          t5 = (await db(page, 'lists_tasks')).find((x) => x.name === 'Rooktest sleepblok');
          check(`${L}: blok langer trekken naar 120 min`, !!t5 && t5.minutes === 120, `${t5?.minutes} min`);
          // lists-v137 (Bjorn 21/12): een afgevinkt (doorgestreept) blok kun je nog verschuiven; het blijft afgevinkt
          await page.locator('.tl-block', { hasText: 'Rooktest sleepblok' }).first().click(); await page.waitForTimeout(400);
          await page.click('.sh-done'); await page.waitForTimeout(1600);
          check(`${L}: sleepblok afgevinkt via het taakblad`, (await page.locator('.tl-block.done', { hasText: 'Rooktest sleepblok' }).count()) > 0);
          bb = await page.locator('.tl-block', { hasText: 'Rooktest sleepblok' }).first().boundingBox();
          await page.mouse.move(bb.x + bb.width / 2, bb.y + 10); await page.mouse.down();
          await page.mouse.move(bb.x + bb.width / 2, bb.y + 10 + p0.hpx, { steps: 8 }); await page.mouse.up(); await page.waitForTimeout(500);
          t5 = (await db(page, 'lists_tasks')).find((x) => x.name === 'Rooktest sleepblok');
          check(`${L}: afgevinkt blok verslepen naar 16:00, blijft afgevinkt`, !!t5 && t5.start_time?.startsWith('16:00') && t5.done === true, `${t5?.start_time}, done ${t5?.done}`);
          await page.locator('.tl-block', { hasText: 'Rooktest sleepblok' }).first().click(); await page.waitForTimeout(400);
          await page.click('.sh-done'); await page.waitForTimeout(1200); // weer openzetten, zoals de tests hierna verwachten
        }
        // gewone klik: blok van 30 min, greepje met de muis 30 min langer
        const p1 = await slot(page, 17);
        await page.mouse.click(p1.x, p1.y + 3); await page.waitForTimeout(300);
        const g = await page.locator('.tl-new .tl-new-grip').boundingBox();
        if (g) { await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2); await page.mouse.down(); await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2 + p1.hpx / 2, { steps: 6 }); await page.mouse.up(); }
        await page.keyboard.type('Rooktest klikblok'); await page.keyboard.press('Enter'); await page.waitForTimeout(400);
        const t4 = (await db(page, 'lists_tasks')).find((x) => x.name === 'Rooktest klikblok');
        check(`${L}: klik + greepje bewaard als 17:00, 60 min`, !!t4 && t4.start_time?.startsWith('17:00') && t4.minutes === 60, t4 ? `${t4.start_time}, ${t4.minutes} min` : 'niet gevonden');
        // lists-v111 (Bjorns filmpje 7/12): taak uit het paneel rechts over de linkerrand van de agenda naar de Brain dump slepen
        // en daar even blijven hangen: de agenda mag niet blijven doorscrollen, en de taak komt in de Brain dump.
        {
          // zelf een taak in het paneel rechts zetten: of daar al iets staat, hangt af van de weekdag (10/12)
          for (let i = 0; i < 3 && !(await page.locator('.pl-side li.card:not(.done) >> visible=true').count()); i++) { // paneel is soms nog aan het tekenen
            await page.locator('.pl-side input[placeholder="+ Taak toevoegen"] >> visible=true').first().waitFor({ timeout: 3000 }).catch(() => {});
            await addVia(page, '.pl-side input[placeholder="+ Taak toevoegen"] >> visible=true >> nth=0', 'Rooktest paneeltaak').catch(() => {});
            await page.locator('.pl-side li.card:not(.done) >> visible=true').first().waitFor({ timeout: 2000 }).catch(() => {});
          }
          const card = page.locator('.pl-side li.card:not(.done)').first();
          const naam = (await card.locator('.nm').first().textContent().catch(() => ''))?.trim();
          let cb = null, dump = null; // tekent het paneel zich net opnieuw, dan is er even geen plaats: opnieuw kijken
          for (let i = 0; i < 20 && !(cb && dump); i++) { if (i) await page.waitForTimeout(150); cb = await card.boundingBox({ timeout: 1000 }).catch(() => null); dump = await page.locator('.pl-col[data-key="dump"]').boundingBox({ timeout: 1000 }).catch(() => null); }
          const sc = await page.evaluate(() => { const s = document.querySelector('.tl.week .tl-scroll'), c = [...s.querySelectorAll('.tl-col')].map((x) => x.getBoundingClientRect()).filter((r) => r.right > s.getBoundingClientRect().left + 5).sort((a, b) => a.left - b.left)[0]; const r = s.getBoundingClientRect(); return { left: Math.max(r.left, c ? c.left : r.left), top: r.top, h: r.height }; });
          if (cb && dump) {
            const x0 = await page.evaluate(() => document.querySelector('.tl.week .tl-scroll').scrollLeft);
            await page.mouse.move(cb.x + cb.width * 0.6, cb.y + 12); await page.mouse.down();
            await page.mouse.move(cb.x + cb.width * 0.6 - 20, cb.y + 20, { steps: 4 });
            await page.mouse.move(sc.left + 12, sc.top + sc.h / 2, { steps: 15 }); // even over de linkerrand van de agenda
            await page.waitForTimeout(150);
            await page.mouse.move(dump.x + dump.width / 2, dump.y + 120, { steps: 6 });
            const x1 = await page.evaluate(() => document.querySelector('.tl.week .tl-scroll').scrollLeft);
            await page.waitForTimeout(900);
            const x2 = await page.evaluate(() => document.querySelector('.tl.week .tl-scroll').scrollLeft);
            await page.mouse.up(); await page.waitForTimeout(500);
            check(`${L}: boven de Brain dump scrolt de agenda niet door`, x2 === x1, `${x0} → ${x1} → ${x2}`);
            const t6 = (await db(page, 'lists_tasks')).find((x) => x.name === naam);
            check(`${L}: taak naar de Brain dump gesleept`, !!t6 && t6.later === true, `${naam}: ${JSON.stringify(t6 && { later: t6.later, day: t6.day, link: t6.link })}`);
          } else check(`${L}: kaart in paneel rechts en Brain dump gevonden`, false, `${!!cb} ${!!dump} ${await page.evaluate(() => document.querySelector('.pl-side')?.innerText.slice(0, 120))}`);
        }
      }
    }
    // Taakblad (10/12): Begint om = alleen tijdveld + Geen uur, geen uur-eitjes en geen Label meer; Duur blijft
    {
      await page.evaluate(() => openSheet(tasks.find((t) => !t.done && !t.later)));
      await page.waitForTimeout(500);
      const r = await page.evaluate(() => { const b = document.getElementById("sheetBody"), secs = [...b.querySelectorAll(".sh-sec > span, .sh-sec > h3, .sh-sec > b")].map((x) => x.textContent.trim());
        return { secs, time: !!b.querySelector('input[type=time]'), eitjes: [...b.querySelectorAll("button.toggle")].filter((x) => /^\d\du$|^:\d\d$/.test(x.textContent)).length }; });
      check(`${L}: taakblad zonder uur-eitjes en zonder Label, met tijdveld en Duur`, r.time && r.eitjes === 0 && !r.secs.includes("Label") && r.secs.includes("Duur") && r.secs.includes("Begint om"), JSON.stringify(r));
      const naam = await page.evaluate(() => sheet.name);
      await page.fill('#sheetBody input[type=time]', "14:30"); await page.waitForTimeout(900);
      const t = (await db(page, "lists_tasks")).find((x) => x.name === naam);
      check(`${L}: begintijd typen wordt bewaard`, !!t && String(t.start_time).startsWith("14:30"), t && t.start_time);
      await page.keyboard.press("Escape"); await page.waitForTimeout(500);
    }
    // Afvalkalender (9/12): label Huisvuil · PMD op de ophaaldag, en herhalen om de 2 weken
    {
      const r = await page.evaluate(() => ({ tag: afvalTag("2026-12-22")?.textContent, karton: afvalTag("2027-11-13")?.textContent, geen: afvalTag("2026-12-21"), rep: REPEATS.biweek, next: nextDay("2026-12-21", "biweek"), rep10: REPEATS.tenday, next10: nextDay("2027-01-05", "tenday") }));
      check(`${L}: afvallabel alleen op een ophaaldag`, r.tag === "Huisvuil · PMD" && r.karton === "Karton" && r.geen === null, JSON.stringify(r));
      check(`${L}: herhalen om de 2 weken en om de 10 dagen`, r.rep === "Om de 2 weken" && r.next === "2027-01-04" && r.rep10 === "Om de 10 dagen" && r.next10 === "2027-01-15", JSON.stringify(r));
      await tap(page, touch, "#plModeCal"); await page.waitForTimeout(500);
      const vis = await page.evaluate(() => [...document.querySelectorAll(".tl-day .afval-tag")].some((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.right <= innerWidth; }));
      check(`${L}: afvallabel in de kop van de kalender`, vis);
      await tap(page, touch, "#plModeTasks"); await page.waitForTimeout(300);
    }
    await tabs(page, L, touch, `laptop-${theme}`);
    check(`${L}: geen JavaScript-fouten`, errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // lists-v114 (Bjorn 7/12): op een maandag opende de Kalender op de vorige week (start = gisteren = zondag).
  // Klok op maandag zetten: Kalender moet op deze week openen, Taken blijft met gisteren links beginnen.
  for (const mode of ['cal', 'tasks']) {
    const L = `laptop maandag (${mode === 'cal' ? 'Kalender' : 'Taken'})`;
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 860 }, colorScheme: 'dark' });
    await ctx.addInitScript((m) => { try { localStorage.setItem('lists-theme', 'dark'); localStorage.setItem('mo-splash-ordo', (() => { const d = new Date(); if (d.getHours() < 5) d.setDate(d.getDate() - 1); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); })()); localStorage.setItem('lists-pl-view', m); } catch (e) {} }, mode);
    const page = await ctx.newPage();
    await page.clock.install({ time: new Date('2026-12-07T10:00:00') });
    await page.goto(URL);
    await page.fill('#inEmail', 'rooktest@voorbeeld.be'); await page.fill('#inPassword', 'goed'); await page.click('#btnLogin');
    await page.clock.runFor(6000); await page.waitForTimeout(600);
    const r = await page.evaluate(() => ({ range: document.getElementById('plRange').textContent, maandag: fmtDay(mondayOf(today())), gisteren: fmtDay(homeDay()), on: document.getElementById('plToday').classList.contains('on') }));
    console.log(`\n${L}`);
    if (mode === 'cal') check(`${L}: opent op deze week`, r.range.startsWith(r.maandag) && r.on, `${r.range} (verwacht vanaf ${r.maandag})`);
    else check(`${L}: begint met gisteren`, r.range.startsWith(r.gisteren), `${r.range} (verwacht vanaf ${r.gisteren})`);
    await ctx.close();
  }
  // lists-v127 (15/12): knop Achterstallig + glazen paneel (gsm staand en laptop)
  for (const [L, vp, touch] of [['Achterstallig gsm', { width: 390, height: 844 }, true], ['Achterstallig laptop', { width: 1440, height: 900 }, false]]) {
    const { ctx, page, errors } = await open(L, vp, touch, 'dark');
    await page.evaluate(() => { const t0 = today(); [['Rooktest laat 1', -5], ['Rooktest laat 2', -2], ['Rooktest laat 3', -1]].forEach(([name, d], i) => taskCol.add({ name, later: false, day: addDays(t0, d), done: false, doneAt: null, subtasks: [], sortOrder: i, created: Date.now() })); });
    await page.waitForTimeout(500);
    const n0 = await page.evaluate(() => lateTasks().length);
    check(`${L}: knop zichtbaar`, (await page.locator('#plLate').isVisible()) && n0 >= 3, `${n0} achterstallig`);
    await tap(page, touch, '#plLate'); await page.waitForTimeout(400);
    const fit = await page.evaluate(() => { const r = $('lateMenu').getBoundingClientRect(); return !$('lateMenu').hidden && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; });
    check(`${L}: glazen paneel open en in beeld`, fit && (await page.locator('#lateMenu .late-row').count()) === n0);
    await page.screenshot({ path: join(OUT, `${touch ? 'gsm' : 'laptop'}-achterstallig.png`) });
    await page.locator('#lateMenu .late-row', { hasText: 'Rooktest laat 1' }).locator('.check').click(); await page.waitForTimeout(500);
    const t1 = (await db(page, 'lists_tasks')).find((x) => x.name === 'Rooktest laat 1');
    check(`${L}: afvinken vanuit het paneel`, !!t1 && t1.done === true);
    await page.locator('#lateMenu .late-row', { hasText: 'Rooktest laat 2' }).locator('.late-today').click(); await page.waitForTimeout(500);
    const t2 = (await db(page, 'lists_tasks')).find((x) => x.name === 'Rooktest laat 2'), t0 = await page.evaluate(() => today());
    check(`${L}: Vandaag zet de taak op vandaag`, !!t2 && t2.day === t0, t2 && t2.day);
    await page.locator('#lateMenu .late-go', { hasText: 'Rooktest laat 3' }).click(); await page.waitForTimeout(400);
    check(`${L}: tik op de naam sluit het paneel`, await page.locator('#lateMenu').isHidden());
    check(`${L}: geen zijwaarts scrollen en geen JavaScript-fouten`, (await noSideScroll(page)) && errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // lists-v130 (17/12): taakblad met afvinkvakje + pijltje; takenlijst volgt de volgorde van de agenda
  for (const [L, vp, touch] of [['Taakblad v130 gsm', { width: 390, height: 844 }, true], ['Taakblad v130 laptop', { width: 1440, height: 900 }, false]]) {
    const { ctx, page, errors } = await open(L, vp, touch, 'dark');
    await page.evaluate(() => { const t0 = today(); [['RT ochtend', '09:00', 1], ['RT zonder uur', null, 2], ['RT middag', '14:00', 3]].forEach(([name, st, so]) =>
      taskCol.add({ name, later: false, day: t0, startTime: st, minutes: st ? 30 : null, done: false, doneAt: null, subtasks: [], sortOrder: 100 + so, created: Date.now() })); });
    await page.waitForTimeout(400);
    await page.evaluate(() => { const t = tasks.find(x => x.name === 'RT middag'); scheduleAt(t, today(), 420); }); await page.waitForTimeout(400);
    const ord = await page.evaluate(() => groupOf(today()).map(x => x.name).filter(n => n.startsWith('RT ')).join(' | '));
    check(`${L}: lijst volgt de agenda`, ord === 'RT middag | RT zonder uur | RT ochtend', ord);
    await page.evaluate(() => openSheet(tasks.find(x => x.name === 'RT ochtend'))); await page.waitForTimeout(500);
    check(`${L}: taakblad heeft vakje en pijltje`, (await page.locator('#sheet .sh-done .check').count()) === 1 && (await page.locator('#sheet .sh-ok svg').count()) === 1);
    await page.screenshot({ path: join(OUT, `${touch ? 'gsm' : 'laptop'}-taakblad-v130.png`) });
    await tap(page, touch, '#sheet .sh-done'); await page.waitForTimeout(1800);
    const d1 = (await db(page, 'lists_tasks')).find((x) => x.name === 'RT ochtend');
    check(`${L}: vakje sluit het blad en vinkt af`, !!d1 && d1.done === true && await page.evaluate(() => !sheet));
    await page.evaluate(() => openSheet(tasks.find(x => x.name === 'RT zonder uur'))); await page.waitForTimeout(500);
    await tap(page, touch, '#sheet .sh-ok'); await page.waitForTimeout(500);
    const d2 = (await db(page, 'lists_tasks')).find((x) => x.name === 'RT zonder uur');
    check(`${L}: pijltje sluit zonder afvinken`, !!d2 && !d2.done && await page.evaluate(() => !sheet));
    check(`${L}: geen zijwaarts scrollen en geen JavaScript-fouten`, (await noSideScroll(page)) && errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // lists-v133 (21/12): Papieren. Document toevoegen, einddatum, foto naar de opslag (niet in de tabel), Let op met ✕, Plan in (alleen een dag), wissen.
  const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAFElEQVR4nGP8z8DAwMDAxMDAwAAAHQIDAZ9n6q8AAAAASUVORK5CYII=', 'base64');
  for (const [L, vp, touch] of [['Papieren gsm', { width: 390, height: 844 }, true], ['Papieren laptop', { width: 1440, height: 900 }, false]]) {
    const { ctx, page, errors } = await open(L, vp, touch, 'dark');
    await tap(page, touch, '#tabDocs'); await page.waitForTimeout(450);
    check(`${L}: tabblad Papieren met lege uitleg`, (await page.locator('#tabDocs').getAttribute('aria-selected')) === 'true' && await page.locator('#emptyDocs').isVisible());
    await tap(page, touch, '#addDoc button'); await page.waitForTimeout(300);
    check(`${L}: Voeg toe met leeg veld geeft uitleg`, /Typ eerst een naam/.test(await page.locator('.toast').textContent().catch(() => '')) && (await db(page, 'lists_docs')).length === 0);
    await page.fill('#inDoc', 'Garantie koelkast'); await tap(page, touch, '#addDoc button'); await page.waitForTimeout(600);
    const d0 = (await db(page, 'lists_docs')).find((x) => x.name === 'Garantie koelkast');
    check(`${L}: document toevoegen (soort geraden: garantie) en blad open`, !!d0 && d0.kind === 'garantie' && await page.locator('#hvSheet').isVisible());
    const end = await page.evaluate(() => docAddD(today(), 20));
    await page.locator('#hvSheetBody input[aria-label="Garantie tot"]').fill(end); await page.locator('#hvSheetBody input[aria-label="Bij wie"]').fill('Krëfel');
    await page.locator('#hvSheetBody textarea[aria-label="Notities"]').click(); await page.waitForTimeout(900);
    await page.setInputFiles('#hvSheetBody .doc-addfile input', { name: 'ticket.png', mimeType: 'image/png', buffer: PNG }); await page.waitForTimeout(1200);
    const d1 = (await db(page, 'lists_docs')).find((x) => x.name === 'Garantie koelkast'), up = await page.evaluate(() => window.__t.uploads);
    check(`${L}: einddatum en winkel bewaard`, !!d1 && d1.ends === end && d1.party === 'Krëfel', JSON.stringify(d1 && { e: d1.ends, p: d1.party }));
    check(`${L}: foto naar de opslag, in de tabel alleen het pad`, !!d1 && d1.files?.length === 1 && d1.files[0].path?.startsWith('u1/' + d1.id + '/') && !('data' in d1.files[0]) && up.length === 1 && up[0].bucket === 'lists-docs' && up[0].type === 'image/jpeg');
    check(`${L}: bijlage zichtbaar in het blad`, (await page.locator('#hvSheetBody .doc-file img').count()) === 1);
    await page.screenshot({ path: join(OUT, `${touch ? 'gsm' : 'laptop'}-papieren-blad.png`) });
    const big = await page.evaluate(async () => { // korrelige foto van 7,7 megapixel, zoals een gsm ze maakt
      const c = document.createElement('canvas'); c.width = 2400; c.height = 3200; const g = c.getContext('2d'), im = g.createImageData(2400, 3200), d = im.data;
      for (let i = 0; i < d.length; i += 4) { const v = 120 + 90 * Math.sin(i / 9e3) + Math.random() * 70 - 35; d[i] = v; d[i + 1] = v * .95; d[i + 2] = v * .9; d[i + 3] = 255; } g.putImageData(im, 0, 0);
      const f = new File([await new Promise((r) => c.toBlob(r, 'image/jpeg', .9))], 'foto.jpg', { type: 'image/jpeg' }), x = await docShrink(f); return { voor: f.size, na: x.size, maat: x.w + '×' + x.h };
    });
    check(`${L}: grote foto wordt verkleind tot hoogstens 250 kB`, big.voor > 1e6 && big.na <= 250e3, JSON.stringify(big));
    await page.locator('#hvSheetBody .hv-acts .btn', { hasText: 'Sluiten' }).click(); await page.waitForTimeout(500);
    check(`${L}: Let op toont de garantie die binnen 20 dagen afloopt`, await page.locator('#docSoonBox').isVisible() && (await page.locator('#ulDocSoon li', { hasText: 'Garantie koelkast' }).count()) === 1);
    await page.screenshot({ path: join(OUT, `${touch ? 'gsm' : 'laptop'}-papieren.png`) });
    await tap(page, touch, '#docSoonX'); await page.waitForTimeout(300);
    check(`${L}: ✕ verbergt Let op`, await page.locator('#docSoonBox').isHidden());
    await tap(page, touch, '#tabTask'); await page.waitForTimeout(400); await tap(page, touch, '#tabDocs'); await page.waitForTimeout(400);
    check(`${L}: Let op terug na Papieren opnieuw openen`, await page.locator('#docSoonBox').isVisible());
    await page.locator('#ulDocSoon .hv-plan').first().click(); await page.waitForTimeout(450);
    check(`${L}: Plan in vraagt alleen een dag`, await page.locator('#hvPlanDay').isVisible() && await page.locator('#hvPlanTime').isHidden() && await page.locator('#hvPlanDur').isHidden());
    await tap(page, touch, '#hvPlanGo'); await page.waitForTimeout(500);
    const d2 = (await db(page, 'lists_docs')).find((x) => x.name === 'Garantie koelkast'), tk = (await db(page, 'lists_tasks')).find((x) => x.id === d2?.task_id);
    check(`${L}: Plan in maakt een taak zonder uur`, !!tk && !!tk.day && !tk.start_time && /Uit Papieren/.test(tk.notes || ''), JSON.stringify(tk && { d: tk.day, s: tk.start_time }));
    // lists-v138: die taak naar de Brain dump, dan heeft ze geen dag. Tot v137 tekende, bewaarde en verbond Ordo daarna niets meer.
    await page.evaluate((id) => openSheet(tasks.find((t) => t.id === id)), tk?.id); await page.waitForTimeout(450);
    await page.locator('#sheetBody .toggle', { hasText: 'Brain dump' }).click(); await page.waitForTimeout(600);
    await page.evaluate(() => { if (sheet) closeSheet(true); addTask(today(), 'RT erna'); }); await page.waitForTimeout(700);
    const tks = await db(page, 'lists_tasks');
    check(`${L}: taak uit Papieren in de Brain dump: Ordo toont dat en blijft bewaren`, tks.find((x) => x.id === tk?.id)?.later === true && tks.some((x) => x.name === 'RT erna') && /Brain dump/.test(await page.locator('#ulDocSoon').textContent()));
    // lists-v138: foto's pas ophalen als Papieren opengaat, en maar één keer per toestel. Telkens: opgehaald op de Planner, opgehaald in Papieren, foto's in beeld.
    const haal = async (leeg) => {
      if (leeg) await page.evaluate(() => caches.delete('ordo-papieren-1')); // zoals op een ander toestel
      await tap(page, touch, '#tabTask'); await page.waitForTimeout(400); await page.reload(); await page.waitForFunction(() => typeof loaded !== 'undefined' && loaded, null, { timeout: 8000 }); await page.waitForTimeout(700);
      const n = () => page.evaluate(() => window.__t.downloads.length), p = await n();
      await tap(page, touch, '#tabDocs'); await page.waitForTimeout(800); return [p, await n(), await page.locator('#docGroups .doc-thumb img').count()].join(' ');
    };
    const zelf = await haal(false), ander = await haal(true), nog = await haal(false);
    check(`${L}: foto's pas ophalen in Papieren, en maar één keer per toestel`, zelf === '0 0 1' && ander === '0 1 1' && nog === '0 0 1', `${zelf} | ander toestel ${ander} | daarna ${nog}`);
    await page.evaluate(() => { $('inDoc').value = 'koel'; $('inDoc').dispatchEvent(new Event('input')); }); await page.waitForTimeout(200);
    check(`${L}: zoeken vindt het document`, (await page.locator('#docGroups li').count()) === 1);
    await page.evaluate(() => { $('inDoc').value = ''; $('inDoc').dispatchEvent(new Event('input')); });
    await page.locator('#docGroups .doc-open', { hasText: 'Garantie koelkast' }).click(); await page.waitForTimeout(450);
    await page.locator('#hvSheetBody .hv-del').click(); await page.waitForTimeout(9000);
    const gone = !(await db(page, 'lists_docs')).some((x) => x.name === 'Garantie koelkast'), left = await page.evaluate(() => Object.keys(window.__t.files).length);
    check(`${L}: wissen haalt document en foto weg (na Ongedaan maken)`, gone && left === 0, `bestanden over: ${left}`);
    check(`${L}: geen zijwaarts scrollen en geen JavaScript-fouten`, (await noSideScroll(page)) && errors.length === 0, errors.slice(0, 3).join(' | '));
    await page.evaluate(async () => { await docKeep('u1/proef.jpg', new Blob(['x'])); $('btnLogout').click(); }); await page.waitForTimeout(500);
    check(`${L}: na uitloggen staan er geen foto's meer op het toestel`, (await page.evaluate(async () => (await (await caches.open('ordo-papieren-1')).keys()).length)) === 0);
    await ctx.close();
  }
  // lists-v138 (22/12): vinkjes worden meteen bewaard en springen niet terug, ook niet bij een tweede vinkje of een sync binnen de seconde.
  const tick = (page, touch, name) => { const c = page.locator('.card:visible', { hasText: name }).locator('.check').first(); return touch ? c.tap() : c.click(); };
  for (const [L, vp, touch] of [['Vinkjes gsm', { width: 390, height: 844 }, true], ['Vinkjes laptop', { width: 1440, height: 900 }, false]]) {
    const { ctx, page, errors } = await open(L, vp, touch, 'dark');
    await page.evaluate(() => { for (const n of ['RT vink een', 'RT vink twee', 'RT vink drie']) addTask(today(), n); taskCol.add({ name: 'RT vink elke week', later: false, day: today(), repeat: 'week', subtasks: [], done: false, doneAt: null, sortOrder: 99, created: Date.now() }, crypto.randomUUID()); });
    await page.waitForTimeout(500);
    const row = async (n) => (await db(page, 'lists_tasks')).filter((t) => t.name === n);
    const shown = (n) => page.evaluate((n) => { const li = [...document.querySelectorAll('.card')].find((x) => x.offsetWidth && x.querySelector('.nm').textContent === n); return li && { on: li.querySelector('.check').checked, klaar: li.classList.contains('done') }; }, n);
    await tick(page, touch, 'RT vink een'); await page.waitForTimeout(120);
    check(`${L}: vinkje meteen bewaard (niet pas na de animatie)`, (await row('RT vink een'))[0]?.done === true);
    await tick(page, touch, 'RT vink twee'); await page.evaluate(() => { window.__t.handlers.lists_tasks.forEach((f) => f()); }); await page.waitForTimeout(400); // tweede vinkje én een sync
    const a = await shown('RT vink een'), b = await shown('RT vink twee');
    check(`${L}: eerste vinkje springt niet terug bij een tweede vinkje of een sync`, a?.on && b?.on && !b.klaar, JSON.stringify({ a, b }));
    await page.waitForTimeout(1300);
    check(`${L}: daarna staan ze allebei bij Klaar`, (await shown('RT vink een'))?.klaar && (await shown('RT vink twee'))?.klaar);
    await page.evaluate(() => { const c = [...document.querySelectorAll('.card')].find((x) => x.offsetWidth && x.textContent.includes('RT vink elke week')).querySelector('.check'); c.click(); setTimeout(() => c.click(), 250); });
    await page.waitForTimeout(1200); const w = await row('RT vink elke week');
    check(`${L}: herhalende taak aan en meteen weer uit: alles zoals ervoor, geen extra taak`, w.length === 1 && !w[0].done && w[0].repeat === 'week', JSON.stringify(w.map((t) => [t.day, t.done, t.repeat])));
    await tick(page, touch, 'RT vink drie'); await page.waitForTimeout(120); await page.reload(); await page.waitForFunction(() => typeof loaded !== 'undefined' && loaded, null, { timeout: 8000 }); await page.waitForTimeout(900);
    check(`${L}: app gesloten vlak na een vinkje: het blijft bewaard`, (await row('RT vink drie'))[0]?.done === true && (await shown('RT vink drie'))?.klaar);
    // Meer dan 1000 taken: Supabase geeft er hoogstens 1000 per vraag. Oude, afgevinkte taken erbij en één open taak die als laatste komt.
    await page.evaluate(() => { const rows = window.__t.db.lists_tasks, t0 = today(); for (let i = 0; i < 1200; i++) rows.push({ ...rows[0], id: '00000000-0000-4000-8000-' + String(i).padStart(12, '0'), name: 'Oud ' + i, day: '2026-01-05', done: true, archived: false, done_at: '2026-01-05T10:00:00Z' });
      rows.push({ ...rows[0], id: 'ffffffff-ffff-4fff-8fff-ffffffffffff', name: 'RT laatste rij', day: t0, done: false, done_at: null, repeat: null, archived: false }); sessionStorage.setItem('stub-db', JSON.stringify(window.__t.db)); });
    const inDb = (await db(page, 'lists_tasks')).length; await page.reload(); await page.waitForFunction((n) => typeof loaded !== 'undefined' && loaded && tasks.length >= n, inDb, { timeout: 6000 }).catch(() => {}); await page.waitForTimeout(600);
    check(`${L}: alle ${inDb} taken in de app, ook voorbij de 1000`, (await page.evaluate(() => tasks.length)) === inDb && !!(await shown('RT laatste rij')), `in de app: ${await page.evaluate(() => tasks.length)}`);
    check(`${L}: geen zijwaarts scrollen en geen JavaScript-fouten`, (await noSideScroll(page)) && errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // lists-v138: na nieuwjaar blijft december bereikbaar (klok op 2 januari 2027).
  for (const [L, vp, touch] of [['Nieuwjaar gsm', { width: 390, height: 844 }, true], ['Nieuwjaar laptop', { width: 1440, height: 900 }, false]]) {
    const { ctx, page, errors } = await open(L, vp, touch, 'dark', '2027-01-02T10:00:00');
    await page.evaluate(() => taskCol.add({ name: 'RT van vorig jaar', later: false, day: '2026-12-29', subtasks: [], done: false, doneAt: null, sortOrder: 1, created: Date.now() }, crypto.randomUUID())); await page.waitForTimeout(500);
    await tap(page, touch, '#plLate'); await page.waitForTimeout(400);
    await page.locator('.late-go', { hasText: 'RT van vorig jaar' }).click(); await page.waitForTimeout(1600);
    const seen = await page.evaluate(() => [...document.querySelectorAll('.pl-days .card, .card')].some((x) => { const r = x.getBoundingClientRect(); return r.width && r.left >= 0 && r.right <= innerWidth && x.textContent.includes('RT van vorig jaar'); }));
    check(`${L}: Achterstallig springt naar 29 december van vorig jaar`, seen, await page.locator('#plRange').textContent());
    await page.evaluate(() => goDay(today())); await page.waitForTimeout(900);
    await page.locator('#plRange:visible, .mp-title:visible').first().click();
    let mnd = '';
    for (let i = 0; i < 3 && !/december 2026/i.test(mnd); i++) { if (i) await page.locator('#monthPanel [aria-label="Vorige maand"]').click({ timeout: 1500 }).catch(() => {}); await page.waitForTimeout(450); mnd = await page.locator('#monthPanel .mp-head').textContent(); }
    check(`${L}: maandpaneel gaat terug naar december 2026`, /december 2026/i.test(mnd), mnd);
    check(`${L}: geen JavaScript-fouten`, errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // lists-v139 (22/12): zonder internet openen toont je lijsten (tot v138 het inlogscherm), en wat je dan toevoegt wordt later bewaard.
  {
    const L = 'Zonder internet gsm', { ctx, page, errors } = await open(L, { width: 390, height: 844 }, true, 'dark');
    await page.evaluate(() => addTask(today(), 'RT bewaard')); await page.waitForTimeout(500);
    await page.evaluate(() => { localStorage.setItem('lists-auth', JSON.stringify({ user: { id: 'u1' } })); sessionStorage.setItem('stub-noauth', '1'); sessionStorage.setItem('stub-offline', '1'); });
    await page.reload(); await page.waitForTimeout(1500);
    const st = () => page.evaluate(() => ({ login: !!$('viewLogin').offsetWidth, taak: [...document.querySelectorAll('.card')].some((x) => x.offsetWidth && x.textContent.includes('RT bewaard')), sync: $('syncText').textContent }));
    const s0 = await st(); check(`${L}: openen toont je taken in plaats van het inlogscherm`, !s0.login && s0.taak && /Offline/.test(s0.sync), JSON.stringify(s0));
    await page.fill('form.pl-add input', 'RT zonder bereik').catch(() => {}); await page.press('form.pl-add input', 'Enter').catch(() => {}); await page.waitForTimeout(400);
    await page.evaluate(() => { sessionStorage.removeItem('stub-offline'); window.dispatchEvent(new Event('online')); }); await page.waitForTimeout(900);
    const s1 = await st(); check(`${L}: wat je toevoegde is bewaard zodra er weer bereik is`, (await db(page, 'lists_tasks')).some((t) => t.name === 'RT zonder bereik') && !s1.login, s1.sync);
    check(`${L}: geen JavaScript-fouten`, errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // lists-v139: een vraag die blijft hangen stopt na 20 s, en de volgende poging komt vanzelf.
  {
    const L = 'Hangende verbinding', { ctx, page, errors } = await open(L, { width: 1440, height: 900 }, false, 'dark', '2026-12-22T10:00:00');
    await page.route('**/rest/v1/hangt', () => {}); // nooit antwoorden
    await page.evaluate(() => { window.__h = 'wacht'; if (typeof sbFetch === 'function') sbFetch(location.origin + '/rest/v1/hangt').catch((e) => { window.__h = e.name; }); });
    await page.clock.runFor(19000); const h0 = await page.evaluate(() => window.__h); await page.clock.runFor(2000); await page.waitForTimeout(200); const h1 = await page.evaluate(() => window.__h);
    check(`${L}: na 20 seconden afgebroken`, h0 === 'wacht' && h1 === 'AbortError' && await page.evaluate(() => window.__t.cfg.global?.fetch === sbFetch), `${h0} → ${h1}`);
    await page.evaluate(() => { window.__t.offline = true; tables.forEach((t) => t.refresh()); }); await page.clock.runFor(1000); await page.waitForTimeout(150);
    await page.evaluate(() => { window.__t.offline = false; window.__t.db.lists_tasks.push({ ...window.__t.db.lists_tasks[0], id: crypto.randomUUID(), name: 'RT later binnen', day: today(), later: false, done: false, archived: false, subtasks: [] }); });
    await page.clock.runFor(16000); await page.waitForTimeout(300); await page.clock.runFor(500);
    check(`${L}: ophalen dat mislukte wordt vanzelf opnieuw geprobeerd`, await page.evaluate(() => tasks.some((t) => t.name === 'RT later binnen')));
    check(`${L}: geen JavaScript-fouten`, errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // lists-v139: een open taakblad overschrijft niet wat intussen op het andere toestel veranderde.
  // Een herhaling verzetten: alleen deze keer. Datum typen op de laptop. Uur en bedrag in de naam.
  for (const [L, vp, touch] of [['Taakblad v139 gsm', { width: 390, height: 844 }, true], ['Taakblad v139 laptop', { width: 1440, height: 900 }, false]]) {
    const { ctx, page, errors } = await open(L, vp, touch, 'dark');
    const add = `[data-add="${await page.evaluate(() => today())}"]`;
    for (const n of ['Tandarts 14u', '8u30 bellen 15m', 'RT zolder 2u', '12.50 euro terugbetalen']) { await page.fill(add, n); await page.press(add, 'Enter'); await page.waitForTimeout(250); }
    const q = (await db(page, 'lists_tasks')).map((t) => [t.name, t.start_time || '-', t.minutes || '-'].join(' ')).sort().join(' | ');
    check(`${L}: uur, duur en bedrag in wat je typt`, q === '12.50 euro terugbetalen - - | RT zolder - 120 | Tandarts 14:00 - | bellen 08:30 15', q);
    const row = async (n) => (await db(page, 'lists_tasks')).filter((t) => t.name.startsWith(n));
    await page.evaluate(() => openSheet(tasks.find((t) => t.name === 'Tandarts'))); await page.waitForTimeout(450);
    await page.evaluate(() => { const r = window.__t.db.lists_tasks.find((t) => t.name === 'Tandarts'); r.notes = 'van het andere toestel'; r.done = true; (window.__t.handlers.lists_tasks || []).forEach((f) => f()); }); await page.waitForTimeout(600);
    await page.fill('#sh-name', 'Tandarts Genk'); await tap(page, touch, '#sheet .sh-ok'); await page.waitForTimeout(700);
    const t1 = (await row('Tandarts'))[0];
    check(`${L}: open blad laat staan wat het andere toestel veranderde`, t1.name === 'Tandarts Genk' && t1.notes === 'van het andere toestel' && t1.done === true, JSON.stringify([t1.name, t1.notes, t1.done]));
    await page.evaluate(() => taskCol.add({ name: 'RT vuilnis', later: false, day: today(), repeat: 'week', subtasks: [], done: false, doneAt: null, sortOrder: 50, created: Date.now() })); await page.waitForTimeout(400);
    await page.evaluate(() => openSheet(tasks.find((t) => t.name === 'RT vuilnis'))); await page.waitForTimeout(450);
    await page.locator('#sheetBody .toggle', { hasText: 'Morgen' }).click(); await page.waitForTimeout(400);
    const vraag = await page.locator('#gRecur', { hasText: 'Alleen deze keer' }).isVisible().catch(() => false);
    await page.screenshot({ path: join(OUT, `${touch ? 'gsm' : 'laptop'}-herhaling-verzetten.png`) });
    if (vraag) await page.locator('#gRecur .btn', { hasText: 'Doorgaan' }).click(); await page.waitForTimeout(500);
    const v = (await row('RT vuilnis')).map((t) => `${t.day} ${t.repeat || 'los'}`).sort().join(' | '), want = await page.evaluate(() => `${addDays(today(), 1)} los | ${addDays(today(), 7)} week`);
    check(`${L}: herhaling verzetten vraagt "alleen deze keer", de volgende blijft op haar dag`, vraag && v === want, v);
    if (!touch) { // datum typen: pas klaar bij Enter (volgorde van dag en maand hangt af van de taal van de browser)
      const dagen = async () => (await row('RT vuilnis')).map((t) => t.day).join(' '), voor = await dagen();
      await page.locator('#sheetBody input[type=date]').focus(); for (const c of '0105202') { await page.keyboard.press(c); await page.waitForTimeout(60); }
      const half = await dagen(); await page.waitForTimeout(100);
      await page.keyboard.press('7'); await page.keyboard.press('Enter'); await page.waitForTimeout(400);
      const vol = await dagen(); check(`${L}: datum typen verzet de taak pas als de hele datum er staat`, half === voor && /2027-0(1-05|5-01)/.test(vol), `${voor} → ${half} → ${vol}`);
    }
    await page.evaluate(() => { if (sheet) closeSheet(true); }); await page.waitForTimeout(400);
    check(`${L}: geen zijwaarts scrollen en geen JavaScript-fouten`, (await noSideScroll(page)) && errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // lists-v139: om middernacht gaat de Planner mee naar de nieuwe dag. Maandtaak op de 31e: na februari terug op de 31e.
  for (const [L, vp, touch] of [['Middernacht gsm', { width: 390, height: 844 }, true], ['Middernacht laptop', { width: 1440, height: 900 }, false]]) {
    const { ctx, page, errors } = await open(L, vp, touch, 'dark', '2027-02-27T23:58:00');
    await page.evaluate(() => { const b = { name: 'RT huur', later: false, repeat: null, subtasks: [], created: Date.now(), sortOrder: 1 };
      taskCol.add({ ...b, day: '2027-01-31', done: true, doneAt: Date.now() }); taskCol.add({ ...b, day: '2027-02-28', done: false, doneAt: null, repeat: 'month' }); }); await page.waitForTimeout(400);
    await page.clock.runFor(180000); await page.waitForTimeout(300);
    const nu = await page.evaluate(() => [today(), narrow.matches ? plDay : addDays(plStart, 1)]);
    const add = page.locator('[data-add="2027-02-28"]'); await add.fill('RT na middernacht', { timeout: 2000 }).catch(() => {}); await add.press('Enter', { timeout: 2000 }).catch(() => {}); await page.clock.runFor(500); await page.waitForTimeout(200);
    check(`${L}: de Planner staat op de nieuwe dag`, nu[0] === '2027-02-28' && nu[1] === nu[0] && (await db(page, 'lists_tasks')).some((t) => t.name === 'RT na middernacht' && t.day === nu[0]), nu.join(' '));
    await page.evaluate(() => setDone(tasks.find((t) => t.name === 'RT huur' && !t.done), true)); await page.clock.runFor(500); await page.waitForTimeout(200);
    const h = (await db(page, 'lists_tasks')).filter((t) => t.name === 'RT huur' && t.repeat).map((t) => t.day).join(' ');
    check(`${L}: maandtaak op de 31e komt na 28 februari terug op 31 maart`, h === '2027-03-31', h);
    check(`${L}: geen JavaScript-fouten`, errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // lists-v139: Google Agenda. Eén agenda die niet antwoordt laat haar afspraken staan en geeft een melding; meer dan een half jaar vooruit kijken werkt.
  {
    const L = 'Google half gsm', { ctx, page, errors } = await open(L, { width: 390, height: 844 }, true, 'dark');
    await page.evaluate(() => ['Privé', 'Werk'].forEach((name, i) => feedCol.add({ name, url: 'https://calendar.google.com/calendar/ical/' + i + '/basic.ics', color: '#5B8DEF', enabled: true, sortOrder: i, created: Date.now() + i }))); await page.waitForTimeout(1200);
    const zie = () => page.evaluate(() => [...document.querySelectorAll('.g-row')].filter((x) => x.offsetWidth).map((x) => x.textContent).join(' | '));
    const g0 = await zie(); await page.evaluate(() => { say(''); window.__t.gcalDown = 'Werk'; return gFetch(true); }); await page.waitForTimeout(300);
    const g1 = await zie(), m = await page.locator('#toast').textContent();
    check(`${L}: afspraken blijven staan als één agenda niet antwoordt, met een melding`, /Etentje/.test(g0) && g1 === g0 && /Werk is niet vernieuwd/.test(m), `${g1} — ${m}`);
    await page.evaluate(() => { window.__t.gcalDown = null; goDay(addDays(today(), 200)); }); await page.waitForTimeout(1300);
    check(`${L}: 200 dagen vooruit staan er ook afspraken`, /Ver vooruit/.test(await zie()), await zie());
    // Achterstallig en Opruimen samen in de balk: het pijltje naar morgen moet vrij blijven (tot v138 lag Achterstallig erover)
    await page.evaluate(() => { goDay(today()); const b = { later: false, subtasks: [], created: Date.now(), day: addDays(today(), -1) }; for (let i = 0; i < 12; i++) { taskCol.add({ ...b, name: 'RT laat ' + i, done: false, doneAt: null, sortOrder: i }); taskCol.add({ ...b, name: 'RT klaar ' + i, done: true, doneAt: Date.now(), sortOrder: 50 + i }); } }); await page.waitForTimeout(900);
    const pijl = [];
    for (const w of [375, 390, 430]) { await page.setViewportSize({ width: w, height: 844 }); await page.waitForTimeout(250);
      pijl.push(w + ' ' + await page.evaluate(() => { const r = $('plNext').getBoundingClientRect(); return $('plLate').offsetWidth && $('plClear').offsetWidth && [.1, .5, .9].every((f) => $('plNext').contains(document.elementFromPoint(r.left + r.width * f, r.top + r.height / 2))) && document.documentElement.scrollWidth <= innerWidth ? 'vrij' : 'BEDEKT'; })); }
    await page.screenshot({ path: join(OUT, 'gsm-balk-vol.png') });
    await tap(page, true, '#plNext'); await page.waitForTimeout(400);
    check(`${L}: pijltje naar morgen ligt vrij op 375, 390 en 430 px`, !/BEDEKT/.test(pijl.join()) && await page.evaluate(() => plDay === addDays(today(), 1)), pijl.join(', '));
    check(`${L}: geen JavaScript-fouten`, errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // lists-v139: stoppen met delen houdt de winkels; een pdf opent met één tik, ook als je hem net toevoegde.
  for (const [L, vp, touch] of [['Delen en pdf gsm', { width: 390, height: 844 }, true], ['Delen en pdf laptop', { width: 1440, height: 900 }, false]]) {
    const { ctx, page, errors } = await open(L, vp, touch, 'dark');
    await page.evaluate(async () => { window.__t.share = { members: [{ email: 'a@voorbeeld.be', me: true }, { email: 'b@voorbeeld.be', me: false }], sent: [], received: [] };
      [['RT melk', 'Lidl'], ['RT kaas', 'Action'], ['RT zout', null]].forEach(([name, shop], i) => col.add({ name, shop, onList: true, standard: false, done: false, listOrder: i, created: Date.now() + i })); await loadShare(); $('tabList').click(); $('btnShare').click(); }); await page.waitForTimeout(700);
    const oud = (await db(page, 'lists_items')).map((i) => i.id);
    await page.locator('#btnLeave').click(); await page.waitForTimeout(200); await page.locator('#btnLeave').click(); await page.waitForTimeout(1500);
    const it = await db(page, 'lists_items'), w = it.map((i) => `${i.name} ${i.shop || '-'}`).sort().join(' | ');
    check(`${L}: na stoppen met delen heeft je kopie nog alle winkels`, w === 'RT kaas Action | RT melk Lidl | RT zout -' && !it.some((i) => oud.includes(i.id)), w);
    await page.evaluate(() => { $('tabDocs').click(); docCol.add({ name: 'RT contract', kind: 'contract', files: [], created: Date.now() }); }); await page.waitForTimeout(500);
    const open1 = async () => { await page.evaluate(() => { if (docOpen) closeDocSheet(); openDocSheet(docs.find((d) => d.name === 'RT contract').id); }); await page.waitForTimeout(450);
      await page.locator('#hvSheetBody .doc-file').first().click(); await page.waitForTimeout(500);
      const r = await page.evaluate(() => $('docView').hidden ? 'dicht' : $('docViewImg').querySelector('a')?.href.slice(0, 27) || $('docViewImg').textContent); await page.evaluate(() => closeDocView()); return r; };
    await page.evaluate(() => openDocSheet(docs.find((d) => d.name === 'RT contract').id)); await page.waitForTimeout(400);
    await page.setInputFiles('#hvSheetBody .doc-addfile input', { name: 'polis.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 rooktest') }); await page.waitForTimeout(800);
    const net = await open1(); await page.reload(); await page.waitForFunction(() => typeof loaded !== 'undefined' && loaded, null, { timeout: 8000 }); await page.waitForTimeout(600); await page.evaluate(() => $('tabDocs').click()); const later = await open1();
    check(`${L}: pdf opent met één tik, net toegevoegd en later`, net === 'https://opslag.voorbeeld/u1' && later === net, `${net} | ${later}`);
    check(`${L}: geen zijwaarts scrollen en geen JavaScript-fouten`, (await noSideScroll(page)) && errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // lists-v140 (22/12, "voer kleinere dingen uit"): een klus uit Huisvader en haar taak in de Planner blijven gelijk lopen.
  for (const [L, vp, touch] of [['Klus en taak gsm', { width: 390, height: 844 }, true], ['Klus en taak laptop', { width: 1440, height: 900 }, false]]) {
    const { ctx, page, errors } = await open(L, vp, touch, 'dark');
    const zet = (o = {}) => page.evaluate((o) => { window.__t.db.lists_tasks = []; window.__t.db.lists_house = []; const T = crypto.randomUUID(), sub = [{ id: 'a', name: 'Ladder', done: true }, { id: 'b', name: 'Bijgezet', done: false }];
      window.__t.db.lists_tasks.push({ id: T, user_id: 'u1', name: 'RT dakgoot', link: 'house', later: false, archived: false, day: today(), start_time: '10:00', minutes: 45, done: false, done_at: null, sort_order: 1, notes: null, label: null, repeat: null, subtasks: sub, created_at: new Date().toISOString(), updated_at: new Date().toISOString(), ...o });
      window.__t.db.lists_house.push({ id: crypto.randomUUID(), user_id: 'u1', name: 'RT dakgoot', kind: 'onderhoud', yearly: false, done: false, done_at: null, sort_order: 1, task_id: T, notes: null, subtasks: [{ id: 'a', name: 'Ladder', done: false }], created_at: new Date().toISOString(), updated_at: new Date().toISOString() });
      return Promise.all([taskCol.load(), houseCol.load()]); }, o);
    const st = async () => { await page.waitForTimeout(350); const s = (a) => a.map((x) => (x.done ? '✓' : '') + x.name).join('+'), d = await page.evaluate(() => today()), w = await page.evaluate(() => addDays(today(), 7));
      return (await db(page, 'lists_tasks')).map((t) => `taak ${t.day === d ? 'vandaag' : t.day === w ? 'volgende week' : t.day} ${t.minutes || '-'}${t.repeat ? ' ↻' : ''}${t.done ? ' klaar' : ''}`).sort().join(', ') + ' | ' + (await db(page, 'lists_house')).map((h) => `klus ${h.done ? 'klaar' : 'open'} ${s(h.subtasks)}${h.task_id ? ' gepland' : ''}`).join(', '); };
    await zet(); await page.evaluate(() => { $('tabHouse').click(); openHvPlan(houses[0]); }); await page.waitForTimeout(450);
    const duur = await page.evaluate(() => $('hvPlanDur').selectedOptions[0]?.text || '(leeg)');
    const maat = await page.evaluate(() => { const r = (s) => $(s).getBoundingClientRect(), d = r('hvPlanDay'), h = $('hvPlanDur').closest('.hv-plan-row').getBoundingClientRect(); return { duur: Math.round(r('hvPlanDur').height), datumVol: d.width > h.width - 24 }; });
    await page.screenshot({ path: join(OUT, `${touch ? 'gsm' : 'laptop'}-plan-in.png`) });
    await tap(page, touch, '#hvPlanGo'); const p1 = await st();
    check(`${L}: "Ander moment" houdt een duur van 45 min`, duur === '45 min' && /taak vandaag 45 /.test(p1 + ' '), `${duur} — ${p1}`);
    check(`${L}: Plan in: vak Duur is 44 px hoog en de datum staat op volle breedte`, maat.duur === 44 && maat.datumVol, JSON.stringify(maat));
    await zet({ repeat: 'week' }); await page.evaluate(() => hvSetDone(houses[0], true)); const p2 = await st();
    await page.evaluate(() => hvSetDone(houses[0], false)); const p3 = await st();
    check(`${L}: klus afvinken vinkt de taak af en de weekreeks loopt door, terug open zet beide open`, /taak vandaag 45 ?↻? klaar, taak volgende week 45 ↻ \| klus klaar/.test(p2) && !/klaar/.test(p3), `${p2} → ${p3}`);
    await zet(); await page.evaluate(() => deleteTask(tasks[0])); const p4 = await st(); await page.evaluate(() => $('btnUndo').click()); const p5 = await st();
    check(`${L}: taak wissen geeft de klus haar subtaken terug, ongedaan maken herstelt alles`, p4 === ' | klus open ✓Ladder+Bijgezet' && p5 === 'taak vandaag 45 | klus open Ladder gepland', `${p4} → ${p5}`);
    await page.evaluate(() => moveToList(tasks[0], 'house')); const p6 = await st();
    check(`${L}: een ingeplande klus naar Huisvader verplaatsen maakt geen tweede klus`, p6 === ' | klus open ✓Ladder+Bijgezet', p6);
    check(`${L}: geen zijwaarts scrollen en geen JavaScript-fouten`, (await noSideScroll(page)) && errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // lists-v140: Boodschappen en Vast zeggen wat er gebeurt met iets dat al bestaat, het mandje blijft afgevinkt, en beginnen met delen houdt je winkels.
  for (const [L, vp, touch] of [['Lijst v140 gsm', { width: 390, height: 844 }, true], ['Lijst v140 laptop', { width: 1440, height: 900 }, false]]) {
    const { ctx, page, errors } = await open(L, vp, touch, 'dark');
    await page.evaluate(() => { const d = (m) => new Date(Date.now() - m * 6e4).toISOString(), r = (name, o) => ({ id: crypto.randomUUID(), user_id: 'u1', name, standard: false, on_list: true, done: false, list_order: 1, std_order: 1, shop: null, created_at: d(9999), updated_at: d(9999), ...o });
      window.__t.db.lists_items = [r('RT melk', {}), r('RT eieren', { standard: true, done: true, updated_at: d(20) }), r('RT boter', { standard: true, done: true }), r('RT rijst', { standard: true, on_list: false }), r('RT thee', { on_list: false, shop: 'Action' })]; return col.load(); });
    await tap(page, touch, '#tabList'); await page.waitForTimeout(400);
    const lijst = async (n) => { const i = (await db(page, 'lists_items')).find((x) => x.name === n); return `${i.on_list ? 'lijst' : '-'}${i.done ? ' mandje' : ''}${i.standard ? ' vast' : ''} ${i.shop || '-'}`; };
    await page.fill('#inList', 'rt melk'); await page.press('#inList', 'Enter'); await page.waitForTimeout(300); const m1 = await page.locator('#toast').textContent();
    check(`${L}: iets toevoegen dat al op je lijst staat geeft een melding`, /RT melk staat al op je lijst/.test(m1), m1.trim());
    await page.locator('#btnFill, .qfill').locator('visible=true').first().click({ timeout: 4000 }); await page.waitForTimeout(500); const f = [await lijst('RT eieren'), await lijst('RT boter'), await lijst('RT rijst')].join(' | ');
    check(`${L}: Vaste items laat je mandje van nu staan, een oud vinkje komt terug`, f === 'lijst mandje vast - | lijst vast - | lijst vast -', f);
    if (touch) { await page.evaluate(() => $('tabStd').click()); await page.waitForTimeout(400); await page.evaluate(() => { stdShop = 'Lidl'; render(); }); } else await page.evaluate(() => { shopView = 'Lidl'; render(); });
    const inp = touch ? '#inStd' : '#inStdQ'; await page.fill(inp, 'RT thee'); await page.press(inp, 'Enter'); await page.waitForTimeout(400);
    const m2 = await page.locator('#toast').textContent(), th = await lijst('RT thee');
    check(`${L}: een bestaand item wordt vast bij de winkel die je koos, met een melding`, th === '- vast Lidl' && /RT thee is nu een vast item bij Lidl/.test(m2), `${th} — ${m2.trim()}`);
    await page.evaluate(async () => { window.__t.db.lists_items.find((i) => i.name === 'RT melk').shop = 'Lidl'; await col.load(); window.__t.hers = [{ id: crypto.randomUUID(), name: 'rt melk', shop: null, on_list: true, standard: false, done: false }, { id: crypto.randomUUID(), name: 'RT thee', shop: 'Action', on_list: true, standard: false, done: false }];
      window.__t.share = { members: [{ email: 'a@voorbeeld.be', me: true }], sent: [], received: [{ id: 'i1', from: 'b@voorbeeld.be' }] }; await loadShare(); $('btnAccept').click(); }); await page.waitForTimeout(1200);
    const sh = [await lijst('rt melk'), await lijst('RT thee')].join(' | ');
    check(`${L}: beginnen met delen houdt je winkel waar de ander er geen heeft`, sh === 'lijst Lidl | lijst vast Action', sh);
    check(`${L}: geen zijwaarts scrollen en geen JavaScript-fouten`, (await noSideScroll(page)) && errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // lists-v140: Papieren blijft waarschuwen na de opzegdatum en voor een belastingpapier over tijd. Analytics vergelijkt op 5 januari met 1 t/m 5 december.
  for (const [L, vp, touch] of [['Papieren en Analytics gsm', { width: 390, height: 844 }, true], ['Papieren en Analytics laptop', { width: 1440, height: 900 }, false]]) {
    const { ctx, page, errors } = await open(L, vp, touch, 'dark', '2027-01-05T10:00:00');
    await page.evaluate(() => { const b = { notes: null, files: [], created: Date.now() }, t = { later: false, subtasks: [], repeat: null, created: Date.now(), sortOrder: 1 };
      docCol.add({ ...b, name: 'RT internet', kind: 'contract', ends: '2027-01-20', notice: 1, renew: false }); docCol.add({ ...b, name: 'RT aangifte', kind: 'belasting', ends: '2027-01-02' });
      const id = crypto.randomUUID(); taskCol.add({ ...t, name: 'RT huur', day: '2027-01-08', startTime: '14:00', minutes: 45, done: false, doneAt: null }, id); docCol.add({ ...b, name: 'RT huur', kind: 'contract', ends: '2027-01-15', taskId: id });
      const klaar = (d) => taskCol.add({ ...t, name: 'RT klaar', day: d, done: true, doneAt: Date.parse(d + 'T12:00:00') });
      for (let i = 0; i < 5; i++) klaar('2026-12-0' + (i + 1)); for (let i = 10; i < 30; i++) klaar('2026-12-' + i); for (let i = 0; i < 4; i++) klaar('2027-01-0' + (i + 1)); $('tabDocs').click(); }); await page.clock.runFor(700); await page.waitForTimeout(200);
    const lo = await page.evaluate(() => [...document.querySelectorAll('#ulDocSoon li')].map((l) => l.innerText.replace(/\s+/g, ' ')).join(' | '));
    check(`${L}: Let op waarschuwt voor de einddatum en voor een belastingpapier over tijd`, /RT internet Loopt af op 20 jan 2027/.test(lo) && /RT aangifte/.test(lo), lo);
    await page.evaluate(() => { openDocPlan(docs.find((d) => d.name === 'RT huur')); $('hvPlanDay').value = '2027-01-11'; $('hvPlanGo').click(); }); await page.clock.runFor(500); await page.waitForTimeout(150);
    const hu = (await db(page, 'lists_tasks')).find((t) => t.name === 'RT huur'); check(`${L}: "Ander moment" houdt het uur dat je er zelf bij zette`, `${hu.day} ${hu.start_time} ${hu.minutes}` === '2027-01-11 14:00 45', `${hu.day} ${hu.start_time} ${hu.minutes}`);
    await page.evaluate(() => { openAnalytics(); [...document.querySelectorAll('#analytics .toggle')].find((b) => b.textContent === 'Deze maand').click(); }); await page.clock.runFor(500); await page.waitForTimeout(150);
    const an = await page.evaluate(() => $('anBody').innerText.replace(/\s+/g, ' ')); await page.screenshot({ path: join(OUT, `${touch ? 'gsm' : 'laptop'}-analytics-5-januari.png`) });
    check(`${L}: 4 taken in januari tegen 5 op dezelfde dagen van december, zonder leeg "Per label"`, /↓ 20% t\.o\.v\. zelfde dagen vorige maand \(5\)/.test(an) && !/per label/i.test(an), (an.match(/Taken gedaan.{0,70}/i) || [an.slice(0, 80)])[0]);
    check(`${L}: geen JavaScript-fouten`, errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // lists-v140: het menu van een Google-afspraak past op een liggende gsm, en gekozen knoppen zijn leesbaar in het lichte thema.
  {
    const L = 'Menu en licht thema', { ctx, page, errors } = await open(L, { width: 852, height: 393 }, true, 'light');
    await page.evaluate(() => feedCol.add({ name: 'Werk', url: 'https://calendar.google.com/calendar/ical/0/basic.ics', color: '#5B8DEF', enabled: true, sortOrder: 0, created: Date.now() })); await page.waitForTimeout(1200);
    await page.evaluate(() => openGCtx(gEvents[0], 400, 200)); await page.waitForTimeout(400);
    const mn = await page.evaluate(() => { const r = $('ctxMenu').getBoundingClientRect(), b = [...$('ctxMenu').querySelectorAll('button')].filter((x) => x.offsetWidth); return { open: !$('ctxMenu').hidden, n: b.length, past: r.top >= 0 && r.bottom <= innerHeight + 1 && b.every((x) => { const k = x.getBoundingClientRect(); return k.bottom <= innerHeight + 1 && k.height >= 40; }), hoog: Math.round(r.height) }; });
    await page.screenshot({ path: join(OUT, 'gsm-liggend-menu.png') });
    check(`${L}: menu van een afspraak past op een liggende gsm`, mn.open && mn.n >= 3 && mn.past, JSON.stringify(mn));
    await page.evaluate(() => closeCtx()); await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => { houseCol.add({ name: 'RT klus', kind: 'onderhoud', yearly: false, done: false, subtasks: [], sortOrder: 1, created: Date.now() }); $('tabHouse').click(); }); await page.waitForTimeout(500);
    await page.evaluate(() => openHvPlan(houses[0])); await page.waitForTimeout(500);
    const cr = await page.evaluate(() => { const L = (c) => { const v = c.match(/[\d.]+/g).slice(0, 3).map((x) => (x /= 255) <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
      return [...document.querySelectorAll('.hv-filter button[aria-pressed="true"], .hv-day.sel')].filter((x) => x.offsetWidth).map((x) => { const s = getComputedStyle(x), a = L(s.color), b = L(s.backgroundColor); return +((Math.max(a, b) + .05) / (Math.min(a, b) + .05)).toFixed(1); }); });
    check(`${L}: letters op gekozen knoppen hebben genoeg contrast (4,5 of meer)`, cr.length >= 2 && cr.every((x) => x >= 4.5), cr.join(' '));
    check(`${L}: geen JavaScript-fouten`, errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // lists-v141 (22/12, Bjorns ideeën): kleuren in de agenda en zoeken in je taken.
  for (const [L, vp, touch] of [['Kleur en zoeken gsm', { width: 390, height: 844 }, true], ['Kleur en zoeken laptop', { width: 1440, height: 900 }, false]]) {
    const { ctx, page, errors } = await open(L, vp, touch, touch ? 'dark' : 'light');
    await page.evaluate(() => { const r = (name, o) => ({ id: crypto.randomUUID(), user_id: 'u1', name, link: null, later: false, archived: false, day: today(), start_time: null, minutes: 60, done: false, done_at: null, sort_order: 1, notes: null, label: null, repeat: null, subtasks: [], created_at: new Date().toISOString(), updated_at: new Date().toISOString(), ...o });
      const oud = new Date(Date.now() - 42 * 864e5).toISOString(); window.__t.db.lists_tasks = [r('RT sporten', { start_time: '07:00' }), r('Middagdienst', { start_time: '14:00' }), r('RT nieuwe filter kopen', { later: true, day: null }), r('RT filters vervangen', { day: addDays(today(), -42), done: true, done_at: oud, archived: true })];
      const f = (name, color, i) => ({ name, url: 'https://calendar.google.com/calendar/ical/' + i + '/basic.ics', color, enabled: true, sortOrder: i, created: Date.now() }); feedCol.add(f('Privé', '#E07A9B', 0)); feedCol.add(f('Werk', '#5B8DEF', 1)); return taskCol.load(); });
    await page.waitForTimeout(900); await page.evaluate(() => { const at = (h) => { const x = new Date(); x.setHours(h, 0, 0, 0); return x.toISOString(); }; gEvents.push({ feed: feeds[1].id, uid: 'n', title: 'Nachtdienst', location: null, allDay: false, start: at(20), end: at(21) }); gIndex(); setMode('cal'); }); await page.waitForTimeout(500);
    const bg = () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.tl-block')].map((b) => [['Tandarts', 'Etentje', 'Nachtdienst', 'Middagdienst', 'sporten'].find((n) => b.textContent.includes(n)), getComputedStyle(b).backgroundColor])));
    const k1 = await bg(); await page.screenshot({ path: join(OUT, `${touch ? 'gsm' : 'laptop'}-kleuren.png`) });
    check(`${L}: afspraken van elke Google-agenda staan in de Ordo-kleur, diensten in één donkerblauw`, !!k1.Tandarts && k1.Tandarts === k1.sporten && k1.Etentje === k1.sporten && !!k1.Nachtdienst && k1.Nachtdienst === k1.Middagdienst && k1.Nachtdienst !== k1.sporten, JSON.stringify(k1));
    await page.evaluate(() => openSheet(tasks.find((t) => t.name === 'RT sporten'))); await page.waitForTimeout(400); await page.locator('#sheet .kl-dot[aria-label="Kleur: groen"]').click({ timeout: 4000 }); await page.waitForTimeout(400);
    const lb = (await db(page, 'lists_tasks')).find((t) => t.name === 'RT sporten').label, k2 = await bg(); await page.keyboard.press('Escape'); await page.waitForTimeout(500);
    check(`${L}: een taak in het groen zetten: bewaard en te zien in de agenda`, lb === 'groen' && k2.sporten !== k1.sporten && k2.Middagdienst === k1.Middagdienst, `${lb} ${k2.sporten}`);
    // Herhalingen (23/12): de komende keer staat in dezelfde volle kleur als een gewone taak, met de ↻ ervoor.
    const rk = await page.evaluate(async () => { const m = addDays(today(), 1), t = (name, o) => taskCol.add({ name, day: today(), later: false, done: false, archived: false, minutes: 60, sortOrder: 9, subtasks: [], created: Date.now(), ...o });
      t('RT poetsvrouw', { startTime: '09:00', repeat: 'day' }); t('RT yoga', { startTime: '11:00', repeat: 'day', label: 'paars' }); t('RT gewoon', { day: m, startTime: '13:00' }); t('RT gewoon paars', { day: m, startTime: '15:00', label: 'paars' });
      setMode('cal'); plSel = plStart = plDay = m; renderTasks(); await new Promise((ok) => setTimeout(ok, 500));
      const st = (sel, n) => { const b = [...document.querySelectorAll(sel)].find((x) => x.querySelector('b').textContent.replace('↻ ', '') === n), c = b && getComputedStyle(b); return b ? [c.backgroundColor, c.opacity, c.borderLeftStyle, c.boxShadow].join(' ') : 'weg'; };
      const r = { gewoon: st('.tl-block:not(.rep)', 'RT gewoon'), rep: st('.tl-block.rep', 'RT poetsvrouw'), paars: st('.tl-block:not(.rep)', 'RT gewoon paars'), repPaars: st('.tl-block.rep', 'RT yoga'), pijl: [...document.querySelectorAll('.tl-block.rep b')].every((b) => b.textContent.startsWith('↻ ')) };
      return r; });
    await page.screenshot({ path: join(OUT, `${touch ? 'gsm' : 'laptop'}-herhaling.png`) });
    check(`${L}: een herhaling heeft dezelfde volle kleur als een gewone taak, met de ↻ ervoor`, rk.gewoon !== 'weg' && rk.rep === rk.gewoon && rk.repPaars === rk.paars && rk.paars !== rk.gewoon && rk.pijl, JSON.stringify(rk));
    await page.evaluate(() => { for (const n of ['RT poetsvrouw', 'RT yoga', 'RT gewoon', 'RT gewoon paars']) taskCol.doc(tasks.find((t) => t.name === n).id).delete(); plSel = plDay = today(); setMode('cal'); }); await page.waitForTimeout(300);
    await tap(page, touch, '#btnSearch'); await page.fill('#zkInp', 'wanneer heb ik de filter laatst vervangen?'); await page.waitForTimeout(150); const z1 = await page.locator('#zkBody').innerText();
    check(`${L}: zoeken met een vraag vindt een opgeruimde taak, met hoe lang geleden`, /Klaar · 1/i.test(z1) && /RT filters vervangen/.test(z1) && /6 weken geleden · opgeruimd/.test(z1) && !/kopen/.test(z1), z1.replace(/\s+/g, ' '));
    await page.fill('#zkInp', 'filter'); await page.waitForTimeout(150); const z2 = (await page.locator('#zkBody').innerText()).replace(/\s+/g, ' '); await page.screenshot({ path: join(OUT, `${touch ? 'gsm' : 'laptop'}-zoeken.png`) });
    await tap(page, touch, '#zkBody button'); await page.waitForTimeout(500); const zt = await page.evaluate(() => [$('searchDlg').hidden, document.querySelector('#sheet textarea')?.value]);
    check(`${L}: zoeken toont wat nog te doen is én wat klaar is, en een tik opent de taak`, /Te doen · 1 RT nieuwe filter kopen .*Klaar · 1 RT filters vervangen/i.test(z2) && zt[0] === true && zt[1] === 'RT nieuwe filter kopen', `${z2} → ${zt}`);
    check(`${L}: geen zijwaarts scrollen en geen JavaScript-fouten`, (await noSideScroll(page)) && errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // lists-v141: de reservekopie bevat alles behalve de geheime agenda-adressen, en Papieren rekent de garantie zelf uit.
  for (const [L, vp, touch] of [['Reservekopie en garantie gsm', { width: 390, height: 844 }, true], ['Reservekopie en garantie laptop', { width: 1440, height: 900 }, false]]) {
    const { ctx, page, errors } = await open(L, vp, touch, touch ? 'light' : 'dark'); page.setDefaultTimeout(6000);
    await tap(page, touch, '#tabDocs'); await page.fill('#inDoc', 'Garantie RT oven'); await page.press('#inDoc', 'Enter'); await page.waitForTimeout(700);
    const G = async () => { const d = (await db(page, 'lists_docs')).find((x) => x.name === 'Garantie RT oven'); return `${d?.begins} ${d?.ends}`; }, V = (f) => page.locator(`#hvSheetBody [data-f="${f}"]`), vul = async (f, v) => { await V(f).fill(v); await page.waitForTimeout(900); };
    const nu = await page.evaluate(() => `${today()} ${docAddM(today(), 24)}`), g1 = await G(); await page.screenshot({ path: join(OUT, `${touch ? 'gsm' : 'laptop'}-garantie.png`) }); await vul('begins', '2026-03-05'); const g2 = await G(); await vul('ends', '2031-03-05'); await vul('begins', '2026-04-05'); const g3 = await G();
    check(`${L}: garantie loopt vanzelf tot twee jaar na de aankoop, je eigen einddatum blijft staan`, g1 === nu && g2 === '2026-03-05 2028-03-05' && g3 === '2026-04-05 2031-03-05', `${g1} → ${g2} → ${g3}`);
    await tap(page, touch, '#hvSheetBody [data-f="party"]'); await page.keyboard.type('Winkel'); if (touch) await V('ref').tap(); else await page.keyboard.press('Tab'); await page.keyboard.type('SN7'); // vlot na elkaar, zonder wachten
    if (!touch) { await V('begins').click({ position: { x: 14, y: 20 } }); await page.keyboard.type('05062026', { delay: 20 }); await V('ref').click(); } // mm/dd/jjjj: Playwright staat op en-US
    await page.waitForTimeout(900); const d1 = (await db(page, 'lists_docs')).find((x) => x.name === 'Garantie RT oven');
    check(`${L}: vlot van veld naar veld${touch ? '' : ', en een datum typen,'} bewaart alles`, `${d1.party} ${d1.ref} ${d1.begins}` === `Winkel SN7 ${touch ? '2026-04-05' : '2026-05-06'}`, `${d1.party} ${d1.ref} ${d1.begins}`);
    await page.keyboard.press('Escape'); await page.waitForTimeout(500);
    await page.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 40; window.__t.files['u1/rt/foto.jpg'] = c.toDataURL('image/jpeg'); feedCol.add({ name: 'Privé', url: 'https://calendar.google.com/calendar/ical/geheim-rt/basic.ics', color: '#5B8DEF', enabled: false, sortOrder: 0, created: Date.now() });
      docCol.add({ name: 'RT bon', kind: 'garantie', files: [{ id: 'f1', name: 'bon.jpg', path: 'u1/rt/foto.jpg', type: 'image/jpeg', size: 800, at: 1 }], notes: null, created: Date.now() }); }); await page.waitForTimeout(400);
    await tap(page, touch, '#btnMenu'); await tap(page, touch, '#mnBackup'); await page.waitForFunction(() => !$('bkSave').disabled); await page.screenshot({ path: join(OUT, `${touch ? 'gsm' : 'laptop'}-reservekopie.png`) });
    const [dl] = await Promise.all([page.waitForEvent('download'), tap(page, touch, '#bkSave')]), html = readFileSync(await dl.path(), 'utf8'), kopie = JSON.parse(/id="ordo-gegevens">([^]*?)<\/script>/.exec(html)[1]).tabellen;
    const tel = await page.evaluate(() => Object.fromEntries(Object.entries(window.__t.db).map(([k, v]) => [k, v.length]))), gelijk = ['lists_tasks', 'lists_items', 'lists_house', 'lists_docs', 'lists_calendar_feeds'].every((t) => kopie[t].length === tel[t]);
    check(`${L}: reservekopie heeft elke rij en de foto, zonder het geheime adres van de agenda`, /^Ordo-reservekopie-\d{4}-\d\d-\d\d\.html$/.test(dl.suggestedFilename()) && gelijk && tel.lists_docs >= 2 && html.includes('data:image/jpeg;base64,') && !/geheim-rt|calendar\.google/.test(html), `${dl.suggestedFilename()} ${Math.round(html.length / 1000)} kB`);
    check(`${L}: geen zijwaarts scrollen en geen JavaScript-fouten`, (await noSideScroll(page)) && errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
  }
  // lists-v141: pijltjes op de laptop (elke klik telt, ook als er net iets binnenkomt) en vlot werken in het blad van een klus.
  {
    const L = 'Pijltjes laptop', { ctx, page, errors } = await open(L, { width: 1440, height: 900 }, false, 'dark'), uit = [];
    for (const m of ['cal', 'tasks']) {
      await page.evaluate((m) => setMode(m), m); await page.waitForTimeout(500);
      const week = () => page.evaluate(() => { const [sc, step] = scroller(); return Math.round(sc.scrollLeft / step - dayIdx(mondayOf(today()))) / 7; });
      const klik = async (ids, sync) => { await page.evaluate(async ([ids, sync]) => { for (const id of ids) { $(id).click(); await new Promise((r) => setTimeout(r, 120)); } if (sync) { taskCol.add({ name: 'RT sync', later: true, subtasks: [], created: Date.now() }); } }, [ids, sync]); await page.waitForTimeout(1700); return week(); };
      uit.push([await klik(['plNext', 'plNext', 'plNext']), await klik(['plPrev', 'plPrev']), await klik(['plNext'], true)].join(' '));
    }
    check(`${L}: drie keer snel › is drie weken, en een sync onderweg houdt het niet tegen`, uit.every((x) => x === '3 1 2'), uit.join(' | '));
    check(`${L}: geen JavaScript-fouten`, errors.length === 0, errors.slice(0, 3).join(' | ')); await ctx.close();
  }
  // Trainingen (lists-v144): voorstel rond je diensten, "Hoe gaat het?" op je training van vandaag, en een training die schuift als er een dienst op komt.
  for (const [L, vp, touch] of [['Trainingen gsm', { width: 390, height: 844 }, true], ['Trainingen laptop', { width: 1440, height: 900 }, false]]) {
    const { ctx, page, errors } = await open(L, vp, touch, 'dark', '2027-01-03T09:00:00'); // een zondag
    const wait = (ms) => page.waitForTimeout(ms), rows = async () => (await db(page, 'lists_tasks')), plek = async (n) => { const t = (await rows()).find((x) => x.name === n); return `${t.day} ${(t.start_time || '').slice(0, 5)}`; };
    const add = (l) => page.evaluate((l) => { for (const [name, day, startTime, minutes, o] of l) taskCol.add({ name, day, startTime, minutes, later: false, done: false, archived: false, subtasks: [], sortOrder: 1, created: Date.now(), ...o }); }, l);
    check(`${L}: zonder templates in Athanor geen knop Trainingen inplannen`, await page.evaluate(() => $('mnTrain').hidden));
    await page.evaluate(async () => { window.__t.db.workout_templates = [{ id: 'tpl-u', name: 'Upper', deleted_at: null }, { id: 'tpl-r', name: 'Revalidatie', deleted_at: null }]; window.__t.db.workouts = [{ started_at: '2026-12-30T10:00:00Z', template_id: 'tpl-u', deleted_at: null }, { started_at: '2026-12-28T10:00:00Z', template_id: 'tpl-r', deleted_at: null }]; trAt = 0; await trLoad(); });
    await add([['Middagdienst', '2027-01-04', '15:00', 480], ['Nachtdienst', '2027-01-05', '22:00', 600], ['Ochtenddienst', '2027-01-08', '07:00', 480]]); await wait(300);
    await page.evaluate(() => { openTraining(); trPlan.weeks = 2; trBuild(); }); await wait(200); await page.screenshot({ path: join(OUT, `${touch ? 'gsm' : 'laptop'}-trainingen.png`) });
    const voorstel = await page.evaluate(() => trPlan.rows.slice(0, 3).map((r) => `${r.day.slice(8)} ${r.start} ${r.template}`).join(', '));
    check(`${L}: voorstel op ma, wo en vr, rond je diensten`, voorstel === '04 10:00 tpl-r, 06 16:00 tpl-u, 08 16:00 tpl-r', voorstel);
    const nacht = await page.evaluate(() => { const af = { id: 'x', name: 'x', day: '2027-01-06', startTime: '16:00', minutes: 300 }; tasks.push(af); const uur = hm(trSlot('2027-01-06').start); tasks.splice(tasks.indexOf(af), 1);
      return [uur, trHits({ id: 'y', day: '2027-01-06', startTime: '11:00', minutes: 90 }), trHits({ id: 'y', day: '2027-01-06', startTime: '09:30', minutes: 90 })].join(' '); });
    check(`${L}: na een nacht slapen tot 10:00, trainen kan vanaf 11:00`, nacht === '14:15 false true', nacht);
    await tap(page, touch, '#trGo'); await wait(500); const n1 = (await rows()).filter((t) => t.training).length; await tap(page, touch, '#btnUndo'); await wait(500);
    check(`${L}: trainingen in de agenda zetten en ongedaan maken`, n1 === 6 && !(await rows()).some((t) => t.training), `${n1}`);
    await add([['RT GYM', '2027-01-03', '13:00', 90, { training: { template: 'tpl-u' } }]]); await wait(300);
    await page.evaluate(() => openSheet(tasks.find((t) => t.name === 'RT GYM'))); await wait(500); const knop = (n) => page.locator('#sheet').getByRole('button', { name: n, exact: true }).click({ timeout: 4000 });
    await knop('Pijn'); await knop('Knie of benen'); await wait(200); const pijn = (await rows()).find((t) => t.name === 'RT GYM').training;
    await knop('Geen tijd'); await knop('Kort, 45 min'); await wait(1500); const kort = (await rows()).find((t) => t.name === 'RT GYM').minutes; await knop('Goed'); await wait(1500); const goed = (await rows()).find((t) => t.name === 'RT GYM');
    check(`${L}: Pijn, Geen tijd en Goed worden bewaard, en Goed zet de duur terug`, pijn.check === 'pijn' && pijn.pain === 'benen' && kort === 45 && goed.minutes === 90 && goed.training.check === 'goed', JSON.stringify([pijn, kort, goed.minutes]));
    await page.evaluate(() => closeSheet(true)); await wait(300); await page.evaluate(() => say(''));
    await add([['RT A', '2027-01-20', '16:00', 90, { training: { template: 'tpl-u' } }], ['RT B', '2027-01-22', '10:30', 90, { training: { template: 'tpl-u' } }], ['GYM: met Dylan', '2027-01-20', '18:00', 60]]); await wait(300);
    await add([['Middagdienst', '2027-01-20', '15:00', 480], ['Ochtenddienst', '2027-01-22', '07:00', 780]]); await wait(2000);
    const na = [await plek('RT A'), await plek('RT B'), await plek('GYM: met Dylan')].join(', ');
    check(`${L}: dienst op een training: zelfde dag, anders de volgende vrije dag; een gewone afspraak blijft`, na === '2027-01-20 10:00, 2027-01-23 10:30, 2027-01-20 18:00', na);
    await tap(page, touch, '#btnUndo'); await wait(5500); const terug = [await plek('RT A'), await plek('RT B')].join(', ');
    check(`${L}: ongedaan maken, en daarna blijft ze met rust`, terug === '2027-01-20 16:00, 2027-01-22 10:30', terug);
    // Wekelijks en zelf ingetypt (24/12): de komende keren schuiven in beeld, de eerstvolgende wordt een losse taak en de reeks loopt door op haar gewone uur
    await add([['GYM: RT week', '2027-02-09', '11:00', 90, { repeat: 'week' }], ['Ochtenddienst', '2027-02-16', '07:00', 480]]); await wait(300);
    const week = () => page.evaluate(() => ['2027-02-09', '2027-02-16', '2027-02-23'].map((k) => [...tasks.filter((t) => t.day === k), ...repOn(k)].filter((t) => t.name === 'GYM: RT week').map((t) => `${t.startTime}${t.repeat ? '*' : ''}`).join('+')).join(' '));
    const w1 = await week(); await add([['Ochtenddienst', '2027-02-09', '07:00', 480]]); await wait(2000); const w2 = await week();
    await tap(page, touch, '#btnUndo'); await wait(600); const w3 = await week(), n3 = (await rows()).filter((t) => t.name === 'GYM: RT week').length;
    check(`${L}: een wekelijkse training schuift alleen op de dag dat je werkt, ook terug te zetten`, w1 === '11:00* 16:00* 11:00*' && w2 === '16:00 16:00 11:00*' && w3 === '11:00* 16:00* 11:00*' && n3 === 1, `${w1} | ${w2} | ${w3} | ${n3}`);
    // Eén komende keer verwijderen (lists-v147): alleen de dag waarop je tikt, ook als de eerstvolgende keer intussen op een dienst valt
    await page.evaluate(() => { say(''); const t = tasks.find((x) => x.name === 'GYM: RT week'); taskCol.doc(t.id).delete(); for (const x of tasks.filter((x) => x.day === '2027-02-09')) taskCol.doc(x.id).delete(); });
    await add([['GYM: RT week', '2027-02-09', '11:00', 90, { repeat: 'week' }]]); await wait(300);
    const kies = async (k, ms = 0) => { await page.evaluate((k) => { say(''); openSheet([...tasks.filter((t) => t.day === k), ...repOn(k)].find((t) => t.name === 'GYM: RT week')); }, k); await wait(500); await knop('Verwijderen'); await wait(200 + ms); await page.locator('#gRecur').getByRole('button', { name: 'Doorgaan' }).click(); await wait(400); };
    await kies('2027-02-23'); const v1 = await week(), v1b = await page.evaluate(() => repOn('2027-03-02').some((t) => t.name === 'GYM: RT week')); await tap(page, touch, '#btnUndo'); await wait(400); const v2 = await week();
    check(`${L}: één komende keer verwijderen laat de rest staan, ook terug te zetten`, v1 === '11:00* 16:00* ' && v1b && v2 === '11:00* 16:00* 11:00*', `${v1}| ${v1b} | ${v2}`);
    await kies('2027-02-23'); await kies('2027-02-09'); await kies('2027-02-16', 2500); await wait(2500);
    const v3 = await page.evaluate(() => tasks.filter((t) => t.name === 'GYM: RT week').map((t) => `${t.day} ${t.startTime} ${t.repeat}`).join(', '));
    check(`${L}: snel na elkaar verwijderen maakt geen tweede reeks, en een overgeslagen dag blijft weg`, v3 === '2027-03-02 11:00 week', v3);
    // Een komende keer (↻) en de eerstvolgende verslepen (lists-v148): alleen die dag verandert. Op de gsm eerst lang indrukken.
    await page.evaluate(() => { say(''); for (const x of tasks.filter((x) => !x.done)) taskCol.doc(x.id).delete(); }); await wait(300); await page.evaluate(() => say(''));
    await add([['GYM: RT sleep', '2027-01-03', '11:00', 90, { repeat: 'week' }], ['Ochtenddienst', '2027-01-10', '15:30', 480]]); await wait(300);
    const cdp = touch ? await ctx.newCDPSession(page) : null;
    const sleep = async (k, sel) => {
      await page.evaluate((k) => { say(''); setMode('cal'); goDay(k); }, k); await wait(1200);
      await page.evaluate(([k, sel]) => document.querySelector(`.tl-col[data-day="${k}"] ${sel}`)?.scrollIntoView({ block: 'center', inline: 'center' }), [k, sel]); await wait(500);
      const bb = await page.locator(`.tl-col[data-day="${k}"] ${sel}`).first().boundingBox(), x = bb.x + bb.width / 2, y = bb.y + 12, dy = 2 * await page.evaluate(() => HPX);
      if (touch) { const tp = (type, yy) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: yy }] }); await tp('touchStart', y); await wait(600); for (let i = 1; i <= 8; i++) { await tp('touchMove', y + dy * i / 8); await wait(20); } await tp('touchEnd'); }
      else { await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x, y + dy, { steps: 8 }); await page.mouse.up(); }
      await wait(500);
    };
    const stand = () => page.evaluate(() => ['2027-01-03', '2027-01-10', '2027-01-17'].map((k) => [...tasks.filter((t) => t.day === k), ...repOn(k)].filter((t) => t.name === 'GYM: RT sleep').map((t) => `${t.startTime}${t.repeat ? '*' : ''}`).join('+')).join(' '));
    await sleep('2027-01-17', '.tl-block[data-rep]'); const s1 = await stand(); await tap(page, touch, '#btnUndo'); await wait(400); const s2 = await stand();
    check(`${L}: een komende training (↻) verslepen verandert alleen die dag, ook terug te zetten`, s1 === '11:00* 11:00* 13:00' && s2 === '11:00* 11:00* 11:00*', `${s1} | ${s2}`);
    await sleep('2027-01-03', '.tl-block[data-id]'); const s3 = await stand();
    check(`${L}: de training van vandaag verslepen laat de volgende weken op hun gewone uur`, s3 === '13:00 11:00* 11:00*', s3);
    await page.evaluate(() => { say(''); const t = tasks.find((x) => x.name === 'GYM: RT sleep' && x.repeat); taskCol.doc(t.id).update({ day: '2026-12-27' }); }); await wait(2000);
    const s4 = await page.evaluate(() => tasks.filter((t) => t.name === 'GYM: RT sleep' && t.repeat).map((t) => `${t.day} ${t.startTime}`).join());
    check(`${L}: vorige week niet afgevinkt, dan is die van vandaag toch een echte training`, s4 === '2027-01-03 11:00', s4);
    check(`${L}: geen JavaScript-fouten`, errors.length === 0, errors.slice(0, 3).join(' | ')); await ctx.close();
  }
  for (const [L, vp, touch] of [['Klusblad gsm', { width: 390, height: 844 }, true], ['Klusblad laptop', { width: 1440, height: 900 }, false]]) {
    const { ctx, page, errors } = await open(L, vp, touch, 'dark');
    await page.evaluate(() => { houseCol.add({ name: 'RT goot', kind: 'onderhoud', yearly: false, done: false, notes: null, subtasks: [], sortOrder: 1, created: Date.now() }); $('tabHouse').click(); }); await page.waitForTimeout(400); await page.evaluate(() => openHvSheet(houses[0].id)); await page.waitForTimeout(400);
    const typ = async (t) => { await page.locator('#hv-sname').evaluate((e) => { e.focus(); e.setSelectionRange(e.value.length, e.value.length); }); await page.keyboard.type(t); }, K = async () => (await db(page, 'lists_house'))[0];
    await typ(' vegen'); await tap(page, touch, '#hv-saddsub'); await page.keyboard.type('Ladder'); await page.keyboard.press('Enter'); await page.waitForTimeout(400);
    await typ(' en dak'); await tap(page, touch, '#hvSheetBody .hv-yr'); await page.waitForTimeout(400); const k = await K();
    check(`${L}: na de naam meteen een subtaak typen of op Jaarlijks tikken werkt`, k.name === 'RT goot vegen en dak' && k.yearly === true && k.subtasks.map((s) => s.name).join() === 'Ladder', `${k.name} | ${k.yearly} | ${k.subtasks.map((s) => s.name)}`);
    await page.focus('#hv-saddsub'); await page.evaluate(() => { const h = window.__t.db.lists_house[0]; h.notes = 'van het andere toestel'; h.updated_at = new Date().toISOString(); return houseCol.load(); }); await page.waitForTimeout(300); await page.keyboard.press('Escape'); await page.waitForTimeout(500);
    check(`${L}: sluiten zet niets terug wat je andere toestel aanpaste`, (await K()).notes === 'van het andere toestel', `${(await K()).notes}`);
    check(`${L}: geen JavaScript-fouten`, errors.length === 0, errors.slice(0, 3).join(' | ')); await ctx.close();
  }
  // Overzicht (lists-v149): de eerste keer opent Ordo hier. Toevoegen, afvinken, een andere dag, het taakblad, en onthouden welke weergave je koos.
  for (const [L, vp, touch, theme] of [['Overzicht gsm', { width: 390, height: 844 }, true, 'dark'], ['Overzicht laptop', { width: 1440, height: 900 }, false, 'light']]) {
    const { ctx, page, errors } = await open(L, vp, touch, theme, undefined, null);
    const T = async (n) => (await db(page, 'lists_tasks')).find((t) => t.name === n), dag = page.locator('.hm-k.dag'), strook = page.locator('#hmDays button');
    check(`${L}: opent de eerste keer op Overzicht`, await page.locator('#hmHello').isVisible() && !(await page.locator('#plBoard').isVisible()));
    const voeg = async (s) => { await page.fill('#hmIn', s); await tap(page, touch, '#hmForm button'); await page.waitForTimeout(400); };
    await voeg('RT overzicht om 15u 30 min');
    const a = await T('RT overzicht'), vandaag = await page.evaluate(() => today());
    check(`${L}: taak toevoegen met uur en duur`, a?.day === vandaag && a.start_time?.startsWith('15:00') && a.minutes === 30 && /RT overzicht/.test(await dag.textContent()), JSON.stringify(a && [a.day, a.start_time, a.minutes]));
    const rij = dag.locator('.hm-r', { hasText: 'RT overzicht' }), vink = async () => { touch ? await rij.locator('.vk').tap() : await rij.locator('.vk').click(); await page.waitForTimeout(500); };
    await vink(); const af = (await T('RT overzicht')).done; await vink();
    check(`${L}: afvinken en terug openzetten`, af === true && (await T('RT overzicht')).done === false);
    touch ? await rij.locator('.nm').tap() : await rij.locator('.nm').click(); await page.waitForTimeout(500);
    check(`${L}: tik op de naam opent het taakblad`, await page.locator('.sh-done').first().isVisible());
    await page.keyboard.press('Escape'); await page.waitForTimeout(500);
    touch ? await strook.nth(1).tap() : await strook.nth(1).click(); await page.waitForTimeout(300); await voeg('RT morgen');
    check(`${L}: een andere dag in de strook, nieuwe taak komt op die dag`, (await T('RT morgen'))?.day === await page.evaluate(() => addDays(today(), 1)) && /RT morgen/.test(await dag.textContent()));
    if (!touch) {
      const rechts = page.locator('.hm-page > .pl-side'); await page.click('#plSideToggle'); await page.waitForTimeout(500);
      const open1 = await rechts.isVisible(); await page.click('#plSideToggle'); await page.waitForTimeout(500);
      check(`${L}: tijdlijn rechts schuift open en dicht`, open1 && (await rechts.count()) === 0);
    }
    const goed = await noSideScroll(page);
    await page.click('#tabList'); await page.waitForTimeout(700); await page.click('#tabTask'); await page.waitForTimeout(700);
    check(`${L}: na een ander tabblad staat Overzicht er terug`, await page.locator('#hmHello').isVisible());
    await tap(page, touch, '#plModeTasks'); await page.waitForTimeout(400); await page.reload(); await page.waitForTimeout(900);
    check(`${L}: Ordo onthoudt je weergave`, await page.evaluate(() => plMode) === 'tasks');
    check(`${L}: geen zijwaarts scrollen en geen JavaScript-fouten`, goed && errors.length === 0, errors.slice(0, 3).join(' | ')); await ctx.close();
  }
  // lists-v149: op een liggende gsm en in een laag laptopvenster liggen de kaarten en de strook met dagen niet over elkaar.
  for (const [L, vp, touch] of [['Overzicht gsm liggend', { width: 852, height: 393 }, true], ['Overzicht laag venster', { width: 1280, height: 600 }, false]]) {
    const { ctx, page, errors } = await open(L, vp, touch, 'dark', undefined, null);
    await page.evaluate(() => { for (let i = 8; i < 17; i++) addTask(today(), 'RT vol om ' + i + 'u'); }); await page.waitForTimeout(500);
    const r = await page.evaluate(() => { const f = (s) => document.querySelector(s).getBoundingClientRect(); return [f('#hmForm').bottom, f('.hm-k.dag').top, f('.hm-k.dag').bottom, f('#hmDays').top].map(Math.round); });
    check(`${L}: niets ligt over elkaar`, r[0] <= r[1] && r[2] <= r[3] && errors.length === 0, r.join(' '));
    await ctx.close();
  }
  // lists-v149: in een smal laptopvenster is er plaats voor de Brain dump of het paneel rechts, niet voor allebei.
  {
    const L = 'Panelen 1000 breed', { ctx, page, errors } = await open(L, { width: 1000, height: 800 }, false, 'dark');
    const staat = () => page.evaluate(() => [!!document.querySelector('#plBoard > .pl-col.dump'), !!document.querySelector('#plBoard > .pl-side')].join());
    const a = await staat(); await page.click('#plDumpToggle'); await page.waitForTimeout(1000); const b = await staat(); await page.click('#plSideToggle'); await page.waitForTimeout(1000); const c = await staat();
    check(`${L}: het ene paneel sluit als het andere opent`, a === 'false,true' && b === 'true,false' && c === 'false,true', [a, b, c].join(' | '));
    check(`${L}: geen JavaScript-fouten`, errors.length === 0, errors.slice(0, 3).join(' | ')); await ctx.close();
  }
  // lists-v151: Samen plannen. Twee accounts in één huishouden (stub2): elkaars agenda zien, eigen kleur, alleen kijken, verbergen en stoppen.
  for (const [L, vp, touch] of [['Samen plannen gsm', { width: 390, height: 844 }, true], ['Samen plannen laptop', { width: 1440, height: 900 }, false]]) {
    console.log(`\n${L}`);
    const ctx = await browser.newContext({ viewport: vp, hasTouch: touch, isMobile: touch, colorScheme: 'dark' }), errors = [];
    await ctx.addInitScript(() => { try { localStorage.setItem('lists-swipe-tip', '1'); if (!localStorage.getItem('lists-pl-view')) localStorage.setItem('lists-pl-view', 'cal'); const d = new Date(); if (d.getHours() < 5) d.setDate(d.getDate() - 1); localStorage.setItem('mo-splash-ordo', d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate()); } catch (e) {} });
    const wie = async (mail) => { const page = await ctx.newPage(); page.on('pageerror', (e) => errors.push(e.message)); await page.goto(URL.replace(/\/stub$/, '/stub2'));
      await page.fill('#inEmail', mail); await page.fill('#inPassword', 'goed'); await page.click('#btnLogin'); await page.waitForTimeout(900); return page; };
    const b = await wie('bram@voorbeeld.be'), s = await wie('sofie@voorbeeld.be'), wacht = (n) => b.waitForTimeout(n);
    const rij = (mail) => b.evaluate((m) => { const d = JSON.parse(localStorage.getItem('stub2-db')); return (d.lists_agendas || []).find((r) => r.id === d.users[m]); }, mail);
    const maak = (page, l) => page.evaluate((l) => { for (const [name, uur, o] of l) taskCol.add({ name, day: today(), startTime: uur, minutes: 60, later: false, done: false, archived: false, subtasks: [], sortOrder: 1, created: Date.now(), ...o }); }, l);
    await b.evaluate(() => sb.rpc('lists_invite', { p_email: 'sofie@voorbeeld.be' })); await s.evaluate(async () => { await loadShare(); await shareCall('lists_accept_invite', { p_id: share.received[0].id }, 'ok'); }); await b.evaluate(() => loadShare());
    await maak(b, [['RT tandarts', '10:00', { notes: 'geheime notitie' }], ['RT wassen', '13:00', { repeat: 'week', label: 'groen' }], ['RT zonder uur', null]]); await b.evaluate(() => addTask('dump', 'RT losse gedachte')); await wacht(5000);
    check(`${L}: niets gaat naar de ander zolang je het niet aanzet`, !(await rij('bram@voorbeeld.be')) && !/RT tandarts/.test(await s.locator('#plBoard').textContent()));
    // zoals een mens: via het menu het venster openen, de schakelaar en een kleur kiezen
    const zet = async (page, kleur) => { await page.bringToFront(); await tap(page, touch, '#btnMenu'); await page.waitForTimeout(250); await tap(page, touch, '#mnSamen'); await page.waitForTimeout(400); await tap(page, touch, '#agBody .g-switch >> nth=0'); await page.waitForTimeout(400);
      await tap(page, touch, `#agBody .kl-dot[aria-label="Kleur: ${kleur}"]`); await page.waitForTimeout(400); };
    await zet(b, 'blauw'); await b.fill('#agBody input', 'Bram'); await b.keyboard.press('Enter'); await wacht(500); await tap(b, touch, '#agClose'); await wacht(4800);
    await zet(s, 'roze'); await s.fill('#agBody input', 'Sofie'); await s.keyboard.press('Enter'); await wacht(500);
    check(`${L}: venster past op het scherm`, await noSideScroll(s) && await s.evaluate(() => [...document.querySelectorAll('#agBody *')].every((x) => x.getBoundingClientRect().right <= innerWidth)));
    await tap(s, touch, '#agClose'); await maak(s, [['RT kapper', '10:30']]); await wacht(5200);
    const r = await rij('bram@voorbeeld.be'), txt = JSON.stringify(r);
    check(`${L}: naam, kleur en afspraken bewaard, zonder notities en Brain dump`, r.shared && r.name === 'Bram' && r.color === 'blauw' && /RT tandarts/.test(txt) && !/geheime|losse gedachte/.test(txt), txt.slice(0, 200));
    check(`${L}: de herhaling gaat vooruit mee`, r.events.filter((e) => e[3] === 'RT wassen').length > 10);
    const blok = (page, n) => page.locator('.tl-block.ag-block', { hasText: n }).first();
    check(`${L}: elk ziet de agenda van de ander`, await blok(b, 'RT kapper').count() === 1 && await blok(s, 'RT tandarts').count() === 1 && /RT zonder uur/.test(await s.locator('#plBoard').textContent()));
    if (!touch) check(`${L}: in de week blijft je eigen blok het breedst, de ander staat ernaast`, await b.evaluate(() => { const f = (n) => [...document.querySelectorAll('.tl-block')].find((x) => x.textContent.includes(n)).getBoundingClientRect(), x = f('RT tandarts'), y = f('RT kapper'); return x.right <= y.left + 1 && x.width > 2 * y.width; }));
    check(`${L}: eigen kleur per persoon, gekozen taakkleur blijft`, await b.evaluate(() => { const c = (n) => [...document.querySelectorAll('.tl-block')].find((x) => x.textContent.includes(n)).style.getPropertyValue('--lc'); return [c('RT kapper'), c('RT tandarts')].join() === [KLEUREN.roze, KLEUREN.blauw].join(); }) && await blok(s, 'RT wassen').evaluate((x) => x.style.getPropertyValue('--lc') === KLEUREN.groen));
    await b.bringToFront(); await blok(b, 'RT kapper').scrollIntoViewIfNeeded(); touch ? await blok(b, 'RT kapper').tap() : await blok(b, 'RT kapper').click(); await wacht(300);
    check(`${L}: tikken toont van wie en wanneer, zonder knoppen om te wijzigen`, /Agenda van Sofie/.test(await b.locator('#ctxMenu').textContent()) && /10:30/.test(await b.locator('#ctxMenu').textContent()) && await b.locator('#ctxMenu button').count() === 0);
    await b.keyboard.press('Escape'); await wacht(200); await b.evaluate(() => closeCtx());
    for (const m of ['home', 'tasks']) { await b.evaluate((m) => { plDay = plSel = today(); setMode(m); }, m); await wacht(400); check(`${L}: ook in ${m === 'home' ? 'Overzicht' : 'Taken'}`, /RT kapper/.test(await b.locator(m === 'home' ? '.hm-k.dag' : '#plBoard').textContent()) && await noSideScroll(b)); }
    // Aantekening van Bjorn: ook met veel afspraken van de ander blijven je eigen taken bereikbaar, alles schuift samen onder de kop.
    await s.evaluate(() => { for (let i = 0; i < 12; i++) addTask(today(), 'RT druk ' + i); }); await wacht(6000);
    const meng = await b.evaluate((touch) => { setMode(touch ? 'tasks' : 'cal'); const c = document.querySelector((touch ? '#plBoard ' : '.pl-side ') + '.pl-col'), lijst = c.querySelector('.pl-body'), kop = c.querySelector('.pl-head').getBoundingClientRect(), eigen = c.querySelector('.card').getBoundingClientRect();
      const y0 = kop.top; lijst.scrollTop = 9999; const kaart = c.querySelector('.card').getBoundingClientRect(); return { samen: !!lijst.querySelector('.ag-list'), kopLeeg: !c.querySelector('.pl-head .g-list'), schuift: lijst.scrollTop > 0 && kaart.top < eigen.top, kopVast: c.querySelector('.pl-head').getBoundingClientRect().top === y0, eigenEerst: eigen.top < innerHeight }; }, touch);
    const kaart = await b.evaluate((touch) => { const c = document.querySelector((touch ? '#plBoard ' : '.pl-side ') + '.pl-col'), van = [...c.querySelectorAll('.ag-kaart')].find((x) => x.textContent.includes('RT kapper')), mij = c.querySelector('.card[data-id]'), st = (x) => { const g = getComputedStyle(x.querySelector('.nm')); return [g.fontSize, g.fontWeight, g.color, getComputedStyle(x).padding].join(); }; return [st(van) === st(mij), /10:30–11:30/.test(van.textContent), van.querySelector('.ag-wie').textContent === 'S', !van.querySelector('input')].join(); }, touch);
    check(`${L}: een taak van de ander ziet eruit zoals die van jou, met de letter in plaats van het vakje`, kaart === 'true,true,true,true', kaart);
    check(`${L}: agenda van de ander schuift mee met je eigen taken, de kop blijft staan`, Object.values(meng).every(Boolean), JSON.stringify(meng));
    // Aantekening 6 van Bjorn: op haar pagina haar taken met een vakje en zonder letter, die van jou met jouw letter.
    await s.evaluate(() => { taskCol.add({ name: 'RT planten', day: today(), startTime: '12:00', minutes: 60, repeat: 'week', later: false, done: false, archived: false, subtasks: [], sortOrder: 0, created: Date.now() }); }); await wacht(5000);
    await b.evaluate((touch) => { setMode(touch ? 'tasks' : 'cal'); agPick('ander'); }, touch); await wacht(300);
    const rol = await b.evaluate((touch) => { const c = document.querySelector((touch ? '#plBoard ' : '.pl-side ') + '.pl-col'), k = (n) => [...c.querySelectorAll('.card')].find((x) => x.textContent.includes(n)), z = k('RT kapper'), m = k('RT tandarts'); return [!!z.querySelector('.check'), !z.querySelector('.ag-wie'), !m.querySelector('.check'), m.querySelector('.ag-wie').textContent].join(); }, touch);
    check(`${L}: op de pagina van de ander: haar vakjes, en jouw taken met jouw letter`, rol === 'true,true,true,B', rol);
    if (!touch) check(`${L}: ook in de agenda: geen letter bij haar, wel bij jou`, await b.evaluate(() => { const f = (n) => [...document.querySelectorAll('.tl-block')].find((x) => x.textContent.includes(n)); return !f('RT kapper').querySelector('.ag-wie') && f('RT tandarts').querySelector('.ag-wie').textContent === 'B'; }));
    const taak = (n) => b.evaluate((n) => JSON.parse(localStorage.getItem('stub2-db')).lists_tasks.filter((t) => t.name === n), n), vak = (n) => b.locator('.ag-kaart', { hasText: n }).locator('.check').first(), tikVak = async (n) => { touch ? await vak(n).tap() : await vak(n).click(); await wacht(700); };
    await tikVak('RT kapper'); const kl = [(await taak('RT kapper'))[0].done, await s.evaluate(() => tasks.find((t) => t.name === 'RT kapper').done), await vak('RT kapper').isChecked()].join();
    // Bjorn 31/12: wat bij de ander klaar is, is ook op de tijdlijn doorstreept, op haar pagina en naast je eigen agenda (smal strookje: gewone streep)
    const streep = await b.evaluate(async (touch) => { const uit = []; setMode('cal'); for (const w of ['ander', 'ik']) { agPick(w); await new Promise((r) => setTimeout(r, 900));
      const st = (n) => { const x = [...document.querySelectorAll('.tl-block.ag-block')].find((y) => y.textContent.includes(n)); if (!x) return 'geen blok'; const g = getComputedStyle(x.querySelector('.nm')); return g.textDecorationLine === 'line-through' || (g.backgroundImage !== 'none' && g.backgroundSize.startsWith('100%')); }; uit.push(st('RT kapper'), st('RT planten')); }
      agPick('ander'); setMode(touch ? 'tasks' : 'cal'); return uit.join(); }, touch); await wacht(200);
    check(`${L}: klaar bij de ander is doorstreept op de tijdlijn, de rest niet`, streep === 'true,false,true,false', streep);
    await tikVak('RT kapper');
    check(`${L}: haar taak afvinken en terug openzetten, ze ziet het zelf ook`, kl === 'true,true,true' && !(await taak('RT kapper'))[0].done, kl);
    await tikVak('RT planten'); const p2 = await taak('RT planten'); await tap(b, touch, '#toast button'); await wacht(700); const p1 = await taak('RT planten');
    check(`${L}: een herhaling van haar afvinken zet de volgende keer klaar, Ongedaan maken haalt ze weg`, p2.length === 2 && p2.filter((t) => t.done && !t.repeat).length === 1 && p1.length === 1 && !p1[0].done && p1[0].repeat === 'week', JSON.stringify([p2, p1]).slice(0, 300));
    await b.evaluate(() => { setMode('home'); agPick('ander'); }); await wacht(300);
    check(`${L}: Overzicht: haar vakjes, jouw letter`, await b.evaluate(() => { const k = (n) => [...document.querySelectorAll('.hm-k.dag .hm-r')].find((x) => x.textContent.includes(n)); return !!k('RT kapper').querySelector('.vk') && k('RT tandarts').querySelector('.ag-wie').textContent === 'B' && !k('RT tandarts').querySelector('.vk'); }));
    if (touch) { // Bjorn 29/12: "teveel spatie van boven + niet alles is zichtbaar als ik doorscrol"
      const m = await b.evaluate(async () => { const $q = (q) => document.querySelector(q).getBoundingClientRect(), sc = document.querySelector('#scroller'); sc.scrollTop = 0; const w = $q('#plWie'), k = $q('.wrap > header .meta'), d = $q('#hmDate'), n = [...document.querySelectorAll('#plSamen button span')].every((x) => x.scrollWidth <= x.clientWidth); sc.scrollTop = 1e6; await new Promise((r) => setTimeout(r, 150)); const e = $q('.hm-k.dump').bottom <= $q('.tabs').top; sc.scrollTop = 0; return { rij: w.right <= k.left + 1 && Math.abs((w.top + w.bottom) - (k.top + k.bottom)) < 12, boven: w.bottom <= d.top, namen: n, einde: e }; });
      check(`${L}: Overzicht: namen naast de knoppen bovenaan, en doorscrollen tot de laatste regel`, m.rij && m.boven && m.namen && m.einde, JSON.stringify(m));
    }
    await s.evaluate(() => taskCol.doc(tasks.find((t) => t.name === 'RT planten').id).delete()); await b.evaluate(() => agPick('ik'));
    await s.evaluate(() => { for (const t of tasks.filter((x) => x.name.startsWith('RT druk'))) taskCol.doc(t.id).delete(); }); await b.evaluate(() => setMode('tasks')); await wacht(300);
    await s.evaluate(() => { const t = tasks.find((x) => x.name === 'RT kapper'); taskCol.doc(t.id).update({ startTime: '15:00' }); }); await wacht(5200);
    check(`${L}: verzet de ander iets, dan verschuift het bij jou`, await b.evaluate(() => agDay(today()).find((x) => x.name === 'RT kapper').s) === 900);
    await maak(b, [['RT KAPPER', '15:00']]); await wacht(500);
    check(`${L}: dezelfde afspraak bij allebei staat er één keer`, await b.evaluate(() => agDay(today()).length) === 0);
    await b.evaluate(() => taskCol.doc(tasks.find((t) => t.name === 'RT KAPPER').id).delete()); await wacht(300);
    const kies = async (v) => { await tap(b, touch, `#plSamen [data-v="${v}"]`); await wacht(300); return b.evaluate(() => { const t = document.querySelector('#plBoard').textContent; return [/RT tandarts/.test(t), /RT kapper/.test(t)].join(); }); };
    const letter = async () => { const n = await b.locator('#plErbij').textContent(); await tap(b, touch, '#plErbij'); await wacht(300); return n + await b.evaluate(() => { const t = document.querySelector('#plBoard').textContent; return [/RT tandarts/.test(t), /RT kapper/.test(t)].join(); }); };
    const k = [await kies('ik'), await letter(), await kies('ander'), await letter(), await kies('ik')].join(' ');
    check(`${L}: naam kiest wiens agenda, de letter zet de andere erbij of weg`, k === 'true,true Strue,false false,true Btrue,true true,true', k);
    // Bjorn 29/12: "taken en eventen in stephanie haar agenda kan zetten + dat zij dat ook in mijne kan"
    await letter(); await kies('ander'); const veld = b.locator('#plBoard [data-add]:not([data-add="dump"])').filter({ visible: true }), rijen = (n) => b.evaluate((n) => JSON.parse(localStorage.getItem('stub2-db')).lists_tasks.filter((t) => t.name === n), n);
    await b.evaluate(() => { setMode('tasks'); plSel = plDay = today(); renderTasks(); }); await wacht(300);
    const vd = b.locator(`#plBoard [data-add="${await b.evaluate(() => today())}"]`).first(), ph = await vd.getAttribute('placeholder'); await vd.fill('RT feest 19:00 2u'); await vd.press('Enter'); await wacht(900);
    const z1 = (await rijen('RT feest'))[0], [sId, bId] = [await s.evaluate(() => userId), await b.evaluate(() => userId)];
    check(`${L}: op de pagina van de ander toevoegen zet het in die agenda`, /voor /.test(ph) && z1?.user_id === sId && z1.added_by === bId && z1.start_time === '19:00:00' && z1.minutes === 120 && await b.evaluate(() => agWie) === 'ander' && /RT feest/.test(await b.locator('#plBoard').textContent()), JSON.stringify([ph, z1]));
    const van = await s.evaluate(() => { const t = tasks.find((x) => x.name === 'RT feest'); return t ? card(t, []).textContent + ' ' + t.addedBy + ' ' + agOthers.map((p) => p.id + p.name) : 'geen taak'; });
    check(`${L}: de ander ziet het als gewone taak, met van wie het komt`, /Van Bram/.test(van), van);
    await tap(b, touch, '#toast button'); await wacht(700); const z2 = (await rijen('RT feest')).length;
    await b.evaluate(() => { setMode('cal'); }); await wacht(300); await b.evaluate(() => { const k = today(), c = document.querySelector('.tl-col.today') || document.querySelector('.tl-col'); tlNew(c, c.dataset.day || c.dataset.key || k, 1260, 45); }); await b.keyboard.type('RT film'); await b.keyboard.press('Enter'); await wacht(900);
    const z3 = (await rijen('RT film'))[0]; check(`${L}: Ongedaan maken haalt het weer weg, en intikken op de tijdlijn werkt ook`, z2 === 0 && z3?.user_id === sId && z3.start_time === '21:00:00' && z3.minutes === 45, JSON.stringify([z2, z3]));
    const knoppen = await b.evaluate(() => { const l = agDay(today()), f = (n) => { agInfo(l.find((x) => x.name === n), 50, 200); return [...document.querySelectorAll('#ctxMenu button')].map((x) => x.textContent).join('|'); }; const a = f('RT kapper'), c = f('RT film'); [...document.querySelectorAll('#ctxMenu button')].at(-1).click(); return [a, c]; }); await wacht(700);
    check(`${L}: verwijderen kan alleen wat je er zelf in zette`, knoppen.join() === 'Klaar,Klaar|Verwijderen' && !(await rijen('RT film')).length, knoppen.join());
    await b.evaluate(() => { setMode('home'); plSel = today(); render(); }); await wacht(200); await b.fill('#hmIn', 'RT snel'); await b.press('#hmIn', 'Enter'); await wacht(900);
    check(`${L}: ook via Overzicht, en de Brain dump blijft van jezelf`, (await rijen('RT snel'))[0]?.user_id === sId && await b.evaluate(() => { addTask('dump', 'RT idee'); const t = tasks.find((x) => x.name === 'RT idee'); taskCol.doc(t.id).delete(); return t.later && agWie === 'ander'; }));
    await s.evaluate(() => { agPick('ander'); addTask(today(), 'RT omgekeerd'); }); const t0 = Date.now(); await b.waitForFunction(() => tasks.some((t) => t.name === 'RT omgekeerd'), null, { timeout: 8000 }).catch(() => 0); await s.waitForFunction(() => agDay(today()).some((x) => x.name === 'RT omgekeerd'), null, { timeout: 8000 }).catch(() => 0); const duur = Date.now() - t0; const z4 = (await rijen('RT omgekeerd'))[0];
    check(`${L}: omgekeerd werkt het ook`, z4?.user_id === bId && z4.added_by === sId && await b.evaluate(() => tasks.some((t) => t.name === 'RT omgekeerd')), JSON.stringify([z4, duur]).slice(0, 300));
    await s.evaluate(() => { agDrop(agDay(today()).find((x) => x.name === 'RT omgekeerd')); taskCol.doc(tasks.find((t) => t.name === 'RT snel').id).delete(); agPick('ik'); }); await wacht(700);
    await ctx.setOffline(true); const uit = await b.evaluate(() => [addTask(today(), 'RT zonder bereik'), agDay(today()).some((x) => x.name === 'RT zonder bereik')].join()); await ctx.setOffline(false);
    check(`${L}: zonder bereik wordt er niets half bewaard`, uit === 'false,false', uit);
    await b.evaluate((touch) => { agPick('ik'); setMode(touch ? 'tasks' : 'cal'); }, touch); await kies('ander');
    await letter();
    check(`${L}: de keuze staat boven de datum`, await b.evaluate((touch) => { const f = (q) => document.querySelector(q).getBoundingClientRect(), x = f('#plSamen'), d = f(touch ? '#plWeek' : '#plRange'); return x.height > 0 && x.bottom <= d.top + 1 && Math.abs(x.left - d.left) < 8; }, touch));
    await wacht(5000); const n0 = await b.evaluate(() => JSON.stringify(agSent)); await wacht(6000); check(`${L}: zonder wijziging wordt er niets opnieuw bewaard`, n0 === await b.evaluate(() => JSON.stringify(agSent)) && await b.evaluate(() => JSON.stringify(agMake()) === agSent));
    await b.evaluate(() => { sessionStorage.setItem('stub-offline', '1'); }); await b.reload(); await wacht(1000);
    check(`${L}: zonder bereik blijft de laatst bekende agenda staan`, await b.evaluate(() => agDay(today()).some((x) => x.name === 'RT kapper'))); await b.evaluate(() => sessionStorage.removeItem('stub-offline')); await b.reload(); await wacht(1200);
    await s.evaluate(() => agSave({ shared: false })); await wacht(800);
    check(`${L}: uitzetten haalt je agenda weg bij de ander`, await b.evaluate(() => agOthers.length) === 0 && (await rij('sofie@voorbeeld.be')).events.length === 0);
    await b.evaluate(() => shareCall('lists_leave', {}, 'weg')); await wacht(600); await s.evaluate(() => agLoad()); await wacht(400);
    check(`${L}: stoppen met delen, dan ziet niemand nog iets`, await s.evaluate(() => agOthers.length) === 0);
    check(`${L}: geen JavaScript-fouten`, errors.length === 0, errors.slice(0, 3).join(' | ')); await ctx.close();
  }
} catch (e) {
  check('rooktest liep vast', false, e.message.split('\n')[0]);
} finally {
  await browser.close();
  server.kill();
}

const bad = results.filter((r) => !r.ok);
console.log(`\n${results.length - bad.length}/${results.length} geslaagd.${bad.length ? ' NIET PUSHEN.' : ' Klaar om te pushen.'} Schermafbeeldingen: tests/rooktest-uit/`);
process.exit(bad.length ? 1 : 0);
