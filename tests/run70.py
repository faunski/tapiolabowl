# Match timeline colors & polish: turnovers and used re-rolls are red, gained re-rolls are green, even for green teams.
import os as _os
REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.path.join(REPO, 'tests', 'out'); _os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
import re, json
from playwright.sync_api import sync_playwright
PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []

def go(page, h): page.goto(PAGE + '#' + h); page.wait_for_timeout(300)
def put(page, path, obj):
    page.evaluate("([p,o])=>window.claude.use('db').then(db=>db.doc(p).set(o))", [path, obj]); page.wait_for_timeout(25)

def as_user(page, uid, owner, h='home'):
    st = page.evaluate('window.__store?Object.fromEntries(window.__store.entries()):{}')
    page.add_init_script('window.__seed=' + json.dumps({'store': st, 'uid': uid, 'owner': owner}))
    page.goto(PAGE + '#' + h); page.reload(); page.wait_for_timeout(400)
    page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')

def rgb_parts(s):
    m = re.findall(r'\d+(?:\.\d+)?', s or '')
    return tuple(float(x) for x in m[:3]) if len(m) >= 3 else (0.0, 0.0, 0.0)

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
    put(page, 'league/main', {'name': 'Tapiola', 'season': 'S1', 'started': True})
    # Deliberately use a GREEN home team (#1b5a35) so any team-color leak on turnover/RR-use would show as green
    put(page, 'teams/orcs', {'name': 'Orcland Raiders', 'raceKey': 'orc', 'race': 'Orc', 'c1': '#1b5a35', 'c2': '#f5f2e8', 'rerollCost': 60, 'fans': 2, 'ownerId': 'own'})
    put(page, 'teams/humans', {'name': 'Reikland Reavers', 'raceKey': 'human', 'race': 'Human', 'c1': '#1f4f9e', 'c2': '#ffffff', 'rerollCost': 50, 'fans': 2, 'ownerId': 'own'})
    put(page, 'players/o1', {'teamId': 'orcs', 'num': 1, 'name': 'Varag', 'pos': 'Orc Blitzer', 'cost': 85, 'status': 'active', 'adv': []})
    put(page, 'players/h1', {'teamId': 'humans', 'num': 1, 'name': 'Griff', 'pos': 'Human Blitzer', 'cost': 85, 'status': 'active', 'adv': []})
    put(page, 'matches/m1', {'kind': 'league', 'round': 1, 'home': 'orcs', 'away': 'humans', 'status': 'played', 'hs': 2, 'as': 1, 'hcas': 1, 'acas': 0, 'date': '2026-12-05', 'createdAt': 10})
    evs = [
        ('e1', {'t': 'kick', 'team': 'a', 'half': 1, 'turn': 0, 'roll': 7, 'at': 101}),
        ('e2', {'t': 'rr', 'team': 'h', 'kind': 'add', 'count': 1, 'left': 4, 'reason': 'Brilliant Coaching', 'half': 1, 'turn': 0, 'at': 102}),
        ('e3', {'t': 'rr', 'team': 'h', 'kind': 'use', 'count': 1, 'left': 3, 'half': 1, 'turn': 2, 'at': 103}),
        ('e4', {'t': 'to', 'team': 'h', 'half': 1, 'turn': 2, 'at': 104}),
        ('e5', {'t': 'cas', 'team': 'h', 'pid': 'o1', 'vpid': 'h1', 'out': 'bh', 'half': 1, 'turn': 4, 'at': 105}),
        ('e6', {'t': 'td', 'team': 'h', 'pid': 'o1', 'half': 1, 'turn': 6, 'at': 106}),
        ('e7', {'t': 'cp', 'team': 'a', 'pid': 'h1', 'half': 2, 'turn': 2, 'at': 107}),
        ('e8', {'t': 'rr', 'team': 'a', 'kind': 'use', 'count': 2, 'left': 1, 'half': 2, 'turn': 3, 'at': 108}),
        ('e9', {'t': 'td', 'team': 'a', 'pid': 'h1', 'half': 2, 'turn': 4, 'at': 109}),
        ('e10', {'t': 'lore', 'team': 'h', 'name': 'Boss', 'text': 'Crowd goes wild as Varag bulldozes the line.', 'half': 2, 'turn': 6, 'at': 110}),
        ('e11', {'t': 'td', 'team': 'h', 'pid': 'o1', 'half': 2, 'turn': 8, 'at': 111}),
    ]
    for eid, ev in evs:
        put(page, f'matches/m1/events/{eid}', ev)

    go(page, 'match-m1'); page.wait_for_timeout(350)

    # Verify semantic classes & computed colors in both light and dark modes
    for theme in ['light', 'dark']:
        page.evaluate(f'document.documentElement.dataset.theme="{theme}"'); page.wait_for_timeout(260)
        to_btn = page.locator('.mtl-pin.is-to .mtl-ibtn').first
        rr_use = page.locator('.mtl-pin.is-rr-use .mtl-ibtn').first
        rr_add = page.locator('.mtl-pin.is-rr-add .mtl-ibtn').first
        assert to_btn.count() == 1 and rr_use.count() == 1 and rr_add.count() == 1

        # Turnover on GREEN team must have RED color and RED border (R > G)
        to_c = rgb_parts(to_btn.evaluate('e=>getComputedStyle(e).color'))
        to_b = rgb_parts(to_btn.evaluate('e=>getComputedStyle(e).borderColor'))
        assert to_c[0] > to_c[1] and to_b[0] > to_b[1], (theme, 'turnover not red', to_c, to_b)

        # Used re-roll on GREEN team must have RED color and RED border (R > G)
        ru_c = rgb_parts(rr_use.evaluate('e=>getComputedStyle(e).color'))
        ru_b = rgb_parts(rr_use.evaluate('e=>getComputedStyle(e).borderColor'))
        assert ru_c[0] > ru_c[1] and ru_b[0] > ru_b[1], (theme, 'rr-use not red', ru_c, ru_b)

        # Gained re-roll must have GREEN color and GREEN border (G > R)
        ra_c = rgb_parts(rr_add.evaluate('e=>getComputedStyle(e).color'))
        ra_b = rgb_parts(rr_add.evaluate('e=>getComputedStyle(e).borderColor'))
        assert ra_c[1] > ra_c[0] and ra_b[1] > ra_b[0], (theme, 'rr-add not green', ra_c, ra_b)

        # Open turnover tooltip for visual screenshot inspection
        to_btn.click(); page.wait_for_timeout(200)
        page.locator('.mtimeline').screenshot(path=OUT + f'/timeline-{theme}.png')
        to_btn.click(); page.wait_for_timeout(100)

    # Check color key and team legend dots exist
    assert page.locator('.mtl-key .mtl-ki').count() == 3
    assert page.locator('.mtl-leg .mtl-dot').count() == 2

    # Mobile stage card gets red border for turnover and green border for gained RR
    page.set_viewport_size({'width': 390, 'height': 800})
    go(page, 'match-m1'); page.wait_for_timeout(300)
    page.locator('.mtl-pin.is-to .mtl-ibtn').first.click(); page.wait_for_timeout(150)
    sc_to = rgb_parts(page.locator('.mtl-stage-card').evaluate('e=>getComputedStyle(e).borderLeftColor'))
    assert sc_to[0] > sc_to[1], ('mobile turnover stage card not red', sc_to)
    page.locator('.mtl-pin.is-rr-add .mtl-ibtn').first.click(); page.wait_for_timeout(150)
    sc_ra = rgb_parts(page.locator('.mtl-stage-card').evaluate('e=>getComputedStyle(e).borderLeftColor'))
    assert sc_ra[1] > sc_ra[0], ('mobile rr-add stage card not green', sc_ra)

    b.close()
print('ERRORS', errors)
assert not errors, errors
