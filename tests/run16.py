# Hero 'Next:' pill stays on one line with logos and long team names (desktop, phone, light and dark).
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


import base64, struct, zlib
def png(w=8, h=8, rgb=(200, 40, 40)):
    raw = b''.join(b'\x00' + bytes(rgb) * w for _ in range(h))
    ch = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    return 'data:image/png;base64,' + base64.b64encode(b'\x89PNG\r\n\x1a\n' + ch(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + ch(b'IDAT', zlib.compress(raw)) + ch(b'IEND', b'')).decode()

def pill(page):
    return page.evaluate("""()=>{const a=document.querySelector('.heronext');if(!a)return null;const r=a.getBoundingClientRect(),bar=a.parentElement.getBoundingClientRect();
      const bs=[...a.querySelectorAll('b')].map(b=>{const g=document.createRange();g.selectNodeContents(b);const tw=g.getBoundingClientRect().width,bw=b.getBoundingClientRect().width;return {cut:tw>bw+0.5,w:bw}});
      const tops=[...a.children].map(c=>{const q=c.getBoundingClientRect();return Math.round(q.top+q.height/2)});
      return {h:r.height,w:r.width,left:r.left,right:r.right,barL:bar.left,barR:bar.right,bs,spread:Math.max(...tops)-Math.min(...tops),text:a.innerText.replace(/\\n/g,' '),title:a.title}}""")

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
    put(page, 'teams/a', {'name': 'mun tiimi', 'raceKey': 'human', 'race': 'Human', 'rerolls': 0, 'rerollCost': 50, 'fans': 1, 'ownerId': 'own', 'c1': '#aa2222', 'c2': '#ffffff', 'logo': png()})
    put(page, 'teams/b', {'name': 'Veikkolan Voimistelijat', 'raceKey': 'orc', 'race': 'Orc', 'rerolls': 0, 'rerollCost': 60, 'fans': 1, 'ownerId': 'u2', 'c1': '#2233aa', 'c2': '#ffffff', 'logo': png(rgb=(30, 60, 200))})
    put(page, 'matches/m0', {'kind': 'league', 'round': 1, 'date': '2026-12-01', 'home': 'a', 'away': 'b', 'status': 'played', 'hs': 1, 'as': 0, 'createdAt': 1})
    put(page, 'matches/m1', {'kind': 'league', 'round': 2, 'date': '2026-12-30', 'home': 'a', 'away': 'b', 'status': 'scheduled', 'createdAt': 2})
    as_user(page, 'own', True, 'home'); page.wait_for_timeout(300)

    def check(label, expect_cut=None):
        r = pill(page)
        if not r: errors.append(label + ': no next-match pill'); return
        if r['spread'] > 3 or r['h'] > 44: errors.append(f'{label}: pill wraps onto two lines {r}')
        if r['left'] < r['barL'] - 1 or r['right'] > r['barR'] + 1: errors.append(f'{label}: pill sticks out of the bar {r}')
        if 'Next:' not in r['text'] or ' v ' not in r['text'] or ('30 Dec 2026' if 'desktop' in label else '30/12') not in r['text']: errors.append(f'{label}: text {r["text"]!r}')
        if r['title'] != 'mun tiimi v Veikkolan Voimistelijat' and 'Long' not in r['title']: errors.append(f'{label}: title {r["title"]!r}')
        if expect_cut is not None and any(x['cut'] for x in r['bs']) != expect_cut: errors.append(f'{label}: names cut={[x["cut"] for x in r["bs"]]}, expected {expect_cut}')
        if any(x['cut'] and x['w'] < 40 for x in r['bs']): errors.append(f'{label}: a name squeezed to almost nothing {r["bs"]}')
        print(label, round(r['h']), round(r['w']), r['text'])

    for theme in ['light', 'dark']:
        page.evaluate(f'document.documentElement.dataset.theme="{theme}"')
        page.set_viewport_size({'width': 1280, 'height': 900}); page.wait_for_timeout(150)
        check(f'{theme} desktop', expect_cut=False)
        page.locator('.herowrap').screenshot(path=OUT + f'/hero-next-{theme}.png')
        page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(150)
        check(f'{theme} phone', expect_cut=False)
        if pill(page)['bs'][0]['cut']: errors.append(f'{theme} phone: the short name was cut, the long one should give way first')
        page.locator('.herowrap').screenshot(path=OUT + f'/hero-next-{theme}-phone.png')
        page.set_viewport_size({'width': 430, 'height': 932}); page.wait_for_timeout(150)
        check(f'{theme} big phone', expect_cut=False)

    # very long multi-word names: consolidate cleanly into capital-letter acronyms so neither desktop nor phone clips
    put(page, 'teams/a', {**store(page, 'teams')['a'], 'name': 'The Long Named Tapiola Grim Gutter Rats Of The North'})
    put(page, 'teams/b', {**store(page, 'teams')['b'], 'name': 'Veikkolan Voimistelijat Ja Muut Pitkät Nimet'})
    page.goto(PAGE + '#home'); page.wait_for_timeout(300)
    page.set_viewport_size({'width': 1280, 'height': 900}); page.wait_for_timeout(150)
    check('long desktop', expect_cut=False); page.locator('.herowrap').screenshot(path=OUT + '/hero-next-long.png')
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(150)
    check('long phone', expect_cut=False); page.locator('.herowrap').screenshot(path=OUT + '/hero-next-long-phone.png')
    b.close()
print('ERRORS', errors)
