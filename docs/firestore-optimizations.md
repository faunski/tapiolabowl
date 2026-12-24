# Firestore & Site Efficiency Notes (Future Optimizations)

Audit date: 2026-12-08 (branch `gemini`, no runtime code changes made).

## Summary

- **Baseline health:** Clean. There are no runaway loops, duplicate listeners, background polling (`setInterval`), or write-triggered read storms. Once a tab is open, `onSnapshot` listeners only bill **1 read per changed document**.
- **Client performance:** `schedule()` batches updates into one `requestAnimationFrame`, `derive()` is memoized on `ver`, `picCache` prevents duplicate image fetches, and `listEdit()` debounces team-list writes by `900 ms`.
- **Current cold load cost:** **11 unbounded `onSnapshot` listeners** are attached once at boot (`src/index.html` lines 5999–6018) for every visitor, coach, and admin (`league`, `teams`, `players`, `matches`, `ledger`, `brackets`, `lists`, `members`, `roles`, `news`, `log`), plus lazy `pics/<id>.get()` calls (`hydratePics`, lines 4432–4437) for visible news images.
  - On a realistic test dataset (8 teams, 96 players, 24 matches, 60 ledger rows, 10 lists, 6 news + 4 pics, 150 log entries), a single fresh `#home` load bills **373 reads** (`0` writes).
  - Completely safe inside Firestore's **50,000 free reads/day** limit for a local league, unless dozens of cold reloads/refreshes happen daily or multi-season history grows large.

---

## High-Impact Optimizations to Consider Later

### 1. Lazy-load the `log` collection (admins only / on demand)
- **Current behavior (`src/index.html` lines 4775–4780 & 6017):**
  - `db.collection('log').onSnapshot(...)` downloads the entire change log (pruned only down to 250 entries once an admin exceeds 300) for **all** anonymous visitors and non-admin coaches on every page load, even though "Recent changes" is only shown to admins (`#home` fold / `#league` tab).
- **Optimization:**
  - Only attach the `log` listener if `adminUI()` / `isAdm()` is true—or even better, load recent log entries only when `#league` is visited or the `#rcFold` details box is opened.
- **Expected savings:** Immediately cuts **~40–60%** of reads on every cold page load across all users.
- **Done (2026-12-24):** the listener is attached only for admins, and only once they open a "Recent changes" box; the rules also limit reading `log` to admins (`tests/run90.py`).

### 2. Enable Firestore persistent local cache (IndexedDB)
- **Current behavior (`firebase/fb-shim.js` line 13):**
  - `F.initializeFirestore(app, { ignoreUndefinedProperties: true })` uses the default in-memory cache. Every page refresh, preview link, or mobile tab reload re-downloads all 11 collections from scratch.
- **Optimization:**
  - Switch to Firestore's IndexedDB persistent cache (`persistentLocalCache({ tabManager: persistentMultipleTabManager() })` or `persistentSingleTabManager` fallback), optionally combined with `updatedAt` delta or keeping existing listeners so unchanged documents are served from local disk cache at lower/faster cold-start cost.
  - *Note:* Verify Firestore billing behavior with persistent cache + full collection queries (for strict zero-read deltas on unchanged collections, add a `where('updatedAt', '>', lastSync)` sync strategy or limit queries).

### 3. Cache finished match `events` instead of re-subscribing
- **Current behavior (`src/index.html` `syncEvSub`, lines 5041–5047):**
  - Navigating to `#match-<id>`, `#pre-<id>`, `#live-<id>`, or `#post-<id>` attaches a subcollection listener on `matches/<mid>/events`. Leaving the match unsubscribes and wipes `EV.list`, so returning to the same played match re-reads every event document again.
- **Optimization:**
  - In `syncEvSub`, keep a per-match in-memory `Map` cache (`evCache`), and for already-played matches (`m.status === 'played'`), fetch once with `.get()` instead of keeping an active `onSnapshot` listener.

### 4. Increase Cloudflare Worker `.ics` calendar cache TTL (and narrow query)
- **Current behavior (`worker/index.js` lines 44 & 68):**
  - On cache miss, `/calendar/<id>.ics` reads `league/main`, all `teams` (with field mask `['name']`), and all `matches` (`MATCH_FIELDS`), cached for `900s` (15 min) per Cloudflare edge PoP (`caches.default`). Subscribed external calendar clients (Google/Apple Calendar) poll continuously in the background.
- **Optimization:**
  - Bump `'cache-control': 'public, max-age=3600'` (1 hour) or longer, and optionally filter archived / `kind == 'lists'` matches via Firestore `runQuery` if multi-season match counts grow large.

### 5. Additional Multi-Season / Scaling Notes
- **Avoid full reload on auth state change (`firebase/fb-shim.js` line 48):** Signing in/out triggers `location.reload()`, causing a second full read of all 11 collections. Updating auth state in-place without reloading avoids doubling reads on login.
- **Lazy-load `lists`, `ledger`, or archived seasons:** Currently `COLS` loads every one-off team list, treasury ledger entry, and archived-season match upfront. As seasons accumulate, lazy-loading `#lists`, `#team-*` ledgers, or archived seasons only when viewed keeps initial reads flat.
- **Bundle size watch (`site/index.html`):** Currently `~1.1 MB` uncompressed (`~250 KB` compressed over Cloudflare Brotli). Fine right now, but splitting rarely-used tools (e.g., `training.js`, `rules.js`, `roster-pdf.js`) into lazy-loaded chunks is easy if the file grows significantly later.
