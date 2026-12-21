# Post-match stats snapshot: frozen at match save (postSave & reportForm), immune to later team/match changes,
# adjusted cleanly on Edit result, cleared on Clear result (unplay), with legacy match fallback and mobile screenshots.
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
    page.wait_for_timeout(350)

def text(page):
    return page.inner_text('#app')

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

    # Reds: staff = 2*50 + 50 (Apo) = 150k, fans = 2, treasury = 150k
    put(page, 'teams/reds', {'name': 'Reds', 'raceKey': 'human', 'race': 'Human', 'rerolls': 2, 'rerollCost': 50, 'fans': 2, 'apothecary': True, 'ownerId': 'own', 'c1': '#aa2222', 'c2': '#ffffff'})
    # Blues: staff = 2*60 = 120k, fans = 3, treasury = 50k
    put(page, 'teams/blues', {'name': 'Blues', 'raceKey': 'orc', 'race': 'Orc', 'rerolls': 2, 'rerollCost': 60, 'fans': 3, 'apothecary': False, 'ownerId': 'own', 'c1': '#2233aa', 'c2': '#ffffff'})
    put(page, 'ledger/lr', {'teamId': 'reds', 'amount': 150, 'note': 'Start', 'date': '2026-12-01', 'at': 1})
    put(page, 'ledger/lb', {'teamId': 'blues', 'amount': 50, 'note': 'Start', 'date': '2026-12-01', 'at': 1})

    for i in range(5):
        put(page, f'players/r{i}', {'teamId': 'reds', 'num': i + 1, 'name': f'Red{i+1}', 'pos': 'Human Lineman', 'posKey': 'Human Lineman', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 50, 'skills': '', 'status': 'active', 'adv': []})
    put(page, 'players/r5', {'teamId': 'reds', 'num': 6, 'name': 'RedStar', 'pos': 'Blitzer', 'posKey': 'Blitzer', 'ma': 7, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 85, 'skills': 'Block', 'status': 'active', 'adv': []})
    # Two journeymen played for Reds in m1: jm1 will be hired, jm2 will be released
    put(page, 'players/jm1', {'teamId': 'reds', 'num': 12, 'name': 'Jerry Kept', 'pos': 'Human Lineman', 'posKey': 'Human Lineman', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 50, 'skills': 'Loner (4+)', 'journeyman': True, 'jmMatch': 'm1', 'status': 'active', 'adv': []})
    put(page, 'players/jm2', {'teamId': 'reds', 'num': 13, 'name': 'Joe Gone', 'pos': 'Human Lineman', 'posKey': 'Human Lineman', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 50, 'skills': 'Loner (4+)', 'journeyman': True, 'jmMatch': 'm1', 'status': 'active', 'adv': []})

    for i in range(6):
        put(page, f'players/b{i}', {'teamId': 'blues', 'num': i + 1, 'name': f'Blue{i+1}', 'pos': 'Orc Lineman', 'posKey': 'Orc Lineman', 'ma': 5, 'st': 3, 'ag': 3, 'pa': 4, 'av': 10, 'cost': 50, 'skills': '', 'status': 'active', 'adv': []})

    # ---------- 1. Round 1 (m1) saved via postSave captures exact post-game snapshot ----------
    put(page, 'matches/m1', {
        'kind': 'league', 'round': 1, 'date': '2026-12-05', 'home': 'reds', 'away': 'blues',
        'status': 'scheduled', 'phase': 'post', 'createdAt': 10,
        'pre': {'ffH': 4, 'ffA': 4, 'plH': ['r0', 'r1', 'r2', 'r3', 'r4', 'r5', 'jm1', 'jm2'], 'plA': ['b0', 'b1', 'b2', 'b3', 'b4', 'b5']},
        'live': {'on': False, 'half': 2, 'turnH': 8, 'turnA': 8},
        'postRolls': {
            'fanH': {'v': '5', 'how': 'rolled', 'reset': False, 'by': 'own', 'name': 'Boss', 'at': 1},
            'fanA': {'v': '1', 'how': 'rolled', 'reset': False, 'by': 'own', 'name': 'Boss', 'at': 1},
            'emH': {'v': '1', 'how': 'rolled', 'reset': False, 'by': 'own', 'name': 'Boss', 'at': 1},
            'emSubH': {'v': '3', 'how': 'rolled', 'reset': False, 'by': 'own', 'name': 'Boss', 'at': 1},
            'emA': {'v': '3', 'how': 'rolled', 'reset': False, 'by': 'own', 'name': 'Boss', 'at': 1},
        },
        # jm1 was ticked before the Expensive Mistakes roll, which then settled the hires; jm2 is let go
        'postState': {'keepJ': ['jm1']},
        'mvpRoll': {
            'h': {'noms': ['r0'], 'picked': ['r0'], 'roll': '1', 'how': 'rolled', 'by': 'own', 'name': 'Boss', 'at': 1},
            'a': {'noms': ['b0'], 'picked': ['b0'], 'roll': '1', 'how': 'rolled', 'by': 'own', 'name': 'Boss', 'at': 1},
        },
    })
    put(page, 'matches/m1/events/e1', {'t': 'td', 'team': 'h', 'pid': 'r0', 'half': 1, 'turn': 3, 'at': 10})
    put(page, 'matches/m1/events/e2', {'t': 'td', 'team': 'h', 'pid': 'r0', 'half': 1, 'turn': 6, 'at': 20})
    put(page, 'matches/m1/events/e3', {'t': 'cas', 'team': 'h', 'pid': 'r2', 'vpid': 'b5', 'out': 'dead', 'spp': True, 'half': 2, 'turn': 2, 'at': 30})
    put(page, 'matches/m1/events/e4', {'t': 'inj', 'team': 'h', 'vpid': 'r5', 'out': 'si', 'half': 2, 'turn': 4, 'at': 40})
    put(page, 'matches/m1/events/e5', {'t': 'td', 'team': 'a', 'pid': 'b0', 'half': 2, 'turn': 6, 'at': 50})
    put(page, 'matches/m1/events/e6', {'t': 'td', 'team': 'h', 'pid': 'r1', 'half': 2, 'turn': 8, 'at': 60})

    go(page, 'post-m1'); page.wait_for_timeout(300)
    assert page.locator('[data-jmkeep=jm1]').is_checked() and page.locator('[data-jmkeep=jm2]').is_disabled()
    page.click('[data-act=postSave]'); page.wait_for_timeout(500)
    assert '#match-m1' in page.url, page.url

    m1 = store(page, 'matches')['m1']
    sn1 = copy.deepcopy(m1.get('snap'))
    assert sn1 and 'h' in sn1 and 'a' in sn1, m1
    assert sn1['h']['tv'] == 535 and sn1['h']['ctv'] == 450, sn1['h']
    assert sn1['h']['treasury'] == 150 and sn1['h']['fans'] == 3 and sn1['h']['spp'] == 15, sn1['h']
    assert sn1['h']['w'] == 1 and sn1['h']['d'] == 0 and sn1['h']['l'] == 0 and sn1['h']['pts'] == 3 and sn1['h']['rank'] == 1 and sn1['h']['form'] == ['W'], sn1['h']
    assert sn1['a']['tv'] == 370 and sn1['a']['ctv'] == 370, sn1['a']
    assert sn1['a']['treasury'] == 110 and sn1['a']['fans'] == 2 and sn1['a']['spp'] == 7, sn1['a']
    assert sn1['a']['w'] == 0 and sn1['a']['d'] == 0 and sn1['a']['l'] == 1 and sn1['a']['pts'] == 0 and sn1['a']['rank'] == 2 and sn1['a']['form'] == ['L'], sn1['a']

    tp1 = page.inner_text('#app .tape.tape-post')
    assert 'Post-match stats' in tp1 and 'Snapshot of both teams right after this match.' in tp1, tp1
    assert 'tv after match' in tp1.lower() and 'treasury after match' in tp1.lower(), tp1
    assert '450k' in tp1 and '535k TV' in tp1 and '150k' in tp1 and '15 SPP' in tp1 and '3 DF' in tp1 and '#1 · 3 pts' in tp1, tp1
    assert '370k' in tp1 and '110k' in tp1 and '7 SPP' in tp1 and '2 DF' in tp1 and '−1' in tp1 and '#2 · 0 pts' in tp1, tp1

    # Desktop dark + light + mobile 390px screenshots right after match
    page.evaluate('document.getElementById("toast")?.classList.remove("on")')
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(150)
    page.locator('#app .tape.tape-post').screenshot(path=OUT + '/r49_postmatch_dark.png')
    page.evaluate('document.documentElement.dataset.theme="light"'); page.wait_for_timeout(150)
    page.locator('#app .tape.tape-post').screenshot(path=OUT + '/r49_postmatch_light.png')
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(200)
    assert page.evaluate('document.documentElement.scrollWidth') <= 390
    page.locator('#app .tape.tape-post').screenshot(path=OUT + '/r49_postmatch_390.png')
    page.set_viewport_size({'width': 1280, 'height': 900}); page.wait_for_timeout(150)

    # ---------- 2. Mutate teams heavily + play Round 2 (m2): Round 1 stats MUST stay frozen ----------
    put(page, 'teams/reds', {**store(page, 'teams')['reds'], 'rerolls': 4, 'fans': 6})
    put(page, 'teams/blues', {**store(page, 'teams')['blues'], 'rerolls': 3, 'fans': 1})
    put(page, 'players/r6', {'teamId': 'reds', 'num': 7, 'name': 'Ogre Bob', 'pos': 'Ogre', 'posKey': 'Ogre', 'ma': 5, 'st': 5, 'ag': 4, 'pa': 5, 'av': 10, 'cost': 140, 'skills': '', 'status': 'active', 'adv': []})
    put(page, 'players/r0', {**store(page, 'players')['r0'], 'adv': [{'id': 'a1', 'vt': 'rp', 'skill': 'Block', 'spp': 6, 'value': 20}]})
    put(page, 'ledger/lr2', {'teamId': 'reds', 'amount': 200, 'note': 'Sponsor', 'date': '2026-12-08', 'at': 2})
    put(page, 'ledger/lb2', {'teamId': 'blues', 'amount': 300, 'note': 'Sponsor', 'date': '2026-12-08', 'at': 2})

    # Round 2 saved via reportForm (manual entry) on 2026-12-12: Blues (home) crush Reds (away) 3-0 + injure b1 (li-ma)
    put(page, 'matches/m2', {'kind': 'league', 'round': 2, 'date': '2026-12-12', 'home': 'blues', 'away': 'reds', 'status': 'scheduled', 'createdAt': 20})
    go(page, 'match-m2'); page.wait_for_timeout(200)
    page.click('[data-act=report]'); page.wait_for_timeout(200)
    page.fill('#dlgForm [name=hs]', '3'); page.fill('#dlgForm [name=as]', '0')
    page.fill('#dlgForm [name=hcas]', '1'); page.fill('#dlgForm [name=acas]', '0')
    page.fill('#dlgForm [name=winH]', '90'); page.fill('#dlgForm [name=winA]', '40')
    page.fill('#dlgForm [name=td_b0]', '3'); page.fill('#dlgForm [name=cas_b0]', '1'); page.select_option('#dlgForm [name=inj_r4]', 'li-ma')
    submit(page); page.wait_for_timeout(300)

    # Check Round 2 snapshot was captured accurately
    m2 = store(page, 'matches')['m2']
    sn2 = m2.get('snap')
    assert sn2 and sn2['h']['treasury'] == 500 and sn2['a']['treasury'] == 390, sn2
    assert sn2['h']['w'] == 1 and sn2['h']['l'] == 1 and sn2['h']['form'] == ['L', 'W'], sn2['h']
    assert sn2['a']['w'] == 1 and sn2['a']['l'] == 1 and sn2['a']['form'] == ['W', 'L'], sn2['a']
    assert sn2['h']['rank'] == 1 and sn2['a']['rank'] == 2, sn2   # Blues ahead on TD diff (+2 vs -1)

    # Re-open Round 1 (#match-m1): verify snap object AND rendered .tape.tape-post are 100% IDENTICAL to tp1!
    go(page, 'match-m1'); page.wait_for_timeout(250)
    assert store(page, 'matches')['m1']['snap'] == sn1
    assert page.inner_text('#app .tape.tape-post') == tp1

    # ---------- 3. Edit Round 1 result (+10k winnings for Reds): TV/CTV/Fans/Record stay frozen, Treasury adjusts ----------
    page.click('[data-act=report]'); page.wait_for_timeout(200)
    page.fill('#dlgForm [name=winH]', '90')
    submit(page); page.wait_for_timeout(300)
    sn1_ed = store(page, 'matches')['m1']['snap']
    assert sn1_ed['h']['tv'] == 535 and sn1_ed['h']['ctv'] == 450 and sn1_ed['h']['fans'] == 3, sn1_ed['h']
    assert sn1_ed['h']['treasury'] == 160, sn1_ed['h']
    assert sn1_ed['h']['w'] == 1 and sn1_ed['h']['l'] == 0 and sn1_ed['h']['rank'] == 1 and sn1_ed['h']['form'] == ['W'], sn1_ed['h']

    # ---------- 4. Clear result (unplay) on Round 2 clears snap cleanly ----------
    go(page, 'match-m2'); page.wait_for_timeout(200)
    page.click('[data-act=unplay]'); page.wait_for_timeout(200); submit(page); page.wait_for_timeout(300)
    m2_cl = store(page, 'matches')['m2']
    assert m2_cl['status'] == 'scheduled' and 'snap' not in m2_cl, m2_cl

    # ---------- 5. Legacy played match without snap shows legacy subtitle + historical standings as of that match ----------
    put(page, 'matches/m0', {
        'kind': 'league', 'round': 0, 'date': '2026-11-28', 'home': 'reds', 'away': 'blues',
        'status': 'played', 'hs': 0, 'as': 2, 'hcas': 0, 'acas': 1, 'winH': 30, 'winA': 50,
        'stats': {'b0': {'td': 2, 'cas': 1}}, 'createdAt': 1
    })
    go(page, 'match-m0'); page.wait_for_timeout(250)
    tp0 = page.inner_text('#app .tape.tape-post')
    assert 'Legacy match: TV, treasury and fans show current team values.' in tp0, tp0
    assert '0-0-1' in tp0 and '1-0-0' in tp0, tp0   # ignores Round 1 (m1) when showing Round 0 (m0) record!
    # Editing a legacy match keeps it legacy (does not fabricate a snapshot from current team state)
    page.click('[data-act=report]'); page.wait_for_timeout(150); submit(page); page.wait_for_timeout(250)
    assert 'snap' not in store(page, 'matches')['m0']

    b.close()

print('ERRORS', errors)
assert not errors, errors
