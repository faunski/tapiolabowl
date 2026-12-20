# Starting treasury: set by the commissioner in League settings (1000k by default), locked on the Add team form, also used for race changes and as the redraft budget; no dedicated fans on the Add team form. What changes once the league has started: double re-roll price (team value at the normal price), no refunds, fans and team details locked for coaches, only admins add teams.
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
def go(page, h): page.goto(PAGE + '#' + h); page.wait_for_timeout(250)
def store(page, col):
    d = page.evaluate('Object.fromEntries([...window.__store.entries()])')
    return {k[len(col) + 1:]: v for k, v in d.items() if k.startswith(col + '/') and k.count('/') == col.count('/') + 1}
def as_user(page, uid, owner, h='home'):
    st = page.evaluate('window.__store?Object.fromEntries(window.__store.entries()):{}')
    page.add_init_script('window.__seed=' + json.dumps({'store': st, 'uid': uid, 'owner': owner}))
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
    put(page, 'league/main', {'name': 'Tapiola', 'season': 'S1'})

    # ---------- the default is 1000k, shown on the League page and in League settings
    go(page, 'league')
    page.wait_for_selector('#app [data-act=editLeague]', timeout=5000)
    assert 'New teams start with 1,000k.' in text(page), text(page)[:2000]
    page.click('[data-act=editLeague]'); page.wait_for_timeout(150)
    assert page.input_value('#dlgForm [name=startTr]') == '1000'
    fill(page, {'startTr': 1203}); submit(page); page.wait_for_timeout(250); assert not dlg(page), page.inner_text('#dmsg')
    assert store(page, 'league')['main']['startTr'] == 1205   # rounded to 5k
    go(page, 'league'); assert 'New teams start with 1,205k.' in text(page)
    page.click('[data-act=editLeague]'); page.wait_for_timeout(150); fill(page, {'startTr': 1100}); submit(page); page.wait_for_timeout(250)

    # ---------- a coach adds a team: 1100k, locked, no fans field
    as_user(page, 'u2', False, 'teams')
    page.click('[data-act=addTeam]'); page.wait_for_timeout(150)
    assert page.input_value('#dlgForm [name=start]') == '1100' and page.locator('#dlgForm [name=start]').get_attribute('readonly') is not None
    assert page.locator('#dlgForm [name=fans]').count() == 0 and 'Set by the commissioner' in page.inner_text('#startNote')
    page.screenshot(path=OUT + '/r42_addteam.png')
    fill(page, {'name': 'Reds', 'raceKey': 'human'}); page.evaluate("document.querySelector('#dlgForm [name=start]').value='5000'")
    submit(page); page.wait_for_timeout(300); assert not dlg(page), page.inner_text('#dmsg')
    tid = [k for k, v in store(page, 'teams').items() if v['name'] == 'Reds'][0]
    assert treasury(page, tid) == 1100 and store(page, 'teams')[tid]['fans'] == 1 and store(page, 'teams')[tid]['staffPaid'] == {}

    # ---------- before the start: re-rolls at the normal price, refunded in full; fans can be bought
    go(page, 'team-' + tid); assert '50k to buy now' in text(page)
    page.click('[data-act=staff][data-k=rerolls][data-d="1"]'); page.wait_for_timeout(200)
    if dlg(page): submit(page); page.wait_for_timeout(200)
    assert store(page, 'teams')[tid]['rerolls'] == 1 and treasury(page, tid) == 1050, treasury(page, tid)
    page.click('[data-act=staff][data-k=fans][data-d="1"]'); page.wait_for_timeout(200)
    if dlg(page): submit(page); page.wait_for_timeout(200)
    assert store(page, 'teams')[tid]['fans'] == 2 and treasury(page, tid) == 1045
    page.click('[data-act=staff][data-k=rerolls][data-d="-1"]'); page.wait_for_timeout(200)
    assert not dlg(page) and store(page, 'teams')[tid]['rerolls'] == 0 and treasury(page, tid) == 1095

    # ---------- start the league: the dialog lists what changes
    put(page, 'teams/blues', {'name': 'Blues', 'raceKey': 'orc', 'race': 'Orc', 'rerolls': 0, 'rerollCost': 60, 'fans': 1, 'ownerId': 'own', 'createdAt': 2})
    as_user(page, 'own', True, 'league')
    page.click('[data-act=startLeague]'); page.wait_for_timeout(150); d = page.inner_text('#dlgForm')
    for x in ['gives no money back', 'Re-rolls cost double', 'Dedicated fans only change in the post-game', 'only change their team’s notes', 'Only admins can add new teams']:
        assert x in d, (x, d)
    fill(page, {'sched': False})
    submit(page); page.wait_for_timeout(400); assert store(page, 'league')['main'].get('started') is True, page.inner_text('#dlgForm')[-600:]
    reds_led = [e for e in store(page, 'ledger').values() if e['teamId'] == tid]
    assert len(reds_led) == 1 and reds_led[0]['note'] == 'Starting treasury' and reds_led[0]['amount'] == 1095 and 'preBuf' not in store(page, 'teams')[tid], reds_led
    assert 'Re-rolls cost double' in text(page)

    # ---------- after the start: re-rolls cost double, team value counts the normal price; nothing back
    as_user(page, 'u2', False, 'team-' + tid)
    assert '100k to buy now' in text(page) and '50k each on team value' in text(page)
    tv0 = tiles(page)[0]
    page.click('[data-act=staff][data-k=rerolls][data-d="1"]'); page.wait_for_timeout(200)
    if dlg(page): submit(page); page.wait_for_timeout(200)
    assert store(page, 'teams')[tid]['rerolls'] == 1 and treasury(page, tid) == 995, treasury(page, tid)
    go(page, 'team-' + tid); assert int(tiles(page)[0].rstrip('k')) - int(tv0.rstrip('k')) == 50, (tv0, tiles(page)[0])
    page.click('[data-act=staff][data-k=rerolls][data-d="-1"]'); page.wait_for_timeout(150)
    assert 'nothing goes back' in page.inner_text('#dlgForm') and '100k' in page.inner_text('#dlgForm'); submit(page); page.wait_for_timeout(200)
    assert treasury(page, tid) == 995 and store(page, 'teams')[tid]['rerolls'] == 0
    # fans: no buttons for the coach; team details locked to the notes; no new teams
    assert page.locator('[data-act=staff][data-k=fans]').count() == 0
    page.click('[data-act=editTeam]'); page.wait_for_timeout(150)
    assert page.locator('#teamLocked').count() == 1 and page.locator('#dlgForm [name=name]').is_disabled(); page.click('#dlgForm [data-close]')
    go(page, 'teams'); assert page.locator('[data-act=addTeam]').count() == 0

    # ---------- the commissioner: a race change puts the treasury back to the league amount; the redraft budget starts there
    as_user(page, 'own', True, 'team-' + tid)
    page.click('[data-act=editTeam]'); page.wait_for_timeout(150); fill(page, {'raceKey': 'orc', 'raceOk': True}); submit(page); page.wait_for_timeout(400)
    assert treasury(page, tid) == 1100, treasury(page, tid)
    go(page, 'league'); page.click('[data-act=newSeason]'); page.wait_for_timeout(150)
    assert page.input_value('#dlgForm [name=rdBase]') == '1100'; page.click('#dlgForm [data-close]')
    page.screenshot(path=OUT + '/r42_league.png', full_page=True)
    b.close()
print('ERRORS', errors)
