# Post-game winnings styling, MVP 6-player hard cap, and editable match timeline for adding lore events:
# 1. Post-game Winnings has gold coin pile SVG, yellow/gold font color, and slightly larger (22px) text
# 2. Post-game MVP selector prevents choosing > 6 players (7th+ unchecked boxes disabled at 6/6, re-enabled on uncheck)
# 3. Played match timeline supports "Edit timeline" mode + clicking any turn badge or H1/H2 turn chip to add lore
#    at that exact chronological point in the timeline (and in Lore log), with Delete in edit mode and read-only view for non-coaches.
import os as _os
import re, json
REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.path.join(REPO, 'tests', 'out'); _os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
from playwright.sync_api import sync_playwright
PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []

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

def no_overflow(page, w=390):
    sw = page.evaluate('document.documentElement.scrollWidth')
    assert sw <= w, f'Horizontal overflow: {sw} > {w}'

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
    put(page, 'members/viewer', {'name': 'Spectator', 'createdAt': 2})
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'Season 1', 'started': True})

    put(page, 'teams/reds', {'name': 'Reikland Reavers', 'raceKey': 'human', 'race': 'Human', 'rerolls': 3, 'rerollCost': 50, 'fans': 3, 'ownerId': 'own', 'c1': '#aa2222', 'c2': '#ffffff'})
    put(page, 'teams/blues', {'name': 'Orcland Raiders', 'raceKey': 'orc', 'race': 'Orc', 'rerolls': 2, 'rerollCost': 60, 'fans': 2, 'ownerId': 'own', 'c1': '#1b5a35', 'c2': '#ffffff'})
    put(page, 'ledger/l1', {'teamId': 'reds', 'amount': 50, 'note': 'Start', 'date': '2026-12-01', 'at': 1})
    put(page, 'ledger/l2', {'teamId': 'blues', 'amount': 50, 'note': 'Start', 'date': '2026-12-01', 'at': 1})

    # 8 players on Reds so we can test the 6-player MVP cap thoroughly
    for i in range(8):
        put(page, f'players/r{i}', {
            'teamId': 'reds', 'ord': i, 'num': i + 1, 'name': f'Human {i+1}', 'pos': 'Blitzer' if i < 2 else 'Human Lineman',
            'posKey': 'Blitzer' if i < 2 else 'Human Lineman', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 50,
            'skills': 'Block' if i < 2 else '', 'status': 'active', 'adv': [], 'inj': []
        })
    put(page, 'players/b0', {'teamId': 'blues', 'ord': 0, 'num': 1, 'name': 'Varag', 'pos': 'Blitzer', 'posKey': 'Blitzer', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 85, 'skills': 'Block', 'status': 'active', 'adv': [], 'inj': []})

    # Match m1 in post-game phase with all 8 Red players participating
    put(page, 'matches/m1', {
        'kind': 'league', 'round': 1, 'date': '2026-12-08', 'home': 'reds', 'away': 'blues',
        'status': 'scheduled', 'phase': 'post', 'createdAt': 1,
        'pre': {'plH': [f'r{i}' for i in range(8)], 'plA': ['b0'], 'ffH': 5, 'ffA': 4},
        'live': {'on': False, 'half': 2, 'turnH': 8, 'turnA': 8, 'hs': 2, 'as': 1}
    })
    put(page, 'matches/m1/events/e1', {'t': 'td', 'team': 'h', 'pid': 'r0', 'half': 1, 'turn': 3, 'at': 100})

    # Match m2 already played with live timeline events across 1st and 2nd half
    put(page, 'matches/m2', {
        'kind': 'league', 'round': 1, 'date': '2026-12-05', 'home': 'reds', 'away': 'blues',
        'status': 'played', 'hs': 2, 'as': 1, 'hcas': 1, 'acas': 0, 'winH': 65, 'winA': 55,
        'post': {'done': True, 'at': 999}, 'createdAt': 2,
        'stats': {'r0': {'td': 2, 'cas': 1, 'mvp': 1}, 'b0': {'td': 1, 'mvp': 1}}
    })
    for eid, ev in [
        ('t1', {'t': 'kick', 'team': 'a', 'roll': 7, 'half': 1, 'turn': 0, 'at': 1000}),
        ('t2', {'t': 'td', 'team': 'h', 'pid': 'r0', 'half': 1, 'turn': 2, 'at': 2000}),
        ('t3', {'t': 'cas', 'team': 'h', 'pid': 'r0', 'vpid': 'b0', 'out': 'bh', 'spp': True, 'half': 1, 'turn': 6, 'at': 3000}),
        ('t4', {'t': 'td', 'team': 'a', 'pid': 'b0', 'half': 2, 'turn': 4, 'at': 4000}),
        ('t5', {'t': 'td', 'team': 'h', 'pid': 'r0', 'half': 2, 'turn': 8, 'at': 5000}),
    ]:
        put(page, 'matches/m2/events/' + eid, ev)

    # ---------- 1. Post-game Winnings (gold coin pile + yellow font + slightly larger) ----------
    go(page, 'post-m1')
    page.locator('.po-win').wait_for(state='visible', timeout=5000)
    assert page.locator('.po-win .po-win-amt b svg.coin').count() == 2
    for theme in ('dark', 'light'):
        page.evaluate(f'document.documentElement.dataset.theme="{theme}"'); page.wait_for_timeout(120)
        st_win = page.locator('.po-win .po-win-amt b').first.evaluate('el => { const cs = getComputedStyle(el); return {fs: parseFloat(cs.fontSize), color: cs.color}; }')
        assert st_win['fs'] >= 21, (theme, st_win)
        m_rgb = re.match(r'rgb\((\d+),\s*(\d+),\s*(\d+)\)', st_win['color'])
        assert m_rgb and int(m_rgb.group(1)) > int(m_rgb.group(3)) + 60, f'Expected golden/yellow winnings in {theme}, got {st_win}'

    # ---------- 2. Post-game MVP hard cap at 6 players ----------
    page.click('#mvpfold-h summary'); page.wait_for_timeout(150)
    assert '6/6 nominated' in page.inner_text('#mvpfold-h summary')
    # First 6 are checked & enabled; 7th and 8th (r6, r7) are unchecked & DISABLED
    for i in range(6):
        cb = page.locator(f'#mvpfold-h [data-nom=h][value=r{i}]')
        assert cb.is_checked() and not cb.is_disabled(), i
    for i in (6, 7):
        cb = page.locator(f'#mvpfold-h [data-nom=h][value=r{i}]')
        assert not cb.is_checked() and cb.is_disabled(), f'r{i} must be disabled at 6/6'
        assert 'mvp-cap' in (page.locator(f'#mvpfold-h .plr[data-pid=r{i}]').get_attribute('class') or '')

    # Unticking r5 drops to 5/6 and immediately re-enables r6 and r7
    page.uncheck('#mvpfold-h [data-nom=h][value=r5]'); page.wait_for_timeout(150)
    assert '5/6 nominated' in page.inner_text('#mvpfold-h summary')
    assert not page.locator('#mvpfold-h [data-nom=h][value=r6]').is_disabled()
    assert not page.locator('#mvpfold-h [data-nom=h][value=r7]').is_disabled()

    # Ticking r6 reaches 6/6 and re-disables r5 and r7
    page.check('#mvpfold-h [data-nom=h][value=r6]'); page.wait_for_timeout(150)
    assert '6/6 nominated' in page.inner_text('#mvpfold-h summary')
    assert page.locator('#mvpfold-h [data-nom=h][value=r5]').is_disabled()
    assert page.locator('#mvpfold-h [data-nom=h][value=r7]').is_disabled()

    # Screenshots of post-game (dark & light) showing gold winnings + disabled 7th/8th MVP rows
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(150)
    page.screenshot(path=OUT + '/po50-post-dark.png', full_page=True)
    page.evaluate('document.documentElement.dataset.theme="light"'); page.wait_for_timeout(150)
    page.screenshot(path=OUT + '/po50-post-light.png', full_page=True)

    # ---------- 3. Match timeline editing & adding lore by clicking turns ----------
    go(page, 'match-m2')
    page.locator('#app .mtimeline').wait_for(state='visible', timeout=5000)
    assert page.locator('#app .mtimeline [data-act=tlEdit]').count() == 1
    assert page.locator('#app .mtimeline .mtl-edbar').count() == 0

    # A) Click an existing turn badge directly (H1 T2) -> opens lore dialog pre-set to Half 1, Turn 2
    page.locator('#app .mtimeline .mtl-row .mtl-turn[data-h="1"][data-t="2"]').first.click(); page.wait_for_timeout(150)
    assert page.evaluate('document.getElementById("dlg").open') is True
    assert page.locator('#dlgForm [name="half"]').input_value() == '1'
    assert page.locator('#dlgForm [name="turn"]').input_value() == '2'
    page.locator('#dlgForm [name="text"]').fill('Crowd erupted as Human 1 danced into the end zone!')
    page.click('#dsub'); page.wait_for_timeout(300)
    assert page.evaluate('document.getElementById("dlg").open') is False

    # Verify lore appears on timeline right after H1 T2 (and before H1 T6 Casualty) AND in Lore log
    tl_rows = page.locator('#app .mtimeline .mtl-row').all_inner_texts()
    idx_td1 = next(i for i, r in enumerate(tl_rows) if 'Touchdown' in r and '1–0' in r)
    idx_l1 = next(i for i, r in enumerate(tl_rows) if 'Crowd erupted' in r)
    idx_cas = next(i for i, r in enumerate(tl_rows) if 'Casualty' in r)
    assert idx_td1 < idx_l1 < idx_cas, tl_rows
    assert 'Crowd erupted' in page.inner_text('#app .lore')

    # B) Toggle "Edit timeline" -> shows 1st Half / 2nd Half turn picker bar; click H1 T4 (a turn with no events!)
    page.click('#app .mtimeline [data-act=tlEdit]'); page.wait_for_timeout(150)
    assert page.locator('#app .mtimeline .mtl-edbar').is_visible()
    page.locator('#app .mtimeline .mtl-edbar .mtl-chip[data-h="1"][data-t="4"]').click(); page.wait_for_timeout(150)
    assert page.locator('#dlgForm [name="half"]').input_value() == '1'
    assert page.locator('#dlgForm [name="turn"]').input_value() == '4'
    page.locator('#dlgForm [name="text"]').fill('A rogue squig sprinted across midfield on Turn 4.')
    page.click('#dsub'); page.wait_for_timeout(300)

    # Verify T4 lore landed chronologically BETWEEN T2 lore and T6 Casualty!
    tl_rows2 = page.locator('#app .mtimeline .mtl-row').all_inner_texts()
    idx_l1 = next(i for i, r in enumerate(tl_rows2) if 'Crowd erupted' in r)
    idx_l2 = next(i for i, r in enumerate(tl_rows2) if 'rogue squig' in r)
    idx_cas = next(i for i, r in enumerate(tl_rows2) if 'Casualty' in r)
    assert idx_l1 < idx_l2 < idx_cas, tl_rows2

    # Screenshots of timeline in edit mode (dark, light, 390px phone)
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(150)
    page.locator('#app .mtimeline').screenshot(path=OUT + '/tl50-edit-dark.png')
    page.evaluate('document.documentElement.dataset.theme="light"'); page.wait_for_timeout(150)
    page.locator('#app .mtimeline').screenshot(path=OUT + '/tl50-edit-light.png')
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(200)
    no_overflow(page, 390)
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(150)
    page.locator('#app .mtimeline').screenshot(path=OUT + '/tl50-edit-390.png')

    # Delete the T4 lore entry from inside edit mode
    page.set_viewport_size({'width': 1280, 'height': 900}); page.wait_for_timeout(150)
    page.locator('#app .mtimeline .mtl-row.is-lore', has_text='rogue squig').locator('[data-act=loreDel]').click()
    page.wait_for_timeout(150); page.click('#dsub'); page.wait_for_timeout(300)
    assert 'rogue squig' not in page.inner_text('#app .mtimeline')
    assert 'Crowd erupted' in page.inner_text('#app .mtimeline')

    # Non-coach viewer sees lore on timeline, cannot edit or click turns
    as_user(page, 'viewer', False, 'match-m2')
    page.locator('#app .mtimeline').wait_for(state='visible', timeout=5000)
    assert 'Crowd erupted' in page.inner_text('#app .mtimeline')
    assert page.locator('#app .mtimeline [data-act=tlEdit]').count() == 0
    assert page.locator('#app .mtimeline button.mtl-turn').count() == 0

    b.close()

print('ERRORS', errors)
assert not errors, errors
