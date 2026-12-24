// In-memory stand-in for the artifact runtime's db + user capabilities (test only)
(() => {
  const store = new Map(); // path -> data
  let UID = 'u1', OWNER = true, inited = false;
  const init = () => { if (inited) return; inited = true; const sd = window.__seed; if (sd) { for (const [k, v] of Object.entries(sd.store || {})) store.set(k, v); UID = sd.uid; OWNER = sd.owner; window.__viewonly = !!sd.viewonly; } };
  const persist = () => {};
  const rulesOk = path => { const seg = path.split('/'); if (seg[0] === 'members' && !OWNER && seg[1] !== UID) return false; return true; };
  const colListeners = new Map(); // colPath -> Set(cb)
  const clone = o => JSON.parse(JSON.stringify(o));
  window.__store = store;
  window.__writes = 0;
  window.__subs = col => (colListeners.get(col) || new Set()).size;   // how many listeners a collection has right now
  const parent = p => p.split('/').slice(0, -1).join('/');
  const mkSnap = (id, data) => ({ id, exists: data !== undefined, data: () => data === undefined ? undefined : clone(data), metadata: { fromCache: false, hasPendingWrites: false } });
  const colSnap = col => {
    const docs = [...store.entries()].filter(([p]) => parent(p) === col).sort(([a], [b]) => a.localeCompare(b)).map(([p, d]) => mkSnap(p.split('/').pop(), d));
    return { docs, size: docs.length, empty: !docs.length, docChanges: () => [], metadata: { fromCache: false, hasPendingWrites: false } };
  };
  const notify = col => { for (const cb of colListeners.get(col) || []) setTimeout(() => cb(colSnap(col)), 0); };
  const check = p => { if (!/^[A-Za-z0-9_\-.~:@+]+(\/[A-Za-z0-9_\-.~:@+]+)*$/.test(p)) throw new TypeError('bad path ' + p); };
  const fsCheck = (p, d) => { const walk = (v, inArr, k) => { if (v === undefined) { console.warn('FSCHECK undefined ' + p + ' ' + k); return } if (Array.isArray(v)) { if (inArr) console.warn('FSCHECK nested array ' + p + ' ' + k); v.forEach((x, i) => walk(x, true, k + '[' + i + ']')); } else if (v && typeof v === 'object') { for (const [kk, vv] of Object.entries(v)) { if (/^__.*__$/.test(kk) || kk === '') console.warn('FSCHECK bad key ' + p + ' ' + kk); walk(vv, false, k + '.' + kk) } } }; walk(d, false, ''); };
  const doc = path => {
    check(path); if (path.split('/').length % 2) throw new TypeError('doc path must be even: ' + path);
    return {
      id: path.split('/').pop(), path,
      async get() { return mkSnap(path.split('/').pop(), store.get(path)); },
      async set(d) { fsCheck(path, d); if (window.__denyWrites || window.__viewonly || !rulesOk(path)) throw { code: 'invalid_argument', message: 'denied' }; if (typeof d !== 'object' || Array.isArray(d)) throw { code: 'invalid_argument' }; JSON.stringify(d); store.set(path, clone(d)); persist(); window.__writes++; notify(parent(path)); },
      async update(d) { fsCheck(path, d); if (window.__denyWrites || !rulesOk(path)) throw { code: 'invalid_argument' }; if (!store.has(path)) throw { code: 'invalid_argument' };
        const merge = (t, src) => { for (const [k, v] of Object.entries(src)) { if (v && typeof v === 'object' && !Array.isArray(v) && t[k] && typeof t[k] === 'object' && !Array.isArray(t[k])) merge(t[k], v); else t[k] = v; } return t; };
        store.set(path, merge(clone(store.get(path)), clone(d))); persist(); window.__writes++; notify(parent(path)); },
      async delete() { if (window.__denyWrites || !rulesOk(path)) throw { code: 'invalid_argument' }; store.delete(path); persist(); window.__writes++; notify(parent(path)); },
      onSnapshot() { throw new Error('not mocked'); },
    };
  };
  const collection = col => {
    check(col); if (col.split('/').length % 2 === 0) throw new TypeError('collection path must be odd');
    return {
      path: col,
      doc: id => doc(col + '/' + (id || Math.random().toString(36).slice(2))),
      async get() { return colSnap(col); },
      onSnapshot(next, err) { if (!colListeners.has(col)) colListeners.set(col, new Set()); colListeners.get(col).add(next); setTimeout(() => next(colSnap(col)), (window.__lag || {})[col] ?? 5); return () => colListeners.get(col).delete(next); },   // __lag = {log: 400} makes one collection arrive late
    };
  };
  const db = { doc, collection };
  const user = { async can() { return window.__viewonly ? false : (window.__canWrite ?? true); }, async canEdit() { return true; }, async isOwner() { return OWNER; }, async id() { return UID; } };
  window.__saved = [];
  const downloads = { async save({ filename, data, mimeType }) { if (window.__declineDl) throw { code: 'declined' }; const str = data instanceof Uint8Array ? Array.from(data, b => String.fromCharCode(b)).join('') : String(data); window.__saved.push({ filename, mimeType: mimeType || '', data: str }); return { status: 'saved' }; } };
  window.claude = { use: async name => (init(), 0) || (name === 'db' ? db : name === 'user' ? user : name === 'downloads' ? (window.__noDl ? null : downloads) : null) };
})();
