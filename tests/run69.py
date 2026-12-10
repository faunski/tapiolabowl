# Admin database maintenance: inspect & purge teams (with all associated players/matches/ledger/seeds/pics) and stray players with double-check confirmation.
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
        loc = page.locator(f'#dlgForm [name="{name}"]')
        t = loc.get_attribute('type'); tag = loc.evaluate('e=>e.tagName')
        if t == 'checkbox':
            if bool(val) != loc.is_checked(): loc.click()
        elif tag == 'SELECT': loc.select_option(val)
        else: loc.fill(str(val))

def submit(page): page.click('#dsub'); page.wait_for_timeout(300)
def dlg(page): return page.evaluate('document.getElementById("dlg").open')
def go(page, h): page.goto(PAGE + '#' + h); page.wait_for_timeout(250)
def store(page, col):
    d = page.evaluate('Object.fromEntries([...window.__store.entries()])')
    return {k[len(col) + 1:]: v for k, v in d.items() if k.startswith(col + '/') and k.count('/') == col.count('/') + 1}

def has_doc(page, path):
    return page.evaluate('p=>window.__store.has(p)', path)

def as_user(page, uid, owner, h='home'):
    st = page.evaluate('window.__store?Object.fromEntries(window.__store.entries()):{}')
    page.add_init_script('window.__seed=' + json.dumps({'store': st, 'uid': uid, 'owner': owner}))
    page.goto(PAGE + '#' + h); page.reload(); page.wait_for_timeout(400)
    page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')

def put(page, path, obj):
    page.evaluate("([p,o])=>window.claude.use('db').then(db=>db.doc(p).set(o))", [path, obj]); page.wait_for_timeout(30)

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
    put(page, 'league/main', {'name': 'Tapiola', 'season': 'S1', 'started': True, 'seeds': ['reds', 'ghost'], 'byes': {'r1': ['ghost']}})

    # Active healthy team
    put(page, 'teams/reds', {'name': 'Reds', 'raceKey': 'human', 'race': 'Human', 'rerollCost': 50, 'fans': 2, 'ownerId': 'u2', 'ledgerSince': {'at': 10, 'mids': ['m1']}})
    put(page, 'players/r1', {'teamId': 'reds', 'num': 1, 'name': 'Griff', 'pos': 'Human Blitzer', 'posKey': 'Human Blitzer', 'ma': 7, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 85, 'skills': 'Block', 'status': 'active', 'adv': []})
    put(page, 'ledger/l_r1', {'teamId': 'reds', 'amount': 100, 'note': 'Starting treasury', 'date': '2026-12-01', 'at': 1})

    # Stray/retired team with active + released players, photos, played match + lore event + pic, ledger, bracket seed
    put(page, 'teams/ghost', {'name': 'Ghost FC', 'raceKey': 'orc', 'race': 'Orc', 'rerollCost': 60, 'fans': 1, 'ownerId': 'deleted_user', 'retired': True, 'photos': ['pic_t1'], 'bannerPic': 'pic_t1'})
    put(page, 'pics/pic_t1', {'data': 'data:image/png;base64,AA==', 'by': 'own', 'team': 'ghost', 'at': 1})
    put(page, 'players/g1', {'teamId': 'ghost', 'num': 1, 'name': 'Grim', 'pos': 'Orc Blitzer', 'posKey': 'Orc Blitzer', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 10, 'cost': 85, 'status': 'active', 'pic': 'pic_p1', 'adv': []})
    put(page, 'players/g2', {'teamId': 'ghost', 'num': 2, 'name': 'Old Orc', 'pos': 'Orc Lineman', 'posKey': 'Orc Lineman', 'ma': 5, 'st': 3, 'ag': 3, 'pa': 4, 'av': 10, 'cost': 50, 'status': 'released', 'adv': []})
    put(page, 'pics/pic_p1', {'data': 'data:image/png;base64,AA==', 'by': 'own', 'player': 'g1', 'at': 1})
    put(page, 'ledger/l_g1', {'teamId': 'ghost', 'amount': 500, 'note': 'Start', 'date': '2026-12-01', 'at': 1})
    put(page, 'matches/m1', {'kind': 'league', 'round': 1, 'home': 'reds', 'away': 'ghost', 'status': 'played', 'hs': 2, 'as': 1, 'winH': 50, 'winA': 40, 'date': '2026-12-02', 'createdAt': 20})
    put(page, 'matches/m1/events/e1', {'t': 'lore', 'text': 'Test lore', 'pics': ['pic_ev1'], 'at': 21})
    put(page, 'pics/pic_ev1', {'data': 'data:image/png;base64,AA==', 'by': 'own', 'match': 'm1', 'at': 21})
    put(page, 'brackets/b1', {'name': 'Playoffs', 'seeds': ['reds', 'ghost'], 'createdAt': 30})

    # Broken/empty team (no name, no race)
    put(page, 'teams/broken', {'name': '', 'raceKey': '', 'race': ''})

    # Orphaned players (missing team & no teamId) + orphaned ledger entry
    put(page, 'players/orp1', {'teamId': 'nope_team', 'num': 9, 'name': 'Stray Pete', 'pos': 'Human Lineman', 'cost': 50, 'status': 'active', 'pic': 'pic_orp1', 'adv': []})
    put(page, 'pics/pic_orp1', {'data': 'data:image/png;base64,AA==', 'by': 'own', 'player': 'orp1', 'at': 1})
    put(page, 'players/orp2', {'num': 10, 'name': 'No Team Bob', 'pos': 'Goblin', 'cost': 40, 'status': 'active', 'adv': []})
    put(page, 'ledger/l_orp', {'teamId': 'nope_team', 'amount': 999, 'note': 'Orphan entry', 'date': '2026-12-01', 'at': 2})

    # ---------- 1. Coach cannot see database maintenance tools
    as_user(page, 'u2', False, 'league')
    assert page.locator('[data-act=dbTeams]').count() == 0 and page.locator('[data-act=dbPlayers]').count() == 0
    go(page, 'teams')
    assert page.locator('[data-act=dbTeams]').count() == 0

    # ---------- 2. Admin sees Database maintenance card on #league & DB teams button on #teams
    as_user(page, 'own', True, 'teams')
    assert page.locator('[data-act=dbTeams]').count() == 1
    go(page, 'league')
    lg_txt = page.inner_text('#app')
    assert 'Database maintenance' in lg_txt and '3 teams in DB' in lg_txt and '2 orphaned players' in lg_txt and '1 orphaned treasury entry' in lg_txt, lg_txt

    # ---------- 3. Open Database teams, filter Flagged, attempt bad confirmation, then purge Ghost FC + Broken
    page.click('[data-act=dbTeams]'); page.wait_for_timeout(150)
    assert dlg(page)
    d_txt = page.inner_text('#dlgForm')
    assert 'Ghost FC' in d_txt and 'Reds' in d_txt and '(unnamed)' in d_txt and 'Missing owner' in d_txt and 'Retired' in d_txt, d_txt
    assert '2 stray players' in d_txt and '1 orphaned treasury entry' in d_txt, d_txt

    # Filter to Flagged only (Reds shouldn't be shown, Ghost FC & broken should)
    page.click('#dlgForm [data-dbf="flag"]'); page.wait_for_timeout(80)
    t_txt = page.inner_text('#dbTeamWrap')
    assert 'Ghost FC' in t_txt and '(unnamed)' in t_txt and 'Reds' not in t_txt, t_txt

    # Click Purge on Ghost FC -> double-check dialog requires typing DELETE
    page.click('#dbTeamWrap [data-purge-team="ghost"]'); page.wait_for_timeout(150)
    c_txt = page.inner_text('#dlgForm')
    assert 'Double-check: purge 1 team?' in c_txt and '2 associated players' in c_txt and 'Grim' in c_txt and 'Old Orc' in c_txt, c_txt
    fill(page, {'confirm': 'NOPE'}); submit(page)
    assert dlg(page) and 'Type DELETE' in page.inner_text('#dmsg')
    assert has_doc(page, 'teams/ghost') and has_doc(page, 'players/g1') and has_doc(page, 'players/g2')

    # Type DELETE -> purges team, ALL its players, match + events + pics, ledger, bracket & league seeds, and updates Reds' winnings
    fill(page, {'confirm': 'DELETE'}); submit(page); page.wait_for_timeout(300)
    assert not dlg(page), page.inner_text('#dmsg')
    assert not has_doc(page, 'teams/ghost')
    assert not has_doc(page, 'players/g1') and not has_doc(page, 'players/g2')
    assert not has_doc(page, 'ledger/l_g1')
    assert not has_doc(page, 'matches/m1') and not has_doc(page, 'matches/m1/events/e1')
    assert not has_doc(page, 'pics/pic_t1') and not has_doc(page, 'pics/pic_p1') and not has_doc(page, 'pics/pic_ev1')
    assert store(page, 'brackets')['b1']['seeds'] == ['reds']
    assert store(page, 'league')['main']['seeds'] == ['reds'] and store(page, 'league')['main']['byes'] == {}
    assert store(page, 'teams')['reds'].get('ledgerSince') is None
    assert any(e['teamId'] == 'reds' and e['amount'] == -50 for e in store(page, 'ledger').values()), store(page, 'ledger')
    # Healthy team and its player untouched
    assert has_doc(page, 'teams/reds') and has_doc(page, 'players/r1')

    # Purge the unnamed broken team via checkbox + Purge selected, and purge orphaned ledger entry
    page.click('[data-act=dbTeams]'); page.wait_for_timeout(150)
    page.check('#dbTeamWrap [data-dbid="broken"]'); page.wait_for_timeout(50)
    assert 'Purge selected (1)' in page.inner_text('#dbPurgeSel')
    page.click('#dbPurgeSel'); page.wait_for_timeout(150)
    fill(page, {'confirm': 'DELETE'}); submit(page); page.wait_for_timeout(250)
    assert not has_doc(page, 'teams/broken')

    page.click('[data-act=dbTeams]'); page.wait_for_timeout(150)
    page.click('#dbPurgeOrphLed'); page.wait_for_timeout(150)
    fill(page, {'confirm': 'DELETE'}); submit(page); page.wait_for_timeout(250)
    assert not has_doc(page, 'ledger/l_orp')

    # ---------- 4. Find stray players: detects both orphaned players, Select all orphaned, double-check & purge
    page.click('[data-act=dbPlayers]'); page.wait_for_timeout(150)
    p_txt = page.inner_text('#dbPlWrap')
    assert 'Stray Pete' in p_txt and 'No Team Bob' in p_txt and 'Griff' not in p_txt, p_txt
    assert 'Team missing' in p_txt and 'No team ID' in p_txt, p_txt
    page.click('#dbSelOrph'); page.wait_for_timeout(80)
    assert 'Purge selected (2)' in page.inner_text('#dbPurgeSel')
    page.click('#dbPurgeSel'); page.wait_for_timeout(150)
    cp_txt = page.inner_text('#dlgForm')
    assert 'Double-check: purge 2 players?' in cp_txt and 'Stray Pete' in cp_txt and 'No Team Bob' in cp_txt, cp_txt
    fill(page, {'confirm': 'DELETE'}); submit(page); page.wait_for_timeout(250)
    assert not dlg(page)
    assert not has_doc(page, 'players/orp1') and not has_doc(page, 'players/orp2') and not has_doc(page, 'pics/pic_orp1')
    assert has_doc(page, 'players/r1')

    # League card now shows clean DB status
    lg_after = page.inner_text('#app')
    assert '1 team in DB' in lg_after and '1 player in DB' in lg_after and 'No stray players' in lg_after, lg_after

    # ---------- 5. Mobile 390px viewport sanity check
    page.set_viewport_size({'width': 390, 'height': 800})
    go(page, 'league')
    assert page.evaluate('document.documentElement.scrollWidth') <= 391
    page.click('[data-act=dbTeams]'); page.wait_for_timeout(150); assert dlg(page)
    page.click('#dlgForm [data-close]')

    b.close()
print('ERRORS', errors)
assert not errors, errors
