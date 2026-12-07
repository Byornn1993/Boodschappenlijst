// Test van migratie 011 (verborgen Google-afspraken) op PGlite. Start: node tests/db/migratie-011.mjs
import { readdirSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const { PGlite } = await import(process.env.PGLITE ? pathToFileURL(process.env.PGLITE).href : new URL('../../../Athanor app/node_modules/@electric-sql/pglite/dist/index.js', import.meta.url).href);
const dir = new URL('../../supabase/migrations/', import.meta.url);
const read = f => readFileSync(new URL(f, dir), 'utf8');
const B = 'b0000000-0000-4000-8000-00000000000b', S = 'c0000000-0000-4000-8000-00000000000c';
const URL1 = 'https://calendar.google.com/calendar/ical/x%40gmail.com/private-abc/basic.ics';
let fails = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FOUT ') + m); if (!c) fails++; };
const db = new PGlite();
await db.exec(`create schema auth; create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claims', true)::jsonb ->> 'sub', '')::uuid $$;
create role anon nologin; create role authenticated nologin;
grant usage on schema public to anon, authenticated; grant usage on schema auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated; create publication supabase_realtime;
insert into auth.users values ('${B}','b@test.nl'),('${S}','s@test.nl');`);
for (const f of readdirSync(dir).filter(f => f.endsWith('.sql') && f < '011').sort()) await db.exec(read(f));
await db.query(`insert into lists_calendar_feeds (user_id, name, url) values ($1,'Bjorn',$2),($1,'Schat',$2)`, [B, URL1]);
await db.exec(read('011_agenda_verborgen.sql'));
ok(true, '011 loopt zonder fout');
ok((await db.query(`select count(*)::int n from lists_calendar_feeds where hidden = '{}'`)).rows[0].n === 2, 'bestaande agenda\'s: niets verborgen');
const as = (uid, sql, p = []) => db.transaction(async tx => {
  await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: uid, role: 'authenticated' })]);
  await tx.exec('set local role authenticated'); return (await tx.query(sql, p)).rows; });
await as(B, `update lists_calendar_feeds set hidden = $1 where name = 'Bjorn'`, [['abc@google.com@2026-12-01T11:00:00', 's:gym@google.com']]);
ok((await as(B, `select hidden from lists_calendar_feeds where name = 'Bjorn'`))[0].hidden.length === 2, 'verbergen opslaan en lezen');
let err = null; try { await as(B, `update lists_calendar_feeds set hidden = $1 where name = 'Schat'`, [Array.from({ length: 2001 }, (_, i) => 'x' + i)]); } catch (e) { err = e; }
ok(!!err, 'maximum 2000 verborgen');
ok((await as(S, `select * from lists_calendar_feeds`)).length === 0, 'RLS blijft: ander ziet niets');
console.log(fails ? `${fails} FOUT(EN)` : 'ALLES OK');
