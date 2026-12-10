# Team name acronym consolidation: capital-letter acronyms for long multi-word team names in tight/alignment-sensitive slots.
import os as _os
REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.path.join(REPO, 'tests', 'out'); _os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
import re, json
from playwright.sync_api import sync_playwright
PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []

def go(page, h): page.goto(PAGE + '#' + h); page.wait_for_timeout(260)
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

    # 1. Unit tests for teamAcronym()
    cases = [
        ('Order of the Golden Fleece', 'OGF'),
        ('The Reikland Reavers', 'TRR'),
        ("Sylvania's Undead All-Stars", 'SUAS'),
        ('Tapiola Blood Bowl FC', 'TBBFC'),
        ('Äänekosken Örkit ja Peikot', 'ÄÖP'),
        ('Helsinki MIGHTY Dwarfs', 'HMD'),
        ('THE MIGHTY ORCS', 'TMO'),
        ('dark elf corsairs', 'DEC'),
        ('Supercalifragilistic', ''),
        ('Reds', ''),
    ]
    for nm, exp in cases:
        got = page.evaluate('n => teamAcronym(n)', nm)
        assert got == exp, f'teamAcronym({nm!r}) = {got!r}, expected {exp!r}'

    # Seed league with long multi-word, medium multi-word, single-word, and short team names
    put(page, 'members/own', {'name': 'Boss', 'owner': True, 'createdAt': 1})
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'S1', 'started': True})
    put(page, 'teams/tlong', {'name': 'Order of the Golden Fleece', 'raceKey': 'human', 'race': 'Human', 'rerollCost': 50, 'fans': 2, 'ownerId': 'own', 'c1': '#aa2222', 'c2': '#ffffff'})
    put(page, 'teams/tmed', {'name': 'The Reikland Reavers', 'raceKey': 'orc', 'race': 'Orc', 'rerollCost': 60, 'fans': 1, 'ownerId': 'own', 'c1': '#2244aa', 'c2': '#ffffff'})
    put(page, 'teams/tone', {'name': 'Supercalifragilistic', 'raceKey': 'skaven', 'race': 'Skaven', 'rerollCost': 50, 'fans': 1, 'c1': '#227744', 'c2': '#ffffff'})
    put(page, 'teams/tshort', {'name': 'Reds', 'raceKey': 'dwarf', 'race': 'Dwarf', 'rerollCost': 50, 'fans': 1, 'c1': '#882222', 'c2': '#ffffff'})

    # Matches: played (for latest result, round summary, standings, H2H, timeline), upcoming (for hero Next, calendar, sidebar), live
    put(page, 'matches/mplay', {'kind': 'league', 'round': 1, 'home': 'tlong', 'away': 'tmed', 'status': 'played', 'hs': 2, 'as': 1, 'hcas': 1, 'acas': 0, 'date': '2026-12-01', 'createdAt': 10})
    put(page, 'matches/mplay/events/e1', {'t': 'td', 'team': 'h', 'half': 1, 'turn': 3, 'at': 100})
    put(page, 'matches/mup', {'kind': 'league', 'round': 2, 'home': 'tlong', 'away': 'tmed', 'status': 'scheduled', 'date': '2026-12-20', 'createdAt': 20})
    put(page, 'matches/mlive', {'kind': 'league', 'round': 2, 'home': 'tlong', 'away': 'tmed', 'status': 'scheduled', 'phase': 'live', 'live': {'on': True, 'half': 1, 'turnH': 2, 'turnA': 1, 'active': 'h', 'hs': 1, 'as': 0}, 'date': '2026-12-10', 'createdAt': 15})
    put(page, 'brackets/b1', {'name': 'Cup', 'seeds': ['tlong', 'tmed', 'tone', 'tshort'], 'createdAt': 30})

    # 2. Desktop (1280px) checks on #home
    as_user(page, 'own', True, 'home')
    hn = page.inner_text('.heronext')
    assert 'OGF' in hn and 'Order of the Golden Fleece' not in hn, hn
    assert page.locator('.heronext .tacr').first.get_attribute('title') == 'Order of the Golden Fleece'
    # In desktop .big.mhead.hres (wide), tlong (26 > 24) becomes OGF, tmed (20 <= 24) stays full 'The Reikland Reavers'
    mh_h = page.inner_text('.big.mhead.hres .mh .tnn')
    mh_a = page.inner_text('.big.mhead.hres .ma .tnn')
    assert 'OGF' in mh_h and 'Order of the Golden Fleece' not in mh_h, mh_h
    assert 'The Reikland Reavers' in mh_a, mh_a
    # Standings compact on desktop: tlong (26 > 22) -> OGF, tmed (20 <= 22) -> full, single-word tone stays full
    st_txt = page.inner_text('.stand-tbl')
    assert 'OGF' in st_txt and 'The Reikland Reavers' in st_txt and 'Supercalifragilistic' in st_txt, st_txt

    # 3. Wide desktop (1800px): right sidebar Calendar & Your upcoming matches consolidate both tlong & tmed!
    page.set_viewport_size({'width': 1800, 'height': 960}); page.wait_for_timeout(250)
    cal_edge = page.inner_text('#calSide .cal.edge')
    assert 'OGF' in cal_edge and 'TRR' in cal_edge and 'Order of the Golden Fleece' not in cal_edge and 'The Reikland Reavers' not in cal_edge, cal_edge
    smine = page.inner_text('#calSide .smine')
    assert 'OGF' in smine and 'TRR' in smine and 'Order of the Golden Fleece' not in smine, smine

    # 4. Playoff bracket (#playoffs): narrow cells consolidate both tlong & tmed (> 16), keep single-word tone intact
    page.set_viewport_size({'width': 1280, 'height': 900}); page.wait_for_timeout(100)
    go(page, 'playoffs')
    br_txt = page.inner_text('.bracket')
    assert 'OGF' in br_txt and 'TRR' in br_txt and 'Order of the Golden Fleece' not in br_txt and 'The Reikland Reavers' not in br_txt, br_txt
    assert 'Supercalifragilistic' in br_txt and 'Reds' in br_txt, br_txt

    # 5. Team page (#team-tlong) and Teams directory (#teams) ALWAYS keep the full team name!
    go(page, 'team-tlong')
    assert 'Order of the Golden Fleece' in page.locator('#app h1').text_content()
    go(page, 'teams')
    assert 'Order of the Golden Fleece' in page.inner_text('#app') and 'The Reikland Reavers' in page.inner_text('#app')

    # 6. Match page (#match-mplay): timeline legend consolidates both (> 18), H2H & scoreboard stay balanced
    go(page, 'match-mplay')
    leg_txt = page.inner_text('.mtl-leg')
    assert 'OGF' in leg_txt and 'TRR' in leg_txt and 'Order of the Golden Fleece' not in leg_txt, leg_txt

    # 7. Mobile (390px): medium multi-word 'The Reikland Reavers' automatically swaps to TRR in .fx, .big.mhead, .stand-tbl, .heronext, and .lv-mtabs!
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(150)
    for h in ['home', 'fixtures', 'standings', 'match-mplay', 'live-mlive']:
        go(page, h)
        assert page.evaluate('document.documentElement.scrollWidth') <= 391, f'{h} overflowed at 390px'
    go(page, 'home')
    assert 'TRR' in page.inner_text('.heronext') and 'The Reikland Reavers' not in page.inner_text('.heronext'), page.inner_text('.heronext')
    assert 'TRR' in page.inner_text('.big.mhead.hres .ma .tnn') and 'The Reikland Reavers' not in page.inner_text('.big.mhead.hres .ma .tnn'), page.inner_text('.big.mhead.hres .ma .tnn')
    assert 'TRR' in page.inner_text('.stand-tbl') and 'The Reikland Reavers' not in page.inner_text('.stand-tbl'), page.inner_text('.stand-tbl')
    go(page, 'live-mlive')
    mt_txt = page.inner_text('.lv-mtabs')
    assert 'OGF' in mt_txt and 'TRR' in mt_txt and 'The Reikland Reavers' not in mt_txt, mt_txt

    b.close()
print('ERRORS', errors)
assert not errors, errors
