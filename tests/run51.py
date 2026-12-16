# Admin-only Treasury entry button, pre-league buffered treasury log (flush on leave or inactivity, cancellation), and fresh treasury log on league start.
import os as _os
REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.path.join(REPO, 'tests', 'out'); _os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
import re, json
from playwright.sync_api import sync_playwright
PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []

def fill(page, values):
    for name, val in values.items():
        loc = page.locator(f'#dlgForm [name="{name}"]'); t = loc.get_attribute('type'); tag = loc.evaluate('e=>e.tagName')
        if t == 'checkbox':
            if bool(val) != loc.is_checked(): loc.click()
        elif tag == 'SELECT': loc.select_option(val)
        else: loc.fill(str(val))
def submit(page): page.click('#dsub'); page.wait_for_timeout(300)
def dlg(page): return page.evaluate('document.getElementById("dlg").open')
def text(page): return page.inner_text('#app')
def toast(page): return page.inner_text('#toast')
def go(page, h): page.goto(PAGE + '#' + h); page.wait_for_timeout(250)
def store(page, col):
    d = page.evaluate('Object.fromEntries([...window.__store.entries()])')
    return {k[len(col) + 1:]: v for k, v in d.items() if k.startswith(col + '/') and k.count('/') == col.count('/') + 1}
def as_user(page, uid, owner, h='home', viewonly=False):
    st = page.evaluate('window.__store?Object.fromEntries(window.__store.entries()):{}')
    page.add_init_script('window.__seed=' + json.dumps({'store': st, 'uid': uid, 'owner': owner, 'viewonly': viewonly}))
    page.goto(PAGE + '#' + h); page.reload(); page.wait_for_timeout(400); page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')
def put(page, path, obj): page.evaluate("([p,o])=>window.claude.use('db').then(db=>db.doc(p).set(o))", [path, obj]); page.wait_for_timeout(30)
def treasury(page, tid):
    led = store(page, 'ledger'); t = store(page, 'teams').get(tid) or {}; pb = t.get('preBuf') or {}
    pb_amt = 0 if (pb.get('bid') and pb.get('bid') in led) else int(pb.get('amt') or 0)
    return sum(e['amount'] for e in led.values() if e['teamId'] == tid) + pb_amt
def tiles(page): return page.eval_on_selector_all('#app .tile .v', 'es=>es.map(e=>e.innerText.replace(/\\n/g,""))')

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
    put(page, 'league/main', {'name': 'Tapiola', 'season': 'Season 1', 'started': False})
    put(page, 'teams/reds', {'name': 'Reikland Reavers', 'raceKey': 'human', 'race': 'Human', 'rerolls': 0, 'rerollCost': 50, 'fans': 1, 'ownerId': 'u2', 'c1': '#aa2222', 'c2': '#ffffff'})
    put(page, 'teams/blues', {'name': 'Orcland Raiders', 'raceKey': 'orc', 'race': 'Orc', 'rerolls': 0, 'rerollCost': 60, 'fans': 1, 'ownerId': 'own', 'c1': '#2233aa', 'c2': '#ffffff'})
    put(page, 'ledger/start-reds', {'teamId': 'reds', 'amount': 1000, 'note': 'Starting treasury', 'date': '2026-12-01', 'at': 1})
    put(page, 'ledger/start-blues', {'teamId': 'blues', 'amount': 1000, 'note': 'Starting treasury', 'date': '2026-12-01', 'at': 1})

    # ---------- 1. Treasury entry button is admin-only
    as_user(page, 'v1', False, 'team-reds', viewonly=True)
    assert page.locator('[data-act=addLedger]').count() == 0
    go(page, 'games-reds'); assert page.locator('[data-act=addLedger]').count() == 0 and 'Treasury entry' not in text(page)

    as_user(page, 'u2', False, 'team-reds')
    assert page.locator('[data-act=addPlayer]').count() == 1 and page.locator('[data-act=addLedger]').count() == 0
    for theme in ['light', 'dark']:
        page.evaluate(f'document.documentElement.dataset.theme="{theme}"'); page.wait_for_timeout(60)
        page.screenshot(path=OUT + f'/r51-team-coach-{theme}.png', full_page=True)
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(100)
    assert page.evaluate('document.documentElement.scrollWidth') <= 391
    page.screenshot(path=OUT + '/r51-team-coach-390.png', full_page=True)
    page.set_viewport_size({'width': 1280, 'height': 900}); page.wait_for_timeout(100)

    go(page, 'roster-reds'); assert page.locator('[data-act=addLedger]').count() == 0
    go(page, 'games-reds'); assert page.locator('[data-act=addLedger]').count() == 0 and 'Treasury entry' not in text(page)
    # programmatic click by non-admin coach is refused
    opened = page.evaluate("(()=>{const b=document.createElement('button');b.dataset.act='addLedger';b.dataset.id='reds';document.body.appendChild(b);b.click();b.remove();return document.getElementById('dlg').open})()")
    assert opened is False and 'Only the commissioner or an admin' in toast(page)

    as_user(page, 'own', True, 'team-reds')
    assert page.locator('[data-act=addLedger]').count() == 1
    go(page, 'games-reds'); assert page.locator('[data-act=addLedger]').count() == 1 and 'Treasury entry' in text(page)

    # ---------- 2. Pre-league team building buffers changes and cancels out opposite actions
    as_user(page, 'u2', False, 'team-reds')
    page.click('[data-act=staff][data-k=rerolls][data-d="1"]'); page.wait_for_timeout(200)
    page.click('[data-act=staff][data-k=rerolls][data-d="1"]'); page.wait_for_timeout(200)
    page.click('[data-act=staff][data-k=rerolls][data-d="-1"]'); page.wait_for_timeout(200)
    page.click('[data-act=apoToggle]'); page.wait_for_timeout(200)
    page.click('[data-act=apoToggle]'); page.wait_for_timeout(200)
    page.click('[data-act=staff][data-k=fans][data-d="1"]'); page.wait_for_timeout(200)
    page.click('[data-act=staff][data-k=fans][data-d="1"]'); page.wait_for_timeout(200)
    page.click('[data-act=addPlayer]'); page.wait_for_timeout(120)
    fill(page, {'posKey': 'Human Blitzer', 'name': 'Anna'}); submit(page); assert not dlg(page)
    page.click('[data-act=addPlayer]'); page.wait_for_timeout(120)
    fill(page, {'posKey': 'Human Lineman', 'name': 'Bob'}); submit(page); assert not dlg(page)
    bob_id = [k for k, v in store(page, 'players').items() if v['name'] == 'Bob'][0]
    go(page, 'player-' + bob_id)
    # Navigating to own player does NOT prematurely flush preBuf
    assert 'preBuf' in store(page, 'teams')['reds'] and len([e for e in store(page, 'ledger').values() if e['teamId'] == 'reds']) == 1
    page.click('[data-act=firePlayer]'); page.wait_for_timeout(150); submit(page); page.wait_for_timeout(250)
    assert '#team-reds' in page.url
    assert tiles(page)[1] == '845k', tiles(page)  # 1000 - 50 (1 RR) - 20 (2 fans) - 85 (Anna)
    reds_led = [e for e in store(page, 'ledger').values() if e['teamId'] == 'reds']
    assert len(reds_led) == 1 and reds_led[0]['note'] == 'Starting treasury', reds_led

    go(page, 'games-reds'); page.wait_for_timeout(200)
    assert 'preBuf' in store(page, 'teams')['reds'] and len([e for e in store(page, 'ledger').values() if e['teamId'] == 'reds']) == 1
    t = text(page)
    assert 'Team building in progress (-155k):' in t, t[:800]
    assert 'Human Blitzer' in t and 'team re-roll' in t and '2 dedicated fans' in t, t[:800]
    assert 'Bob' not in t and 'Apothecary' not in t, t[:800]
    assert page.locator('#app table.ledger tbody tr').count() == 1
    for theme in ['light', 'dark']:
        page.evaluate(f'document.documentElement.dataset.theme="{theme}"'); page.wait_for_timeout(60)
        page.screenshot(path=OUT + f'/r51-games-pending-{theme}.png', full_page=True)
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(100)
    assert page.evaluate('document.documentElement.scrollWidth') <= 391
    page.screenshot(path=OUT + '/r51-games-pending-390.png', full_page=True)
    page.set_viewport_size({'width': 1280, 'height': 900}); page.wait_for_timeout(100)

    # Leaving the team flushes ONE summary entry and clears preBuf
    go(page, 'teams'); page.wait_for_timeout(300)
    assert 'preBuf' not in store(page, 'teams')['reds']
    reds_led = [e for e in store(page, 'ledger').values() if e['teamId'] == 'reds']
    assert len(reds_led) == 2, reds_led
    tb = [e for e in reds_led if e['note'] != 'Starting treasury'][0]
    assert tb['amount'] == -155 and tb['note'].startswith('Team building:') and 'Human Blitzer' in tb['note'] and 'Bob' not in tb['note'], tb
    go(page, 'games-reds'); page.wait_for_timeout(200)
    assert 'Team building in progress' not in text(page) and page.locator('#app table.ledger tbody tr').count() == 2

    # ---------- 3. Full cancellation clears preBuf and writes zero entries on leave
    go(page, 'team-reds'); page.wait_for_timeout(150)
    page.click('[data-act=staff][data-k=assistants][data-d="1"]'); page.wait_for_timeout(200)
    assert 'preBuf' in store(page, 'teams')['reds'] and treasury(page, 'reds') == 835
    page.click('[data-act=staff][data-k=assistants][data-d="-1"]'); page.wait_for_timeout(200)
    assert 'preBuf' not in store(page, 'teams')['reds'] and treasury(page, 'reds') == 845
    go(page, 'teams'); page.wait_for_timeout(250)
    assert len([e for e in store(page, 'ledger').values() if e['teamId'] == 'reds']) == 2

    # ---------- 4. Inactivity timeout flushes automatically (and resets on subsequent edit)
    go(page, 'team-reds'); page.wait_for_timeout(150)
    page.evaluate('window.__preFlushMs = 400')
    page.click('[data-act=staff][data-k=cheerleaders][data-d="1"]'); page.wait_for_timeout(180)
    assert 'preBuf' in store(page, 'teams')['reds'] and len([e for e in store(page, 'ledger').values() if e['teamId'] == 'reds']) == 2
    page.click('[data-act=staff][data-k=assistants][data-d="1"]'); page.wait_for_timeout(260)  # resets 400ms timer
    assert 'preBuf' in store(page, 'teams')['reds'] and len([e for e in store(page, 'ledger').values() if e['teamId'] == 'reds']) == 2
    page.wait_for_timeout(350)  # timer fires while still on team-reds
    assert 'preBuf' not in store(page, 'teams')['reds']
    reds_led = [e for e in store(page, 'ledger').values() if e['teamId'] == 'reds']
    assert len(reds_led) == 3, reds_led
    assert any(e['amount'] == -20 and 'cheerleader' in e['note'] and 'assistant coach' in e['note'] for e in reds_led), reds_led
    assert tiles(page)[1] == '825k', tiles(page)

    # ---------- 5. Multi-user guard: Admin on #home does NOT prematurely flush Coach's fresh preBuf
    page.evaluate('window.__preFlushMs = 60000')
    page.click('[data-act=staff][data-k=assistants][data-d="1"]'); page.wait_for_timeout(200)
    assert store(page, 'teams')['reds']['preBuf']['by'] == 'u2' and treasury(page, 'reds') == 815
    as_user(page, 'own', True, 'home'); page.wait_for_timeout(250)
    assert 'preBuf' in store(page, 'teams')['reds'] and len([e for e in store(page, 'ledger').values() if e['teamId'] == 'reds']) == 3

    # ---------- 6. Fresh treasury log on league start (incl. pre-season match winnings + uncommitted preBuf) & post-start immediate logging
    # Give Reds enough players so checklist isn't cluttered, plus a pre-season match with 60k winnings and an old ledgerCut
    base_p = {'teamId': 'reds', 'status': 'active', 'pos': 'Human Lineman', 'posKey': 'Human Lineman', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 50, 'paid': 50, 'skills': '', 'pri': 'G', 'sec': 'ASD', 'adv': []}
    for i in range(10): put(page, f'players/rx{i}', {**base_p, 'num': i + 2, 'name': f'Line{i+2}'})
    put(page, 'teams/reds', {**store(page, 'teams')['reds'], 'ledgerCut': {'date': '2026-12-02', 'at': 5}})
    put(page, 'matches/m0', {'kind': 'friendly', 'date': '2026-12-03', 'home': 'reds', 'away': 'blues', 'status': 'played', 'hs': 2, 'as': 0, 'winH': 60, 'winA': 40, 'stats': {}, 'injuries': [], 'createdAt': 1, 'updatedAt': 2})
    go(page, 'league'); page.wait_for_timeout(200)
    page.click('[data-act=startLeague]'); page.wait_for_timeout(150)
    assert 'fresh treasury log' in page.inner_text('#dlgForm')
    fill(page, {'sched': False}); submit(page); page.wait_for_timeout(400)
    assert store(page, 'league')['main']['started'] is True
    reds_t = store(page, 'teams')['reds']
    assert 'preBuf' not in reds_t and 'ledgerCut' not in reds_t and reds_t.get('ledgerSince', {}).get('mids') == ['m0'], reds_t
    reds_led = [e for e in store(page, 'ledger').values() if e['teamId'] == 'reds']
    blues_led = [e for e in store(page, 'ledger').values() if e['teamId'] == 'blues']
    assert len(reds_led) == 1 and reds_led[0]['note'] == 'Starting treasury' and reds_led[0]['amount'] == 875, reds_led  # 815 + 60 winnings
    assert len(blues_led) == 1 and blues_led[0]['note'] == 'Starting treasury' and blues_led[0]['amount'] == 1040, blues_led

    go(page, 'games-reds'); page.wait_for_timeout(200)
    assert '875k' in page.text_content('#app h2:has-text("Treasury")')
    assert page.locator('#app table.ledger tbody tr').count() == 1
    assert 'Starting treasury' in page.inner_text('#app table.ledger') and 'Team building' not in page.inner_text('#app table.ledger')
    for theme in ['light', 'dark']:
        page.evaluate(f'document.documentElement.dataset.theme="{theme}"'); page.wait_for_timeout(60)
        page.screenshot(path=OUT + f'/r51-games-fresh-{theme}.png', full_page=True)
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(100)
    assert page.evaluate('document.documentElement.scrollWidth') <= 391
    page.screenshot(path=OUT + '/r51-games-fresh-390.png', full_page=True)
    page.set_viewport_size({'width': 1280, 'height': 900}); page.wait_for_timeout(100)

    go(page, 'team-reds'); page.wait_for_timeout(200)
    assert page.locator('[data-act=addLedger]').count() == 1
    for theme in ['light', 'dark']:
        page.evaluate(f'document.documentElement.dataset.theme="{theme}"'); page.wait_for_timeout(60)
        page.screenshot(path=OUT + f'/r51-team-admin-{theme}.png', full_page=True)
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(100)
    assert page.evaluate('document.documentElement.scrollWidth') <= 391
    page.screenshot(path=OUT + '/r51-team-admin-390.png', full_page=True)
    page.set_viewport_size({'width': 1280, 'height': 900}); page.wait_for_timeout(100)

    # After league starts: purchases log straight away to ledger without preBuf
    as_user(page, 'u2', False, 'team-reds')
    page.click('[data-act=staff][data-k=rerolls][data-d="1"]'); page.wait_for_timeout(250)
    assert 'preBuf' not in store(page, 'teams')['reds']
    page.click('[data-act=addPlayer]'); page.wait_for_timeout(120)
    fill(page, {'posKey': 'Human Lineman', 'name': 'Carl'}); submit(page); page.wait_for_timeout(250)
    assert 'preBuf' not in store(page, 'teams')['reds']
    reds_led = [e for e in store(page, 'ledger').values() if e['teamId'] == 'reds']
    assert len(reds_led) == 3, reds_led
    assert any(e['amount'] == -100 and 're-roll' in e['note'] for e in reds_led) and any(e['amount'] == -50 and 'Carl' in e['note'] for e in reds_led), reds_led
    assert tiles(page)[1] == '725k', tiles(page)

    # Clearing a pre-start match result tracked in ledgerSince adjusts treasury cleanly
    as_user(page, 'own', True, 'match-m0'); page.wait_for_timeout(200)
    page.click('[data-act=unplay]'); page.wait_for_timeout(150); submit(page); page.wait_for_timeout(300)
    assert 'ledgerSince' not in store(page, 'teams')['reds']
    assert treasury(page, 'reds') == 725 - 60, treasury(page, 'reds')

    b.close()
print('ERRORS', errors)
