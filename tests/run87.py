# Second sweep, December 2026:
# 1. Conceded games: the winner's coach picks who gets the SPP for the awarded touchdowns, and clearing a forfeit
#    brings the real score back.
# 2. Only casualties that earn SPP are carried from the live log into the league result.
# 3. Optional bonus point for conceding no touchdowns.
# 4. Off-season Rest & Relaxation: niggling injuries and temporarily retired players' lost characteristics can heal.
# 5. The result form accepts two MVPs for a team whose opponent conceded.
import json, os, re
from playwright.sync_api import sync_playwright

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get('SCRATCH_DIR') or os.path.join(REPO, 'tests', 'out')
os.makedirs(OUT, exist_ok=True)
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []

def go(page, h):
    page.goto(PAGE + '#' + h)
    page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')
    page.wait_for_timeout(200)

def store(page, col):
    d = page.evaluate('Object.fromEntries([...window.__store.entries()])')
    return {k[len(col) + 1:]: v for k, v in d.items() if k.startswith(col + '/') and k.count('/') == col.count('/') + 1}

def team(name, **kw):
    return {'name': name, 'raceKey': 'human', 'race': 'Human', 'ownerId': 'own', 'c1': '#1c4480', 'c2': '#f4d35e',
            'rerolls': 2, 'rerollCost': 50, 'fans': 1, 'apothecary': False, **kw}

def player(tid, n, **kw):
    return {'teamId': tid, 'num': n, 'name': f'{tid.title()} {n}', 'pos': 'Human Lineman', 'posKey': 'Human Lineman', 'ma': 6, 'st': 3,
            'ag': 3, 'pa': 4, 'av': 9, 'cost': 50, 'skills': '', 'pri': 'G', 'sec': 'APS', 'adv': [], 'inj': [], 'status': 'active', 'createdAt': n, **kw}

ids = {t: [f'{t}{i}' for i in range(1, 12)] for t in ('red', 'blu')}
base = {
    'league/main': {'name': 'Tapiola Bowl', 'season': 'Season 1', 'started': True, 'startTr': 1000, 'rosterMax': 16},
    'members/own': {'name': 'Commissioner', 'owner': True, 'createdAt': 1},
    'teams/red': team('Reds', apothecary=True), 'teams/blu': team('Blues'),
    **{f'players/{pid}': player(t, i + 1) for t, L in ids.items() for i, pid in enumerate(L)},
}
# the Blues led 0-1 when they forfeited
forfeit = {'kind': 'league', 'round': 1, 'date': '2026-12-16', 'home': 'red', 'away': 'blu', 'status': 'scheduled', 'phase': 'post', 'forfeit': 'away',
           'createdAt': 1, 'live': {'on': False}, 'pre': {'ffH': 2, 'ffA': 2, 'plH': ids['red'], 'plA': ids['blu']}}
events = {
    'matches/g/events/e1': {'t': 'td', 'team': 'a', 'pid': 'blu1', 'at': 1},
    'matches/g/events/e2': {'t': 'cas', 'team': 'h', 'pid': 'red2', 'spp': True, 'vpid': 'blu2', 'out': 'bh', 'at': 2},
    'matches/g/events/e3': {'t': 'cas', 'team': 'h', 'pid': 'red3', 'spp': False, 'vpid': 'blu3', 'out': 'bh', 'at': 3},
    'matches/g/events/e4': {'t': 'cas', 'team': 'h', 'pid': '', 'spp': False, 'vpid': 'blu4', 'out': 'bh', 'at': 4},
}

def open_as(b, st, script=''):
    ctx = b.new_context(viewport={'width': 1280, 'height': 900})
    ctx.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx.add_init_script(path=REPO + '/tests/mock.js')
    ctx.add_init_script('window.__seed=' + json.dumps({'store': st, 'uid': 'own', 'owner': True}) + ';' + script)
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.on('console', lambda m: errors.append('console: ' + m.text) if (m.type == 'error' and 'ERR_FAILED' not in m.text) or 'FSCHECK' in m.text else None)
    return ctx, page

def shots(page, name, sel):
    for w in (1280, 390):
        for theme in ('light', 'dark'):
            page.set_viewport_size({'width': w, 'height': 900})
            page.evaluate(f'document.documentElement.dataset.theme="{theme}"'); page.wait_for_timeout(250)
            assert page.evaluate('document.documentElement.scrollWidth') <= w + 1, (name, w)
            page.locator(sel).first.screenshot(path=f'{OUT}/run87-{name}-{w}-{theme}.png')
    page.set_viewport_size({'width': 1280, 'height': 900})

def check_concession(b):
    ctx, page = open_as(b, {**base, 'matches/g': forfeit, **events})
    go(page, 'post-g')
    val = lambda k: page.input_value('#po-' + k)
    assert (val('hs'), val('as'), val('hcas')) == ('2', '0', '1'), (val('hs'), val('as'), val('hcas'))
    assert '2 casualties without SPP' in page.inner_text('.po-out')
    # the forfeit was a mistake: the real score returns, and no touchdowns are left to hand out
    page.select_option('#po-conc', ''); page.wait_for_timeout(250)
    assert (val('hs'), val('as')) == ('0', '1') and not page.locator('[data-conctd]').count()
    page.select_option('#po-conc', 'away'); page.wait_for_timeout(250)
    assert (val('hs'), val('as')) == ('2', '0') and page.locator('[data-conctd] select').count() == 2
    assert page.locator('[data-conctd-i="0"] option').count() == 12   # nobody + the winner's 11 players
    page.select_option('[data-conctd-i="0"]', 'red5'); page.wait_for_timeout(200)
    page.select_option('[data-conctd-i="1"]', 'red6'); page.wait_for_timeout(200)
    assert store(page, 'matches')['g']['postState']['concTd'] == ['red5', 'red6']
    go(page, 'home'); go(page, 'post-g')
    assert page.input_value('[data-conctd-i="1"]') == 'red6'
    shots(page, 'concede', '.po-out-extra')
    # if the winner had scored one, only one touchdown is awarded
    page.select_option('#po-conc', ''); page.wait_for_timeout(200)
    page.fill('#po-hs', '1'); page.press('#po-hs', 'Tab'); page.wait_for_timeout(200)
    page.select_option('#po-conc', 'away'); page.wait_for_timeout(250)
    assert page.locator('[data-conctd] select').count() == 1 and page.input_value('[data-conctd-i="0"]') == ''
    page.select_option('#po-conc', ''); page.wait_for_timeout(200)
    page.fill('#po-hs', '0'); page.press('#po-hs', 'Tab'); page.wait_for_timeout(200)
    page.select_option('#po-conc', 'away'); page.wait_for_timeout(250)
    page.select_option('[data-conctd-i="0"]', 'red5'); page.wait_for_timeout(200)
    page.select_option('[data-conctd-i="1"]', 'red5'); page.wait_for_timeout(200)
    for k in ('fanH', 'fanA', 'fanDH', 'fanDA', 'emH', 'emA', 'emMiH', 'emMiA', 'emCaH', 'emCaA'):
        if page.locator(f'[data-act=poRoll][data-k={k}]').count(): page.click(f'[data-act=poRoll][data-k={k}]'); page.wait_for_timeout(200)
    for _ in range(2):
        page.click('[data-act=mvpRoll][data-k=h]'); page.wait_for_timeout(250)
        if not page.locator('[data-act=mvpRoll][data-k=h]').count(): break
    page.click('[data-act=postSave]'); page.wait_for_timeout(600)
    m = store(page, 'matches')['g']
    assert m['status'] == 'played' and (m['hs'], m['as'], m['hcas'], m['acas']) == (2, 0, 1, 0), (page.inner_text('#toast'), m)
    assert m['stats']['red5']['td'] == 2 and m['stats']['blu1']['td'] == 0 and m['stats']['red2']['cas'] == 1
    assert sum(s['mvp'] for s in m['stats'].values()) == 2
    # editing that result doesn't complain about the second MVP
    page.click('[data-act=report]'); page.wait_for_timeout(250); page.click('#dsub'); page.wait_for_timeout(400)
    assert 'MVPs ticked' not in (page.inner_text('#dlg') if page.locator('#dlg').count() else '')
    ctx.close()

def check_bonus(b):
    played = {'kind': 'league', 'round': 1, 'date': '2026-12-10', 'status': 'played', 'phase': 'done', 'winH': 0, 'winA': 0, 'hcas': 0, 'acas': 0, 'stats': {}, 'injuries': [], 'createdAt': 1}
    ctx, page = open_as(b, {**base, 'matches/a': {**played, 'home': 'red', 'away': 'blu', 'hs': 1, 'as': 0}, 'matches/b': {**played, 'home': 'blu', 'away': 'red', 'hs': 0, 'as': 0, 'round': 2}})
    go(page, 'league'); page.click('[data-act=editLeague]'); page.wait_for_timeout(200)
    assert page.input_value('#dlgForm [name=bShut]') == '0'
    page.fill('#dlgForm [name=bShut]', '1'); page.click('#dsub'); page.wait_for_timeout(400)
    assert store(page, 'league')['main']['bShut'] == 1 and '+1 for conceding no touchdowns' in page.inner_text('#app')
    go(page, 'standings')
    rows = page.eval_on_selector_all('#app tbody tr', 'rs=>rs.map(r=>r.innerText.replace(/\\s+/g," "))')
    assert re.search(r'\b6\b', rows[0]) and 'Reds' in rows[0], rows   # win 3 + draw 1 + two clean sheets
    assert re.search(r'\b2\b', rows[1]) and 'Blues' in rows[1], rows   # draw 1 + one clean sheet
    ctx.close()

def season_seed():
    st = json.loads(json.dumps(base))
    inj = lambda k: {'kind': k, 'date': '2026-12-01', 'gp': 9, 'mng': False}
    st['players/red1']['inj'] = [inj('si'), inj('si')]
    st['players/red2'].update(inj=[inj('li-ma'), inj('li-ag')], status='retired')
    st['players/red3']['inj'] = [inj('li-st')]          # not temporarily retired: no roll
    st['players/blu1']['inj'] = [inj('si')]
    return st

def end_season(page, redraft=True, rest=True):
    go(page, 'league'); page.click('[data-act=newSeason]'); page.wait_for_timeout(200)
    for name, on in (('redraft', redraft), ('rest', rest)):
        page.set_checked(f'#dlgForm [name={name}]', on)
    page.wait_for_timeout(100)

def check_rest(b):
    # every D6 shows 3: heals only with the apothecary's +1
    ctx, page = open_as(b, season_seed(), 'Math.random=()=>2/6+.01;')
    end_season(page); page.locator('#dlg').screenshot(path=OUT + '/run87-season.png')
    page.click('#dsub'); page.wait_for_timeout(1000)
    P = store(page, 'players')
    assert [h['k'] for h in P['red1']['healed']] == ['si', 'si'] and sorted(h['k'] for h in P['red2']['healed']) == ['ag', 'ma'], P['red2']
    assert 'healed' not in P['red3'] and 'healed' not in P['blu1'] and P['red2']['status'] == 'unsigned'
    rest = store(page, 'league')['main']['seasons'][0]['rest']
    assert len(rest) == 5 and sum(r['ok'] for r in rest) == 4, rest
    page.locator('details:has([data-rest]) > summary').first.click(); page.wait_for_timeout(150)
    t = page.inner_text('[data-rest]'); assert 'D6 3 + 1 apothecary: healed' in t and 'D6 3: not healed' in t, t
    shots(page, 'rest', 'details:has([data-rest])')
    go(page, 'player-red2'); t = page.inner_text('#app')
    assert 'Healed in the off-season' in t and '−1 MA' in t and 'base' not in page.inner_text('.pstats') and 'Lasting injuries' not in t, t[:900]
    go(page, 'player-red1'); assert 'Niggling injuries' not in page.inner_text('#app')
    go(page, 'player-red3'); assert '· base 3' in page.inner_text('.pstats')
    go(page, 'player-blu1'); assert 'Niggling injuries: 1' in page.inner_text('#app')
    ctx.close()
    # without a redraft the same rolls are made; with the box unticked, none are
    ctx, page = open_as(b, season_seed(), 'Math.random=()=>2/6+.01;')
    end_season(page, redraft=False); page.click('#dsub'); page.wait_for_timeout(800)
    P = store(page, 'players'); assert len(P['red1']['healed']) == 2 and P['red1']['status'] == 'active'
    ctx.close()
    ctx, page = open_as(b, season_seed())
    end_season(page, rest=False); page.click('#dsub'); page.wait_for_timeout(800)
    assert not any('healed' in p for p in store(page, 'players').values()) and 'rest' not in store(page, 'league')['main']['seasons'][0]
    ctx.close()

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME)
    check_concession(b)
    check_bonus(b)
    check_rest(b)
    b.close()
print('ERRORS', errors)
assert not errors, errors
