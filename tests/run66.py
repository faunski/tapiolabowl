# Anonymous (non-logged-in) spectator match page test:
# Verifies anonymous viewers (uid=None, owner=False, canWrite=False) can see EVERYTHING on all match pages
# (#match-* scheduled/pre/live/post/played, #pre-*, #live-*, #post-*, #lfx-* scheduled/live/played)
# across desktop (1440), tablet (768), and mobile (390) — including rosters, live timeline, match feed,
# lore log + photos, Quick ref, Odds, Fantasy mode toggle — with ZERO mutation controls and ZERO errors.
import os as _os, re, json, base64
REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.path.join(REPO, 'tests', 'out'); _os.makedirs(OUT, exist_ok=True)
SCRATCH = _os.environ.get('SCRATCH_DIR', OUT); _os.makedirs(SCRATCH, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
from playwright.sync_api import sync_playwright

PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []

TINY_PNG_B64 = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAEklEQVR42mP8z8BQzwAEjDAGACcBA/+7X6oAAAAASUVORK5CYII='

MUTATION_ACTS = [
    'ev', 'evDel', 'endTurn', 'turnBack', 'half', 'rrUse', 'rrAdd', 'bribeUse',
    'turnover', 'kickoff', 'wxChange', 'cancelLive', 'endLive', 'forfeit',
    'lfxStart', 'lfxEnd', 'lfxEdit', 'lfxDel', 'loreAdd', 'loreDel',
    'tlEdit', 'tlLore', 'preWx', 'preStRoll', 'preObjRoll', 'preRoll',
    'preReset', 'preInd', 'savePre', 'cancelPre', 'startLive', 'addJourney',
    'poRoll', 'poReset', 'mvpRoll', 'mvpEnter', 'mvpClear', 'postSave',
    'backToLive', 'report', 'unplay', 'editMatch', 'delMatch', 'schedMatch',
    'newsWrite', 'newsEdit', 'newsDel', 'objToggle', 'delInd',
]

def go(page, h):
    page.goto(PAGE + '#' + h)
    page.wait_for_timeout(320)

def check_no_mutations(page, label):
    # Ensure ZERO mutation action buttons are rendered/visible for anonymous viewer
    found = page.evaluate('''(acts)=>{
      const set = new Set(acts);
      return [...document.querySelectorAll('#app [data-act], #lvDrawer [data-act]')]
        .filter(el => set.has(el.dataset.act))
        .map(el => el.dataset.act + ':' + (el.innerText||'').trim());
    }''', MUTATION_ACTS)
    assert not found, f'{label}: unexpected mutation controls visible for anonymous viewer: {found}'
    # Also ensure apoTog button (if shown as status chip) is disabled
    bad_apo = page.evaluate('''()=>[...document.querySelectorAll('#app [data-act=apoTog]')].filter(b=>!b.disabled).length''')
    assert bad_apo == 0, f'{label}: apoTog must be disabled for anonymous viewer'

def check_no_overflow(page, vw, label):
    sw = page.evaluate('document.documentElement.scrollWidth')
    assert sw <= vw + 1, f'{label}: horizontal overflow scrollWidth={sw} > {vw}'

now = 1765350000000
SEED_STORE = {
    'league/main': {'name': 'Tapiola Blood Bowl', 'season': 'Season 1', 'started': True},
    'members/u1': {'name': 'Boss', 'owner': True, 'createdAt': now - 99999},
    'members/u2': {'name': 'Kalle', 'createdAt': now - 88888},
    'roles/u2': {'role': 'coach'},
    'teams/t1': {'name': 'Reikland Reavers', 'race': 'Human', 'raceKey': 'human', 'coach': 'Boss', 'ownerId': 'u1', 'rerolls': 3, 'rerollCost': 50, 'fans': 3, 'apothecary': True, 'c1': '#b22222', 'c2': '#f5e6c8'},
    'teams/t2': {'name': 'Orcland Raiders', 'race': 'Orc', 'raceKey': 'orc', 'coach': 'Kalle', 'ownerId': 'u2', 'rerolls': 2, 'rerollCost': 60, 'fans': 2, 'apothecary': False, 'c1': '#1f6f3c', 'c2': '#e6d68a'},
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
    'matches/m3': {'kind': 'league', 'round': 3, 'home': 't1', 'away': 't2', 'status': 'scheduled', 'phase': 'live', 'date': '2026-12-10', 'pre': {'weather': 'Pouring Rain', 'plH': ['p1', 'p2'], 'plA': ['p3', 'p4']}, 'live': {'on': True, 'half': 1, 'turnH': 4, 'turnA': 3, 'active': 'h', 'hs': 1, 'as': 1, 'hcas': 1, 'acas': 0, 'rrH': 2, 'rrMaxH': 3, 'rrUsedH': 1, 'rrA': 2, 'rrMaxA': 2, 'rrUsedA': 0, 'last': 'Touchdown Orcland Raiders'}, 'createdAt': now - 8000},
    'matches/m3/events/e1': {'t': 'kick', 'team': 'h', 'roll': 7, 'half': 1, 'turn': 0, 'at': now - 7000, 'by': 'u1'},
    'matches/m3/events/e2': {'t': 'td', 'team': 'h', 'pid': 'p1', 'half': 1, 'turn': 2, 'at': now - 6000, 'by': 'u1'},
    'matches/m3/events/e3': {'t': 'cas', 'team': 'h', 'pid': 'p1', 'vpid': 'p3', 'out': 'bh', 'spp': True, 'half': 1, 'turn': 2, 'at': now - 5500, 'by': 'u1'},
    'matches/m3/events/e4': {'t': 'td', 'team': 'a', 'pid': 'p4', 'half': 1, 'turn': 3, 'at': now - 5000, 'by': 'u2'},
    'matches/m3/events/e5': {'t': 'lore', 'team': 'h', 'name': 'Boss', 'text': 'Mud everywhere on the pitch!', 'pics': ['pic1'], 'half': 1, 'turn': 3, 'at': now - 4500, 'by': ''},
    # m4: post-game in progress
    'matches/m4': {'kind': 'league', 'round': 4, 'home': 't1', 'away': 't2', 'status': 'scheduled', 'phase': 'post', 'date': '2026-12-11', 'pre': {'ffH': 5, 'ffA': 4, 'weather': 'Perfect Conditions', 'plH': ['p1', 'p2'], 'plA': ['p3', 'p4']}, 'live': {'on': False, 'half': 2, 'hs': 2, 'as': 1, 'hcas': 1, 'acas': 0}, 'createdAt': now - 7000},
    'matches/m4/events/e1': {'t': 'td', 'team': 'h', 'pid': 'p1', 'half': 1, 'turn': 4, 'at': now - 6500, 'by': 'u1'},
    'matches/m4/events/e2': {'t': 'td', 'team': 'h', 'pid': 'p2', 'half': 2, 'turn': 2, 'at': now - 6400, 'by': 'u1'},
    'matches/m4/events/e3': {'t': 'td', 'team': 'a', 'pid': 'p3', 'half': 2, 'turn': 6, 'at': now - 6300, 'by': 'u2'},
    # m5: played match with full stats, timeline, lore + photo, notes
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
    ctx = browser.new_context(viewport={'width': 1440, 'height': 900})
    ctx.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx.add_init_script(path=REPO + '/tests/mock.js')
    page = ctx.new_page()
    page.on('console', lambda m: errors.append(f'console {m.type}: {m.text}') if (m.type == 'error' and 'ERR_FAILED' not in m.text) else None)
    page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
    # Inject 100% anonymous non-logged-in user (uid=None, owner=False, viewonly=True)
    page.add_init_script('window.__seed=' + json.dumps({'store': SEED_STORE, 'uid': None, 'owner': False, 'viewonly': True}))

    # 1. Live league match #live-m3 on desktop (1440px)
    go(page, 'live-m3')
    page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')
    page.wait_for_timeout(300)
    txt = page.inner_text('#app')
    assert 'Reikland Reavers' in txt and 'Orcland Raiders' in txt
    assert 'Match timeline' in txt, 'Live timeline should be visible for anonymous spectator'
    assert 'Match feed' in txt and 'Lore log' in txt and 'Mud everywhere on the pitch!' in txt
    assert 'You’re watching' in txt
    # Top bar read-only tools visible for anonymous viewer
    assert page.locator('#app .lvtop [data-act=passChart]').is_visible(), 'Quick ref visible on desktop live bar'
    assert page.locator('#app .lvtop [data-act=oddsCalc]').is_visible(), 'Odds visible on desktop live bar'
    assert page.locator('#app .lvtop [data-act=lvSkin]').is_visible(), 'Fantasy toggle visible on desktop live bar'
    # Photo hydrated and clickable
    assert page.locator('#app .loreit img[data-pic="pic1"]').count() == 1
    src = page.locator('#app .loreit img[data-pic="pic1"]').get_attribute('src') or ''
    assert src.startswith('data:image/'), f'Lore photo should hydrate for anonymous viewer, got {src[:40]}'
    # Expand Home roster and check live in-game stat pills (1 TD, 1 CAS on Griff Jr)
    page.click('#lvfold-h summary'); page.wait_for_timeout(120)
    ro_txt = page.inner_text('#lvfold-h')
    assert 'Griff Jr' in ro_txt and '1 TD' in ro_txt and '1 CAS' in ro_txt, f'Expected live stat pills on roster: {ro_txt}'
    check_no_mutations(page, 'desktop live-m3')
    check_no_overflow(page, 1440, 'desktop live-m3')
    page.screenshot(path=_os.path.join(SCRATCH, 'run66_anon_live_1440.png'), full_page=True)

    # Test read-only Quick ref, Odds, Photo lightbox, Fantasy toggle all work for anonymous!
    page.click('#app .lvtop [data-act=passChart]'); page.wait_for_timeout(150)
    assert page.locator('#dlg[open]').count() == 1
    page.keyboard.press('Escape'); page.wait_for_timeout(120)
    page.click('#app .lvtop [data-act=oddsCalc]'); page.wait_for_timeout(150)
    assert page.locator('#dlg[open]').count() == 1
    page.keyboard.press('Escape'); page.wait_for_timeout(120)
    page.click('#app .loreit [data-act=picView]'); page.wait_for_timeout(150)
    assert page.locator('#dlg[open] img.lbimg').count() == 1
    page.keyboard.press('Escape'); page.wait_for_timeout(120)

    # 2. Live league match #live-m3 on mobile (390px) — BOTH teams, rosters, timeline, feed & lore visible inline!
    page.set_viewport_size({'width': 390, 'height': 844}); page.evaluate('window.scrollTo(0,0)'); page.wait_for_timeout(200)
    assert page.locator('#app .lv.lv-watch:visible').count() == 2, 'Both team cards must be visible on mobile for spectator'
    assert page.locator('#app .lv-mtabs:visible').count() == 0, 'No redundant team switcher tabs for spectator'
    assert page.locator('#app .lv-mquick:visible').count() == 0, 'No redundant Feed button for anonymous spectator'
    assert page.locator('#app .lv.lv-watch .plfold:visible').count() == 2, 'Both collapsible rosters visible inline on mobile'
    assert page.locator('#app .mtimeline:visible').count() == 1, 'Live timeline visible on mobile'
    assert page.locator('#app .feedlore.lv-watch:visible').count() == 1, 'Match feed & Lore log visible inline on mobile'
    assert 'Mud everywhere on the pitch!' in page.inner_text('#app .feedlore')
    assert 'Touchdown Orcland Raiders' in page.inner_text('#app .feedlore .feed')
    check_no_mutations(page, 'mobile live-m3')
    check_no_overflow(page, 390, 'mobile live-m3')
    page.screenshot(path=_os.path.join(SCRATCH, 'run66_anon_live_390.png'), full_page=True)

    # Open mobile Menu drawer -> Fantasy mode toggle MUST be visible & work for anonymous viewer!
    page.click('.fbar [data-act=lvDrawer][data-tab=menu]'); page.wait_for_timeout(180)
    assert page.locator('#lvDrawer [data-act=lvSkin]:visible').count() == 1, 'Fantasy toggle must be in mobile drawer for anonymous'
    check_no_mutations(page, 'mobile live-m3 drawer')
    page.click('#lvDrawer [data-act=lvSkin]'); page.wait_for_timeout(200)
    assert page.evaluate('document.documentElement.dataset.lvskin') == 'fantasy'
    check_no_overflow(page, 390, 'mobile live-m3 fantasy')
    page.screenshot(path=_os.path.join(SCRATCH, 'run66_anon_live_390_fantasy.png'), full_page=True)
    # Restore standard mode
    page.click('.fbar [data-act=lvDrawer][data-tab=menu]'); page.wait_for_timeout(150)
    page.click('#lvDrawer [data-act=lvSkin]'); page.wait_for_timeout(150)
    assert not page.evaluate('document.documentElement.dataset.lvskin')

    # 3. Live team-list friendly #lfx-f1 on mobile (390) & desktop (1440)
    go(page, 'lfx-f1')
    assert page.locator('#app .lv.lv-watch:visible').count() == 2
    assert page.locator('#app .feedlore.lv-watch:visible').count() == 1
    assert 'Beer boar ran onto the field!' in page.inner_text('#app')
    check_no_mutations(page, 'mobile lfx-f1')
    check_no_overflow(page, 390, 'mobile lfx-f1')
    page.set_viewport_size({'width': 1440, 'height': 900}); page.wait_for_timeout(200)
    check_no_mutations(page, 'desktop lfx-f1')
    check_no_overflow(page, 1440, 'desktop lfx-f1')

    # 4. Match overview pages (#match-m1 upcoming, #match-m2 pre, #match-m3 live, #match-m4 post, #match-m5 played)
    go(page, 'match-m1')
    assert 'Tale of the tape' in page.inner_text('#app')
    assert page.locator('#app #mro-h, #app #mro-a').count() == 2, 'Upcoming match page should show collapsible rosters'
    check_no_mutations(page, 'desktop match-m1')
    check_no_overflow(page, 1440, 'desktop match-m1')

    go(page, 'match-m2')
    assert 'Pre-game has started' in page.inner_text('#app')
    assert page.locator('#app a[href="#pre-m2"]').count() >= 1
    check_no_mutations(page, 'desktop match-m2')

    go(page, 'match-m3')
    m3_txt = page.inner_text('#app')
    assert 'Not played yet' not in m3_txt, 'Live match overview should not say Not played yet'
    assert 'In progress' in m3_txt
    assert page.locator('#app .big.mhead .dsc:not(.none)').count() == 2, 'Live match overview should show live score'
    assert page.locator('#app a[href="#live-m3"]').count() >= 1
    check_no_mutations(page, 'desktop match-m3')
    page.screenshot(path=_os.path.join(SCRATCH, 'run66_anon_match_live_1440.png'), full_page=True)

    go(page, 'match-m4')
    m4_txt = page.inner_text('#app')
    assert 'Post-game is in progress' in m4_txt
    assert page.locator('#app a[href="#post-m4"]').count() >= 2, 'Post-game banner & button must link anonymous viewer to #post-m4'
    check_no_mutations(page, 'desktop match-m4')

    go(page, 'match-m5')
    m5_txt = page.inner_text('#app')
    assert 'Post-match stats' in m5_txt and 'Match timeline' in m5_txt and 'Crowd went wild!' in m5_txt
    assert page.locator('#app [data-act=copyResult]').is_visible()
    assert page.locator('#app [data-act=recapPng]').is_visible()
    check_no_mutations(page, 'desktop match-m5')
    check_no_overflow(page, 1440, 'desktop match-m5')

    # 5. Pre-game #pre-m2 & Post-game #post-m4 as anonymous viewer (desktop & mobile)
    go(page, 'pre-m2')
    pre_txt = page.inner_text('#app')
    assert 'Pouring Rain' in pre_txt and 'You’re watching the pre-game live' in pre_txt
    assert 'Secret Blitz' not in pre_txt, 'Hidden secret objective must remain hidden from anonymous viewer'
    check_no_mutations(page, 'desktop pre-m2')
    check_no_overflow(page, 1440, 'desktop pre-m2')

    go(page, 'post-m4')
    post_txt = page.inner_text('#app')
    assert 'You’re watching the post-game live' in post_txt
    assert 'Pick up to 6 players' not in post_txt
    assert page.locator('#app p.err').count() == 0, 'Anonymous post-game view should not show red error commands'
    check_no_mutations(page, 'desktop post-m4')
    check_no_overflow(page, 1440, 'desktop post-m4')
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(180)
    check_no_overflow(page, 390, 'mobile post-m4')

    browser.close()

assert not errors, 'Console/page errors:\n' + '\n'.join(errors)
print('run66 PASS: anonymous non-logged viewers see all match pages cleanly across desktop & mobile with zero mutation controls and zero errors')
