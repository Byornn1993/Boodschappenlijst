// Test voor 009_taken_archief.sql. PGlite (Postgres in Node) komt uit de map van Be Strong, naast deze map. Ander pad: zet PGLITE=<pad naar pglite/dist/index.js>.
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
for (const f of readdirSync(dir).filter(f => f.endsWith('.sql') && f < '009').sort()) await db.exec(read(f));
await db.exec(`insert into lists_tasks (user_id, name, later, link, done) values
  ('${B}','Afwas',false,null,false),('${B}','Zolder opruimen',true,null,false),('${B}','Winkelen',false,'list',false),
  ('${B}','Was ophangen',false,null,true),('${S}','Haar taak',false,null,false);`);
const before = (await db.query(`select id, name, later, link, done, sort_order, created_at from lists_tasks order by id`)).rows;
await db.exec(read('009_taken_archief.sql'));
ok(true, '009 loopt zonder fout op bestaande taken');
const after = (await db.query(`select id, name, later, link, done, sort_order, created_at from lists_tasks order by id`)).rows;
ok(JSON.stringify(before) === JSON.stringify(after), 'bestaande taken exact hetzelfde (5 rijen)');
const nieuw = (await db.query(`select count(*)::int n from lists_tasks where archived = false`)).rows[0].n;
ok(nieuw === 5, 'bestaande taken niet gearchiveerd');
const as = (uid, sql) => db.transaction(async tx => {
  await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: uid, role: 'authenticated' })]);
  await tx.exec('set local role authenticated'); return (await tx.query(sql)).rows; });
await as(B, `update lists_tasks set archived = true where name = 'Was ophangen'`);
ok((await as(B, `select archived from lists_tasks where name='Was ophangen'`))[0].archived === true, 'archiveren werkt');
ok(await fout(as(B, `update lists_tasks set archived = null where name='Afwas'`)), 'archived mag niet leeg zijn');
ok((await as(S, `select name from lists_tasks`)).map(r => r.name).join() === 'Haar taak', 'Thuis blijft privé');
ok((await as(B, `select count(*)::int n from lists_tasks`))[0].n === 4, 'Bjorn ziet zijn 4 taken');
console.log(fails ? `${fails} FOUT(EN)` : 'ALLES OK');
