# Icon decluttering across Home and secondary container titles:
# Verifies Home container titles without redundant icons while preserving high-signal icons
# (KPI hero tiles, Standings trophy, Leaders star/ball/skull, Notice board wax seal).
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
    page.wait_for_timeout(250)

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
    ctx = b.new_context(viewport={'width': 1280, 'height': 900})
    ctx.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx.add_init_script(path=REPO + '/tests/mock.js')
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.on('console', lambda m: errors.append('console: ' + m.text) if (m.type == 'error' and 'ERR_FAILED' not in m.text) or 'FSCHECK' in m.text else None)

    page.goto(PAGE); as_user(page, 'own', True)
    put(page, 'members/own', {'name': 'Commissioner', 'owner': True, 'createdAt': 1})
    put(page, 'league/main', {
        'name': 'Tapiola Blood Bowl', 'season': 'Season 1', 'started': True,
        'notice': 'Round 2 deadline is Sunday evening! Remember to log casualties.'
    })
    put(page, 'teams/reds', {'name': 'Reikland Reavers', 'raceKey': 'human', 'race': 'Human', 'rerolls': 3, 'rerollCost': 50, 'fans': 3, 'ownerId': 'own', 'c1': '#aa2222', 'c2': '#ffffff'})
    put(page, 'teams/orcs', {'name': 'Orcland Raiders', 'raceKey': 'orc', 'race': 'Orc', 'rerolls': 2, 'rerollCost': 60, 'fans': 2, 'ownerId': 'own', 'c1': '#1b5a35', 'c2': '#ffffff'})
    put(page, 'players/p1', {'teamId': 'reds', 'ord': 0, 'num': 1, 'name': 'Griff', 'pos': 'Blitzer', 'posKey': 'Blitzer', 'ma': 7, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 85, 'skills': 'Block', 'status': 'active', 'adv': [], 'inj': []})
    put(page, 'players/p2', {'teamId': 'orcs', 'ord': 0, 'num': 1, 'name': 'Varag', 'pos': 'Blitzer', 'posKey': 'Blitzer', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 10, 'cost': 80, 'skills': 'Block', 'status': 'active', 'adv': [], 'inj': []})
    put(page, 'matches/m1', {'kind': 'league', 'round': 1, 'date': '2026-12-05', 'home': 'reds', 'away': 'orcs', 'status': 'played', 'hs': 2, 'as': 1, 'hcas': 1, 'acas': 2, 'stats': {'p1': {'td': 2}, 'p2': {'td': 1, 'cas': 2}}, 'post': {'done': True}})
    put(page, 'matches/m2', {'kind': 'league', 'round': 2, 'date': '2026-12-12', 'home': 'orcs', 'away': 'reds', 'status': 'scheduled'})
    put(page, 'news/n1', {'title': 'Season kickoff!', 'text': 'The pitch is muddy and ready for Round 2.', 'by': 'own', 'name': 'Commissioner', 'at': 100})
    put(page, 'log/l1', {'what': 'Round 1 logged', 'by': 'own', 'name': 'Commissioner', 'at': 100})

    go(page, 'home')
    # Verify remaining .hico headings on Home are ONLY the high-signal ones (Standings trophy + Leaders star/ball/skull)
    hicos = page.evaluate('[...document.querySelectorAll("#app .hico")].map(e=>[e.textContent.trim(), e.dataset.ico])')
    expected = [
        ['Standings', 'trophy'],
        ['Most SPP', 'star'],
        ['Top scorers', 'ball'],
        ['Most casualties', 'skull'],
    ]
    assert hicos == expected, f'Unexpected .hico headings on Home: {hicos}'

    # Notice board keeps the wax seal without a duplicate scroll icon
    assert page.locator('#app .note.notice-seal svg.wax').count() == 1
    assert page.locator('#app .note.notice-seal .hico').count() == 0

    # KPI tiles keep their corner icons
    assert page.locator('#app .hero .tile .tico').count() == 5

    # Screenshots in dark, light, and 390px phone
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(80)
    page.screenshot(path=OUT + '/home53-dark.png', full_page=True)
    page.evaluate('document.documentElement.dataset.theme="light"'); page.wait_for_timeout(80)
    page.screenshot(path=OUT + '/home53-light.png', full_page=True)
    page.set_viewport_size({'width': 390, 'height': 844})
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(80)
    assert page.evaluate('document.documentElement.scrollWidth') <= 390
    page.screenshot(path=OUT + '/home53-390.png', full_page=True)

    b.close()
print('ERRORS', errors)
assert not errors, errors
