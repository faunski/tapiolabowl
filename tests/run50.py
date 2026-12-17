# Commissioner baseline home page layout (league/main.homeBase):
# - Commissioner uses Arrange mode to save a baseline layout for everyone ("Save for everyone")
#   or save a separate personal layout ("Save for myself") and switch back ("Use baseline").
# - Coaches without a personal layout & signed-out visitors inherit the league baseline automatically.
# - Coaches with a personal layout keep it, and Reset returns them to the league baseline.
import os as _os
REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.path.join(REPO, 'tests', 'out'); _os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
import re, json, copy
from playwright.sync_api import sync_playwright
PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []

def go(page, h):
    page.goto(PAGE + '#' + h)
    page.wait_for_timeout(250)

def as_user(page, uid, owner, h='home'):
    st = page.evaluate('window.__store?Object.fromEntries(window.__store.entries()):{}')
    page.add_init_script('window.__seed=' + json.dumps({'store': st, 'uid': uid, 'owner': owner}))
    page.goto(PAGE + '#' + h)
    page.reload()
    page.wait_for_timeout(400)
    page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')

def put(page, path, obj):
    page.evaluate("([p,o])=>window.claude.use('db').then(db=>db.doc(p).set(o))", [path, obj])
    page.wait_for_timeout(25)

def store(page, col):
    d = page.evaluate('Object.fromEntries([...window.__store.entries()])')
    return {k[len(col) + 1:]: v for k, v in d.items() if k.startswith(col + '/') and k.count('/') == col.count('/') + 1}

def submit(page):
    page.click('#dsub')
    page.wait_for_timeout(300)

def order(page):
    return page.eval_on_selector_all('#app .hlist > .hblk', 'es=>es.map(e=>e.dataset.k)')

def edit_order(page):
    return page.eval_on_selector_all('#hList > .hblk', 'es=>es.map(e=>e.dataset.k)')

def wide(page, k, sel='#app .hlist'):
    return page.locator(f'{sel} > .hblk[data-k="{k}"]').evaluate("e=>e.classList.contains('w2')")

def settle(page):
    page.wait_for_function("!document.querySelector('.hblk.dragging,.hblk.sizing') && document.getAnimations().length === 0", timeout=10000)
    page.wait_for_timeout(200)

def drag(page, k, target_k, where='left'):
    vp = page.viewport_size
    page.set_viewport_size({'width': 1280, 'height': 1800}); page.wait_for_timeout(150)
    page.locator(f'#hList > .hblk[data-k="{k}"]').scroll_into_view_if_needed()
    b = page.locator(f'#hList > .hblk[data-k="{k}"]').bounding_box()
    x0, y0 = b['x'] + b['width'] / 2, b['y'] + min(36, b['height'] / 2)
    t = page.locator(f'#hList > .hblk[data-k="{target_k}"]').bounding_box()
    tx = t['x'] + {'left': t['width'] * .2, 'right': t['width'] * .8}.get(where, t['width'] / 2)
    ty = t['y'] + {'top': 8, 'bottom': t['height'] - 8}.get(where, t['height'] / 2)
    page.mouse.move(x0, y0); page.mouse.down()
    for i in range(1, 13):
        page.mouse.move(x0 + (tx - x0) * i / 12, y0 + (ty - y0) * i / 12)
        page.wait_for_timeout(15)
    page.wait_for_timeout(120); page.mouse.up(); settle(page)
    page.set_viewport_size(vp); page.wait_for_timeout(100)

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
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'Season 1', 'notice': 'Round 1 due Friday', 'started': True})
    put(page, 'teams/reds', {'name': 'Reds', 'raceKey': 'human', 'race': 'Human', 'rerolls': 2, 'rerollCost': 50, 'fans': 2, 'ownerId': 'c1', 'c1': '#aa2222', 'c2': '#ffffff'})
    put(page, 'teams/blues', {'name': 'Blues', 'raceKey': 'orc', 'race': 'Orc', 'rerolls': 2, 'rerollCost': 60, 'fans': 2, 'ownerId': 'own', 'c1': '#2233aa', 'c2': '#ffffff'})
    put(page, 'matches/m0', {'kind': 'league', 'round': 1, 'date': '2026-12-01', 'home': 'reds', 'away': 'blues', 'status': 'played', 'hs': 2, 'as': 1, 'hcas': 1, 'acas': 0, 'createdAt': 1})
    put(page, 'matches/m1', {'kind': 'league', 'round': 2, 'date': '2026-12-20', 'home': 'reds', 'away': 'blues', 'status': 'scheduled', 'createdAt': 2})

    # ---------- 1. Admin arrange bar shows baseline + personal controls; regular coach sees only personal controls ----------
    go(page, 'home'); page.wait_for_timeout(300)
    page.click('[data-act=homeArrange]'); page.wait_for_timeout(500)
    assert page.locator('.harr [data-act=homeSaveBase]').is_visible()
    assert page.locator('.harr [data-act=homeSaveMe]').is_visible()
    assert page.locator('.harr [data-act=homeReset]').is_visible()
    assert page.locator('.harr [data-act=homeDone]').text_content().strip() == 'Cancel'
    assert page.locator('.harr [data-act=homeUseBase]').count() == 0
    assert 'Default layout' in page.inner_text('.harr')

    # Screenshots of admin arrange bar (dark, light, 390px mobile)
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(150)
    page.locator('.harr').screenshot(path=OUT + '/r50_arrange_adm_dark.png')
    page.evaluate('document.documentElement.dataset.theme="light"'); page.wait_for_timeout(150)
    page.locator('.harr').screenshot(path=OUT + '/r50_arrange_adm_light.png')
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(200)
    assert page.evaluate('document.documentElement.scrollWidth') <= 390
    bar = page.locator('.harr').bounding_box(); first = page.locator('#hList > .hblk').first.bounding_box()
    assert first['y'] >= bar['y'] + bar['height'] - 1, (first, bar)
    page.locator('.harr').screenshot(path=OUT + '/r50_arrange_adm_390.png')
    page.set_viewport_size({'width': 1280, 'height': 900}); page.wait_for_timeout(150)

    # Draft edits trigger ZERO writes; Cancel discards cleanly
    w0 = page.evaluate('window.__writes')
    page.click('#hList [data-act=homeHide][data-id=stats]'); page.wait_for_timeout(150)
    page.click('#hw-standings-2'); page.wait_for_timeout(150)
    page.wait_for_timeout(800)
    assert page.evaluate('window.__writes') == w0, 'admin draft must not auto-save to Firestore'
    page.click('[data-act=homeDone]'); page.wait_for_timeout(200)
    assert 'stats' in order(page) and not wide(page, 'standings'), order(page)

    # Regular coach does NOT see baseline controls
    as_user(page, 'c1', False, 'home'); page.wait_for_timeout(250)
    page.click('[data-act=homeArrange]'); page.wait_for_timeout(300)
    assert page.locator('.harr [data-act=homeSaveBase]').count() == 0
    assert page.locator('.harr [data-act=homeSaveMe]').count() == 0
    assert page.locator('.harr [data-act=homeDone]').text_content().strip() == 'Done'
    page.click('[data-act=homeDone]'); page.wait_for_timeout(150)

    # ---------- 2. Commissioner saves baseline layout for everyone ----------
    as_user(page, 'own', True, 'home'); page.wait_for_timeout(250)
    page.click('[data-act=homeArrange]'); page.wait_for_timeout(500)
    drag(page, 'fixtures', 'news', 'top')
    page.click('#hw-standings-2'); page.wait_for_timeout(150)
    page.click('#hList [data-act=homeHide][data-id=stats]'); page.wait_for_timeout(150)
    want_base = [k for k in edit_order(page) if k != 'stats']
    page.click('[data-act=homeSaveBase]'); page.wait_for_timeout(200)
    assert 'Save baseline layout for everyone?' in page.inner_text('#dlgForm')
    assert page.locator('#dlgForm [name=clearMe]').count() == 0   # no personal override yet
    submit(page); page.wait_for_timeout(350)

    hb1 = copy.deepcopy(store(page, 'league')['main'].get('homeBase'))
    assert hb1 and 'homeOrder' in hb1 and hb1['homeHide'] == ['stats'] and hb1['homeFull'] == ['standings'], hb1
    assert 'homeOrder' not in store(page, 'members')['own']
    assert order(page) == want_base and wide(page, 'standings') and 'stats' not in order(page), order(page)

    # ---------- 3. Coach without personal layout & signed-out visitor inherit baseline ----------
    page.evaluate('localStorage.clear()')
    as_user(page, 'c2', False, 'home'); page.wait_for_timeout(300)
    c2_ord = order(page)
    assert 'stats' not in c2_ord and wide(page, 'standings') and c2_ord.index('fixtures') < c2_ord.index('news'), c2_ord

    page.evaluate('localStorage.clear()')
    as_user(page, 'v9', False, 'home'); page.wait_for_timeout(300)
    v9_ord = order(page)
    assert 'stats' not in v9_ord and wide(page, 'standings') and v9_ord.index('fixtures') < v9_ord.index('news'), v9_ord

    # ---------- 4. Commissioner saves a separate personal layout ("Save for myself") ----------
    as_user(page, 'own', True, 'home'); page.wait_for_timeout(250)
    page.click('[data-act=homeArrange]'); page.wait_for_timeout(500)
    assert 'League baseline' in page.inner_text('.harr')
    drag(page, 'news', 'latest', 'top')
    page.click('#hList [data-act=homeHide][data-id=stats]'); page.wait_for_timeout(150)   # unhide stats for personal only
    own_personal = edit_order(page)
    page.click('[data-act=homeSaveMe]'); page.wait_for_timeout(350)

    assert store(page, 'league')['main']['homeBase'] == hb1, 'Save for myself must not alter league baseline'
    assert store(page, 'members')['own']['homeOrder'] and store(page, 'members')['own']['homeHide'] == []
    assert order(page) == own_personal and 'stats' in order(page) and order(page).index('news') < order(page).index('latest')

    # c2 & v9 still see the league baseline
    as_user(page, 'c2', False, 'home'); page.wait_for_timeout(250)
    assert order(page) == c2_ord, order(page)

    # ---------- 5. Commissioner updates baseline for everyone while keeping their personal layout ----------
    as_user(page, 'own', True, 'home'); page.wait_for_timeout(250)
    page.click('[data-act=homeArrange]'); page.wait_for_timeout(500)
    assert 'Personal layout' in page.inner_text('.harr') and page.locator('.harr [data-act=homeUseBase]').is_visible()
    page.click('[data-act=homeReset]'); page.wait_for_timeout(200)   # resets draft to league baseline
    assert [k for k in edit_order(page) if k != 'stats'] == want_base, (edit_order(page), want_base)
    assert page.locator('#hList .hblk.off[data-k=stats]').count() == 1 and wide(page, 'standings', '#hList')
    page.click('#hList [data-act=homeHide][data-id=notice]'); page.wait_for_timeout(150)
    page.click('[data-act=homeSaveBase]'); page.wait_for_timeout(200)
    page.locator('#dlgForm [name=clearMe]').uncheck(); page.wait_for_timeout(100)
    submit(page); page.wait_for_timeout(350)

    assert set(store(page, 'league')['main']['homeBase']['homeHide']) == {'stats', 'notice'}
    # Own still sees their personal layout (both stats and notice visible, news before latest)
    assert 'stats' in order(page) and 'notice' in order(page) and order(page).index('news') < order(page).index('latest')
    # c2 sees the updated baseline (stats & notice hidden)
    as_user(page, 'c2', False, 'home'); page.wait_for_timeout(250)
    assert 'stats' not in order(page) and 'notice' not in order(page), order(page)

    # ---------- 6. Commissioner switches back to baseline ("Use baseline") ----------
    as_user(page, 'own', True, 'home'); page.wait_for_timeout(250)
    page.click('[data-act=homeArrange]'); page.wait_for_timeout(400)
    page.click('[data-act=homeUseBase]'); page.wait_for_timeout(350)
    assert store(page, 'members')['own']['homeOrder'] is None
    assert 'stats' not in order(page) and 'notice' not in order(page) and order(page).index('fixtures') < order(page).index('news')

    # ---------- 7. Coach with personal override keeps it, and Reset returns them to league baseline ----------
    as_user(page, 'c1', False, 'home'); page.wait_for_timeout(250)
    page.click('[data-act=homeArrange]'); page.wait_for_timeout(400)
    page.click('#hList [data-act=homeHide][data-id=stats]'); page.wait_for_timeout(150)   # show stats personally
    page.click('#hList [data-act=homeHide][data-id=leaders]'); page.wait_for_timeout(150)
    page.click('[data-act=homeDone]'); page.wait_for_timeout(900)
    assert 'stats' in order(page) and 'leaders' not in order(page)

    page.click('[data-act=homeArrange]'); page.wait_for_timeout(400)
    page.click('[data-act=homeReset]'); page.wait_for_timeout(300)
    page.click('[data-act=homeDone]'); page.wait_for_timeout(900)
    assert store(page, 'members')['c1']['homeOrder'] is None
    assert 'stats' not in order(page) and 'notice' not in order(page) and 'leaders' in order(page), order(page)

    b.close()

print('ERRORS', errors)
assert not errors, errors
