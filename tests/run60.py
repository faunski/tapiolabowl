# Personal Home cards docked in the wide-screen side rails:
# 1. At >= 1760px on #home:
#    - Left rail (#side): My team -> My team lists -> Available actions & info
#    - Right rail (#calSide): Match calendar -> Your upcoming matches
#    - Center column (#app): todo, mine, and cal are omitted (no duplication)
# 2. On non-Home pages (e.g. #team-reds) at 1900px: #calSide hides, #side drops Available actions & info and restores Upcoming games under My team
# 3. On narrow viewports (1280px & 390px) on #home: todo, mine, and cal remain in #app cleanly
import os as _os
import re, json
REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.path.join(REPO, 'tests', 'out'); _os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
from playwright.sync_api import sync_playwright
PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []

def go(page, h):
    page.goto(PAGE + '#' + h)
    page.wait_for_timeout(280)

def as_user(page, uid, owner, h='home'):
    st = page.evaluate('window.__store?Object.fromEntries(window.__store.entries()):{}')
    page.add_init_script('window.__seed=' + json.dumps({'store': st, 'uid': uid, 'owner': owner}))
    page.goto(PAGE + '#' + h)
    page.reload()
    page.wait_for_timeout(350)
    page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')

def put(page, path, obj):
    page.evaluate("([p,o])=>window.claude.use('db').then(db=>db.doc(p).set(o))", [path, obj])
    page.wait_for_timeout(20)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 1900, 'height': 1050})
    ctx.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx.add_init_script(path=REPO + '/tests/mock.js')
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.on('console', lambda m: errors.append('console: ' + m.text) if (m.type == 'error' and 'ERR_FAILED' not in m.text) or 'FSCHECK' in m.text else None)

    page.goto(PAGE); as_user(page, 'own', True)
    put(page, 'members/own', {'name': 'Commissioner', 'owner': True, 'createdAt': 1})
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'Season 1', 'started': True, 'notice': 'Round 2 deadline is Sunday evening!'})
    put(page, 'teams/reds', {'name': 'Reikland Reavers', 'raceKey': 'human', 'race': 'Human', 'rerolls': 3, 'rerollCost': 50, 'fans': 3, 'ownerId': 'own', 'c1': '#aa2222', 'c2': '#ffffff'})
    put(page, 'teams/orcs', {'name': 'Orcland Raiders', 'raceKey': 'orc', 'race': 'Orc', 'rerolls': 2, 'rerollCost': 60, 'fans': 2, 'ownerId': 'u2', 'c1': '#1b5a35', 'c2': '#ffffff'})
    put(page, 'players/p1', {'teamId': 'reds', 'ord': 0, 'num': 1, 'name': 'Griff', 'pos': 'Blitzer', 'posKey': 'Blitzer', 'ma': 7, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 85, 'skills': 'Block', 'status': 'active', 'adv': [], 'inj': []})
    put(page, 'players/p2', {'teamId': 'orcs', 'ord': 0, 'num': 1, 'name': 'Varag', 'pos': 'Blitzer', 'posKey': 'Blitzer', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 10, 'cost': 80, 'skills': 'Block', 'status': 'active', 'adv': [], 'inj': []})
    put(page, 'lists/l1', {'name': 'Euro Reavers', 'coach': 'Commissioner', 'race': 'human', 'rules': 'eb26', 'players': [], 'ownerId': 'own', 'createdAt': 1, 'updatedAt': 1})
    put(page, 'matches/m1', {'kind': 'league', 'round': 1, 'date': '2026-12-05', 'home': 'reds', 'away': 'orcs', 'status': 'played', 'hs': 2, 'as': 1, 'hcas': 1, 'acas': 2, 'stats': {'p1': {'td': 2}, 'p2': {'td': 1, 'cas': 2}}, 'post': {'done': True}})
    put(page, 'matches/m2', {'kind': 'league', 'round': 2, 'date': '2026-12-14', 'home': 'orcs', 'away': 'reds', 'status': 'scheduled'})
    put(page, 'news/n1', {'title': 'Season kickoff!', 'text': 'The pitch is muddy and ready for Round 2.', 'by': 'own', 'name': 'Commissioner', 'at': 100})

    # 1. Wide Home (1900x1050)
    go(page, 'home')
    # Center column must NOT render todo, mine, or cal
    for k in ('todo', 'mine', 'cal'):
        assert page.locator(f'#app .hblk[data-k={k}]').count() == 0, f'Expected {k} moved to side rail on wide screen'

    # Left rail: My team -> My team lists -> Available actions & info
    left_heads = page.eval_on_selector_all('#side .sbox h3', 'es=>es.map(e=>e.innerText.trim().toUpperCase())')
    assert left_heads == ['MY TEAM', 'MY TEAM LISTS', 'AVAILABLE ACTIONS & INFO'], left_heads
    st = page.inner_text('#side .sbox.stodo')
    assert 'Griff' in st and '★' in st and 'SPP' in st and 'Advance' in st, st
    # No duplicate "Upcoming games" subheading inside My team on wide Home
    assert 'upcoming games' not in page.inner_text('#side .sbox >> nth=0').lower()

    # Right rail: Match calendar -> Your upcoming matches
    assert page.locator('#calSide').is_visible()
    right_heads = page.eval_on_selector_all('#calSide .sbox h3', 'es=>es.map(e=>e.innerText.trim().toUpperCase())')
    assert right_heads == ['MATCH CALENDAR', 'YOUR UPCOMING MATCHES'], right_heads
    assert 'Orcland Raiders' in page.inner_text('#calSide .sbox.smine') and 'Pre-game' in page.inner_text('#calSide .sbox.smine')

    # Geometry check: left rail left of main, right rail right of main, boxes stacked vertically
    geom = page.evaluate("""() => {
        const m = document.querySelector('main').getBoundingClientRect();
        const L = [...document.querySelectorAll('#side .sbox')].map(e => e.getBoundingClientRect());
        const R = [...document.querySelectorAll('#calSide .sbox')].map(e => e.getBoundingClientRect());
        return {
            mainL: m.left, mainR: m.right,
            lRight: Math.max(...L.map(b => b.right)),
            rLeft: Math.min(...R.map(b => b.left)),
            lOrder: L[1].top > L[0].bottom && L[2].top > L[1].bottom,
            rOrder: R[1].top > R[0].bottom,
        };
    }""")
    assert geom['lRight'] < geom['mainL'] and geom['rLeft'] > geom['mainR'] and geom['lOrder'] and geom['rOrder'], geom

    # Wide Home screenshots (dark & light)
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(80)
    page.screenshot(path=OUT + '/home54-wide-dark.png')
    page.evaluate('document.documentElement.dataset.theme="light"'); page.wait_for_timeout(80)
    page.screenshot(path=OUT + '/home54-wide-light.png')

    # 2. Non-Home page at 1900px: right rail hides, left rail returns to My team (with Upcoming games) + My team lists
    go(page, 'team-reds')
    assert page.locator('#calSide').is_hidden()
    left_team = page.eval_on_selector_all('#side .sbox h3', 'es=>es.map(e=>e.innerText.trim().toUpperCase())')
    assert left_team == ['MY TEAM', 'MY TEAM LISTS'], left_team
    assert 'upcoming games' in page.inner_text('#side .sbox >> nth=0').lower()

    # 3. Narrow desktop (1280px) & phone (390px): todo, mine, cal return to #app cleanly
    page.set_viewport_size({'width': 1280, 'height': 900}); go(page, 'home')
    assert page.locator('#calSide').is_hidden()
    for k in ('todo', 'mine', 'cal'):
        assert page.locator(f'#app .hblk[data-k={k}]').count() == 1, f'Expected {k} back in #app at 1280px'

    page.set_viewport_size({'width': 390, 'height': 844}); go(page, 'home')
    assert page.evaluate('document.documentElement.scrollWidth') <= 390
    for k in ('todo', 'mine', 'cal'):
        assert page.locator(f'#app .hblk[data-k={k}]').count() == 1, f'Expected {k} in #app at 390px'

    b.close()
print('ERRORS', errors)
assert not errors, errors
