// Stand-in for the Firebase JS SDK (app/firestore/auth modules), test only.
// One file serves all three module URLs; data and the signed-in user persist in localStorage like the real SDK.
const W = window;
if (!W.__FB) {
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } };
  const st = { store: new Map(Object.entries(load('__fkStore', {}))), accounts: load('__fkAcc', {}), user: load('__fkUser', null), listeners: new Set(), authCbs: new Set() };
  st.save = () => { localStorage.setItem('__fkStore', JSON.stringify(Object.fromEntries(st.store))); localStorage.setItem('__fkAcc', JSON.stringify(st.accounts)); localStorage.setItem('__fkUser', JSON.stringify(st.user)); };
  W.__FB = st;
}
const S = W.__FB;
const OWNER = 'boss@example.com';
const clone = (o) => o === undefined ? undefined : JSON.parse(JSON.stringify(o));
const err = (code, message) => Object.assign(new Error(message || code), { code });

// ---------- rules (JS copy of firestore.rules) ----------
const role = (uid) => S.store.get('roles/' + uid)?.role || 'none';
const who = () => {
  const u = S.user; const uid = u?.uid;
  const isOwner = !!u && u.emailVerified && String(u.email).toLowerCase() === OWNER;
  const isAdmin = isOwner || (!!u && role(uid) === 'admin');
  return { u, uid, isOwner, isAdmin, isCoach: isAdmin || (!!u && role(uid) === 'coach') };
};
function canRead(path) { // a document or a whole collection; everything is public except these two
  const { u, uid, isAdmin } = who(); const seg = path.split('/');
  if (seg[0] === 'log') return isAdmin;
  if (seg[0] === 'memberMeta') return isAdmin || (!!u && uid === seg[1]);
  return true;
}
const readable = (path) => { if (!canRead(path)) throw err('permission-denied', 'Missing or insufficient permissions.'); };
function allowed(path, oldD, newD) { // newD null => delete
  const { u, uid, isOwner, isAdmin, isCoach } = who(); const seg = path.split('/');
  const c = seg[0];
  if (['league', 'brackets'].includes(c)) return isAdmin;
  if (c === 'ledger') return !newD ? isAdmin : (oldD ? isAdmin : isCoach);
  if (['teams', 'players', 'matches'].includes(c)) return isCoach;
  if (c === 'news') { if (!newD) return isAdmin || (isCoach && oldD?.by === uid); if (!oldD) return isCoach && newD.by === uid; return isAdmin || (isCoach && oldD.by === uid && newD.by === uid); }
  if (c === 'pics') { if (!newD) return isAdmin || (isCoach && oldD?.by === uid); if (oldD) return false; return isCoach && newD.by === uid && typeof newD.data === 'string' && newD.data.length < 900000; }
  if (c === 'log') { if (!newD) return isAdmin; if (oldD) return false; return isCoach && newD.by === uid; }
  if (c === 'lists') {
    if (!newD) return isAdmin || (isCoach && oldD?.ownerId === uid);
    if (!oldD) return isCoach && newD.ownerId === uid;
    return isAdmin || (isCoach && oldD.ownerId === uid && newD.ownerId === uid);
  }
  if (c === 'members') { if (!newD) return isOwner || (!!u && uid === seg[1]); return isOwner || (isAdmin && oldD?.owner !== true && newD.owner !== true) || (!!u && uid === seg[1] && newD.owner !== true); }
  if (c === 'memberMeta') return isAdmin || (!!u && uid === seg[1]);
  if (c === 'roles') { if (!newD) return isOwner || (!!u && uid === seg[1]); return isOwner || (isAdmin && uid !== seg[1] && ['coach', 'removed'].includes(newD.role) && oldD?.role !== 'admin'); }
  return false;
}
// ---------- firestore ----------
const parent = (p) => p.split('/').slice(0, -1).join('/');
const deepMerge = (t, s) => { for (const [k, v] of Object.entries(s)) { if (v && typeof v === 'object' && !Array.isArray(v) && t[k] && typeof t[k] === 'object' && !Array.isArray(t[k])) deepMerge(t[k], v); else t[k] = v; } return t; };
const stripUndef = (o) => JSON.parse(JSON.stringify(o));
const hasUndef = (v) => { if (v === undefined) return true; if (Array.isArray(v)) return v.some(hasUndef); if (v && typeof v === 'object') return Object.values(v).some(hasUndef); return false; };
const checkData = (d) => { const walk = (v, inArr) => { if (Array.isArray(v)) { if (inArr) throw err('invalid-argument', 'Nested arrays are not supported'); v.forEach((x) => walk(x, true)); } else if (v && typeof v === 'object') Object.values(v).forEach((x) => walk(x, false)); }; walk(d, false); };
const meta = { fromCache: false, hasPendingWrites: false };
const docSnap = (path) => { const d = S.store.get(path); return { id: path.split('/').pop(), exists: () => d !== undefined, data: () => clone(d), metadata: meta }; };
const colSnap = (col) => { const docs = [...S.store.keys()].filter((p) => parent(p) === col).sort().map(docSnap); return { docs, size: docs.length, empty: !docs.length, metadata: meta }; };
const notify = () => { for (const l of S.listeners) setTimeout(() => l(), 0); };
const rid = () => Math.random().toString(36).slice(2, 12);
export function initializeApp(c) { if (!c || !c.apiKey) throw err('app/invalid', 'no config'); return { options: c }; }
export function initializeFirestore(app, opts) { W.__FBopts = opts; return { app }; }
export function getFirestore(app) { return { app }; }
export function collection(fs, path) { if (path.split('/').length % 2 !== 1) throw err('invalid-argument', 'bad collection ' + path); return { type: 'collection', path, id: path.split('/').pop() }; }
export function doc(a, path) {
  if (a && a.type === 'collection' && path === undefined) { const p = a.path + '/' + rid(); return { type: 'doc', path: p, id: p.split('/').pop() }; }
  if (path.split('/').length % 2 !== 0) throw err('invalid-argument', 'bad doc ' + path); return { type: 'doc', path, id: path.split('/').pop() };
}
export async function getDoc(r) { readable(r.path); return docSnap(r.path); }
export async function runTransaction(fs, fn) {
  const reads = new Map(), writes = [];
  const result = await fn({
    async get(ref) {
      readable(ref.path);
      reads.set(ref.path, S.store.get(ref.path));
      return docSnap(ref.path);
    },
    set(ref, data, opts) {
      const current = S.store.get(ref.path);
      writes.push([ref, opts?.merge ? deepMerge(clone(current) || {}, data) : data]);
    },
    delete(ref) { writes.push([ref, null]); },
  });
  for (const [path, original] of reads) {
    if (original !== S.store.get(path)) throw err('aborted', 'Concurrent update');
  }
  for (const [ref, data] of writes) {
    checkData(data);
    if (!allowed(ref.path, S.store.get(ref.path), data)) throw err('permission-denied', 'Write refused');
  }
  for (const [ref, data] of writes) {
    if (data === null) S.store.delete(ref.path);
    else S.store.set(ref.path, stripUndef(data));
  }
  S.save(); W.__fkWrites = (W.__fkWrites || 0) + writes.length; notify();
  return result;
}
export async function getDocs(r) { readable(r.path); return colSnap(r.path); }
export async function setDoc(r, data, opt) {
  if (!W.__FBopts?.ignoreUndefinedProperties && hasUndef(data)) throw err('invalid-argument', 'undefined');
  checkData(data);
  const old = S.store.get(r.path); const nd = opt && opt.merge ? deepMerge(clone(old) || {}, stripUndef(data)) : stripUndef(data);
  if (!allowed(r.path, old, nd)) throw err('permission-denied', 'Missing or insufficient permissions.');
  S.store.set(r.path, nd); S.save(); W.__fkWrites = (W.__fkWrites || 0) + 1; notify();
}
export async function deleteDoc(r) { const old = S.store.get(r.path); if (!allowed(r.path, old, null)) throw err('permission-denied', 'Missing or insufficient permissions.'); S.store.delete(r.path); S.save(); notify(); }
export function onSnapshot(r, next, error) {
  let last = null;
  const fire = () => {
    if (!canRead(r.path)) { S.listeners.delete(fire); if (error) error(err('permission-denied', 'Missing or insufficient permissions.')); return; }   // refused, or no longer allowed: the listener ends
    const snap = r.type === 'doc' ? docSnap(r.path) : colSnap(r.path); const key = JSON.stringify(r.type === 'doc' ? snap.data() : snap.docs.map((d) => [d.id, d.data()])); if (key !== last) { last = key; next(snap); }
  };
  S.listeners.add(fire); setTimeout(fire, 5); return () => S.listeners.delete(fire);
}
// ---------- auth ----------
const authObj = { get currentUser() { return S.user; } };
const stamp = (u) => u && Object.assign(u, { metadata: { lastSignInTime: new Date(W.__fakeSignInAt || Date.now()).toUTCString() } });
const setUser = (u) => { stamp(u); S.user = u; S.save(); for (const cb of [...S.authCbs]) setTimeout(() => cb(u), 0); };
export function getAuth() { return authObj; }
export function onAuthStateChanged(a, cb) { S.authCbs.add(cb); setTimeout(() => cb(S.user), 0); return () => S.authCbs.delete(cb); }
export class GoogleAuthProvider {}
export async function signInWithPopup() { const g = W.__fakeGoogle; if (!g) throw err('auth/popup-closed-by-user'); const u = { uid: 'g_' + g.email.replace(/\W/g, ''), email: g.email, emailVerified: true }; setUser(u); return { user: u }; }
export async function createUserWithEmailAndPassword(a, email, pw) { if (pw.length < 6) throw err('auth/weak-password'); if (S.accounts[email]) throw err('auth/email-already-in-use'); const u = { uid: 'e_' + email.replace(/\W/g, ''), email, emailVerified: false }; S.accounts[email] = { pw, u }; setUser(u); return { user: u }; }
export async function signInWithEmailAndPassword(a, email, pw) { const acc = S.accounts[email]; if (!acc || acc.pw !== pw) throw err('auth/invalid-credential'); setUser(acc.u); return { user: acc.u }; }
export async function sendEmailVerification() { localStorage.setItem('__fkVerify', String(+(localStorage.getItem('__fkVerify') || 0) + 1)); }
export async function sendPasswordResetEmail(a, email) { W.__fkReset = email; }
export async function signOut() { setUser(null); }
export async function deleteUser(u) { for (const [e, a] of Object.entries(S.accounts)) if (a.u.uid === u.uid) delete S.accounts[e]; localStorage.setItem('__fkDeleted', u.uid); setUser(null); }
