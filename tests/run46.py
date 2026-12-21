# Team Matches & treasury ordering (live/upcoming first, played newest-first),
# no confirmation prompt when removing staff before league start (buy-back cost prompt after start),
# and resetting all pre-game / post-game roll locks when cancelling a live match.
import os as _os
REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.path.join(REPO, 'tests', 'out'); _os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
import re, json
from playwright.sync_api import sync_playwright
PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []
def go(page, h): page.goto(PAGE + '#' + h); page.wait_for_timeout(250)
def as_user(page, uid, owner, h='home'):
    st = page.evaluate('window.__store?Object.fromEntries(window.__store.entries()):{}')
    page.add_init_script('window.__seed=' + json.dumps({'store': st, 'uid': uid, 'owner': owner}))
    page.goto(PAGE + '#' + h); page.reload(); page.wait_for_timeout(400); page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')
def put(page, path, obj): page.evaluate("([p,o])=>window.claude.use('db').then(db=>db.doc(p).set(o))", [path, obj]); page.wait_for_timeout(25)
def fill(page, values):
    for name, val in values.items():
        loc = page.locator(f'#dlgForm [name="{name}"]'); t = loc.get_attribute('type'); tag = loc.evaluate('e=>e.tagName')
        if t == 'checkbox':
            if bool(val) != loc.is_checked(): loc.click()
        elif tag == 'SELECT': loc.select_option(val)
        else: loc.fill(str(val))
def submit(page): page.click('#dsub'); page.wait_for_timeout(300)
def dlg(page): return page.evaluate('document.getElementById("dlg").open')
def toast(page): return page.inner_text('#toast')
def store(page, col):
    d = page.evaluate('Object.fromEntries([...window.__store.entries()])')
    return {k[len(col) + 1:]: v for k, v in d.items() if k.startswith(col + '/') and k.count('/') == col.count('/') + 1}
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
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'Season 1', 'started': False})

    put(page, 'teams/reds', {'name': 'Reikland Reavers', 'raceKey': 'human', 'race': 'Human', 'rerolls': 0, 'rerollCost': 50, 'assistants': 0, 'cheerleaders': 0, 'apothecary': False, 'fans': 1, 'ownerId': 'u2', 'c1': '#aa2222', 'c2': '#ffffff'})
    put(page, 'teams/blues', {'name': 'Orcland Raiders', 'raceKey': 'orc', 'race': 'Orc', 'rerolls': 1, 'rerollCost': 60, 'fans': 2, 'ownerId': 'own', 'c1': '#2233aa', 'c2': '#ffffff'})
    put(page, 'teams/golds', {'name': 'Gouged Eye', 'raceKey': 'orc', 'race': 'Orc', 'rerolls': 1, 'rerollCost': 60, 'fans': 2, 'ownerId': 'own', 'c1': '#cc9900', 'c2': '#111111'})
    put(page, 'ledger/l1', {'teamId': 'reds', 'amount': 1000, 'note': 'Start', 'date': '2026-11-01', 'at': 1})
    put(page, 'ledger/l2', {'teamId': 'blues', 'amount': 1000, 'note': 'Start', 'date': '2026-11-01', 'at': 1})
    for i in range(11):
        put(page, f'players/r{i}', {'teamId': 'reds', 'num': i + 1, 'name': f'Red{i+1}', 'pos': 'Human Lineman', 'posKey': 'Human Lineman', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 50, 'skills': '', 'status': 'active', 'adv': []})
        put(page, f'players/b{i}', {'teamId': 'blues', 'num': i + 1, 'name': f'Blue{i+1}', 'pos': 'Orc Lineman', 'posKey': 'Orc Lineman', 'ma': 5, 'st': 3, 'ag': 3, 'pa': 4, 'av': 10, 'cost': 50, 'skills': '', 'status': 'active', 'adv': []})

    # ---------- 1. Team Matches & treasury ordering ----------
    put(page, 'matches/mP1', {'kind': 'league', 'round': 1, 'date': '2026-11-20', 'home': 'reds', 'away': 'blues', 'status': 'played', 'hs': 1, 'as': 0, 'createdAt': 1})
    put(page, 'matches/mP2', {'kind': 'league', 'round': 2, 'date': '2026-12-01', 'home': 'blues', 'away': 'reds', 'status': 'played', 'hs': 2, 'as': 2, 'createdAt': 2})
    put(page, 'matches/mP3', {'kind': 'friendly', 'date': '2026-12-08', 'home': 'reds', 'away': 'blues', 'status': 'played', 'hs': 3, 'as': 1, 'createdAt': 3})
    put(page, 'matches/mPNoDate', {'kind': 'friendly', 'date': '', 'home': 'blues', 'away': 'reds', 'status': 'played', 'hs': 1, 'as': 1, 'createdAt': 5})
    put(page, 'matches/mLive', {'kind': 'league', 'round': 3, 'date': '2026-12-10', 'home': 'reds', 'away': 'blues', 'status': 'scheduled', 'phase': 'live', 'live': {'on': True, 'half': 1, 'turnH': 1, 'turnA': 0}, 'createdAt': 6})
    put(page, 'matches/mUp1', {'kind': 'league', 'round': 4, 'date': '2026-12-15', 'home': 'reds', 'away': 'blues', 'status': 'scheduled', 'createdAt': 7})
    put(page, 'matches/mUp2', {'kind': 'league', 'round': 5, 'date': '2026-12-22', 'home': 'blues', 'away': 'reds', 'status': 'scheduled', 'createdAt': 8})
    put(page, 'matches/mUpNoDate', {'kind': 'friendly', 'date': '', 'home': 'reds', 'away': 'blues', 'status': 'scheduled', 'createdAt': 4})

    put(page, 'matches/mG1', {'kind': 'league', 'round': 1, 'date': '2026-11-10', 'home': 'golds', 'away': 'blues', 'status': 'played', 'hs': 0, 'as': 1, 'createdAt': 10})
    put(page, 'matches/mG2', {'kind': 'league', 'round': 2, 'date': '2026-11-18', 'home': 'blues', 'away': 'golds', 'status': 'played', 'hs': 1, 'as': 2, 'createdAt': 11})
    put(page, 'matches/mG3', {'kind': 'league', 'round': 3, 'date': '2026-12-05', 'home': 'golds', 'away': 'blues', 'status': 'played', 'hs': 2, 'as': 0, 'createdAt': 12})

    go(page, 'games-reds'); page.wait_for_timeout(200)
    hrefs = page.eval_on_selector_all('#app .round .fx a.fxm', 'as=>as.map(a=>a.getAttribute("href"))')
    assert hrefs == ['#live-mLive', '#match-mUp1', '#match-mUp2', '#match-mUpNoDate', '#match-mP3', '#match-mP2', '#match-mP1', '#match-mPNoDate'], hrefs

    page.screenshot(path=OUT + '/team-games-dark.png', full_page=True)
    page.evaluate("document.documentElement.dataset.theme='light'"); page.wait_for_timeout(100)
    page.screenshot(path=OUT + '/team-games-light.png', full_page=True)
    page.set_viewport_size({'width': 390, 'height': 844}); page.evaluate("document.documentElement.dataset.theme='dark'"); page.wait_for_timeout(150)
    assert page.evaluate('document.documentElement.scrollWidth') <= 391
    page.screenshot(path=OUT + '/team-games-390.png', full_page=True)
    page.set_viewport_size({'width': 1280, 'height': 900}); page.wait_for_timeout(150)

    go(page, 'games-golds'); page.wait_for_timeout(150)
    g_hrefs = page.eval_on_selector_all('#app .round .fx a.fxm', 'as=>as.map(a=>a.getAttribute("href"))')
    assert g_hrefs == ['#match-mG3', '#match-mG2', '#match-mG1'], g_hrefs

    # ---------- 2. Sideline staff removal: no prompt before league start, buy-back cost prompt after start ----------
    as_user(page, 'u2', False, 'team-reds'); page.wait_for_timeout(200)
    for k, cost in [('rerolls', 50), ('assistants', 10), ('cheerleaders', 10), ('fans', 5)]:
        tr0 = treasury(page, 'reds')
        page.click(f'[data-act=staff][data-k={k}][data-d="1"]'); page.wait_for_timeout(220)
        assert treasury(page, 'reds') == tr0 - cost, (k, treasury(page, 'reds'), tr0)
        page.click(f'[data-act=staff][data-k={k}][data-d="-1"]'); page.wait_for_timeout(220)
        assert not dlg(page), f'Unexpected dialog when removing {k} pre-start'
        assert treasury(page, 'reds') == tr0, (k, treasury(page, 'reds'), tr0)
    tr0 = treasury(page, 'reds')
    page.click('[data-act=apoToggle]'); page.wait_for_timeout(220)
    assert not dlg(page) and store(page, 'teams')['reds']['apothecary'] is True and treasury(page, 'reds') == tr0 - 50
    page.click('[data-act=apoToggle]'); page.wait_for_timeout(220)
    assert not dlg(page) and store(page, 'teams')['reds']['apothecary'] is False and treasury(page, 'reds') == tr0

    # Buy one of each, then start the league
    for k in ['rerolls', 'assistants', 'cheerleaders']:
        page.click(f'[data-act=staff][data-k={k}][data-d="1"]'); page.wait_for_timeout(200)
    page.click('[data-act=apoToggle]'); page.wait_for_timeout(200)
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'Season 1', 'started': True})
    go(page, 'team-reds'); page.wait_for_timeout(200)

    assert page.locator('[data-act=staff][data-k=rerolls][data-d="-1"]').is_disabled()   # bought re-rolls stay with the team
    # After league start: every sideline staff removal opens a dialog showing 0 refund & buy-back cost
    for k, expected in [('assistants', '10k'), ('cheerleaders', '10k')]:
        tr_before = treasury(page, 'reds')
        page.click(f'[data-act=staff][data-k={k}][data-d="-1"]'); page.wait_for_timeout(150)
        assert dlg(page), f'Expected dialog when removing {k} post-start'
        dtxt = page.inner_text('#dlgForm')
        assert 'nothing goes back' in dtxt and expected in dtxt, (k, dtxt)
        page.click('#dlgForm [data-close]'); page.wait_for_timeout(100)
        assert store(page, 'teams')['reds'][k] == 1
        page.click(f'[data-act=staff][data-k={k}][data-d="-1"]'); page.wait_for_timeout(150)
        submit(page)
        assert store(page, 'teams')['reds'][k] == 0 and treasury(page, 'reds') == tr_before

    tr_before = treasury(page, 'reds')
    page.click('[data-act=apoToggle]'); page.wait_for_timeout(150)
    assert dlg(page)
    dtxt = page.inner_text('#dlgForm')
    assert 'nothing goes back' in dtxt and '50k' in dtxt, dtxt
    submit(page)
    assert store(page, 'teams')['reds']['apothecary'] is False and treasury(page, 'reds') == tr_before

    # ---------- 3. Cancelling a live match resets ALL pre-game and post-game roll locks ----------
    put(page, 'matches/mCancel', {'kind': 'league', 'round': 6, 'date': '2026-12-29', 'home': 'reds', 'away': 'blues', 'status': 'scheduled', 'createdAt': 20})
    go(page, 'pre-mCancel'); page.wait_for_timeout(250)

    # Non-admin coach u2 rolls all pre-game rolls for their match
    page.click('[data-act=preWx]'); page.wait_for_timeout(200)
    page.check('[data-pre=useSt]'); page.wait_for_timeout(200)
    page.click('[data-act=preStRoll]'); page.wait_for_timeout(200)
    page.check('[data-pre=useObj]'); page.wait_for_timeout(200)
    page.click('[data-act=preObjRoll][data-k=h]'); page.wait_for_timeout(200)
    page.click('[data-act=preRoll][data-k=d3H]'); page.wait_for_timeout(200)
    page.click('[data-act=preRoll][data-k=d3A]'); page.wait_for_timeout(200)

    assert page.locator('[data-act=preWx]').count() == 0 and page.is_disabled('#pre-wxsel')
    assert page.locator('[data-act=preStRoll]').count() == 0 and page.is_disabled('#pre-stadium')
    assert page.locator('[data-act=preObjRoll][data-k=h]').count() == 0
    assert page.locator('[data-act=preRoll][data-k=d3H]').count() == 0 and page.is_disabled('#pre-d3h')
    assert page.locator('[data-act=preRoll][data-k=d3A]').count() == 0 and page.is_disabled('#pre-d3a')

    # Kick off, score a TD so post-game fan roll appears, end live -> roll MVP, fanH, emH -> back to live -> cancel live
    page.click('[data-act=startLive]'); page.wait_for_timeout(300)
    assert '#live-mCancel' in page.url
    page.click('[data-act=ev][data-k=td][data-s=h]'); page.wait_for_timeout(150); fill(page, {'pid': 'r0'}); submit(page); page.wait_for_timeout(250)
    page.evaluate("window.claude.use('db').then(db=>db.doc('matches/mCancel').update({live:{half:2,turnH:8,turnA:8,active:'',hs:1,as:0}}))"); page.wait_for_timeout(250)
    page.click('[data-act=endLive]'); page.wait_for_timeout(150); submit(page); page.wait_for_timeout(300)
    assert '#post-mCancel' in page.url

    page.click('[data-act=mvpRoll][data-k=h]'); page.wait_for_timeout(250)
    page.click('[data-act=poRoll][data-k=fanH]'); page.wait_for_timeout(250)
    page.click('[data-act=poRoll][data-k=emH]'); page.wait_for_timeout(250)
    assert page.locator('[data-act=mvpRoll][data-k=h]').count() == 0
    assert page.locator('[data-act=poRoll][data-k=fanH]').count() == 0
    assert page.locator('[data-act=poRoll][data-k=emH]').count() == 0

    page.click('[data-act=backToLive]'); page.wait_for_timeout(150); submit(page); page.wait_for_timeout(300)
    assert '#live-mCancel' in page.url

    page.click('[data-act=cancelLive]'); page.wait_for_timeout(150)
    assert 'Pre-game and post-game rolls will be reset' in page.inner_text('#dlgForm')
    submit(page); page.wait_for_timeout(350)
    assert '#match-mCancel' in page.url, page.url

    mc = store(page, 'matches')['mCancel']
    for k in ['live', 'phase', 'pre', 'postState', 'postRolls', 'mvpRoll', 'forfeit']:
        assert k not in mc, (k, mc)
    assert len(store(page, 'matches/mCancel/events')) == 0

    # Re-open #pre-mCancel as non-admin coach u2: all roll locks are gone and rollable again
    go(page, 'pre-mCancel'); page.wait_for_timeout(250)
    assert page.locator('[data-act=preWx]').count() == 1 and not page.is_disabled('#pre-wxsel')
    assert page.locator('[data-act=preRoll][data-k=d3H]').count() == 1 and not page.is_disabled('#pre-d3h')
    assert page.locator('[data-act=preRoll][data-k=d3A]').count() == 1 and not page.is_disabled('#pre-d3a')
    assert not page.is_disabled('[data-pre=useSt]') and not page.is_disabled('[data-pre=useObj]')
    page.check('[data-pre=useSt]'); page.wait_for_timeout(150)
    assert page.locator('[data-act=preStRoll]').count() == 1 and not page.is_disabled('#pre-stadium')
    page.check('[data-pre=useObj]'); page.wait_for_timeout(150)
    assert page.locator('[data-act=preObjRoll][data-k=h]').count() == 1

    # Confirm rolling again actually succeeds
    page.click('[data-act=preWx]'); page.wait_for_timeout(200)
    page.click('[data-act=preRoll][data-k=d3H]'); page.wait_for_timeout(200)
    page.click('[data-act=preRoll][data-k=d3A]'); page.wait_for_timeout(200)
    assert store(page, 'matches')['mCancel']['pre']['wxLock'] and store(page, 'matches')['mCancel']['pre']['d3HLock'] and store(page, 'matches')['mCancel']['pre']['d3ALock']

    # Kick off again, score TD, go to post-game: post-game rolls (MVP, fanH, emH) are unlocked too
    page.click('[data-act=startLive]'); page.wait_for_timeout(300)
    page.click('[data-act=ev][data-k=td][data-s=h]'); page.wait_for_timeout(150); fill(page, {'pid': 'r0'}); submit(page); page.wait_for_timeout(250)
    page.evaluate("window.claude.use('db').then(db=>db.doc('matches/mCancel').update({live:{half:2,turnH:8,turnA:8,active:'',hs:1,as:0}}))"); page.wait_for_timeout(250)
    page.click('[data-act=endLive]'); page.wait_for_timeout(150); submit(page); page.wait_for_timeout(300)
    assert '#post-mCancel' in page.url
    assert page.locator('[data-act=mvpRoll][data-k=h]').count() == 1
    assert page.locator('[data-act=poRoll][data-k=fanH]').count() == 1
    assert page.locator('[data-act=poRoll][data-k=emH]').count() == 1
    page.click('[data-act=mvpRoll][data-k=h]'); page.wait_for_timeout(200)
    page.click('[data-act=poRoll][data-k=fanH]'); page.wait_for_timeout(200)
    assert store(page, 'matches')['mCancel']['mvpRoll']['h'] and store(page, 'matches')['mCancel']['postRolls']['fanH']

    b.close()
print('ERRORS', errors)
