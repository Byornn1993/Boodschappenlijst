// Ordo: afspraken uit één iCal-tekst halen voor de periode [from, to] (datums "YYYY-MM-DD", to inbegrepen).
// Herhalingen worden uitgeklapt, uitzonderingen (verplaatst/geschrapt) en EXDATE tellen mee.
// Uit: [{ uid, title, location, allDay, start, end }]; hele dag: datums (end exclusief), anders ISO-tijden in UTC.
export function expand(ICAL, text, from, to, max = 1500) {
  const root = new ICAL.Component(ICAL.parse(text));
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
    const it = ev.iterator(); let next, n = 0;
    while ((next = it.next()) && n++ < max) {
      if (next.compare(hi) >= 0) break;
      const d = ev.getOccurrenceDetails(next);
      push(d.item, d.startDate, d.endDate, uid + "@" + d.recurrenceId.toString());
    }
  }
  return out.sort((a, b) => a.start < b.start ? -1 : a.start > b.start ? 1 : 0);
}
