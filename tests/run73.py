# Admin-only "Clear treasury log" button: visibility, permissions, keep-balance mode, full-clear-to-0 mode, match winnings & preBuf handling.
import os as _os
REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
import re, json
from playwright.sync_api import sync_playwright
PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []

def submit(page): page.click('#dsub'); page.wait_for_timeout(300)
def dlg(page): return page.evaluate('document.getElementById("dlg").open')
def go(page, h): page.goto(PAGE + '#' + h); page.wait_for_timeout(250)
def store(page, col):
    d = page.evaluate('Object.fromEntries([...window.__store.entries()])')
    return {k[len(col) + 1:]: v for k, v in d.items() if k.startswith(col + '/') and k.count('/') == col.count('/') + 1}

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
    put(page, 'members/own', {'name': 'Boss', 'owner': True, 'createdAt': 1})
    put(page, 'members/u2', {'name': 'Coach Two', 'createdAt': 2}); put(page, 'roles/u2', {'role': 'coach'})
    put(page, 'members/u_adm', {'name': 'Admin Kai', 'createdAt': 3}); put(page, 'roles/u_adm', {'role': 'admin'})
    put(page, 'league/main', {'name': 'Tapiola', 'season': 'S1', 'started': False})

    # Reds: 1000 - 85 - 50 + 60 (m1 winnings) - 50 (preBuf) = 875k
    now_ms = page.evaluate('Date.now()')
    put(page, 'teams/reds', {
        'name': 'Reds', 'raceKey': 'human', 'race': 'Human', 'rerollCost': 50, 'fans': 2, 'ownerId': 'u2',
        'ledgerCut': {'date': '2026-12-01', 'at': 5},
        'preBuf': {'bid': 'pb_1', 'amt': -50, 'at': now_ms + 60000, 'by': 'u2', 'pl': {'p2': {'amt': -50, 'name': 'Lineman', 'pos': 'Human Lineman'}}, 'st': {}}
    })
    put(page, 'teams/blues', {'name': 'Blues', 'raceKey': 'orc', 'race': 'Orc', 'rerollCost': 60, 'fans': 1})
    put(page, 'ledger/l1', {'teamId': 'reds', 'amount': 1000, 'note': 'Starting treasury', 'date': '2026-12-01', 'at': 1})
    put(page, 'ledger/l2', {'teamId': 'reds', 'amount': -85, 'note': 'Hired Griff', 'date': '2026-12-02', 'at': 2})
    put(page, 'ledger/l3', {'teamId': 'reds', 'amount': -50, 'note': 'Team re-roll', 'date': '2026-12-03', 'at': 3})
    put(page, 'ledger/b1', {'teamId': 'blues', 'amount': 400, 'note': 'Blues start', 'date': '2026-12-01', 'at': 1})
    put(page, 'matches/m1', {'kind': 'league', 'round': 1, 'home': 'reds', 'away': 'blues', 'status': 'played', 'hs': 2, 'as': 1, 'winH': 60, 'winA': 40, 'date': '2026-12-04', 'createdAt': 20})

    # 1. Coach owning the team cannot see Clear treasury log button (even though they see Consolidate)
    as_user(page, 'u2', False, 'games-reds')
    assert page.locator('[data-act=consolidate]').count() == 1
    assert page.locator('[data-act=clearLedger]').count() == 0

    # 2. Promoted admin sees Clear treasury log button on #games-reds
    as_user(page, 'u_adm', False, 'games-reds')
    assert page.locator('[data-act=clearLedger]').count() == 1

    # 3. Commissioner clears treasury log while keeping current balance (875k)
    as_user(page, 'own', True, 'games-reds')
    assert page.locator('[data-act=clearLedger]').count() == 1
    assert '875k' in page.text_content('#app h2:has-text("Treasury")')
    page.click('[data-act=clearLedger]'); page.wait_for_timeout(150)
    assert dlg(page)
    dtxt = page.inner_text('#dlgForm')
    assert 'Clear treasury log' in dtxt and '875k' in dtxt and '3 log entries' in dtxt and '1 match winning' in dtxt and 'pending team-building buffer' in dtxt, dtxt
    assert page.locator('#dlgForm [name="keep"]').is_checked()
    submit(page)
    assert not dlg(page)

    # Verify DB & UI after keep-balance clear
    reds_led = [e for e in store(page, 'ledger').values() if e['teamId'] == 'reds']
    assert len(reds_led) == 1 and reds_led[0]['amount'] == 875 and reds_led[0]['note'] == 'Treasury balance', reds_led
    # Blues' ledger untouched, match m1 untouched
    assert 'b1' in store(page, 'ledger') and 'm1' in store(page, 'matches')
    reds_t = store(page, 'teams')['reds']
    assert 'preBuf' not in reds_t and 'ledgerCut' not in reds_t
    assert reds_t.get('ledgerSince', {}).get('mids') == ['m1'], reds_t
    assert page.locator('#app table.ledger tbody tr').count() == 1
    assert '875k' in page.text_content('#app h2:has-text("Treasury")') and 'Treasury balance' in page.inner_text('#app')

    # 4. Mobile 390px check before full clear
    page.set_viewport_size({'width': 390, 'height': 800})
    page.wait_for_timeout(100)
    assert page.evaluate('document.documentElement.scrollWidth') <= 391

    # 5. Clear treasury log again with "Keep current treasury balance" UNCHECKED -> completely empty (0k)
    page.click('[data-act=clearLedger]'); page.wait_for_timeout(150)
    assert dlg(page)
    page.locator('#dlgForm [name="keep"]').click()
    assert not page.locator('#dlgForm [name="keep"]').is_checked()
    submit(page)
    assert not dlg(page)

    reds_led2 = [e for e in store(page, 'ledger').values() if e['teamId'] == 'reds']
    assert len(reds_led2) == 0, reds_led2
    assert store(page, 'teams')['reds'].get('ledgerSince', {}).get('mids') == ['m1']
    app_txt = page.inner_text('#app')
    assert 'No treasury entries.' in app_txt and '0k' in page.text_content('#app h2:has-text("Treasury")'), app_txt
    assert page.locator('[data-act=clearLedger]').count() == 0

    b.close()
print('ERRORS', errors)
assert not errors, errors
