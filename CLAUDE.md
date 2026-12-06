# Working on the Tapiola Blood Bowl site

Read `README.md` first for the layout. These are the working rules.

## The workflow the commissioner expects
1. Make the change in `src/` (or `firebase/`, `assets/`).
2. `python3 build.py`, then run the tests in `tests/` (`run.py` … `run13.py`, e.g. several in parallel). Each must end with `ERRORS []`; in `run.py` the single `{code: invalid_argument, message: denied}` line is expected. Add or update tests for anything new.
3. Look at screenshots (`tests/out/`) for visual changes: light, dark and a 390 px phone width.
4. Commit to `main` locally, but **don't push until the commissioner says so**. Every push to `main` is a Netlify production deploy, which costs 15 Netlify credits (free plan: 300 a month). Batch changes and push when asked. Netlify then builds and publishes https://tapiolabowl.netlify.app (site id `b30c9680-5fb1-43ba-8032-555389c6cb46`); check the deploy through the Netlify connector if it's available.
5. If `firebase/firestore.rules` changed, tell the commissioner to paste it into Firebase console → Firestore → Rules → Publish, and update the rules copy in `tests/fakefb.js` to match.

## Things to keep in mind
- The commissioner is not a programmer. Explain results in plain words; give click-by-click steps for anything they must do in Firebase, Netlify or GitHub.
- Game rules follow Blood Bowl Third Season. Verify costs, tables and SPP against sources before changing them; say so when unsure.
- Firestore can't store nested arrays or `undefined`. The test mocks flag both.
- The app also has a Claude-artifact build (`build/claude/`), which is no longer the live site; the live site is the Firebase one in `site/`.
- Per-race backgrounds: add `assets/art-<race key>.jpg` (about 1500 px wide, JPEG quality 80), a `:root[data-art=<key>]` CSS rule next to the others, and the key to `RACE_ART`.
- Never put real secrets in the repo (it's public). The Firebase web config in `firebase/fb-config.js` is public by design.
