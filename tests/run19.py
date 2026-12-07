# Roster order: coaches drag players (cards and table, mouse, touch-size screen, keyboard); saved as players.ord, shirt numbers untouched.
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
def rows(page, sel='#app table[data-rorder]'): return page.eval_on_selector_all(sel + ' tbody tr', 'es=>es.map(e=>e.dataset.pid)')
def drag(page, pid, target, frac_x=.25, frac_y=.5):
    page.evaluate("([t])=>document.querySelector(`#app [data-rorder] [data-pid='${t}']:not(.rgrip)`).scrollIntoView({block:'center'})", [target]); page.wait_for_timeout(50)
    g = page.locator(f'#rg-{pid}'); g.scroll_into_view_if_needed(); a = g.bounding_box()
    t = page.locator(f'#app [data-rorder] [data-pid="{target}"]:not(.rgrip)').bounding_box()
    tx, ty = t['x'] + t['width'] * frac_x, t['y'] + t['height'] * frac_y
    page.mouse.move(a['x'] + a['width'] / 2, a['y'] + a['height'] / 2); page.mouse.down()
    for i in range(1, 15): page.mouse.move(a['x'] + (tx - a['x']) * i / 14, a['y'] + (ty - a['y']) * i / 14); page.wait_for_timeout(15)
    page.mouse.up(); page.wait_for_timeout(400)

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
    put(page, 'members/c2', {'name': 'Coach Two', 'createdAt': 3}); put(page, 'roles/c2', {'role': 'coach'})
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'Season 1'})
    put(page, 'teams/reds', {'name': 'Reds', 'raceKey': 'human', 'race': 'Human', 'rerolls': 0, 'rerollCost': 50, 'fans': 1, 'ownerId': 'c1', 'c1': '#aa2222', 'c2': '#ffffff'})
    names = ['Ada', 'Bo', 'Cid', 'Dag', 'Eve']
    for i, n in enumerate(names): put(page, f'players/p{i}', {'teamId': 'reds', 'num': [1, 2, 7, 12, 4][i], 'name': n, 'pos': 'Human Lineman', 'posKey': 'Human Lineman', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 50, 'skills': '', 'status': 'active', 'adv': []})
    put(page, 'players/dead', {'teamId': 'reds', 'num': 3, 'name': 'Gone', 'pos': 'Human Lineman', 'posKey': 'Human Lineman', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 50, 'skills': '', 'status': 'released', 'adv': []})
    as_user(page, 'c1', False, 'roster-reds'); page.wait_for_timeout(300)
    page.evaluate("localStorage.setItem('bb.rosterMode','cards')"); go(page, 'roster-reds')
    # before anyone drags: by shirt number
    assert cards(page) == ['p0', 'p1', 'p4', 'p2', 'p3'], cards(page)
    assert page.locator('#app .gonebox .rgrip').count() == 0   # released players aren't in the order
    # cards: drag Dag (#12) onto the left half of the first card -> first
    drag(page, 'p3', 'p0', .2)
    assert cards(page) == ['p3', 'p0', 'p1', 'p4', 'p2'], cards(page)
    assert page.evaluate('location.hash') == '#roster-reds', page.evaluate('location.hash')   # letting go over another card doesn't open that player
    pl = store(page, 'players')
    assert [pl[x]['ord'] for x in ['p3', 'p0', 'p1', 'p4', 'p2']] == [0, 1, 2, 3, 4], pl
    assert [pl[f'p{i}']['num'] for i in range(5)] == [1, 2, 7, 12, 4] and 'ord' not in pl['dead']   # shirt numbers untouched
    page.screenshot(path=OUT + '/rorder-cards-light.png')
    # onto the right half of a card -> after it
    drag(page, 'p0', 'p4', .8)
    assert cards(page) == ['p3', 'p1', 'p4', 'p0', 'p2'], cards(page)
    # a click on the grip without moving changes nothing and doesn't open the player
    w0 = page.evaluate('window.__writes'); page.click('#rg-p1'); page.wait_for_timeout(250)
    assert page.evaluate('location.hash') == '#roster-reds' and page.evaluate('window.__writes') == w0
    # keyboard
    page.focus('#rg-p2'); page.keyboard.press('ArrowLeft'); page.wait_for_timeout(250)
    assert cards(page) == ['p3', 'p1', 'p4', 'p2', 'p0'], cards(page)
    assert page.evaluate('document.activeElement.id') == 'rg-p2'
    # the same order everywhere: table layout, the team overview, a fresh load, other people
    page.click('[data-act=rMode][data-m=table]'); page.wait_for_timeout(250)
    assert rows(page) == ['p3', 'p1', 'p4', 'p2', 'p0'], rows(page)
    page.focus('#rg-p0'); page.keyboard.press('ArrowUp'); page.keyboard.press('ArrowUp'); page.wait_for_timeout(300)
    assert rows(page) == ['p3', 'p1', 'p0', 'p4', 'p2'], rows(page)
    drag(page, 'p2', 'p3', .5, .2)   # table: drag the last row to the top
    assert rows(page) == ['p2', 'p3', 'p1', 'p0', 'p4'], rows(page)
    assert page.evaluate('location.hash') == '#roster-reds'
    # let go right on top of a player's name link: still no page change
    page.evaluate("document.querySelector(`#app tr[data-pid='p4']`).scrollIntoView({block:'center'})"); page.wait_for_timeout(50)
    g = page.locator('#rg-p4').bounding_box(); link = page.locator("#app tr[data-pid='p1'] a[href='#player-p1']").bounding_box()
    page.mouse.move(g['x'] + 10, g['y'] + 10); page.mouse.down()
    for i in range(1, 13): page.mouse.move(g['x'] + (link['x'] + 10 - g['x']) * i / 12, g['y'] + (link['y'] + 5 - g['y']) * i / 12); page.wait_for_timeout(15)
    page.mouse.up(); page.wait_for_timeout(400)
    assert page.evaluate('location.hash') == '#roster-reds' and rows(page).index('p4') < rows(page).index('p1') + 1, (page.evaluate('location.hash'), rows(page))
    # some browsers send the click that ends a drag to whatever is under the pointer: that click must not open the player
    g = page.locator('#rg-p0').bounding_box(); page.mouse.move(g['x'] + 10, g['y'] + 10); page.mouse.down()
    for i in range(1, 8): page.mouse.move(g['x'] + 10, g['y'] + 10 - 12 * i); page.wait_for_timeout(15)
    page.mouse.up(); page.evaluate("document.querySelector(`#app tr[data-pid='p1'] a[href='#player-p1']`).click()"); page.wait_for_timeout(300)
    assert page.evaluate('location.hash') == '#roster-reds', page.evaluate('location.hash')
    cur = rows(page)
    # an ordinary click on a player still opens them
    page.click("#app tr[data-pid='p1'] a[href='#player-p1']"); page.wait_for_timeout(250)
    assert page.evaluate('location.hash') == '#player-p1'; go(page, 'roster-reds')
    page.screenshot(path=OUT + '/rorder-table-light.png')
    go(page, 'team-reds'); assert rows(page) == cur and page.locator('#app table[data-rorder] .rgrip').count() == 5
    as_user(page, 'c2', False, 'roster-reds'); page.wait_for_timeout(300)   # another coach: sees the order, can't change it
    assert page.locator('#app .rgrip').count() == 0 and page.locator('#app [data-rorder]').count() == 0
    assert page.eval_on_selector_all('#app tbody tr', 'es=>es.map(e=>e.dataset.pid)')[:5] == cur
    # a new hire goes to the end
    put(page, 'players/p9', {'teamId': 'reds', 'num': 5, 'name': 'Newbie', 'pos': 'Human Lineman', 'posKey': 'Human Lineman', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 50, 'skills': '', 'status': 'active', 'adv': []})
    as_user(page, 'c1', False, 'roster-reds'); page.wait_for_timeout(300)
    assert rows(page)[-1] == 'p9', rows(page)
    # phone, cards in one column, dark
    page.click('[data-act=rMode][data-m=cards]'); page.evaluate('document.documentElement.dataset.theme="dark"')
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(250)
    before = cards(page)[-2]; drag(page, 'p9', before, .5, .2)
    assert cards(page)[-2:] == ['p9', before], cards(page)
    assert page.evaluate('location.hash') == '#roster-reds'
    assert page.evaluate("document.documentElement.scrollWidth") <= 390
    page.evaluate('window.scrollTo(0,0)'); page.wait_for_timeout(100)
    page.screenshot(path=OUT + '/rorder-cards-dark-390.png', full_page=True)
    b.close()
print('ERRORS', errors)
