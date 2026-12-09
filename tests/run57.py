# Team & player motto font selector:
# 1. Motto dialog offers 14 diverse fantasy fonts with live preview and lazy-loaded Google Fonts links
# 2. "Written in Blood" (Nosifer) applies crimson lettering + SVG blood splatter background
# 3. Font choice persists on team banner, upcoming fixture wing, and Edit team dialog (with undo support)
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

def store(page, col):
    return page.evaluate("c=>Object.fromEntries([...window.__store.entries()].filter(([k])=>k.startsWith(c+'/')).map(([k,v])=>[k.slice(c.length+1),v]))", col)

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
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'Season 1', 'started': False})
    put(page, 'teams/khorne', {'name': 'Skullreavers', 'raceKey': 'khorne', 'race': 'Khorne', 'rerolls': 2, 'rerollCost': 60, 'fans': 2, 'ownerId': 'own', 'c1': '#8b0d12', 'c2': '#f5d26c'})
    put(page, 'teams/elves', {'name': 'Avelorn Gliders', 'raceKey': 'elven_union', 'race': 'Elven Union', 'rerolls': 2, 'rerollCost': 50, 'fans': 2, 'ownerId': 'own', 'c1': '#1f5fbf', 'c2': '#ffffff'})
    put(page, 'ledger/l1', {'teamId': 'khorne', 'amount': 100, 'note': 'Start', 'date': '2026-12-01', 'at': 1})
    put(page, 'ledger/l2', {'teamId': 'elves', 'amount': 100, 'note': 'Start', 'date': '2026-12-01', 'at': 1})
    put(page, 'matches/m1', {'kind': 'league', 'round': 1, 'date': '2026-12-15', 'home': 'khorne', 'away': 'elves', 'status': 'scheduled'})

    # 1. Open Team motto dialog on team page
    go(page, 'team-khorne')
    page.click('#app .teamhead .motto .mbtn')
    page.wait_for_selector('dialog[open] .mfgrid')

    opts = page.eval_on_selector_all('dialog[open] input[name=mottoFont]', 'es=>es.map(e=>e.value)')
    assert 10 <= len(opts) <= 15, f'Expected 10-15 fonts, got {len(opts)}: {opts}'
    assert 'script' in opts and 'blood' in opts and 'blackletter' in opts and 'orcish' in opts, opts

    # Verify Google Fonts link was injected
    glinks = page.evaluate('[...document.querySelectorAll("link[rel=stylesheet]")].map(l=>l.href).filter(h=>h.includes("fonts.googleapis.com"))')
    assert any('Nosifer' in h and 'UnifrakturMaguntia' in h and 'Metal+Mania' in h for h in glinks), glinks

    # Type motto & choose "Written in Blood"
    page.fill('dialog[open] input[name=motto]', 'Blood for the Blood God!')
    page.locator('dialog[open] label.mfopt:has(input[value=blood])').click()
    page.wait_for_timeout(80)

    pv = page.evaluate("""() => {
        const el = document.querySelector('#mfPrev');
        const cs = getComputedStyle(el);
        return { text: el.textContent, cls: el.className, ff: cs.fontFamily, bg: cs.backgroundImage };
    }""")
    assert pv['text'] == '“Blood for the Blood God!”', pv
    assert 'mf-blood' in pv['cls'] and 'Nosifer' in pv['ff'] and 'data:image/svg+xml' in pv['bg'], pv

    # Screenshot motto dialog in dark and light
    page.locator('dialog[open]').screenshot(path=OUT + '/motto52-dlg-dark.png')
    page.evaluate('document.documentElement.dataset.theme="light"'); page.wait_for_timeout(60)
    page.locator('dialog[open]').screenshot(path=OUT + '/motto52-dlg-light.png')
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(60)

    # Save motto + blood font
    page.click('#dsub'); page.wait_for_timeout(300)
    t_saved = store(page, 'teams')['khorne']
    assert t_saved['motto'] == 'Blood for the Blood God!' and t_saved['mottoFont'] == 'blood', t_saved

    # Verify banner rendering
    mq = page.evaluate("""() => {
        const el = document.querySelector('#app .teamhead .motto .mq');
        const cs = getComputedStyle(el);
        return { text: el.innerText, cls: el.className, ff: cs.fontFamily, bg: cs.backgroundImage };
    }""")
    assert mq['text'] == '“Blood for the Blood God!”' and 'mf-blood' in mq['cls'] and 'Nosifer' in mq['ff'] and 'data:image/svg+xml' in mq['bg'], mq

    # Banner screenshots: dark, light, 390px phone
    page.locator('#app .teamhead').screenshot(path=OUT + '/motto52-banner-dark.png')
    page.evaluate('document.documentElement.dataset.theme="light"'); page.wait_for_timeout(60)
    page.locator('#app .teamhead').screenshot(path=OUT + '/motto52-banner-light.png')
    page.set_viewport_size({'width': 390, 'height': 844})
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(80)
    assert page.evaluate('document.documentElement.scrollWidth') <= 390
    page.locator('#app .teamhead').screenshot(path=OUT + '/motto52-banner-390.png')

    # 2. Fixture wing also applies mf-blood
    page.set_viewport_size({'width': 1280, 'height': 900})
    go(page, 'fixtures')
    assert page.locator('#app .fxmotto.mf-blood').count() == 1, 'Expected fixture wing to use mf-blood'

    # 3. Edit team dialog also allows changing motto font & preserves it
    go(page, 'team-khorne')
    page.click('[data-act=editTeam]')
    page.wait_for_selector('dialog[open] select[name=mottoFont]')
    assert page.input_value('dialog[open] select[name=mottoFont]') == 'blood'
    page.locator('dialog[open]').screenshot(path=OUT + '/motto52-teamdlg-dark.png')
    page.select_option('dialog[open] select[name=mottoFont]', 'blackletter')
    page.click('#dsub'); page.wait_for_timeout(300)
    assert store(page, 'teams')['khorne']['mottoFont'] == 'blackletter'
    ff_bl = page.evaluate('getComputedStyle(document.querySelector("#app .teamhead .motto .mq")).fontFamily')
    assert 'UnifrakturMaguntia' in ff_bl, ff_bl

    # 4. Resetting back to Classic Script cleans up mottoFont key
    page.click('#app .teamhead .motto .mbtn'); page.wait_for_selector('dialog[open] .mfgrid')
    page.locator('dialog[open] label.mfopt:has(input[value=script])').click()
    page.click('#dsub'); page.wait_for_timeout(300)
    assert 'mottoFont' not in store(page, 'teams')['khorne'], store(page, 'teams')['khorne']
    # Undo restores blackletter
    page.click('#undoBtn'); page.wait_for_timeout(400)
    assert store(page, 'teams')['khorne']['mottoFont'] == 'blackletter'

    b.close()
print('ERRORS', errors)
assert not errors, errors
