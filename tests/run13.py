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
    # seed teams/players/ledger
    put(page, 'teams/reds', {'name': 'Reds', 'raceKey': 'human', 'race': 'Human', 'rerolls': 0, 'rerollCost': 50, 'fans': 2, 'ownerId': 'own', 'c1': '#aa2222', 'c2': '#ffffff'})
    put(page, 'teams/blues', {'name': 'Blues', 'raceKey': 'orc', 'race': 'Orc', 'rerolls': 0, 'rerollCost': 60, 'fans': 3, 'ownerId': 'u2', 'c1': '#2233aa', 'c2': '#ffffff', 'brutes': True})
    put(page, 'ledger/l1', {'teamId': 'reds', 'amount': 1000, 'note': 'Start', 'date': '2026-12-01', 'at': 1})
    put(page, 'ledger/l2', {'teamId': 'blues', 'amount': 1000, 'note': 'Start', 'date': '2026-12-01', 'at': 1})
    for i in range(9): put(page, f'players/r{i}', {'teamId': 'reds', 'num': i + 1, 'name': f'Red{i+1}', 'pos': 'Human Lineman', 'posKey': 'Human Lineman', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 50, 'skills': '', 'pri': 'G', 'sec': 'ASD', 'status': 'active', 'adv': []})
    for i in range(11): put(page, f'players/b{i}', {'teamId': 'blues', 'num': i + 1, 'name': f'Blue{i+1}', 'pos': 'Orc Lineman', 'posKey': 'Orc Lineman', 'ma': 5, 'st': 3, 'ag': 3, 'pa': 4, 'av': 10, 'cost': 50, 'skills': '', 'pri': 'GS', 'sec': 'AD', 'status': 'active', 'adv': []})
    put(page, 'players/b11', {'teamId': 'blues', 'num': 12, 'name': 'Blitz', 'pos': 'Orc Blitzer', 'posKey': 'Orc Blitzer', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 10, 'cost': 85, 'skills': 'Block, Break Tackle', 'pri': 'GS', 'sec': 'AD', 'status': 'active', 'adv': []})
    put(page, 'matches/m1', {'kind': 'league', 'round': 1, 'date': '', 'home': 'reds', 'away': 'blues', 'status': 'scheduled', 'createdAt': 1,
        'pre': {'weather': 'Perfect Conditions', 'plH': [f'r{i}' for i in range(9)], 'plA': [f'b{i}' for i in range(12)]}, 'live': {'on': True, 'half': 1, 'turnH': 0, 'turnA': 0, 'hs': 0, 'as': 0}})
    as_user(page, 'own', True, 'live-m1')
    L = lambda: store(page, 'matches')['m1']['live']
    ev = lambda: list(store(page, 'matches/m1/events').values())
    def endturn(): page.click('[data-act=endTurn]'); page.wait_for_timeout(150)
    def kick(kt=None):
        page.click('.kickbar [data-act=kickoff]'); page.wait_for_timeout(120)
        if kt: fill(page, {'kt': kt})
        fill(page, {'kr': '7'}); submit(page); assert not dlg(page), page.inner_text('#dmsg')
    assert page.locator('[data-act=endTurn]').count() == 0   # nobody's turn before the kick-off

    # ---------- turns alternate: the receiving team goes first, End turn passes it on
    kick('a')
    l = L(); assert l['active'] == 'h' and l['turnH'] == 1 and l['turnA'] == 0 and l['recv1'] == 'h', l
    assert page.locator('[data-act=endTurn]').count() == 1 and page.locator('.lv .turn.on').count() == 1 and 'Their turn' in text(page)
    endturn(); l = L(); assert l['active'] == 'a' and l['turnA'] == 1, l
    endturn(); l = L(); assert l['active'] == 'h' and l['turnH'] == 2, l
    page.click('[data-act=turnBack]'); page.wait_for_timeout(150); l = L(); assert l['active'] == 'a' and l['turnH'] == 1 and l['turnA'] == 1, l
    page.click('[data-act=turnBack]'); page.wait_for_timeout(150); l = L(); assert l['active'] == 'h' and l['turnH'] == 1 and l['turnA'] == 0, l
    page.click('[data-act=turnBack]'); page.wait_for_timeout(150); l = L(); assert l['turnH'] == 1, l   # can't go before the first turn
    # a touchdown ends the turn; the scorer kicks and the other team plays next
    page.click('[data-act=ev][data-k=td][data-s=h]'); page.wait_for_timeout(100); fill(page, {'pid': 'r0'}); submit(page)
    l = L(); assert not l.get('active') and l['hs'] == 1, l
    assert page.locator('[data-act=endTurn]').count() == 0 and 'Touchdown Reds' in text(page)
    page.click('.kickbar [data-act=kickoff]'); page.wait_for_timeout(120); assert page.input_value('#dlgForm [name=kt]') == 'h'
    page.click('#koRoll'); page.wait_for_timeout(50); submit(page)
    if dlg(page): fill(page, {'wxs': 'Perfect Conditions'}); submit(page)   # a weather roll asks for the new weather
    l = L(); assert l['active'] == 'a' and l['turnA'] == 1, l
    k = [e for e in ev() if e['t'] == 'kick'][-1]; assert k['dice'].startswith('2D6:'), k
    assert '2D6:' in page.inner_text('.feed') if page.locator('.feed').count() else '2D6:' in text(page)

    # ---------- dice bar rolls go into the feed
    page.click('[data-act=dice][data-k=d6]'); page.wait_for_timeout(200)
    d = [e for e in ev() if e['t'] == 'dice']; assert len(d) == 1 and d[0]['text'].startswith('D6:') and d[0]['team'] == 'a', d
    page.click('[data-act=dice][data-k="2d6"]'); page.wait_for_timeout(200)
    assert len([e for e in ev() if e['t'] == 'dice']) == 2 and 'Dice' in text(page) and 'D6:' in text(page)

    # ---------- casualty roll: D16 then D6 for a lasting injury
    page.click('[data-act=ev][data-k=cas][data-s=a]'); page.wait_for_timeout(120)
    page.evaluate('window.__r=Math.random;Math.random=()=>0.8'); page.click('#casRollBtn'); page.evaluate('Math.random=window.__r')
    assert page.input_value('#dlgForm [name=out]') == 'li-ag' and 'D16: 13' in page.inner_text('#casOut') and 'Neck Injury' in page.inner_text('#casOut'), page.inner_text('#casOut')
    fill(page, {'pid': 'b11', 'vpid': 'r2'}); submit(page); assert not dlg(page), page.inner_text('#dmsg')
    c = [e for e in ev() if e['t'] == 'cas'][-1]; assert c['out'] == 'li-ag' and 'Neck Injury' in c['dice'], c
    assert 'D16: 13' in text(page)
    # rolled, then changed by hand: the roll is not stored
    page.click('[data-act=ev][data-k=cas][data-s=a]'); page.wait_for_timeout(120)
    page.evaluate('window.__r=Math.random;Math.random=()=>0.0'); page.click('#casRollBtn'); page.evaluate('Math.random=window.__r')
    assert page.input_value('#dlgForm [name=out]') == 'bh'
    fill(page, {'pid': '', 'vpid': 'r3', 'out': 'dead'}); submit(page)
    c = [e for e in ev() if e['t'] == 'cas'][-1]; assert c['out'] == 'dead' and 'dice' not in c, c
    # own injury dialog has the roll too; 15-16 is Dead
    page.click('[data-act=ev][data-k=inj][data-s=h]'); page.wait_for_timeout(120)
    page.evaluate('window.__r=Math.random;Math.random=()=>0.99'); page.click('#casRollBtn'); page.evaluate('Math.random=window.__r')
    assert page.input_value('#dlgForm [name=out]') == 'dead'; page.click('#dlgForm [data-close]')

    # ---------- half-time and full time once both teams have had 8 turns
    put(page, 'matches/m1', {**store(page, 'matches')['m1'], 'live': {**L(), 'turnH': 8, 'turnA': 8, 'active': 'a'}}); page.wait_for_timeout(150)
    endturn(); assert not L().get('active') and 'Half-time' in text(page) and 'Reds kick off the second half' in text(page), text(page)[:800]
    assert page.locator('.kickbar [data-act=kickoff]').count() == 0
    page.click('.kickbar [data-act=half]'); page.wait_for_timeout(100); submit(page); page.wait_for_timeout(150)
    l = L(); assert l['half'] == 2 and l['turnH'] == 0 and l['turnA'] == 0, l
    page.click('.kickbar [data-act=kickoff]'); page.wait_for_timeout(120); assert page.input_value('#dlgForm [name=kt]') == 'h'   # first-half receivers kick
    fill(page, {'kr': '7'}); submit(page)
    l = L(); assert l['active'] == 'a' and l['turnA'] == 1 and l['recv1'] == 'h', l
    for theme in ['light', 'dark']:
        page.evaluate(f'document.documentElement.dataset.theme="{theme}"'); page.wait_for_timeout(80)
        page.screenshot(path=OUT + f'/live-turns-{theme}.png', full_page=True)
    put(page, 'matches/m1', {**store(page, 'matches')['m1'], 'live': {**L(), 'turnH': 8, 'turnA': 8, 'active': 'h'}}); page.wait_for_timeout(150)
    endturn(); assert 'Full time' in text(page) and page.locator('.kickbar [data-act=endLive]').count() == 1
    page.set_viewport_size({'width': 390, 'height': 844}); go(page, 'live-m1')
    assert page.evaluate('document.documentElement.scrollWidth') <= 391
    page.screenshot(path=OUT + '/live-turns-390.png', full_page=True)
    # ---------- top bar: Home + season in the corner; every tab fully visible at common widths
    for w in [1920, 1600, 1440, 1366, 1280, 1100, 900, 800]:
        page.set_viewport_size({'width': w, 'height': 900}); go(page, 'home'); page.wait_for_timeout(150)
        r = page.evaluate('''(()=>{const n=document.getElementById('tabs'),a=[...n.querySelectorAll('a')],nb=n.getBoundingClientRect(),last=a[a.length-1].getBoundingClientRect();
          return {over:n.scrollWidth>n.clientWidth+1,lastR:last.right,navR:nb.right,two:document.querySelector('.top').classList.contains('two'),txt:a[a.length-1].innerText,home:document.getElementById('homeLink').innerText}})()''')
        assert r['lastR'] <= r['navR'] + 1 and r['txt'] == 'League' and not page.evaluate("document.getElementById('tabs').classList.contains('more')"), (w, r)
        assert r['home'].split('\n')[0] == 'Home' and 'Season 1' in r['home'], r
        assert page.get_attribute('#homeLink', 'aria-current') == 'page'
        if w in (1600, 1280):
            for theme in ['light', 'dark']:
                page.evaluate(f'document.documentElement.dataset.theme="{theme}"'); page.wait_for_timeout(60)
                page.screenshot(path=OUT + f'/topbar-{w}-{theme}.png', clip={'x': 0, 'y': 0, 'width': w, 'height': 120})
    page.set_viewport_size({'width': 390, 'height': 844}); go(page, 'home'); page.wait_for_timeout(150)
    assert page.evaluate("document.getElementById('tabs').classList.contains('more')")   # tabs scroll sideways on a phone, with a fade at the edge
    page.screenshot(path=OUT + '/topbar-390.png', clip={'x': 0, 'y': 0, 'width': 390, 'height': 130})
    page.click('#seasBtn'); page.wait_for_timeout(150); assert page.is_visible('#seasMenu'); page.keyboard.press('Escape')
    b.close()
print('ERRORS', errors)
