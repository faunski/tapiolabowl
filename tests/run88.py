# Expensive Mistakes after the post-game is saved: a coach can spend the winnings first, then roll on the team page.
# The roll can't be skipped: it blocks the team's next game, a result entered by hand and the end of the season.
import os as _os, re, json
from playwright.sync_api import sync_playwright

REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.environ.get('SCRATCH_DIR') or _os.path.join(REPO, 'tests', 'out')
_os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []

def go(page, h):
    page.goto(PAGE + '#' + h)
    page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')
    page.wait_for_timeout(200)

def store(page, col):
    d = page.evaluate('Object.fromEntries([...window.__store.entries()])')
    return {k[len(col) + 1:]: v for k, v in d.items() if k.startswith(col + '/') and k.count('/') == col.count('/') + 1}

def team(name, key, race, owner='c1', **kw):
    return {'name': name, 'raceKey': key, 'race': race, 'ownerId': owner, 'c1': '#1c4480', 'c2': '#f4d35e',
            'rerolls': 2, 'rerollCost': 50, 'fans': 1, 'apothecary': True, **kw}

def player(tid, n, pos, **kw):
    return {'teamId': tid, 'num': n, 'name': f'{pos.split()[0]} {n}', 'pos': pos, 'posKey': pos, 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4,
            'av': 9, 'cost': 50, 'skills': '', 'pri': 'G', 'sec': 'APS', 'adv': [], 'inj': [], 'status': 'active', 'createdAt': n, **kw}

seed = {
    'league/main': {'name': 'Tapiola Bowl', 'season': 'Season 1', 'started': True, 'startTr': 1000, 'rosterMax': 16},
    'members/own': {'name': 'Commissioner', 'owner': True, 'createdAt': 1},
    'members/c1': {'name': 'Coach Mikko', 'createdAt': 2},
    'roles/c1': {'role': 'coach'},
    'teams/hum': team('Eagles', 'human', 'Human', captainId='h1', assistants=1),
    'teams/orc': team('Boyz', 'orc', 'Orc'),
    'teams/liz': team('Scales', 'lizardmen', 'Lizardmen'),
    'ledger/hum': {'teamId': 'hum', 'amount': 90, 'note': 'Start', 'date': '2026-12-01', 'at': 1},
    'ledger/orc': {'teamId': 'orc', 'amount': 300, 'note': 'Start', 'date': '2026-12-01', 'at': 1},
    'ledger/liz': {'teamId': 'liz', 'amount': 900, 'note': 'Start', 'date': '2026-12-01', 'at': 1},
    'matches/post': {'kind': 'league', 'round': 1, 'date': '2026-12-16', 'home': 'hum', 'away': 'orc', 'status': 'scheduled',
                     'phase': 'post', 'createdAt': 1, 'live': {'on': False}, 'pre': {'ffH': 4, 'ffA': 4, 'plH': ['h1', 'jh'], 'plA': ['o1', 'jo']}},
    'matches/pre': {'kind': 'league', 'round': 2, 'date': '2026-12-23', 'home': 'liz', 'away': 'orc', 'status': 'scheduled', 'createdAt': 2},
    'players/jh': player('hum', 90, 'Human Lineman', name='Jo Human', journeyman=True, jmMatch='post', skills='Loner (4+)'),
    'players/jo': player('orc', 90, 'Orc Lineman', name='Jo Orc', journeyman=True, jmMatch='post', skills='Loner (4+)'),
    'matches/hand': {'kind': 'league', 'round': 3, 'date': '2026-12-30', 'home': 'hum', 'away': 'liz', 'status': 'scheduled', 'createdAt': 3},
}
for i in range(1, 13):
    seed[f'players/h{i}'] = player('hum', i, 'Human Lineman')
    seed[f'players/l{i}'] = player('liz', i, 'Skink Lineman', ma=8, st=2, av=8, cost=60, skills='Dodge, Stunty', pri='A', sec='GPS')
for i in range(1, 12):
    seed[f'players/o{i}'] = player('orc', i, 'Orc Lineman')
seed['players/o12'] = player('orc', 12, 'Orc Lineman', name='Limping Orc', inj=[{'kind': 'si', 'date': '2026-12-10', 'gp': 0, 'mng': True}])

def open_as(b, uid, owner, st):
    ctx = b.new_context(viewport={'width': 1280, 'height': 900})
    ctx.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx.add_init_script(path=REPO + '/tests/mock.js')
    ctx.add_init_script('window.__seed=' + json.dumps({'store': st, 'uid': uid, 'owner': owner}))
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.on('console', lambda m: errors.append('console: ' + m.text) if (m.type == 'error' and 'ERR_FAILED' not in m.text) or 'FSCHECK' in m.text else None)
    return ctx, page

def save_without_rolling(page):
    go(page, 'post-post')
    assert 'Want to spend the winnings first?' in page.inner_text('[data-em-card]')
    for k in ['fanH', 'fanA']:
        if page.locator(f'[data-act=poRoll][data-k={k}]').count(): page.click(f'[data-act=poRoll][data-k={k}]'); page.wait_for_timeout(200)
    for s in ['h', 'a']:
        page.click(f'[data-act=mvpRoll][data-k={s}]'); page.wait_for_timeout(250)
    page.click('[data-act=postSave]'); page.wait_for_timeout(600)
    m = store(page, 'matches')['post']
    assert m['status'] == 'played' and m['post']['emDue'] == {'h': True, 'a': True} and m['post']['em'] == {'h': None, 'a': None}, (page.inner_text('#toast'), m)
    assert 'Still to roll' in page.inner_text('#toast')

def hire(page, tid):
    go(page, 'team-' + tid); page.click('[data-act=addPlayer]'); page.wait_for_timeout(200)
    page.fill('#dlgForm [name=name]', 'New Signing'); page.click('#dsub'); page.wait_for_timeout(500)
    assert any(p.get('name') == 'New Signing' and p['teamId'] == tid for p in store(page, 'players').values()), page.inner_text('#dlg')

def amounts(page, tid):
    return sorted(e['amount'] for e in store(page, 'ledger').values() if e['teamId'] == tid)

def check_flow(b):
    ctx, page = open_as(b, 'own', True, seed)
    save_without_rolling(page)
    assert page.locator('[data-emdue]').count() == 2
    for w in (1280, 390):
        for theme in ('light', 'dark'):
            page.set_viewport_size({'width': w, 'height': 900}); go(page, 'team-orc')
            page.evaluate(f'document.documentElement.dataset.theme="{theme}"'); page.wait_for_timeout(250)
            assert page.evaluate('document.documentElement.scrollWidth') <= w + 1
            page.locator('[data-emdue]').screenshot(path=f'{OUT}/run88-due-{w}-{theme}.png')
    page.set_viewport_size({'width': 1280, 'height': 900})
    # the next game can't start
    go(page, 'pre-pre'); assert 'must roll Expensive Mistakes' in page.inner_text('#app') and 'phase' not in store(page, 'matches')['pre']
    # nor can a result be typed in, or the season end
    go(page, 'match-pre'); page.click('[data-act=report]'); page.wait_for_timeout(250)
    page.fill('#dlgForm [name=hs]', '1'); page.fill('#dlgForm [name=as]', '1')
    page.click('#dsub'); page.wait_for_timeout(300)
    if store(page, 'matches')['pre']['status'] != 'played': page.click('#dsub'); page.wait_for_timeout(300)
    assert store(page, 'matches')['pre']['status'] == 'scheduled' and 'must roll Expensive Mistakes' in page.inner_text('#dlg'), page.inner_text('#dlg')[-400:]
    go(page, 'home'); page.keyboard.press('Escape')
    go(page, 'league'); page.click('[data-act=newSeason]'); page.wait_for_timeout(200); page.click('#dsub'); page.wait_for_timeout(400)
    assert store(page, 'league')['main']['season'] == 'Season 1' and 'must roll Expensive Mistakes' in page.inner_text('#dlg')
    page.click('#dlgForm [data-close]'); page.wait_for_timeout(150)
    # spending the winnings: the Eagles (140k) drop to 90k, so they have nothing to roll
    hire(page, 'hum'); go(page, 'team-hum'); assert not page.locator('[data-emdue]').count()
    # the Boyz (350k) hire one player and roll on the 300k that is left: major incident, half is lost
    hire(page, 'orc'); go(page, 'team-orc'); page.click('[data-act=emLate]'); page.wait_for_timeout(200)
    page.locator('#dlg').screenshot(path=OUT + '/run88-roll.png')
    page.select_option('#dlgForm [name=d6]', '1'); page.click('#dsub'); page.wait_for_timeout(500)
    assert amounts(page, 'orc') == [-150, -50, 300], amounts(page, 'orc')
    m = store(page, 'matches')['post']
    assert m['post']['em']['a'] == {'out': 'ma', 'loss': 150, 'd6': 1} and m['post']['emDue']['a'] is False and m['snap']['a']['treasury'] == 150, m['post']
    assert not page.locator('[data-emdue]').count()
    go(page, 'post-post'); assert 'Major incident' in page.inner_text('#app')
    # the next game opens, and the Eagles' unused roll lapses once their next result is in
    go(page, 'pre-pre'); page.wait_for_timeout(300); assert store(page, 'matches')['pre']['phase'] == 'pre'
    go(page, 'match-hand'); page.click('[data-act=report]'); page.wait_for_timeout(250)
    for k, v in (('hs', '1'), ('as', '1'), ('winH', '60'), ('winA', '60')): page.fill(f'#dlgForm [name={k}]', v)
    page.click('#dsub'); page.wait_for_timeout(400)
    if store(page, 'matches')['hand']['status'] != 'played': page.click('#dsub'); page.wait_for_timeout(400)
    assert store(page, 'matches')['hand']['status'] == 'played' and store(page, 'matches')['post']['post']['emDue']['h'] is False
    go(page, 'team-hum'); assert not page.locator('[data-emdue]').count()
    ctx.close()

def check_other_coach(b):
    st = json.loads(json.dumps(seed)); st['teams/hum']['ownerId'] = 'c2'; st['members/c2'] = {'name': 'Coach Dana', 'createdAt': 3}; st['roles/c2'] = {'role': 'coach'}
    st['matches/post'].update(status='played', phase='done', hs=0, winH=50, winA=50, stats={}, injuries=[], post={'done': True, 'at': 5, 'fans': {'h': 0, 'a': 0}, 'em': {'h': None, 'a': None}, 'emDue': {'h': True, 'a': True}})
    st['matches/post']['as'] = 0
    ctx, page = open_as(b, 'c2', False, st)
    go(page, 'team-orc'); assert "Waiting for the team's coach" in page.inner_text('[data-emdue]') and not page.locator('[data-act=emLate]').count()
    go(page, 'home'); assert 'roll Expensive Mistakes' in page.inner_text('#app')
    # rolled by the site: whatever comes up, the match and the treasury agree
    go(page, 'team-hum'); page.click('[data-act=emLate]'); page.wait_for_timeout(200); page.click('#dsub'); page.wait_for_timeout(500)
    em = store(page, 'matches')['post']['post']['em']['h']
    assert em and sum(amounts(page, 'hum')) == 90 - em['loss'], em
    ctx.close()

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME)
    check_flow(b)
    check_other_coach(b)
    b.close()
print('ERRORS', errors)
assert not errors, errors
