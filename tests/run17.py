# Home page arranging: each coach reorders (drag, arrows, keyboard) and hides home blocks; saved on their profile.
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


def drag_to_top(page, k):   # phone-style long drag: hold near the top edge and the page scrolls along
    g = page.locator(f'.hgrip[data-hk="{k}"]'); g.scroll_into_view_if_needed(); bb = g.bounding_box()
    page.mouse.move(bb['x'] + 15, bb['y'] + 15); page.mouse.down()
    for i in range(12): page.mouse.move(bb['x'] + 15, bb['y'] + 15 - (bb['y'] - 60) * (i + 1) / 12); page.wait_for_timeout(15)
    for i in range(220):
        page.mouse.move(bb['x'] + 15 + (i % 2), 50); page.wait_for_timeout(8)
        if page.evaluate('window.scrollY') == 0 and i > 20: break
    page.mouse.up(); page.wait_for_timeout(300)
def order(page): return page.eval_on_selector_all('#app .hlist > .hblk, #app .hlist > .hpair > .hblk', 'es=>es.map(e=>e.dataset.k)')
def edit_order(page): return page.eval_on_selector_all('#hList > .hblk', 'es=>es.map(e=>e.dataset.k)')
def drag(page, k, target_k, below=False):
    g = page.locator(f'.hgrip[data-hk="{k}"]').bounding_box(); t = page.locator(f'#hList .hblk[data-k="{target_k}"]').bounding_box()
    page.mouse.move(g['x'] + g['width'] / 2, g['y'] + g['height'] / 2); page.mouse.down()
    ty = t['y'] + (t['height'] - 6 if below else 6)
    for i in range(1, 13): page.mouse.move(g['x'] + 10, g['y'] + (ty - g['y']) * i / 12); page.wait_for_timeout(15)
    page.mouse.up(); page.wait_for_timeout(300)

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
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'Season 1', 'notice': 'Round 1 due by Friday'})
    put(page, 'teams/reds', {'name': 'Reds', 'raceKey': 'human', 'race': 'Human', 'rerolls': 0, 'rerollCost': 50, 'fans': 1, 'ownerId': 'c1', 'c1': '#aa2222', 'c2': '#ffffff'})
    put(page, 'teams/blues', {'name': 'Blues', 'raceKey': 'orc', 'race': 'Orc', 'rerolls': 0, 'rerollCost': 60, 'fans': 1, 'ownerId': 'own', 'c1': '#2233aa', 'c2': '#ffffff'})
    put(page, 'matches/m1', {'kind': 'league', 'round': 1, 'date': '2026-12-20', 'home': 'reds', 'away': 'blues', 'status': 'scheduled', 'createdAt': 1})

    # ---------- a coach: standard layout first
    as_user(page, 'c1', False, 'home'); page.wait_for_timeout(300)
    std = ['todo', 'mine', 'news', 'notice', 'stats', 'standings', 'fixtures', 'leaders']   # no result yet, and "Recent changes" is admin-only
    assert order(page) == std, order(page)
    assert page.locator('.hpair.homeduo [data-k=todo]').count() == 1 and page.locator('.hpair [data-k=standings] + [data-k=fixtures]').count() == 1   # halves side by side as before
    page.click('[data-act=homeArrange]'); page.wait_for_timeout(900)
    assert page.locator('.harr').is_visible() and edit_order(page) == std, edit_order(page)
    assert page.locator('#hList .hprev[inert]').count() == len(std)   # previews can't be clicked while arranging
    page.screenshot(path=OUT + '/arrange-light.png', full_page=True)

    # drag "League news" to the very top with the mouse
    drag(page, 'news', 'todo')
    assert edit_order(page)[0] == 'news', edit_order(page)
    # keyboard: "Leaders" up two places with the arrow keys on its handle
    page.focus('.hgrip[data-hk=leaders]'); page.keyboard.press('ArrowUp'); page.wait_for_timeout(120); page.keyboard.press('ArrowUp'); page.wait_for_timeout(200)
    eo = edit_order(page); assert eo.index('leaders') == std.index('leaders') - 2 + 0, eo
    assert page.evaluate("document.activeElement.dataset.hk") == 'leaders'   # focus stays on the handle
    # arrow buttons and hiding
    page.click('#hList [data-act=homeMove][data-id=notice][data-d="1"]'); page.wait_for_timeout(200)
    page.click('#hList [data-act=homeHide][data-id=stats]'); page.wait_for_timeout(250)
    assert page.locator('#hList .hblk.off[data-k=stats]').count() == 1 and page.locator('#hList .hblk[data-k=stats] .hprev').count() == 0
    assert page.locator('#hList [data-act=homeMove][data-id=news][data-d="-1"]').is_disabled()   # the top block can't go higher
    want = edit_order(page)
    page.click('[data-act=homeDone]'); page.wait_for_timeout(300)
    assert order(page) == [k for k in want if k != 'stats'], (order(page), want)
    assert page.locator('#app .tile').count() == 0   # hidden block is gone
    page.screenshot(path=OUT + '/arranged-light.png', full_page=True)

    # saved on the coach's own profile (and only there)
    page.wait_for_timeout(900)
    me = store(page, 'members')['c1']
    assert me['homeOrder'][:1] == ['news'] and me['homeHide'] == ['stats'] and me['name'] == 'Coach One', me
    assert set(me['homeOrder']) == {'todo', 'mine', 'news', 'notice', 'latest', 'stats', 'standings', 'fixtures', 'leaders', 'changes'}   # blocks not on screen keep a place too
    assert 'homeOrder' not in store(page, 'members')['own']

    # another device: no local copy, the profile brings it back
    page.evaluate("localStorage.clear()"); as_user(page, 'c1', False, 'home'); page.wait_for_timeout(300)
    assert order(page) == [k for k in want if k != 'stats'], order(page)
    # the commissioner still has the standard layout (plus the admin-only block at the end)
    as_user(page, 'own', True, 'home'); page.wait_for_timeout(300)
    assert order(page)[:2] != ['news'] and order(page)[-1] == 'changes', order(page)

    # dark mode and phone: arranging still works
    as_user(page, 'c1', False, 'home'); page.wait_for_timeout(300)
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(200)
    page.click('[data-act=homeArrange]'); page.wait_for_timeout(900)
    page.screenshot(path=OUT + '/arrange-dark-390.png', full_page=False)
    first = page.locator('#hList > .hblk').first.bounding_box(); harr = page.locator('.harr').bounding_box()
    assert first['y'] >= harr['y'] + harr['height'] - 1, (first, harr)   # arranging starts with the first block in view, not under the bar
    bar = page.locator('.harr').bounding_box(); top = page.locator('header.top').bounding_box()
    assert bar['y'] >= top['y'] + top['height'] - 1, (bar, top)   # the arrange bar sits under the menu, not behind it
    assert page.evaluate("document.documentElement.scrollWidth") <= 390   # nothing sticks out sideways
    drag_to_top(page, 'fixtures')
    assert edit_order(page)[0] == 'fixtures', edit_order(page)
    page.click('[data-act=homeReset]'); page.wait_for_timeout(300)
    assert edit_order(page) == std, edit_order(page)
    page.click('[data-act=homeDone]'); page.wait_for_timeout(900)
    assert order(page) == std and store(page, 'members')['c1']['homeHide'] == []
    # leaving the page ends arranging
    page.click('[data-act=homeArrange]'); page.wait_for_timeout(200); go(page, 'standings'); go(page, 'home')
    assert page.locator('.harr').count() == 0

    # someone without a coach profile: kept in this browser only, nothing written
    page.set_viewport_size({'width': 1280, 'height': 900}); page.evaluate('document.documentElement.dataset.theme="light"')
    page.evaluate("localStorage.clear()"); as_user(page, 'v9', False, 'home'); page.wait_for_timeout(300)
    page.keyboard.press('Escape'); page.evaluate("document.getElementById('dlg').open&&document.getElementById('dlg').close()"); page.wait_for_timeout(150)
    w0 = page.evaluate('window.__writes')
    page.click('[data-act=homeArrange]'); page.wait_for_timeout(200)
    page.click('#hList [data-act=homeHide][data-id=news]'); page.click('[data-act=homeDone]'); page.wait_for_timeout(900)
    assert 'news' not in order(page) and page.evaluate('window.__writes') == w0
    assert json.loads(page.evaluate("localStorage.getItem('tbb-home')"))['homeHide'] == ['news']
    page.reload(); page.wait_for_timeout(500)
    assert 'news' not in order(page), order(page)
    b.close()
print('ERRORS', errors)
