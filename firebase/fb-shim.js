/* Firebase implementation of the small database / user / downloads API the site uses. */
const V = '10.14.1';
const base = 'https://www.gstatic.com/firebasejs/' + V + '/';
const fail = (msg) => { console.error(msg); window.__fbResolve({}); };
(async () => {
  const C = window.FIREBASE_CONFIG || {};
  if (!C.apiKey || /^PASTE/.test(C.apiKey)) return fail('Firebase is not configured yet: edit fb-config.js.');
  let A, F, U;
  try {
    [A, F, U] = await Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-firestore.js'), import(base + 'firebase-auth.js')]);
  } catch (e) { return fail('Could not load Firebase: ' + e); }
  const app = A.initializeApp(C);
  const fs = F.initializeFirestore(app, { ignoreUndefinedProperties: true });
  const auth = U.getAuth(app);
  const OWNER = String(window.LEAGUE_OWNER_EMAIL || '').trim().toLowerCase();

  // Firestore refuses writes the rules don't allow with "permission-denied"; the site expects "invalid_argument".
  const mapErr = (e) => (e && e.code === 'permission-denied') ? { code: 'invalid_argument', message: e.message, original: e } : e;
  const wrap = (p) => p.catch((e) => { throw mapErr(e); });
  const meta = (s) => ({ fromCache: !!s.metadata.fromCache, hasPendingWrites: !!s.metadata.hasPendingWrites });
  const dsnap = (s) => { const ex = s.exists(); return { id: s.id, exists: ex, data: () => (ex ? s.data() : undefined), metadata: meta(s) }; };
  const csnap = (q) => ({ docs: q.docs.map(dsnap), size: q.size, empty: q.empty, metadata: meta(q), docChanges: () => [] });
  const docApi = (path) => {
    const r = F.doc(fs, path);
    return {
      id: r.id, path,
      get: () => wrap(F.getDoc(r)).then(dsnap),
      set: (d) => wrap(F.setDoc(r, d)),
      update: (d) => wrap(F.setDoc(r, d, { merge: true })), // deep-merges nested objects, like the original platform
      delete: () => wrap(F.deleteDoc(r)),
      onSnapshot: (next, err) => F.onSnapshot(r, (s) => next(dsnap(s)), (e) => err && err(mapErr(e))),
    };
  };
  const colApi = (path) => {
    const r = F.collection(fs, path);
    return {
      path,
      doc: (id) => docApi(path + '/' + (id || F.doc(r).id)),
      get: () => wrap(F.getDocs(r)).then(csnap),
      onSnapshot: (next, err) => F.onSnapshot(r, (s) => next(csnap(s)), (e) => err && err(mapErr(e))),
    };
  };
  // A match edit must still be based on the version the coach saw. Firestore
  // repeats the check if another device commits while the dialog is saving.
  const writeChecked = (path, check, data, additions = [], merge = false) => wrap(F.runTransaction(fs, async tx => {
    const ref = F.doc(fs, path);
    const doc = await tx.get(ref);
    check(doc.exists() ? doc.data() : null);
    // Read every guarded document before the first transaction write.
    for (const [key, , verify] of additions) {
      if (!verify) continue;
      const related = await tx.get(F.doc(fs, key));
      verify(related.exists() ? related.data() : null);
    }
    if (data === null) tx.delete(ref);
    else tx.set(ref, data, { merge });
    for (const [key, value] of additions) tx.set(F.doc(fs, key), value);
  }));
  const db = { doc: docApi, collection: colApi, writeChecked };

  // Wait for Firebase to tell us who (if anyone) is signed in, then reload on any later change.
  const first = await new Promise((res) => { const off = U.onAuthStateChanged(auth, (u) => { off(); res(u); }); });
  let known = first ? first.uid : null;
  U.onAuthStateChanged(auth, (u) => { const id = u ? u.uid : null; if (id !== known) { known = id; location.reload(); } });
  const me = () => auth.currentUser;
  const isOwner = () => { const u = me(); return !!u && !!u.emailVerified && !!OWNER && String(u.email || '').toLowerCase() === OWNER; };
  window.__auth.email = first ? (first.email || '') : '';
  window.__auth.provider = first ? ((first.providerData || []).some(p => p.providerId === 'google.com') ? 'google' : (first.providerData || []).some(p => p.providerId === 'password') ? 'password' : 'other') : '';

  const user = {
    id: async () => (me() ? me().uid : null),
    isOwner: async () => isOwner(),
    can: async () => !!me(),
    canEdit: async () => isOwner(),
  };
  const downloads = {
    save: async ({ filename, data, mimeType }) => {
      const type = mimeType || (/\.pdf$/i.test(filename) ? 'application/pdf' : /\.json$/i.test(filename) ? 'application/json' : /\.html?$/i.test(filename) ? 'text/html' : 'text/plain');
      const bin = data instanceof Uint8Array || data instanceof ArrayBuffer || data instanceof Blob;
      const url = URL.createObjectURL(new Blob([data], { type: bin ? type : type + ';charset=utf-8' }));
      const a = document.createElement('a'); a.href = url; a.download = filename || 'download';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
      return { status: 'saved' };
    },
  };
  const authApi = {
    google: () => U.signInWithPopup(auth, new U.GoogleAuthProvider()),
    emailIn: (email, pw) => U.signInWithEmailAndPassword(auth, email, pw),
    emailUp: async (email, pw) => { const c = await U.createUserWithEmailAndPassword(auth, email, pw); try { await U.sendEmailVerification(c.user); } catch (e) {} return c; },
    reset: (email) => U.sendPasswordResetEmail(auth, email),
    out: () => U.signOut(auth),
    recent: async () => { const u = me(); if (!u) return false; const t = Date.parse(u.metadata && u.metadata.lastSignInTime || ''); return !!t && Date.now() - t < 4.5 * 60 * 1000; },
    deleteMe: () => U.deleteUser(me()),
  };
  window.__fbResolve({ db, user, downloads, auth: authApi });
})();
