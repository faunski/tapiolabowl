# Rule limits for coaches: team creation, hiring, advancements, treasury, fans, inducements.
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
    as_user(page, 'u2', False, 'teams')

    # ---------- creating a team: nothing to buy but fans; fixed roster values; limits
    page.click('[data-act=addTeam]'); page.wait_for_timeout(150)
    for k in ['rerolls', 'assistants', 'cheerleaders', 'apothecary', 'payStaff']: assert page.locator(f'#dlgForm [name={k}]').count() == 0, k
    fill(page, {'name': 'Grots', 'raceKey': 'orc'})
    assert page.input_value('#dlgForm [name=rerollCost]') == '60' and page.locator('#dlgForm [name=rerollCost]').get_attribute('readonly') is not None
    assert page.locator('#dlgForm [name=brutes]').is_disabled()
    page.evaluate("document.querySelector('#dlgForm [name=rerollCost]').value='5'")      # tampering is ignored
    # the starting treasury is the league's amount and can't be changed here; dedicated fans aren't bought here
    assert page.locator('#dlgForm [name=fans]').count() == 0 and page.locator('#dlgForm [name=start]').get_attribute('readonly') is not None
    page.evaluate("document.querySelector('#dlgForm [name=start]').value='9000'")      # tampering is ignored
    submit(page); page.wait_for_timeout(300); assert not dlg(page), page.inner_text('#dmsg')
    tid = [k for k, v in store(page, 'teams').items() if v['name'] == 'Grots'][0]; t = store(page, 'teams')[tid]
    assert t['rerollCost'] == 60 and t['fans'] == 1 and t['rerolls'] == 0 and t['ownerId'] == 'u2', t
    assert treasury(page, tid) == 1000, treasury(page, tid)
    for i in range(5):   # extra fans on the team page instead: 10k each while building
        page.click('[data-act=staff][data-k=fans][data-d="1"]'); page.wait_for_timeout(200)
        if page.locator('#dlg[open]').count(): submit(page); page.wait_for_timeout(200)
    assert store(page, 'teams')[tid]['fans'] == 6 and treasury(page, tid) == 1000 - 50, (store(page, 'teams')[tid], treasury(page, tid))

    # ---------- fans while building: 10k each, refundable; max 6
    page.click('[data-act=staff][data-k=fans][data-d="1"]'); page.wait_for_timeout(200); assert 'most you can buy' in page.inner_text('#toast')
    page.click('[data-act=staff][data-k=fans][data-d="-1"]'); page.wait_for_timeout(250)
    assert not dlg(page) and store(page, 'teams')[tid]['fans'] == 5 and treasury(page, tid) == 1000 - 40

    # ---------- hiring: roster profile only, limits are hard for coaches
    page.click('#app [data-act=addPlayer]'); page.wait_for_timeout(150)
    opts = page.eval_on_selector_all('#dlgForm [name=posKey] option', 'os=>os.map(o=>o.value)'); assert '' not in opts, opts
    fill(page, {'posKey': 'Troll', 'name': 'Big T'})
    assert page.locator('#dlgForm [name=ma]').get_attribute('readonly') is not None and page.locator('#dlgForm [name=sppAdj]').count() == 0
    page.evaluate("for(const [k,v] of [['ma','12'],['st','9'],['cost','5'],['skills','Block, Dodge']])document.querySelector('#dlgForm [name='+k+']').value=v")
    submit(page); page.wait_for_timeout(300); assert not dlg(page), page.inner_text('#dmsg')
    pl = store(page, 'players'); bt = [v for v in pl.values() if v['name'] == 'Big T'][0]
    assert bt['ma'] == 4 and bt['st'] == 5 and bt['cost'] == 115 and 'Block' not in bt['skills'] and bt['num'] == 1, bt
    page.click('#app [data-act=addPlayer]'); page.wait_for_timeout(150)
    assert page.locator('#dlgForm [name=posKey] option[value=Troll]').evaluate('e=>e.disabled') and page.input_value('#dlgForm [name=posKey]') != 'Troll'
    page.evaluate("(()=>{const s=document.querySelector('#dlgForm [name=posKey]');s.querySelector('option[value=Troll]').disabled=false;s.value='Troll'})()")
    fill(page, {'name': 'Second Troll'}); submit(page); page.wait_for_timeout(200)
    m = page.inner_text('#dmsg'); assert dlg(page) and 'at most 1 Troll' in m and 'Big T (Troll, #1)' in m and 'again' not in m, m; submit(page); page.wait_for_timeout(200)
    assert dlg(page) and len(store(page, 'players')) == 1                   # pressing again doesn't help a coach
    fill(page, {'posKey': 'Orc Lineman', 'num': 1}); submit(page); page.wait_for_timeout(200); assert dlg(page) and 'Number 1 is already taken' in page.inner_text('#dmsg')
    fill(page, {'num': 2}); submit(page); page.wait_for_timeout(300); assert not dlg(page)
    # not enough money
    put(page, 'ledger/spend', {'teamId': tid, 'amount': -1800, 'note': 'test', 'date': '2026-12-01', 'at': 5})
    page.click('#app [data-act=addPlayer]'); page.wait_for_timeout(150); fill(page, {'posKey': 'Orc Blitzer', 'name': 'Pricey', 'num': 3}); submit(page); page.wait_for_timeout(200)
    assert dlg(page) and 'treasury has' in page.inner_text('#dmsg'); page.click('#dlgForm [data-close]')
    page.evaluate("window.claude.use('db').then(db=>db.doc('ledger/spend').delete())"); page.wait_for_timeout(200)
    # a hired player's position is fixed for coaches
    pid = [k for k, v in store(page, 'players').items() if v['name'] == 'Big T'][0]
    go(page, 'player-' + pid); page.click('[data-act=editPlayer]'); page.wait_for_timeout(150)
    assert page.locator('#dlgForm [name=posKey]').is_disabled(); submit(page); page.wait_for_timeout(250); assert not dlg(page), page.inner_text('#dmsg')
    assert store(page, 'players')[pid]['posKey'] == 'Troll'

    # ---------- advancements
    put(page, 'players/' + pid, {**store(page, 'players')[pid], 'sppAdj': 0, 'ev': [{'k': 'td', 'n': 20, 'date': '2026-12-01', 'at': 1}, {'k': 'mvp', 'n': 20, 'date': '2026-12-01', 'at': 2}]})
    go(page, 'player-' + pid); page.click('[data-act=addAdv]'); page.wait_for_timeout(150)
    assert page.locator('#dlgForm [name=spp]').get_attribute('readonly') is not None
    fill(page, {'track': 'cp', 'skill': 'Dodge'}); submit(page); page.wait_for_timeout(200)      # Troll primary is S
    assert dlg(page) and "isn't primary" in page.inner_text('#dmsg'), page.inner_text('#dmsg')
    fill(page, {'skill': 'Made Up Skill'}); submit(page); page.wait_for_timeout(200); assert "isn't a skill on the Third Season skill list" in page.inner_text('#dmsg')
    fill(page, {'skill': 'Mighty Blow'}); submit(page); page.wait_for_timeout(200); assert 'already has Mighty Blow' in page.inner_text('#dmsg')
    fill(page, {'skill': 'Guard'}); submit(page); page.wait_for_timeout(300); assert not dlg(page), page.inner_text('#dmsg')
    a = store(page, 'players')[pid]['adv'][0]; assert a['vt'] == 'pe' and a['spp'] == 6 and a['value'] == 30, a   # Guard is elite
    for _ in range(2):
        page.click('[data-act=addAdv]'); page.wait_for_timeout(150); fill(page, {'track': 'rc', 'rcRoll': '1', 'vt': 'ma'}); submit(page); page.wait_for_timeout(300); assert not dlg(page), page.inner_text('#dmsg')
    page.click('[data-act=addAdv]'); page.wait_for_timeout(150); fill(page, {'track': 'rc', 'rcRoll': '1'}); page.wait_for_timeout(50)
    assert page.locator('#dlgForm [name=vt] option[value=ma]').evaluate('e=>e.disabled') and "MA can't go any higher" in page.inner_text('#rcWhat'), page.inner_text('#rcWhat')
    fill(page, {'vt': 'av'}); submit(page); page.wait_for_timeout(300); assert not dlg(page), page.inner_text('#dmsg')
    st = store(page, 'players')[pid]; assert [a.get('roll') for a in st['adv'][1:]] == [1, 1, 1], st['adv']
    page.click('[data-act=addAdv]'); page.wait_for_timeout(150); fill(page, {'track': 'rc', 'rcRoll': '9'}); page.wait_for_timeout(50)
    assert page.locator('#dlgForm [name=vt] option[value=av]').evaluate('e=>e.disabled') and page.locator('#dlgForm [name=vt] option[value=st]').evaluate('e=>e.disabled')   # AV maxed at 11+, ST not on a 9
    page.click('#dlgForm [data-close]')
    put(page, 'players/' + pid, {**store(page, 'players')[pid], 'ev': []}); go(page, 'player-' + pid)
    page.click('[data-act=addAdv]'); page.wait_for_timeout(150); fill(page, {'track': 'cs', 'skill': 'Block'}); submit(page); page.wait_for_timeout(200)
    assert dlg(page) and 'costs' in page.inner_text('#dmsg') and 'only has' in page.inner_text('#dmsg'), page.inner_text('#dmsg')   # not enough SPP, no override
    submit(page); page.wait_for_timeout(200); assert dlg(page); page.click('#dlgForm [data-close]')

    # ---------- treasury entries: hidden from coaches, admin-only
    go(page, 'team-' + tid); assert page.locator('[data-act=addLedger]').count() == 0
    go(page, 'games-' + tid); assert page.locator('[data-act=addLedger]').count() == 0

    # ---------- inducements: listed ones have a fixed price
    go(page, 'team-' + tid); assert page.locator('[data-act=buyInd]').count() == 0 and 'bought in the pre-game' in text(page)
    put(page, 'teams/foes', {'name': 'Foes', 'raceKey': 'human', 'race': 'Human', 'rerollCost': 50, 'fans': 1, 'ownerId': ''})
    put(page, 'matches/mm', {'kind': 'league', 'round': 1, 'home': tid, 'away': 'foes', 'status': 'scheduled', 'createdAt': 1})
    go(page, 'team-' + tid); page.click('a[href="#pre-mm"]'); page.wait_for_timeout(300); page.click('[data-act=preInd][data-k=h]'); page.wait_for_timeout(150)
    assert page.locator('#dlgForm [name=cost]').count() == 0 and page.locator('#dlgForm [data-ind-add="kegs"]').count() == 1
    page.click('#dlgForm [data-ind-add="kegs"]'); page.wait_for_timeout(250); page.click('#dlgForm [data-close]'); page.wait_for_timeout(150)
    ind = store(page, 'teams')[tid]['inducements'][0]; assert ind['cost'] == 50, ind

    # ---------- after the start: fans locked for coaches, team roster locked
    put(page, 'league/main', {'name': 'Tapiola', 'season': 'S1', 'started': True}); go(page, 'team-' + tid)
    assert page.locator('[data-act=staff][data-k=fans]').count() == 0
    page.click('[data-act=editTeam]'); page.wait_for_timeout(150)
    assert page.locator('#dlgForm [name=raceKey]').is_disabled() and page.locator('#dlgForm [name=fans]').count() == 0; page.click('#dlgForm [data-close]')

    # ---------- the commissioner can still override and add treasury entries
    as_user(page, 'own', True, 'team-' + tid)
    assert page.locator('[data-act=addLedger]').count() == 1
    tr0 = treasury(page, tid)
    page.click('[data-act=addLedger]'); page.wait_for_timeout(150); fill(page, {'amount': -50, 'note': 'Admin fee'}); submit(page); page.wait_for_timeout(300)
    assert treasury(page, tid) == tr0 - 50
    page.click('#app [data-act=addPlayer]'); page.wait_for_timeout(150)
    assert '' not in page.eval_on_selector_all('#dlgForm [name=posKey] option', 'os=>os.map(o=>o.value)')   # new hires always use a roster position
    assert page.locator('#dlgForm [name=posKey] option[value=Troll]').evaluate('e=>e.disabled')   # the rules apply to the commissioner too
    page.click('#dlgForm [data-close]')
    page.screenshot(path=OUT + '/limits.png', full_page=True)

    # ---------- admins can set a roster player's stats by hand; coaches can't undo it
    as_user(page, 'own', True, 'player-' + pid); page.click('[data-act=editPlayer]'); page.wait_for_timeout(150)
    tops = page.evaluate("['status','sppAdj'].map(n=>Math.round(document.querySelector('#dlgForm [name='+n+']').getBoundingClientRect().top))")
    assert tops[0] == tops[1], tops   # Status lines up with SPP adjustment
    assert not page.is_visible('#dlgForm [name=st]')
    page.check('#dlgForm [name=ovr]'); page.wait_for_timeout(80); assert page.is_visible('#dlgForm [name=st]')
    page.screenshot(path=OUT + '/player-edit-admin.png')
    fill(page, {'st': '6', 'skills': 'Loner (4+), Mighty Blow, Really Stupid, Regeneration, Throw Team-mate, Thick Skull'}); submit(page); page.wait_for_timeout(250); assert not dlg(page), page.inner_text('#dmsg')
    pl = store(page, 'players')[pid]; assert pl['statOverride'] is True and pl['st'] == 6 and pl['posKey'] == 'Troll' and 'Thick Skull' in pl['skills'], pl
    as_user(page, 'u2', False, 'player-' + pid); page.click('[data-act=editPlayer]'); page.wait_for_timeout(150)
    assert page.locator('#dlgForm [name=ovr]').count() == 0 and 'Set by an admin' in page.inner_text('#profLine') and page.locator('#profLine .pst').nth(1).inner_text().split()[-1] == '6'
    submit(page); page.wait_for_timeout(250); pl = store(page, 'players')[pid]; assert pl['st'] == 6 and pl['statOverride'], pl
    as_user(page, 'own', True, 'player-' + pid); page.click('[data-act=editPlayer]'); page.wait_for_timeout(150)
    assert page.is_checked('#dlgForm [name=ovr]'); page.uncheck('#dlgForm [name=ovr]'); submit(page); page.wait_for_timeout(250)
    pl = store(page, 'players')[pid]; assert pl['st'] == 5 and 'statOverride' not in pl and 'Thick Skull' not in pl['skills'], pl   # back to the Troll profile

    # ---------- skill icons on the player page, coins next to the treasury
    go(page, 'player-' + pid); page.wait_for_timeout(150)
    chips = page.eval_on_selector_all('.skchips .skc', 'es=>es.map(e=>[e.innerText.trim(),e.title,!!e.querySelector("svg"),e.className])')
    assert chips and all(c[2] for c in chips), chips
    mb = [c for c in chips if c[0] == 'Mighty Blow'][0]; assert mb[1].startswith('Strength skill'), mb
    gd = [c for c in chips if c[0] == 'Guard'][0]; assert 'sk-add' in gd[3] and 'from an advancement' in gd[1], gd
    assert [c for c in chips if c[0].startswith('Loner')][0][1].startswith('Trait')
    for theme in ['light', 'dark']:
        page.evaluate(f'document.documentElement.dataset.theme="{theme}"'); page.wait_for_timeout(60)
        page.locator('.skchips').locator('xpath=..').screenshot(path=OUT + f'/skills-{theme}.png')
    page.evaluate('document.documentElement.dataset.theme="light"')
    go(page, 'team-' + tid); assert page.locator('.tile:has(.k:text-is("Treasury")) .tico svg.coin').count() == 1
    # each team-page tile and card heading shows the icon meant for it
    tiles = page.evaluate('[...document.querySelectorAll(".hero .tile")].map(t=>[t.querySelector(".k").textContent.trim(),t.querySelector(".tico")?.dataset.ico||""])')
    want = {'Current team value': 'scales', 'Treasury': 'coin', 'Players available or injured': 'helmet', 'Dedicated fans': 'crowd'}
    for k, v in want.items():
        if [k, v] not in tiles: errors.append(f'team tile {k}: {tiles}')
    if any(k == 'Team value' for k, _ in tiles): errors.append(f'unexpected Team value tile: {tiles}')
    heads = page.evaluate('Object.fromEntries([...document.querySelectorAll(".hico")].map(h=>[h.textContent.trim().split(/\\s+\\d/)[0],h.dataset.ico]))')
    for k, v in {'Re-rolls & sideline staff': 'reroll', 'Inducements for the next game': 'potion'}.items():
        if heads.get(k) != v: errors.append(f'team heading {k}: {heads}')
    if page.locator('[data-act=teamPrint] svg.ico').count() and 'M6.5 9V4h11v5' not in page.locator('[data-act=teamPrint]').inner_html():
        errors.append('printable roster should show the printer icon')
    page.locator('.hero').first.screenshot(path=OUT + '/coin-tile.png')
    go(page, 'games-' + tid); assert page.locator('h2 svg.coin').count() == 1
    b.close()
print('ERRORS', errors)
