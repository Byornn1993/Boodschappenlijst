// Test van migratie 012 (winkel per item) op PGlite. Start: node tests/db/migratie-012.mjs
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
for (const f of readdirSync(dir).filter(f => f.endsWith('.sql') && f < '012').sort()) await db.exec(read(f));
const as = (uid, sql, p = []) => db.transaction(async tx => {
  await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: uid, role: 'authenticated' })]);
  await tx.exec('set local role authenticated'); return (await tx.query(sql, p)).rows; });
await as(B, `insert into lists_items (name, standard, on_list) values ('Bananen',false,true),('Kaarsen',true,false)`);
await db.exec(read('012_winkel.sql'));
ok(true, '012 loopt zonder fout');
ok((await db.query(`select count(*)::int n from lists_items where shop is null`)).rows[0].n === 2, 'bestaande items: winkel leeg (Overal)');
await as(B, `update lists_items set shop = 'Action' where name = 'Kaarsen'`);
ok((await as(B, `select shop from lists_items where name = 'Kaarsen'`))[0].shop === 'Action', 'winkel opslaan en lezen');
await as(B, `insert into lists_items (name, on_list, shop) values ('Melk',true,'Lidl')`);
ok((await as(B, `select shop from lists_items where name = 'Melk'`))[0].shop === 'Lidl', 'nieuw item met winkel');
await as(B, `update lists_items set shop = null where name = 'Kaarsen'`);
ok((await as(B, `select shop from lists_items where name = 'Kaarsen'`))[0].shop === null, 'terug naar Overal');
for (const bad of ['', '   ', 'x'.repeat(41)]) {
  let err = null; try { await as(B, `update lists_items set shop = $1 where name = 'Bananen'`, [bad]); } catch (e) { err = e; }
  ok(!!err, `ongeldige winkel geweigerd (${bad.length} tekens)`);
}
ok((await as(S, `select * from lists_items`)).length === 0, 'RLS blijft: ander huishouden ziet niets');
console.log(fails ? `${fails} FOUT(EN)` : 'ALLES OK');
