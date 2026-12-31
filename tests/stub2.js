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
        return { data: paths.map((p) => ({ path: p, signedUrl: files[p] || null, error: files[p] ? null : 'Object not found' })), error: null };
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
// Nagebootste Supabase met meerdere gebruikers en huishoudens (zoals migratie 005), voor de UI-test van Delen.
// De database staat in localStorage (gedeeld tussen tabbladen), de login per tabblad in sessionStorage.
// Wachtwoord is altijd 'goed'. Wijzigingen in het ene tabblad komen als "realtime" binnen in het andere.
(() => {
  const KEY = 'stub2-db';
  const fresh = () => ({ users: {}, members: {}, households: [], invites: [], lists_items: [], lists_house: [], lists_tasks: [], lists_docs: [] });
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch (e) { return fresh(); } };
  const save = (db) => { localStorage.setItem(KEY, JSON.stringify(db)); localStorage.setItem('stub2-tick', String(Math.random())); };
  const defaults = {
    lists_items: { standard: false, on_list: false, done: false, list_order: null, std_order: null },
    lists_house: { kind: 'onderhoud', yearly: false, done: false, done_at: null, sort_order: null, task_id: null, notes: null, subtasks: [] },
    lists_tasks: { link: null, later: false, done: false, done_at: null, sort_order: null },
    lists_docs: { kind: 'contract', notice: 0, renew: false, per: 'maand', files: [], task_id: null, sort_order: null },
  };
  const T = (window.__t = { handlers: {}, rpcs: [], offline: false, delay: 30, maxRows: 1000 });
  const wait = () => new Promise((r) => setTimeout(r, T.delay));
  const uuid = () => crypto.randomUUID();
  // Schrijven gebeurt om de beurt over alle tabbladen: anders overschrijven twee toestellen die tegelijk bewaren elkaars wijziging (de hele database is één waarde in localStorage)
  const beurt = (fn) => navigator.locks.request('stub2-db', async () => { const r = await fn(); await new Promise((ok) => setTimeout(ok, 15)); return r; });
  let session = null;
  try { const s = JSON.parse(sessionStorage.getItem('stub2-session')); if (s) session = s; } catch (e) {}
  const uid = () => session && session.user.id;
  const offline = () => T.offline || sessionStorage.getItem('stub-offline');
  const OFF = { data: null, error: { message: 'TypeError: Failed to fetch', code: '' }, status: 0 };
  const fail = (message) => ({ data: null, error: { code: '22023', message, status: 400 }, status: 400 });

  function ensure(db) {
    const me = uid();
    if (!db.members[me]) { const h = uuid(); db.households.push(h); db.members[me] = h; }
    return db.members[me];
  }
  const emailOf = (db, id) => Object.keys(db.users).find((e) => db.users[e] === id);
  const visible = (db, t) => t === 'lists_items' ? db.lists_items.filter((r) => r.household_id === db.members[uid()])
    : t === 'lists_agendas' ? (db[t] ||= []).filter((r) => r.id === uid() || (r.shared && db.members[r.id] && db.members[r.id] === db.members[uid()])) // migratie 019
    : (db[t] ||= []).filter((r) => r.user_id === uid());

  class Q {
    constructor(t) { this.t = t; this.op = 'select'; this.id = null; }
    select(_c, o) { this.count = o && o.count; return this; }
    order(c) { this.by = c; return this; }
    gt(c, v) { this.after = [c, v]; return this; }
    upsert(v) { this.op = 'upsert'; this.v = v; return this; }
    insert(v) { this.op = 'upsert'; this.v = v; return this; }
    update(v) { this.op = 'update'; this.v = v; return this; }
    delete() { this.op = 'delete'; return this; }
    eq(_c, id) { this.id = id; return this; }
    async run() { await wait(); return this.op === 'select' ? this.doe() : beurt(() => this.doe()); }
    doe() {
      if (offline()) return OFF;
      if (!uid()) return { data: null, error: { status: 401, message: 'jwt' }, status: 401 };
      const db = load(), t = this.t;
      if (t === 'lists_items' && this.op !== 'select') ensure(db);
      const rows = visible(db, t);
      if (this.op === 'select') { // zoals Supabase: hoogstens 1000 rijen per vraag (T.maxRows), zonder dat te melden; count = hoeveel er passen
        let out = JSON.parse(JSON.stringify(rows));
        if (this.by) out.sort((a, b) => (a[this.by] < b[this.by] ? -1 : 1));
        if (this.after) out = out.filter((r) => r[this.after[0]] > this.after[1]);
        return { data: out.slice(0, T.maxRows), count: this.count ? out.length : null, error: null, status: 200 };
      }
      const dup = (name, id) => t === 'lists_items' && name != null && rows.some((r) => r.id !== id && r.name.toLowerCase() === String(name).toLowerCase());
      if (t === 'lists_agendas' && (this.id || this.v.id) !== uid()) return { error: { code: '42501', message: 'rls' }, status: 403 }; // alleen je eigen rij
      if (this.op === 'upsert') {
        if (dup(this.v.name, this.v.id)) return { error: { code: '23505', message: 'dubbel' }, status: 409 };
        const r = db[t].find((x) => x.id === this.v.id);
        if (r && !rows.includes(r)) return { error: { code: '42501', message: 'rls' }, status: 403 };
        if (r) Object.assign(r, this.v);
        else db[t].push({ ...defaults[t], user_id: uid(), ...(t === 'lists_items' ? { household_id: db.members[uid()] } : {}), ...this.v });
      }
      if (this.op === 'update') {
        if (dup(this.v.name, this.id)) return { error: { code: '23505', message: 'dubbel' }, status: 409 };
        const r = rows.find((x) => x.id === this.id); if (r) Object.assign(r, this.v);
      }
      if (this.op === 'delete') { const r = rows.find((x) => x.id === this.id); if (r) db[t].splice(db[t].indexOf(r), 1); }
      save(db); ping(t);
      return { data: null, error: null, status: 201 };
    }
    then(a, b) { return this.run().then(a, b); }
  }

  const RPC = {
    lists_samen_zet(db, { p_user, p_id, p_name, p_day, p_start, p_minutes, p_label }) { // migratie 020
      const a = (db.lists_agendas || []).find((r) => r.id === p_user);
      if (p_user === uid() || !a?.shared || !db.members[uid()] || db.members[p_user] !== db.members[uid()]) throw 'In deze agenda kun je niets zetten.';
      const now = new Date().toISOString(), l = db.lists_tasks.filter((t) => t.user_id === p_user && t.day === p_day);
      db.lists_tasks.push({ id: p_id, user_id: p_user, name: p_name, link: null, later: false, archived: false, day: p_day, start_time: p_start ? p_start + ':00' : null, minutes: p_minutes, label: p_label, notes: null, subtasks: [], repeat: null, skips: null, training: null, done: false, done_at: null, sort_order: Math.max(0, ...l.map((t) => t.sort_order || 0)) + 1, added_by: uid(), created_at: now, updated_at: now });
      a.events.push([p_day, p_start ? +p_start.slice(0, 2) * 60 + +p_start.slice(3, 5) : null, p_minutes, p_name, p_label || '', 8, p_id]);
    },
    lists_samen_weg(db, { p_task }) {
      const t = db.lists_tasks.find((r) => r.id === p_task); if (!t || t.added_by !== uid() || t.done) throw 'Deze taak kun je niet verwijderen.';
      db.lists_tasks.splice(db.lists_tasks.indexOf(t), 1); const a = db.lists_agendas.find((r) => r.id === t.user_id); a.events = a.events.filter((e) => e[6] !== p_task);
    },
    lists_samen_vink(db, { p_task, p_done, p_day, p_next, p_next_id }) { // migratie 019
      const t = db.lists_tasks.find((r) => r.id === p_task), a = t && (db.lists_agendas || []).find((r) => r.id === t.user_id);
      if (!t || !a?.shared || !db.members[uid()] || db.members[t.user_id] !== db.members[uid()]) throw 'Deze taak kun je niet afvinken.';
      if (p_done && t.repeat) { if (!p_next || !p_next_id) throw 'De volgende keer ontbreekt.'; db.lists_tasks.push({ ...t, id: p_next_id, day: p_next, done: false, done_at: null }); }
      let back = null; if (!p_done && p_next_id) { const i = db.lists_tasks.findIndex((r) => r.id === p_next_id); if (i >= 0) back = db.lists_tasks.splice(i, 1)[0].repeat; }
      Object.assign(t, { done: p_done, done_at: p_done ? new Date().toISOString() : null, day: t.day || p_day, repeat: p_done ? null : back || t.repeat });
      for (const e of a.events) if (e[6] === p_task) e[5] = p_done ? e[5] | 1 : e[5] & ~1;
    },
    lists_share_status(db) {
      const h = ensure(db), me = uid(), my = emailOf(db, me);
      return {
        members: Object.entries(db.members).filter(([, x]) => x === h).map(([u]) => ({ email: emailOf(db, u), me: u === me })),
        sent: db.invites.filter((i) => i.hh === h).map((i) => i.email),
        received: db.invites.filter((i) => i.email === my && i.hh !== h).map((i) => ({ id: i.id, from: emailOf(db, i.by) })),
      };
    },
    lists_invite(db, { p_email }) {
      const h = ensure(db), e = String(p_email).trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) throw 'Dit e-mailadres klopt niet.';
      if (Object.entries(db.members).some(([u, x]) => x === h && emailOf(db, u) === e)) throw 'Je deelt al met dit e-mailadres.';
      if (!db.invites.some((i) => i.hh === h && i.email === e)) db.invites.push({ id: uuid(), hh: h, email: e, by: uid() });
    },
    lists_cancel_invite(db, { p_email }) { const h = db.members[uid()]; db.invites = db.invites.filter((i) => !(i.hh === h && i.email === String(p_email).trim().toLowerCase())); },
    lists_decline_invite(db, { p_id }) { const my = emailOf(db, uid()); db.invites = db.invites.filter((i) => !(i.id === p_id && i.email === my)); },
    lists_accept_invite(db, { p_id }) {
      const me = uid(), old = ensure(db), inv = db.invites.find((i) => i.id === p_id && i.email === emailOf(db, me));
      if (!inv) throw 'Deze uitnodiging bestaat niet meer.';
      if (Object.entries(db.members).some(([u, x]) => x === old && u !== me)) throw 'Je deelt al met iemand. Stop eerst met delen.';
      const nw = inv.hh, target = db.lists_items.filter((r) => r.household_id === nw);
      let maxL = Math.max(0, ...target.map((r) => r.list_order || 0)), maxS = Math.max(0, ...target.map((r) => r.std_order || 0));
      for (const s of db.lists_items.filter((r) => r.household_id === old)) {
        const t = target.find((r) => r.name.toLowerCase() === s.name.toLowerCase());
        if (t) {
          const done = t.on_list && s.on_list ? t.done && s.done : s.on_list ? s.done : t.done;
          if (!t.on_list && s.on_list) t.list_order = ++maxL;
          Object.assign(t, { standard: t.standard || s.standard, on_list: t.on_list || s.on_list, done });
          db.lists_items.splice(db.lists_items.indexOf(s), 1);
        } else Object.assign(s, { household_id: nw, list_order: ++maxL, std_order: ++maxS });
      }
      db.members[me] = nw;
      db.invites = db.invites.filter((i) => i.id !== p_id && i.hh !== old);
    },
    lists_leave(db) {
      const me = uid(), old = ensure(db);
      if (!Object.entries(db.members).some(([u, x]) => x === old && u !== me)) return;
      const nw = uuid(); db.households.push(nw);
      for (const r of db.lists_items.filter((x) => x.household_id === old)) db.lists_items.push({ ...r, id: uuid(), user_id: me, household_id: nw });
      db.members[me] = nw;
      db.invites = db.invites.filter((i) => !(i.hh === old && i.by === me));
    },
  };

  function ping(t) { for (const h of T.handlers[t] || []) setTimeout(h); }
  window.addEventListener('storage', (e) => { if (e.key === 'stub2-tick') for (const t of Object.keys(T.handlers)) ping(t); });

  window.supabase = {
    createClient() {
      let cb = null;
      const fire = (ev) => cb && cb(ev, session);
      return {
        from: (t) => new Q(t),
        storage: window.__stubStorage(T, wait, offline),
        rpc: (name, args = {}) => wait().then(() => beurt(() => {
          T.rpcs.push({ name, args });
          if (offline()) return OFF;
          const db = load();
          try { const data = RPC[name](db, args); save(db); ping('lists_items'); if (name.startsWith('lists_samen_')) { ping('lists_agendas'); ping('lists_tasks'); } return { data: data ?? null, error: null, status: 200 }; }
          catch (m) { if (typeof m !== 'string') throw m; return fail(m); }
        })),
        auth: {
          onAuthStateChange(f) { cb = f; setTimeout(() => fire('INITIAL_SESSION')); return { data: { subscription: { unsubscribe() {} } } }; },
          async signInWithPassword({ email, password }) {
            await wait();
            if (password !== 'goed') return { error: { status: 400, code: 'invalid_credentials', message: 'Invalid login credentials' } };
            const db = load(), e = email.toLowerCase();
            if (!db.users[e]) { db.users[e] = uuid(); save(db); }
            session = { user: { id: db.users[e], email: e } }; sessionStorage.setItem('stub2-session', JSON.stringify(session)); fire('SIGNED_IN'); return { error: null };
          },
          async signOut() { session = null; sessionStorage.removeItem('stub2-session'); fire('SIGNED_OUT'); return { error: null }; },
        },
        channel() {
          const ch = {
            on(_e, f, h) { (T.handlers[f.table] ||= []).push(h); return ch; },
            subscribe(s) { setTimeout(() => s('SUBSCRIBED')); return ch; },
          };
          return ch;
        },
        removeChannel() { T.handlers = {}; },
      };
    },
  };
})();
