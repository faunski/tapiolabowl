# Animations: the green menu highlight glides to the tab under the pointer; a dragged item follows the pointer, the others slide aside, and it snaps into place before the new order is saved.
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


def cards(page): return page.eval_on_selector_all('#app .pgrid[data-rorder] > .pcw', 'es=>es.map(e=>e.dataset.pid)')
def rows(page): return page.eval_on_selector_all('#app table[data-rorder] tbody tr', 'es=>es.map(e=>e.dataset.pid)')
def box(page, sel): return page.locator(sel).first.bounding_box()
def pill(page): return page.evaluate("(()=>{const r=document.querySelector('#tabs .tabhi').getBoundingClientRect(),s=getComputedStyle(document.querySelector('#tabs .tabhi'));return {x:r.x,w:r.width,on:s.opacity,disp:s.display}})()")
def tab(page, h): return box(page, f'#tabs a[href="#{h}"]')
def near(a, b, tol=2): return abs(a - b) <= tol
def ords(page): pl = store(page, 'players'); return [pl[f'p{i}'].get('ord') for i in range(5)]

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
    put(page, 'members/c1', {'name': 'Coach One', 'createdAt': 2}); put(page, 'roles/c1', {'role': 'coach'})
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'Season 1'})
    put(page, 'teams/reds', {'name': 'Reds', 'raceKey': 'human', 'race': 'Human', 'rerolls': 0, 'rerollCost': 50, 'fans': 1, 'ownerId': 'c1', 'c1': '#aa2222', 'c2': '#ffffff'})
    for i, n in enumerate(['Ada', 'Bo', 'Cid', 'Dag', 'Eve']): put(page, f'players/p{i}', {'teamId': 'reds', 'num': i + 1, 'name': n, 'pos': 'Human Lineman', 'posKey': 'Human Lineman', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 50, 'skills': '', 'status': 'active', 'adv': []})
    as_user(page, 'c1', False, 'standings'); page.wait_for_timeout(300)

    # ---- menu highlight: rests on the open page's tab
    st, te = tab(page, 'standings'), tab(page, 'teams')
    h = pill(page); assert h['on'] == '1' and near(h['x'], st['x']) and near(h['w'], st['width']), (h, st)
    # pointing at another tab: it glides there (part-way after a moment, all the way after the animation)
    page.evaluate('''window.__xs=[];{const i=document.querySelector('#tabs .tabhi'),t0=performance.now();
      const f=()=>{window.__xs.push(i.getBoundingClientRect().x);if(performance.now()-t0<1500)requestAnimationFrame(f)};requestAnimationFrame(f)}''')   # records where the pill is, every frame
    page.mouse.move(te['x'] + te['width'] / 2, te['y'] + te['height'] / 2); page.wait_for_timeout(600); xs = page.evaluate('window.__xs')
    assert any(st['x'] + 3 < x < te['x'] - 3 for x in xs), (xs, st, te)   # seen part-way: it glides rather than jumps
    page.wait_for_timeout(100); h = pill(page); assert near(h['x'], te['x']) and near(h['w'], te['width']), (h, te)
    page.screenshot(path=OUT + '/anim-menu-light.png', clip={'x': 0, 'y': 0, 'width': 1280, 'height': 80})
    # leaving the menu: back to the open page's tab
    page.mouse.move(640, 500); page.wait_for_timeout(500); h = pill(page); assert near(h['x'], st['x']), (h, st)
    # keyboard focus moves it too
    page.focus('#tabs a[href="#stats"]'); page.wait_for_timeout(500); h = pill(page); le = tab(page, 'stats'); assert near(h['x'], le['x']), (h, le)
    page.evaluate('document.activeElement.blur()'); page.wait_for_timeout(500); assert near(pill(page)['x'], st['x'])
    # clicking a tab: it stays on the new page's tab
    page.click('#tabs a[href="#teams"]'); page.wait_for_timeout(300); page.mouse.move(640, 500); page.wait_for_timeout(500)
    assert page.evaluate('location.hash') == '#teams' and near(pill(page)['x'], tab(page, 'teams')['x'])
    # the home page has no tab: it fades out, but still shows under the pointer
    go(page, 'home'); page.mouse.move(640, 500); page.wait_for_timeout(400); assert pill(page)['on'] == '0', pill(page)
    fx = tab(page, 'fixtures'); page.mouse.move(fx['x'] + 10, fx['y'] + 10); page.wait_for_timeout(450); h = pill(page)
    assert h['on'] == '1' and near(h['x'], fx['x']), (h, fx)
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(100)
    page.screenshot(path=OUT + '/anim-menu-dark.png', clip={'x': 0, 'y': 0, 'width': 1280, 'height': 80})
    page.evaluate('document.documentElement.dataset.theme="light"'); page.mouse.move(640, 500)

    # ---- dragging a card: it follows the pointer, the others slide aside, and it lands before anything is saved
    page.evaluate("localStorage.setItem('bb.rosterMode','cards')"); go(page, 'roster-reds')
    assert cards(page) == ['p0', 'p1', 'p2', 'p3', 'p4'], cards(page)
    page.evaluate("document.querySelector(`#app [data-pid='p0']:not(.rgrip)`).scrollIntoView({block:'center'})"); page.wait_for_timeout(50)
    g, c3, c0 = box(page, '#rg-p3'), box(page, "#app .pcw[data-pid='p3']"), box(page, "#app .pcw[data-pid='p0']")
    sx, sy = g['x'] + g['width'] / 2, g['y'] + g['height'] / 2; tx, ty = c0['x'] + c0['width'] * .2, c0['y'] + c0['height'] * .5
    page.mouse.move(sx, sy); page.mouse.down()
    anims = 0
    for i in range(1, 15):
        page.mouse.move(sx + (tx - sx) * i / 14, sy + (ty - sy) * i / 14); anims = max(anims, page.evaluate("document.querySelectorAll('#app .pcw').length&&[...document.querySelectorAll('#app .pcw:not(.dragging)')].filter(e=>e.getAnimations().length).length")); page.wait_for_timeout(15)
    page.wait_for_timeout(250)
    assert anims > 0, 'the other cards should slide out of the way'
    now, grid = box(page, "#app .pcw[data-pid='p3']"), box(page, '#app .pgrid[data-rorder]')   # the card is where the pointer took it (same grab point), kept inside the grid
    assert near(now['x'], max(grid['x'], c3['x'] + tx - sx), 3) and near(now['y'], c3['y'] + ty - sy, 3), (now, c3, grid, tx - sx, ty - sy)
    assert now['x'] > c0['x'] + 3 or now['y'] > c0['y'] + 3, 'not snapped to its new slot while still held'
    assert cards(page)[0] == 'p3', cards(page)
    page.screenshot(path=OUT + '/anim-drag-cards.png')
    page.mouse.up(); page.wait_for_timeout(40)
    assert page.evaluate("document.querySelector(`#app .pcw[data-pid='p3']`).getAnimations().length") == 1, 'it should be gliding into place'
    assert ords(page) == [None] * 5, ords(page)   # saved only once it has landed
    page.wait_for_timeout(450)
    assert cards(page) == ['p3', 'p0', 'p1', 'p2', 'p4'], cards(page)
    assert ords(page) == [1, 2, 3, 0, 4], ords(page)
    assert page.evaluate("[...document.querySelectorAll('#app .pcw')].every(e=>!e.style.transform&&!e.getAnimations().length&&!e.classList.contains('dragging'))")
    l = box(page, "#app .pcw[data-pid='p3']"); assert near(l['x'], c0['x']) and near(l['y'], c0['y']), (l, c0)   # landed in the first slot
    assert page.evaluate('location.hash') == '#roster-reds'

    # ---- table rows: follow up and down only, and stay inside the table
    page.click('[data-act=rMode][data-m=table]'); page.wait_for_timeout(250)
    assert rows(page)[:5] == ['p3', 'p0', 'p1', 'p2', 'p4'], rows(page)
    page.evaluate("document.querySelector('#app table[data-rorder]').scrollIntoView({block:'center'})"); page.wait_for_timeout(50)
    g, r4, tb = box(page, '#rg-p4'), box(page, "#app tr[data-pid='p4']"), box(page, '#app table[data-rorder] tbody')
    page.mouse.move(g['x'] + 10, g['y'] + 10); page.mouse.down()
    for i in range(1, 13): page.mouse.move(g['x'] + 10 + 8 * i, g['y'] + 10 - 60 * i); page.wait_for_timeout(15)   # far above the table and sideways
    page.wait_for_timeout(250); r, tb = box(page, "#app tr[data-pid='p4']"), box(page, '#app table[data-rorder] tbody')
    assert near(r['x'], r4['x']) and near(r['y'], tb['y']), (r, r4, tb)   # pinned to the top of the table, not sideways
    assert near(pill(page)['x'], tab(page, 'teams')['x']), 'dragging past the menu does not move its highlight'
    page.screenshot(path=OUT + '/anim-drag-table.png')
    page.mouse.up(); page.wait_for_timeout(500)
    assert rows(page)[:5] == ['p4', 'p3', 'p0', 'p1', 'p2'], rows(page)
    assert ords(page) == [2, 3, 4, 1, 0], ords(page)

    # ---- reduced motion: no gliding, saved straight away
    page.emulate_media(reduced_motion='reduce'); go(page, 'roster-reds')
    g, r0 = box(page, '#rg-p2'), box(page, "#app tr[data-pid='p4']")
    page.mouse.move(g['x'] + 10, g['y'] + 10); page.mouse.down()
    for i in range(1, 9): page.mouse.move(g['x'] + 10, g['y'] + 10 + (r0['y'] + 5 - g['y'] - 10) * i / 8); assert page.evaluate('document.getAnimations().filter(a=>a.effect?.target?.closest?.("#app")).length') == 0; page.wait_for_timeout(15)
    page.mouse.up(); page.wait_for_timeout(120)
    assert rows(page)[:5] == ['p2', 'p4', 'p3', 'p0', 'p1'], rows(page)
    tabs_pill = pill(page)
    page.emulate_media(reduced_motion='no-preference')

    # ---- phone: the bottom bar's "More" opens the rest of the menu; the top menu and its gliding pill are hidden
    page.set_viewport_size({'width': 390, 'height': 844}); go(page, 'standings')
    assert not page.locator('header.top').is_visible() and page.locator('#bnav').is_visible()
    page.click('#bnMore'); page.wait_for_timeout(300)
    assert page.locator('#moreSheet').evaluate("e=>e.classList.contains('open')") and page.get_attribute('#bnMore', 'aria-expanded') == 'true'
    assert page.evaluate("document.documentElement.scrollWidth") <= 390
    page.screenshot(path=OUT + '/anim-menu-390.png', clip={'x': 0, 'y': 424, 'width': 390, 'height': 420})
    b.close()
print('ERRORS', errors)
