# Blood Bowl icon replacements & missing ICO.flag fix:
# 1. Static verification: every literal hico/tileHtml/ICO.<key> exists in ICO (incl. 'flag'), and
#    selected replacements + untouched icons match user choices.
# 2. Runtime DOM & visual verification across #fixtures, #stats, #league, #team-reds, #skills,
#    and #live-m1 in dark, light, and 390px mobile viewports.
import os as _os
import re, json
REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.path.join(REPO, 'tests', 'out'); _os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
from playwright.sync_api import sync_playwright
PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []

# ---------- 1. Static verification against modular src/js/*.js ----------
_js_dir = _os.path.join(REPO, 'src', 'js')
SRC = '\n'.join(open(_os.path.join(_js_dir, fn), encoding='utf-8').read() for fn in sorted(_os.listdir(_js_dir)) if fn.endswith('.js'))

m_ico = re.search(r'const ICO=\{(.*?)\n\};', SRC, re.S)
assert m_ico, 'Could not find const ICO in src/js/'
ico_block = m_ico.group(1)
ico_keys = set(re.findall(r'^\s*([a-zA-Z0-9_]+)\s*:', ico_block, re.M))

used_hico = re.findall(r"\bhico\(\s*'([a-zA-Z0-9_]+)'", SRC)
missing_hico = [k for k in used_hico if k not in ico_keys]
assert not missing_hico, f'Missing ICO keys from hico: {missing_hico}'

def _extract_tile_keys(s):
    keys = []
    i = 0
    while (p := s.find('tileHtml(', i)) != -1:
        if p > 0 and (s[p - 1].isalnum() or s[p - 1] == '_'):
            i = p + 9; continue
        j = p + 9
        depth, arg, buf, q = 1, 0, [], None
        while j < len(s) and depth > 0:
            ch = s[j]
            if q:
                buf.append(ch)
                if ch == '\\':
                    j += 1
                    if j < len(s): buf.append(s[j])
                elif ch == q:
                    q = None
            else:
                if ch in ("'", '"', '`'):
                    q = ch; buf.append(ch)
                elif ch in '({[':
                    depth += 1; buf.append(ch)
                elif ch in ')}]':
                    depth -= 1
                    if depth == 0:
                        if arg == 2: keys.append(''.join(buf).strip())
                        break
                    buf.append(ch)
                elif ch == ',' and depth == 1:
                    if arg == 2: keys.append(''.join(buf).strip())
                    arg += 1; buf = []
                else:
                    buf.append(ch)
            j += 1
        i = j
    return [k.strip("'") for k in keys if re.fullmatch(r"'[a-zA-Z0-9_]+'", k)]

used_tile = _extract_tile_keys(SRC)
assert len(used_tile) >= 20, len(used_tile)
missing_tile = [k for k in used_tile if k not in ico_keys]
assert not missing_tile, f'Missing ICO keys from tileHtml: {missing_tile}'

for k in re.findall(r'\bICO\.([a-zA-Z0-9_]+)\b', SRC):
    assert k in ico_keys, f'Missing ICO.{k}'

assert 'flag' in ico_keys

# Spot-check expected kept vs updated SVG snippets in source
assert "swords:ico('<path d=\"M7.1 15.1 17.2 5" in ico_block
assert "helmet:ico('<path d=\"M7.2 11.4a4.8" in ico_block
assert "clock:ico('<path d=\"M6.5 3.5h11" in ico_block, 'ICO.clock must remain untouched'
assert "int:ico('<path d=\"M3 12h10.5" in ico_block, 'ICO.int must remain untouched'

m_ev = re.search(r'const EV_ICON=\{(.*?)\};', SRC, re.S)
assert m_ev, 'Could not find EV_ICON'
ev_block = m_ev.group(1)
assert "surf:'<path d=\"M3 12h12" in ev_block, 'EV_ICON.surf must remain untouched'
assert "int:'<path d=\"M3 12h10.5" in ev_block, 'EV_ICON.int must remain untouched'
assert "sent:'<rect x=\"6\" y=\"3.5\" width=\"12\" height=\"17\"" in ev_block, 'EV_ICON.sent must remain untouched'
assert "ttm:'<path d=\"M3.5 19c2-6" in ev_block
assert "foul:'<g transform=\"rotate(-14 12 11)\"" in ev_block
assert "prayer:'<path d=\"M12 2v2" in ev_block
assert "to:'<path d=\"M17.5 4.5" in ev_block
assert "cp:'<ellipse cx=\"6.2\" cy=\"17.8\"" in ev_block
assert "inj:'<rect x=\"2.8\" y=\"8.2\"" in ev_block

def go(page, h):
    page.goto(PAGE + '#' + h)
    page.wait_for_timeout(250)

def as_user(page, uid, owner, h='home'):
    st = page.evaluate('window.__store?Object.fromEntries(window.__store.entries()):{}')
    page.add_init_script('window.__seed=' + json.dumps({'store': st, 'uid': uid, 'owner': owner}))
    page.goto(PAGE + '#' + h)
    page.reload()
    page.wait_for_timeout(350)
    page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')

def put(page, path, obj):
    page.evaluate("([p,o])=>window.claude.use('db').then(db=>db.doc(p).set(o))", [path, obj])
    page.wait_for_timeout(20)

def assert_svg_ok(page, sel, must_contain=()):
    loc = page.locator(sel)
    # Statistics tiles keep the SVG in the DOM but hide it in the compact ticker.
    loc.first.wait_for(state='attached', timeout=5000)
    assert loc.count() >= 1, f'No element matching {sel}'
    for i in range(min(loc.count(), 4)):
        box = loc.nth(i).bounding_box()
        if loc.nth(i).evaluate("e=>!!e.closest('.hero.ticker .tico')"):
            assert box is None and loc.nth(i).evaluate("e=>e.closest('.tico') && getComputedStyle(e.closest('.tico')).display==='none'")
        else:
            assert box and box['width'] > 8 and box['height'] > 8, (sel, i, box)
    html = loc.first.inner_html()
    for frag in must_contain:
        assert frag in html, (sel, frag, html)

def btns_ok_390(page):
    sw = page.evaluate('document.documentElement.scrollWidth')
    assert sw <= 390, f'Horizontal overflow at 390px: {sw}'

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
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'Season 1', 'started': True})

    put(page, 'teams/reds', {
        'name': 'Reikland Reavers', 'raceKey': 'human', 'race': 'Human',
        'rerolls': 3, 'rerollCost': 50, 'fans': 3, 'apothecary': True,
        'inducements': [{'id': 'ind1', 'name': 'Bribe', 'cost': 100, 'qty': 1, 'src': 'petty', 'mid': 'm2'}],
        'ownerId': 'own', 'c1': '#aa2222', 'c2': '#ffffff'
    })
    put(page, 'teams/blues', {
        'name': 'Orcland Raiders', 'raceKey': 'orc', 'race': 'Orc',
        'rerolls': 2, 'rerollCost': 60, 'fans': 2, 'apothecary': False,
        'ownerId': 'own', 'c1': '#2233aa', 'c2': '#ffffff'
    })
    put(page, 'ledger/l1', {'teamId': 'reds', 'amount': 80, 'note': 'Start', 'date': '2026-12-01', 'at': 1})
    put(page, 'ledger/l2', {'teamId': 'blues', 'amount': 70, 'note': 'Start', 'date': '2026-12-01', 'at': 1})

    put(page, 'players/r1', {'teamId': 'reds', 'ord': 0, 'num': 1, 'name': 'Griff', 'pos': 'Blitzer', 'posKey': 'Blitzer', 'ma': 7, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 85, 'skills': 'Block', 'status': 'active', 'adv': [], 'inj': []})
    put(page, 'players/r2', {'teamId': 'reds', 'ord': 1, 'num': 2, 'name': 'Helmut', 'pos': 'Thrower', 'posKey': 'Thrower', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 2, 'av': 9, 'cost': 80, 'skills': 'Pass, Sure Hands', 'status': 'active', 'adv': [], 'inj': []})
    put(page, 'players/b1', {'teamId': 'blues', 'ord': 0, 'num': 1, 'name': 'Varag', 'pos': 'Big Un Blocker', 'posKey': 'Big Un Blocker', 'ma': 5, 'st': 4, 'ag': 4, 'pa': 6, 'av': 10, 'cost': 95, 'skills': 'Mighty Blow', 'status': 'active', 'adv': [], 'inj': []})
    put(page, 'players/b2', {'teamId': 'blues', 'ord': 1, 'num': 2, 'name': 'Skarsnik', 'pos': 'Goblin', 'posKey': 'Goblin', 'ma': 6, 'st': 2, 'ag': 3, 'pa': 4, 'av': 8, 'cost': 40, 'skills': 'Dodge, Stunty', 'status': 'active', 'adv': [], 'inj': []})

    # Played match with weather, stadium, passes & injury so #stats renders flag/whistle/scales/bandage/pass/swords
    put(page, 'matches/m1', {
        'kind': 'league', 'round': 1, 'date': '2026-12-03', 'home': 'reds', 'away': 'blues',
        'status': 'played', 'tdH': 2, 'tdA': 1, 'casH': 2, 'casA': 1,
        'weather': 'Nice', 'stadium': 'Astrogranite',
        'stats': {
            'r1': {'td': 2, 'cas': 2, 'mvp': 1},
            'r2': {'cp': 2},
            'b1': {'td': 1, 'cas': 1, 'mvp': 1},
        },
        'mvpH': 'r1', 'mvpA': 'b1', 'createdAt': 10
    })

    # Active live match for #fixtures and #live-m2
    put(page, 'matches/m2', {
        'kind': 'league', 'round': 2, 'date': '2026-12-08', 'home': 'reds', 'away': 'blues',
        'status': 'scheduled', 'createdAt': 20,
        'live': {'on': True, 'half': 1, 'turnH': 2, 'turnA': 1, 'active': 'h', 'rrH': 3, 'rrA': 2, 'bribeH': 1, 'bribeA': 0, 'apoUsedH': False, 'apoUsedA': False, 'ko': True, 'weather': 'Nice', 'stadium': 'Turf', 'startedAt': 100}
    })
    put(page, 'matches/m2/events/e1', {'t': 'cp', 'team': 'h', 'pid': 'r2', 'turn': 1, 'half': 1, 'at': 101})
    put(page, 'matches/m2/events/e2', {'t': 'ttm', 'team': 'a', 'pid': 'b1', 'tpid': 'b2', 'land': True, 'turn': 1, 'half': 1, 'at': 102})
    put(page, 'matches/m2/events/e3', {'t': 'foul', 'team': 'a', 'pid': 'b2', 'vpid': 'r1', 'turn': 1, 'half': 1, 'at': 103})
    put(page, 'matches/m2/events/e4', {'t': 'prayer', 'team': 'h', 'name': 'Double Skulls', 'turn': 2, 'half': 1, 'at': 104})

    # ---------- 2. Verify #fixtures (swords, scroll) & #news (hico scroll) ----------
    go(page, 'fixtures')
    assert_svg_ok(page, '[data-ico="swords"] svg', ('M7.1 15.1', 'circle'))
    assert_svg_ok(page, '[data-act="genSched"] svg', ('rx="1.75"',))
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(200)
    page.screenshot(path=OUT + '/ico48-fixtures-dark.png', full_page=True)
    page.evaluate('document.documentElement.dataset.theme="light"'); page.wait_for_timeout(200)
    page.screenshot(path=OUT + '/ico48-fixtures-light.png', full_page=True)
    go(page, 'news')
    assert_svg_ok(page, '[data-ico="scroll"] svg', ('rx="1.75"',))

    # ---------- 3. Verify #stats (ball + whistle, scales, bandage) & #leaders (pass) ----------
    go(page, 'stats')
    assert_svg_ok(page, '[data-ico="ball"] svg', ('ellipse', 'rotate(-32 12 12)', 'm9.4 13.6'))
    assert_svg_ok(page, '[data-ico="scales"] svg', ('M12 4v16',))
    assert_svg_ok(page, '[data-ico="whistle"] svg', ('8.8 10.5',))
    assert_svg_ok(page, '[data-ico="bandage"] svg', ('width="18.4"',))
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(200)
    page.screenshot(path=OUT + '/ico48-stats-dark.png', full_page=True)
    go(page, 'leaders')
    assert_svg_ok(page, '[data-ico="pass"] svg', ('cx="6.2"',))

    # ---------- 4. Verify #league (staff) & #team-reds (helmet, potion, scales) ----------
    go(page, 'league')
    assert_svg_ok(page, '[data-ico="staff"] svg', ('M8 9.4l2.4 2.4',))
    go(page, 'team-reds')
    assert_svg_ok(page, '[data-ico="helmet"] svg', ('M7.2 11.4',))
    assert_svg_ok(page, '[data-ico="potion"] svg', ('M9.5 6.5',))
    assert_svg_ok(page, '[data-ico="scales"] svg', ('M12 4v16',))

    # ---------- 5. Verify #skills (D, S, M, P, T category icons) ----------
    go(page, 'skills')
    assert page.locator('#app .gsk .ski').count() >= 50
    all_ski = page.evaluate('()=>[...document.querySelectorAll("#app .gsk .ski")].map(e=>e.innerHTML).join("\\n")')
    for marker in ('width="3" height="10"', 'cx="14" cy="10"', 'M6.5 20.5c-2.5-4.5', 'M19.5 4.5 13 14.5', 'M12 3l2.6 6.4'):
        assert marker in all_ski, f'Missing SK_ICON marker in #skills: {marker}'
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(200)
    page.screenshot(path=OUT + '/ico48-skills-dark.png', full_page=True)

    # ---------- 6. Verify #live-m2 EV_ICON buttons & feed + 390px phone ----------
    go(page, 'live-m2')
    for k, frag in [
        ('cp', 'cx="6.2"'),
        ('int', 'M3 12h10.5'),       # kept
        ('ttm', 'M3.5 19c2-6'),
        ('foul', 'rotate(-14 12 11)'),
        ('sent', 'M10 9l4 6'),       # kept
        ('surf', 'M19 5c1.5 2'),     # kept
    ]:
        panel = '.lv-opp' if k == 'int' else '.lv'
        assert_svg_ok(page, f'#app {panel} [data-act=ev][data-k={k}] .evi', (frag,))
    assert page.locator('#app .lv [data-act=ev][data-k=prayer]').count() == 0
    assert_svg_ok(page, '#app .lv .tobtn .evi', ('M17.5 4.5',))
    assert_svg_ok(page, '#app .lv [data-act=ev][data-k=inj] .evi', ('width="18.4"',))

    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(200)
    page.screenshot(path=OUT + '/ico48-live-dark.png', full_page=True)
    page.evaluate('document.documentElement.dataset.theme="light"'); page.wait_for_timeout(200)
    page.screenshot(path=OUT + '/ico48-live-light.png', full_page=True)

    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(250)
    btns_ok_390(page)
    assert_svg_ok(page, '#app .lv:visible [data-act=ev][data-k=cp] .evi', ('cx="6.2"',))
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(200)
    page.screenshot(path=OUT + '/ico48-live-390.png')

    b.close()

print('ERRORS', errors)
assert not errors, errors
