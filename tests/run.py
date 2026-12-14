import os as _os
REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.path.join(REPO, 'tests', 'out'); _os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
import json, sys, re
from playwright.sync_api import sync_playwright

PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []

def fill_dialog(page, values):
    for name, val in values.items():
        loc = page.locator(f'#dlgForm [name="{name}"]')
        t = loc.get_attribute('type')
        tag = loc.evaluate('e=>e.tagName')
        if t == 'checkbox':
            if bool(val) != loc.is_checked():
                loc.click()
        elif tag == 'SELECT':
            loc.select_option(val)
        else:
            loc.fill(str(val))

def submit(page):
    page.click('#dsub')
    page.wait_for_timeout(250)

def dlg_open(page):
    return page.evaluate('document.getElementById("dlg").open')

def store(page, col=None):
    d = page.evaluate('Object.fromEntries([...window.__store.entries()])')
    if col:
        return {k.split('/')[1]: v for k, v in d.items() if k.startswith(col + '/')}
    return d

def text(page):
    return page.inner_text('#app')

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 1280, 'height': 900})
    ctx.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx.add_init_script(path=REPO + '/tests/mock.js')
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.on('console', lambda m: errors.append('console: ' + m.text) if (m.type == 'error' and 'ERR_FAILED' not in m.text) or 'FSCHECK' in m.text else None)
    page.goto(PAGE); page.reload()
    page.wait_for_timeout(400)
    assert 'No teams yet' in text(page), text(page)[:500]
    assert 'Welcome, commissioner' in text(page)

    # league settings
    page.goto(PAGE + '#league'); page.wait_for_timeout(200)
    page.click('[data-act=editLeague]'); page.wait_for_timeout(100)
    fill_dialog(page, {'name': 'Helsinki Bash League', 'season': 'Season 4', 'notice': 'Round 1 due by Friday'})
    submit(page)
    assert not dlg_open(page)
    lg = store(page, 'league')['main']
    assert lg['name'] == 'Helsinki Bash League' and lg['spp']['td'] == 3 and lg['adv']['rp'] == [3, 4, 6, 8, 10, 15], lg
    assert page.title() == 'Helsinki Bash League'

    # teams
    page.goto(PAGE + '#teams'); page.wait_for_timeout(200)
    names = ['Reikland Reavers', 'Skavenblight Scramblers', 'Athelorn Avengers', 'Grudgebearers', 'Bad Moon Brawlers']
    for i, n in enumerate(names):
        page.click('[data-act=addTeam]'); page.wait_for_timeout(100)
        fill_dialog(page, {'name': n, 'raceKey': ['human', 'skaven', 'wood-elf', 'dwarf', 'orc'][i], 'coach': 'Coach ' + str(i)})
        assert page.locator('#dlgForm [name=rerolls]').count() == 0 and page.locator('#dlgForm [name=rerollCost]').get_attribute('readonly') is not None
        # starting treasury: the league's amount, locked; no dedicated fans to buy here
        assert page.input_value('#dlgForm [name=start]') == '1000' and page.locator('#dlgForm [name=start]').get_attribute('readonly') is not None
        assert page.locator('#dlgForm [name=fans]').count() == 0 and '1,000k' in page.inner_text('#startNote')
        submit(page)
        assert not dlg_open(page), page.inner_text('#dmsg')
        page.goto(PAGE + '#teams'); page.wait_for_timeout(150)
    teams = store(page, 'teams')
    assert len(teams) == 5
    tid = {v['name']: k for k, v in teams.items()}
    led = store(page, 'ledger')
    assert len(led) == 5 and sorted(v['amount'] for v in led.values()) == [1000] * 5, led
    assert all(v.get('fans') == 1 for v in teams.values()), teams
    assert teams[tid['Reikland Reavers']]['rerollCost'] == 50 and teams[tid['Bad Moon Brawlers']]['rerollCost'] == 60
    # re-rolls are bought on the team page (normal price while building)
    for tm in ['Reikland Reavers', 'Bad Moon Brawlers']:
        page.goto(PAGE + '#team-' + tid[tm]); page.wait_for_timeout(200)
        for _ in range(2): page.click('[data-act=staff][data-k=rerolls][data-d="1"]'); page.wait_for_timeout(300)
    assert store(page, 'teams')[tid['Reikland Reavers']]['rerolls'] == 2

    # players for Reavers and Orcs
    def hire(team, pdata):
        page.goto(PAGE + '#team-' + tid[team]); page.wait_for_timeout(150)
        page.click('[data-act=addPlayer]'); page.wait_for_timeout(100)
        fill_dialog(page, pdata)
        submit(page)
        assert not dlg_open(page), page.inner_text('#dmsg')
    hire('Reikland Reavers', {'posKey': 'Human Blitzer', 'name': 'Griff'})
    hire('Reikland Reavers', {'posKey': 'Human Thrower', 'name': 'Pass-man'})
    hire('Reikland Reavers', {'posKey': 'Human Lineman', 'name': 'Linus'})
    hire('Bad Moon Brawlers', {'posKey': 'Big Un Blocker', 'name': 'Grak'})
    hire('Bad Moon Brawlers', {'posKey': 'Orc Lineman', 'name': 'Snik'})
    pl = store(page, 'players'); pid = {v['name']: k for k, v in pl.items()}
    assert pl[pid['Grak']]['pa'] == 6 and pl[pid['Grak']]['cost'] == 95
    page.goto(PAGE + '#team-' + tid['Reikland Reavers']); page.wait_for_timeout(200)
    t = text(page)
    # TV = 85+75+50 + 2*50 = 310 ; treasury 1000-100-210 = 690
    assert '310k' in t and '690k' in t, t[:1500]

    # schedule
    page.goto(PAGE + '#fixtures'); page.wait_for_timeout(150)
    page.click('[data-act=genSched]'); page.wait_for_timeout(100)
    fill_dialog(page, {'fmt': '1', 'date': '2026-12-10', 'gap': 7})
    submit(page); page.wait_for_timeout(600)
    assert not dlg_open(page), page.inner_text('#dmsg')
    ms = store(page, 'matches')
    assert len(ms) == 10, len(ms)
    rounds = sorted({m['round'] for m in ms.values()})
    assert rounds == [1, 2, 3, 4, 5], rounds
    dates = sorted({m['date'] for m in ms.values()})
    assert dates == ['2026-12-10', '2026-12-17', '2026-12-24', '2026-12-31', '2027-01-07'], dates
    pairs = {tuple(sorted((m['home'], m['away']))) for m in ms.values()}
    assert len(pairs) == 10

    # report Reavers v Brawlers
    mid = next(k for k, m in ms.items() if {m['home'], m['away']} == {tid['Reikland Reavers'], tid['Bad Moon Brawlers']})
    m = ms[mid]; rh = m['home'] == tid['Reikland Reavers']
    page.goto(PAGE + '#match-' + mid); page.wait_for_timeout(200)
    page.click('[data-act=report]'); page.wait_for_timeout(150)
    hs, as_ = (2, 1) if rh else (1, 2)
    vals = {'date': '2026-12-10', 'hs': hs, 'as': as_, 'hcas': 1, 'acas': 2, 'winH': 60, 'winA': 50,
            f'td_{pid["Griff"]}': 2, f'cp_{pid["Pass-man"]}': 1, f'mvp_{pid["Griff"]}': True,
            f'td_{pid["Grak"]}': 1, f'cas_{pid["Grak"]}': 1 if not rh else 1, f'inj_{pid["Linus"]}': 'li-ma', f'inj_{pid["Pass-man"]}': 'si'}
    # Grak's team cas: if reavers home, Brawlers are away -> acas=2, so 1 player cas fine
    fill_dialog(page, vals)
    page.uncheck(f'[name="pl_{pid["Snik"]}"]')
    submit(page)
    assert not dlg_open(page), page.inner_text('#dmsg')
    mm = store(page, 'matches')[mid]
    assert mm['status'] == 'played' and mm['hs'] == hs and pid['Snik'] not in mm['stats'] and len(mm['injuries']) == 2, mm
    # standings
    page.goto(PAGE + '#standings'); page.wait_for_timeout(200)
    rows = page.eval_on_selector_all('#app tbody tr', 'rs=>rs.map(r=>[...r.cells].map(c=>c.innerText.trim()))')
    first = rows[0]
    assert 'Reikland Reavers' in first[1] and first[2] == '1' and first[3] == '1' and first[-2] == '3', rows
    brawl = next(r for r in rows if 'Bad Moon' in r[1])
    assert brawl[5] == '1' and brawl[-2] == '0', brawl
    # player derived
    page.goto(PAGE + '#player-' + pid['Griff']); page.wait_for_timeout(150)
    t = text(page)
    assert re.search(r'\b10\s*\n\s*Unspent SPP', t, re.I), t[:900]   # 2 TD*3 + MVP 4
    page.goto(PAGE + '#player-' + pid['Grak']); page.wait_for_timeout(150)
    t = text(page)
    assert re.search(r'\b5\s*\n\s*Unspent SPP', t, re.I), t[:900]   # brutes: TD 2 + CAS 3? -> 2+3=5
    page.goto(PAGE + '#roster-' + tid['Reikland Reavers']); page.wait_for_timeout(150)
    t = text(page)
    assert 'Griff' in t and 'Can advance' in t and '10 SPP' in t, t[:1500]
    page.click('[data-act=rMode][data-m=table]'); page.wait_for_timeout(150)
    assert 'Ready' in text(page)
    page.click('[data-act=rMode][data-m=cards]'); page.wait_for_timeout(150)

    # advancement for Griff: random primary, 3 SPP, +20k
    page.goto(PAGE + '#player-' + pid['Griff']); page.wait_for_timeout(150)
    page.click('[data-act=addAdv]'); page.wait_for_timeout(100)
    assert page.input_value('#dlgForm [name=spp]') == '3'
    assert not page.is_visible('#dlgForm [name=skill]') and page.is_visible('#dlgForm [name=cat]')   # random: only the category is chosen
    fill_dialog(page, {'cat': 'G'}); submit(page); page.wait_for_timeout(300)
    pr = store(page, 'players')[pid['Griff']]['pendingRoll']; assert pr['cat'] == 'G' and len(pr['skills']) == 2 and 'Block' not in pr['skills'], pr
    assert dlg_open(page) and 'Choose one' in page.inner_text('#dlgForm'), page.inner_text('#dlg')
    page.click('#dlgForm [data-close]'); page.wait_for_timeout(150)
    page.click('[data-act=addAdv] >> nth=0'); page.wait_for_timeout(200)   # reopening shows the same two skills, no new roll
    assert store(page, 'players')[pid['Griff']]['pendingRoll']['skills'] == pr['skills'] and 'Choose one' in page.inner_text('#dlgForm')
    pick = page.eval_on_selector('#dlgForm [name=sk]:checked', 'e=>e.value'); submit(page); page.wait_for_timeout(300)
    assert dlg_open(page) and 'New skill!' in page.inner_text('#dlg') and pick in page.inner_text('#dlg'), page.inner_text('#dlg')
    page.screenshot(path=OUT + '/adv-gained.png'); page.click('#dlg [data-close]'); page.wait_for_timeout(150)
    g = store(page, 'players')[pid['Griff']]; assert 'pendingRoll' not in g and g['adv'][0]['skill'] == pick and g['adv'][0]['track'] == 'rp' and g['adv'][0]['spp'] == 3 and g['adv'][0]['value'] == 20, g['adv']
    page.click('[data-act=addAdv]'); page.wait_for_timeout(100)
    fill_dialog(page, {'track': 'rc'}); page.wait_for_timeout(50)
    assert page.locator('#dlgForm [name=vt] option[value=st]').evaluate('e=>e.disabled')      # no roll yet: no characteristic
    fill_dialog(page, {'rcRoll': '15'}); page.wait_for_timeout(50)
    assert page.input_value('#dlgForm [name=vt]') == 'st'   # a roll entered by hand (real dice) suggests the first characteristic it allows
    assert 'Rolled 15: improve ST or AG' in page.inner_text('#rcWhat') and not page.locator('#dlgForm [name=vt] option[value=st]').evaluate('e=>e.disabled') and page.locator('#dlgForm [name=vt] option[value=ma]').evaluate('e=>e.disabled')
    fill_dialog(page, {'vt': 'st'})
    assert page.input_value('#dlgForm [name=spp]') == '16' and page.input_value('#dlgForm [name=value]') == '80', (page.input_value('#dlgForm [name=spp]'), page.input_value('#dlgForm [name=value]'))
    submit(page)
    assert dlg_open(page) and 'only has 7' in page.inner_text('#dmsg')
    submit(page); assert not dlg_open(page)
    page.wait_for_timeout(150)
    t = text(page)
    assert re.search(r'-9\s*\n\s*Unspent SPP', t, re.I) and '185k' in t, t[:1200]   # 85k + Fend 20k + ST 80k
    assert re.search(r'\n4\s*\nStrength \(ST\) · base 3', t), t[:1200]
    # remove the ST advancement
    page.click('[data-act=delAdv][data-i="1"]'); page.wait_for_timeout(100)
    submit(page); page.wait_for_timeout(150)
    t = text(page)
    assert re.search(r'\b7\s*\n\s*Unspent SPP', t, re.I) and '105k' in t, t[:1200]

    # second Reavers game clears MNG
    ms = store(page, 'matches')
    mid2 = next(k for k, m in sorted(ms.items(), key=lambda x: x[1]['round']) if m['status'] == 'scheduled' and tid['Reikland Reavers'] in (m['home'], m['away']))
    page.goto(PAGE + '#match-' + mid2); page.wait_for_timeout(150)
    page.click('[data-act=report]'); page.wait_for_timeout(150)
    assert not page.is_checked(f'[name="pl_{pid["Linus"]}"]')  # MNG unticked by default
    fill_dialog(page, {'date': '2026-12-17', 'hs': 0, 'as': 0})
    submit(page); assert not dlg_open(page), page.inner_text('#dmsg')
    page.goto(PAGE + '#roster-' + tid['Reikland Reavers']); page.wait_for_timeout(150)
    t = text(page)
    assert 'Misses next game' not in t and 'NI ×1' in t, t[:2000]
    assert '1-1-0' in t

    # warnings: TD mismatch
    mid3 = next(k for k, m in sorted(store(page, 'matches').items(), key=lambda x: x[1]['round']) if m['status'] == 'scheduled' and tid['Reikland Reavers'] in (m['home'], m['away']))
    page.goto(PAGE + '#match-' + mid3); page.wait_for_timeout(150)
    page.click('[data-act=report]'); page.wait_for_timeout(150)
    fill_dialog(page, {'hs': 3, 'as': 0, f'td_{pid["Griff"]}': 1})
    submit(page)
    assert dlg_open(page) and 'add up to' in page.inner_text('#dmsg'), page.inner_text('#dmsg')
    submit(page); assert not dlg_open(page)
    # clear result
    page.goto(PAGE + '#match-' + mid3); page.wait_for_timeout(150)
    page.click('[data-act=unplay]'); page.wait_for_timeout(100); submit(page)
    assert store(page, 'matches')[mid3]['status'] == 'scheduled' and 'stats' not in store(page, 'matches')[mid3]

    # playoffs: 5 teams -> 8-size bracket, 3 byes
    page.goto(PAGE + '#playoffs'); page.wait_for_timeout(150)
    page.click('[data-act=addBracket]'); page.wait_for_timeout(100)
    page.select_option('#dlgForm [name=n]', '5'); page.wait_for_timeout(50)
    submit(page); assert not dlg_open(page), page.inner_text('#dmsg')
    br = list(store(page, 'brackets').values())[0]
    assert len(br['seeds']) == 5 and br['seeds'][0] == tid['Reikland Reavers'], br
    t = text(page)
    assert t.count('Bye — advances automatically') == 3, t
    page.click('[data-act=schedSlot]'); page.wait_for_timeout(200)  # only 4v5 slot schedulable
    assert '#match-' in page.url
    pm = [m for m in store(page, 'matches').values() if m.get('kind') == 'playoff']
    assert len(pm) == 1 and pm[0]['slot'] == '0-1', pm
    page.click('[data-act=report]'); page.wait_for_timeout(150)
    fill_dialog(page, {'hs': 1, 'as': 1})
    submit(page)
    assert dlg_open(page) and 'tie-break' in page.inner_text('#dmsg')
    fill_dialog(page, {'winner': pm[0]['away']})
    submit(page)
    if dlg_open(page) and 'add up to' in page.inner_text('#dmsg'): submit(page)
    assert not dlg_open(page), page.inner_text('#dmsg')
    page.goto(PAGE + '#playoffs'); page.wait_for_timeout(200)
    t = text(page)
    assert t.count('Schedule match') == 2, t   # semis 1 v winner(4/5) and 2 v 3
    # standings unchanged by playoff game
    page.goto(PAGE + '#standings'); page.wait_for_timeout(150)
    rows = page.eval_on_selector_all('#app tbody tr', 'rs=>rs.map(r=>[...r.cells].map(c=>c.innerText.trim()))')
    assert sum(int(r[2]) for r in rows) == 4, rows   # 2 league games x 2 teams

    # every view renders, no errors
    for h in ['home', 'standings', 'fixtures', 'teams', 'playoffs', 'leaders', 'league', 'team-' + tid['Grudgebearers'], 'player-' + pid['Linus'], 'match-' + mid, 'team-zzz', 'match-zzz']:
        page.goto(PAGE + '#' + h); page.wait_for_timeout(150)
        assert 'Something went wrong' not in text(page), h
        if h == 'home':   # the banner: a little lower than the artwork, the whole title still shown
            hb = page.locator('.herowrap .hb').bounding_box(); assert 3.9 < hb['width'] / hb['height'] < 4.9, hb
        if h == 'teams':   # the coach gets a line of their own under the race; the pills sit level along the bottom of the cards
            g = page.eval_on_selector_all('#app .tcard', 'cs=>cs.map(c=>{const r=c.querySelector(".rlab").getBoundingClientRect(),k=c.querySelector(".tcoach"),p=c.querySelector(".tpills").getBoundingClientRect(),b=c.getBoundingClientRect();return [k.innerText,k.getBoundingClientRect().top>=r.bottom-1,Math.round(b.bottom-p.bottom)]})')
            assert len(g) == 5 and all(x[0].startswith('Coach ') and x[1] for x in g) and len({x[2] for x in g}) == 1, g
        if h == 'leaders': assert 'Touchdowns' in text(page) and 'Season awards' not in text(page) and page.locator('#app .award').count() == 0   # awards taken out for now: the top lists show the same
    # delete protections (delPlayer hidden before league starts, shown to admins after start)
    page.goto(PAGE + '#player-' + pid['Griff']); page.wait_for_timeout(100)
    assert page.locator('[data-act=delPlayer]').count() == 0
    page.evaluate("window.claude.use('db').then(db=>db.doc('league/main').set({...window.__store.get('league/main'),started:true}))"); page.wait_for_timeout(150)
    page.click('[data-act=delPlayer]'); page.wait_for_timeout(100)
    assert "Can't delete" in page.inner_text('#dlgForm'); page.click('#dlgForm [data-close]')
    # read-only after refused write
    before_denied = len(errors)
    page.evaluate('window.__denyWrites=true')
    page.goto(PAGE + '#team-' + tid['Grudgebearers']); page.wait_for_timeout(100)
    page.click('[data-act=editTeam]'); page.wait_for_timeout(100); submit(page); page.wait_for_timeout(200)
    assert 'view-only for you' in text(page) and page.locator('[data-act=editTeam]').count() == 0
    page.evaluate('window.__denyWrites=false')
    if errors[before_denied:] == ['console: {code: invalid_argument, message: denied}']:
        errors.pop()  # expected only for this deliberate denial

    for theme in ['light', 'dark']:
        page.evaluate(f'document.documentElement.dataset.theme="{theme}"')
        for h in ['home', 'team-' + tid['Reikland Reavers'], 'roster-' + tid['Reikland Reavers'], 'playoffs']:
            page.goto(PAGE + '#' + h); page.wait_for_timeout(200)
            page.screenshot(path=OUT + f'/{theme}-{h[:8]}.png', full_page=True)
    page.set_viewport_size({'width': 380, 'height': 800})
    for h in ['home', 'team-' + tid['Reikland Reavers'], 'roster-' + tid['Reikland Reavers'], 'fixtures']:
        page.goto(PAGE + '#' + h); page.wait_for_timeout(200)
        sw = page.evaluate('document.documentElement.scrollWidth')
        assert sw <= 381, (h, sw)
        page.screenshot(path=OUT + f'/m-{h[:8]}.png', full_page=True)
    b.close()
print('ERRORS', errors)
