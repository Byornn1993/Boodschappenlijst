// Rooktest vóór elke push (onderhoudsplan stap 3, 5/12/2026).
// Opent Ordo met de nagebootste database (tests/stub.js) op gsm staand, gsm liggend en laptop (donker + licht)
// en doet de dagelijkse handelingen: inloggen, alle tabbladen, taak toevoegen in de agenda en in Taken,
// afvinken en terug openzetten, boodschap toevoegen en afvinken, vast item, challenge, later kopen.
// Faalt bij een JavaScript-fout, een pagina die zijwaarts scrolt of een handeling die niet in de database komt.
//
// Starten (in de map B lists):  node tests/rooktest.mjs
// Nodig: Playwright met Chromium (npm i -g playwright && npx playwright install chromium).
// Schermafbeeldingen komen in tests/rooktest-uit/ (niet in git).
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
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

async function open(label, viewport, touch, theme) {
  const ctx = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch, colorScheme: theme === 'light' ? 'light' : 'dark' });
  // Opstartscherm: telkens de korte versie (sneller testen), thema vooraf gekozen.
  await ctx.addInitScript((t) => {
    try { localStorage.setItem('lists-theme', t); for (const k of ['mo-splash-ordo']) localStorage.setItem(k, 'rooktest'); } catch (e) {}
  }, theme);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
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
  for (const id of ['tabTask', 'tabList', 'tabStd', 'tabCh', 'tabBuy']) {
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

try {
  // ── Gsm staand: alle handelingen ──
  {
    const L = 'gsm staand 393×852', touch = true;
    const { ctx, page, errors } = await open(L, { width: 393, height: 852 }, touch, 'dark');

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

    // Vast, Challenges, Later kopen
    await tap(page, touch, '#tabStd'); await page.waitForTimeout(400);
    if (await page.locator('#inStd').isVisible()) {
      await addVia(page, '#inStd', 'Rooktest vast');
      check(`${L}: vast item toevoegen`, (await db(page, 'lists_items')).some((x) => x.name === 'Rooktest vast' && x.standard));
    }
    await tap(page, touch, '#tabCh'); await page.waitForTimeout(400);
    await addVia(page, '#inCh', 'Rooktest challenge');
    check(`${L}: challenge toevoegen`, (await db(page, 'lists_challenges')).some((x) => x.name === 'Rooktest challenge'));
    await tap(page, touch, '#tabBuy'); await page.waitForTimeout(400);
    await addVia(page, '#inBuy', 'Rooktest wens');
    check(`${L}: later kopen toevoegen`, (await db(page, 'lists_wishlist')).some((x) => x.name === 'Rooktest wens'));

    await tabs(page, L, touch, 'gsm-staand');
    check(`${L}: geen JavaScript-fouten`, errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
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
    const n = await page.evaluate(() => [...document.querySelectorAll('input[placeholder="+ Taak toevoegen"]')].findIndex((e) => { const r = e.getBoundingClientRect(); return r.width && r.left >= 0 && r.right <= innerWidth; }));
    await addVia(page, `input[placeholder="+ Taak toevoegen"] >> nth=${n}`, 'Rooktest dagtaak');
    const d = (await db(page, 'lists_tasks')).find((x) => x.name === 'Rooktest dagtaak');
    check(`${L}: taak op een dag toevoegen`, !!d && !!d.day);
    await tabs(page, L, touch, `laptop-${theme}`);
    check(`${L}: geen JavaScript-fouten`, errors.length === 0, errors.slice(0, 3).join(' | '));
    await ctx.close();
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
