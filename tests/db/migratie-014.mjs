// Test van migratie 014 (Huisvader: beschrijving en subtaken) op PGlite. Start: node tests/db/migratie-014.mjs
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
for (const f of readdirSync(dir).filter(f => f.endsWith('.sql') && f < '014').sort()) await db.exec(read(f));
const as = (uid, sql, p = []) => db.transaction(async tx => {
  await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: uid, role: 'authenticated' })]);
  await tx.exec('set local role authenticated'); return (await tx.query(sql, p)).rows; });
await as(B, `insert into lists_house (name, kind) values ('Kapstokjes', 'onderhoud'), ('Haakjes', 'onderhoud')`);
await db.exec(read('014_huisvader_details.sql'));
ok(true, '014 loopt zonder fout');
const old = await as(B, `select name, notes, subtasks from lists_house order by name`);
ok(old.length === 2 && old.every(r => r.notes === null && Array.isArray(r.subtasks) && r.subtasks.length === 0), 'bestaande klussen blijven, lege beschrijving en subtaken');
await as(B, `update lists_house set notes = 'Badkamer + bureau', subtasks = '[{"id":"a","name":"Badkamer","done":true},{"id":"b","name":"Bureau kamer","done":false}]' where name = 'Kapstokjes'`);
const k = (await as(B, `select notes, subtasks from lists_house where name = 'Kapstokjes'`))[0];
ok(k.notes === 'Badkamer + bureau' && k.subtasks.length === 2 && k.subtasks[0].done === true, 'beschrijving en subtaken bewaren');
for (const [sql, m] of [[`update lists_house set subtasks = '{"x":1}'`, 'subtaken moeten een lijst zijn'], [`update lists_house set notes = repeat('x', 4001)`, 'beschrijving max. 4000 tekens']]) {
  let err = null; try { await as(B, sql); } catch (e) { err = e; } ok(!!err, m);
}
ok((await as(S, `update lists_house set notes = 'x' returning id`)).length === 0, 'RLS: niet andermans klus aanpassen');
console.log(fails ? `${fails} FOUT(EN)` : 'ALLES OK');
