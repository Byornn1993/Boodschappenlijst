// Test van migratie 015 (herhalen om de 10 dagen en om de 2 weken) op PGlite. Start: node tests/db/migratie-015.mjs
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
for (const f of readdirSync(dir).filter(f => f.endsWith('.sql') && f < '015').sort()) await db.exec(read(f));
const as = (uid, sql, p = []) => db.transaction(async tx => {
  await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: uid, role: 'authenticated' })]);
  await tx.exec('set local role authenticated'); return (await tx.query(sql, p)).rows; });
await as(B, `insert into lists_tasks (name, day, repeat) values ('Elke week', '2026-12-14', 'week'), ('Eenmalig', '2026-12-14', null)`);
const before = (await db.query(`select count(*)::int n from lists_tasks`)).rows[0].n;
await db.exec(read('015_om_de_twee_weken.sql'));
await db.exec(read('015_om_de_twee_weken.sql'));
ok(true, '015 loopt zonder fout, ook twee keer na elkaar');
ok((await db.query(`select count(*)::int n from lists_tasks`)).rows[0].n === before, 'alle taken blijven bestaan');
ok((await as(B, `select repeat from lists_tasks where name = 'Elke week'`))[0].repeat === 'week', 'bestaande herhaling onveranderd');
await as(B, `insert into lists_tasks (name, day, start_time, repeat) values ('Huisvuil en PMD buiten zetten', '2026-12-21', '20:00', 'biweek')`);
ok((await as(B, `select repeat from lists_tasks where repeat = 'biweek'`)).length === 1, 'om de 2 weken opslaan');
await as(B, `insert into lists_tasks (name, day, repeat) values ('Werkcyclus', '2027-01-05', 'tenday')`);
ok((await as(B, `select repeat from lists_tasks where repeat = 'tenday'`)).length === 1, 'om de 10 dagen opslaan');
for (const v of ['day', 'weekday', 'week', 'month']) { let e = null; try { await as(B, `insert into lists_tasks (name, repeat) values ('x', '${v}')`); } catch (x) { e = x; } ok(!e, `${v} blijft toegelaten`); }
let err = null; try { await as(B, `insert into lists_tasks (name, repeat) values ('x', 'jaarlijks')`); } catch (e) { err = e; } ok(!!err, 'onbekende herhaling geweigerd');
ok((await db.query(`select count(*)::int n from pg_constraint where conname = 'lists_tasks_repeat_check'`)).rows[0].n === 1, 'precies één regel voor herhalen');
console.log(fails ? `${fails} FOUT(EN)` : 'ALLES OK');
