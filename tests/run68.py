# Hired players cannot have their position changed (for coaches or admins), while team building gives a full refund on fire/delete.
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
        loc = page.locator(f'#dlgForm [name="{name}"]')
        t = loc.get_attribute('type'); tag = loc.evaluate('e=>e.tagName')
        if t == 'checkbox':
            if bool(val) != loc.is_checked(): loc.click()
        elif tag == 'SELECT': loc.select_option(val)
        else: loc.fill(str(val))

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

def treasury(page, tid):
    led = store(page, 'ledger'); t = store(page, 'teams').get(tid) or {}; pb = t.get('preBuf') or {}
    pb_amt = 0 if (pb.get('bid') and pb.get('bid') in led) else int(pb.get('amt') or 0)
    return sum(e['amount'] for e in led.values() if e['teamId'] == tid) + pb_amt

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
    put(page, 'league/main', {'name': 'Tapiola', 'season': 'S1', 'started': False})
    put(page, 'teams/reds', {'name': 'Reds', 'raceKey': 'human', 'race': 'Human', 'rerollCost': 50, 'fans': 1, 'ownerId': 'u2'})
    put(page, 'ledger/start', {'teamId': 'reds', 'amount': 1000, 'note': 'Starting treasury', 'date': '2026-12-01', 'at': 1})

    # ---------- 1. Admin hires a player, then tries to edit position: posKey is disabled & DOM tampering is ignored
    go(page, 'team-reds')
    page.click('#app [data-act=addPlayer]'); page.wait_for_timeout(150)
    fill(page, {'posKey': 'Human Blitzer', 'name': 'Griff'}); submit(page); assert not dlg(page), page.inner_text('#dmsg')
    griff = [k for k, v in store(page, 'players').items() if v['name'] == 'Griff'][0]
    assert treasury(page, 'reds') == 915

    go(page, 'player-' + griff); page.click('[data-act=editPlayer]'); page.wait_for_timeout(150)
    assert page.locator('#dlgForm [name=posKey]').is_disabled()
    assert "Position can't be changed after hiring" in page.inner_text('#profLine') and 'full 85k refund' in page.inner_text('#profLine'), page.inner_text('#profLine')
    assert '' not in page.eval_on_selector_all('#dlgForm [name=posKey] option', 'os=>os.map(o=>o.value)')
    # Even if someone re-enables posKey in DOM, handler keeps original position
    page.evaluate("(()=>{const s=document.querySelector('#dlgForm [name=posKey]');s.disabled=false;s.value='Human Lineman'})()")
    fill(page, {'name': 'Griff II'}); submit(page); assert not dlg(page), page.inner_text('#dmsg')
    pl = store(page, 'players')[griff]
    assert pl['posKey'] == 'Human Blitzer' and pl['pos'] == 'Human Blitzer' and pl['cost'] == 85 and pl['name'] == 'Griff II', pl
    assert treasury(page, 'reds') == 915

    # ---------- 2. Admin stat override keeps position locked & hidden
    page.click('[data-act=editPlayer]'); page.wait_for_timeout(150)
    page.check('#dlgForm [name=ovr]'); page.wait_for_timeout(80)
    assert page.locator('#dlgForm [name=posKey]').is_disabled()
    assert not page.is_visible('#dlgForm [name=pos]')
    fill(page, {'st': '4'}); submit(page); assert not dlg(page), page.inner_text('#dmsg')
    pl = store(page, 'players')[griff]
    assert pl['posKey'] == 'Human Blitzer' and pl['pos'] == 'Human Blitzer' and pl['st'] == 4 and pl['statOverride'] is True, pl

    # ---------- 3. Coach also has posKey locked during team building, delPlayer is hidden pre-start for both admin & coach, and firing refunds full hire price (85k -> 1000k)
    assert page.locator('[data-act=delPlayer]').count() == 0, 'delPlayer must be hidden for admin before league starts'
    as_user(page, 'u2', False, 'player-' + griff)
    assert page.locator('[data-act=delPlayer]').count() == 0, 'delPlayer must be hidden for coach before league starts'
    page.click('[data-act=editPlayer]'); page.wait_for_timeout(150)
    assert page.locator('#dlgForm [name=posKey]').is_disabled()
    assert 'full 85k refund' in page.inner_text('#profLine'), page.inner_text('#profLine')
    page.click('#dlgForm [data-close]')
    page.click('[data-act=firePlayer]'); page.wait_for_timeout(150); submit(page); page.wait_for_timeout(250)
    assert griff not in store(page, 'players') and treasury(page, 'reds') == 1000, treasury(page, 'reds')

    # ---------- 4. After league start: both admin and coach have posKey disabled, delPlayer shown ONLY to admins
    as_user(page, 'own', True, 'team-reds')
    page.click('#app [data-act=addPlayer]'); page.wait_for_timeout(150)
    fill(page, {'posKey': 'Human Lineman', 'name': 'Bob'}); submit(page); assert not dlg(page), page.inner_text('#dmsg')
    bob = [k for k, v in store(page, 'players').items() if v['name'] == 'Bob'][0]
    put(page, 'league/main', {'name': 'Tapiola', 'season': 'S1', 'started': True})
    go(page, 'player-' + bob)
    assert page.locator('[data-act=delPlayer]').count() == 1, 'delPlayer should be visible to admin after league starts'
    page.click('[data-act=editPlayer]'); page.wait_for_timeout(150)
    assert page.locator('#dlgForm [name=posKey]').is_disabled()
    assert "Position can't be changed after hiring." in page.inner_text('#profLine')
    assert 'full' not in page.inner_text('#profLine')
    page.click('#dlgForm [data-close]')
    as_user(page, 'u2', False, 'player-' + bob)
    assert page.locator('[data-act=delPlayer]').count() == 0, 'delPlayer must remain hidden for non-admin coach after league starts'

    # ---------- 5. Legacy player with missing posKey (only pos='Human Lineman') stays locked & cannot morph into Ogre for free
    put(page, 'league/main', {'name': 'Tapiola', 'season': 'S1', 'started': False})
    put(page, 'players/leg1', {'teamId': 'reds', 'num': 20, 'name': 'Old Lino', 'pos': 'Human Lineman', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 50, 'skills': '', 'pri': 'G', 'sec': 'ASD', 'status': 'active', 'paid': 50, 'adv': []})
    as_user(page, 'u2', False, 'player-leg1')
    page.click('[data-act=editPlayer]'); page.wait_for_timeout(150)
    assert page.locator('#dlgForm [name=posKey]').is_disabled()
    assert page.input_value('#dlgForm [name=posKey]') == 'Human Lineman'
    assert not page.is_visible('#dlgForm [name=pos]')
    page.evaluate("(()=>{const s=document.querySelector('#dlgForm [name=posKey]');s.disabled=false;s.value='Ogre'})()")
    fill(page, {'name': 'Old Lino Renamed'}); submit(page); assert not dlg(page), page.inner_text('#dmsg')
    leg1 = store(page, 'players')['leg1']
    assert leg1['posKey'] == 'Human Lineman' and leg1['pos'] == 'Human Lineman' and leg1['cost'] == 50 and leg1['name'] == 'Old Lino Renamed', leg1

    # ---------- 6. Legacy/renamed position NOT in RT.p stays locked (dropdown does not jump to RT.p[0]; coach cannot edit stats/cost)
    put(page, 'players/leg2', {'teamId': 'reds', 'num': 21, 'name': 'Weird Pos', 'pos': 'Legacy Thrower', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 3, 'av': 9, 'cost': 75, 'skills': 'Pass', 'pri': 'GP', 'sec': 'AS', 'status': 'active', 'paid': 75, 'adv': []})
    go(page, 'player-leg2'); page.click('[data-act=editPlayer]'); page.wait_for_timeout(150)
    assert page.locator('#dlgForm [name=posKey]').is_disabled()
    assert 'Legacy Thrower (locked)' in page.locator('#dlgForm [name=posKey] option:checked').inner_text()
    assert not page.is_visible('#dlgForm [name=pos]')
    assert not page.is_visible('#dlgForm [name=cost]') and not page.is_visible('#dlgForm [name=st]')
    page.evaluate("(()=>{const s=document.querySelector('#dlgForm [name=posKey]');s.disabled=false;s.value='Ogre';document.querySelector('#dlgForm [name=cost]').value='0';document.querySelector('#dlgForm [name=st]').value='8'})()")
    fill(page, {'name': 'Weird Pos II'}); submit(page); assert not dlg(page), page.inner_text('#dmsg')
    leg2 = store(page, 'players')['leg2']
    assert leg2['pos'] == 'Legacy Thrower' and leg2['posKey'] == '' and leg2['cost'] == 75 and leg2['st'] == 3 and leg2['name'] == 'Weird Pos II', leg2

    # ---------- 7. Custom team player (no raceKey): position is locked & hidden even for admin
    put(page, 'teams/cust', {'name': 'Customs', 'raceKey': '', 'race': 'Homebrew', 'rerollCost': 50, 'fans': 1, 'ownerId': 'own'})
    put(page, 'players/cp1', {'teamId': 'cust', 'num': 1, 'name': 'Custom Guy', 'pos': 'Star Runner', 'ma': 7, 'st': 3, 'ag': 3, 'pa': 4, 'av': 8, 'cost': 80, 'skills': '', 'pri': 'GA', 'sec': 'S', 'status': 'active', 'paid': 80, 'adv': []})
    as_user(page, 'own', True, 'player-cp1')
    page.click('[data-act=editPlayer]'); page.wait_for_timeout(150)
    assert not page.is_visible('#dlgForm [name=pos]')
    assert "can't be changed after hiring" in page.inner_text('#profLine')
    page.evaluate("document.querySelector('#dlgForm [name=pos]').value='Super Ogre'")
    fill(page, {'name': 'Custom Guy II'}); submit(page); assert not dlg(page), page.inner_text('#dmsg')
    cp1 = store(page, 'players')['cp1']
    assert cp1['pos'] == 'Star Runner' and cp1['name'] == 'Custom Guy II', cp1

    b.close()
print('ERRORS', errors)
assert not errors, errors
