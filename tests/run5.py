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
    put(page, 'matches/m1', {'kind': 'league', 'round': 1, 'date': '', 'home': 'reds', 'away': 'blues', 'status': 'scheduled', 'createdAt': 1})
    as_user(page, 'own', True, 'match-m1')


    # ---------- hire dialog name generator
    go(page, 'team-blues'); page.click('[data-act=addPlayer]'); page.wait_for_timeout(150)
    assert page.input_value('#dlgForm [name=name]') == ''
    page.click('#nameGen'); page.wait_for_timeout(50); n1 = page.input_value('#dlgForm [name=name]')
    assert n1 and dlg(page), n1
    page.click('#nameGen'); page.wait_for_timeout(50); n2 = page.input_value('#dlgForm [name=name]')
    print('orc names:', n1, '|', n2)
    fill(page, {'posKey': 'Troll'}); page.wait_for_timeout(50); n3 = page.input_value('#dlgForm [name=name]')
    assert n3 != n2, 'name rerolls with position'
    print('troll:', n3)
    page.fill('#dlgForm [name=name]', 'Typed Name'); fill(page, {'posKey': 'Orc Blitzer'}); page.wait_for_timeout(50)
    assert page.input_value('#dlgForm [name=name]') == 'Typed Name'
    page.click('#nameGen'); page.wait_for_timeout(50); nm = page.input_value('#dlgForm [name=name]')
    submit(page); assert not dlg(page), page.inner_text('#dmsg')
    assert any(v['name'] == nm for v in store(page, 'players').values())
    page.screenshot(path=OUT + '/name-team.png')
    # edit dialog also has it
    page.click('[data-act=addPlayer]'); page.wait_for_timeout(150); page.screenshot(path=OUT + '/name-dlg.png'); page.click('#dlgForm [data-close]')
    # ---------- list builder
    go(page, 'lists'); page.click('[data-act=newList]'); page.wait_for_timeout(100)
    fill(page, {'name': 'Rats', 'rules': 'eb26', 'race': 'skaven'}); submit(page); page.wait_for_timeout(200)
    for i in [0, 0, 0, 2, 3]: page.click(f'[data-act=lAdd][data-i="{i}"]'); page.wait_for_timeout(60)
    assert 'Name the unnamed' in text(page)
    page.click('[data-act=lName][data-i="1"]'); page.wait_for_timeout(100)
    v = page.input_value('#l-pn-1'); assert v and page.input_value('#l-pn-0') == '', v
    page.click('[data-act=lNameAll]'); page.wait_for_timeout(150)
    names = [page.input_value(f'#l-pn-{i}') for i in range(5)]
    assert all(names) and names[1] == v and len(set(names)) == 5, names
    assert 'Reroll all names' in text(page)
    print('skaven:', names)
    page.click('[data-act=lNameAll]'); page.wait_for_timeout(150)
    assert [page.input_value(f'#l-pn-{i}') for i in range(5)] != names
    page.wait_for_timeout(1200)
    lists = store(page, 'lists'); L = list(lists.values())[0]; assert all(p['name'] for p in L['players']), L
    page.screenshot(path=OUT + '/name-list.png', full_page=True)
    page.set_viewport_size({'width': 380, 'height': 800}); page.wait_for_timeout(100)
    page.screenshot(path=OUT + '/name-list-m.png', full_page=True)
    b.close()
print('ERRORS', errors)
