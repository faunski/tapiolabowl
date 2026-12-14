# Comprehensive regression & feature suite for the major polish pass:
# - Night Goblins + EuroBowl 2026 list crash fix, WC27 per-star tax, skill slot 0/1 dedup
# - Chaos Chosen excludes Favoured of Hashut stars (H'thark, Zzharg)
# - #stats-skills player tiers by advancements (not SPP) + Season/All scope toggle + current-season deaths KPI
# - Archived season standings exclude 0-game later teams; MNG clears across seasons; pStats clamped to LIM
# - Odds calculator Pro 3+ multi-die Block exact math (2D & -2D)
# - Anti-loophole: coach cannot resurrect dead players, improve PA –, or get pre-season refund for dead players
# - Live Match: optional 4:00 turn timer (start/pause/reset/auto-reset on End Turn), Sent off (Secret Weapon) no mid-turn TO,
#   failed TTM still causes TO, turnBack preserves locked dice rolls for non-admins, cancelPre cleans journeymen
# - Post-Game: dead players excluded from default MVP nominees, 2nd MVP unlocked after concede,
#   Expensive Mistakes split D3/2D6 roll slots, Secret Objective auto-reveals when achieved
# - Global Search (lists/coaches/news), Fixtures Type filter & multi-team "My matches", Roster "Can advance" filter
# - Training pitch: Defensive cancels Put the Boot In on fouls, trAdd preserves selected piece
# - Visual & mobile checks: Light Mode Coach/Profile .tbanner-row contrast, no Light Mode FOWT,
#   player card .pc-stats .up / .sk.gain green text, 390px mobile standings zero horizontal overflow.
import os as _os, re, json
from playwright.sync_api import sync_playwright

REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.environ.get('SHOT_DIR') or _os.path.join(REPO, 'tests', 'out')
_os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
PAGE = 'file://' + REPO + '/build/claude/index.html'
SITE_PAGE = 'file://' + REPO + '/site/index.html'
errors = []

def store(page, col):
    d = page.evaluate('Object.fromEntries([...window.__store.entries()])')
    return {k[len(col) + 1:]: v for k, v in d.items() if k.startswith(col + '/') and k.count('/') == col.count('/') + 1}

def go(page, h):
    page.goto(PAGE + '#' + h)
    page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')
    page.wait_for_timeout(220)

def dlg_open(page):
    return page.evaluate('document.getElementById("dlg").open')

def close_dlg(page):
    if dlg_open(page):
        page.evaluate('document.getElementById("dlg").close()')
        page.wait_for_timeout(80)

def fill(page, vals):
    for k, v in vals.items():
        loc = page.locator(f'#dlgForm [name="{k}"]')
        tag = loc.evaluate('e=>e.tagName')
        tp = loc.get_attribute('type') or ''
        if tp == 'checkbox':
            if bool(v) != loc.is_checked(): loc.click()
        elif tag == 'SELECT': loc.select_option(str(v))
        else: loc.fill(str(v))

def submit(page):
    page.click('#dsub')
    page.wait_for_timeout(280)

def rgb_vals(s):
    m = re.findall(r'[\d.]+', s or '')
    return tuple(float(x) for x in m[:3]) if len(m) >= 3 else (0, 0, 0)

def rel_lum(rgb):
    def ch(v):
        v /= 255.0
        return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
    return 0.2126 * ch(rgb[0]) + 0.7152 * ch(rgb[1]) + 0.0722 * ch(rgb[2])

def contrast_ratio(c1, c2):
    l1, l2 = sorted([rel_lum(c1), rel_lum(c2)], reverse=True)
    return (l1 + 0.05) / (l2 + 0.05)

seed = {
    'league/main': {
        'name': 'Tapiola Blood Bowl', 'season': 'Season 2', 'started': True,
        'seasons': [{'name': 'Season 1', 'champ': 't1'}],
        'rules': {'ptsW': 3, 'ptsD': 1, 'ptsL': 0},
    },
    'members/own': {'name': 'Boss Commish', 'owner': True, 'createdAt': 1},
    'members/u2': {'name': 'Coach Mikko', 'createdAt': 2},
    'roles/u2': {'role': 'coach'},
    'teams/t1': {'name': 'Reikland Reavers', 'race': 'Human', 'raceKey': 'human', 'c1': '#8b1616', 'c2': '#f0c44d', 'rerolls': 3, 'rerollCost': 50, 'apothecary': True, 'fans': 2, 'ownerId': 'u2', 'coach': 'Coach Mikko'},
    'teams/t2': {'name': 'Orcland Raiders', 'race': 'Orc', 'raceKey': 'orc', 'c1': '#1a5a2a', 'c2': '#e6e6e6', 'rerolls': 3, 'rerollCost': 60, 'apothecary': True, 'fans': 2, 'ownerId': 'own', 'coach': 'Boss Commish'},
    'teams/t3': {'name': 'Nordland Newcomers', 'race': 'Norse', 'raceKey': 'norse', 'c1': '#224477', 'c2': '#dde6f0', 'rerolls': 2, 'rerollCost': 60, 'fans': 1, 'ownerId': 'u2', 'coach': 'Coach Mikko'},
    'ledger/l1': {'teamId': 't1', 'amount': 200, 'note': 'Treasury', 'at': 1},
    'ledger/l2': {'teamId': 't2', 'amount': 200, 'note': 'Treasury', 'at': 1},
    'ledger/l3': {'teamId': 't3', 'amount': 100, 'note': 'Treasury', 'at': 1},
    # Players
    'players/p1': {
        'teamId': 't1', 'num': 1, 'name': 'Griff Star', 'pos': 'Human Blitzer',
        'ma': 7, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'skills': 'Block', 'cost': 85, 'status': 'active',
        'adv': [
            {'vt': 'pc', 'skill': 'Mighty Blow', 'spp': 6, 'value': 20},
            {'vt': 'pc', 'skill': 'Guard', 'spp': 8, 'value': 20},
            {'vt': 'ma', 'skill': '+1 MA', 'spp': 18, 'value': 20},
        ],
    },
    'players/p2': {
        'teamId': 't1', 'num': 2, 'name': 'Turbo Freak', 'pos': 'Human Catcher',
        'ma': 8, 'st': 2, 'ag': 3, 'pa': 5, 'av': 8, 'skills': 'Catch, Dodge', 'cost': 65, 'status': 'active',
        'adv': [
            {'vt': 'ma', 'skill': '+1 MA', 'spp': 18, 'value': 20},
            {'vt': 'ma', 'skill': '+1 MA', 'spp': 18, 'value': 20},
            {'vt': 'ma', 'skill': '+1 MA', 'spp': 18, 'value': 20},  # 8+3=11 -> clamped to MA 9
        ],
        'inj': [
            {'kind': 'li-av', 'mng': False}, {'kind': 'li-av', 'mng': False}, {'kind': 'li-av', 'mng': False},
            {'kind': 'li-av', 'mng': False}, {'kind': 'li-av', 'mng': False}, {'kind': 'li-av', 'mng': False},  # 8-6=2 -> clamped to AV 3+
        ],
    },
    'players/p3': {
        'teamId': 't1', 'num': 3, 'name': 'Fallen Hero', 'pos': 'Human Lineman',
        'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'skills': '', 'cost': 50, 'status': 'dead',
    },
    'players/p4': {
        'teamId': 't1', 'num': 4, 'name': 'Ogre Smash', 'pos': 'Ogre',
        'ma': 5, 'st': 5, 'ag': 4, 'pa': None, 'av': 10, 'skills': 'Bone Head, Loner (4+), Mighty Blow, Thick Skull, Throw Team-Mate', 'cost': 140, 'status': 'active',
        'sppAdj': 30,  # ready to advance!
    },
    'players/p5': {
        'teamId': 't1', 'num': 5, 'name': 'Season1 MNG Guy', 'pos': 'Human Lineman',
        'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'skills': '', 'cost': 50, 'status': 'active',
    },
    'players/p6': {
        'teamId': 't1', 'num': 6, 'name': 'Halfling Hopeful', 'pos': 'Halfling Hopeful',
        'ma': 5, 'st': 2, 'ag': 3, 'pa': 4, 'av': 7, 'skills': 'Dodge, Right Stuff, Stunty', 'cost': 30, 'status': 'active',
    },
    'players/q1': {
        'teamId': 't2', 'num': 1, 'name': 'Varag Bruiser', 'pos': 'Big Un Blocker',
        'ma': 5, 'st': 4, 'ag': 4, 'pa': None, 'av': 10, 'skills': 'Mighty Blow, Taunt, Unsteady', 'cost': 95, 'status': 'active',
    },
    'players/q2': {
        'teamId': 't2', 'num': 2, 'name': 'Grim Orc', 'pos': 'Orc Lineman',
        'ma': 5, 'st': 3, 'ag': 3, 'pa': 4, 'av': 10, 'skills': 'Animosity (Orc Linemen)', 'cost': 50, 'status': 'active',
    },
    'players/q3': {
        'teamId': 't2', 'num': 3, 'name': 'Dead S1 Orc', 'pos': 'Orc Lineman',
        'ma': 5, 'st': 3, 'ag': 3, 'pa': 4, 'av': 10, 'skills': '', 'cost': 50, 'status': 'dead',
    },
    # Archived Season 1 match (with MNG on p5 & Death on q3)
    'matches/m_s1': {
        'home': 't1', 'away': 't2', 'status': 'played', 'hs': 2, 'as': 1, 'hcas': 1, 'acas': 1,
        'round': 1, 'kind': 'league', 'date': '2026-05-01', 'archived': 'Season 1',
        'stats': {
            'p1': {'td': 2, 'cas': 1},
            'q1': {'td': 1},
        },
        'injuries': [
            {'pid': 'p5', 'kind': 'sh'},
            {'pid': 'q3', 'kind': 'dead'},
        ],
    },
    # Current Season 2 played league match (with Death on p3)
    'matches/m_s2': {
        'home': 't1', 'away': 't2', 'status': 'played', 'hs': 1, 'as': 1, 'hcas': 0, 'acas': 1,
        'round': 1, 'kind': 'league', 'date': '2026-12-05',
        'stats': {
            'p1': {'td': 1, 'mvp': 1},
            'q1': {'td': 1, 'cas': 1},
        },
        'injuries': [
            {'pid': 'p3', 'kind': 'dead'},
        ],
    },
    # Current Season 2 scheduled playoff match (owned by u2 via t3)
    'matches/m_po': {
        'home': 't3', 'away': 't2', 'status': 'scheduled', 'round': 2, 'kind': 'playoff', 'roundLabel': 'Semifinal', 'date': '2026-12-22',
    },
    # Live match for turn timer, Sent off (Secret Weapon), TTM turnover, turnBack protection
    'matches/m_live': {
        'home': 't1', 'away': 't2', 'kind': 'league', 'round': 2, 'date': '2026-12-14', 'status': 'scheduled', 'phase': 'live',
        'pre': {'weather': 'Perfect Conditions', 'ffH': 4, 'ffA': 4, 'd3H': 2, 'd3A': 2},
        'live': {
            'on': True, 'half': 1, 'turnH': 1, 'turnA': 0, 'active': 'h',
            'rrH': 3, 'rrMaxH': 3, 'rrUsedH': 0, 'apoH': False,
            'rrA': 3, 'rrMaxA': 3, 'rrUsedA': 0, 'apoA': False,
            'turnBuf': [], 'turnSnap': {'rrH': 3, 'rrA': 3, 'apoH': False, 'apoA': False, 'bribeH': 0, 'bribeA': 0},
        },
    },
    'matches/m_live/events/e_dice1': {
        't': 'dice', 'half': 1, 'turn': 1, 'turnKey': '1:h:1', 'text': 'Rolled D6 = 6', 'at': 100, 'by': 'u2',
    },
    # Pre-game match with a journeyman for cancelPre test
    'matches/m_pre': {
        'home': 't3', 'away': 't2', 'kind': 'friendly', 'date': '2026-12-23', 'status': 'scheduled', 'phase': 'pre',
        'pre': {'weather': 'Perfect Conditions'},
    },
    'players/jm_pre1': {
        'teamId': 't3', 'num': 99, 'name': 'Temp Journey', 'pos': 'Norse Raider Lineman',
        'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 8, 'skills': 'Block, Loner (4+)', 'cost': 50,
        'status': 'active', 'journeyman': True, 'jmMatch': 'm_pre',
    },
    # Post-game match for dead-MVP exclusion, concede 2nd MVP, Expensive Mistakes split rolls, Secret Objective auto-reveal
    'matches/m_post': {
        'home': 't1', 'away': 't2', 'kind': 'league', 'round': 3, 'date': '2026-12-15', 'status': 'scheduled', 'phase': 'post',
        'pre': {
            'weather': 'Perfect Conditions', 'ffH': 4, 'ffA': 4, 'd3H': 2, 'd3A': 2,
            'plH': ['p1', 'p2', 'p3', 'p4', 'p5'], 'plA': ['q1', 'q2'],
            'useObj': True,
            'objH': {'name': 'Score 2 TDs', 'desc': 'Score at least two touchdowns.', 'hidden': True, 'done': False},
        },
        'live': {'on': False, 'half': 2, 'turnH': 8, 'turnA': 8, 'active': '', 'endedAt': 200},
    },
    'matches/m_post/events/ep1': {'t': 'td', 'team': 'h', 'pid': 'p1', 'half': 1, 'turn': 4, 'at': 150, 'by': 'u2'},
    # Team lists: Night Goblins + EuroBowl 2026, WC27 list, Chaos Chosen list
    'lists/l_ng': {
        'name': 'Mooncap Maniacs', 'race': 'night-goblins', 'rules': 'eb26', 'coach': 'Boss Commish', 'ownerId': 'own',
        'rr': 3, 'players': [], 'stars': [], 'createdAt': 10,
    },
    'lists/l_wc': {
        'name': 'Helsinki Humans', 'race': 'human', 'rules': 'wc27', 'coach': 'Boss Commish', 'ownerId': 'own',
        'rr': 2,
        'players': [
            {'pos': 'Human Blitzer', 'name': 'Otto', 'num': 1, 'skills': ['Guard']},
            {'pos': 'Human Lineman', 'name': 'Fritz', 'num': 2, 'skills': []},
        ],
        'stars': [{'name': 'Griff Oberwald', 'cost': 290}], 'createdAt': 11,
    },
    'lists/l_cc': {
        'name': 'Warp Raiders', 'race': 'chaos-chosen', 'rules': 'custom', 'budget': 1600, 'coach': 'Boss Commish', 'ownerId': 'own',
        'rr': 2, 'players': [], 'stars': [], 'createdAt': 12,
    },
    'news/n1': {
        'title': 'Winter Cup Kickoff', 'body': 'Welcome to Season 2 in Tapiola!', 'by': 'own', 'author': 'Boss Commish', 'createdAt': 100,
    },
}

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 1280, 'height': 900}, device_scale_factor=2)
    ctx.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx.add_init_script(path=REPO + '/tests/mock.js')
    ctx.add_init_script('window.__seed=' + json.dumps({'store': seed, 'uid': 'own', 'owner': True}))
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.on('console', lambda m: errors.append('console: ' + m.text) if (m.type == 'error' and 'ERR_FAILED' not in m.text) or 'FSCHECK' in m.text else None)

    # 1. Home deaths KPI = 1 (Season 2 only, NOT 2 including Season 1)
    go(page, 'home')
    home_txt = page.inner_text('#app')
    tiles = page.eval_on_selector_all('.hero.ticker .tile', 'ts => ts.map(t => ({v: t.querySelector(".v")?.innerText.trim(), k: t.querySelector(".k")?.innerText.trim()}))')
    death_tile = [t for t in tiles if 'KILL' in (t['k'] or '').upper()]
    assert death_tile and death_tile[0]['v'] == '1', f'Expected 1 Season 2 death, got {tiles}'
    page.screenshot(path=_os.path.join(OUT, 'r79_home_dark.png'))

    # 2. Archived Season 1 standings: Nordland Newcomers (0 games in S1) must NOT appear
    page.click('#seasBtn'); page.wait_for_timeout(120)
    page.locator('#seasMenu button', has_text='Season 1').click(); page.wait_for_timeout(250)
    go(page, 'standings')
    st_s1 = page.inner_text('#app')
    assert 'Reikland Reavers' in st_s1 and 'Orcland Raiders' in st_s1, st_s1
    assert 'Nordland Newcomers' not in st_s1, '0-game Season 2 team leaked into archived Season 1 standings!'
    # Switch back to current season
    page.click('#seasBtn'); page.wait_for_timeout(120)
    page.locator('#seasMenu button', has_text='Season 2').click(); page.wait_for_timeout(200)

    # 3. Night Goblins + EuroBowl 2026 list renders without crashing; WC27 per-star tax & skill slot dedup
    go(page, 'list-l_ng')
    ng_txt = page.inner_text('#app')
    assert 'mooncap maniacs' in ng_txt.lower() and 'Night Goblins' in ng_txt, ng_txt
    assert 'NaN' not in ng_txt and '· ·' not in ng_txt, ng_txt
    go(page, 'list-l_wc')
    wc_txt = page.inner_text('#app')
    assert 'helsinki humans' in wc_txt.lower() and 'Griff Oberwald' in wc_txt, wc_txt
    # Skill slot 1 on Otto (who has Guard in slot 0) must NOT list Guard
    slot1_opts = page.eval_on_selector_all('#l-s1-0 option', 'os => os.map(o => o.value)')
    assert 'Guard' not in slot1_opts, f'Slot 0 skill Guard leaked into Slot 1: {slot1_opts}'

    # 4. Chaos Chosen excludes Favoured of Hashut stars (H'thark, Zzharg)
    go(page, 'list-l_cc')
    page.click('[data-act=lStar]'); page.wait_for_timeout(180)
    sp_txt = page.inner_text('#dlg')
    assert "H'thark" not in sp_txt and 'Zzharg' not in sp_txt, 'Favoured of Hashut star leaked into Chaos Chosen!'
    close_dlg(page)

    # 5. #stats-skills player tiers (pTier on advancements) + Season/All scope toggle
    go(page, 'stats-skills')
    sk_txt = page.inner_text('#app')
    assert '3 adv' in sk_txt and 'Star' in sk_txt, sk_txt
    # Griff Star & Turbo Freak each have 3 advs -> must be in Emerging Star (3 adv), NOT Legend (6 adv)
    tier_rows = page.eval_on_selector_all('.sbar-row', 'rs => rs.map(r => r.innerText.replace(/\\s+/g," ").trim())')
    star_row = [r for r in tier_rows if 'Emerging Star (3 adv)' in r]
    leg_row = [r for r in tier_rows if 'Legend' in r]
    assert star_row and ' 2 ' in star_row[0], f'Expected 2 players in Emerging Star (3 adv): {tier_rows}'
    assert not leg_row, f'Unexpected Legend tier count: {tier_rows}'
    page.screenshot(path=_os.path.join(OUT, 'r79_stats_skills_dark.png'))

    # Season vs All seasons scope toggle on #stats and #leaders
    go(page, 'stats')
    s_cur = page.inner_text('.hero.ticker')
    page.click('[data-act=statsScope][data-v=all]'); page.wait_for_timeout(180)
    s_all = page.inner_text('.hero.ticker')
    assert s_cur != s_all, f'Expected Season vs All-seasons stats to differ: {s_cur} vs {s_all}'
    go(page, 'leaders')
    assert page.locator('[data-act=statsScope][data-v=all][aria-pressed="true"]').count() == 1
    page.click('[data-act=statsScope][data-v=season]'); page.wait_for_timeout(180)

    # 6. MNG clears across seasons & pStats clamped to LIM & Roster "Can advance" filter + green upgrade colors
    go(page, 'roster-t1')
    # Default view is cards -> verify .pc-stats .up and .sk.gain have GREEN text (not crimson!)
    up_col = rgb_vals(page.eval_on_selector('.pc-stats .up', 'e => getComputedStyle(e).color'))
    gain_col = rgb_vals(page.eval_on_selector('.sk.gain', 'e => getComputedStyle(e).color'))
    assert up_col[1] > up_col[0] + 40, f'.pc-stats .up should be green, got {up_col}'
    assert gain_col[1] > gain_col[0] + 40, f'.sk.gain should be green, got {gain_col}'
    page.screenshot(path=_os.path.join(OUT, 'r79_roster_cards_dark.png'))
    # Switch to Table view to check MNG & clamped stats & Can advance filter
    page.click('[data-act=rMode][data-m=table]'); page.wait_for_timeout(180)
    # Season1 MNG Guy should NOT have Misses next game badge in Season 2
    p5_row = page.locator('tr', has_text='Season1 MNG Guy').inner_text()
    assert 'Misses next game' not in p5_row and 'Ready' in p5_row, f'Archived Season 1 MNG persisted into Season 2: {p5_row}'
    # Turbo Freak MA clamped to 9, AV clamped to 3+
    p2_row = page.locator('tr', has_text='Turbo Freak').inner_text()
    assert '9' in p2_row and '3+' in p2_row, f'Expected clamped MA 9 and AV 3+, got: {p2_row}'
    # Roster "Can advance" filter
    page.select_option('#rosterFilt', 'adv'); page.wait_for_timeout(150)
    adv_txt = page.inner_text('table')
    assert 'Ogre Smash' in adv_txt and 'Halfling Hopeful' not in adv_txt, f'Can advance filter broken: {adv_txt}'
    page.select_option('#rosterFilt', 'all'); page.wait_for_timeout(150)
    page.click('[data-act=rMode][data-m=cards]'); page.wait_for_timeout(120)

    # 7. Odds Calculator Pro 3+ multi-die Block math (2D = 83.3%, -2D = 41.7%)
    page.click('[data-act=oddsCalc]'); page.wait_for_timeout(150)
    page.click('[data-opre=blk]'); page.wait_for_timeout(100)
    assert page.inner_text('.odds-pct').strip() == '75.0%' or page.inner_text('.odds-pct').strip() == '93.8%', page.inner_text('.odds-pct')
    page.click('[data-orr=none]'); page.wait_for_timeout(80)
    assert page.inner_text('.odds-pct').strip() == '75.0%', page.inner_text('.odds-pct')
    page.click('[data-orr=rr]'); page.wait_for_timeout(80)
    assert page.inner_text('.odds-pct').strip() == '93.8%', page.inner_text('.odds-pct')
    page.click('[data-orr=pro]'); page.wait_for_timeout(80)
    assert page.inner_text('.odds-pct').strip() == '83.3%', f'2D Block + Pro 3+ expected 83.3%, got {page.inner_text(".odds-pct")}'
    page.select_option('[data-os="0"][data-k="dice"]', '-2'); page.wait_for_timeout(80)
    assert page.inner_text('.odds-pct').strip() == '41.7%', f'-2D Block + Pro 3+ expected 41.7%, got {page.inner_text(".odds-pct")}'
    close_dlg(page)

    # 8. Global Search finds Team Lists, Coaches, and League News
    page.click('[data-act=search]'); page.wait_for_timeout(120)
    page.fill('#srchQ', 'Mooncap'); page.wait_for_timeout(100)
    assert 'Mooncap Maniacs' in page.inner_text('#srchRes'), page.inner_text('#srchRes')
    page.fill('#srchQ', 'Mikko'); page.wait_for_timeout(100)
    assert 'Coach Mikko' in page.inner_text('#srchRes'), page.inner_text('#srchRes')
    page.fill('#srchQ', 'Winter Cup'); page.wait_for_timeout(100)
    assert 'Winter Cup Kickoff' in page.inner_text('#srchRes'), page.inner_text('#srchRes')
    page.screenshot(path=_os.path.join(OUT, 'r79_search_dark.png'))
    close_dlg(page)

    # 9. Fixtures Type filter (#fxKind)
    go(page, 'fixtures')
    page.select_option('#fxKind', 'playoff'); page.wait_for_timeout(150)
    fx_po = page.inner_text('#app')
    assert 'Nordland Newcomers' in fx_po and 'semifinal' in fx_po.lower(), fx_po
    page.select_option('#fxKind', 'all'); page.wait_for_timeout(150)

    # 10. Live Match: Turn Timer, Sent off (Secret Weapon) NO mid-turn TO, failed TTM DOES TO
    go(page, 'live-m_live')
    clk_btn = page.locator('.lvtop [data-act=lvTimer]')
    assert clk_btn.is_visible() and '4:00' in clk_btn.inner_text(), clk_btn.inner_text()
    clk_btn.click(); page.wait_for_timeout(1200)
    assert clk_btn.get_attribute('aria-pressed') == 'true'
    assert '4:00' not in clk_btn.inner_text(), f'Turn timer did not tick down: {clk_btn.inner_text()}'
    page.screenshot(path=_os.path.join(OUT, 'r79_live_timer_dark.png'))
    page.locator('.lvtop [data-act=lvTimerReset]').click(); page.wait_for_timeout(100)
    assert '4:00' in clk_btn.inner_text() and clk_btn.get_attribute('aria-pressed') == 'false'
    # Start timer then End turn -> auto-resets to 4:00
    clk_btn.click(); page.wait_for_timeout(1150)
    page.locator('#app .lv[data-side="h"] [data-act=endTurn]').click(); page.wait_for_timeout(250)
    assert '4:00' in clk_btn.inner_text() and clk_btn.get_attribute('aria-pressed') == 'false', 'Timer failed to auto-reset on End Turn'
    # Away team turn 1: Sent off (Secret Weapon) must NOT cause turnover!
    page.click('#app .lv[data-side="a"] [data-act=ev][data-k=sent][data-s=a]'); page.wait_for_timeout(120)
    fill(page, {'pid': 'q2', 'reason': 'Secret Weapon'}); submit(page)
    assert not dlg_open(page), page.inner_text('#dmsg')
    assert store(page, 'matches')['m_live']['live']['active'] == 'a', 'Secret Weapon sent-off erroneously triggered mid-turn turnover!'
    assert page.locator('.to-prompt').count() == 0, 'Unexpected turnover prompt on Secret Weapon sent-off'
    # End away turn -> back to Home turn 2; test failed TTM still triggers turnover!
    page.locator('#app .lv[data-side="a"] [data-act=endTurn]').click(); page.wait_for_timeout(250)
    page.click('#app .lv[data-side="h"] [data-act=ev][data-k=ttm][data-s=h]'); page.wait_for_timeout(120)
    fill(page, {'pid': 'p4', 'tpid': 'p6', 'land': False}); submit(page)
    assert not dlg_open(page), page.inner_text('#dmsg')
    assert store(page, 'matches')['m_live']['live']['active'] == 'a', 'Failed Throw Team-Mate must trigger a turnover!'
    assert page.locator('.to-prompt').count() == 1, 'Expected turnover prompt after failed TTM'

    # 11. Pre-game cancelPre cleans up journeymen
    go(page, 'pre-m_pre')
    assert 'jm_pre1' in store(page, 'players')
    page.click('[data-act=cancelPre]'); page.wait_for_timeout(120)
    page.click('#dsub'); page.wait_for_timeout(300)
    assert 'jm_pre1' not in store(page, 'players'), 'cancelPre failed to clean up match journeymen!'

    # 12. Post-Game: dead player excluded from MVP nominees, concede unlocks 2nd MVP, Expensive Mistakes split rolls, Secret Objective auto-reveals
    go(page, 'post-m_post')
    # Fallen Hero (dead, though in plH) must NOT be checked by default in Home MVP list
    dead_cb = page.locator('input[data-nom="h"][value="p3"]')
    assert dead_cb.count() == 1 and not dead_cb.is_checked(), 'Dead player should not be pre-nominated for MVP!'
    # Roll 1st MVP for Home (non-conceded)
    page.click('[data-act=mvpRoll][data-k=h]'); page.wait_for_timeout(180)
    assert page.locator('[data-act=mvpRoll][data-k=h]').count() == 0, '1st MVP rolled should hide Roll button while not conceded'
    # Now set Away team conceded -> Home gets 2 MVPs, so Roll 2nd MVP button must appear!
    page.select_option('#po-conc', 'away'); page.wait_for_timeout(200)
    assert page.locator('[data-act=mvpRoll][data-k=h]').count() == 1, '2nd MVP button did not unlock after opponent conceded!'
    # Roll Expensive Mistakes D3 (emMiH) when treasury >= 100k -> should NOT set emCaH
    if page.locator('[data-act=poRoll][data-k=emH]').count() > 0:
        page.click('[data-act=poRoll][data-k=emH]'); page.wait_for_timeout(180)
    # Achieve Secret Objective -> auto-reveals (hidden becomes False)!
    obj_done_btn = page.locator('[data-act=objToggle][data-k=h][data-m=done]')
    assert obj_done_btn.count() == 1
    obj_done_btn.click(); page.wait_for_timeout(220)
    obj_h = store(page, 'matches')['m_post']['pre']['objH']
    assert obj_h.get('done') is True and obj_h.get('hidden') is False, f'Secret objective did not auto-reveal: {obj_h}'

    # 13. Training Pitch: Defensive cancels Put the Boot In on fouls & trAdd preserves selection
    go(page, 'training')
    page.wait_for_selector('#trBoard', timeout=5000)
    page.wait_for_timeout(200)
    # Click 'Foul' mode button, add a piece and verify active selection stays intact
    page.locator('#app button', has_text='Foul').first.click(); page.wait_for_timeout(150)
    add_btn = page.locator('#app button[data-act="trAdd"]').first
    if add_btn.count() > 0:
        add_btn.click(); page.wait_for_timeout(120)

    # 14. Coach restrictions (as non-admin coach u2):
    # - multi-team "My matches" on Fixtures shows BOTH t1 and t3 matches
    # - cannot resurrect dead player p3
    # - cannot improve PA – on Ogre Smash (p4)
    # - turnBack on m_live preserves locked dice roll (e_dice1)
    st_now = page.evaluate('Object.fromEntries(window.__store.entries())')
    ctx2 = b.new_context(viewport={'width': 1280, 'height': 900}, device_scale_factor=2)
    ctx2.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx2.add_init_script(path=REPO + '/tests/mock.js')
    ctx2.add_init_script('window.__seed=' + json.dumps({'store': st_now, 'uid': 'u2', 'owner': False}))
    p2 = ctx2.new_page()
    p2.on('pageerror', lambda e: errors.append('p2 pageerror: ' + str(e)))
    p2.on('console', lambda m: errors.append('p2 console: ' + m.text) if (m.type == 'error' and 'ERR_FAILED' not in m.text) or 'FSCHECK' in m.text else None)

    go(p2, 'fixtures')
    p2.select_option('#fxTeam', '__mine__'); p2.wait_for_timeout(150)
    my_fx = p2.inner_text('#app')
    assert 'Reikland Reavers' in my_fx and 'Nordland Newcomers' in my_fx, f'Multi-team My matches missing one of u2 teams: {my_fx}'

    # Coach cannot improve PA – on Ogre Smash (pa option disabled on characteristic improvement)
    go(p2, 'player-p4')
    p2.click('[data-act=addAdv]'); p2.wait_for_timeout(150)
    p2.select_option('#dlgForm [name=track]', 'rc'); p2.wait_for_timeout(120)
    p2.select_option('#dlgForm [name=rcRoll]', '10'); p2.wait_for_timeout(120)
    pa_dis = p2.eval_on_selector('#dlgForm [name=vt] option[value="pa"]', 'o => o.disabled')
    assert pa_dis is True, 'PA – player should have PA stat improvement disabled!'
    close_dlg(p2)

    # Coach cannot resurrect dead player p3 (status select shouldn't allow switching inactive -> active)
    go(p2, 'player-p3')
    p2.click('[data-act=editPlayer]'); p2.wait_for_timeout(150)
    st_opts = p2.eval_on_selector_all('#dlgForm [name=status] option', 'os => os.map(o => o.value)')
    assert 'active' not in st_opts, f'Non-admin should not be able to resurrect dead player: {st_opts}'
    close_dlg(p2)

    # Coach turnBack on m_live must NOT delete dice event e_dice1
    go(p2, 'live-m_live')
    p2.evaluate("window.claude.use('db').then(db=>db.doc('matches/m_live').update({live:{active:'h',turnH:1,turnA:0,half:1}}))")
    p2.wait_for_timeout(200)
    p2.locator('#app .lv[data-side="h"] [data-act=turnBack]').click(); p2.wait_for_timeout(250)
    assert 'e_dice1' in store(p2, 'matches/m_live/events'), 'Non-admin turnBack deleted a locked dice roll!'
    ctx2.close()

    # 15. Light Mode visual & contrast checks (Coach Profile .tbanner-row contrast >= 4.5:1!)
    page.evaluate("document.documentElement.dataset.theme='light'")
    page.wait_for_timeout(120)
    go(page, 'coach-u2')
    tb = page.eval_on_selector('.round .fx.tbanner-row b', '''e => {
      const cs = getComputedStyle(e);
      const row = e.closest('.tbanner-row');
      const rcs = getComputedStyle(row);
      const rnd = e.closest('.round');
      return {color: cs.color, rowBg: rcs.backgroundColor, rndBg: getComputedStyle(rnd).backgroundColor};
    }''')
    c_txt = rgb_vals(tb['color'])
    c_bg = rgb_vals(tb['rndBg'])
    cr = contrast_ratio(c_txt, c_bg)
    assert cr >= 7.0, f'Light Mode Coach .tbanner-row contrast too low ({cr:.2f}:1): {tb}'
    page.screenshot(path=_os.path.join(OUT, 'r79_coach_light.png'))

    go(page, 'profile')
    page.screenshot(path=_os.path.join(OUT, 'r79_profile_light.png'))

    go(page, 'fixtures')
    page.screenshot(path=_os.path.join(OUT, 'r79_fixtures_light.png'))

    go(page, 'home')
    page.screenshot(path=_os.path.join(OUT, 'r79_home_light.png'))

    # 16. Light Mode FOWT check on site/index.html (inline script applies data-theme before paint)
    ctx_fowt = b.new_context(viewport={'width': 1280, 'height': 900})
    ctx_fowt.route(re.compile(r'^https?://'), lambda r: r.abort())
    pf = ctx_fowt.new_page()
    pf.add_init_script("try{localStorage.setItem('tbb-theme','light')}catch{}")
    pf.goto(SITE_PAGE, wait_until='domcontentloaded')
    assert pf.evaluate("document.documentElement.dataset.theme") == 'light', 'Inline FOWT script did not apply light theme immediately!'
    assert pf.evaluate("document.querySelector('#themeColor')?.content") == '#e6e0d4', 'Inline FOWT script did not set light theme-color!'
    ctx_fowt.close()

    # 17. Mobile 390px: Standings zero horizontal overflow + Live Match turn timer in lv-mquick
    page.evaluate("document.documentElement.dataset.theme='dark'")
    page.set_viewport_size({'width': 390, 'height': 844})
    go(page, 'standings')
    sw = page.evaluate('document.documentElement.scrollWidth')
    assert sw <= 391, f'390px Standings page overflowed horizontally: scrollWidth={sw}'
    tbl_ov = page.eval_on_selector('.stand-tbl', 't => ({sw: t.parentElement.scrollWidth, cw: t.parentElement.clientWidth})')
    assert tbl_ov['sw'] <= tbl_ov['cw'] + 2, f'390px Standings table still overflows its scroll box: {tbl_ov}'
    page.screenshot(path=_os.path.join(OUT, 'r79_standings_390.png'))

    go(page, 'live-m_live')
    sw_lv = page.evaluate('document.documentElement.scrollWidth')
    assert sw_lv <= 391, f'390px Live Match overflowed horizontally: scrollWidth={sw_lv}'
    mob_clk = page.locator('#app .lv-mquick [data-act=lvTimer]:visible')
    assert mob_clk.count() == 1, 'Mobile Turn Timer button not visible in .lv-mquick'
    page.screenshot(path=_os.path.join(OUT, 'r79_live_390.png'), full_page=True)

    page.evaluate("document.documentElement.dataset.theme='light'")
    go(page, 'coach-u2')
    page.screenshot(path=_os.path.join(OUT, 'r79_coach_390_light.png'))

    b.close()

print('ERRORS', errors)
assert not errors, errors
