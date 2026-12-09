# Team building vs started league (refunds, seeds, lock), hand-added career events and injuries.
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
    put(page, 'league/main', {'name': 'Tapiola', 'season': 'S1', 'byes': {'r1': ['x']}})
    for tid, nm, rk, own in [('reds', 'Reds', 'human', 'own'), ('blues', 'Blues', 'orc', 'u2'), ('greens', 'Greens', 'wood-elf', ''), ('golds', 'Golds', 'dwarf', '')]:
        put(page, f'teams/{tid}', {'name': nm, 'raceKey': rk, 'race': nm, 'rerolls': 0, 'rerollCost': 50, 'fans': 1, 'ownerId': own, 'c1': '#aa2222', 'c2': '#ffffff'})
        put(page, f'ledger/start-{tid}', {'teamId': tid, 'amount': 1000, 'note': 'Start', 'date': '2026-12-01', 'at': 1})
    as_user(page, 'own', True, 'team-reds')

    # ---------- team building: hire, fire with refund
    assert 'Team building' in text(page) and '50k to buy now' in text(page), text(page)[:1500]
    page.click('#app [data-act=addPlayer]'); page.wait_for_timeout(150)
    fill(page, {'posKey': 'Human Blitzer', 'name': 'Anna'}); submit(page); assert not dlg(page), page.inner_text('#dmsg')
    page.click('#app [data-act=addPlayer]'); page.wait_for_timeout(150)
    fill(page, {'posKey': 'Human Lineman', 'name': 'Bob'}); submit(page)
    pl = {v['name']: k for k, v in store(page, 'players').items()}
    assert store(page, 'players')[pl['Anna']]['paid'] == 85 and treasury(page, 'reds') == 1000 - 85 - 50
    go(page, 'player-' + pl['Bob'])
    assert 'gives the hire price of 50k back' in text(page)
    page.click('[data-act=firePlayer]'); page.wait_for_timeout(150)
    assert '50k goes back to the treasury' in page.inner_text('#dlgForm') and 'taken off the roster' in page.inner_text('#dlgForm'); submit(page); page.wait_for_timeout(200)
    assert pl['Bob'] not in store(page, 'players') and treasury(page, 'reds') == 1000 - 85 and page.url.endswith('#team-reds')
    # re-roll at normal price before the start
    page.click('[data-act=staff][data-k=rerolls][data-d="1"]'); page.wait_for_timeout(300)
    assert treasury(page, 'reds') == 1000 - 85 - 50
    # selling it back before the start: full refund (no prompt), then buy again
    page.click('[data-act=staff][data-k=rerolls][data-d="-1"]'); page.wait_for_timeout(200)
    assert not dlg(page) and '50k back in the treasury' in page.inner_text('#toast')
    assert treasury(page, 'reds') == 1000 - 85 and store(page, 'teams')['reds']['rerolls'] == 0
    page.click('[data-act=staff][data-k=rerolls][data-d="1"]'); page.wait_for_timeout(300)

    # ---------- career events
    go(page, 'player-' + pl['Anna'])
    page.click('[data-act=addEv]'); page.wait_for_timeout(150)
    fill(page, {'k': 'td', 'n': 2}); page.wait_for_timeout(50)
    assert '+6 SPP' in page.inner_text('#evSpp'); submit(page); assert not dlg(page)
    page.click('[data-act=addEv]'); page.wait_for_timeout(150); fill(page, {'k': 'mvp', 'note': 'Old game'}); submit(page)
    v = tiles(page); assert v[5] == '10' and v[6] == '10', v      # unspent SPP and SPP earned (tiles 0-4 are stats)
    t = text(page); assert 'Added by hand' in t and '2 × Touchdown' in t and '+4 SPP' in t, t[:2000]
    go(page, 'leaders'); assert 'Anna' in text(page)
    go(page, 'player-' + pl['Anna'])
    page.click('[data-act=delEv][data-i="1"]'); page.wait_for_timeout(150); submit(page)
    assert tiles(page)[5] == '6'

    # ---------- injuries
    page.click('[data-act=addInj]'); page.wait_for_timeout(150)
    fill(page, {'kind': 'li-ma', 'note': 'Crowd push'}); assert page.locator('#dlgForm [name=mng]').is_checked(); submit(page); assert not dlg(page)
    assert tiles(page)[0] == '6' and 'Misses next game' in text(page) and 'added by hand: Crowd push' in text(page), (tiles(page), text(page)[:600])
    page.click('[data-act=addInj]'); page.wait_for_timeout(150); fill(page, {'kind': 'bh'})
    assert not page.locator('#injMng').is_visible(); submit(page)
    page.click('[data-act=addInj]'); page.wait_for_timeout(150); fill(page, {'kind': 'dead'}); submit(page)
    assert dlg(page) and 'marks the player as dead' in page.inner_text('#dmsg'); page.click('#dlgForm [data-close]')
    page.screenshot(path=OUT + '/player-light.png', full_page=True)
    # MNG served after the team plays a game
    put(page, 'matches/f1', {'kind': 'friendly', 'home': 'reds', 'away': 'golds', 'status': 'played', 'hs': 1, 'as': 0, 'date': '2026-12-06', 'stats': {}, 'injuries': [], 'createdAt': 1, 'updatedAt': 2})
    go(page, 'player-' + pl['Anna']); assert 'Misses next game' not in text(page) and tiles(page)[0] == '6'
    page.click('[data-act=delInj][data-i="0"]'); page.wait_for_timeout(150); submit(page)
    assert tiles(page)[0] == '7'

    # ---------- start the league
    go(page, 'league'); assert 'Team building' in text(page) and '1 game has already been played' in text(page)
    page.click('[data-act=startLeague]'); page.wait_for_timeout(150)
    assert page.locator('#dlgForm [name=sched]').is_checked() and 'Not ready' in page.inner_text('#dlgForm') and 'needs at least 11' in page.inner_text('#dlgForm')
    fill(page, {'t_golds': False, 'date': '2027-01-10', 'gap': 7}); submit(page); page.wait_for_timeout(400)
    lg = store(page, 'league')['main']
    assert lg['started'] is True and sorted(lg['seeds']) == ['blues', 'greens', 'reds'] and lg['name'] == 'Tapiola' and lg['byes'] == {'r1': ['x']}, lg
    reds_led = [e for e in store(page, 'ledger').values() if e['teamId'] == 'reds']
    assert len(reds_led) == 1 and reds_led[0]['note'] == 'Starting treasury' and reds_led[0]['amount'] == 1000 - 85 - 50 and 'preBuf' not in store(page, 'teams')['reds'], reds_led
    lm = [m for m in store(page, 'matches').values() if m.get('kind') == 'league']
    assert len(lm) == 3 and {m['date'] for m in lm} == {'2027-01-10', '2027-01-17', '2027-01-24'}, lm
    t = text(page); assert 'League started' in t and 'Seeds (drawn at random)' in t
    seeds_shown = page.eval_on_selector_all('ol.seeds li .tlink span', 'ls=>ls.map(l=>l.innerText.trim())'); assert seeds_shown == [{'reds': 'Reds', 'blues': 'Blues', 'greens': 'Greens'}[x] for x in lg['seeds']], seeds_shown
    page.screenshot(path=OUT + '/league-started.png', full_page=True)
    # settings save keeps the start
    page.click('[data-act=editLeague]'); page.wait_for_timeout(150); submit(page)
    lg2 = store(page, 'league')['main']; assert lg2['started'] is True and lg2['seeds'] == lg['seeds'] and lg2['byes'] == {'r1': ['x']}, lg2
    go(page, 'teams'); assert 'Seed 1' in text(page) and page.locator('[data-act=addTeam]').count() == 1

    # ---------- after the start: no refund, double re-rolls
    go(page, 'team-reds'); assert 'Team building' not in text(page) and '100k to buy now' in text(page)
    tr = treasury(page, 'reds')
    go(page, 'player-' + pl['Anna']); page.click('[data-act=firePlayer]'); page.wait_for_timeout(150)
    assert 'no money comes back' in page.inner_text('#dlgForm'); submit(page); page.wait_for_timeout(200)
    assert store(page, 'players')[pl['Anna']]['status'] == 'released' and treasury(page, 'reds') == tr
    # staff removal after the start: nothing back
    go(page, 'team-reds'); tr = treasury(page, 'reds')
    page.click('[data-act=staff][data-k=rerolls][data-d="-1"]'); page.wait_for_timeout(150)
    assert 'nothing goes back' in page.inner_text('#dlgForm') and '100k' in page.inner_text('#dlgForm'); submit(page); page.wait_for_timeout(200)
    assert treasury(page, 'reds') == tr and store(page, 'teams')['reds']['rerolls'] == 0
    # a coach can't add teams once started
    as_user(page, 'u2', False, 'teams'); assert page.locator('[data-act=addTeam]').count() == 0
    as_user(page, 'own', True, 'league')
    page.click('[data-act=unstartLeague]'); page.wait_for_timeout(150); submit(page)
    assert store(page, 'league')['main']['started'] is False and 'Team building' in text(page)
    # status change in Edit player before the start: back on roster charges again, release refunds
    go(page, 'player-' + pl['Anna']); page.click('[data-act=editPlayer]'); page.wait_for_timeout(150)
    tr = treasury(page, 'reds'); fill(page, {'status': 'active'}); submit(page); page.wait_for_timeout(200)
    assert treasury(page, 'reds') == tr  # was fired after start: nothing was refunded, so nothing charged
    page.click('[data-act=editPlayer]'); page.wait_for_timeout(150); fill(page, {'status': 'released'}); submit(page); page.wait_for_timeout(200)
    assert treasury(page, 'reds') == tr + 85 and store(page, 'players')[pl['Anna']]['refunded'] == 85
    page.click('[data-act=editPlayer]'); page.wait_for_timeout(150); fill(page, {'status': 'active'}); submit(page); page.wait_for_timeout(200)
    assert treasury(page, 'reds') == tr and 'refunded' not in store(page, 'players')[pl['Anna']]

    for theme in ['light', 'dark']:
        page.evaluate(f'document.documentElement.dataset.theme="{theme}"')
        page.set_viewport_size({'width': 1280, 'height': 900})
        go(page, 'player-' + pl['Anna']); page.screenshot(path=OUT + f'/player-{theme}.png', full_page=True)
        go(page, 'league'); page.screenshot(path=OUT + f'/league-{theme}.png', full_page=True)
        page.set_viewport_size({'width': 390, 'height': 800})
        for h in ['player-' + pl['Anna'], 'league']:
            go(page, h); assert page.evaluate('document.documentElement.scrollWidth') <= 391, h
        go(page, 'player-' + pl['Anna']); page.screenshot(path=OUT + f'/player-390-{theme}.png', full_page=True)
        page.click('[data-act=addEv]'); page.wait_for_timeout(150); page.screenshot(path=OUT + f'/ev-390-{theme}.png'); page.click('#dlgForm [data-close]')
    b.close()
print('ERRORS', errors)
