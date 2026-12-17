# Match banners and match rows say the match type in small letters in the bottom left corner (League – Round 1, Friendly, Playoff, One-off friendly), and the middle line no longer repeats it; Final is red, Upcoming yellow.
import os as _os
REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.path.join(REPO, 'tests', 'out'); _os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
import re, json
from playwright.sync_api import sync_playwright
PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []
def go(page, h): page.goto(PAGE + '#' + h); page.wait_for_timeout(250)
def as_user(page, uid, owner, h='home'):
    st = page.evaluate('window.__store?Object.fromEntries(window.__store.entries()):{}')
    page.add_init_script('window.__seed=' + json.dumps({'store': st, 'uid': uid, 'owner': owner}))
    page.goto(PAGE + '#' + h); page.reload(); page.wait_for_timeout(400); page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')
def put(page, path, obj): page.evaluate("([p,o])=>window.claude.use('db').then(db=>db.doc(p).set(o))", [path, obj]); page.wait_for_timeout(30)
def fill(page, values):
    for name, val in values.items():
        if name == 'from': page.check(f'#dlgForm [name="from"][value="{val}"]'); continue
        loc = page.locator(f'#dlgForm [name="{name}"]'); t = loc.get_attribute('type'); tag = loc.evaluate('e=>e.tagName')
        if t == 'checkbox':
            if bool(val) != loc.is_checked(): loc.click()
        elif t == 'radio': page.check(f'#dlgForm [name="{name}"][value="{val}"]')
        elif tag == 'SELECT': loc.select_option(val)
        else: loc.fill(str(val))
def submit(page): page.click('#dsub'); page.wait_for_timeout(400)
def store(page, col):
    d = page.evaluate('Object.fromEntries([...window.__store.entries()])')
    return {k[len(col) + 1:]: v for k, v in d.items() if k.startswith(col + '/') and k.count('/') == col.count('/') + 1}
def no_overflow(page): assert page.evaluate('document.documentElement.scrollWidth') <= 391, page.evaluate('document.documentElement.scrollWidth')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    ctx = b.new_context(locale="en-GB", viewport={'width': 1280, 'height': 900})
    ctx.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx.add_init_script(path=REPO + '/tests/mock.js')
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.on('console', lambda m: errors.append('console: ' + m.text) if (m.type == 'error' and 'ERR_FAILED' not in m.text) or 'FSCHECK' in m.text else None)
    page.goto(PAGE); as_user(page, 'own', True)
    put(page, 'members/own', {'name': 'Boss', 'owner': True, 'createdAt': 1})
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'Season 1', 'started': True})
    put(page, 'teams/reds', {'name': 'Reds', 'raceKey': 'human', 'race': 'Human', 'rerolls': 3, 'rerollCost': 50, 'fans': 2, 'ownerId': 'own', 'c1': '#aa2222', 'c2': '#ffffff'})
    put(page, 'teams/blues', {'name': 'Blues', 'raceKey': 'orc', 'race': 'Orc', 'rerolls': 1, 'rerollCost': 60, 'fans': 3, 'ownerId': 'own', 'c1': '#2233aa', 'c2': '#ffffff'})
    put(page, 'matches/m0', {'kind': 'league', 'round': 1, 'date': '2026-12-01', 'home': 'reds', 'away': 'blues', 'status': 'played', 'hs': 2, 'as': 1, 'hcas': 1, 'acas': 0, 'createdAt': 1})
    for t, pre, pos in [('reds', 'r', 'Human Lineman'), ('blues', 'b', 'Orc Lineman')]:
        for i in range(2): put(page, f'players/{pre}{i}', {'teamId': t, 'num': i + 1, 'name': f'{t[:-1].title()}{i+1}', 'pos': pos, 'posKey': pos, 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 50, 'skills': '', 'status': 'active', 'adv': []})
    put(page, 'teams/reds', {'name': 'Reds', 'raceKey': 'human', 'race': 'Human', 'rerolls': 3, 'rerollCost': 50, 'fans': 2, 'ownerId': 'own', 'c1': '#aa2222', 'c2': '#ffffff', 'motto': 'Blood for the Blood Bowl!'})
    put(page, 'matches/m0', {'kind': 'league', 'round': 1, 'date': '2026-12-01', 'home': 'reds', 'away': 'blues', 'status': 'played', 'hs': 2, 'as': 1, 'hcas': 1, 'acas': 0, 'createdAt': 1, 'stats': {'r0': {'td': 2, 'mvp': 1}, 'b0': {'td': 1}}})
    put(page, 'matches/m1', {'kind': 'friendly', 'date': '2026-12-05', 'home': 'blues', 'away': 'reds', 'status': 'played', 'hs': 0, 'as': 0, 'hcas': 0, 'acas': 0, 'createdAt': 2})
    put(page, 'matches/m2', {'kind': 'league', 'round': 2, 'date': '2026-12-20', 'home': 'blues', 'away': 'reds', 'status': 'scheduled', 'createdAt': 3})
    tag = lambda sel='#app .big.mhead': page.locator(sel + ' .mktag').first.inner_text()
    box = lambda sel: page.eval_on_selector(sel, "e=>{const b=e.getBoundingClientRect(),c=e.closest('.big,.fx').getBoundingClientRect();return [b.left-c.left,c.bottom-b.bottom,b.width]}")
    bg = lambda sel: page.eval_on_selector(sel, 'e=>getComputedStyle(e).color')
    rgb = lambda sel: [int(x) for x in re.findall(r'\d+', bg(sel))[:3]]
    red = lambda c: c[0] >= 200 and c[1] <= 150 and c[2] <= 160          # clearly red
    yellow = lambda c: c[0] >= 200 and c[1] >= 180 and c[2] <= 140       # clearly yellow
    go(page, 'match-m0'); assert tag().lower() == 'league – round 1', tag()
    meta = page.inner_text('#app .big.mhead .meta'); assert 'round 1' not in meta.replace(tag(), '').lower() and '1 Dec 2026' in meta, meta
    l = box('#app .big.mhead .mktag'); assert l[0] < 40 and l[1] < 30, l   # bottom left corner
    assert red(rgb('#app .big.mhead .sb-st.final')), bg('#app .big.mhead .sb-st.final')   # Final in red
    page.locator('#app .big.mhead').screenshot(path=f'{OUT}/r44_banner_dark.png')
    go(page, 'match-m1'); assert tag().lower() == 'friendly'
    assert 'Friendly' not in page.inner_text('#app .big.mhead .meta').replace(tag(), '')
    go(page, 'match-m2'); assert tag().lower() == 'league – round 2'
    assert yellow(rgb('#app .big.mhead .sb-st.up')), bg('#app .big.mhead .sb-st.up')   # Upcoming in yellow
    page.locator('#app .big.mhead').screenshot(path=f'{OUT}/r44_banner_up.png')
    # the home page: latest result banner and every row under Coming up and Latest results
    go(page, 'home'); assert tag('#app .big.mhead.hres').lower() == 'friendly'
    rows = page.locator('#app .fx'); tags = [rows.nth(i).locator('.mktag').inner_text().lower() for i in range(rows.count())]
    assert 'league – round 2' in tags and 'league – round 1' in tags and len(tags) == rows.count(), tags
    page.screenshot(path=f'{OUT}/r44_home_dark.png', full_page=True)
    # Gemini's match details (scorers, MVPs, team value, mottos) sit above the bottom line; the type tag stays below them
    go(page, 'fixtures')
    for i in range(page.locator('#app .fx').count()):
        fx = page.locator('#app .fx').nth(i)
        if fx.locator('.fx-sub').count():
            sb, tb = fx.locator('.fx-sub').bounding_box(), fx.locator('.mktag').bounding_box()
            assert tb['y'] >= sb['y'] + sb['height'] - 1, (i, sb, tb)
    assert 'Red1 ×2' in page.inner_text('#app') and page.locator('#app .fx .mktag').count() == 3
    page.screenshot(path=f'{OUT}/r44_fixtures_dark.png', full_page=True)
    page.evaluate("document.documentElement.dataset.theme='light'"); go(page, 'home'); page.screenshot(path=f'{OUT}/r44_home_light.png', full_page=True)
    go(page, 'fixtures'); assert page.locator('#app .fx .mktag').count() == page.locator('#app .fx').count() == 3
    page.screenshot(path=f'{OUT}/r44_fixtures_light.png', full_page=True)
    page.set_viewport_size({'width': 390, 'height': 844}); page.evaluate("document.documentElement.dataset.theme='dark'")
    for h in ['match-m0', 'home', 'fixtures']:
        go(page, h); no_overflow(page)
    go(page, 'match-m0'); page.locator('#app .big.mhead').screenshot(path=f'{OUT}/r44_league_390.png')
    go(page, 'home'); page.screenshot(path=f'{OUT}/r44_home_390.png', full_page=True)
    go(page, 'fixtures'); page.screenshot(path=f'{OUT}/r44_fixtures_390.png', full_page=True)
    b.close()
print('ERRORS', errors)
