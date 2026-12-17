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
- Backgrounds: since December 2026 every page uses the grass-pitch picture (`pitch-bg.webp`, styles in `src/styles/03-matchday.css`). The per-race pictures (`assets/art-<race key>.webp`, `RACE_ART`) were retired at the commissioner's choice; the files are kept in case they come back (`tests/run18.py` and `run22.py` check the grass).
- Hosting moved from Netlify to Cloudflare in December 2026; the old https://tapiolabowl.netlify.app address is no longer the live site.
- Never put real secrets in the repo (it's public). The Firebase web config in `firebase/fb-config.js` is public by design.
