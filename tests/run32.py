# Visual & UX overhaul verification: parchment/forged-iron theme, stadium scoreboard,
# rank medals, non-duplicated home results, slim sign-in ribbon below hero,
# decluttered team toolbar, stat legends, and consistent links in light, dark & 390px phone.
import os as _os
REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.path.join(REPO, 'tests', 'out'); _os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
import re, json
from playwright.sync_api import sync_playwright

PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []

SEED = {
    'league/main': {
        'name': 'Tapiola Blood Bowl',
        'season': 'Season 1',
        'started': True,
        'notice': 'Round 3 games must be played by Sunday evening. Remember to check inducements before kick-off!',
        'ptsW': 3, 'ptsD': 1, 'ptsL': 0, 'ptsConc': -1,
    },
    'members/admin1': {'name': 'Commissioner', 'role': 'admin', 'owner': True, 'createdAt': 1},
    'teams/t1': {'name': 'Tapiola Terrors', 'race': 'Norse', 'raceKey': 'norse', 'coach': 'Kalle', 'ownerId': 'admin1', 'c1': '#1b5a35', 'c2': '#e5b43a', 'treasury': 85, 'rerolls': 3, 'rerollCost': 60, 'fans': 3, 'apothecary': True},
    'teams/t2': {'name': 'Espoo Crushers', 'race': 'Orc', 'raceKey': 'orc', 'coach': 'Mikko', 'c1': '#8c1d18', 'c2': '#f2d16b', 'treasury': 40, 'rerolls': 2, 'rerollCost': 60, 'fans': 2},
    'teams/t3': {'name': 'Otaniemi Shadows', 'race': 'Dark Elf', 'raceKey': 'dark-elf', 'coach': 'Sanna', 'c1': '#2d234a', 'c2': '#c9b3ff', 'treasury': 60, 'rerolls': 2, 'rerollCost': 50, 'fans': 2},
    'teams/t4': {'name': 'Leppävaara Lizards', 'race': 'Lizardmen', 'raceKey': 'lizardmen', 'coach': 'Jussi', 'c1': '#156064', 'c2': '#f4a261', 'treasury': 50, 'rerolls': 3, 'rerollCost': 70, 'fans': 1},
    'players/p1': {'teamId': 't1', 'num': 1, 'name': 'Bjorn Skullsplitter', 'pos': 'Norse Berserker', 'posKey': 'Norse Berserker', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 5, 'av': 8, 'cost': 90, 'skills': 'Block, Frenzy, Jump Up', 'status': 'active', 'adv': [{'vt': 'pri', 'skill': 'Mighty Blow (+1)'}]},
    'players/p2': {'teamId': 't1', 'num': 2, 'name': 'Sven Frostfoot', 'pos': 'Valkyrie', 'posKey': 'Valkyrie', 'ma': 7, 'st': 3, 'ag': 3, 'pa': 3, 'av': 8, 'cost': 95, 'skills': 'Catch, Dauntless, Pass, Strip Ball', 'status': 'active', 'adv': []},
    'players/p3': {'teamId': 't1', 'num': 3, 'name': 'Olaf Beerbelly', 'pos': 'Beer Boar', 'posKey': 'Beer Boar', 'ma': 5, 'st': 1, 'ag': 3, 'pa': None, 'av': 6, 'cost': 20, 'skills': 'Dodge, No Ball, Pick-Me-Up, Stunty, Titchy', 'status': 'active', 'adv': []},
    'players/p4': {'teamId': 't2', 'num': 7, 'name': 'Grimjaw Ironhide', 'pos': 'Big Un Blocker', 'posKey': 'Big Un Blocker', 'ma': 5, 'st': 4, 'ag': 4, 'pa': None, 'av': 10, 'cost': 95, 'skills': 'Animosity (Big Un Blockers), Mighty Blow (+1), Taunt', 'status': 'active', 'adv': []},
    'players/p5': {'teamId': 't3', 'num': 9, 'name': 'Malus Nightblade', 'pos': 'Witch Elf', 'posKey': 'Witch Elf', 'ma': 7, 'st': 3, 'ag': 2, 'pa': 5, 'av': 8, 'cost': 110, 'skills': 'Dodge, Frenzy, Jump Up', 'status': 'active', 'adv': []},
    'players/p6': {'teamId': 't4', 'num': 4, 'name': 'Kroq-Gar Jr', 'pos': 'Saurus Blocker', 'posKey': 'Saurus Blocker', 'ma': 6, 'st': 4, 'ag': 5, 'pa': None, 'av': 10, 'cost': 90, 'skills': 'Juggernaut, Unsteady', 'status': 'active', 'adv': []},
    'matches/m1': {
        'kind': 'league', 'round': 1, 'date': '2026-04-01', 'status': 'played', 'createdAt': 1,
        'home': 't1', 'away': 't2', 'hs': 2, 'as': 1, 'hcas': 3, 'acas': 1, 'winH': 50, 'winA': 40,
        'stats': {'p1': {'td': 1, 'cas': 2, 'mvp': 1}, 'p2': {'td': 1, 'cp': 1}, 'p4': {'td': 1, 'cas': 1, 'mvp': 1}},
        'injuries': [{'pid': 'p4', 'kind': 'bh'}],
    },
    'matches/m2': {
        'kind': 'league', 'round': 1, 'date': '2026-04-03', 'status': 'played', 'createdAt': 2,
        'home': 't3', 'away': 't4', 'hs': 3, 'as': 1, 'hcas': 1, 'acas': 2, 'winH': 60, 'winA': 40,
        'stats': {'p5': {'td': 3, 'mvp': 1}, 'p6': {'td': 1, 'cas': 2, 'mvp': 1}},
    },
    'matches/m3': {
        'kind': 'league', 'round': 2, 'date': '2026-04-08', 'status': 'played', 'createdAt': 3,
        'home': 't1', 'away': 't3', 'hs': 2, 'as': 2, 'hcas': 2, 'acas': 1, 'winH': 50, 'winA': 50,
        'pre': {'weather': 'nice'},
        'stats': {'p1': {'cas': 2}, 'p2': {'td': 2, 'mvp': 1}, 'p5': {'td': 2, 'cas': 1, 'mvp': 1}},
    },
    'matches/m4': {
        'kind': 'league', 'round': 2, 'date': '2026-04-15', 'status': 'scheduled', 'createdAt': 4,
        'home': 't2', 'away': 't4',
    },
}

def go(page, h):
    page.goto(PAGE + '#' + h)
    page.wait_for_timeout(250)

def check_no_x_overflow(page, width, label):
    sw = page.evaluate('document.documentElement.scrollWidth')
    assert sw <= width + 1, f'{label}: scrollWidth {sw} > {width}'

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 1280, 'height': 900}, color_scheme='light')
    ctx.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx.add_init_script(path=REPO + '/tests/mock.js')

    # 1) Signed-in non-member: verify slim roleNote sits BELOW hero banner
    page2 = ctx.new_page()
    page2.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page2.add_init_script('window.__seed=' + json.dumps({'store': SEED, 'uid': 'guest1', 'owner': False}))
    page2.goto(PAGE + '#home')
    page2.wait_for_timeout(450)
    page2.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')
    hb = page2.locator('#app .herowrap').bounding_box()
    nb = page2.locator('#app .note.slim').bounding_box()
    assert hb and nb and nb['y'] >= hb['y'] + hb['height'] - 15, (hb, nb)
    page2.close()

    # 2) Signed-in admin for full inspection
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.on('console', lambda m: errors.append('console: ' + m.text) if (m.type == 'error' and 'ERR_FAILED' not in m.text) or 'FSCHECK' in m.text else None)
    page.add_init_script('window.__seed=' + json.dumps({'store': SEED, 'uid': 'admin1', 'owner': True}))
    page.goto(PAGE + '#home')
    page.wait_for_timeout(450)
    page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')

    # Verify Home: Standings on card, medals 1-3, legend, no duplicate lastM in fixtures, consistent plink
    assert page.locator('#app .hstand.card').count() == 1
    assert page.locator('#app .hstand .rk-m').count() == 3
    assert page.locator('#app .hstand .legend').count() == 1
    assert page.locator('#app .big.hres .sb-st.final').count() == 1
    hk = page.eval_on_selector_all('#app .hlist > .hblk', 'es=>es.map(e=>e.dataset.k)')
    assert 'latest' in hk and set(hk[:hk.index('latest')]) <= {'todo', 'mine'}, hk
    assert all(hk.index('latest') < hk.index(k) for k in ('news', 'notice', 'fixtures') if k in hk), hk
    # lastM is m3; fixtures should show m1 and m2 under "Earlier results", NOT m3
    fx_hrefs = page.eval_on_selector_all('#app .hblk[data-k=fixtures] a.fxm', 'es=>es.map(e=>e.getAttribute("href"))')
    assert '#match-m3' not in fx_hrefs and '#match-m1' in fx_hrefs and '#match-m2' in fx_hrefs, fx_hrefs
    assert 'Earlier results' in page.text_content('#app .hblk[data-k=fixtures]')
    # Consistent plink styling (no resting underline)
    pdec = page.eval_on_selector('#app .plink', 'e=>getComputedStyle(e).textDecorationLine')
    assert pdec == 'none', pdec
    check_no_x_overflow(page, 1280, 'home-1280')
    page.screenshot(path=OUT + '/overhaul-home-light.png', full_page=True)
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(150)
    page.screenshot(path=OUT + '/overhaul-home-dark.png', full_page=True)
    page.evaluate('document.documentElement.dataset.theme="light"'); page.wait_for_timeout(100)

    # Standings page
    go(page, 'standings')
    assert page.locator('#app .card .rk-m').count() == 3
    assert page.locator('#app .card .legend').count() == 1
    check_no_x_overflow(page, 1280, 'standings-1280')
    page.screenshot(path=OUT + '/overhaul-standings-light.png')
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(150)
    page.screenshot(path=OUT + '/overhaul-standings-dark.png')
    page.evaluate('document.documentElement.dataset.theme="light"'); page.wait_for_timeout(100)

    # Match page (played with stats + MVP)
    go(page, 'match-m3')
    assert page.locator('#app .big.mhead .sb-st.final').count() == 1
    assert page.locator('#app .mstats .mstat').count() >= 6
    assert page.locator('#app .mstats .mstat.mvp').count() == 2
    assert page.locator('#app .legend').count() == 2
    check_no_x_overflow(page, 1280, 'match-1280')
    page.screenshot(path=OUT + '/overhaul-match-light.png')
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(150)
    page.screenshot(path=OUT + '/overhaul-match-dark.png')
    page.evaluate('document.documentElement.dataset.theme="light"'); page.wait_for_timeout(100)

    # Team page (decluttered toolbar + carded roster + legend)
    go(page, 'team-t1')
    assert page.locator('#app .tbar-pri [data-act=addPlayer]').is_visible()
    assert page.locator('#app .tbar-sec [data-act=editTeam]').is_visible()
    assert page.locator('#app .tbar-sec [data-act=delTeam]').is_visible()
    assert page.locator('#app section.card .legend').count() == 1
    check_no_x_overflow(page, 1280, 'team-1280')
    page.screenshot(path=OUT + '/overhaul-team-light.png')
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(150)
    page.screenshot(path=OUT + '/overhaul-team-dark.png')
    page.evaluate('document.documentElement.dataset.theme="light"'); page.wait_for_timeout(100)

    # Passing range chart quick popup (desktop)
    page.click('header.top [data-act=passChart]'); page.wait_for_timeout(150)
    assert page.evaluate('document.getElementById("dlg").open')
    page.click('#pcGrid td[data-dx="5"][data-dy="4"]'); page.wait_for_timeout(80)
    assert 'Short Pass' in page.inner_text('#pcInfo') and 'Across 5, Up 4' in page.inner_text('#pcInfo')
    page.screenshot(path=OUT + '/overhaul-passchart-desktop.png')
    page.click('#dlg .dh [data-close]'); page.wait_for_timeout(100)

    # 390px phone checks & screenshots
    page.set_viewport_size({'width': 390, 'height': 844})
    for h, fname in [('home', 'overhaul-home-390.png'), ('match-m3', 'overhaul-match-390.png'), ('team-t1', 'overhaul-team-390.png')]:
        go(page, h)
        check_no_x_overflow(page, 390, f'{h}-390')
        page.screenshot(path=OUT + '/' + fname, full_page=(h != 'home'))
        if h == 'home':
            page.screenshot(path=OUT + '/' + fname, full_page=True)

    # Passing range chart quick popup (390px phone)
    page.click('#bnMore'); page.wait_for_timeout(300); page.click('#moreSheet [data-act=passChart]'); page.wait_for_timeout(250)   # on phones it lives under More
    page.click('#pcGrid td[data-dx="8"][data-dy="4"]'); page.wait_for_timeout(80)
    assert 'Long Pass' in page.inner_text('#pcInfo')
    check_no_x_overflow(page, 390, 'passchart-390')
    page.screenshot(path=OUT + '/overhaul-passchart-390.png')
    page.click('#dlg .dh [data-close]'); page.wait_for_timeout(100)

    b.close()

print('ERRORS', errors)
assert not errors, errors
