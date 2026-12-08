# Match banners say the match type (League / Friendly) in small letters in the bottom left corner, as well as showing it by colour.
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
    ctx = b.new_context(viewport={'width': 1280, 'height': 900})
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
    put(page, 'matches/m1', {'kind': 'friendly', 'date': '2026-12-05', 'home': 'blues', 'away': 'reds', 'status': 'played', 'hs': 0, 'as': 0, 'hcas': 0, 'acas': 0, 'createdAt': 2})
    lab = lambda: page.eval_on_selector('#app .big.mhead', "e=>{const s=getComputedStyle(e,'::before'),b=e.getBoundingClientRect();return [s.content,s.position,s.left,s.bottom,b.width]}")
    go(page, 'match-m0'); l = lab(); assert l[0] == '"League"' and l[1] == 'absolute', l
    page.screenshot(path=f'{OUT}/r44_league_dark.png'); page.locator('#app .big.mhead').screenshot(path=f'{OUT}/r44_banner_dark.png')
    go(page, 'match-m1'); l = lab(); assert l[0] == '"Friendly"', l
    page.screenshot(path=f'{OUT}/r44_friendly_dark.png')
    page.evaluate("document.documentElement.dataset.theme='light'"); go(page, 'match-m1'); assert lab()[0] == '"Friendly"'
    page.screenshot(path=f'{OUT}/r44_friendly_light.png')
    go(page, 'home'); assert page.eval_on_selector('#app .big.mhead.hres', "e=>getComputedStyle(e,'::before').content") == '"Friendly"'   # latest result on the home page
    page.set_viewport_size({'width': 390, 'height': 844}); page.evaluate("document.documentElement.dataset.theme='dark'"); go(page, 'match-m0'); no_overflow(page)
    assert lab()[0] == '"League"'
    page.locator('#app .big.mhead').screenshot(path=f'{OUT}/r44_league_390.png')
    b.close()
print('ERRORS', errors)
