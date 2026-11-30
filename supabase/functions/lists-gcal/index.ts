// Ordo (B lists): Google Agenda alleen lezen. Supabase edge function "lists-gcal" in project Ecosysteem 2 (Be Strong).
// In:  POST { from: "YYYY-MM-DD", to: "YYYY-MM-DD" } met de login van de gebruiker (Authorization: Bearer <access token>).
// Uit: { events: [{ feed, uid, title, location, allDay, start, end }], errors: [{ feed, name, message }] }
// Leest de geheime iCal-adressen uit lists_calendar_feeds met de rechten van de gebruiker (RLS), nooit met de service key.
// Het adres zelf komt nooit terug in het antwoord of in een log.
import ICAL from "npm:ical.js@2.2.1";
import { createClient } from "npm:@supabase/supabase-js@2";
import { expand } from "./expand.js";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "content-type": "application/json", "cache-control": "no-store" } });
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const ALLOWED = /^https:\/\/calendar\.google\.com\/calendar\/ical\//;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Alleen POST" }, 405);
  const auth = req.headers.get("Authorization") || "";
  const token = auth.replace(/^Bearer\s+/i, "");
  if (!token) return json({ error: "Niet ingelogd" }, 401);
  const key = Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY") || "";
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, key, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
  const { data: u, error: ue } = await sb.auth.getUser(token);
  if (ue || !u?.user) return json({ error: "Niet ingelogd" }, 401);

  let body: { from?: string; to?: string };
  try { body = await req.json(); } catch { return json({ error: "Ongeldige vraag" }, 400); }
  const { from, to } = body;
  if (!from || !to || !DATE.test(from) || !DATE.test(to) || from > to) return json({ error: "Geef from en to als YYYY-MM-DD" }, 400);
  if ((Date.parse(to) - Date.parse(from)) / 864e5 > 400) return json({ error: "Periode te lang (max 400 dagen)" }, 400);

  const { data: feeds, error: fe } = await sb.from("lists_calendar_feeds").select("id, name, url").eq("enabled", true);
  if (fe) return json({ error: "Agenda's niet gevonden" }, 500);

  const events: unknown[] = [], errors: unknown[] = [];
  // Na elkaar (niet tegelijk), zodat er maar één grote agenda tegelijk in het geheugen zit
  for (const f of feeds || []) await (async () => {
    if (!ALLOWED.test(f.url)) { errors.push({ feed: f.id, name: f.name, message: "Geen Google Agenda-adres" }); return; }
    try {
      const res = await fetch(f.url, { signal: AbortSignal.timeout(10000), headers: { accept: "text/calendar" } });
      if (!res.ok) { errors.push({ feed: f.id, name: f.name, message: res.status === 404 ? "Adres werkt niet meer (opnieuw kopiëren?)" : `Google gaf fout ${res.status}` }); return; }
      const text = await res.text();
      for (const e of expand(ICAL, text, from, to)) events.push({ feed: f.id, ...e });
    } catch (e) {
      errors.push({ feed: f.id, name: f.name, message: e instanceof Error && e.name === "TimeoutError" ? "Google antwoordt niet" : "Kon de agenda niet lezen" });
    }
  })();
  return json({ events, errors });
});
