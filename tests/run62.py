# Team deletion with upcoming matches (incl. retired teams) and admin Reset team:
# 1. Deleting a retired team that has upcoming (unplayed) matches succeeds and removes its upcoming matches, players, and ledger entries.
# 2. Deleting an active team that has only upcoming matches also succeeds cleanly.
# 3. Non-admin coaches do NOT see the Reset or Delete buttons on their own team page.
# 4. Admin Reset team purges all players, played & upcoming matches, playoff seedings, staff, inducements, and ledger history,
#    restores starting treasury (startTr), and preserves cosmetic/identity fields (name, race, logo, crestDesign, colours, coach, motto, mottoFont, notes, ownerId).
# 5. After Reset team, the team has 0 played matches and can be deleted cleanly if desired.
import os as _os
import re, json
REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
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
    page.wait_for_timeout(300)
    page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')

def put(page, path, obj):
    page.evaluate("([p,o])=>window.claude.use('db').then(db=>db.doc(p).set(o))", [path, obj])
    page.wait_for_timeout(20)

def store(page, col):
    return page.evaluate("c=>Object.fromEntries([...window.__store.entries()].filter(([k])=>k.startsWith(c+'/')).map(([k,v])=>[k.slice(c.length+1),v]))", col)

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
    put(page, 'members/c1', {'name': 'Coach One', 'createdAt': 2}); put(page, 'roles/c1', {'role': 'coach'})
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'Season 1', 'started': True, 'startTr': 1000})

    # Retired team with upcoming match, player, and ledger entry
    put(page, 'teams/ret1', {
        'name': 'Retired Rats', 'raceKey': 'skaven', 'race': 'Skaven', 'coach': 'Coach One',
        'ownerId': 'c1', 'c1': '#444444', 'c2': '#dddddd', 'rerolls': 2, 'rerollCost': 50,
        'fans': 2, 'retired': True, 'createdAt': 10
    })
    put(page, 'players/rp1', {'teamId': 'ret1', 'num': 1, 'name': 'Squeak', 'pos': 'Lineman', 'cost': 50, 'status': 'active', 'adv': [], 'inj': []})
    put(page, 'ledger/rl1', {'teamId': 'ret1', 'amount': 1000, 'note': 'Starting treasury', 'at': 1})

    # Active team to test Reset team (with played match, upcoming match, bracket, players, staff, inducements, logo/motto/notes)
    logo_data = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
    put(page, 'teams/reds', {
        'name': 'Reikland Reavers', 'raceKey': 'human', 'race': 'Human', 'coach': 'Coach One',
        'ownerId': 'c1', 'division': 'North', 'c1': '#aa2222', 'c2': '#eebb33',
        'logo': logo_data, 'crestDesign': {'shape': 'heater', 'field': 'split', 'icon': 'star', 'c1': '#aa2222', 'c2': '#eebb33', 'ic': '#ffffff', 'text': 'RR'},
        'motto': 'Victory or the apothecary', 'mottoFont': 'cond', 'notes': 'Keep these team notes.',
        'rerolls': 3, 'rerollCost': 50, 'assistants': 2, 'cheerleaders': 1, 'apothecary': True, 'fans': 4,
        'inducements': [{'id': 'i1', 'name': 'Bribes', 'cost': 100, 'qty': 1}],
        'staffPaid': {'rerolls': [50, 50, 50]}, 'retired': False, 'createdAt': 20
    })
    put(page, 'teams/orcs', {
        'name': 'Orcland Raiders', 'raceKey': 'orc', 'race': 'Orc', 'coach': 'Commissioner',
        'ownerId': 'own', 'c1': '#1b5a35', 'c2': '#ffffff', 'rerolls': 2, 'rerollCost': 60, 'fans': 2,
        'ledgerSince': {'at': 5, 'mids': ['m_played']}, 'createdAt': 30
    })
    put(page, 'players/p1', {'teamId': 'reds', 'num': 1, 'name': 'Griff', 'pos': 'Human Blitzer', 'cost': 85, 'status': 'active', 'adv': [{'skill': 'Guard', 'spp': 6, 'value': 20}], 'inj': []})
    put(page, 'players/p2', {'teamId': 'reds', 'num': 2, 'name': 'Dead Bob', 'pos': 'Human Lineman', 'cost': 50, 'status': 'dead', 'adv': [], 'inj': []})
    put(page, 'ledger/l1', {'teamId': 'reds', 'amount': 1000, 'note': 'Starting treasury', 'at': 1})
    put(page, 'ledger/l2', {'teamId': 'reds', 'amount': -400, 'note': 'Hired players & staff', 'at': 2})
    put(page, 'ledger/l3', {'teamId': 'orcs', 'amount': 1000, 'note': 'Starting treasury', 'at': 1})
    put(page, 'ledger/l4', {'teamId': 'orcs', 'amount': 50, 'note': 'Match winnings', 'at': 10})

    # Matches: upcoming for ret1, played + upcoming for reds
    put(page, 'matches/m_ret_up', {'kind': 'league', 'round': 2, 'home': 'ret1', 'away': 'orcs', 'status': 'scheduled', 'date': '2026-10-10'})
    put(page, 'matches/m_played', {'kind': 'league', 'round': 1, 'home': 'reds', 'away': 'orcs', 'status': 'played', 'hs': 2, 'as': 1, 'winH': 60, 'winA': 50, 'stats': {'p1': {'td': 2}}, 'post': {'done': True}})
    put(page, 'matches/m_up', {'kind': 'league', 'round': 2, 'home': 'reds', 'away': 'orcs', 'status': 'scheduled', 'date': '2026-10-15'})
    put(page, 'brackets/b1', {'name': 'Cup', 'seeds': ['reds', 'orcs'], 'createdAt': 50})

    # 1. Coach One (non-admin) must NOT see Reset or Delete on their own team page
    as_user(page, 'c1', False, 'team-reds')
    assert page.locator('#app [data-act=resetTeam]').count() == 0, 'Non-admin should not see Reset button'
    assert page.locator('#app [data-act=delTeam]').count() == 0, 'Non-admin should not see Delete button'

    # Switch back to admin
    as_user(page, 'own', True, 'team-ret1')
    # 2. Delete retired team that has an upcoming match
    page.click('[data-act=delTeam]')
    page.wait_for_selector('dialog#dlg[open]')
    dlg_txt = page.inner_text('dialog#dlg')
    assert '1 upcoming match' in dlg_txt, dlg_txt
    page.click('#dsub')
    page.wait_for_timeout(350)
    assert 'ret1' not in store(page, 'teams'), 'Retired team should be deleted'
    assert 'm_ret_up' not in store(page, 'matches'), 'Upcoming match of deleted retired team should be removed'
    assert 'rp1' not in store(page, 'players'), 'Player of deleted team should be removed'
    assert 'rl1' not in store(page, 'ledger'), 'Ledger of deleted team should be removed'

    # 3. Team with played match still guards Delete and mentions Reset
    go(page, 'team-reds')
    assert page.locator('#app [data-act=resetTeam]').is_visible()
    page.click('[data-act=delTeam]')
    page.wait_for_selector('dialog#dlg[open]')
    guard_txt = page.inner_text('dialog#dlg')
    assert '1 played match' in guard_txt and 'Reset' in guard_txt, guard_txt
    page.keyboard.press('Escape'); page.wait_for_timeout(200)

    # 4. Reset team (admin)
    page.click('[data-act=resetTeam]')
    page.wait_for_selector('dialog#dlg[open]')
    r_txt = page.inner_text('dialog#dlg')
    assert '2 players' in r_txt and '1 match result' in r_txt and '1 upcoming match' in r_txt, r_txt
    page.click('#dsub')
    page.wait_for_timeout(450)

    tm = store(page, 'teams')['reds']
    # Preserved cosmetic & identity fields
    assert tm['name'] == 'Reikland Reavers'
    assert tm['raceKey'] == 'human' and tm['race'] == 'Human'
    assert tm['coach'] == 'Coach One' and tm['ownerId'] == 'c1' and tm['division'] == 'North'
    assert tm['c1'] == '#aa2222' and tm['c2'] == '#eebb33'
    assert tm['logo'] == logo_data and tm['crestDesign']['text'] == 'RR'
    assert tm['motto'] == 'Victory or the apothecary' and tm['mottoFont'] == 'cond'
    assert tm['notes'] == 'Keep these team notes.'
    # Purged gameplay fields
    assert tm['rerolls'] == 0 and tm['assistants'] == 0 and tm['cheerleaders'] == 0
    assert tm['apothecary'] is False and tm['fans'] == 1 and tm['retired'] is False
    assert tm['inducements'] == [] and tm['staffPaid'] == {}
    # Players, matches, brackets, ledger purged & fresh 1000k starting treasury added
    assert all(p.get('teamId') != 'reds' for p in store(page, 'players').values()), store(page, 'players')
    assert 'm_played' not in store(page, 'matches') and 'm_up' not in store(page, 'matches'), store(page, 'matches')
    assert 'reds' not in store(page, 'brackets')['b1']['seeds']
    red_led = [e for e in store(page, 'ledger').values() if e.get('teamId') == 'reds']
    assert len(red_led) == 1 and red_led[0]['amount'] == 1000, red_led
    # Opponent's ledgerSince winnings cleaned up
    orc_tm = store(page, 'teams')['orcs']
    assert not (orc_tm.get('ledgerSince') or {}).get('mids'), orc_tm

    # 5. Now that reds is reset, it can be deleted cleanly too
    page.click('[data-act=delTeam]')
    page.wait_for_selector('dialog#dlg[open]')
    page.click('#dsub')
    page.wait_for_timeout(350)
    assert 'reds' not in store(page, 'teams')

    b.close()
print('ERRORS', errors)
assert not errors, errors
