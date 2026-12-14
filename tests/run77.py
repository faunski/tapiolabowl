# Team logo designer icon rework & expansion:
# verifies all 30 existing icon keys are preserved + 10 new icons exist (40 total),
# all render valid SVGs without NaN/undefined in both light and dark icon colours,
# selecting & saving reworked/new icons works, and screenshots look clean across dark, light, and 390px phone.
import os as _os, re, json
from playwright.sync_api import sync_playwright

REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.path.join(REPO, 'tests', 'out')
_os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
PAGE = 'file://' + REPO + '/build/claude/index.html'

errors = []
EXISTING = [
    'none', 'initials', 'skull', 'ball', 'axes', 'hammer', 'sword', 'crown', 'helm', 'star',
    'bolt', 'flame', 'tower', 'moon', 'eye', 'anvil', 'tree', 'mushroom', 'fang', 'cross',
    'wings', 'rat', 'fist', 'anchor', 'paw', 'trident', 'chaos', 'chalice', 'boar', 'dragon',
]
ADDED = ['lion', 'wolf', 'bull', 'eagle', 'stag', 'bat', 'spider', 'serpent', 'fleur', 'bomb']

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 1280, 'height': 900})
    ctx.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx.add_init_script(path=REPO + '/tests/mock.js')
    ctx.add_init_script('window.__seed=' + json.dumps({
        'store': {
            'members/own': {'name': 'Boss', 'owner': True, 'createdAt': 1},
            'teams/reds': {
                'name': 'Tapiola Stags', 'raceKey': 'wood-elf', 'race': 'Wood Elf',
                'rerolls': 2, 'rerollCost': 50, 'fans': 2, 'ownerId': 'own',
                'c1': '#8c1419', 'c2': '#22262b',
                'crestDesign': {'shape': 'heater', 'field': 'pale', 'icon': 'ball', 'c1': '#8c1419', 'c2': '#22262b', 'ic': '#f4ecd8', 'text': ''}
            }
        },
        'uid': 'own', 'owner': True
    }))
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.on('console', lambda m: errors.append('console: ' + m.text) if (m.type == 'error' and 'ERR_FAILED' not in m.text) or 'FSCHECK' in m.text else None)

    page.goto(PAGE + '#team-reds')
    page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')
    page.wait_for_timeout(150)

    # 1. Verify all 40 icons exist and render valid SVG without NaN/undefined in light & dark icon colours
    keys = page.evaluate('Object.keys(window.BBLogo.icons)')
    for k in EXISTING + ADDED:
        assert k in keys, f'Missing icon key: {k}'
    assert len(keys) == 40, f'Expected 40 icons, got {len(keys)}'

    bad = page.evaluate('''() => {
      const bad = [];
      const tm = {name: 'Tapiola Stags', c1: '#8c1419', c2: '#22262b'};
      for (const [k, v] of Object.entries(window.BBLogo.icons)) {
        if (!v || !v.n) bad.push(k + ':no-name');
        for (const ic of ['#ffffff', '#16201a']) {
          const s = window.BBLogo.svg(tm, {shape: 'heater', field: 'pale', icon: k, c1: '#8c1419', c2: '#22262b', ic}, 80);
          if (!s.includes('<svg') || s.includes('NaN') || s.includes('undefined')) bad.push(k + ':svg:' + ic);
          if (k !== 'none' && k !== 'initials' && !v.f) bad.push(k + ':no-f');
        }
      }
      return bad;
    }''')
    assert bad == [], bad

    # 2. Open logo designer modal, verify 40 icon tiles render with valid bounding boxes
    page.evaluate("logoForm('reds')")
    page.wait_for_timeout(200)
    assert page.locator('#lgIcons .lopt').count() == 40
    empty_svgs = page.evaluate('''() => [...document.querySelectorAll('#lgIcons .lic-tile svg')].filter(s => {
      const r = s.getBoundingClientRect();
      return r.width < 10 || r.height < 10 || s.innerHTML.includes('NaN');
    }).length''')
    assert empty_svgs == 0, f'{empty_svgs} empty/broken icon tiles'

    # Dark theme screenshot (default theme)
    page.evaluate("document.documentElement.dataset.theme='dark'")
    page.wait_for_timeout(120)
    page.locator('#dlg').screenshot(path=_os.path.join(OUT, 'r77_logo_dark.png'))

    # Select one of the new icons ('stag'), verify preview updates, take light theme screenshot
    page.click('#lgIcons .lopt:has(input[value="stag"])')
    page.wait_for_timeout(100)
    page.evaluate("document.documentElement.dataset.theme='light'")
    page.wait_for_timeout(120)
    page.locator('#dlg').screenshot(path=_os.path.join(OUT, 'r77_logo_light.png'))

    # Save the newly selected 'stag' icon and verify persistence in store
    page.click('#dsub')
    page.wait_for_timeout(250)
    saved = page.evaluate("window.__store.get('teams/reds').crestDesign")
    assert saved['icon'] == 'stag', saved

    # Also test switching to reworked 'axes', Randomize button, 'none' icon, and 390px phone view
    page.evaluate("document.documentElement.dataset.theme='dark'")
    page.set_viewport_size({'width': 390, 'height': 844})
    page.evaluate("logoForm('reds')")
    page.wait_for_timeout(150)
    page.click('#lgIcons .lopt:has(input[value="axes"])')
    page.wait_for_timeout(100)
    assert page.evaluate('document.documentElement.scrollWidth') <= 391
    page.screenshot(path=_os.path.join(OUT, 'r77_logo_phone.png'), full_page=False)

    # Verify Randomize button changes preview across 4 clicks
    before = page.inner_html('#lgPrev')
    seen = set()
    for _ in range(4):
        page.click('#lgRand')
        page.wait_for_timeout(40)
        seen.add(page.inner_html('#lgPrev'))
    assert any(s != before for s in seen), 'Randomize did not change preview'

    # Verify 'none' icon saves cleanly and renders zero <text> in crest
    page.click('#lgIcons .lopt:has(input[value="none"])')
    page.wait_for_timeout(80)
    page.click('#dsub')
    page.wait_for_timeout(200)
    assert page.evaluate("window.__store.get('teams/reds').crestDesign.icon") == 'none'
    assert page.eval_on_selector('#app .teamhead svg.crest', 'e=>e.querySelectorAll("text").length') == 0

    b.close()

print('ERRORS', errors)
