# A pre-game that was started can be cancelled (from the pre-game page or the match page): the match goes back to not started and its pre-game choices are cleared.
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
    for t, pre, pos in [('reds', 'r', 'Human Lineman'), ('blues', 'b', 'Orc Lineman')]:
        for i in range(11): put(page, f'players/{pre}{i}', {'teamId': t, 'num': i + 1, 'name': f'{t[:-1].title()}{i+1}', 'pos': pos, 'posKey': pos, 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 50, 'skills': '', 'status': 'active', 'adv': []})
    put(page, 'matches/m0', {'kind': 'league', 'round': 1, 'date': '2026-12-20', 'home': 'reds', 'away': 'blues', 'status': 'scheduled', 'createdAt': 1})
    m0 = lambda: store(page, 'matches')['m0']
    # not started: no cancel button anywhere
    go(page, 'match-m0')
    page.locator('#app a[href="#pre-m0"]').filter(has_text='Pre-game & play live').first.wait_for(timeout=5000)
    assert page.locator('#app [data-act=cancelPre]').count() == 0 and 'Pre-game & play live' in page.text_content('#app')
    # opening the pre-game starts it; pick some weather
    go(page, 'pre-m0'); page.wait_for_timeout(300); assert m0().get('phase') == 'pre', m0()
    page.select_option('#pre-wxsel', index=2); page.wait_for_timeout(400); assert m0()['pre'].get('weather'), m0()['pre']
    assert page.locator('#app [data-act=cancelPre]').count() == 1
    page.screenshot(path=f'{OUT}/r45_pre_cancel_btn.png', full_page=True); page.locator('#app .flowact').screenshot(path=f'{OUT}/r45_pre_btns.png')
    # the match page offers "Back to the pre-game" and "Cancel pre-game"
    go(page, 'match-m0'); t = page.inner_text('#app'); assert 'back to the pre-game' in t.lower() and page.locator('#app [data-act=cancelPre]').count() == 1, t[:600]
    page.locator('#app .tbar, #app .row').filter(has=page.locator('[data-act=cancelPre]')).first.screenshot(path=f'{OUT}/r45_match_btns.png')
    # cancel, but say no in the dialog: nothing changes
    page.click('#app [data-act=cancelPre]'); page.wait_for_timeout(200); assert 'Cancel the pre-game?' in page.inner_text('#dlgForm')
    page.keyboard.press('Escape'); page.wait_for_timeout(300); assert m0().get('phase') == 'pre'
    # cancel for real
    page.click('#app [data-act=cancelPre]'); page.wait_for_timeout(200); submit(page); page.wait_for_timeout(300)
    d = m0(); assert 'phase' not in d and 'pre' not in d and d['status'] == 'scheduled' and d['home'] == 'reds', d
    assert page.url.endswith('#match-m0') and page.locator('#app [data-act=cancelPre]').count() == 0 and 'pre-game & play live' in page.inner_text('#app').lower()
    # staying on the match page doesn't bring back "Pre-game has started"
    page.wait_for_timeout(800); assert page.url.endswith('#match-m0'), page.url
    # the pre-game can be started again, and cancelled from its own page
    go(page, 'pre-m0'); page.wait_for_timeout(300); assert m0().get('phase') == 'pre' and not m0()['pre'].get('weather'), m0()
    page.click('#app [data-act=cancelPre]'); page.wait_for_timeout(200); submit(page); page.wait_for_timeout(300)
    assert 'phase' not in m0() and page.url.endswith('#match-m0')
    # once kicked off there's no cancelling the pre-game
    go(page, 'pre-m0'); page.wait_for_timeout(300)
    page.click('[data-act=preRoll][data-k=d3H]'); page.wait_for_timeout(120)
    page.click('[data-act=preRoll][data-k=d3A]'); page.wait_for_timeout(120)
    page.click('#app [data-act=startLive]'); page.wait_for_timeout(500)
    assert m0()['live']['on'] and page.url.endswith('#live-m0'), page.url
    go(page, 'match-m0'); assert page.locator('#app [data-act=cancelPre]').count() == 0
    # phone width
    put(page, 'matches/m1', {'kind': 'friendly', 'date': '2026-12-21', 'home': 'blues', 'away': 'reds', 'status': 'scheduled', 'createdAt': 2})
    page.set_viewport_size({'width': 390, 'height': 844}); go(page, 'pre-m1'); page.wait_for_timeout(300); no_overflow(page)
    page.wait_for_timeout(3500); page.locator('#app .flowact').screenshot(path=f'{OUT}/r45_pre_btns_390.png')
    go(page, 'match-m1'); no_overflow(page); page.screenshot(path=f'{OUT}/r45_match_390.png')
    b.close()
print('ERRORS', errors)
