// Test voor 008_planner.sql. PGlite (Postgres in Node) komt uit de map van Be Strong, naast deze map. Ander pad: zet PGLITE=<pad naar pglite/dist/index.js>.
import { readdirSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const { PGlite } = await import(process.env.PGLITE ? pathToFileURL(process.env.PGLITE).href : new URL('../../../Athanor app/node_modules/@electric-sql/pglite/dist/index.js', import.meta.url).href);
const dir = new URL('../../supabase/migrations/', import.meta.url);
const read = f => readFileSync(new URL(f, dir), 'utf8');
const B = 'b0000000-0000-4000-8000-00000000000b', S = 'c0000000-0000-4000-8000-00000000000c';
let fails = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FOUT ') + m); if (!c) fails++; };
const fout = async (p) => { try { await p; return false; } catch (e) { return true; } };
const db = new PGlite();
await db.exec(`create schema auth; create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claims', true)::jsonb ->> 'sub', '')::uuid $$;
create role anon nologin; create role authenticated nologin;
grant usage on schema public to anon, authenticated; grant usage on schema auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated; create publication supabase_realtime;
insert into auth.users values ('${B}','b@test.nl'),('${S}','s@test.nl');`);
for (const f of readdirSync(dir).filter(f => f.endsWith('.sql') && f < '008').sort()) await db.exec(read(f));
await db.exec(`insert into lists_tasks (user_id, name, later, link, done) values
  ('${B}','Afwas',false,null,false),('${B}','Zolder opruimen',true,null,false),('${B}','Winkelen',false,'list',false),
  ('${B}','Was ophangen',false,null,true),('${S}','Haar taak',false,null,false);`);
const before = (await db.query(`select id, name, later, link, done, sort_order, created_at from lists_tasks order by id`)).rows;
await db.exec(read('008_planner.sql'));
ok(true, '008 loopt zonder fout op bestaande taken');
const after = (await db.query(`select id, name, later, link, done, sort_order, created_at from lists_tasks order by id`)).rows;
ok(JSON.stringify(before) === JSON.stringify(after), 'bestaande taken exact hetzelfde (5 rijen)');
const nieuw = (await db.query(`select count(*)::int n from lists_tasks where day is null and start_time is null and minutes is null
  and notes is null and label is null and repeat is null and subtasks = '[]'::jsonb`)).rows[0].n;
ok(nieuw === 5, 'nieuwe kolommen leeg op bestaande taken');
const as = (uid, sql) => db.transaction(async tx => {
  await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: uid, role: 'authenticated' })]);
  await tx.exec('set local role authenticated'); return (await tx.query(sql)).rows; });
await as(B, `insert into lists_tasks (name, day, start_time, minutes, notes, label, repeat, subtasks)
  values ('Tandarts', '2026-11-28', '14:30', 45, 'Kaart mee', 'Admin', 'month', '[{"id":"a","name":"Bellen","done":false}]')`);
const t = (await as(B, `select day::text, start_time::text, minutes, label, repeat, subtasks from lists_tasks where name='Tandarts'`))[0];
ok(t.day === '2026-11-28' && t.start_time === '14:30:00' && t.minutes === 45 && t.label === 'Admin' && t.repeat === 'month' && t.subtasks.length === 1, 'planner-velden opslaan werkt');
await as(B, `update lists_tasks set day = '2026-11-29', start_time = null where name = 'Tandarts'`);
ok((await as(B, `select day::text d from lists_tasks where name='Tandarts'`))[0].d === '2026-11-29', 'verplaatsen naar andere dag werkt');
ok(await fout(as(B, `update lists_tasks set minutes = 0 where name='Afwas'`)), 'duur 0 wordt geweigerd');
ok(await fout(as(B, `update lists_tasks set repeat = 'jaar' where name='Afwas'`)), 'onbekende herhaling wordt geweigerd');
ok(await fout(as(B, `update lists_tasks set subtasks = '{"x":1}' where name='Afwas'`)), 'subtaken moeten een lijst zijn');
ok(await fout(as(B, `update lists_tasks set later = true where name='Winkelen'`)), 'oude regel blijft: gekoppelde taak niet naar Later');
ok((await as(S, `select name from lists_tasks`)).map(r => r.name).join() === 'Haar taak', 'Thuis blijft privé');
ok((await as(B, `select count(*)::int n from lists_tasks`))[0].n === 5, 'Bjorn ziet zijn 5 taken');
console.log(fails ? `${fails} FOUT(EN)` : 'ALLES OK');
