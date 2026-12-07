# Player links from the top lists open at the top of the player page; team names there and on the player page link to the team; team and player mottos on the banners.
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
def order(page, sec): return page.eval_on_selector_all(f'#{sec} .fx a.fxm', 'es=>es.map(e=>e.getAttribute("href").split("-").pop())')
def put(page, path, obj): page.evaluate("([p,o])=>window.claude.use('db').then(db=>db.doc(p).set(o))", [path, obj]); page.wait_for_timeout(30)
def y(): return page.evaluate('scrollY')

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 1280, 'height': 700})
    ctx.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx.add_init_script(path=REPO + '/tests/mock.js')
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.on('console', lambda m: errors.append('console: ' + m.text) if (m.type == 'error' and 'ERR_FAILED' not in m.text) or 'FSCHECK' in m.text else None)
    page.goto(PAGE); as_user(page, 'own', True)
    put(page, 'members/own', {'name': 'Boss', 'owner': True, 'createdAt': 1})
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'Season 1'})
    for k, n in [('a', 'Alpha Orcs'), ('b', 'Beta Orcs')]: put(page, f'teams/{k}', {'name': n, 'raceKey': 'orc', 'race': 'Orc', 'rerolls': 0, 'rerollCost': 50, 'fans': 1, 'ownerId': 'own', 'c1': '#2a5d9f', 'c2': '#ffffff'})
    for i in range(12): put(page, f'players/p{i}', {'name': f'Player {i}', 'teamId': 'a' if i % 2 else 'b', 'pos': 'Lineman', 'num': i, 'cost': 50, 'createdAt': i, 'ev': [{'k': 'td', 'n': i + 1, 'date': '2026-12-01', 'at': 1}]})
    as_user(page, 'own', True, 'player-p11')

    # ---------- a player opened from the top lists starts at the top, even the one you were just looking at
    page.mouse.wheel(0, 3000); page.wait_for_timeout(300); assert y() > 200, y()
    go(page, 'leaders'); page.mouse.wheel(0, 3000); page.wait_for_timeout(300); assert y() > 100, y()
    page.locator("#app .plink[href='#player-p11']").first.click(); page.wait_for_timeout(500)
    assert page.url.endswith('#player-p11') and y() == 0, y()
    go(page, 'leaders'); page.mouse.wheel(0, 3000); page.wait_for_timeout(300)
    page.locator("#app .plink[href='#player-p2']").last.click(); page.wait_for_timeout(500); assert page.url.endswith('#player-p2') and y() == 0, y()
    # the Back button still goes back to where you were on the list
    go(page, 'leaders'); page.mouse.wheel(0, 3000); page.wait_for_timeout(300); y0 = y()
    page.locator("#app .plink[href='#player-p4']").last.click(); page.wait_for_timeout(400); assert y() == 0
    page.click('#app a.back'); page.wait_for_timeout(500); assert page.url.endswith('#leaders') and abs(y() - y0) < 3, (y(), y0)
    go(page, 'home'); page.mouse.wheel(0, 3000); page.wait_for_timeout(300)
    page.locator("#app .plink").last.click(); page.wait_for_timeout(500); assert '#player-' in page.url and y() == 0, y()

    # ---------- the player's team links to the team, in the top lists, the records and on the player page
    go(page, 'leaders')
    tl = page.eval_on_selector_all('#app .card a.ltm', 'es=>es.map(e=>[e.getAttribute("href"),e.innerText.trim().split("\\n").pop()])')
    assert ['#team-a', 'Alpha Orcs'] in tl and ['#team-b', 'Beta Orcs'] in tl, tl
    page.locator("#app a.ltm[href='#team-a']").first.click(); page.wait_for_timeout(400); assert page.url.endswith('#team-a') and y() == 0
    go(page, 'records'); assert page.locator("#app a.ltm[href^='#team-']").count() > 0
    go(page, 'player-p3'); assert page.inner_text('#app .teamhead .sub a') == 'Alpha Orcs'
    page.click('#app .teamhead .sub a'); page.wait_for_timeout(400); assert page.url.endswith('#team-a')

    # ---------- team motto: click the empty space on the banner
    assert page.inner_text('#app .teamhead .motto .mhint') == 'Set up a motto here'
    page.click('#app .teamhead .motto .mbtn'); page.wait_for_timeout(200); assert dlg(page)
    fill(page, {'motto': '  "Waaagh, then lunch!"  '}); submit(page); page.wait_for_timeout(300)
    assert store(page, 'teams')['a']['motto'] == 'Waaagh, then lunch!' and store(page, 'teams')['a']['mottoHint'] is True
    q = page.locator('#app .teamhead .motto .mq'); assert q.inner_text() == '“Waaagh, then lunch!”', q.inner_text()
    st = q.evaluate('e=>{const s=getComputedStyle(e);return [s.fontFamily,s.fontStyle,parseFloat(s.fontSize)]}')
    assert 'Dancing Script' in st[0] and st[1] == 'italic' and st[2] >= 24, st
    right = page.evaluate("(()=>{const h=document.querySelector('#app .teamhead').getBoundingClientRect(),q=document.querySelector('#app .teamhead .mq').getBoundingClientRect(),m=document.querySelector('#app .teamhead .thmain h1').getBoundingClientRect();return [h.right-q.right,q.left-m.left]})()")
    assert right[0] < 60 and right[1] > 300, right   # on the right side of the banner
    page.screenshot(path=OUT + '/motto-team.png', clip={'x': 0, 'y': 60, 'width': 1280, 'height': 260})
    assert 'motto set to' in json.dumps(store(page, 'log'))
    # click it again to change it
    page.click('#app .teamhead .motto .mbtn'); page.wait_for_timeout(200); assert page.input_value('#dlgForm [name=motto]') == 'Waaagh, then lunch!'; page.keyboard.press('Escape'); page.wait_for_timeout(200)

    # ---------- hide the hint on the other team; the space still opens the motto
    go(page, 'team-b'); page.click('#app .teamhead .motto .mx'); page.wait_for_timeout(300)
    assert store(page, 'teams')['b']['mottoHint'] is False and page.locator('#app .teamhead .mhint').count() == 0 and page.locator('#app .teamhead .mx').count() == 0
    assert page.locator('#app .teamhead .motto .mbtn').count() == 1 and 'motto' not in store(page, 'teams')['b']
    page.click('#app .teamhead .motto .mbtn'); page.wait_for_timeout(200); assert not page.is_checked('#dlgForm [name=hint]')
    page.check('#dlgForm [name=hint]'); submit(page); page.wait_for_timeout(300)
    assert store(page, 'teams')['b']['mottoHint'] is True and page.inner_text('#app .teamhead .mhint') == 'Set up a motto here'

    # ---------- player motto
    go(page, 'player-p3'); assert page.inner_text('#app .teamhead .motto .mhint') == 'Set up a motto here'
    page.click('#app .teamhead .motto .mbtn'); page.wait_for_timeout(200); fill(page, {'motto': 'Nobody passes me twice.'}); submit(page); page.wait_for_timeout(300)
    assert store(page, 'players')['p3']['motto'] == 'Nobody passes me twice.' and page.inner_text('#app .teamhead .mq') == '“Nobody passes me twice.”'
    page.screenshot(path=OUT + '/motto-player.png', clip={'x': 0, 'y': 60, 'width': 1280, 'height': 260})

    # ---------- someone who can't edit the team sees the motto, but nothing to click and no hint
    as_user(page, 'guest', False, 'team-a')
    assert page.inner_text('#app .teamhead .mq') == '“Waaagh, then lunch!”' and page.locator('#app .teamhead .mbtn').count() == 0
    go(page, 'team-b'); assert page.locator('#app .teamhead .motto').count() == 0
    as_user(page, 'own', True, 'team-a')

    # ---------- dark mode and a phone
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(150)
    page.screenshot(path=OUT + '/motto-team-dark.png', clip={'x': 0, 'y': 60, 'width': 1280, 'height': 260})
    page.evaluate('document.documentElement.dataset.theme="light"')
    page.set_viewport_size({'width': 390, 'height': 844}); go(page, 'team-a'); page.wait_for_timeout(250)
    assert page.evaluate('document.documentElement.scrollWidth') <= 390
    page.locator('#app .teamhead').screenshot(path=OUT + '/motto-team-390.png')
    go(page, 'player-p3'); page.wait_for_timeout(200); assert page.evaluate('document.documentElement.scrollWidth') <= 390
    page.locator('#app .teamhead').screenshot(path=OUT + '/motto-player-390.png')

    # ---------- removing a motto: empty the field
    page.set_viewport_size({'width': 1280, 'height': 700}); go(page, 'team-a')
    page.click('#app .teamhead .motto .mbtn'); page.wait_for_timeout(200); fill(page, {'motto': ''}); submit(page); page.wait_for_timeout(300)
    assert 'motto' not in store(page, 'teams')['a'] and page.inner_text('#app .teamhead .mhint') == 'Set up a motto here'
    page.click('#undoBtn'); page.wait_for_timeout(400); assert store(page, 'teams')['a']['motto'] == 'Waaagh, then lunch!'
    b.close()
print('ERRORS', errors)
