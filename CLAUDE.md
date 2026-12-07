# Working on the Tapiola Blood Bowl site

Read `README.md` first for the layout. These are the working rules.

## The workflow the commissioner expects
1. Make the change in `src/` (or `firebase/`, `assets/`).
2. `python3 build.py`, then run the tests in `tests/` (`run.py`, `run2.py` and onwards, e.g. several in parallel). Each must end with `ERRORS []`; in `run.py` the single `{code: invalid_argument, message: denied}` line is expected. Add or update tests for anything new.
3. Look at screenshots (`tests/out/`) for visual changes: light, dark and a 390 px phone width.
4. Commit to `main` locally and **push when the commissioner says so** (ask if unsure). Every push to `main` goes live: Cloudflare Workers Builds runs `python3 build.py` and `npx wrangler deploy` and publishes `site/` to https://tapiolabowl.org (Worker `tapiolabowl`, settings in `wrangler.jsonc`). Pushes are cheap (free plan: 3,000 build minutes a month, about half a minute per build), so there's no need to hold changes back to save credits. Check the build through the Cloudflare connector if it's available (Workers Builds API for the Worker; it fails if `python3 build.py` or `wrangler deploy` fails).
5. If `firebase/firestore.rules` changed, tell the commissioner to paste it into Firebase console → Firestore → Rules → Publish, and update the rules copy in `tests/fakefb.js` to match.

## Things to keep in mind
- The commissioner is not a programmer. Explain results in plain words; give click-by-click steps for anything they must do in Firebase, Cloudflare or GitHub.
- Game rules follow Blood Bowl Third Season. Verify costs, tables and SPP against sources before changing them; say so when unsure.
- Firestore can't store nested arrays or `undefined`. The test mocks flag both.
- The app also has a Claude-artifact build (`build/claude/`), which is no longer the live site; the live site is the Firebase one in `site/`.
- Per-race backgrounds: add `assets/art-<race key>.jpg` (about 1500 px wide, JPEG quality 80), a `[data-art=<key>]` CSS rule next to the others, and the key to `RACE_ART`. The same picture is then used on that race's team pages and on its side of match pages (home team left, away team right, fading together; a race without a picture shows the league picture on its side).
- Blood splatters on panels, tiles, the menu bar and page margins come from `tools/splatters.py`, which writes the block between `/* SPLATTERS START` and `/* SPLATTERS END */` in `src/index.html`. Change the shapes, sizes or strength there and rerun it; `python3 tools/splatters.py --remove` takes them all off (the commissioner wasn't sure about them yet). `splatTag()` numbers the panels (`data-sp`) so neighbours get different splatters.
- Hosting moved from Netlify to Cloudflare in December 2026; the old https://tapiolabowl.netlify.app address is no longer the live site.
- Never put real secrets in the repo (it's public). The Firebase web config in `firebase/fb-config.js` is public by design.
