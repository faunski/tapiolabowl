# Test suite for BBDugout-inspired additions:
# 1. Team Captain picker for eligible races (Human, Orc): excludes Big Guys, grants free Pro (0 TV),
#    persists to team/list, displays on team roster, player cards, player page, stat block, PDF, and text export.
# 2. Star Players: Legal Star Players table on race pages (#race-<key>), dedicated #stars directory under Rules
#    with search + race filter + clickable ★ special rules, and global search integration.
# 3. Upgraded Passing chart: Pass Template vs Throw Team-Mate toggle, physical Range Ruler interception tiles (×),
#    active legend highlight, and Reset button.
# 4. Category color-coded skill badges (G/A/S/P/M/D/T) on rosters, player cards, player page, and skill glossary.
# 5. Expandable TV / budget breakdown on league team pages (#team-) and team lists (#list-).
# 6. Light, dark, and 390px phone screenshots with zero horizontal overflow.
import os as _os, json
from playwright.sync_api import sync_playwright

REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.environ.get('SHOT_DIR') or _os.path.join(REPO, 'tests', 'out')
_os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []

def go(page, h):
    page.goto(PAGE + '#' + h)
    page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')
    page.wait_for_timeout(200)

def check_no_overflow(page, width, label):
    ov = page.evaluate('document.documentElement.scrollWidth - window.innerWidth')
    assert ov <= 2, f'Horizontal overflow {ov}px at {width}px on {label}'

seed = {
    'league/main': {
        'name': 'Tapiola Bowl', 'season': 'Season 1', 'started': True,
        'startTr': 1000, 'rosterMax': 16,
        'pts': {'w': 3, 'd': 1, 'l': 0},
        'spp': {'td': 3, 'cas': 2, 'cp': 1, 'int': 2, 'ttm': 1, 'land': 1, 'mvp': 4},
        'staff': {'asst': 10, 'cheer': 10, 'apo': 50},
        'adv': {'rp': [3, 4, 6, 8, 10, 15], 'cp': [6, 8, 12, 16, 20, 30], 'cs': [10, 12, 16, 20, 24, 34], 'st': [14, 16, 20, 24, 28, 38]},
        'val': {'p': 20, 'pe': 30, 's': 40, 'se': 50, 'ma': 20, 'av': 10, 'ag': 30, 'pa': 20, 'st': 60},
    },
    'roles/u1': {'role': 'admin'},
    'members/u1': {'name': 'Samuel', 'owner': True},
    'teams/t_hum': {
        'name': 'Reikland Reavers', 'raceKey': 'human', 'race': 'Human', 'coach': 'Samuel', 'ownerId': 'u1',
        'c1': '#1f4e8c', 'c2': '#f5d57a', 'rerolls': 3, 'rerollCost': 50,
        'assistants': 1, 'cheerleaders': 1, 'apothecary': True, 'fans': 2, 'brutes': False,
        'inducements': [{'id': 'i1', 'name': "Blitzer's Best Kegs", 'cost': 50, 'qty': 1}],
    },
    'teams/t_skv': {
        'name': 'Skavenblight Scramblers', 'raceKey': 'skaven', 'race': 'Skaven', 'coach': 'Samuel', 'ownerId': 'u1',
        'c1': '#1d5e3a', 'c2': '#e6dec5', 'rerolls': 2, 'rerollCost': 50,
        'assistants': 0, 'cheerleaders': 0, 'apothecary': False, 'fans': 1, 'brutes': False,
    },
    'players/p1': {
        'teamId': 't_hum', 'num': 1, 'name': 'Griff Jr', 'pos': 'Human Blitzer', 'posKey': 'Human Blitzer',
        'ma': 7, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 85,
        'skills': 'Block, Tackle', 'pri': 'GS', 'sec': 'AD', 'status': 'active',
        'adv': [{'vt': 'p', 'track': 'cp', 'skill': 'Guard', 'spp': 6, 'value': 30, 'at': 1000}],
    },
    'players/p2': {
        'teamId': 't_hum', 'num': 2, 'name': 'Morgul the Ogre', 'pos': 'Ogre', 'posKey': 'Ogre',
        'ma': 5, 'st': 5, 'ag': 4, 'pa': 5, 'av': 10, 'cost': 140,
        'skills': 'Bone Head, Loner (4+), Mighty Blow, Thick Skull, Throw Team-mate', 'pri': 'S', 'sec': 'AGP', 'status': 'active',
    },
    'players/p3': {
        'teamId': 't_hum', 'num': 3, 'name': 'Hans Thrower', 'pos': 'Human Thrower', 'posKey': 'Human Thrower',
        'ma': 6, 'st': 3, 'ag': 3, 'pa': 3, 'av': 9, 'cost': 75,
        'skills': 'Pass, Sure Hands', 'pri': 'GP', 'sec': 'AS', 'status': 'active',
        'inj': [{'kind': 'sh', 'date': '2026-12-10', 'manual': True, 'mng': True}],
    },
    'players/p4': {
        'teamId': 't_skv', 'num': 1, 'name': 'Squeak', 'pos': 'Gutter Runner', 'posKey': 'Gutter Runner',
        'ma': 9, 'st': 2, 'ag': 2, 'pa': 4, 'av': 8, 'cost': 85,
        'skills': 'Dodge, Stab', 'pri': 'AG', 'sec': 'MPS', 'status': 'active',
    },
    'ledger/l1': {'teamId': 't_hum', 'amount': 120, 'note': 'Starting treasury', 'date': '2026-12-01', 'at': 100},
    'lists/l_orc': {
        'name': 'Gouged Eye', 'coach': 'Samuel', 'race': 'orc', 'rules': 'custom', 'budget': 1000,
        'ownerId': 'u1', 'group': 'l_orc', 'vname': '', 'c1': '#2d5a27', 'c2': '#e6d399',
        'rr': 2, 'apo': True, 'ac': 1, 'ch': 0, 'fans': 0, 'ind': {'kegs': 1}, 'stars': [{'name': 'Varag Ghoul-Chewer', 'cost': 260}],
        'players': [
            {'num': 1, 'name': 'Grimgor', 'pos': 'Orc Blitzer', 'skills': ['Guard']},
            {'num': 2, 'name': 'Big Ugly', 'pos': 'Untrained Troll', 'skills': []},
            {'num': 3, 'name': 'Snaga', 'pos': 'Orc Lineman', 'skills': []},
        ],
        'notes': '', 'createdAt': 1000, 'updatedAt': 1000,
    },
}

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME)
    ctx = b.new_context(viewport={'width': 1280, 'height': 900})
    # Keep console errors actionable when the test machine cannot reach Google Fonts.
    ctx.route('https://fonts.googleapis.com/**', lambda route: route.fulfill(content_type='text/css', body=''))
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.on('console', lambda m: errors.append('console: ' + m.text) if m.type == 'error' else None)
    ctx.add_init_script(path=REPO + '/tests/mock.js')
    ctx.add_init_script('window.__seed=' + json.dumps({'store': seed, 'uid': 'u1', 'owner': True}))

    # 1. League team page: Team Captain picker + Expandable TV breakdown + Category skill badges
    go(page, 'team-t_hum')
    # Eligible team (Human) shows Captain picker; Big Guy (Ogre) is excluded from options
    cap_sel = page.locator('[data-cap-team="t_hum"]')
    assert cap_sel.count() == 1, 'Team Captain selector missing on Human team'
    opts_txt = cap_sel.inner_text()
    assert 'Griff Jr' in opts_txt and 'Hans Thrower' in opts_txt
    assert 'Morgul the Ogre' not in opts_txt, f'Big Guy should be excluded from Team Captain options: {opts_txt}'

    # Check initial TV before selecting captain
    tv_before = page.locator('.hero.ticker .tv-btn .v').inner_text()
    cap_sel.select_option('p1')
    page.locator('tr[data-pid="p1"] .cap-pill').wait_for(state='attached', timeout=4000)
    tv_after = page.locator('.hero.ticker .tv-btn .v').inner_text()
    assert tv_before == tv_after, f'Team Captain free Pro must not change TV ({tv_before} vs {tv_after})'
    assert page.locator('tr[data-pid="p1"] .cap-pill').count() == 1, 'Captain badge missing in roster table'
    p1_sk_txt = page.locator('tr[data-pid="p1"] td.skills').inner_text()
    assert 'Pro' in p1_sk_txt, f'Captain free Pro missing in roster table: {p1_sk_txt}'

    # Check category color-coded skill badges in roster table
    assert page.locator('tr[data-pid="p1"] td.skills a.sk-badge[data-cat="G"]').count() >= 2, 'General badges missing'
    assert page.locator('tr[data-pid="p1"] td.skills a.sk-badge[data-cat="S"]').count() >= 1, 'Strength badge missing'
    assert page.locator('tr[data-pid="p2"] td.skills a.sk-badge[data-cat="T"]').count() >= 2, 'Trait badges missing'
    assert page.locator('tr[data-pid="p3"] td.skills a.sk-badge[data-cat="P"]').count() >= 1, 'Passing badge missing'
    leg_txt = page.locator('#app').inner_text()
    assert 'highlighted with blue' in leg_txt and 'highlighted with green' in leg_txt, 'Updated primary/secondary highlight legend missing'
    p1_hl = page.eval_on_selector('tr[data-pid="p1"] .sk-add.sk-p a.sk-badge', 'e => getComputedStyle(e).boxShadow')
    assert p1_hl and p1_hl != 'none', f'Primary skill highlight box-shadow missing: {p1_hl}'

    # Expandable TV Breakdown on league team
    assert page.locator('#tvbd-t_hum').count() == 0, 'TV breakdown should start collapsed'
    page.click('[data-act="tvToggle"][data-id="team:t_hum"]')
    page.wait_for_timeout(200)
    bd = page.locator('#tvbd-t_hum')
    assert bd.is_visible(), 'TV breakdown panel did not open'
    bd_txt = bd.inner_text()
    assert 'Players (base)' in bd_txt and '300k' in bd_txt, f'Players base wrong: {bd_txt}'
    assert 'Advancements' in bd_txt and '+30k' in bd_txt, f'Advancements wrong: {bd_txt}'
    assert 'Re-rolls (×3)' in bd_txt and '150k' in bd_txt, f'Rerolls wrong: {bd_txt}'
    assert 'Sideline staff' in bd_txt and '70k' in bd_txt, f'Sideline wrong: {bd_txt}'
    assert 'Misses next game (1)' in bd_txt and '−75k' in bd_txt, f'MNG deduction wrong: {bd_txt}'
    assert 'Current team value (CTV)' in bd_txt and '475k' in bd_txt, f'CTV wrong: {bd_txt}'
    assert 'Full team value (TV)' in bd_txt and '550k' in bd_txt, f'Full TV wrong: {bd_txt}'
    page.screenshot(path=OUT + '/r83_team_dark.png')
    page.evaluate('document.documentElement.dataset.theme="light"'); page.wait_for_timeout(120)
    page.screenshot(path=OUT + '/r83_team_light.png')
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(100)

    # Non-captain race (Skaven) should NOT show captain bar
    go(page, 'team-t_skv')
    assert page.locator('.capbar').count() == 0, 'Skaven should not have Team Captain bar'

    # Player cards & Player page show Captain + category badges
    go(page, 'roster-t_hum')
    assert page.locator('.pcard .cap-pill').count() == 1
    assert page.locator('.pcard .sk[data-cat="G"]').count() >= 1
    go(page, 'player-p1')
    assert page.locator('.teamhead .cap-tag').count() == 1
    assert page.locator('.skchips .skc.sk-cap[data-cat="G"]').count() == 1
    assert 'Pro' in page.locator('.skchips').inner_text()

    # Stat block & PDF include Captain & Pro
    go(page, 'teamblock-t_hum')
    sb_txt = page.locator('#app').inner_text()
    assert 'Captain' in sb_txt and 'Pro' in sb_txt
    pdf_ok = page.evaluate('typeof BBRosterPDF !== "undefined" && BBRosterPDF.build(teamSheetData("t_hum")).then(b => b.byteLength > 2000)')
    assert pdf_ok, 'PDF build failed for team with Captain'

    # 2. Team List: Captain picker + Expandable Budget Breakdown
    go(page, 'list-l_orc')
    lcap = page.locator('[data-lcap="l_orc"]')
    assert lcap.count() == 1, 'Team Captain selector missing on Orc team list'
    lcap_txt = lcap.inner_text()
    assert 'Grimgor' in lcap_txt and 'Big Ugly' not in lcap_txt, f'Big Guy Troll should be excluded: {lcap_txt}'
    lcap.select_option('0')
    page.wait_for_timeout(200)
    assert page.locator('tr[data-row="0"] .cap-pill').count() == 1
    assert 'Pro' in page.locator('tr[data-row="0"] td.skills').inner_text()
    # Expandable budget breakdown on team list
    page.click('[data-act="tvToggle"][data-id="list:l_orc"]')
    page.wait_for_timeout(200)
    lbd = page.locator('#tvbd-l-l_orc').inner_text()
    for label in ['Players', 'Stars', 'Inducements', 'Re-rolls', 'Staff', 'Extra skills']:
        assert label in lbd, f'Missing {label} in list breakdown: {lbd}'
    assert '260k' in lbd and '50k' in lbd

    # 3. Race page legal Star Players & #stars directory under Rules
    go(page, 'race-human')
    assert page.locator('table.rstars').count() == 1, 'Legal Star Players table missing on race page'
    rs_txt = page.locator('table.rstars').inner_text()
    assert 'Griff Oberwald' in rs_txt and 'The Mighty Zug' in rs_txt, f'Human stars missing: {rs_txt}'
    assert 'Varag Ghoul-Chewer' not in rs_txt, 'Orc-only star should not appear on Human race page'
    page.screenshot(path=OUT + '/r83_race_dark.png')

    # Click "All Star Players ->" link pre-filtering to Human
    page.click('[data-stars-race="human"]')
    page.wait_for_timeout(300)
    assert page.url.endswith('#stars')
    assert page.locator('#starsRace').input_value() == 'human'
    assert 'legal for Human' in page.locator('#starsCount').inner_text()
    assert page.locator('.rsub a[href="#stars"][aria-selected="true"]').count() == 1
    # Switch back to all races and search
    page.select_option('#starsRace', '')
    page.wait_for_timeout(150)
    assert page.locator('.star-dir-card:not([hidden])').count() >= 60
    page.fill('#starsQ', 'Oberwald')
    page.wait_for_timeout(150)
    assert page.locator('.star-dir-card:not([hidden])').count() == 1
    page.fill('#starsQ', '')
    page.wait_for_timeout(150)
    page.screenshot(path=OUT + '/r83_stars_dark.png')

    # Global search finds Star Players
    page.click('header.top [data-act="search"]')
    page.wait_for_timeout(150)
    page.fill('#srchQ', 'Deeproot')
    page.wait_for_timeout(150)
    assert 'Deeproot Strongbranch' in page.locator('#srchRes').inner_text()
    page.keyboard.press('Escape')
    page.wait_for_timeout(120)

    # 4. Skill glossary category color-coded badges & filter buttons
    go(page, 'skills')
    assert page.locator('.rsub a[href="#stars"]').count() == 1, 'Star Players tab missing from Skill glossary subnav'
    page.click('[data-gcat="A"]')
    page.wait_for_timeout(150)
    assert page.locator('.gsk:not([hidden]) .sk-cat-pill[data-cat="A"]').count() > 5

    # 5. Upgraded Passing chart with interception tiles & Throw Team-Mate mode
    page.click('header.top [data-act="passChart"]')
    page.wait_for_timeout(200)
    page.click('#pcGrid td[data-dx="5"][data-dy="4"]')
    page.wait_for_timeout(120)
    info_txt = page.locator('#pcInfo').inner_text()
    assert 'Across 5, Up 4' in info_txt and 'Short Pass' in info_txt and 'intercept tile' in info_txt, info_txt
    def intercepts():
        cells = page.locator('#pcGrid td.pc-int').evaluate_all("cs => cs.map(c => [+c.dataset.dx, +c.dataset.dy])")
        return set(map(tuple, cells))

    assert intercepts() == {(1, 0), (0, 1), (1, 1), (2, 1), (3, 1), (1, 2), (2, 2),
                            (3, 2), (4, 2), (2, 3), (3, 3), (4, 3), (5, 3), (4, 4)}
    assert page.locator('#pcGrid td.sel .pc-tgt').count() == 1
    assert page.locator('#pcLeg .pc-li.s.active').count() == 1
    page.screenshot(path=OUT + '/r83_pass_dark.png')
    page.evaluate('document.documentElement.dataset.theme="light"'); page.wait_for_timeout(350)
    page.screenshot(path=OUT + '/r83_pass_light.png')
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(150)

    # Reset button clears selection & interception tiles
    page.click('#pcReset')
    page.wait_for_timeout(100)
    assert page.locator('#pcGrid td.pc-int').count() == 0 and page.locator('#pcGrid td.sel').count() == 0

    # Edge contact alone is insufficient. The wider printed ruler overlaps both sides.
    page.click('#pcGrid td[data-dx="6"][data-dy="0"]')
    assert intercepts() == {(x, 0) for x in range(1, 6)}
    page.select_option('#pcWidth', 'print')
    assert intercepts() == {(x, y) for x in range(7) for y in (-1, 0, 1)} - {(0, 0), (6, 0)}
    page.click('#pcGrid td[data-dx="4"][data-dy="4"]')
    assert intercepts() == {(4-x, 4-y) for x, y in intercepts()}
    assert (2, 0) not in intercepts() and (2, 4) not in intercepts()
    page.select_option('#pcWidth', 'pitch')
    page.click('#pcScatter summary')
    page.select_option('#pcUp', '-3')
    scattered = intercepts()
    assert 'Short Pass' in page.inner_text('#pcInfo')
    page.click('#pcGrid td[data-dx="4"][data-dy="1"]')
    assert intercepts() == scattered
    page.click('#pcGrid td[data-dx="12"][data-dy="5"]')
    assert not intercepts() and page.locator('#pcScatter').is_hidden()

    # Throw Team-Mate mode disables Long/Bomb squares and shows Cannot throw
    page.click('.pc-mode[data-pcm="ttm"]')
    page.wait_for_timeout(120)
    assert page.locator('#pcGrid td.pcNo').count() > 100
    page.click('#pcGrid td[data-dx="8"][data-dy="4"]')
    page.wait_for_timeout(100)
    assert 'Cannot throw' in page.locator('#pcInfo').inner_text()
    page.click('#pcGrid td[data-dx="3"][data-dy="2"]')
    page.wait_for_timeout(100)
    assert 'Short Pass' in page.locator('#pcInfo').inner_text() and page.locator('#pcGrid td.pc-int').count() == 0
    page.keyboard.press('Escape')
    page.wait_for_timeout(120)

    # 6. 390px phone viewport checks & screenshots
    page.set_viewport_size({'width': 390, 'height': 844})
    for h, shot in [('team-t_hum', 'r83_team_390.png'), ('stars', 'r83_stars_390.png'), ('race-human', 'r83_race_390.png')]:
        go(page, h)
        check_no_overflow(page, 390, h)
        page.screenshot(path=OUT + '/' + shot)
    # Pass chart on 390px phone
    page.click('#bnMore'); page.wait_for_timeout(250)
    page.click('#moreSheet [data-act="passChart"]'); page.wait_for_timeout(200)
    page.click('#pcGrid td[data-dx="7"][data-dy="5"]'); page.wait_for_timeout(100)
    assert len(intercepts()) == 20
    check_no_overflow(page, 390, 'passchart-390')
    page.screenshot(path=OUT + '/r83_pass_390.png')

    b.close()

print('ERRORS', errors)
assert not errors, errors
