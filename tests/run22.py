# Backgrounds: with race pictures retired, every team and match page shows the grass pitch, in light and dark, on a computer and a phone.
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


def bg(page): return page.evaluate("""()=>{const b=document.querySelector('.bgart'),[l,r]=b.querySelectorAll('.bgs'),cs=e=>getComputedStyle(e);
  return {duel:b.classList.contains('duel'),both:b.classList.contains('both'),root:document.documentElement.dataset.art||'',
    l:l.dataset.art||'',r:r.dataset.art||'',lshow:cs(l).display!=='none',rshow:cs(r).display!=='none',limg:cs(l).backgroundImage,rimg:cs(r).backgroundImage,
    lmask:cs(l).maskImage||cs(l).webkitMaskImage,rmask:cs(r).maskImage||cs(r).webkitMaskImage}}""")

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
    # race pictures were retired in December 2026: every page, whatever the races, shows the same grass pitch
    data = open(REPO + '/src/data.js').read()
    races = dict(re.findall(r"^'([a-z-]+)':R_\('([^']+)'", data, re.M)); keys = sorted(races)[:22]
    assert _os.path.exists(f'{REPO}/assets/pitch-bg.webp') or _os.path.exists(f'{REPO}/site/pitch-bg.webp')
    ok = page.evaluate("()=>new Promise(r=>{const i=new Image();i.onload=()=>r(i.naturalWidth);i.onerror=()=>r(0);i.src='pitch-bg.webp?v=2'})")
    assert ok >= 1280, ok   # the grass picture loads
    grass = lambda: page.evaluate("()=>{const b=document.querySelector('.bgart');return [getComputedStyle(b,'::before').backgroundImage,[...b.querySelectorAll('.bgs')].some(e=>getComputedStyle(e).display!=='none'),getComputedStyle(b).backgroundImage]}")
    for i, k in enumerate(keys): put(page, f'teams/t{i}', {'name': races[k] + ' XI', 'raceKey': k, 'race': races[k], 'rerolls': 0, 'rerollCost': 50, 'fans': 1, 'ownerId': 'own', 'c1': '#aa2222', 'c2': '#ffffff'})
    for i in range(0, len(keys) - 1, 2): put(page, f'matches/m{i}', {'kind': 'league', 'round': 1, 'date': '2026-12-20', 'home': f't{i}', 'away': f't{i+1}', 'status': 'scheduled', 'createdAt': i})
    as_user(page, 'own', True, 'home'); page.wait_for_timeout(300)
    pages = [f'team-t{i}' for i in range(len(keys))] + [f'match-m{i}' for i in range(0, len(keys) - 1, 2)]
    for h in pages:
        go(page, h); g = grass()
        assert 'pitch-bg.webp' in g[0] and not g[1] and 'art-' not in g[2], (h, g)
    for theme in ['light', 'dark']:
        page.evaluate(f'document.documentElement.dataset.theme="{theme}"'); page.wait_for_timeout(150)
        g = grass(); assert 'pitch-bg.webp' in g[0], (theme, g)
        page.screenshot(path=OUT + f'/grass-match-{theme}.png')
    page.evaluate('document.documentElement.dataset.theme="light"')
    page.set_viewport_size({'width': 390, 'height': 844})
    go(page, 'team-t0'); g = grass(); assert 'pitch-bg.webp' in g[0], g
    assert page.evaluate('document.documentElement.scrollWidth') <= 391
    page.screenshot(path=OUT + '/grass-team-390.png')
    b.close()
print('ERRORS', errors)
