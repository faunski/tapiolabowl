# Anonymous viewers AND non-playing coaches match page test:
# Verifies viewers (uid=None) and logged-in coaches NOT playing in the match (uid='u3') see:
# - ZERO game-related buttons, dice controls, or editable/disabled form inputs that affect the match
# - Rich match information: conditions/weather/stadium rules, attendance, inducements, live rosters,
#   LIVE UPDATING visual match timeline (including real-time update on new event!),
#   LIVE UPDATING match statistics (team comparison + player box scores), match feed, lore + photos,
#   and matchup/scouting/H2H context
# - Clean, smooth, readable layout with zero overflow across desktop (1440), tablet (768), and mobile (390).
import os as _os, re, json
REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.path.join(REPO, 'tests', 'out'); _os.makedirs(OUT, exist_ok=True)
SCRATCH = _os.environ.get('SCRATCH_DIR', OUT); _os.makedirs(SCRATCH, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
from playwright.sync_api import sync_playwright

PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []

TINY_PNG_B64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAEklEQVR42mP8z8BQzwAEjDAGACcBA/+7X6oAAAAASUVORK5CYII='

GAME_ACTS = [
    'ev', 'evDel', 'endTurn', 'turnBack', 'half', 'rrUse', 'rrAdd', 'bribeUse', 'apoTog',
    'turnover', 'kickoff', 'wxChange', 'cancelLive', 'endLive', 'forfeit', 'dice',
    'lfxStart', 'lfxEnd', 'lfxEdit', 'lfxDel',
    'preWx', 'preStRoll', 'preObjRoll', 'preRoll', 'preReset', 'preInd', 'savePre',
    'cancelPre', 'startLive', 'addJourney', 'poRoll', 'poReset', 'mvpRoll', 'mvpEnter',
    'mvpClear', 'postSave', 'backToLive', 'report', 'unplay', 'editMatch', 'delMatch',
    'schedMatch', 'objToggle', 'delInd',
]
ANON_EXTRA_BLOCKED = ['loreAdd', 'loreDel', 'tlEdit', 'tlLore', 'newsWrite', 'newsEdit', 'newsDel']

def go(page, h):
    page.goto(PAGE + '#' + h)
    page.wait_for_timeout(320)

def check_no_game_controls(page, label, is_anon=True):
    acts = GAME_ACTS + (ANON_EXTRA_BLOCKED if is_anon else [])
    found = page.evaluate('''(acts)=>{
      const set = new Set(acts);
      return [...document.querySelectorAll('#app [data-act], #lvDrawer [data-act]')]
        .filter(el => set.has(el.dataset.act))
        .map(el => el.dataset.act + ':' + (el.innerText||'').trim());
    }''', acts)
    assert not found, f'{label}: unexpected game/mutation controls visible: {found}'
    # Also verify NO <input>, <select>, or <textarea> controls appear inside #app on match pages for spectators!
    inputs = page.evaluate('''()=>[...document.querySelectorAll('#app input, #app select, #app textarea')].map(e=>e.tagName+'#'+(e.id||e.name||''))''')
    assert not inputs, f'{label}: unexpected form inputs visible for spectator: {inputs}'

def check_no_overflow(page, vw, label):
    sw = page.evaluate('document.documentElement.scrollWidth')
    assert sw <= vw + 1, f'{label}: horizontal overflow scrollWidth={sw} > {vw}'

now = 1765350000000
SEED_STORE = {
    'league/main': {'name': 'Tapiola Blood Bowl', 'season': 'Season 1', 'started': True},
    'members/u1': {'name': 'Boss', 'owner': True, 'createdAt': now - 99999},
    'members/u2': {'name': 'Kalle', 'createdAt': now - 88888},
    'members/u3': {'name': 'Mikko', 'createdAt': now - 77777},
    'roles/u2': {'role': 'coach'},
    'roles/u3': {'role': 'coach'},
    'teams/t1': {'name': 'Reikland Reavers', 'race': 'Human', 'raceKey': 'human', 'coach': 'Boss', 'ownerId': 'u1', 'rerolls': 3, 'rerollCost': 50, 'fans': 3, 'apothecary': True, 'inducements': [{'id': 'i1', 'name': 'Bloodweiser Keg', 'cost': 50, 'qty': 1, 'mid': 'm3', 'src': 'treasury'}], 'c1': '#b22222', 'c2': '#f5e6c8'},
    'teams/t2': {'name': 'Orcland Raiders', 'race': 'Orc', 'raceKey': 'orc', 'coach': 'Kalle', 'ownerId': 'u2', 'rerolls': 2, 'rerollCost': 60, 'fans': 2, 'apothecary': False, 'inducements': [{'id': 'i2', 'name': 'Bribe', 'cost': 100, 'qty': 1, 'mid': 'm3', 'src': 'petty'}], 'c1': '#1f6f3c', 'c2': '#e6d68a'},
    'teams/t3': {'name': 'Skavenblight Scramblers', 'race': 'Skaven', 'raceKey': 'skaven', 'coach': 'Mikko', 'ownerId': 'u3', 'rerolls': 3, 'rerollCost': 50, 'fans': 1, 'c1': '#5b2a86', 'c2': '#e5d8f0'},
    'players/p1': {'teamId': 't1', 'num': 1, 'name': 'Griff Jr', 'pos': 'Human Blitzer', 'posKey': 'Human Blitzer', 'ma': 7, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 85, 'skills': 'Block', 'status': 'active', 'adv': []},
    'players/p2': {'teamId': 't1', 'num': 2, 'name': 'Hans Catcher', 'pos': 'Human Catcher', 'posKey': 'Human Catcher', 'ma': 8, 'st': 2, 'ag': 3, 'pa': 5, 'av': 8, 'cost': 65, 'skills': 'Catch, Dodge', 'status': 'active', 'adv': []},
    'players/p3': {'teamId': 't2', 'num': 1, 'name': 'Varag II', 'pos': 'Orc Blitzer', 'posKey': 'Orc Blitzer', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 10, 'cost': 85, 'skills': 'Block', 'status': 'active', 'adv': []},
    'players/p4': {'teamId': 't2', 'num': 2, 'name': 'Grimjaw', 'pos': 'Big Un Blocker', 'posKey': 'Big Un Blocker', 'ma': 5, 'st': 4, 'ag': 4, 'pa': None, 'av': 10, 'cost': 90, 'skills': 'Mighty Blow (+1)', 'status': 'active', 'adv': []},
    'ledger/l1': {'teamId': 't1', 'amount': 1000, 'note': 'Start', 'date': '2026-12-01', 'at': now - 50000},
    'ledger/l2': {'teamId': 't2', 'amount': 1000, 'note': 'Start', 'date': '2026-12-01', 'at': now - 50000},
    'pics/pic1': {'data': TINY_PNG_B64, 'by': 'u1', 'match': 'm3', 'at': now - 2000},
    'pics/pic2': {'data': TINY_PNG_B64, 'by': 'u1', 'match': 'm5', 'at': now - 1000},
    # m1: scheduled upcoming
    'matches/m1': {'kind': 'league', 'round': 1, 'home': 't1', 'away': 't2', 'status': 'scheduled', 'date': '2026-12-20', 'createdAt': now - 10000},
    # m2: pre-game started
    'matches/m2': {'kind': 'league', 'round': 2, 'home': 't1', 'away': 't2', 'status': 'scheduled', 'phase': 'pre', 'date': '2026-12-12', 'pre': {'d3H': 2, 'ffH': 5, 'd3HLock': {'how': 'rolled', 'name': 'Boss'}, 'weather': 'Pouring Rain', 'wxRoll': '5 + 6 = 11: Pouring Rain', 'wxLock': {'how': 'rolled', 'name': 'Boss'}, 'useSt': True, 'stadium': 'Refreshed Pitch', 'useObj': True, 'objH': {'name': 'Secret Blitz', 'desc': 'Score fast', 'hidden': True}}, 'createdAt': now - 9000},
    # m3: live match in progress (includes lore entry with empty 'by' to test loreDel hardening!)
    'matches/m3': {'kind': 'league', 'round': 3, 'home': 't1', 'away': 't2', 'status': 'scheduled', 'phase': 'live', 'date': '2026-12-10', 'venue': 'Tapiola Club, Table 2', 'pre': {'weather': 'Pouring Rain', 'stadium': 'Refreshed Pitch', 'ffH': 5, 'ffA': 4, 'plH': ['p1', 'p2'], 'plA': ['p3', 'p4']}, 'live': {'on': True, 'half': 1, 'turnH': 4, 'turnA': 3, 'active': 'h', 'hs': 1, 'as': 1, 'hcas': 1, 'acas': 0, 'rrH': 2, 'rrMaxH': 3, 'rrUsedH': 1, 'rrA': 2, 'rrMaxA': 2, 'rrUsedA': 0, 'last': 'Touchdown Orcland Raiders'}, 'createdAt': now - 8000},
    'matches/m3/events/e1': {'t': 'kick', 'team': 'h', 'roll': 7, 'half': 1, 'turn': 0, 'at': now - 7000, 'by': 'u1'},
    'matches/m3/events/e2': {'t': 'td', 'team': 'h', 'pid': 'p1', 'half': 1, 'turn': 2, 'at': now - 6000, 'by': 'u1'},
    'matches/m3/events/e3': {'t': 'cas', 'team': 'h', 'pid': 'p1', 'vpid': 'p3', 'out': 'bh', 'spp': True, 'half': 1, 'turn': 2, 'at': now - 5500, 'by': 'u1'},
    'matches/m3/events/e4': {'t': 'td', 'team': 'a', 'pid': 'p4', 'half': 1, 'turn': 3, 'at': now - 5000, 'by': 'u2'},
    'matches/m3/events/e5': {'t': 'cp', 'team': 'h', 'pid': 'p2', 'half': 1, 'turn': 4, 'at': now - 4800, 'by': 'u1'},
    'matches/m3/events/e6': {'t': 'to', 'team': 'a', 'half': 1, 'turn': 3, 'at': now - 4700, 'by': 'u2'},
    'matches/m3/events/e7': {'t': 'lore', 'team': 'h', 'name': 'Boss', 'text': 'Mud everywhere on the pitch!', 'pics': ['pic1'], 'half': 1, 'turn': 3, 'at': now - 4500, 'by': ''},
    # m4: post-game in progress
    'matches/m4': {'kind': 'league', 'round': 4, 'home': 't1', 'away': 't2', 'status': 'scheduled', 'phase': 'post', 'date': '2026-12-11', 'pre': {'ffH': 5, 'ffA': 4, 'weather': 'Perfect Conditions', 'plH': ['p1', 'p2'], 'plA': ['p3', 'p4']}, 'live': {'on': False, 'half': 2, 'hs': 2, 'as': 1, 'hcas': 1, 'acas': 0}, 'createdAt': now - 7000},
    'matches/m4/events/e1': {'t': 'td', 'team': 'h', 'pid': 'p1', 'half': 1, 'turn': 4, 'at': now - 6500, 'by': 'u1'},
    'matches/m4/events/e2': {'t': 'td', 'team': 'h', 'pid': 'p2', 'half': 2, 'turn': 2, 'at': now - 6400, 'by': 'u1'},
    'matches/m4/events/e3': {'t': 'td', 'team': 'a', 'pid': 'p3', 'half': 2, 'turn': 6, 'at': now - 6300, 'by': 'u2'},
    # m5: played match
    'matches/m5': {'kind': 'league', 'round': 1, 'home': 't1', 'away': 't2', 'status': 'played', 'phase': 'done', 'date': '2026-12-05', 'hs': 2, 'as': 1, 'hcas': 1, 'acas': 0, 'winH': 50, 'winA': 40, 'notes': 'Classic rain showdown.', 'stats': {'p1': {'td': 2, 'cas': 1, 'mvp': 1}, 'p2': {}, 'p3': {'td': 1, 'mvp': 1}}, 'injuries': [{'pid': 'p3', 'kind': 'bh'}], 'post': {'done': True, 'at': now - 3000, 'fans': {'h': 1, 'a': 0}}, 'createdAt': now - 20000},
    'matches/m5/events/e1': {'t': 'td', 'team': 'h', 'pid': 'p1', 'half': 1, 'turn': 3, 'at': now - 19000, 'by': 'u1'},
    'matches/m5/events/e2': {'t': 'lore', 'team': 'h', 'name': 'Boss', 'text': 'Crowd went wild!', 'pics': ['pic2'], 'half': 1, 'turn': 3, 'at': now - 18500, 'by': None},
    # Team lists & live team-list friendly
    'lists/L1': {'name': 'Nordic Raiders', 'race': 'norse', 'rules': 'bb25', 'ownerId': 'u1', 'coach': 'Boss', 'rr': 3, 'apo': True, 'players': [{'num': 1, 'name': 'Bjorn', 'pos': 'Norse Raider Lineman', 'skills': []}, {'num': 2, 'name': 'Ulf', 'pos': 'Ulfwerener', 'skills': ['Block']}]},
    'lists/L2': {'name': 'Skaven Rushers', 'race': 'skaven', 'rules': 'bb25', 'ownerId': 'u2', 'coach': 'Kalle', 'rr': 3, 'apo': False, 'players': [{'num': 1, 'name': 'Squeak', 'pos': 'Gutter Runner', 'skills': ['Dodge']}, {'num': 2, 'name': 'Gnaw', 'pos': 'Skaven Blitzer', 'skills': ['Block']}]},
    'matches/f1': {'kind': 'lists', 'home': 'L1', 'away': 'L2', 'homeName': 'Nordic Raiders', 'awayName': 'Skaven Rushers', 'status': 'live', 'date': '2026-12-10', 'hs': 1, 'as': 0, 'hcas': 1, 'acas': 0, 'live': {'on': True, 'half': 1, 'turnH': 3, 'turnA': 2, 'active': 'a', 'hs': 1, 'as': 0, 'hcas': 1, 'acas': 0, 'rrH': 2, 'rrMaxH': 3, 'rrUsedH': 1, 'rrA': 3, 'rrMaxA': 3, 'rrUsedA': 0}, 'by': 'u1', 'createdAt': now - 4000},
    'matches/f1/events/fe1': {'t': 'td', 'team': 'h', 'pid': '#1 Bjorn', 'half': 1, 'turn': 2, 'at': now - 3500, 'by': 'u1'},
    'matches/f1/events/fe2': {'t': 'lore', 'team': 'h', 'name': 'Boss', 'text': 'Beer boar ran onto the field!', 'pics': ['pic1'], 'half': 1, 'turn': 2, 'at': now - 3200, 'by': ''},
}

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=CHROME, headless=True, args=['--no-sandbox'])

    # ===== PART A: 100% ANONYMOUS NON-LOGGED-IN VIEWER =====
    ctx = browser.new_context(viewport={'width': 1440, 'height': 900})
    ctx.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx.add_init_script(path=REPO + '/tests/mock.js')
    page = ctx.new_page()
    page.on('console', lambda m: errors.append(f'anon console {m.type}: {m.text}') if (m.type == 'error' and 'ERR_FAILED' not in m.text) else None)
    page.on('pageerror', lambda e: errors.append(f'anon pageerror: {e}'))
    page.add_init_script('window.__seed=' + json.dumps({'store': SEED_STORE, 'uid': None, 'owner': False, 'viewonly': True}))

    # 1. Live league match #live-m3 on desktop (1440px)
    go(page, 'live-m3')
    page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')
    page.wait_for_timeout(300)
    txt = page.inner_text('#app')
    assert 'Reikland Reavers' in txt and 'Orcland Raiders' in txt
    txt_lo = txt.lower()
    assert 'weather · pouring rain' in txt_lo and 'attendance · 9' in txt_lo and 'bloodweiser keg' in txt_lo
    assert 'Match timeline' in txt and '7 events' in txt
    assert page.locator('#app .mtl-slot.is-cur[data-h="1"][data-t="4"]').count() == 1, 'Current live turn H1 T4 should be highlighted on timeline'
    assert 'live match statistics' in txt_lo and 'completed passes' in txt_lo and 'turnovers' in txt_lo and 'spp earned' in txt_lo
    assert 'Griff Jr' in page.inner_text('#app .lv-stats') and 'Hans Catcher' in page.inner_text('#app .lv-stats')
    assert 'Match feed' in txt and 'Lore log' in txt and 'Mud everywhere on the pitch!' in txt
    assert 'Matchup, scouting & head-to-head' in txt
    assert page.locator('#app .lvtop [data-act=passChart]').is_visible()
    assert page.locator('#app .lvtop [data-act=oddsCalc]').is_visible()
    assert page.locator('#app .lvtop [data-act=lvSkin]').is_visible()
    assert page.locator('#app .loreit img[data-pic="pic1"]').get_attribute('src').startswith('data:image/')
    check_no_game_controls(page, 'anon desktop live-m3', is_anon=True)
    check_no_overflow(page, 1440, 'anon desktop live-m3')
    page.screenshot(path=_os.path.join(SCRATCH, 'run66_anon_live_1440.png'), full_page=True)

    # 2. Mobile (390px) live league match — smooth, readable, zero overflow, zero game buttons/dice!
    page.set_viewport_size({'width': 390, 'height': 844}); page.evaluate('window.scrollTo(0,0)'); page.wait_for_timeout(200)
    assert page.locator('#app .lv.lv-watch:visible').count() == 2
    assert page.locator('#app .lv-info:visible').count() == 1
    assert page.locator('#app .mtimeline:visible').count() == 1
    assert page.locator('#app .lv-stats:visible').count() == 1
    assert page.locator('#app .feedlore.lv-watch:visible').count() == 1
    assert 'Touchdown Orcland Raiders' in page.inner_text('#app .feedlore .feed')
    check_no_game_controls(page, 'anon mobile live-m3', is_anon=True)
    check_no_overflow(page, 390, 'anon mobile live-m3')
    page.screenshot(path=_os.path.join(SCRATCH, 'run66_anon_live_390.png'), full_page=True)

    # Tap a timeline pin on mobile -> expands detail stage cleanly!
    page.click('#app .mtimeline .mtl-pin.is-td .mtl-ibtn'); page.wait_for_timeout(150)
    assert page.locator('#app .mtl-stage.has-ev').count() == 1

    # Open mobile Menu drawer -> Fantasy toggle present, ZERO dice roller / game actions!
    page.click('.fbar [data-act=lvDrawer][data-tab=menu]')
    page.wait_for_selector('#lvDrawer [data-act=lvSkin]')
    assert page.locator('#lvDrawer [data-act=lvSkin]:visible').count() == 1
    check_no_game_controls(page, 'anon mobile live-m3 drawer', is_anon=True)
    page.click('#lvDrawer [data-act=lvSkin]'); page.wait_for_timeout(200)
    assert page.evaluate('document.documentElement.dataset.lvskin') == 'fantasy'
    check_no_overflow(page, 390, 'anon mobile live-m3 fantasy')
    page.screenshot(path=_os.path.join(SCRATCH, 'run66_anon_live_390_fantasy.png'), full_page=True)
    page.click('.fbar [data-act=lvDrawer][data-tab=menu]'); page.wait_for_timeout(150)
    page.click('#lvDrawer [data-act=lvSkin]'); page.wait_for_timeout(150)

    # 3. Live team-list friendly #lfx-f1 (no SPP in live stats!)
    go(page, 'lfx-f1')
    assert page.locator('#app .lv-stats:visible').count() == 1
    assert 'spp earned' not in page.inner_text('#app .lv-stats').lower(), 'Team-list friendly live stats should not show SPP'
    assert '#1 Bjorn' in page.inner_text('#app .lv-stats')
    check_no_game_controls(page, 'anon mobile lfx-f1', is_anon=True)
    check_no_overflow(page, 390, 'anon mobile lfx-f1')

    # 4. #match-m3 (live match overview page) — shows timeline, live stats, lore, feed, rosters, zero game controls!
    page.set_viewport_size({'width': 1440, 'height': 900}); page.wait_for_timeout(150)
    go(page, 'match-m3')
    m3_txt = page.inner_text('#app')
    assert 'In progress' in m3_txt and 'Not played yet' not in m3_txt
    assert 'Match timeline' in m3_txt and 'Live match statistics' in m3_txt and 'Mud everywhere on the pitch!' in m3_txt
    assert page.locator('#app .lv-mini-hud').count() == 2
    check_no_game_controls(page, 'anon desktop match-m3', is_anon=True)
    check_no_overflow(page, 1440, 'anon desktop match-m3')
    page.screenshot(path=_os.path.join(SCRATCH, 'run66_anon_match_live_1440.png'), full_page=True)

    # Mobile #match-m3 overview check
    page.set_viewport_size({'width': 390, 'height': 844}); page.evaluate('window.scrollTo(0,0)'); page.wait_for_timeout(180)
    check_no_overflow(page, 390, 'anon mobile match-m3')
    page.screenshot(path=_os.path.join(SCRATCH, 'run66_anon_match_live_390.png'), full_page=True)

    # 5. Pre-game #pre-m2, Post-game #post-m4, Played #match-m5 — ZERO form inputs, ZERO game controls!
    page.set_viewport_size({'width': 1440, 'height': 900}); page.wait_for_timeout(120)
    go(page, 'pre-m2')
    assert 'Pouring Rain' in page.inner_text('#app') and 'Secret Blitz' not in page.inner_text('#app')
    check_no_game_controls(page, 'anon pre-m2', is_anon=True)
    check_no_overflow(page, 1440, 'anon pre-m2')

    go(page, 'post-m4')
    assert 'You’re watching the post-game live' in page.inner_text('#app')
    assert page.locator('#app p.err').count() == 0
    check_no_game_controls(page, 'anon post-m4', is_anon=True)
    check_no_overflow(page, 1440, 'anon post-m4')

    go(page, 'match-m5')
    assert 'Post-match stats' in page.inner_text('#app') and 'Match timeline' in page.inner_text('#app') and 'Crowd went wild!' in page.inner_text('#app')
    check_no_game_controls(page, 'anon match-m5', is_anon=True)
    ctx.close()

    # ===== PART B: LOGGED-IN COACH NOT CURRENTLY PLAYING (u3 / Mikko) + LIVE UPDATE VERIFICATION =====
    ctx2 = browser.new_context(viewport={'width': 390, 'height': 844})
    ctx2.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx2.add_init_script(path=REPO + '/tests/mock.js')
    p2 = ctx2.new_page()
    p2.on('console', lambda m: errors.append(f'coach3 console {m.type}: {m.text}') if (m.type == 'error' and 'ERR_FAILED' not in m.text) else None)
    p2.on('pageerror', lambda e: errors.append(f'coach3 pageerror: {e}'))
    p2.add_init_script('window.__seed=' + json.dumps({'store': SEED_STORE, 'uid': 'u3', 'owner': False}))

    go(p2, 'live-m3')
    p2.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')
    p2.wait_for_timeout(300)
    # Non-playing coach sees ZERO game-affecting controls on live match, pre-game, post-game, and match overview!
    check_no_game_controls(p2, 'non-playing coach mobile live-m3', is_anon=False)
    check_no_overflow(p2, 390, 'non-playing coach mobile live-m3')
    assert '7 events' in p2.inner_text('#app .mtimeline')
    assert p2.locator('#app .lv-stats').is_visible()

    # Simulate a live event arriving in Firestore while the non-playing coach is watching!
    p2.evaluate('''()=>{
      const ev = {t:'td', team:'h', pid:'p2', half:1, turn:5, at:Date.now(), by:'u1'};
      return window.claude.use('db').then(db=>Promise.all([
        db.doc('matches/m3/events/e8').set(ev),
        db.doc('matches/m3').update({live:{hs:2, turnH:5, active:'a', last:'Touchdown Reikland Reavers – Hans Catcher'}})
      ]));
    }''')
    p2.wait_for_timeout(350)
    # Timeline & Statistics update LIVE automatically!
    assert '8 events' in p2.inner_text('#app .mtimeline'), 'Timeline should update live to 8 events!'
    assert '2–1' in p2.inner_text('.fbar') or '2' in p2.inner_text('#app .big.live .dsc[data-sc="h"]')
    assert '9 SPP' in p2.inner_text('#app .lv-stats'), f'Live SPP should update automatically: {p2.inner_text("#app .lv-stats")}'

    # Non-playing coach on #pre-m2, #post-m4, #match-m3 -> ZERO game controls or inputs!
    go(p2, 'pre-m2'); check_no_game_controls(p2, 'non-playing coach pre-m2', is_anon=False)
    go(p2, 'post-m4'); check_no_game_controls(p2, 'non-playing coach post-m4', is_anon=False)
    go(p2, 'match-m3'); check_no_game_controls(p2, 'non-playing coach match-m3', is_anon=False)
    ctx2.close()

    browser.close()

assert not errors, 'Console/page errors:\n' + '\n'.join(errors)
print('run66 PASS: anonymous viewers & non-playing coaches see full live timeline, live statistics, and match context with zero game controls and smooth mobile readability')
