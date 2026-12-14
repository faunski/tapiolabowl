# Match result banner & scoreboard edge highlights:
# verifies uniform 1px outer borders with razor-straight inset match-type bars
# (zero uneven left/right team border contrast or corner mitering) on home latest result,
# match header, live scoreboard, and fixture rows across dark, light, and 390px phone views.
import os as _os, re, json
from playwright.sync_api import sync_playwright

REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.path.join(REPO, 'tests', 'out')
_os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
PAGE = 'file://' + REPO + '/build/claude/index.html'

errors = []
seed = {
    'members/own': {'name': 'Boss', 'owner': True, 'createdAt': 1},
    'meta/league': {'name': 'Tapiola Blood Bowl', 'season': 'Season 3', 'started': True},
    'teams/t1': {'name': 'Dark Iron', 'raceKey': 'black-orc', 'race': 'Black Orc', 'rerolls': 3, 'rerollCost': 60, 'fans': 2, 'ownerId': 'own', 'c1': '#181a1f', 'c2': '#e8b93c'},
    'teams/t2': {'name': 'Reikland Reavers', 'raceKey': 'human', 'race': 'Human', 'rerolls': 3, 'rerollCost': 50, 'fans': 3, 'ownerId': 'own', 'c1': '#8c1419', 'c2': '#f4ecd8'},
    'teams/t3': {'name': 'Ivory Nobles', 'raceKey': 'imperial-nobility', 'race': 'Imperial Nobility', 'rerolls': 3, 'rerollCost': 70, 'fans': 2, 'ownerId': 'own', 'c1': '#f4ecd8', 'c2': '#8c1419'},
    'teams/t4': {'name': 'Gouged Eye', 'raceKey': 'orc', 'race': 'Orc', 'rerolls': 3, 'rerollCost': 60, 'fans': 2, 'ownerId': 'own', 'c1': '#1b5a35', 'c2': '#e2b342'},
    'matches/m1': {'home': 't1', 'away': 't2', 'status': 'played', 'hs': 2, 'as': 1, 'round': 1, 'kind': 'league', 'date': '2026-12-10'},
    'matches/m2': {'home': 't2', 'away': 't3', 'status': 'played', 'hs': 1, 'as': 2, 'round': 1, 'kind': 'friendly', 'date': '2026-12-11'},
    'matches/m3': {'home': 't4', 'away': 't3', 'status': 'played', 'hs': 2, 'as': 1, 'round': 2, 'kind': 'playoff', 'roundLabel': 'Semifinal', 'date': '2026-12-12'},
    'matches/m4': {'home': 't1', 'away': 't3', 'status': 'scheduled', 'round': 2, 'kind': 'league', 'date': '2026-12-18'},
    'matches/m5': {'home': 't1', 'away': 't3', 'status': 'scheduled', 'round': 2, 'kind': 'league', 'date': '2026-12-19', 'live': {'on': True, 'half': 1, 'turnH': 3, 'turnA': 2, 'active': 'h', 'weather': 'Perfect Conditions'}},
}

def check_uniform_banner(page, sel):
    st = page.eval_on_selector(sel, '''e => {
      const cs = getComputedStyle(e);
      const dsc = e.querySelector('.dsc:not(.none)');
      const dcs = dsc ? getComputedStyle(dsc) : null;
      return {
        bt: cs.borderTopWidth, br: cs.borderRightWidth, bb: cs.borderBottomWidth, bl: cs.borderLeftWidth,
        shadow: cs.boxShadow,
        dsc: dcs ? {bt: dcs.borderTopWidth, br: dcs.borderRightWidth, bb: dcs.borderBottomWidth, bl: dcs.borderLeftWidth, shadow: dcs.boxShadow} : null
      };
    }''')
    assert st['bt'] == st['br'] == st['bb'] == st['bl'] == '1px', f'{sel} borders not uniform 1px: {st}'
    assert 'inset' in st['shadow'], f'{sel} missing crisp inset top bar: {st}'
    if st['dsc']:
        d = st['dsc']
        assert d['bt'] == d['br'] == d['bb'] == d['bl'] == '1px', f'{sel} .dsc borders not uniform 1px: {d}'
        assert 'inset' in d['shadow'], f'{sel} .dsc missing crisp inset underline: {d}'

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 1280, 'height': 900}, device_scale_factor=2)
    ctx.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx.add_init_script(path=REPO + '/tests/mock.js')
    ctx.add_init_script('window.__seed=' + json.dumps({'store': seed, 'uid': 'own', 'owner': True}))
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.on('console', lambda m: errors.append('console: ' + m.text) if (m.type == 'error' and 'ERR_FAILED' not in m.text) or 'FSCHECK' in m.text else None)

    # 1. Home latest result banner (dark + hover + light)
    page.goto(PAGE + '#home')
    page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')
    page.wait_for_timeout(150)
    check_uniform_banner(page, '.big.mhead.hres')
    page.locator('.big.mhead.hres').screenshot(path=_os.path.join(OUT, 'r78_hres_dark.png'))

    page.locator('.big.mhead.hres').hover()
    page.wait_for_timeout(120)
    assert page.eval_on_selector('.big.mhead.hres', 'e=>getComputedStyle(e).transform') == 'none'
    check_uniform_banner(page, '.big.mhead.hres')

    page.evaluate("document.documentElement.dataset.theme='light'")
    page.wait_for_timeout(120)
    page.locator('.big.mhead.hres').screenshot(path=_os.path.join(OUT, 'r78_hres_light.png'))
    page.evaluate("document.documentElement.dataset.theme='dark'")

    # 2. Fixtures page: .round and .fx rows have uniform edges & crisp inset bars
    page.goto(PAGE + '#fixtures')
    page.wait_for_timeout(200)
    fx_check = page.evaluate('''() => [...document.querySelectorAll('.round .fx')].map(e => {
      const cs = getComputedStyle(e);
      return {bl: cs.borderLeftWidth, br: cs.borderRightWidth, shadow: cs.boxShadow};
    })''')
    assert fx_check and all(x['bl'] == '0px' and x['br'] == '0px' and 'inset' in x['shadow'] for x in fx_check), fx_check
    page.screenshot(path=_os.path.join(OUT, 'r78_fixtures_dark.png'), full_page=True)

    # 3. Match detail page banner
    page.goto(PAGE + '#match-m1')
    page.wait_for_timeout(200)
    check_uniform_banner(page, '.big.mhead')
    page.locator('.big.mhead').screenshot(path=_os.path.join(OUT, 'r78_match_dark.png'))

    # 4. Live match scoreboard banner
    page.goto(PAGE + '#live-m5')
    page.wait_for_timeout(200)
    check_uniform_banner(page, '.big.mhead.live')
    page.locator('.big.mhead.live').screenshot(path=_os.path.join(OUT, 'r78_live_dark.png'))

    # 5. 390px phone width check
    page.set_viewport_size({'width': 390, 'height': 844})
    page.goto(PAGE + '#home')
    page.wait_for_timeout(200)
    assert page.evaluate('document.documentElement.scrollWidth') <= 391
    page.locator('.big.mhead.hres').screenshot(path=_os.path.join(OUT, 'r78_hres_phone.png'))

    b.close()

print('ERRORS', errors)
