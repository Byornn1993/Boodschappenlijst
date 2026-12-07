// Test van migratie 010 (agenda-adressen) op PGlite. Start: node tests/db/migratie-010.mjs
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
for (const f of readdirSync(dir).filter(f => f.endsWith('.sql') && f < '010').sort()) await db.exec(read(f));
await db.exec(`insert into lists_tasks (user_id, name) values ('${B}','Taak 1'),('${B}','Taak 2');`);
await db.exec(read('010_agenda.sql'));
ok(true, '010 loopt zonder fout');
ok((await db.query('select count(*)::int n from lists_tasks')).rows[0].n === 2, 'taken onaangeroerd');
const as = (uid, sql, p = []) => db.transaction(async tx => {
  await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: uid, role: 'authenticated' })]);
  await tx.exec('set local role authenticated'); return (await tx.query(sql, p)).rows; });
await as(B, `insert into lists_calendar_feeds (name, url, color) values ('Hoofdagenda', $1, '#4F8BD6')`, [URL1]);
ok((await as(B, `select name, enabled from lists_calendar_feeds`)).length === 1, 'eigen agenda toevoegen en lezen');
ok((await as(S, `select * from lists_calendar_feeds`)).length === 0, 'ander ziet het geheime adres niet');
let err = null; try { await as(B, `insert into lists_calendar_feeds (name, url) values ('Fout', 'https://evil.example.com/x.ics')`); } catch (e) { err = e; }
ok(!!err, 'alleen Google Agenda-adressen toegestaan');
await as(S, `update lists_calendar_feeds set name = 'gekaapt'`); await as(S, `delete from lists_calendar_feeds`);
ok((await as(B, `select name from lists_calendar_feeds`))[0]?.name === 'Hoofdagenda', 'ander kan niet wijzigen of wissen');
err = null; try { await db.transaction(async tx => { await tx.exec('set local role anon'); await tx.query('select * from lists_calendar_feeds'); }); } catch (e) { err = e; }
ok(!!err, 'niet ingelogd: geen toegang');
console.log(fails ? `${fails} FOUT(EN)` : 'ALLES OK');
