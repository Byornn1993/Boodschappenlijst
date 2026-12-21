// Test van migratie 016 (Papieren: tabel lists_docs + Storage-bucket lists-docs) op PGlite. Start: node tests/db/migratie-016.mjs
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
insert into auth.users values ('${B}','b@test.nl'),('${S}','s@test.nl');
-- nagebootste Supabase Storage (alleen wat de migratie gebruikt)
create schema storage; grant usage on schema storage to authenticated;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, owner uuid default auth.uid());
alter table storage.objects enable row level security;
grant select, insert, update, delete on storage.objects to authenticated;
create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $$;
grant execute on function storage.foldername(text) to authenticated;`);
for (const f of readdirSync(dir).filter(f => f.endsWith('.sql') && f < '016').sort()) await db.exec(read(f));
const as = (uid, sql, p = []) => db.transaction(async tx => {
  await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: uid, role: 'authenticated' })]);
  await tx.exec('set local role authenticated'); return (await tx.query(sql, p)).rows; });
const before = (await db.query(`select (select count(*) from lists_tasks) t, (select count(*) from lists_house) h, (select count(*) from lists_items) i`)).rows[0];
await db.exec(read('016_papieren.sql'));
ok(true, '016 loopt zonder fout');
const after = (await db.query(`select (select count(*) from lists_tasks) t, (select count(*) from lists_house) h, (select count(*) from lists_items) i`)).rows[0];
ok(JSON.stringify(before) === JSON.stringify(after), 'bestaande tabellen onveranderd');
await as(B, `insert into lists_docs (name, kind, party, ends, notice, renew, amount, per, files) values ('Energiecontract', 'contract', 'Engie', '2027-03-01', 1, true, 142.5, 'maand', '[{"id":"f1","path":"${B}/x/f1.jpg","type":"image/jpeg","size":200000}]')`);
await as(B, `insert into lists_docs (name, kind) values ('Laptop', 'garantie')`);
const r = await as(B, `select name, kind, notice, renew, amount::text, per, jsonb_array_length(files) n, user_id from lists_docs order by name`);
ok(r.length === 2 && r[0].amount === '142.50' && r[0].n === 1 && r[0].user_id === B && r[1].per === 'maand' && r[1].notice === 0, 'document met bijlage bewaren, standaardwaarden kloppen');
ok((await as(S, `select * from lists_docs`)).length === 0, 'RLS: Stéphanie ziet Bjorns papieren niet');
ok((await as(S, `update lists_docs set name = 'x' returning id`)).length === 0, 'RLS: niet andermans papieren aanpassen');
ok((await as(S, `delete from lists_docs returning id`)).length === 0, 'RLS: niet andermans papieren wissen');
for (const [sql, m] of [[`update lists_docs set kind = 'huur'`, 'soort moet een van de vier zijn'], [`update lists_docs set files = '{"x":1}'`, 'bijlagen moeten een lijst zijn'],
  [`update lists_docs set notice = 30`, 'opzegtermijn max. 24 maanden'], [`update lists_docs set per = 'week'`, 'per maand/kwartaal/jaar/eenmalig'], [`update lists_docs set notes = repeat('x', 4001)`, 'notities max. 4000 tekens']]) {
  let err = null; try { await as(B, sql); } catch (e) { err = e; } ok(!!err, m);
}
let err = null; try { await as(B, `insert into lists_docs (name, user_id) values ('x', '${S}')`); } catch (e) { err = e; } ok(!!err, 'RLS: geen document op naam van een ander');
const bk = (await db.query(`select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'lists-docs'`)).rows[0];
ok(bk && bk.public === false && Number(bk.file_size_limit) === 5242880, 'bucket lists-docs is privé, max. 5 MB');
await as(B, `insert into storage.objects (bucket_id, name) values ('lists-docs', '${B}/d1/f1.jpg')`);
ok((await as(B, `select name from storage.objects`)).length === 1, 'Storage: eigen foto lezen');
ok((await as(S, `select name from storage.objects`)).length === 0, 'Storage: Stéphanie ziet Bjorns foto niet');
err = null; try { await as(S, `insert into storage.objects (bucket_id, name) values ('lists-docs', '${B}/d1/f2.jpg')`); } catch (e) { err = e; } ok(!!err, 'Storage: niet in andermans map schrijven');
ok((await as(S, `delete from storage.objects returning id`)).length === 0, 'Storage: niet andermans foto wissen');
ok((await as(B, `delete from storage.objects returning id`)).length === 1, 'Storage: eigen foto wissen');
const pub = (await db.query(`select count(*)::int n from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'lists_docs'`)).rows[0].n;
ok(pub === 1, 'lists_docs zit in Realtime');
console.log(fails ? `${fails} FOUT(EN)` : 'ALLES OK');
