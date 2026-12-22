// Nagebootste Supabase Storage (Papieren, lists-v133): bestanden als data-URL in sessionStorage "stub-files".
window.__stubStorage = (T, wait, offline) => {
  const files = (() => { try { return JSON.parse(sessionStorage.getItem('stub-files')) || {}; } catch (e) { return {}; } })();
  const keep = () => { try { sessionStorage.setItem('stub-files', JSON.stringify(files)); } catch (e) {} };
  T.files = files; T.uploads = []; T.downloads = [];
  return {
    from: (bucket) => ({
      async upload(path, blob, o = {}) {
        await wait(); if (offline()) return { data: null, error: { message: 'Failed to fetch' } };
        const data = await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); });
        T.uploads.push({ bucket, path, type: o.contentType, size: blob.size }); files[path] = data; keep();
        return { data: { path }, error: null };
      },
      async createSignedUrls(paths) {
        await wait(); if (offline()) return { data: null, error: { message: 'Failed to fetch' } };
        return { data: paths.map((p) => ({ path: p, signedUrl: files[p] ? 'https://opslag.voorbeeld/' + p + '?token=1' : null, error: files[p] ? null : 'Object not found' })), error: null };
      },
      async download(path) {
        await wait(); if (offline()) return { data: null, error: { message: 'Failed to fetch' } };
        if (!files[path]) return { data: null, error: { message: 'Object not found' } };
        T.downloads.push(path); return { data: await (await fetch(files[path])).blob(), error: null };
      },
      async remove(paths) { await wait(); paths.forEach((p) => delete files[p]); keep(); return { data: paths.map((name) => ({ name })), error: null }; },
    }),
  };
};
// Nagebootste Supabase in het geheugen, alleen voor de UI-test.
(() => {
  const db = { lists_items: [], lists_house: [], lists_tasks: [], lists_calendar_feeds: [], lists_docs: [] };
  const defaults = {
    lists_items: { standard: false, on_list: false, done: false, list_order: null, std_order: null },
    lists_house: { kind: 'onderhoud', yearly: false, done: false, done_at: null, sort_order: null, task_id: null, notes: null, subtasks: [] },
    lists_calendar_feeds: { color: null, enabled: true, sort_order: null, hidden: [] },
    lists_docs: { kind: 'contract', notice: 0, renew: false, per: 'maand', files: [], task_id: null, sort_order: null },
    lists_tasks: { link: null, later: false, archived: false, done: false, done_at: null, sort_order: null, day: null, start_time: null, minutes: null, notes: null, subtasks: [], label: null, repeat: null },
  };
  try { const saved = sessionStorage.getItem('stub-db'); if (saved) Object.assign(db, JSON.parse(saved)); } catch (e) {}
  const T = (window.__t = { db, writes: [], signOut: [], handlers: {}, delay: 30, maxRows: 1000, fail: false, cfg: null, channels: 0, removed: 0 });
  const wait = () => new Promise((r) => setTimeout(r, T.delay));
  class Q {
    constructor(t) { this.t = t; this.op = 'select'; this.id = null; }
    select(_c, o) { this.count = o && o.count; return this; }
    order(c) { this.by = c; return this; }
    gt(c, v) { this.after = [c, v]; return this; }
    insert(v) { this.op = 'insert'; this.v = v; return this; }
    upsert(v) { this.op = 'upsert'; this.v = v; return this; }
    update(v) { this.op = 'update'; this.v = v; return this; }
    delete() { this.op = 'delete'; return this; }
    eq(_c, id) { this.id = id; return this; }
    async run() {
      await wait();
      if (T.offline || sessionStorage.getItem('stub-offline')) return { data: null, error: { message: 'TypeError: Failed to fetch', code: '' }, status: 0 };
      if (T.fail) return { data: null, error: { message: 'kapot' }, status: 400 };
      const rows = (db[this.t] ||= []);
      if (this.op === 'select') { // zoals Supabase: hoogstens 1000 rijen per vraag (T.maxRows), zonder dat te melden; count = hoeveel er passen
        let out = JSON.parse(JSON.stringify(rows));
        if (this.by) out.sort((a, b) => (a[this.by] < b[this.by] ? -1 : 1));
        if (this.after) out = out.filter((r) => r[this.after[0]] > this.after[1]);
        return { data: out.slice(0, T.maxRows), count: this.count ? out.length : null, error: null, status: 200 };
      }
      T.writes.push({ t: this.t, op: this.op, v: this.v, id: this.id });
      const dup = (name, id) => this.t === 'lists_items' && rows.some((r) => r.id !== id && r.name.toLowerCase() === name.toLowerCase());
      if (this.op === 'insert') {
        if (dup(this.v.name)) return { error: { code: '23505', message: 'dubbel' }, status: 409 };
        rows.push({ ...defaults[this.t], user_id: 'u1', updated_at: new Date().toISOString(), ...this.v });
      }
      if (this.op === 'upsert') {
        if (dup(this.v.name, this.v.id)) return { error: { code: '23505', message: 'dubbel' }, status: 409 };
        const r = rows.find((x) => x.id === this.v.id);
        if (r) Object.assign(r, this.v); else rows.push({ ...defaults[this.t], user_id: 'u1', updated_at: new Date().toISOString(), ...this.v });
      }
      if (this.op === 'update') { const r = rows.find((x) => x.id === this.id); if (r) Object.assign(r, this.v); }
      if (this.op === 'delete') { const i = rows.findIndex((x) => x.id === this.id); if (i >= 0) rows.splice(i, 1); }
      sessionStorage.setItem('stub-db', JSON.stringify(db));
      return { data: null, error: null, status: 201 };
    }
    then(a, b) { return this.run().then(a, b); }
  }
  window.supabase = {
    createClient(url, key, cfg) {
      T.cfg = { url, key, ...cfg };
      // stub-noauth: de login is verlopen en kan zonder internet niet vernieuwd worden, dan meldt de bibliotheek "geen sessie"
      let cb = null, session = sessionStorage.getItem('stub-session') && !sessionStorage.getItem('stub-noauth') ? { user: { id: 'u1' } } : null;
      const fire = (ev) => cb && cb(ev, session);
      return {
        from: (t) => new Q(t),
        // Delen (migratie 005), alleen als de test T.share zet. lists_leave kopieert de items zoals de echte functie: nieuwe id's, zonder winkel.
        // lists_accept_invite voegt samen met T.hers (de items van wie uitnodigt): zelfde naam = haar item, ook haar winkel.
        async rpc(name) {
          await wait(); if (!T.share) return { data: null, error: { message: 'niet in deze test' } };
          if (name === 'lists_accept_invite') {
            const mine = db.lists_items, same = (a) => (b) => a.name.toLowerCase() === b.name.toLowerCase();
            const hers = T.hers.map((r) => { const s = mine.find(same(r)); return { ...defaults.lists_items, ...r, standard: !!(r.standard || s?.standard), on_list: !!(r.on_list || s?.on_list) }; });
            db.lists_items = [...hers, ...mine.filter((m) => !hers.some(same(m)))];
            T.share = { ...T.share, received: [], members: [...T.share.members, { email: T.share.received[0].from, me: false }] };
          }
          if (name === 'lists_leave') { T.share = { ...T.share, members: T.share.members.filter((m) => m.me) }; db.lists_items = db.lists_items.map((r) => ({ ...r, id: crypto.randomUUID(), shop: null })); }
          return { data: name === 'lists_share_status' ? T.share : null, error: null };
        },
        storage: window.__stubStorage(T, wait, () => T.offline || sessionStorage.getItem('stub-offline')),
        // Nep-edge function lists-gcal: per ingeschakelde agenda een paar afspraken rond vandaag (T.gcalFail = fout, T.gcalDown = naam van een agenda die niet antwoordt).
        // Net als de echte functie: hoogstens 400 dagen per vraag.
        functions: {
          async invoke(name, { body }) {
            await wait(); T.invokes = (T.invokes || 0) + 1;
            if (name !== 'lists-gcal' || T.gcalFail || Date.parse(body.to) - Date.parse(body.from) > 400 * 864e5) return { data: null, error: { message: 'kapot' } };
            const d = (n) => { const x = new Date(); x.setDate(x.getDate() + n); return x; };
            const at = (n, h, m) => { const x = d(n); x.setHours(h, m, 0, 0); return x.toISOString(); };
            const ymd = (n) => { const x = d(n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
            const events = [], down = db.lists_calendar_feeds.find((f) => f.name === T.gcalDown);
            db.lists_calendar_feeds.filter((f) => f.enabled !== false).forEach((f, i) => {
              if (f === down) return;
              if (body.from <= ymd(200) && body.to >= ymd(200)) events.push({ feed: f.id, uid: 'ver', title: 'Ver vooruit', location: null, allDay: true, start: ymd(200), end: ymd(201) });
              if (i === 0) events.push(
                { feed: f.id, uid: 'gym@google.com@2026-12-01T11:00:00', title: 'GYM: UPPER', location: null, allDay: false, start: at(1, 11, 0), end: at(1, 12, 30) },
                { feed: f.id, uid: 'gym@google.com@2026-12-08T11:00:00', title: 'GYM: UPPER', location: null, allDay: false, start: at(8, 11, 0), end: at(8, 12, 30) },
                { feed: f.id, uid: 'a', title: 'Tandarts', location: 'Genk', allDay: false, start: at(0, 10, 0), end: at(0, 10, 45) },
                { feed: f.id, uid: 'b', title: 'DIGID code halen Maastricht', location: 'Maastricht', allDay: false, start: at(4, 11, 0), end: at(4, 12, 0) },
                { feed: f.id, uid: 'c', title: 'Kerstmarkt', location: null, allDay: true, start: ymd(5), end: ymd(7) });
              else events.push(
                { feed: f.id, uid: 'd', title: 'Etentje met Stephanie', location: 'Hasselt', allDay: false, start: at(0, 9, 30), end: at(0, 11, 0) },
                { feed: f.id, uid: 'e', title: 'Verjaardag mama', location: null, allDay: true, start: ymd(1), end: ymd(2) });
            });
            return { data: { events, errors: down ? [{ feed: down.id, name: down.name, message: 'Google antwoordt niet' }] : [] }, error: null };
          },
        },
        auth: {
          onAuthStateChange(f) { cb = f; setTimeout(() => fire('INITIAL_SESSION')); return { data: { subscription: { unsubscribe() {} } } }; },
          async signInWithPassword({ email, password }) {
            await wait();
            if (password !== 'goed') return { error: { status: 400, code: 'invalid_credentials', message: 'Invalid login credentials' } };
            session = { user: { id: 'u1', email } }; sessionStorage.setItem('stub-session', '1'); fire('SIGNED_IN'); return { error: null };
          },
          async signOut(o) { T.signOut.push(o); session = null; sessionStorage.removeItem('stub-session'); fire('SIGNED_OUT'); return { error: null }; },
        },
        channel() {
          T.channels++;
          const ch = {
            on(_e, f, h) { (T.handlers[f.table] ||= []).push(h); return ch; },
            subscribe(s) { setTimeout(() => s(T.state || 'SUBSCRIBED')); T.sub = s; return ch; },
          };
          return ch;
        },
        removeChannel() { T.removed++; T.handlers = {}; },
      };
    },
  };
})();
