# Rules and clean-up sweep, December 2026:
# 1. Post-game order: journeymen are hired before Expensive Mistakes, so the roll uses what is left afterwards.
#    Once a team's roll is in, its hires are locked until an admin resets the roll.
# 2. A concession that is picked by mistake can be cleared, and the score comes back.
# 3. Team Captains can be fired (GW errata), coaches can't fire below 11 eligible players or remove bought re-rolls.
# 4. A Star Player pair is one Star Player choice that takes two roster spaces, in matches and in team lists.
# 5. Team lists use the World Cup 2027 rules pack v3.2.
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
    'lists/cus': {'name': 'Pairs', 'race': 'lizardmen', 'rules': 'custom', 'budget': 3000, 'ownerId': 'c1', 'rr': 2, 'createdAt': 1, 'updatedAt': 1,
                  'players': [{'pos': 'Skink Lineman', 'skills': []} for _ in range(11)], 'ind': {},
                  'stars': [{'name': 'Dribl & Drull', 'cost': 230}, {'name': "Boa Kon'ssstriktr", 'cost': 180}]},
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

def em_row(page, i):
    return page.locator('[data-em-card] .po-srow').nth(i).inner_text()

def check_postgame(b):
    ctx, page = open_as(b, 'own', True, seed)
    go(page, 'post-post')
    # each team: treasury + (8 / 2 + 0 TD + 1) x 10k = +50k
    assert '140k' in em_row(page, 0) and '350k' in em_row(page, 1), (em_row(page, 0), em_row(page, 1))
    page.check('[data-jmkeep=jh]'); page.wait_for_timeout(200)
    assert '90k' in em_row(page, 0) and 'no roll' in em_row(page, 0), em_row(page, 0)
    page.check('[data-jmkeep=jo]'); page.wait_for_timeout(200)
    assert '300k' in em_row(page, 1), em_row(page, 1)
    page.screenshot(path=OUT + '/run86-post.png', full_page=True)
    page.click('[data-act=poRoll][data-k=emA]'); page.wait_for_timeout(250)
    assert page.locator('[data-jmkeep=jo]').is_disabled() and page.locator('[data-jmkeep=jh]').is_enabled()
    page.click('[data-act=poReset][data-k=emA]'); page.wait_for_timeout(120); page.click('#dsub'); page.wait_for_timeout(250)
    assert page.locator('[data-jmkeep=jo]').is_enabled()
    page.select_option('#po-emA', '1'); page.click('#dsub'); page.wait_for_timeout(250)   # major incident: half of 300k, not of 350k
    assert 'Major incident' in em_row(page, 1) and 'Loses 150k' in em_row(page, 1), em_row(page, 1)
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(200)
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(200)
    page.locator('[data-em-card]').screenshot(path=OUT + '/run86-em-390-dark.png')
    page.evaluate('document.documentElement.dataset.theme="light"')
    page.wait_for_timeout(200); page.locator('[data-em-card]').screenshot(path=OUT + '/run86-em-390-light.png')
    page.set_viewport_size({'width': 1280, 'height': 900}); page.wait_for_timeout(200)
    for k in ['fanH', 'fanA', 'fanDH', 'fanDA']:
        if page.locator(f'[data-act=poRoll][data-k={k}]').count(): page.click(f'[data-act=poRoll][data-k={k}]'); page.wait_for_timeout(200)
    for s in ['h', 'a']:
        page.click(f'[data-act=mvpRoll][data-k={s}]'); page.wait_for_timeout(250)
    page.click('[data-act=postSave]'); page.wait_for_timeout(600)
    assert '#match-post' in page.url, page.inner_text('#toast')
    pl, led = store(page, 'players'), store(page, 'ledger').values()
    assert not pl['jh']['journeyman'] and not pl['jo']['journeyman']
    assert sorted(e['amount'] for e in led if e['teamId'] == 'orc') == [-150, -50, 300], list(led)
    assert sorted(e['amount'] for e in led if e['teamId'] == 'hum') == [-50, 90], list(led)
    ctx.close()

def check_cannot_afford(b):
    st = json.loads(json.dumps(seed)); st['ledger/hum']['amount'] = -20; st['ledger/orc']['amount'] = 0   # 30k and 50k with the winnings
    ctx, page = open_as(b, 'own', True, st)
    go(page, 'post-post')
    page.check('[data-jmkeep=jh]'); page.wait_for_timeout(200)
    for k in ['fanH', 'fanA', 'fanDH', 'fanDA']:
        if page.locator(f'[data-act=poRoll][data-k={k}]').count(): page.click(f'[data-act=poRoll][data-k={k}]'); page.wait_for_timeout(200)
    for s in ['h', 'a']:
        page.click(f'[data-act=mvpRoll][data-k={s}]'); page.wait_for_timeout(250)
    page.click('[data-act=postSave]'); page.wait_for_timeout(500)
    assert 'Hiring those journeymen costs 50k, more than Eagles has (30k)' in page.inner_text('#toast'), page.inner_text('#toast')
    assert store(page, 'matches')['post']['status'] == 'scheduled' and store(page, 'players')['jh']['journeyman']
    ctx.close()

def check_concede(b):
    ctx, page = open_as(b, 'own', True, seed)
    go(page, 'post-post')
    for k, v in [('hs', '3'), ('as', '1')]:
        page.fill(f'#po-{k}', v); page.press(f'#po-{k}', 'Tab'); page.wait_for_timeout(150)
    score = lambda: (page.input_value('#po-hs'), page.input_value('#po-as'))
    page.select_option('#po-conc', 'home'); page.wait_for_timeout(200)
    assert score() == ('0', '2'), score()
    page.select_option('#po-conc', 'away'); page.wait_for_timeout(200)
    assert score() == ('3', '0'), score()   # worked out from the real score, not from the mistaken pick
    page.select_option('#po-conc', ''); page.wait_for_timeout(200)
    assert score() == ('3', '1'), score()
    go(page, 'home'); go(page, 'post-post')
    assert score() == ('3', '1'), score()
    ctx.close()

def check_captain(b):
    ctx, page = open_as(b, 'c1', False, seed)
    go(page, 'player-h1')
    page.click('[data-act=firePlayer]'); page.wait_for_timeout(200)
    page.click('#dsub'); page.wait_for_timeout(300)
    assert store(page, 'players')['h1']['status'] == 'released' and not store(page, 'teams')['hum'].get('captainId'), page.inner_text('#toast')
    ctx.close()

def check_min_eleven(b):
    ctx, page = open_as(b, 'c1', False, seed)
    go(page, 'player-o1')
    page.click('[data-act=firePlayer]'); page.wait_for_timeout(200)
    assert '11' in page.inner_text('#toast') and not page.evaluate('document.getElementById("dlg").open'), page.inner_text('#toast')
    page.click('[data-act=editPlayer]'); page.wait_for_timeout(200)   # the same through the player form
    page.select_option('#dlgForm [name=status]', 'released'); page.click('#dsub'); page.wait_for_timeout(300)
    assert store(page, 'players')['o1']['status'] == 'active' and '11' in page.inner_text('#dmsg')
    page.click('#dlgForm [data-close]'); page.wait_for_timeout(100)
    # someone who misses the next game isn't one of the 11
    go(page, 'player-o12')
    page.click('[data-act=firePlayer]'); page.wait_for_timeout(200); page.click('#dsub'); page.wait_for_timeout(300)
    assert store(page, 'players')['o12']['status'] == 'released'
    ctx.close()
    # a team that is already short may still fire
    st = json.loads(json.dumps(seed)); st['players/o11']['status'] = 'released'
    ctx, page = open_as(b, 'c1', False, st)
    go(page, 'player-o1')
    page.click('[data-act=firePlayer]'); page.wait_for_timeout(200); page.click('#dsub'); page.wait_for_timeout(300)
    assert store(page, 'players')['o1']['status'] == 'released'
    ctx.close()

def check_rerolls(b):
    for uid, owner in [('c1', False), ('own', True)]:
        ctx, page = open_as(b, uid, owner, seed)
        go(page, 'team-hum')
        minus = lambda k: page.locator(f'[data-act=staff][data-k={k}][data-d="-1"]')
        assert minus('rerolls').is_disabled() == (not owner)
        assert minus('assistants').is_enabled()
        ctx.close()

def check_pair(b):
    ctx, page = open_as(b, 'c1', False, seed)
    go(page, 'pre-pre')
    page.click('[data-act=preInd][data-k=h]'); page.wait_for_timeout(200)
    page.click('#indModal [data-ind-tab="star"]'); page.wait_for_timeout(150)
    page.locator('#indModal [data-ind-star="Dribl & Drull"]').click(); page.wait_for_timeout(250)
    assert '1/2 Stars' in page.inner_text('#indModal .sp-bar'), page.inner_text('#indModal .sp-bar')
    page.locator('#indModal [data-ind-star="Boa Kon\'ssstriktr"]').click(); page.wait_for_timeout(250)
    assert '2/2 Stars' in page.inner_text('#indModal .sp-bar') and len(store(page, 'teams')['liz']['inducements']) == 2
    assert page.locator('#indModal [data-ind-star]:enabled').count() == 0
    ctx.close()

def check_lists(b):
    ctx, page = open_as(b, 'c1', False, seed)
    go(page, 'list-cus')
    t = page.inner_text('#app')
    assert 'At most 2 Star Players' not in t and '2/2 hired' in t, t[:1500]
    ctx.close()

def check_world_cup(b):
    want = {'bretonnian': (1140, 60), 'dwarf': (1160, 66), 'gnome': (1180, 66), 'lizardmen': (1140, 44), 'night-goblins': (1140, 60), 'norse': (1180, 60), 'vampire': (1200, 52)}
    st = json.loads(json.dumps(seed))
    for k in want:
        st['lists/' + k] = {'name': k, 'race': k, 'rules': 'wc27', 'ownerId': 'c1', 'players': [], 'stars': [], 'ind': {}, 'createdAt': 1, 'updatedAt': 1}
    ctx, page = open_as(b, 'c1', False, st)
    for k, (gold, spp) in want.items():
        go(page, 'list-' + k)
        t = page.inner_text('#app')
        assert f'{gold}k gold and {spp} SPP' in t, (k, t[:900])
    go(page, 'list-gnome')
    page.click('[data-act=lStar]'); page.wait_for_timeout(250)
    legal = page.eval_on_selector_all('[data-sp-add]', 'e => e.map(x => x.dataset.spAdd)')
    assert "Morg 'n' Thorg" in legal and 'Deeproot Strongbranch' in legal and 'Maple Highgrove' not in legal, legal   # Morg, Deeproot and Ripper came off the banned list
    ctx.close()

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    for fn in [check_postgame, check_cannot_afford, check_concede, check_captain, check_min_eleven, check_rerolls, check_pair, check_lists, check_world_cup]:
        try:
            fn(b)
        except Exception as e:   # report every part, not only the first
            errors.append(f'{fn.__name__}: {type(e).__name__} {str(e)[:500]}')
    b.close()

print('ERRORS', errors)
assert not errors, errors
