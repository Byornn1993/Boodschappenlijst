// Ordo: afspraken uit één iCal-tekst halen voor de periode [from, to] (datums "YYYY-MM-DD", to inbegrepen).
// Herhalingen worden uitgeklapt, uitzonderingen (verplaatst/geschrapt) en EXDATE tellen mee.
// Uit: [{ uid, title, location, allDay, start, end }]; hele dag: datums (end exclusief), anders ISO-tijden in UTC.
// Grote agenda's (jaren geschiedenis, MB's) eerst snel uitdunnen als tekst, vóór ical.js ze inleest:
// alleen afspraken die de periode (± 2 dagen) kunnen raken, herhalingen die dan nog lopen, en de tijdzones.
// Lange velden (beschrijving, deelnemers, bijlagen) gaan eruit: Ordo toont ze niet.
export function slim(text, from, to) {
  const t = text.replace(/\r?\n[ \t]/g, ""); // gevouwen regels samenvoegen
  const d8 = (k, n) => { const d = new Date(k + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10).replaceAll("-", ""); };
  const lo = d8(from, -2), hi = d8(to, 2);
  const first = (b, re) => { const m = re.exec(b); return m ? m[1] : null; };
  const tz = t.match(/BEGIN:VTIMEZONE[\s\S]*?END:VTIMEZONE/g) || [];
  const keep = [];
  for (const b of t.match(/BEGIN:VEVENT[\s\S]*?END:VEVENT/g) || []) {
    const start = first(b, /\nDTSTART[^:\n]*:(\d{8})/);
    if (!start) continue;
    const rrule = first(b, /\nRRULE:([^\r\n]*)/), rid = first(b, /\nRECURRENCE-ID[^:\n]*:(\d{8})/);
    let ok;
    if (rrule) { const until = first(rrule, /UNTIL=(\d{8})/); ok = start <= hi && (!until || until >= lo); }
    else { const end = first(b, /\nDTEND[^:\n]*:(\d{8})/) || start; ok = (start <= hi && end >= lo) || (rid && rid >= lo && rid <= hi); }
    if (ok) keep.push(b.replace(/\r?\n(DESCRIPTION|ATTENDEE|ATTACH|ORGANIZER|X-[A-Z0-9-]+|CONFERENCE)[;:][^\r\n]*/g, ""));
  }
  return { text: ["BEGIN:VCALENDAR", "VERSION:2.0", ...tz, ...keep, "END:VCALENDAR"].join("\r\n"), kept: keep.length };
}

export function expand(ICAL, text, from, to, max = 6000) {
  const root = new ICAL.Component(ICAL.parse(slim(text, from, to).text));
  for (const tz of root.getAllSubcomponents("vtimezone")) { try { ICAL.TimezoneService.register(tz); } catch (_) { /* dubbel */ } }
  const lo = ICAL.Time.fromDateString(from), hi = ICAL.Time.fromDateString(to); hi.adjust(1, 0, 0, 0); // tot en met "to"
  const all = root.getAllSubcomponents("vevent"), masters = new Map(), out = [];
  for (const c of all) if (!c.hasProperty("recurrence-id")) masters.set(c.getFirstPropertyValue("uid"), new ICAL.Event(c));
  for (const c of all) if (c.hasProperty("recurrence-id")) {
    const m = masters.get(c.getFirstPropertyValue("uid")), ex = new ICAL.Event(c);
    if (m) m.relateException(ex); else masters.set(c.getFirstPropertyValue("uid") + "#" + c.getFirstPropertyValue("recurrence-id"), ex);
  }
  const cancelled = comp => String(comp.getFirstPropertyValue("status") || "").toUpperCase() === "CANCELLED";
  const push = (ev, s, e, key) => {
    if (cancelled(ev.component)) return;
    if (!e || e.compare(s) <= 0) { e = s.clone(); if (s.isDate) e.adjust(1, 0, 0, 0); else e.adjust(0, 0, 30, 0); }
    if (e.compare(lo) <= 0 || s.compare(hi) >= 0) return;
    const allDay = s.isDate;
    out.push({ uid: key, title: (ev.summary || "(geen titel)").slice(0, 200), location: (ev.location || "").slice(0, 200) || null, allDay,
      start: allDay ? s.toString().slice(0, 10) : s.toJSDate().toISOString(), end: allDay ? e.toString().slice(0, 10) : e.toJSDate().toISOString() });
  };
  for (const [uid, ev] of masters) {
    if (!ev.isRecurring()) { push(ev, ev.startDate, ev.endDate, uid); continue; }
    // Dagelijks/wekelijks zonder COUNT: het begin vooruitschuiven met hele periodes tot vlak voor de periode
    // (zelfde weekdag en uur), zodat een herhaling sinds 2014 niet duizenden keren doorlopen moet worden.
    const rule = ev.component.getFirstPropertyValue("rrule");
    if (rule && !rule.count && (rule.freq === "DAILY" || rule.freq === "WEEKLY") && ev.component.getAllProperties("rrule").length === 1) {
      const step = (rule.freq === "WEEKLY" ? 7 : 1) * (rule.interval || 1), s0 = ev.startDate;
      const days = Math.floor((lo.toJSDate() - s0.toJSDate()) / 864e5) - 7;
      const n = Math.floor(days / step);
      if (n > 0) {
        const ns = s0.clone(); ns.adjust(n * step, 0, 0, 0);
        const ne = ev.endDate ? ev.endDate.clone() : null; if (ne) ne.adjust(n * step, 0, 0, 0);
        ev.startDate = ns; if (ne) ev.endDate = ne;
      }
    }
    const it = ev.iterator(); let next, n = 0;
    const early = lo.clone(); early.adjust(-2, 0, 0, 0);
    while ((next = it.next()) && n++ < max) {
      if (next.compare(hi) >= 0) break;
      if (next.compare(early) < 0) continue; // ruim vóór de periode: geen details nodig
      const d = ev.getOccurrenceDetails(next);
      push(d.item, d.startDate, d.endDate, uid + "@" + d.recurrenceId.toString());
    }
  }
  return out.sort((a, b) => a.start < b.start ? -1 : a.start > b.start ? 1 : 0);
}
