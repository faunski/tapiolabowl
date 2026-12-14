# Whole-row clicks, season menu, steady search, admin-only treasury removal.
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
def submit(page): page.click('#dsub'); page.wait_for_timeout(300)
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
def treasury(page, tid): return sum(e['amount'] for e in store(page, 'ledger').values() if e['teamId'] == tid)
def tiles(page): return page.eval_on_selector_all('#app .tile .v', 'es=>es.map(e=>e.innerText.replace(/\\n/g,""))')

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
    put(page, 'members/u2', {'name': 'Coach Two', 'createdAt': 2}); put(page, 'roles/u2', {'role': 'coach'})
    put(page, 'league/main', {'name': 'Tapiola', 'season': 'Season 2', 'started': True, 'seasons': [{'name': 'Season 1', 'ended': '2026-11-30', 'table': [{'pos': 1, 'id': 'greens', 'name': 'Greens', 'p': 1, 'w': 1, 'd': 0, 'l': 0, 'tf': 3, 'ta': 0, 'cf': 0, 'ca': 0, 'pts': 3}]}]})
    for tid, nm, own in [('reds', 'Reds', 'u2'), ('greens', 'Greens', ''), ('blues', 'Blues', '')]:
        put(page, f'teams/{tid}', {'name': nm, 'raceKey': 'human', 'race': 'Human', 'rerollCost': 50, 'fans': 1, 'ownerId': own})
        put(page, f'ledger/s-{tid}', {'teamId': tid, 'amount': 1000, 'note': 'Start', 'date': '2026-12-01', 'at': 1})
    put(page, 'matches/old1', {'kind': 'league', 'round': 1, 'home': 'greens', 'away': 'blues', 'status': 'played', 'hs': 3, 'as': 0, 'archived': 'Season 1', 'date': '2026-11-01', 'createdAt': 1, 'updatedAt': 1})
    put(page, 'matches/new1', {'kind': 'league', 'round': 1, 'home': 'reds', 'away': 'blues', 'status': 'played', 'hs': 1, 'as': 1, 'date': '2026-12-05', 'createdAt': 2, 'updatedAt': 2})
    put(page, 'players/p1', {'teamId': 'reds', 'status': 'active', 'num': 1, 'name': 'Redd', 'pos': 'Human Lineman', 'posKey': 'Human Lineman', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 50, 'skills': '', 'pri': 'G', 'sec': 'ASD', 'adv': []})
    as_user(page, 'own', True, 'standings')

    # ---------- 1. clicking anywhere on a row opens its link
    rows = page.locator('#app tbody tr'); assert rows.count() == 3
    cell = page.locator('#app tbody tr', has_text='Reds').locator('td').last; cell.click(); page.wait_for_timeout(300)
    assert page.url.endswith('#team-reds'), page.url
    go(page, 'roster-reds'); page.click('[data-act=rMode][data-m=table]') if page.locator('[data-act=rMode][data-m=table]').count() else None; page.wait_for_timeout(150)
    page.locator('#app tbody tr', has_text='Redd').locator('td').nth(3).click(); page.wait_for_timeout(300); assert page.url.endswith('#player-p1'), page.url
    # rows with nowhere to go don't light up
    go(page, 'games-reds'); tr = page.locator('#app tbody tr', has_text='Start').first; tr.hover(); page.wait_for_timeout(100)
    assert tr.evaluate('e=>getComputedStyle(e).cursor') != 'pointer'

    # ---------- 2. season menu on Home
    go(page, 'standings'); page.click('#seasBtn'); page.wait_for_timeout(150)
    items = page.eval_on_selector_all('#seasMenu button', 'bs=>bs.map(b=>b.innerText.trim())')
    assert items[0].startswith('Season 2') and items[1] == 'Season 1' and items[-1] == 'Start a new season…', items
    page.click('#seasMenu [data-k="Season 1"]'); page.wait_for_timeout(300)
    t = text(page); assert "looking at Season 1" in t and page.locator('#seasMenu').is_hidden(), t[:300]
    names = page.eval_on_selector_all('#app tbody tr', 'rs=>rs.map(r=>r.innerText.split("\\t").join(" "))'); assert 'Greens' in names[0] and ' 3' in names[0], names
    go(page, 'fixtures'); t = text(page); assert 'Greens' in t, t[:800]
    sc = page.eval_on_selector_all('#app .fx', "es=>es.map(e=>[...e.querySelectorAll('.fxs:not(.none)')].map(x=>x.innerText.trim()).join('-'))"); assert '3-0' in sc or '0-3' in sc, sc   # the old season's result, one score at each end
    go(page, 'home'); assert 'Season 1 ·' in text(page)
    go(page, 'teams'); go(page, 'standings'); assert 'looking at Season 1' in text(page)           # the choice is remembered
    page.click('.pastnote [data-act=viewSeason]'); page.wait_for_timeout(300)
    assert 'looking at' not in text(page) and 'Reds' in page.eval_on_selector_all('#app tbody tr', 'rs=>rs.map(r=>r.innerText)')[0] + page.eval_on_selector_all('#app tbody tr', 'rs=>rs.map(r=>r.innerText)')[1]
    page.click('#seasBtn'); page.wait_for_timeout(150); page.click('#seasMenu [data-act=newSeason]'); page.wait_for_timeout(200)
    assert dlg(page) and 'End the season' in page.inner_text('#dlgForm'); page.click('#dlgForm [data-close]')
    page.screenshot(path=OUT + '/seasmenu-closed.png')
    page.click('#seasBtn'); page.wait_for_timeout(150); page.screenshot(path=OUT + '/seasmenu.png'); page.keyboard.press('Escape'); page.wait_for_timeout(100)
    assert page.locator('#seasMenu').is_hidden()

    # ---------- 3. search stays put while typing
    page.keyboard.press('/'); page.wait_for_timeout(200)
    top0 = page.evaluate('document.getElementById("dlg").getBoundingClientRect().top'); h0 = page.evaluate('document.getElementById("srchRes").getBoundingClientRect().height')
    for q in ['r', 're', 'redd', 'zzzz', 'e']:
        page.fill('#srchQ', q); page.wait_for_timeout(80)
        assert page.evaluate('document.getElementById("dlg").getBoundingClientRect().top') == top0 and page.evaluate('document.getElementById("srchRes").getBoundingClientRect().height') == h0, q
    page.screenshot(path=OUT + '/search-static.png'); page.keyboard.press('Escape'); page.wait_for_timeout(100)

    # ---------- 4. treasury entries: only admins can remove them
    go(page, 'games-reds'); assert page.locator('[data-act=delLedger]').count() >= 1
    as_user(page, 'u2', False, 'games-reds'); assert page.locator('[data-act=delLedger]').count() == 0
    go(page, 'team-reds'); tr0 = treasury(page, 'reds')
    page.click('[data-act=staff][data-k=rerolls][data-d="1"]'); page.wait_for_timeout(300); assert treasury(page, 'reds') == tr0 - 100
    page.click('#undoBtn'); page.wait_for_timeout(400)
    led = [e for e in store(page, 'ledger').values() if e['teamId'] == 'reds']
    assert treasury(page, 'reds') == tr0 and any(e['note'].startswith('Undone: ') for e in led) and store(page, 'teams')['reds'].get('rerolls', 0) == 0, led
    # ---------- abbreviations explained; back links are buttons
    go(page, 'standings')
    tt = page.eval_on_selector_all('#app thead th', 'ts=>Object.fromEntries(ts.map(t=>[t.textContent.trim(),t.title]))')
    assert tt.get('TD±') == 'Touchdown difference' and tt.get('Pts') == 'Points' and tt.get('W') == 'Won', tt
    page.click('#app thead th[title="Touchdown difference"]'); page.wait_for_timeout(150); assert 'TD±: Touchdown difference' in page.inner_text('#toast')
    go(page, 'roster-reds'); page.click('[data-act=rMode][data-m=table]') if page.locator('[data-act=rMode][data-m=table]').count() else None; page.wait_for_timeout(150)
    assert page.get_attribute('#app thead th[title="Movement Allowance"]', 'title') == 'Movement Allowance'
    go(page, 'player-p1'); t = text(page); assert 'Movement Allowance (MA)' in t and 'Armour Value (AV)' in t
    assert page.locator('#app a.btn.back').count() == 1 and page.locator('#app a.btn.back').inner_text().startswith('← Reds')
    page.screenshot(path=OUT + '/player-open-names.png', full_page=True)
    for theme in ['light', 'dark']:
        page.evaluate(f'document.documentElement.dataset.theme="{theme}"')
        page.set_viewport_size({'width': 390, 'height': 800}); go(page, 'standings')
        assert page.evaluate('document.documentElement.scrollWidth') <= 391
        page.click('#bnMore'); page.wait_for_timeout(250); page.click('#moreSeasBtn'); page.wait_for_timeout(150); page.screenshot(path=OUT + f'/seasmenu-390-{theme}.png'); page.keyboard.press('Escape'); page.wait_for_timeout(100); page.keyboard.press('Escape'); page.wait_for_timeout(150)
        page.keyboard.press('/'); page.wait_for_timeout(150); page.fill('#srchQ', 're'); page.wait_for_timeout(100); page.screenshot(path=OUT + f'/search-390-{theme}.png'); page.keyboard.press('Escape'); page.wait_for_timeout(100)
        page.set_viewport_size({'width': 1280, 'height': 900})
    b.close()
print('ERRORS', errors)
