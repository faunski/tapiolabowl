# Tapiola Blood Bowl

League site for the Tapiola Blood Bowl league: teams and rosters (Blood Bowl Third Season data for 32 races), fixtures, standings, playoffs, leaders, a live match screen with pre-game and post-game helpers, one-off EuroBowl 2026 / World Cup 2027 / custom-budget team lists (with variants), coach accounts with approval, team logos and per-race artwork.

Live site: https://tapiolabowl.org (Firebase for data and sign-in, Cloudflare Workers for hosting). The same site is also at https://tapiolabowl.jaantila-samuel.workers.dev.

## How it's built

It's a plain single-page app with no framework and no npm packages.

| Path | What it is |
|---|---|
| `src/index.html` | The whole app: CSS, markup and the main script. `/*@DATA@*/` marks where the data files get inlined. |
| `src/data.js` | Rules data: `TEAMS` (Third Season rosters), skills, EuroBowl and World Cup rulesets, inducements. |
| `src/skills.js` | The skill glossary: a short summary of every Third Season skill and trait (`SKILL_INFO`), written for this site and checked against the BB2025 texts on bbtc.pl. `[Name]` in a summary links to that skill. |
| `src/emblems.js` | Race emblems: one small vector badge per race (`RACE_EMBLEM`, colour + SVG drawing), drawn by `raceEmblem(race, size)`. Shown next to team-list names, on the Teams page, race pages and team-list friendlies. |
| `src/rules.js` | The Rules section (`BBRules`): 13 Third Season chapters with pitch diagrams (`#rules`, `#rule-<id>`), NAF competitive rulings (`#rules-naf`), and Downloads (`#rules-downloads`: printable cheat sheet, 1:1 range ruler and templates, NAF sheet, skills & traits list, blank roster). Inlined with the data files. Skills live in the skill glossary only (`#skills`, the old `#rule-skills-traits` chapter address opens it); the Rules search and the skills printout use the glossary's texts (`SKILL_INFO`), and `SKILL_BASICS` is the "How skills and traits work" box on the glossary page. |
| `src/training.js` | The Training ground (`#training`): a practice pitch with drag-and-drop players for tackle zones, dodging, blocking (assists, Guard) and passing (range bands, interceptions). `build.py` inlines it at `/*@TRAINING@*/` inside the main script, so it can use the app's helpers. |
| `src/names.js` | The race- and position-aware player name generator (`NG`). |
| `src/ics.js` | Builds calendar files (.ics) of matches. Used by the page (download buttons) and by the Worker. |
| `worker/index.js` | The Cloudflare Worker: serves the calendar feeds `/calendar/league.ics` and `/calendar/<team id>.ics` (read from Firestore's public REST API, cached 15 minutes); every other address is a file from `site/`. |
| `assets/downloads/` | Extra files (PDFs) for Rules → Downloads; list them in `CUSTOM_DOWNLOADS` in `src/rules.js`. Copied to `site/downloads/` when it has anything besides its README. |
| `assets/` | Background and banner pictures, the home-screen app files (`manifest.webmanifest`, `icon-*.png`, `apple-touch-icon.png`) and the link-preview picture (`og-image.jpg`, 1200×630). Per-race backgrounds are `art-<race key>.jpg`, switched on in `RACE_ART` in `src/index.html`; match pages show the two teams' pictures side by side. |
| `firebase/fb-config.js` | Firebase project settings and the commissioner's email. Public by design; the rules protect the data. |
| `firebase/fb-boot.js`, `fb-shim.js` | Give the app its storage, user and downloads API (`claude.use('db')`, `'user'`, `'downloads'`), implemented on Firebase. |
| `firebase/firestore.rules` | Security rules. Paste into Firebase console → Firestore → Rules after any change. |
| `build.py` | Builds `site/` (what Cloudflare publishes) and `build/claude/` (single-file version, also used by tests). Python standard library only. |
| `tests/` | Browser tests (Playwright + Chrome). `mock.js` fakes the storage API, `fakefb.js` fakes the Firebase SDK, including a copy of the security rules. |

| `wrangler.jsonc` | Cloudflare Worker settings: the Worker's name, `worker/index.js` as its code, `site/` as its static files, and the `tapiolabowl.org` / `www.tapiolabowl.org` custom domains. |

Cloudflare (Workers Builds, connected to this GitHub repo) runs `python3 build.py` and then `npx wrangler deploy` on every push to `main`, which publishes `site/` as the Worker `tapiolabowl`. Pushes to other branches get a preview address instead. The free plan has 3,000 build minutes a month and a build takes well under a minute, so pushing is effectively free. Visitor requests for the static files are free and unlimited.

## Working on it

```bash
python3 build.py                 # build
cd tests && python3 run.py       # main suite; also run2.py … run40.py
node tests/worker-test.mjs       # the calendar Worker (run26.py runs it too)
```

Every test ends by printing `ERRORS [...]`; an empty list means it passed. In `run.py` the one `invalid_argument` line is expected, because that test checks a refused write on purpose. Set `CHROME=/path/to/chrome` if Chrome isn't at `/usr/bin/google-chrome`.

Rules of the road:
- Data lives in Firestore collections: `league` (doc `main`), `teams`, `players`, `matches` (with `events` subcollections for live matches), `ledger`, `brackets`, `lists`, `members`, `roles`. Firestore can't store arrays inside arrays or `undefined`; the tests check every write for this.
- Roles: the commissioner (owner email in `fb-config.js` and the rules) is always admin. `roles/<uid>.role` is `pending`, `coach`, `admin` or `removed`. Approved coaches can write game data; league settings, brackets and approvals are admin-only. Keep `firestore.rules` and the rules copy in `tests/fakefb.js` in step.
- Every value that comes from the database goes through `esc()` before it becomes HTML.
- League phases: until `league/main.started` is true ("Start the league" on the League tab) teams are being built: firing a player refunds `player.paid`, and re-rolls cost the normal price. Staff and re-rolls removed before the start refund in full what was paid (`team.staffPaid`). Afterwards: no refunds for players or staff, and re-rolls cost double.
- Seasons: "End season" on the League tab stores the final table in `league/main.seasons`, marks that season's matches and brackets with `archived: <season name>` (they still count for players, winnings and treasury, but not for standings or fixtures), and can redraft (treasury set to a budget, staff cleared, players `status: 'unsigned'` with a `resign` price until re-signed or let go).
- Change log: the `log` collection (one entry per action: `text`, `href`, `by`, `name`, `at`), read separately from the main collections so the site still loads if the rules don't allow it. Admin clients trim it to 250 entries.
- News: `news` (title, text, optional `mid`, picture ids) and `pics` (one shrunk JPEG data URL each, under 600 KB, loaded only when shown). Match stories are news items with `mid`, written in post-game step 7 or from the match page. Both are read separately, like `log`.
- Undo: `undoToast()` puts the previous documents back and deletes the treasury entries the action created.
- Career events and injuries added by hand live on the player (`ev`, `inj`) and are counted in `derive()` alongside match reports.
- Game rules follow Blood Bowl Third Season. Check the rulebook before changing costs, tables or SPP.
- Calendars: matches only have a date, so they are all-day events. Phones subscribe to the feed addresses (webcal://…), so new and moved fixtures appear by themselves. The Firebase project id is written in `worker/index.js` as well as in `firebase/fb-config.js`.
- Team lists: EuroBowl Flowing Funds are one shared pool. Going over the team budget, the Skill Gold or both draws on it automatically; the list is only over budget when the overspend adds up to more than the Flowing Funds. Rules data (tiers, budgets, SPP, inducement prices and limits) was checked against bbtc.pl's EuroBowl 2026 and World Cup 2027 v3.0 rulesets in December 2026.
- Matches page: two parts. "Upcoming matches" holds everything not played yet (soonest date first, undated last); "Past matches" holds every match with a result, newest first, whatever its date says, so a result entered for a wrongly dated match still lands there. Both keep the usual round / Playoffs / Friendlies cards, ordered by their matches' dates. The Show filter hides the part that doesn't apply (`tests/run36.py`).
- Mottos: teams and players can have a `motto` (up to 120 characters), shown in quotation marks in a handwriting font (Dancing Script, from Google Fonts) at the right of the banner. Coaches who can edit the team click that space on the banner to set, change or remove it; while there is none it reads "Set up a motto here", which the ✕ hides (`mottoHint: false`; the space stays clickable and the motto dialog can bring the text back). `tests/run37.py`.
- Player links always open the player page at the top, even when it's the page you came from before (normally a link to the previous page counts as going back to where you were).
- Match day (shared live): opening the pre-game sets `phase: 'pre'` on the match; fan rolls, weather and line-ups are saved on `m.pre` as they're made, so everyone watching sees them. A roll is locked once made (`d3HLock`/`d3ALock`/`wxLock`: how, by, name); admins can reset it. Someone on the match page is moved along when the game moves to pre-game, live or post-game. Post-game choices are shared through `m.postState`. Live: a Turnover button for the team whose turn it is; an own-team injury in that team's turn, or an interception in the opponent's turn, ends the turn by itself (`e.to: true`, shown as "turnover" in the feed). Non-admin dice rolls in the live dialogs are locked and logged. `tests/run39.py`.
- Appearance: Profile → Appearance picks Device / Light / Dark, kept in this browser (`localStorage['tbb-theme']`).
- Quick reference (book button on the live match, the rules pages and the Training ground): tabs for Passing, Weather & Kick-off, Injury & Casualty, Prayers to Nuffle and an odds calculator (`passChartDlg(tab)`; a `data-tab` on a `passChart` button opens that tab).
- Live tracker: each side of the live match shows its team re-rolls (from the roster, plus +1 for in-match bonuses), the Apothecary (hired, or Wandering Apothecaries) and Bribes (from inducements), saved as `rrH/rrA`, `rrMaxH/rrMaxA`, `apoH/apoA`, `bribeH/bribeA` on `m.live`. Re-rolls go back to the roster number at half-time.
- Star titles: Experienced, Veteran, Emerging Star, Star, Super Star, Legend follow the number of advancements bought (the rows of the Third Season Advancement table), not SPP.
- An unplayed match shows a "Tale of the tape" preview; the Leaders page has Season awards.
- One-off friendlies: games between two team lists, added with "Add match" → type "One-off friendly" (only team lists can be picked). Stored in `matches` with `kind: 'lists'` (home and away are list ids, with `homeName`/`homeRace`/`homeCoach` copied in so they survive a list being deleted). The loader moves them out of `S.data.matches` into `S.lfx`, so standings, records, leaders, SPP, treasuries and the Worker's calendar feeds never count them; they do show on the Matches page (own purple group), the home page's Coming up / Latest results and the match calendar. Played on their own page `#lfx-<id>`: Start the game, tap Touchdown / Casualty per side (optional player, kept in `ev`), End the game. No MVP, injuries, SPP or winnings. "Edit result" can also enter a final score directly.
- "My team" panel: the signed-in coach's league teams (with upcoming games) and, in a second box below, their team lists. On screens 1760 px and wider both boxes sit at the left edge; otherwise the "My team" button in the header opens them as a drawer (it reads "My team lists" for a coach with lists only).
- Skill glossary: `#skills` (search and category filter) and `#skill-<key>` (one entry, key = `normSk` of the name). After each page is drawn, `skillPass()` turns skill names in `.skills`, `.rsk`, `.b-sk` and player-page chips into links; a click opens a small card (`#skPop`, a popover, so it also works over dialogs). The site search finds skills, and the advancement picker shows what the chosen skill does. It is a sub-page of Rules (the Rules tab stays lit, and the Rules sub-menu has a "Skill glossary" button). Two views of the same entries: Cards (with the positions that start with each skill) or List (one row per skill: name, category, active/passive, summary); the choice is kept per device (localStorage `tbb-gloss-view`), and search and the category buttons work in both.
- Team-list variants: lists sharing a `group` (the id of the first list) are variants of one team; `vname` is the variant's own name (unnamed: "Original" / "Variant N"). A list with no variants shows only a "＋ New variant" button; once there are several, a menu at the top switches between them. Renaming the team or coach renames every variant. The variant you were last on opens from the overview and side panel: remembered per device (localStorage `tbb-variant`) and, for your own lists, as `pickedAt` on the list so your other devices follow. Each list saves on its own timer, and pending edits are saved at once when you leave the page.
- Custom ruleset (`rules: 'custom'`): the coach sets the treasury in `budget` (k). Everything — players, extra skills (primary 20k, secondary 40k, elite 30k/50k as in EuroBowl), staff, inducements, Star Players — comes out of it; no tiers or stack limits.
- Match calendar: for coaches every day is clickable, and the chosen day shows "＋ Add a match", which opens the Add match form with that date filled in (`matchForm(null, date)`). Visitors only see days that have matches as buttons.
- Stat blocks: `#block-<list id>` (team lists) and `#teamblock-<team id>` (league teams) show the roster to read at the table instead of a printout. They use the same data as the printable sheets (`listSheetData`, `teamSheetData`); on a phone each player becomes a small card with the stats in a row of boxes. A team list's stat block hides the site menu and side panels (`html[data-blk]`) and leaves out the extra-skill cost line; Back returns to the top of the list.
- Training ground: `#training`, a menu tab open to everyone. Four practices (tackle zones, dodging, blocking, passing) plus an empty pitch; drag players or move them with the arrow keys, tap to choose who acts, tick skills per player. Nothing is written to Firestore; the pitch is kept per device in localStorage `tbb-training`. On phones the pitch turns upright. Pass ranges come from `PASS_CHART` / `passBand()` in `src/data.js`: the Third Season range chart the commissioner supplied (December 2026), copied square by square (in a straight line: quick 1–3, short 4–6, long 7–10, long bomb 11–13). The passing range chart popup (the ball button in the header), the printable chart in Rules → Downloads and the pitch shading all read it, so they can't disagree; change ranges there only. Not yet checked against the rulebook (marked on the page): the −3 interception modifier. Tested by `run33.py`.
- Backups: "Download backup" stores the time in `league/main.lastBackup`; admins get a reminder on the home page once results pile up after it.
- Run the tests before pushing. A push to `main` goes live straight away.

## First-time setup

See `firebase/SETUP-GUIDE.html` (create Firestore, paste rules, enable Google and email sign-in, add the site address to Firebase's authorised domains).
