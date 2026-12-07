// Test migratie 006 op PGlite: 001-005 + bestaande taken + 006.
// PGlite (Postgres in Node) komt uit de map van Be Strong, naast deze map. Ander pad: zet PGLITE=<pad naar pglite/dist/index.js>.
import { readdirSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const { PGlite } = await import(process.env.PGLITE ? pathToFileURL(process.env.PGLITE).href : new URL('../../../Athanor app/node_modules/@electric-sql/pglite/dist/index.js', import.meta.url).href);
const dir = new URL('../../supabase/migrations/', import.meta.url);
const read = f => readFileSync(new URL(f, dir), 'utf8');
const B = 'b0000000-0000-4000-8000-00000000000b', S = 'c0000000-0000-4000-8000-00000000000c';
let fails = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FOUT ') + m); if (!c) fails++; };
const db = new PGlite();
await db.exec(`
create schema auth; create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claims', true)::jsonb ->> 'sub', '')::uuid $$;
create role anon nologin; create role authenticated nologin;
grant usage on schema public to anon, authenticated; grant usage on schema auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
create publication supabase_realtime;
insert into auth.users values ('${B}','b@test.nl'),('${S}','s@test.nl');`);
for (const f of readdirSync(dir).filter(f => f.endsWith('.sql') && f < '006').sort()) await db.exec(read(f));
await db.exec(`insert into lists_tasks (user_id, name, link) values ('${B}','Was',null),('${B}','Winkelen','list'),('${S}','Haar taak',null);`);
await db.exec(read('006_taken_later.sql'));
ok(true, '006 loopt zonder fout op bestaande taken');
const as = (uid, sql) => db.transaction(async tx => {
  await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: uid, role: 'authenticated' })]);
  await tx.exec('set local role authenticated');
  return (await tx.query(sql)).rows;
});
const err = async (uid, sql) => { try { await as(uid, sql); return ''; } catch (e) { return e.message; } };
ok((await db.query('select count(*)::int n from lists_tasks where later')).rows[0].n === 0, 'bestaande taken staan bij Vandaag');
ok((await db.query('select count(*)::int n from lists_tasks')).rows[0].n === 3, 'geen taken verloren');
await as(B, `update lists_tasks set later = true where name = 'Was'`);
ok((await as(B, `select later from lists_tasks where name='Was'`))[0].later === true, 'naar Later zetten werkt');
ok(/check/.test(await err(B, `update lists_tasks set later = true where name = 'Winkelen'`)), 'gekoppelde taak kan niet naar Later');
ok(/check/.test(await err(B, `update lists_tasks set link = 'buy' where name = 'Was'`)), 'taak bij Later kan niet gekoppeld worden zonder naar Vandaag');
ok(!(await err(B, `update lists_tasks set link = 'buy', later = false where name = 'Was'`)), 'koppelen + naar Vandaag tegelijk mag');
await as(B, `insert into lists_tasks (name, later) values ('Zolder', true)`);
ok((await as(B, `select name from lists_tasks order by name`)).map(r => r.name).join() === 'Was,Winkelen,Zolder', 'Bjorn ziet alleen zijn taken');
ok((await as(S, `select name from lists_tasks`)).map(r => r.name).join() === 'Haar taak', 'Stéphanie ziet alleen haar taken (Thuis blijft privé)');
ok((await as(B, `insert into lists_tasks (id, name, later) values ('e0000000-0000-4000-8000-00000000000e','Upsert',true) on conflict (id) do update set later = excluded.later returning later`))[0].later === true, 'upsert zoals de app');
console.log(fails ? `${fails} FOUT(EN)` : 'ALLES OK');
