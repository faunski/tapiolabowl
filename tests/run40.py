# Gemini's preview batch: quick reference tabs, odds calculator, match preview (tale of the tape), star titles by advancements, the live re-roll / apothecary / bribe tracker, logo randomiser.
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
def submit(page): page.click('#dsub'); page.wait_for_timeout(250)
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
def M1(page): return store(page, 'matches')['m1']
def evs(page): return list(store(page, 'matches/m1/events').values())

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
    put(page, 'teams/reds', {'name': 'Reds', 'raceKey': 'human', 'race': 'Human', 'rerolls': 3, 'rerollCost': 50, 'fans': 2, 'apothecary': True, 'ownerId': 'own', 'c1': '#aa2222', 'c2': '#ffffff'})
    put(page, 'teams/blues', {'name': 'Blues', 'raceKey': 'orc', 'race': 'Orc', 'rerolls': 1, 'rerollCost': 60, 'fans': 3, 'ownerId': 'own', 'c1': '#2233aa', 'c2': '#ffffff',
        'inducements': [{'id': 'i1', 'k': 'bribes', 'name': 'Bribes', 'qty': 2, 'cost': 100}, {'id': 'i2', 'k': 'wapo', 'name': 'Wandering Apothecaries', 'qty': 1, 'cost': 100}]})
    for t in ['reds', 'blues']: put(page, f'ledger/l{t}', {'teamId': t, 'amount': 1000, 'note': 'Start', 'date': '2026-12-01', 'at': 1})
    adv = lambda n: [{'id': f'a{j}', 'vt': 'rp', 'skill': s, 'spp': 6, 'value': 20} for j, s in enumerate(['Block', 'Dodge', 'Sure Hands', 'Tackle', 'Wrestle', 'Fend', 'Guard'][:n])]
    for i in range(11): put(page, f'players/r{i}', {'teamId': 'reds', 'num': i + 1, 'name': f'Red{i+1}', 'pos': 'Human Lineman', 'posKey': 'Human Lineman', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 50, 'skills': '', 'pri': 'G', 'sec': 'ASD', 'status': 'active', 'adv': adv([0, 1, 2, 3, 5, 7][i] if i < 6 else 0)})
    for i in range(11): put(page, f'players/b{i}', {'teamId': 'blues', 'num': i + 1, 'name': f'Blue{i+1}', 'pos': 'Orc Lineman', 'posKey': 'Orc Lineman', 'ma': 5, 'st': 3, 'ag': 3, 'pa': 4, 'av': 10, 'cost': 50, 'skills': '', 'pri': 'GS', 'sec': 'AD', 'status': 'active', 'adv': []})
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'Season 1', 'started': True})
    put(page, 'matches/m0', {'kind': 'league', 'round': 1, 'date': '2026-12-01', 'home': 'reds', 'away': 'blues', 'status': 'played', 'hs': 2, 'as': 1, 'hcas': 1, 'acas': 0, 'createdAt': 1,
        'stats': {'r0': {'td': 2, 'mvp': 1}, 'b0': {'td': 1, 'cp': 3}, 'r1': {'cas': 1}}, 'injuries': [{'pid': 'b0', 'kind': 'si'}]})
    put(page, 'matches/m1', {'kind': 'league', 'round': 2, 'date': '2026-12-20', 'home': 'blues', 'away': 'reds', 'status': 'scheduled', 'createdAt': 2})

    # ---------- star titles follow the number of advancements (Third Season Advancement table rows), not SPP
    tiers = page.evaluate("[0,1,2,3,4,5,6,7].map(n=>pTier({adv:Array(n).fill({})})?.name||null)")
    assert tiers == [None, 'Experienced', 'Veteran', 'Emerging Star', 'Star', 'Super Star', 'Legend', 'Legend'], tiers
    go(page, 'team-reds'); t = text(page)
    assert 'Experienced' in t and 'Veteran' in t and 'Emerging Star' in t and 'Super Star' in t and 'Legend' in t, t[:1500]
    go(page, 'player-r5'); assert page.locator('#app .teamhead .tier.t6').count() == 1 and 'Legend' in page.inner_text('#app .teamhead')
    assert page.locator('#app .teamhead .tier').get_attribute('title') == 'Legend: 7 advancements'
    go(page, 'player-r6'); assert page.locator('#app .teamhead .tier').count() == 0   # rookie: no badge
    for th in ['light', 'dark']:
        page.evaluate(f"document.documentElement.dataset.theme='{th}'"); page.wait_for_timeout(100)
        go(page, 'team-reds'); page.screenshot(path=f'{OUT}/r40_tiers_{th}.png', full_page=False)

    
    # ---------- season awards were taken out (the Leaders lists show the same); the Leaders page still works
    go(page, 'leaders'); t = text(page)
    assert 'Season awards' not in t and 'Golden Boot' not in t and page.locator('#app .award').count() == 0 and 'Red1' in t, t[:1500]

    # ---------- match preview ("tale of the tape") on an unplayed match; "post-match stats" on a played one; timeline only for live games
    go(page, 'match-m1'); assert page.locator('#app .tape').count() == 1 and 'Tale of the tape' in text(page)
    assert page.locator('#app .tw-card').count() == 2 and 'Player to watch' in text(page)
    page.locator('#app .tape').screenshot(path=f'{OUT}/r40_tape.png')
    go(page, 'match-m0'); assert page.locator('#app .tape.tape-post').count() == 1
    tp = page.inner_text('#app .tape.tape-post')
    assert 'Post-match stats' in tp and 'Tale of the tape' not in tp and 'Squad ready' not in tp and 'Re-rolls' not in tp and 'Player to watch' not in tp, tp
    assert 'tv after match' in tp.lower() and 'treasury after match' in tp.lower() and 'injuries' in tp.lower() and 'league record' in tp.lower() and 'NI+MNG' in tp, tp
    assert page.locator('#app .mtimeline').count() == 0, 'manual match must omit timeline'
    # when live events were recorded, show the horizontal timeline (include lore at its turn; keep dice/turn markers out)
    evs0 = [
        ('e1', {'t': 'kick', 'team': 'a', 'roll': 7, 'half': 1, 'turn': 0, 'at': 10}),
        ('e2', {'t': 'cp', 'team': 'h', 'pid': 'r1', 'half': 1, 'turn': 2, 'at': 20}),
        ('e3', {'t': 'td', 'team': 'h', 'pid': 'r0', 'half': 1, 'turn': 4, 'at': 30}),
        ('e4', {'t': 'cas', 'team': 'h', 'pid': 'r1', 'vpid': 'b0', 'out': 'si', 'spp': True, 'half': 1, 'turn': 5, 'at': 40}),
        ('e5', {'t': 'dice', 'text': 'D6: 6 secret roll', 'team': 'h', 'half': 1, 'turn': 5, 'at': 45}),
        ('e6', {'t': 'lore', 'text': 'Ref looked away', 'name': 'Boss', 'half': 1, 'turn': 5, 'at': 46}),
        ('e7', {'t': 'turn', 'text': 'Second half kicked off', 'half': 2, 'turn': 0, 'at': 50}),
        ('e8', {'t': 'td', 'team': 'a', 'pid': 'b0', 'half': 2, 'turn': 3, 'at': 60}),
        ('e9', {'t': 'to', 'team': 'a', 'half': 2, 'turn': 4, 'at': 70}),
        ('e10', {'t': 'td', 'team': 'h', 'pid': 'r0', 'half': 2, 'turn': 8, 'at': 80}),
    ]
    for eid, ev in evs0: put(page, 'matches/m0/events/' + eid, ev)
    go(page, 'fixtures'); go(page, 'match-m0'); page.wait_for_timeout(200)
    assert page.locator('#app .mtimeline').count() == 1
    tl = page.inner_text('#app .mtimeline')
    assert 'Match timeline' in tl and '1st half' in tl.lower() and '2nd half' in tl.lower(), tl
    assert 'D6: 6 secret roll' not in page.inner_html('#app .mtimeline') and 'Second half kicked off' not in page.inner_html('#app .mtimeline')
    nodes = page.locator('#app .mtimeline .mtl-slot .mtl-node')
    assert nodes.count() == 18
    ys = [round(nodes.nth(i).bounding_box()['y']) for i in range(18)]
    assert max(ys) - min(ys) <= 2, ys   # horizontal turn axis across both halves
    t4 = page.locator('#app .mtimeline .mtl-slot[data-h="1"][data-t="4"]')
    assert t4.locator('[data-mtl-pin]').bounding_box()['y'] < t4.locator('.mtl-node').bounding_box()['y']
    t4.locator('[data-mtl-pin]').hover(); page.wait_for_timeout(320)
    assert t4.locator('.mtl-tip').is_visible() and '1–0' in t4.locator('.mtl-tip').inner_text()
    ko = page.locator('#app .mtimeline .mtl-slot[data-h="1"][data-t="0"] [data-mtl-pin]')
    ko.hover(); page.wait_for_timeout(320)
    assert 'Brilliant Coaching' in page.locator('#app .mtimeline .mtl-slot[data-h="1"][data-t="0"] .mtl-tip').inner_text()
    lore_pin = page.locator('#app .mtimeline .mtl-slot[data-h="1"][data-t="5"] .mtl-pin.is-lore')
    lore_pin.locator('[data-mtl-pin]').hover(); page.wait_for_timeout(320)
    assert lore_pin.locator('.mtl-tip').is_visible() and 'Ref looked away' in lore_pin.locator('.mtl-tip').inner_text()
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(150)
    assert page.evaluate('document.documentElement.scrollWidth') <= 390
    page.locator('#app .mtimeline .mtl-slot[data-h="1"][data-t="4"] [data-mtl-pin]').click(); page.wait_for_timeout(300)
    assert page.locator('#app .mtimeline .mtl-stage.has-ev').is_visible() and '1–0' in page.inner_text('#app .mtimeline .mtl-stage')
    page.set_viewport_size({'width': 1280, 'height': 900}); page.wait_for_timeout(100)

    # ---------- quick reference: tabs and the odds calculator
    page.evaluate("passChartDlg('inj')"); page.wait_for_timeout(150); assert dlg(page)
    assert page.locator('#dlgForm [data-qrp=inj]').is_visible() and not page.locator('#dlgForm [data-qrp=pass]').is_visible()
    cas = page.locator('#dlgForm [data-qrp=inj]').inner_text(); assert '1–8' in cas and 'Badly Hurt' in cas, cas
    for k in ['pass', 'wx', 'pray']:
        page.click(f'#dlgForm [data-qrt={k}]'); assert page.locator(f'#dlgForm [data-qrp={k}]').is_visible()
    assert page.locator('#dlgForm [data-qrt=odds]').count() == 0   # the odds calculator has its own button now (header, live match, training)
    page.click('#dlgForm [data-close]'); page.wait_for_timeout(150)
    page.click('.hr [data-act=oddsCalc]'); page.wait_for_timeout(200); page.click('#oddsBox [data-opre=dg]'); page.click('#oddsBox [data-orr=none]')
    assert '55.6%' in page.inner_text('#oddsBox .odds-pct')
    page.click('#oddsBox [data-orr=rr]'); assert '83.3%' in page.inner_text('#oddsBox .odds-pct'), page.inner_text('#oddsBox .odds-pct')
    page.click('#oddsBox [data-opre=blk]'); page.click('#oddsBox [data-orr=none]'); assert '75.0%' in page.inner_text('#oddsBox .odds-pct')
    page.click('#oddsBox [data-opre=pass]'); assert '29.6%' in page.inner_text('#oddsBox .odds-pct')
    page.locator('#dlg').screenshot(path=f'{OUT}/r40_odds.png'); page.click('#dlgForm [data-close]')
    go(page, 'training'); page.click('#app .trtools [data-act=oddsCalc]'); page.wait_for_timeout(150)
    assert page.locator('#dlgForm #oddsBox .odds-pct').is_visible(); page.click('#dlgForm [data-close]')

    # ---------- live tracker: re-roll pips, the hired apothecary, Wandering Apothecaries and bribes from inducements
    put(page, 'matches/m1', {**store(page, 'matches')['m1'], 'phase': 'live', 'live': {'on': True, 'active': 'h', 'turnH': 1, 'turnA': 0, 'half': 1}})
    go(page, 'live-m1'); page.wait_for_timeout(200)
    lv = page.locator('#app section.lv')
    blues, reds = page.locator('#app .lv[data-side=h]'), page.locator('#app .lv[data-side=a]')
    away = page.locator('#app .lv-opp[data-opp=a]')
    num = lambda sec, c: sec.locator(f'.{c} .rrnum b').inner_text()
    assert num(blues, 'rrbox') == '1' and '3 RR' in away.inner_text() and blues.locator('.rrpip, button.rrnum').count() == 0   # the display is a plain number, not clickable
    assert away.locator('[data-act=apoTog]').count() == 1, 'hired apothecary should show'
    assert blues.locator('[data-act=apoTog]').count() == 1, 'Wandering Apothecaries should show'
    assert num(blues, 'brbox') == '2' and 'Bribe' not in away.inner_text()   # bribe counter only with bribes
    lv.nth(0).locator('[data-act=bribeUse]').click(); page.wait_for_timeout(150); assert num(lv.nth(0), 'brbox') == '1' and M1(page)['live']['bribeH'] == 1
    away.locator('[data-act=apoTog]').click(); page.wait_for_timeout(150); assert M1(page)['live']['apoA'] is True and 'Apo used' in away.inner_text()
    assert M1(page)['live']['active'] == 'h' and M1(page)['live']['turnH'] == 1   # the tracker doesn't touch the turns
    # sent off (and a foul with the box ticked) is an instant turnover in that team's own turn
    lv.nth(0).locator('[data-act=ev][data-k=sent]').click(); page.wait_for_timeout(120); submit(page)
    L = M1(page)['live']; assert L['active'] == 'a' and L['turnA'] == 1 and any(e.get('t') == 'sent' and e.get('to') for e in evs(page)), L
    # Away re-roll controls become available on the away turn.
    reds.locator('[data-act=rrUse]').click(); page.wait_for_timeout(150)
    L = M1(page)['live']; assert L['rrA'] == 2 and L['rrUsedA'] == 1 and num(reds, 'rrbox') == '2' and 'used' in reds.locator('.rrbox').inner_text()
    def away_reroll(e): return e.get('t') == 'rr' and e.get('kind') == 'use' and e['team'] == 'a'
    assert any(map(away_reroll, L['turnBuf'])) and not any(map(away_reroll, evs(page))), L
    # a bonus re-roll needs a reason and a confirmation, raises only the current number, never the per-half maximum
    reds.locator('[data-act=rrAdd]').click(); page.wait_for_timeout(200)
    page.click('#dsub'); page.wait_for_timeout(200); assert dlg(page) and M1(page)['live']['rrA'] == 2
    fill(page, {'why': 'Leader skill'}); page.click('#dsub'); page.wait_for_timeout(200); assert dlg(page) and M1(page)['live']['rrA'] == 2   # not confirmed yet
    fill(page, {'sure': True}); submit(page)
    L = M1(page)['live']; assert L['rrA'] == 3 and L['rrMaxA'] == 3 and L['rrUsedA'] == 1, L
    reds.locator('[data-act=rrUse]').click(); page.wait_for_timeout(120); reds.locator('[data-act=rrUse]').click(); page.wait_for_timeout(120); reds.locator('[data-act=rrUse]').click(); page.wait_for_timeout(150)
    assert M1(page)['live']['rrA'] == 0 and reds.locator('[data-act=rrUse]').is_disabled()
    reds.locator('[data-act=ev][data-k=foul]').click(); page.wait_for_timeout(120); fill(page, {'sent': True}); submit(page)
    L = M1(page)['live']; assert L['active'] == 'h' and L['turnH'] == 2 and any(e.get('t') == 'foul' and e.get('sent') and e.get('to') for e in evs(page)), L
    assert any(map(away_reroll, evs(page))) and not L.get('turnBuf')
    blues.locator('[data-act=ev][data-k=foul]').click(); page.wait_for_timeout(120); submit(page)   # a plain foul changes nothing
    assert M1(page)['live']['active'] == 'h' and M1(page)['live']['turnH'] == 2
    # the casualty roll uses the Third Season D16 split (1-8 BH, 9-10 SH, 11-12 SI, 13-14 LI, 15-16 Dead)
    got = []
    for r in [1, 8, 9, 10, 11, 12, 16]:
        lv.nth(0).locator('[data-act=ev][data-k=cas]').click(); page.wait_for_timeout(120)
        page.evaluate(f'window.__r=Math.random;Math.random=()=>{(r - 1) / 16 + 0.01}'); page.click('#casRollBtn'); page.evaluate('Math.random=window.__r')
        assert f'D16: {r}' in page.inner_text('#casOut'), page.inner_text('#casOut')
        got.append(page.input_value('#dlgForm [name=out]')); page.click('#dlgForm [data-close]'); page.wait_for_timeout(80)
    assert got == ['bh', 'bh', 'sh', 'sh', 'si', 'si', 'dead'], got
    for th in ['light', 'dark']:
        page.evaluate(f"document.documentElement.dataset.theme='{th}'"); page.wait_for_timeout(100)
        page.screenshot(path=f'{OUT}/r40_live_{th}.png', full_page=False)
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(150)
    page.screenshot(path=f'{OUT}/r40_live_phone.png', full_page=True)
    go(page, 'match-m1'); page.screenshot(path=f'{OUT}/r40_match_phone.png', full_page=True)
    page.set_viewport_size({'width': 1280, 'height': 900})

    # ---------- logo designer: "random" changes the design
    go(page, 'team-reds'); page.evaluate("logoForm('reds')"); page.wait_for_timeout(150)
    before = page.inner_html('#lgPrev'); seen = set()
    for _ in range(4): page.click('#lgRand'); page.wait_for_timeout(50); seen.add(page.inner_html('#lgPrev'))
    assert any(s != before for s in seen); page.click('#dlgForm [data-close]')

    # ---------- statistics: "Most common skills in the league" and "Top skills snapshot" exclude innate starting skills
    for i in range(1, 7):
        put(page, f'players/b{i}', {**store(page, 'players')[f'b{i}'], 'skills': 'Bone Head, Thick Skull'})
    for i in [7, 8, 9]:
        put(page, f'players/r{i}', {**store(page, 'players')[f'r{i}'], 'adv': [{'id': f'rand{i}', 'vt': 'p', 'track': 'rp', 'skill': 'Mighty Blow', 'spp': 3, 'value': 20}]})
    go(page, 'stats'); page.wait_for_timeout(150)
    snap = page.locator('#app section.card:has-text("Top skills snapshot")').inner_text()
    assert 'Bone Head' not in snap and 'Thick Skull' not in snap and 'Block' in snap and 'Mighty Blow' in snap, snap
    go(page, 'stats-skills'); page.wait_for_timeout(150)
    common = page.locator('#app section.card:has-text("Most common skills in the league")').inner_text()
    assert 'Bone Head' not in common and 'Thick Skull' not in common and 'Block' in common and 'Mighty Blow' in common, common

    b.close()
print('ERRORS', errors)
