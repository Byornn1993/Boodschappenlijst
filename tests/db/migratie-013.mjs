// Test van migratie 013 (Huisvader, Challenges en Later kopen weg) op PGlite. Start: node tests/db/migratie-013.mjs
import { readdirSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const { PGlite } = await import(process.env.PGLITE ? pathToFileURL(process.env.PGLITE).href : new URL('../../../Athanor app/node_modules/@electric-sql/pglite/dist/index.js', import.meta.url).href);
const dir = new URL('../../supabase/migrations/', import.meta.url);
const read = f => readFileSync(new URL(f, dir), 'utf8');
const B = 'b0000000-0000-4000-8000-00000000000b', S = 'c0000000-0000-4000-8000-00000000000c';
let fails = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FOUT ') + m); if (!c) fails++; };
const db = new PGlite();
await db.exec(`create schema auth; create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claims', true)::jsonb ->> 'sub', '')::uuid $$;
create role anon nologin; create role authenticated nologin;
grant usage on schema public to anon, authenticated; grant usage on schema auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated; create publication supabase_realtime;
insert into auth.users values ('${B}','b@test.nl'),('${S}','s@test.nl');`);
for (const f of readdirSync(dir).filter(f => f.endsWith('.sql') && f < '013').sort()) await db.exec(read(f));
const as = (uid, sql, p = []) => db.transaction(async tx => {
  await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: uid, role: 'authenticated' })]);
  await tx.exec('set local role authenticated'); return (await tx.query(sql, p)).rows; });
const n = async sql => (await db.query(sql)).rows[0].n;

await as(B, `insert into lists_items (name, on_list) values ('Bananen', true)`);
await as(B, `insert into lists_challenges (name) values ('30 dagen')`);
await as(B, `insert into lists_wishlist (name) values ('Boormachine')`);
await as(B, `insert into lists_tasks (name, link, day) values ('Gewone taak', null, '2026-12-08'), ('Winkelen', 'list', '2026-12-08'), ('Challenge', 'ch', '2026-12-08'), ('Kopen', 'buy', '2026-12-08')`);
const tasksBefore = await n(`select count(*)::int n from lists_tasks`), itemsBefore = await n(`select count(*)::int n from lists_items`);

await db.exec(read('013_huisvader.sql'));
ok(true, '013 loopt zonder fout');
ok(await n(`select count(*)::int n from lists_tasks`) === tasksBefore, 'alle taken blijven bestaan');
ok(await n(`select count(*)::int n from lists_items`) === itemsBefore, 'boodschappen blijven bestaan');
ok(await n(`select count(*)::int n from lists_tasks where link in ('ch','buy')`) === 0, 'koppeling naar Challenges/Later kopen weg');
ok(await n(`select count(*)::int n from lists_tasks where name = 'Winkelen' and link = 'list'`) === 1, 'koppeling naar Boodschappen blijft');
ok(await n(`select count(*)::int n from information_schema.tables where table_name in ('lists_challenges','lists_wishlist')`) === 0, 'oude tabellen gewist');
ok(await n(`select count(*)::int n from pg_publication_tables where tablename = 'lists_house'`) === 1, 'lists_house in Realtime');
ok(await n(`select count(*)::int n from pg_policies where tablename = 'lists_house'`) === 4, '4 policies op lists_house');

const moved = await as(B, `select name, kind from lists_house`);
ok(moved.length === 1 && moved[0].name === 'Boormachine' && moved[0].kind === 'nieuw', 'Later kopen (niet gekocht) overgezet naar Huisvader als nieuw');
await as(B, `insert into lists_house (name, kind, yearly) values ('Dakgoot kuisen', 'onderhoud', true), ('Kraan', 'herstelling', false)`);
const rows = await as(B, `select name, kind, yearly, done from lists_house where name <> 'Boormachine' order by name`);
ok(rows.length === 2 && rows[0].name === 'Dakgoot kuisen' && rows[0].yearly === true && rows[0].done === false, 'klussen opslaan en lezen');
const dflt = await as(B, `insert into lists_house (name) values ('Standaard') returning kind, yearly`);
ok(dflt[0].kind === 'onderhoud' && dflt[0].yearly === false, 'standaard: onderhoud, niet jaarlijks');
for (const [sql, m] of [[`insert into lists_house (name, kind) values ('X', 'andere')`, 'ongeldige soort geweigerd'],
  [`insert into lists_house (name) values ('')`, 'lege naam geweigerd'],
  [`insert into lists_tasks (name, link) values ('X', 'ch')`, 'oude koppeling ch geweigerd']]) {
  let err = null; try { await as(B, sql); } catch (e) { err = e; } ok(!!err, m);
}
await as(B, `insert into lists_tasks (name, link, day) values ('Kraan', 'house', '2026-12-12')`);
ok(await n(`select count(*)::int n from lists_tasks where link = 'house'`) === 1, 'taak koppelen aan Huisvader');
ok((await as(S, `select * from lists_house`)).length === 0, 'RLS: iemand anders ziet je klussen niet');
let err = null; try { await as(S, `insert into lists_house (user_id, name) values ('${B}', 'Inbreker')`); } catch (e) { err = e; }
ok(!!err, 'RLS: niet in andermans lijst schrijven');
ok((await as(S, `update lists_house set name = 'x' returning id`)).length === 0, 'RLS: niet andermans klus aanpassen');
console.log(fails ? `${fails} FOUT(EN)` : 'ALLES OK');
