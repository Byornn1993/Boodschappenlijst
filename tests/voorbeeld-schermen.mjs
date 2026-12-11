// Schermafbeeldingen met voorbeelddata (licht thema, zoals op Bjorns iPhone), voor voor/na-vergelijkingen.
// Start: node tests/voorbeeld-schermen.mjs <uitmap> [licht|donker]   (standaard licht)
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require(join(process.env.HOME || '', '.npm-global/lib/node_modules/playwright'))); }
const here = dirname(fileURLToPath(import.meta.url));
const THEMA = process.argv[3] === 'donker' ? 'dark' : 'light';
const OUT = resolve(process.argv[2] || join(here, 'voorbeeld-uit')); mkdirSync(OUT, { recursive: true });
const server = spawn(process.execPath, [join(here, 'test-server.mjs')], { stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ok) => server.stdout.once('data', ok));

const d = (n) => { const x = new Date(); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
const id = (() => { let i = 0; return () => `00000000-0000-4000-8000-${String(++i).padStart(12, '0')}`; })();
const now = Date.now(), iso = (ms) => new Date(ms).toISOString();
const T = (name, o = {}) => ({ id: id(), user_id: 'u1', name, later: false, done: false, subtasks: [], created_at: iso(now - 9e6), updated_at: iso(now), ...o });
const tasks = [
  T('Wasmachine leegmaken', { day: d(0), start_time: '08:30', minutes: 15 }),
  T('Tandarts', { day: d(0), start_time: '10:00', minutes: 45, label: 'Afspraak' }),
  T('Boodschappen Delhaize', { day: d(0), start_time: '16:00', minutes: 60, link: 'list' }),
  T('Trainen met Dylan', { day: d(0), start_time: '18:30', minutes: 75 }),
  T('Facturen nakijken', { day: d(0), done: true, done_at: iso(now - 3e6) }),
  T('Verjaardagscadeau Glenn', { day: d(1), subtasks: [{ id: 'a', name: 'Idee kiezen', done: true }, { id: 'b', name: 'Bestellen', done: false }] }),
  T('Auto naar de garage', { day: d(1), start_time: '07:45', minutes: 30 }),
  T('Belastingbrief invullen', { day: d(2) }),
  T('Stéphanie ophalen', { day: d(2), start_time: '17:00', minutes: 20 }),
  T('Nieuwe hardloopschoenen', { later: true }),
  T('Foto’s roadtrip sorteren', { later: true }),
  T('Abonnement fitness opzeggen', { later: true }),
];
const I = (name, o = {}) => ({ id: id(), user_id: 'u1', name, standard: false, on_list: true, done: false, created_at: iso(now - 9e6), updated_at: iso(now), ...o });
const items = [I('Melk'), I('Bananen'), I('Kipfilet'), I('Rijst'), I('Tomaten'), I('Koffiebonen', { standard: true }), I('Wc-papier', { standard: true }), I('Brood', { done: true }), I('Yoghurt', { standard: true, on_list: false })];
const H = (name, o = {}) => ({ id: id(), user_id: 'u1', name, kind: 'onderhoud', yearly: false, done: false, subtasks: [], notes: null, created_at: iso(now - 9e6), updated_at: iso(now), ...o });
const house = [
  H('Kapstokjes', { notes: 'Zelfde kleur als de kranen.', subtasks: [{ id: 'k1', name: 'Badkamer', done: true }, { id: 'k2', name: 'Bureau kamer', done: false }, { id: 'k3', name: 'Gang', done: false }] }),
  H('Haakjes', { subtasks: [{ id: 'h1', name: 'Badkamer', done: false }, { id: 'h2', name: 'Gang', done: false }] }),
  H('Shelf achter de zetel', { kind: 'nieuw' }),
  H('Dressing', { kind: 'nieuw' }),
  H('Terras omheining', { kind: 'nieuw' }),
  H('Dakgoot kuisen', { yearly: true }),
  H('Lekkende kraan badkamer', { kind: 'herstelling', done: true, done_at: iso(now - 864e5) }),
];
const seed = JSON.stringify({ lists_tasks: tasks, lists_items: items, lists_house: house, lists_calendar_feeds: [] });

const browser = await chromium.launch();
async function shoot(name, viewport, touch, steps) {
  const ctx = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch, colorScheme: THEMA, deviceScaleFactor: 2 });
  await ctx.addInitScript((arg) => { const [s, t] = arg.split('\u0000'); try { if (!sessionStorage.getItem('stub-db')) sessionStorage.setItem('stub-db', s); localStorage.setItem('lists-theme', t); localStorage.setItem('mo-splash-ordo', 'x'); } catch (e) {} }, [seed, THEMA].join('\u0000'));
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('JS-FOUT', name, e.message));
  await page.goto('http://localhost:5181/stub');
  await page.fill('#inEmail', 'bjorn@voorbeeld.be'); await page.fill('#inPassword', 'goed'); await page.click('#btnLogin');
  await page.waitForSelector('#splash', { state: 'detached', timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(700);
  for (const [file, fn] of steps) { await fn(page); await page.waitForTimeout(2600); await page.screenshot({ path: join(OUT, file + '.png') }); }
  await ctx.close();
}
const tap = (sel) => async (p) => { await p.locator(sel).first().click(); };
await shoot('gsm', { width: 393, height: 852 }, true, [
  ['gsm-planner', tap('#tabTask')],
  ['gsm-boodschappen', tap('#tabList')],
  ['gsm-huisvader', tap('#tabHouse')],
  ['gsm-huisvader-blad', tap('#ulHouseOpen .hv-open')],
]);
await shoot('laptop', { width: 1440, height: 900 }, false, [
  ['laptop-planner', async (p) => { await p.click('#tabTask'); await p.mouse.move(760, 500); }],
  ['laptop-huisvader', async (p) => { await p.click('#tabHouse'); await p.mouse.move(760, 500); }],
]);
await browser.close(); server.kill();
console.log('klaar', OUT);
