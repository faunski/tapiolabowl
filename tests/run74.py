# Team name acronyms: apply capital-letter acronyms ONLY when full names would actually clip, overflow, or wrap/misalign.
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

    # Seed league with long multi-word, medium multi-word, extreme-length multi-word, single-word, and short team names
    put(page, 'members/own', {'name': 'Boss', 'owner': True, 'createdAt': 1})
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'S1', 'started': True})
    put(page, 'teams/tlong', {'name': 'Order of the Golden Fleece', 'raceKey': 'human', 'race': 'Human', 'rerollCost': 50, 'fans': 2, 'ownerId': 'own', 'c1': '#aa2222', 'c2': '#ffffff'})
    put(page, 'teams/tmed', {'name': 'The Reikland Reavers', 'raceKey': 'orc', 'race': 'Orc', 'rerollCost': 60, 'fans': 1, 'ownerId': 'own', 'c1': '#2244aa', 'c2': '#ffffff'})
    put(page, 'teams/thuge', {'name': 'The Very Long Legendary Championship Team of Great Glory', 'raceKey': 'human', 'race': 'Human', 'rerollCost': 50, 'fans': 1, 'ownerId': 'own', 'c1': '#552288', 'c2': '#ffffff'})
    put(page, 'teams/tone', {'name': 'Supercalifragilistic', 'raceKey': 'skaven', 'race': 'Skaven', 'rerollCost': 50, 'fans': 1, 'ownerId': 'own', 'c1': '#227744', 'c2': '#ffffff'})
    put(page, 'teams/tshort', {'name': 'Bad Moon', 'raceKey': 'dwarf', 'race': 'Dwarf', 'rerollCost': 50, 'fans': 1, 'ownerId': 'own', 'c1': '#882222', 'c2': '#ffffff'})

    # Matches: played (for latest result, round summary, standings, H2H, timeline), upcoming (for hero Next, calendar, sidebar), live
    put(page, 'matches/mplay', {'kind': 'league', 'round': 1, 'home': 'tlong', 'away': 'tmed', 'status': 'played', 'hs': 2, 'as': 1, 'hcas': 1, 'acas': 0, 'date': '2026-12-01', 'createdAt': 10})
    put(page, 'matches/mplay/events/e1', {'t': 'td', 'team': 'h', 'half': 1, 'turn': 3, 'at': 100})
    put(page, 'matches/mup', {'kind': 'league', 'round': 2, 'home': 'tlong', 'away': 'tmed', 'status': 'scheduled', 'date': '2026-12-20', 'createdAt': 20})
    put(page, 'matches/mlive', {'kind': 'league', 'round': 2, 'home': 'tlong', 'away': 'tmed', 'status': 'scheduled', 'phase': 'live', 'live': {'on': True, 'half': 1, 'turnH': 2, 'turnA': 1, 'active': 'h', 'hs': 1, 'as': 0}, 'date': '2026-12-10', 'createdAt': 15})
    put(page, 'brackets/b1', {'name': 'Cup', 'seeds': ['tlong', 'tmed', 'tone', 'tshort'], 'createdAt': 30})

    # 2. Desktop (1280px) checks on #home: names that fit cleanly MUST stay full (no unnecessary acronyms)
    as_user(page, 'own', True, 'home')
    hn = page.inner_text('.heronext')
    assert 'Order of the Golden Fleece' in hn and 'The Reikland Reavers' in hn and 'OGF' not in hn, hn
    lb = page.inner_text('.livebar')
    assert 'Order of the Golden Fleece' in lb and 'The Reikland Reavers' in lb and 'OGF' not in lb, lb
    mh_h = page.inner_text('.big.mhead.hres .mh .tnn')
    mh_a = page.inner_text('.big.mhead.hres .ma .tnn')
    assert 'Order of the Golden Fleece' in mh_h and 'OGF' not in mh_h, mh_h
    assert 'The Reikland Reavers' in mh_a and 'TRR' not in mh_a, mh_a
    rs = page.inner_text('.rsres')
    assert 'Order of the Golden Fleece' in rs and 'The Reikland Reavers' in rs, rs
    # Standings compact on desktop (.hstand): names that fit on 1 line stay full; multi-word names that would wrap onto 2+ lines collapse to acronyms (OGF, TVLLCT)
    st_txt = page.inner_text('.hstand .stand-tbl')
    assert 'The Reikland Reavers' in st_txt and 'Supercalifragilistic' in st_txt and 'Bad Moon' in st_txt, st_txt
    # Fallback fonts differ by OS. Check that the full name is visible only if it fits one line.
    full_name = 'Order of the Golden Fleece'
    team = page.locator('.hstand .stand-tbl .tname-fit').filter(has_text=full_name)
    if full_name in st_txt:
        assert 'OGF' not in st_txt and team.get_attribute('title') is None
        assert team.evaluate("""el => {
            const span = el.querySelector('.tn-full'), box = el.closest('td').getBoundingClientRect();
            const rects = Array.from(span.getClientRects()).filter(r => r.width > 0);
            return rects.length === 1 && rects[0].left >= box.left - 1 && rects[0].right <= box.right + 1;
        }"""), st_txt
    else:
        assert 'OGF' in st_txt and team.get_attribute('title') == full_name, st_txt
    assert 'TVLLCT' in st_txt and 'The Very Long Legendary Championship Team of Great Glory' not in st_txt, st_txt
    titles = page.eval_on_selector_all('.hstand .stand-tbl .tname-fit.is-acr', 'es => es.map(e => e.getAttribute("title"))')
    assert 'The Very Long Legendary Championship Team of Great Glory' in titles, titles
    # Non-collapsed names should not carry redundant title attributes
    assert page.locator('.heronext .tname-fit:not(.is-acr)').first.get_attribute('title') is None
    # Full #standings table on desktop has ample width so Order of the Golden Fleece stays full there
    go(page, 'standings')
    full_st = page.inner_text('.stand-tbl')
    assert 'Order of the Golden Fleece' in full_st and 'The Reikland Reavers' in full_st, full_st
    go(page, 'home')

    # 3. Wide desktop (1800px): center stays full, narrow right sidebar Calendar & Your upcoming matches collapse to prevent wrapping/misalignment
    page.set_viewport_size({'width': 1800, 'height': 960}); page.wait_for_timeout(250)
    cal_edge = page.inner_text('#calSide .cal.edge')
    assert 'OGF' in cal_edge and 'TRR' in cal_edge and 'Order of the Golden Fleece' not in cal_edge and 'The Reikland Reavers' not in cal_edge, cal_edge
    smine = page.inner_text('#calSide .smine')
    assert 'OGF' in smine and 'TRR' in smine and 'Order of the Golden Fleece' not in smine, smine
    assert 'Order of the Golden Fleece' in page.inner_text('.heronext')

    # 4. Playoff bracket (#playoffs) & match page (#match-mplay) on desktop (1280px): fit cleanly so full names stay visible
    page.set_viewport_size({'width': 1280, 'height': 900}); page.wait_for_timeout(100)
    go(page, 'playoffs')
    br_txt = page.inner_text('.bracket')
    assert 'Order of the Golden Fleece' in br_txt and 'The Reikland Reavers' in br_txt and 'Supercalifragilistic' in br_txt and 'Bad Moon' in br_txt, br_txt
    go(page, 'match-mplay')
    leg_txt = page.inner_text('.mtl-leg')
    assert 'Order of the Golden Fleece' in leg_txt and 'The Reikland Reavers' in leg_txt, leg_txt

    # 5. Team page (#team-tlong) and Teams directory (#teams) ALWAYS keep the full team name!
    go(page, 'team-tlong')
    assert 'Order of the Golden Fleece' in page.locator('#app h1').text_content()
    go(page, 'teams')
    assert 'Order of the Golden Fleece' in page.inner_text('#app') and 'The Reikland Reavers' in page.inner_text('#app')

    # 6. Mobile (390px): zero horizontal overflow; acronyms activate ONLY in slots where full names clip/wrap/misalign
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(150)
    for h in ['home', 'fixtures', 'standings', 'playoffs', 'match-mplay', 'live-mlive']:
        go(page, h)
        assert page.evaluate('document.documentElement.scrollWidth') <= 391, f'{h} overflowed at 390px'
    go(page, 'home')
    # the longest name is shortened first; the second only if it still doesn't fit (here it does)
    hn = page.inner_text('.heronext'); assert 'OGF' in hn and ('TRR' in hn or 'The Reikland Reavers' in hn), hn
    assert page.eval_on_selector('.heronext', 'a=>a.scrollWidth<=a.clientWidth+1&&a.getBoundingClientRect().height<=44')
    assert page.locator('.heronext .tname-fit.is-acr').first.get_attribute('title') == 'Order of the Golden Fleece'
    assert 'OGF' in page.inner_text('.livebar') and 'TRR' in page.inner_text('.livebar'), page.inner_text('.livebar')
    assert 'OGF' in page.inner_text('.big.mhead.hres .mh .tnn') and 'TRR' in page.inner_text('.big.mhead.hres .ma .tnn'), page.inner_text('.big.mhead.hres')
    assert 'OGF' in page.inner_text('.rsres') and 'TRR' in page.inner_text('.rsres'), page.inner_text('.rsres')
    assert 'TVLLCT' in page.inner_text('.stand-tbl') and 'Bad Moon' in page.inner_text('.stand-tbl'), page.inner_text('.stand-tbl')
    go(page, 'playoffs')
    mob_br = page.inner_text('.bracket')
    assert 'OGF' in mob_br and 'TRR' in mob_br and 'Bad Moon' in mob_br and 'Supercalifragilistic' in mob_br, mob_br
    go(page, 'live-mlive')
    lv_hd = page.inner_text('.big.live')
    assert 'OGF' in lv_hd and 'TRR' in lv_hd, lv_hd
    assert page.evaluate('document.documentElement.scrollWidth') <= 391

    b.close()
print('ERRORS', errors)
assert not errors, errors
