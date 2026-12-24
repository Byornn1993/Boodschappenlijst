// Test van migratie 018 (één dag van een herhaling overslaan: kolom skips op lists_tasks) op PGlite. Start: node tests/db/migratie-018.mjs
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
// 016 maakt alleen Papieren en heeft Storage nodig: hier niet van belang
for (const f of readdirSync(dir).filter(f => f.endsWith('.sql') && f < '018' && !f.startsWith('016')).sort()) await db.exec(read(f));
const as = (uid, sql) => db.transaction(async tx => {
  await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: uid, role: 'authenticated' })]);
  await tx.exec('set local role authenticated'); return (await tx.query(sql)).rows; });
await as(B, `insert into lists_tasks (name) values ('GYM: Upper'), ('Stofzuigen')`);
const all = async () => JSON.stringify((await db.query(`select to_jsonb(t) - 'skips' as r from lists_tasks t order by name`)).rows), before = await all();
await db.exec(read('018_overslaan.sql')); await db.exec(read('018_overslaan.sql'));
ok(true, '018 loopt zonder fout, ook een tweede keer');
ok(before === await all(), 'bestaande taken onveranderd');
ok((await as(B, `select 1 from lists_tasks where skips is null`)).length === 2, 'de nieuwe kolom is overal leeg');
await as(B, `update lists_tasks set skips = '["2027-02-03"]' where name like 'GYM%'`);
ok((await as(B, `select skips->>0 p from lists_tasks where name like 'GYM%'`))[0].p === '2027-02-03', 'een overgeslagen dag bewaren');
ok((await as(S, `select * from lists_tasks`)).length === 0, 'RLS: Stéphanie ziet Bjorns taken niet');
ok((await as(S, `update lists_tasks set skips = '[]' returning id`)).length === 0, 'RLS: niet andermans taken aanpassen');
ok(await as(B, `update lists_tasks set skips = '{}'`).then(() => false, () => true), 'skips moet een lijst zijn');
console.log(fails ? `${fails} FOUT` : 'Alles in orde'); process.exit(fails ? 1 : 0);
