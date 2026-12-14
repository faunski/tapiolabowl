# Home page arranging: each coach moves home blocks around the page as they look, makes them half or full width, and hides them; saved on their profile.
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


def drag_to_top(page, k):   # phone-style long drag by the handle: hold near the top edge and the page scrolls along
    g = page.locator(f'.hgrip[data-hk="{k}"]'); g.scroll_into_view_if_needed(); bb = g.bounding_box()
    page.mouse.move(bb['x'] + 15, bb['y'] + 15); page.mouse.down()
    for i in range(12): page.mouse.move(bb['x'] + 15, bb['y'] + 15 - (bb['y'] - 60) * (i + 1) / 12); page.wait_for_timeout(15)
    for i in range(600):
        page.mouse.move(bb['x'] + 15 + (i % 2), 50); page.wait_for_timeout(8)
        if page.evaluate('window.scrollY') == 0 and i > 20: break
    for i in range(8): page.mouse.move(bb['x'] + 15 + (i % 2), 50); page.wait_for_timeout(30)   # a moment at the top before letting go
    # then onto the top half of the first block (blocks only make way when the finger is on or near one)
    f = page.evaluate("(k)=>{const e=[...document.querySelectorAll('#hList > .hblk')].find(b=>b.dataset.k!==k);const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+Math.min(30,r.height/4)]}", k)
    for i in range(10): page.mouse.move(f[0] + (i % 2), f[1]); page.wait_for_timeout(40)
    page.mouse.up(); page.wait_for_timeout(400)
def order(page): return page.eval_on_selector_all('#app .hlist > .hblk', 'es=>es.map(e=>e.dataset.k)')
def edit_order(page): return page.eval_on_selector_all('#hList > .hblk', 'es=>es.map(e=>e.dataset.k)')
def into_view(page, sel):   # scrolls to it, trying again if the page happens to redraw meanwhile
    for i in range(10):
        try: page.locator(sel).scroll_into_view_if_needed(timeout=2000); return
        except Exception:
            if i == 9: raise
            page.wait_for_timeout(150)
def box(page, k, sel='#app .hlist'):   # waits out a redraw in progress
    for i in range(40):
        b = page.locator(f'{sel} > .hblk[data-k="{k}"]').bounding_box()
        if b: return b
        page.wait_for_timeout(50)
def grab(page, k):   # with a mouse a block is picked up anywhere on it
    into_view(page, f'#hList > .hblk[data-k="{k}"]'); b = box(page, k, '#hList')
    x, y = b['x'] + b['width'] / 2, b['y'] + min(40, b['height'] / 2); page.mouse.move(x, y); page.mouse.down(); return x, y
def settle(page):   # the dropped block has landed, the page is redrawn and nothing is still sliding
    page.wait_for_function("!document.querySelector('.hblk.dragging,.hblk.sizing') && document.getAnimations().length === 0", timeout=10000); page.wait_for_timeout(250)
def glide(page, x0, y0, x1, y1, n=14):
    for i in range(1, n + 1): page.mouse.move(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); page.wait_for_timeout(16)
def drag(page, k, target_k, where):   # where: 'top', 'bottom', 'left' or 'right' part of the target block
    x, y = grab(page, k); t = box(page, target_k, '#hList')
    tx = t['x'] + {'left': t['width'] * .2, 'right': t['width'] * .8}.get(where, t['width'] / 2)
    ty = t['y'] + {'top': 8, 'bottom': t['height'] - 8}.get(where, t['height'] / 2)
    glide(page, x, y, tx, ty); page.wait_for_timeout(120); page.mouse.up(); settle(page)
def resize(page, k, to_frac, side='r'):   # pull a block's side edge to a point across the page
    into_view(page, f'#hList > .hblk[data-k="{k}"]'); page.hover(f'#hList > .hblk[data-k="{k}"]'); page.wait_for_timeout(200)
    hz = page.locator(f'#hList > .hblk[data-k="{k}"] > .hsz.{side}'); hz.wait_for(state='visible', timeout=5000)   # (a busy machine can be slow to redraw)
    h = hz.bounding_box(); L = page.locator('#hList').bounding_box()
    x, y = h['x'] + h['width'] / 2, h['y'] + h['height'] / 2; page.mouse.move(x, y); page.mouse.down()
    glide(page, x, y, L['x'] + L['width'] * to_frac, y, 10); page.wait_for_timeout(300); page.mouse.up(); settle(page)
def wide(page, k, sel='#app .hlist'): return page.locator(f'{sel} > .hblk[data-k="{k}"]').evaluate("e=>e.classList.contains('w2')")
def side_by_side(page, a, c, sel='#app .hlist'):
    A, C = box(page, a, sel), box(page, c, sel); return abs(A['y'] - C['y']) < 2 and A['x'] + A['width'] < C['x'] + 1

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
    std = ['todo', 'mine', 'news', 'notice', 'stats', 'standings', 'fixtures', 'cal', 'leaders']   # no result yet, and "Recent changes" is admin-only
    assert order(page) == std, order(page)
    assert side_by_side(page, 'todo', 'mine') and side_by_side(page, 'standings', 'fixtures')   # the half-width blocks pair up as before
    assert all(wide(page, k) for k in ['news', 'notice', 'stats', 'leaders'])
    page.click('[data-act=homeArrange]'); page.wait_for_timeout(900)
    assert page.locator('.harr').is_visible() and edit_order(page) == std, edit_order(page)
    assert page.locator('#hList .hprev[inert]').count() == len(std)   # the blocks can't be clicked while arranging
    assert side_by_side(page, 'todo', 'mine', '#hList') and side_by_side(page, 'standings', 'fixtures', '#hList')   # the page looks the same while arranging
    L = page.locator('#hList').bounding_box(); n = box(page, 'news', '#hList')
    assert abs(n['width'] - L['width']) < 2, (n, L)
    st0 = box(page, 'standings', '#hList'); assert st0['height'] > 120   # whole blocks, not cut-off previews
    page.screenshot(path=OUT + '/arrange-light.png', full_page=True)
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.locator('#hList > .hblk[data-k=standings]').scroll_into_view_if_needed(); page.hover('#hList > .hblk[data-k=standings]'); page.wait_for_timeout(300)
    assert page.locator('#hList > .hblk[data-k=standings] > .hsz.r').evaluate("e=>getComputedStyle(e).opacity") == '1'   # the resize handles show on the block under the mouse
    page.screenshot(path=OUT + '/arrange-dark.png'); page.evaluate('document.documentElement.dataset.theme="light"')

    # drag "League news" onto the left part of "Your to-do": it goes first, the others make room
    drag(page, 'news', 'todo', 'left')
    assert edit_order(page)[0] == 'news', edit_order(page)
    # make "Notice board" half width by pulling its right edge in, and "League numbers" half with the button: they now sit side by side
    resize(page, 'notice', .45)
    assert not wide(page, 'notice', '#hList'), 'notice still full width'
    page.click('#hw-stats-1'); page.wait_for_timeout(300)
    assert not wide(page, 'stats', '#hList') and page.get_attribute('#hw-stats-1', 'aria-pressed') == 'true'
    assert side_by_side(page, 'notice', 'stats', '#hList')
    # drop "League numbers" on the left part of "Notice board": they swap sides
    drag(page, 'stats', 'notice', 'left')
    eo = edit_order(page); assert eo.index('stats') == eo.index('notice') - 1, eo
    assert side_by_side(page, 'stats', 'notice', '#hList')
    # pulling an edge outwards makes a half block full again (in the right-hand column that's the left edge), and back
    resize(page, 'notice', .02, 'l'); assert wide(page, 'notice', '#hList')
    eo = edit_order(page); assert eo.index('stats') == eo.index('notice') - 1 and not side_by_side(page, 'stats', 'notice', '#hList')
    resize(page, 'notice', .4, 'r'); assert not wide(page, 'notice', '#hList') and side_by_side(page, 'stats', 'notice', '#hList')
    # while held still over a spot, nothing keeps jumping back and forth
    page.set_viewport_size({'width': 1280, 'height': 1500}); page.wait_for_timeout(200)   # both blocks on screen, so the page doesn't scroll by itself under the pointer
    x, y = grab(page, 'leaders'); t = box(page, 'standings', '#hList'); glide(page, x, y, t['x'] + t['width'] * .3, t['y'] + 20)
    seen = set()
    for i in range(20): page.mouse.move(t['x'] + t['width'] * .3 + (i % 2), t['y'] + 20); page.wait_for_timeout(20); seen.add(tuple(edit_order(page)))
    assert len(seen) == 1, seen
    page.screenshot(path=OUT + '/arrange-dragging.png')
    page.mouse.up(); page.wait_for_timeout(450)
    eo = edit_order(page); assert eo.index('leaders') == eo.index('standings') - 1, eo
    page.set_viewport_size({'width': 1280, 'height': 900}); page.wait_for_timeout(200)
    # keyboard: "Leaders" back down one place with the arrow keys on its handle; focus stays there
    page.focus('.hgrip[data-hk=leaders]'); page.keyboard.press('ArrowRight'); page.wait_for_timeout(250)
    eo2 = edit_order(page); assert eo2.index('leaders') == eo.index('leaders') + 1, eo2
    assert page.evaluate("document.activeElement.dataset.hk") == 'leaders'
    # hiding
    page.click('#hList [data-act=homeHide][data-id=stats]'); page.wait_for_timeout(250)
    assert page.locator('#hList .hblk.off[data-k=stats] .hoff').count() == 1 and page.locator('#hList .hblk[data-k=stats] .hprev').count() == 0
    want = edit_order(page)
    page.click('[data-act=homeDone]'); page.wait_for_timeout(300)
    assert order(page) == [k for k in want if k != 'stats'], (order(page), want)
    assert page.locator('#app .tile').count() == 0   # hidden block is gone
    assert side_by_side(page, 'notice', 'standings')   # the next half-width block moves up beside it
    assert order(page)[-3:] == ['leaders', 'fixtures', 'cal'] and side_by_side(page, 'fixtures', 'cal')   # two half-width blocks share the last row
    page.screenshot(path=OUT + '/arranged-light.png', full_page=True)

    # saved on the coach's own profile (and only there)
    page.wait_for_timeout(900)
    me = store(page, 'members')['c1']
    assert me['homeOrder'][:1] == ['news'] and me['homeHide'] == ['stats'] and me['name'] == 'Coach One', me
    assert me['homeHalf'] == ['notice', 'stats'] and me['homeFull'] == [], me
    assert set(me['homeOrder']) == {'todo', 'mine', 'news', 'notice', 'latest', 'round', 'stats', 'standings', 'fixtures', 'cal', 'leaders', 'changes'}   # blocks not on screen keep a place too
    assert 'homeOrder' not in store(page, 'members')['own']

    # another device: no local copy, the profile brings it back
    page.evaluate("localStorage.clear()"); as_user(page, 'c1', False, 'home'); page.wait_for_timeout(300)
    assert order(page) == [k for k in want if k != 'stats'], order(page)
    page.click('[data-act=homeArrange]'); page.wait_for_timeout(500)
    assert not wide(page, 'notice', '#hList'); page.click('[data-act=homeDone]'); page.wait_for_timeout(200)
    # the commissioner still has the standard layout (plus the admin-only block at the end)
    as_user(page, 'own', True, 'home'); page.wait_for_timeout(300)
    assert order(page)[:2] != ['news'] and order(page)[-1] == 'changes', order(page)

    # dark mode and phone: one column, moving by the handle still works
    as_user(page, 'c1', False, 'home'); page.wait_for_timeout(300)
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(200)
    page.click('[data-act=homeArrange]'); page.wait_for_timeout(900)
    page.screenshot(path=OUT + '/arrange-dark-390.png', full_page=False)
    first = page.locator('#hList > .hblk').first.bounding_box(); harr = page.locator('.harr').bounding_box()
    assert first['y'] >= harr['y'] + harr['height'] - 1, (first, harr)   # arranging starts with the first block in view, not under the bar
    bar = page.locator('.harr').bounding_box(); top = page.locator('header.top').bounding_box()
    assert top is None and bar['y'] >= 0, (bar, top)   # on phones the top header is hidden so the arrange bar sits cleanly at the top
    assert page.evaluate("document.documentElement.scrollWidth") <= 390   # nothing sticks out sideways
    assert not page.locator('.hseg').first.is_visible() and not page.locator('.hsz').first.is_visible()   # no widths on a phone
    assert page.locator('#hList').evaluate("e=>getComputedStyle(e).gridTemplateColumns.split(' ').length") == 1
    drag_to_top(page, 'fixtures')
    assert edit_order(page)[0] == 'fixtures', edit_order(page)
    page.click('[data-act=homeReset]'); page.wait_for_timeout(300)
    assert edit_order(page) == std, edit_order(page)
    page.click('[data-act=homeDone]'); page.wait_for_timeout(900)
    me = store(page, 'members')['c1']; assert order(page) == std and me['homeHide'] == [] and me['homeHalf'] == [] and me['homeFull'] == [], me
    page.screenshot(path=OUT + '/home-dark-390.png', full_page=True)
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
