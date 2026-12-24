# Checklist, to-do, undo, change log, copy result, search, short name, column order, new season with redraft.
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
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'short': 'TBB', 'season': 'Season 1'})
    for tid, nm, rk, own in [('reds', 'Reds', 'human', 'own'), ('blues', 'Blues', 'orc', 'u2')]:
        put(page, f'teams/{tid}', {'name': nm, 'raceKey': rk, 'race': nm, 'rerolls': 0, 'rerollCost': 50, 'fans': 1, 'ownerId': own, 'c1': '#aa2222', 'c2': '#ffffff'})
        put(page, f'ledger/start-{tid}', {'teamId': tid, 'amount': 1000, 'note': 'Start', 'date': '2026-12-01', 'at': 1})
    base = {'status': 'active', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'pos': 'Human Lineman', 'posKey': 'Human Lineman', 'cost': 50, 'paid': 50, 'skills': '', 'pri': 'G', 'sec': 'ASD', 'adv': []}
    for i in range(10): put(page, f'players/r{i}', {**base, 'teamId': 'reds', 'num': i + 1, 'name': f'Red{i+1}'})
    for i in range(11): put(page, f'players/b{i}', {**base, 'teamId': 'blues', 'num': i + 1, 'name': f'Blue{i+1}', 'pos': 'Orc Lineman', 'posKey': 'Orc Lineman'})
    as_user(page, 'own', True, 'team-reds')

    # ---------- 1. checklist
    t = text(page); assert 'Team building checklist' in t and '1 to fix' in t and 'Players: 10 (11 to 16)' in t, t[t.find('Treasury'):][:900]
    put(page, 'players/r10', {**base, 'teamId': 'reds', 'num': 11, 'name': 'Red11'}); page.wait_for_timeout(200)
    assert 'Admin alert: +550k' in text(page)
    put(page, 'ledger/reds-hires', {'teamId': 'reds', 'amount': -550, 'note': '11 linemen', 'date': '2026-12-01', 'at': 2})
    page.wait_for_selector('#app .ckl .grn')
    assert 'ready to play' in text(page).lower()
    # a passing checklist folds up to its heading; opened by the coach, it stays open when the page redraws
    ck = page.locator('#app details.ckl'); assert ck.count() == 1 and not ck.evaluate('e=>e.open') and not page.locator('#app .ckl li').first.is_visible()
    ck.locator('summary').click(); page.wait_for_timeout(100); assert ck.evaluate('e=>e.open') and 'Players: 11 (11 to 16)' in text(page)
    put(page, 'players/r10', {**base, 'teamId': 'reds', 'num': 11, 'name': 'Red11 B'}); page.wait_for_timeout(200)
    assert page.locator('#app details.ckl').evaluate('e=>e.open')
    page.locator('#app details.ckl summary').click(); page.wait_for_timeout(100); assert not page.locator('#app details.ckl').evaluate('e=>e.open')
    put(page, 'players/r10', {**base, 'teamId': 'reds', 'num': 11, 'name': 'Red11'}); page.wait_for_timeout(200)
    assert not page.locator('#app details.ckl').evaluate('e=>e.open')
    # a new problem opens it again, even though the coach closed it
    put(page, 'players/r10', {**base, 'teamId': 'reds', 'num': 11, 'name': 'Red11', 'status': 'unsigned'}); page.wait_for_timeout(200)
    assert page.locator('#app details.ckl').evaluate('e=>e.open') and 'waiting to be re-signed' in text(page)
    put(page, 'players/r10', {**base, 'teamId': 'reds', 'num': 11, 'name': 'Red11'}); page.wait_for_timeout(200)
    assert not page.locator('#app details.ckl').evaluate('e=>e.open')
    # ---------- 7. column order on the overview table
    hdr = page.eval_on_selector_all('#app table thead th:not(.gripc)', 'ts=>ts.map(t=>t.textContent.trim())'); assert hdr[1:3] == ['Position', 'Player'], hdr   # (the drag-handle column comes first for the team's coach)

    # ---------- 3. undo after buying a re-roll
    tr0 = treasury(page, 'reds')
    page.click('[data-act=staff][data-k=rerolls][data-d="1"]'); page.wait_for_timeout(300)
    assert store(page, 'teams')['reds']['rerolls'] == 1 and treasury(page, 'reds') == tr0 - 50 and page.locator('#undoBtn').is_visible()
    page.click('#undoBtn'); page.wait_for_timeout(300)
    assert store(page, 'teams')['reds']['rerolls'] == 0 and treasury(page, 'reds') == tr0, (store(page, 'teams')['reds'], treasury(page, 'reds'))
    # undo after firing
    go(page, 'player-r10'); page.click('[data-act=firePlayer]'); page.wait_for_timeout(150); submit(page); page.wait_for_timeout(200)
    assert 'r10' not in store(page, 'players') and treasury(page, 'reds') == tr0 + 50
    page.click('#undoBtn'); page.wait_for_timeout(300)
    assert store(page, 'players')['r10']['name'] == 'Red11' and treasury(page, 'reds') == tr0

    # ---------- 2. to-do on the home page
    put(page, 'matches/m1', {'kind': 'league', 'round': 1, 'date': '2026-12-20', 'home': 'reds', 'away': 'blues', 'status': 'scheduled', 'createdAt': 1})
    put(page, 'players/r0', {**base, 'teamId': 'reds', 'num': 1, 'name': 'Red1', 'sppAdj': 6})
    put(page, 'teams/reds', {**store(page, 'teams')['reds'], 'inducements': [{'id': 'i1', 'name': 'Bribes', 'cost': 100, 'qty': 1}]})
    go(page, 'home'); page.wait_for_timeout(200)
    t = page.text_content('.hlist .todo >> nth=0')
    assert 'Red1' in t and '★ 6 SPP' in t and 'Advance' in t and 'Inducements are still listed' in t and 'Blues' not in t, t
    u = page.text_content('.hlist .todo >> nth=1')
    assert 'Your upcoming matches' in u and 'Reds' in u and 'Blues' in u, u
    assert page.locator('.hlist .todo >> nth=1').locator('a[href="#pre-m1"]').count() == 1
    page.screenshot(path=OUT + '/todo.png', full_page=True)

    # ---------- 5. change log (admins only; each box starts folded and is opened by hand)
    page.click('#rcFold > summary h3'); page.wait_for_timeout(250)
    t = text(page); assert 'Recent changes' in t and 'Reds: fired Red11' in t and 'Undid:' in t, t[-1500:]
    go(page, 'league'); page.click('#lgFold > summary h3'); page.wait_for_timeout(250); assert 'Reds: bought a team re-roll (50k)' in text(page)
    assert all(e['by'] == 'own' for e in store(page, 'log').values()) and len(store(page, 'log')) >= 4

    # ---------- 4. copy result
    put(page, 'players/b0', {**base, 'teamId': 'blues', 'num': 1, 'name': 'Blue1', 'pos': 'Orc Lineman', 'posKey': 'Orc Lineman'})
    put(page, 'matches/m1', {'kind': 'league', 'round': 1, 'date': '2026-12-20', 'home': 'reds', 'away': 'blues', 'status': 'played', 'hs': 2, 'as': 1, 'hcas': 1, 'acas': 0, 'winH': 60, 'winA': 50, 'createdAt': 1, 'updatedAt': 5,
        'stats': {'r0': {'td': 2, 'mvp': 1}, 'b0': {'td': 1}, 'r1': {'cas': 1}}, 'injuries': [{'pid': 'b0', 'kind': 'si'}]})
    go(page, 'match-m1'); assert page.locator('[data-act=copyResult]').count() == 1
    txt = page.evaluate("resultText(window.claude && [...document.querySelectorAll('x')].length===0 ? {id:'m1',kind:'league',round:1,date:'2026-12-20',home:'reds',away:'blues',status:'played',hs:2,as:1,hcas:1,acas:0,winH:60,winA:50,stats:{r0:{td:2,mvp:1},b0:{td:1},r1:{cas:1}},injuries:[{pid:'b0',kind:'si'}]} : null)")
    assert 'Reds 2 – 1 Blues' in txt and 'Touchdowns: Red1 ×2 (Reds) · Blue1 (Blues)' in txt and 'MVP: Red1 (Reds)' in txt and 'Blue1 (Blues): Serious Injury' in txt and 'Round 1' in txt, txt
    page.click('[data-act=copyResult]'); page.wait_for_timeout(200)
    assert 'Result copied' in page.inner_text('#toast') or (dlg(page) and 'Reds 2 – 1 Blues' in page.input_value('#dlgForm textarea'))
    if dlg(page): page.click('#dlgForm [data-close]')

    # ---------- 9. search
    go(page, 'home'); page.keyboard.press('/'); page.wait_for_timeout(150)
    assert dlg(page); page.fill('#srchQ', 'blue1 orc'); page.wait_for_timeout(100)
    assert 'Blue1' in page.inner_text('#srchRes'); page.press('#srchQ', 'Enter'); page.wait_for_timeout(300)
    assert page.url.endswith('#player-b0') and not dlg(page)

    # ---------- 8. bottom bar on phones (top header hidden)
    page.set_viewport_size({'width': 390, 'height': 800}); go(page, 'home')
    assert page.is_visible('#bnav') and page.inner_text('#bnav a[data-bn="home"]').strip() == 'Home' and page.evaluate('document.documentElement.scrollWidth') <= 391
    page.screenshot(path=OUT + '/home-390.png')
    page.set_viewport_size({'width': 1280, 'height': 900}); go(page, 'home'); assert page.title() == 'Tapiola Blood Bowl'

    # ---------- 6. new season with a redraft
    put(page, 'league/main', {**store(page, 'league')['main'], 'started': True, 'seeds': ['reds', 'blues']})
    put(page, 'brackets/b1', {'name': 'S1 Playoffs', 'seeds': ['reds', 'blues'], 'createdAt': 3})
    go(page, 'league'); page.click('[data-act=newSeason]'); page.wait_for_timeout(200)
    assert page.input_value('#dlgForm [name=season]') == 'Season 2'
    prev = page.inner_text('#rdPrev'); trR = treasury(page, 'reds') + 60; trB = treasury(page, 'blues') + 50   # + match winnings
    assert f'Reds {trR + 1000 + 40:,}k' in prev, (prev, trR)
    submit(page); page.wait_for_timeout(800)
    lg = store(page, 'league')['main']
    assert lg['season'] == 'Season 2' and lg['started'] is False and lg['seeds'] == [] and lg['seasons'][0]['name'] == 'Season 1' and lg['seasons'][0]['table'][0]['name'] == 'Reds', lg
    assert store(page, 'matches')['m1']['archived'] == 'Season 1' and store(page, 'brackets')['b1']['archived'] == 'Season 1'
    assert treasury(page, 'reds') + 60 == trR + 1000 + 40 and treasury(page, 'blues') + 50 == trB + 1000 + 20
    pr = store(page, 'players'); assert pr['r0']['status'] == 'unsigned' and pr['r0']['resign'] == 70 and store(page, 'teams')['reds']['inducements'] == []
    t = text(page); assert 'Earlier seasons' in t and 'top of the table: Reds' in t
    go(page, 'standings'); assert 'Reds' in text(page)  # table rows still listed with 0 games
    assert page.eval_on_selector_all('#app tbody tr', 'rs=>rs.map(r=>r.cells[2].innerText)') == ['0', '0']
    go(page, 'fixtures'); assert 'Reds' not in text(page) or 'No matches' in text(page)
    go(page, 'playoffs'); assert 'Earlier seasons (1)' in text(page)
    go(page, 'player-r0'); assert tiles(page)[6] == str(6 + 3 * 2 + 4), tiles(page)  # SPP kept: adj 6 + 2 TD + MVP
    go(page, 'team-reds'); t = text(page); assert 'Re-sign players for Season 2' in t and '11 players are waiting' in t, t[t.find('Team building'):][:1500]
    trR2 = treasury(page, 'reds')
    page.click('[data-act=resign][data-id=r0]'); page.wait_for_timeout(300)
    assert store(page, 'players')['r0']['status'] == 'active' and store(page, 'players')['r0']['paid'] == 70 and treasury(page, 'reds') == trR2 - 70
    page.click('[data-act=letGo][data-id=r1]'); page.wait_for_timeout(300); assert store(page, 'players')['r1']['status'] == 'released'
    page.click('#undoBtn'); page.wait_for_timeout(300); assert store(page, 'players')['r1']['status'] == 'unsigned'
    go(page, 'games-reds'); assert 'Winnings vs Blues' in text(page) and 'Season 1' in text(page)
    for theme in ['light', 'dark']:
        page.evaluate(f'document.documentElement.dataset.theme="{theme}"')
        page.set_viewport_size({'width': 1280, 'height': 900})
        go(page, 'team-reds'); page.screenshot(path=OUT + f'/resign-{theme}.png', full_page=True)
        go(page, 'league'); page.screenshot(path=OUT + f'/league10-{theme}.png', full_page=True)
        go(page, 'home'); page.screenshot(path=OUT + f'/home10-{theme}.png', full_page=True)
        page.set_viewport_size({'width': 390, 'height': 800})
        for h in ['team-reds', 'league', 'home', 'match-m1']:
            go(page, h); assert page.evaluate('document.documentElement.scrollWidth') <= 391, h
        go(page, 'team-reds'); page.screenshot(path=OUT + f'/resign-390-{theme}.png', full_page=True)
    b.close()
print('ERRORS', errors)
