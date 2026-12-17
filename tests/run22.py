# Check the shared pitch across all teams with archived race artwork and every paired fixture.
import os as _os
REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.path.join(REPO, 'tests', 'out'); _os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
import re, json
from playwright.sync_api import sync_playwright
PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []
def fill(page, values):
    for name, val in values.items():
        loc = page.locator(f'#dlgForm [name="{name}"]'); t = loc.get_attribute('type'); tag = loc.evaluate('e=>e.tagName')
        if t == 'checkbox':
            if bool(val) != loc.is_checked(): loc.click()
        elif tag == 'SELECT': loc.select_option(val)
        else: loc.fill(str(val))
def submit(page): page.click('#dsub'); page.wait_for_timeout(250)
def dlg(page): return page.evaluate('document.getElementById("dlg").open')
def text(page): return page.inner_text('#app')
def go(page, h): page.goto(PAGE + '#' + h); page.wait_for_timeout(250)
def store(page, col):
    d = page.evaluate('Object.fromEntries([...window.__store.entries()])')
    return {k[len(col) + 1:]: v for k, v in d.items() if k.startswith(col + '/') and k.count('/') == col.count('/') + 1}
def as_user(page, uid, owner, h='home'):
    st = page.evaluate('window.__store?Object.fromEntries(window.__store.entries()):{}')
    page.add_init_script('window.__seed=' + json.dumps({'store': st, 'uid': uid, 'owner': owner}))
    page.goto(PAGE + '#' + h); page.reload(); page.wait_for_timeout(400); page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')
def put(page, path, obj): page.evaluate("([p,o])=>window.claude.use('db').then(db=>db.doc(p).set(o))", [path, obj]); page.wait_for_timeout(30)
def tiles(page): return page.eval_on_selector_all('#app .tile .v', 'es=>es.map(e=>e.innerText.replace(/\\n/g,""))')


def check_pitch(page):
    assert 'pitch-bg.webp' in page.evaluate("getComputedStyle(document.querySelector('.bgart'),'::before').backgroundImage")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert 'Something went wrong' not in page.inner_text('#app')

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
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'Season 1'})
    as_user(page, 'own', True, 'home'); page.wait_for_timeout(300)
    data = open(REPO + '/src/data.js', encoding='utf8').read()
    keys = sorted(f[4:-5] for f in _os.listdir(REPO + '/assets') if f.startswith('art-') and f.endswith('.webp'))
    races = dict(re.findall(r"^'([a-z-]+)':R_\('([^']+)'", data, re.M))
    assert page.evaluate("""async()=>{const i=new Image();i.src='pitch-bg.webp';await i.decode();return i.naturalWidth>=1500}""")
    assert len(keys) == 22 and all(k in races for k in keys), keys   # every key is a real race
    for k in keys: assert _os.path.exists(f'{REPO}/assets/art-{k}.webp') and _os.path.exists(f'{REPO}/site/art-{k}.webp'), k
    for i, k in enumerate(keys): put(page, f'teams/t{i}', {'name': races[k] + ' XI', 'raceKey': k, 'race': races[k], 'rerolls': 0, 'rerollCost': 50, 'fans': 1, 'ownerId': 'own', 'c1': '#aa2222', 'c2': '#ffffff'})
    for i in range(0, len(keys) - 1, 2): put(page, f'matches/m{i}', {'kind': 'league', 'round': 1, 'date': '2026-12-20', 'home': f't{i}', 'away': f't{i+1}', 'status': 'scheduled', 'createdAt': i})
    as_user(page, 'own', True, 'home'); page.wait_for_timeout(300)
    for i, k in enumerate(keys):
        go(page, f'team-t{i}'); check_pitch(page)
        assert races[k] + ' XI' in page.text_content('#app')
        ok = page.evaluate("([k])=>new Promise(r=>{const i=new Image();i.onload=()=>r(i.naturalWidth);i.onerror=()=>r(0);i.src='art-'+k+'.webp'})", [k])
        assert ok == 1500, (k, ok)
        page.screenshot(path=OUT + f'/art-{k}-light.png')
        page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(100)
        page.screenshot(path=OUT + f'/art-{k}-dark.png'); page.evaluate('document.documentElement.dataset.theme="light"')
    # The same pitch continues behind both teams.
    for i in range(0, len(keys) - 1, 2):
        go(page, f'match-m{i}'); check_pitch(page)
        assert page.locator('#app .big.mhead .trace').count() == 2
    page.screenshot(path=OUT + '/art-duel-last.png')
    page.set_viewport_size({'width': 390, 'height': 844})
    for i, k in enumerate(keys):
        go(page, f'team-t{i}'); check_pitch(page); page.screenshot(path=OUT + f'/art-{k}-390.png')
    b.close()
print('ERRORS', errors)
