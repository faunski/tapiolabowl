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

def submit(page, n=1):
    for _ in range(n):
        page.click('#dsub'); page.wait_for_timeout(250)

def dlg_open(page): return page.evaluate('document.getElementById("dlg").open')
def store(page, col):
    d = page.evaluate('Object.fromEntries([...window.__store.entries()])')
    return {k.split('/')[1]: v for k, v in d.items() if k.startswith(col + '/')}
def text(page): return page.inner_text('#app')
def go(page, h): page.goto(PAGE + '#' + h); page.wait_for_timeout(200)
def star(page, i, name, cost):
    page.fill(f'#l-stn-{i}', name); page.dispatch_event(f'#l-stn-{i}', 'change'); page.wait_for_timeout(120)
    page.fill(f'#l-stc-{i}', str(cost)); page.dispatch_event(f'#l-stc-{i}', 'change'); page.wait_for_timeout(120)
def rows(page, sel='#app tbody tr'):
    return page.eval_on_selector_all(sel, 'rs=>rs.map(r=>[...r.cells].map(c=>c.innerText.trim()))')

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 1280, 'height': 900})
    ctx.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx.add_init_script(path=REPO + '/tests/mock.js')
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.on('console', lambda m: errors.append('console: ' + m.text) if (m.type == 'error' and 'ERR_FAILED' not in m.text) or 'FSCHECK' in m.text else None)
    page.goto(PAGE); page.reload(); page.wait_for_timeout(400)

    # ---------- settings: preset + tie-breakers
    go(page, 'league'); page.click('[data-act=editLeague]'); page.wait_for_timeout(100)
    page.select_option('#dlgForm [name=preset]', 't520'); page.wait_for_timeout(50)
    assert page.input_value('#dlgForm [name=ptsW]') == '5' and page.input_value('#dlgForm [name=ptsD]') == '2'
    fill(page, {'name': 'Test League', 'tb0': 'h2h', 'tb1': 'tdd', 'tb2': 'none', 'tb3': 'none', 'ptsConc': -1, 'bTd': 1, 'bTdN': 3})
    submit(page); assert not dlg_open(page), page.inner_text('#dmsg')
    lg = store(page, 'league')['main']
    assert lg['ptsW'] == 5 and lg['tb'] == ['h2h', 'tdd'] and lg['ptsConc'] == -1 and lg['bTd'] == 1, lg
    # duplicate tie-breaker refused
    page.click('[data-act=editLeague]'); page.wait_for_timeout(100); fill(page, {'tb0': 'tdd', 'tb1': 'tdd'}); submit(page)
    assert dlg_open(page) and 'only be used once' in page.inner_text('#dmsg'); page.click('#dlgForm [data-close]')

    # ---------- teams with rosters
    def add_team(name, key, div=''):
        go(page, 'teams'); page.click('[data-act=addTeam]'); page.wait_for_timeout(100)
        fill(page, {'name': name, 'raceKey': key, 'division': div}); submit(page)
        assert not dlg_open(page), page.inner_text('#dmsg')
    add_team('Alpha', 'human'); add_team('Bravo', 'chaos-chosen'); add_team('Charlie', 'orc'); add_team('Delta', 'necromantic-horror')
    tm = store(page, 'teams'); tid = {v['name']: k for k, v in tm.items()}
    assert tm[tid['Alpha']]['rerollCost'] == 50 and tm[tid['Bravo']]['rerollCost'] == 50 and tm[tid['Charlie']]['rerollCost'] == 60 and tm[tid['Charlie']]['brutes'] is True
    assert tm[tid['Delta']]['apothecary'] is False and tm[tid['Delta']]['race'] == 'Necromantic Horror'
    # hire by position
    def hire(team, pos, name, again=False):
        go(page, 'team-' + tid[team]); page.click('[data-act=addPlayer]'); page.wait_for_timeout(100)
        page.select_option('#dlgForm [name=posKey]', pos); page.wait_for_timeout(50)
        fill(page, {'name': name}); submit(page)
        if again:
            assert dlg_open(page), 'expected warning'
            msg = page.inner_text('#dmsg'); submit(page); return msg
        assert not dlg_open(page), page.inner_text('#dmsg')
    hire('Alpha', 'Human Blitzer', 'B1'); hire('Alpha', 'Human Blitzer', 'B2')
    # a full position can't be picked; if forced, the error names who is in the way
    go(page, 'team-' + tid['Alpha']); page.click('[data-act=addPlayer]'); page.wait_for_timeout(100)
    o = page.locator('#dlgForm [name=posKey] option[value="Human Blitzer"]'); assert o.evaluate('e=>e.disabled') and 'full: 2/2' in o.inner_text(), o.inner_text()
    page.evaluate("(()=>{const s=document.querySelector('#dlgForm [name=posKey]');s.querySelector('option[value=\"Human Blitzer\"]').disabled=false;s.value='Human Blitzer'})()")
    fill(page, {'name': 'B3'}); submit(page); msg = page.inner_text('#dmsg')
    assert dlg_open(page) and 'at most 2 Human Blitzers' in msg and 'B1 (Human Blitzer, #1)' in msg and 'B2 (Human Blitzer, #2)' in msg, msg
    submit(page); assert dlg_open(page); page.click('#dlgForm [data-close]')
    pl = store(page, 'players'); b1 = next(v for v in pl.values() if v['name'] == 'B1')
    assert b1['ma'] == 7 and b1['skills'] == 'Block, Tackle' and b1['cost'] == 85 and b1['pri'] == 'GS' and b1['sec'] == 'AD' and b1['posKey'] == 'Human Blitzer', b1
    hire('Bravo', 'Minotaur', 'Mino')
    go(page, 'team-' + tid['Bravo']); page.click('[data-act=addPlayer]'); page.wait_for_timeout(100)
    o = page.locator('#dlgForm [name=posKey] option[value="Ogre"]'); assert o.evaluate('e=>e.disabled') and 'Big Guy limit reached (1/1)' in o.inner_text(), o.inner_text()
    page.evaluate("(()=>{const s=document.querySelector('#dlgForm [name=posKey]');s.querySelector('option[value=Ogre]').disabled=false;s.value='Ogre'})()")
    fill(page, {'name': 'Og'}); submit(page); msg = page.inner_text('#dmsg')
    assert 'Ogre is a Big Guy' in msg and '1 Big Guy in total' in msg and 'Mino (Minotaur, #1)' in msg, msg
    page.click('#dlgForm [data-close]')
    # advancement skill picker
    go(page, 'player-' + next(k for k, v in store(page, 'players').items() if v['name'] == 'B1'))
    page.click('[data-act=addAdv]'); page.wait_for_timeout(100)
    page.select_option('#dlgForm [name=track]', 'cp'); page.wait_for_timeout(50)
    opts = page.eval_on_selector_all('#skOpts .sko', 'es=>es.map(e=>e.dataset.sk)')
    assert 'Guard' in opts and 'Dodge' not in opts and 'Block' not in opts, opts   # primary only, nothing already owned
    page.select_option('#dlgForm [name=track]', 'cs'); page.wait_for_timeout(50)
    opts = page.eval_on_selector_all('#skOpts .sko', 'es=>es.map(e=>e.dataset.sk)'); assert 'Dodge' in opts and 'Guard' not in opts and 'Pass' not in opts, opts
    page.fill('#dlgForm [name=skill]', 'dod'); page.wait_for_timeout(50)
    assert page.eval_on_selector_all('#skOpts .sko', 'es=>es.map(e=>e.dataset.sk)') == ['Dodge']   # typing searches
    page.press('#dlgForm [name=skill]', 'Enter'); page.wait_for_timeout(50)
    assert page.input_value('#dlgForm [name=skill]') == 'Dodge' and page.evaluate('document.getElementById("dlg").open')
    assert page.input_value('#dlgForm [name=value]') == '50' and page.input_value('#dlgForm [name=spp]') == '10'
    page.screenshot(path=OUT + '/adv-search.png')
    page.click('#dlgForm [data-close]')

    # ---------- h2h standings scenario: A,B,C,D (Alpha..Delta)
    def add_match(h, a, rnd=1):
        go(page, 'fixtures'); page.click('[data-act=addMatch]'); page.wait_for_timeout(100)
        fill(page, {'round': rnd, 'home': tid[h], 'away': tid[a]}); submit(page)
        assert not dlg_open(page), page.inner_text('#dmsg')
        return page.url.split('#match-')[1]
    def result(mid, hs, as_, conc=''):
        go(page, 'match-' + mid); page.click('[data-act=report]'); page.wait_for_timeout(120)
        # untick all played boxes so player TDs don't trigger warnings
        for cb in page.locator('#dlgForm input[name^="pl_"]').all():
            if cb.is_checked(): cb.click()
        fill(page, {'hs': hs, 'as': as_, 'conc': conc}); submit(page)
        if dlg_open(page) and 'Press' in page.inner_text('#dmsg'): submit(page)
        assert not dlg_open(page), page.inner_text('#dmsg')
    result(add_match('Alpha', 'Bravo'), 1, 0)
    result(add_match('Charlie', 'Alpha'), 1, 0)
    result(add_match('Bravo', 'Delta'), 5, 0)
    go(page, 'standings'); r = rows(page)
    order = page.eval_on_selector_all('#app tbody tr td .tlink span', 'es=>es.map(e=>e.innerText.trim())')   # team names (beside their logos)
    # pts: A5 B5+1bonus(5 TDs>=3)=6, C5, D0 -> with bonus B leads alone
    assert order[0] == 'Bravo', (order, r)
    assert 'incl. +1 bonus' in text(page)
    # turn bonus off -> tie A,B,C on 5; h2h: A beat B (5), C beat A (5), B 0 -> A,C tied h2h -> tdd C(+1) > A(0)
    go(page, 'league'); page.click('[data-act=editLeague]'); page.wait_for_timeout(100); fill(page, {'bTd': 0}); submit(page)
    go(page, 'standings'); order = page.eval_on_selector_all('#app tbody tr td .tlink span', 'es=>es.map(e=>e.innerText.trim())')
    assert order == ['Charlie', 'Alpha', 'Bravo', 'Delta'], order
    go(page, 'league'); page.click('[data-act=editLeague]'); page.wait_for_timeout(100); fill(page, {'tb0': 'tdd', 'tb1': 'none'}); submit(page)
    go(page, 'standings'); order = page.eval_on_selector_all('#app tbody tr td .tlink span', 'es=>es.map(e=>e.innerText.trim())')
    assert order == ['Bravo', 'Charlie', 'Alpha', 'Delta'], order
    # concession: Delta concedes to Charlie while leading 2-0 -> Delta L with -1, Charlie W
    mid = add_match('Delta', 'Charlie', 2); result(mid, 2, 0, 'home')
    go(page, 'standings'); r = {[l for l in x[1].split('\n') if len(l) > 2][0]: x for x in rows(page)}
    assert r['Delta'][-2] == '-1' and r['Charlie'][-2] == '10' and r['Charlie'][3] == '2', r
    go(page, 'match-' + mid); assert 'Delta conceded' in text(page)

    # ---------- divisions + round robin per division
    for nm, dv in [('Alpha', 'North'), ('Bravo', 'North'), ('Charlie', 'South'), ('Delta', 'South')]:
        go(page, 'team-' + tid[nm]); page.click('[data-act=editTeam]'); page.wait_for_timeout(100); fill(page, {'division': dv}); submit(page)
    go(page, 'standings'); t = text(page); assert 'North' in t and 'South' in t
    assert len(page.locator('#app table').all()) == 2
    before = len(store(page, 'matches'))
    go(page, 'fixtures'); page.click('[data-act=genSched]'); page.wait_for_timeout(100)
    assert page.locator('#dlgForm [name=div]').is_checked()
    submit(page); page.wait_for_timeout(300)
    new = [m for k, m in store(page, 'matches').items()][before:]
    ms = store(page, 'matches'); added = [m for m in ms.values() if m.get('round') == 3]
    assert len(added) == 2 and all({T for T in (m['home'], m['away'])} in ({tid['Alpha'], tid['Bravo']}, {tid['Charlie'], tid['Delta']}) for m in added), added

    # ---------- Swiss
    go(page, 'fixtures'); page.click('[data-act=swiss]'); page.wait_for_timeout(100)
    t = page.inner_text('#dlgForm'); assert 'Swiss pairing: round 4' in t, t
    submit(page); page.wait_for_timeout(200)
    r4 = [m for m in store(page, 'matches').values() if m.get('round') == 4]
    assert len(r4) == 2, r4

    # ---------- team list builder: EuroBowl Human
    go(page, 'lists'); page.click('[data-act=newList]'); page.wait_for_timeout(100)
    fill(page, {'name': 'Euro Humans', 'rules': 'eb26', 'race': 'human'})
    assert 'tier 3' in page.inner_text('#tierHint')
    submit(page); page.wait_for_timeout(200); assert '#list-' in page.url
    lid = page.url.split('#list-')[1]
    def settle():
        page.evaluate('() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))')
    def addpos(i, n=1):
        for _ in range(n): page.click(f'[data-act=lAdd][data-i="{i}"]'); settle()
    addpos(0, 11)  # Human Lineman x11 = 550
    def setstaff(k, target):
        while int(page.inner_text(f'#l-{k}')) < target:
            page.click(f'[data-act=lStaff][data-k={k}][data-d="1"]'); settle()
        while int(page.inner_text(f'#l-{k}')) > target:
            page.click(f'[data-act=lStaff][data-k={k}][data-d="-1"]'); settle()
    setstaff('rr', 3)
    def setsk(i, slot, v):
        page.select_option(f'#l-s{slot}-{i}', v); settle()
    setsk(0, 0, 'Block')             # primary elite 30
    setsk(1, 0, 'Dodge')             # secondary elite 50
    setsk(2, 0, 'Wrestle'); setsk(2, 1, 'Tackle')  # stack 50
    t = text(page)
    assert '700/1080k' in t.replace('\n', '').replace(' ', '') or '700' in t, t[:600]
    page.wait_for_timeout(1300)
    L = store(page, 'lists')[lid]
    assert len(L['players']) == 11 and L['rr'] == 3 and L['players'][2]['skills'] == ['Wrestle', 'Tackle'], L
    assert 'Legal' in text(page), [x for x in text(page).split('\n') if 'fix' in x.lower()][:5]
    # numbers check via meters
    v = page.eval_on_selector_all('#app .tile .v', 'es=>es.map(e=>e.innerText)')
    assert v[0].replace('\n', '') == '700/1080k' and v[1].replace('\n', '') == '130/160k', v
    # 4 secondaries -> error; stack with secondary -> error
    setsk(3, 0, 'Catch'); setsk(4, 0, 'Sidestep'); setsk(5, 0, 'Sprint')
    t = text(page); assert '4 players have a Secondary advancement' in t, t[:800]
    setsk(5, 0, ''); setsk(6, 0, 'Fend'); setsk(6, 1, 'Pro')
    assert '2 players have a Stack' not in text(page)
    # Flowing Funds: one 30k pool that covers going over either budget, no manual split
    tiles = lambda: page.eval_on_selector_all('#app .tile .v', 'es=>es.map(e=>e.innerText.replace(/\\n/g,""))')
    v = tiles(); g, sg = int(v[0].split('/')[0]), int(v[1].split('/')[0])
    assert v[0].endswith('/1080k') and v[1].endswith('/160k') and v[2] == f"{max(0,g-1080)+max(0,sg-160)}/30k", v
    assert page.locator('#l-ff').count() == 0 and 'cover overspend on team budget or Skill Gold automatically' in text(page)
    for i in (6, 4, 3):  # back to Block, Dodge, Wrestle+Tackle = 130k Skill Gold
        if page.locator(f'#l-s1-{i}').count(): setsk(i, 1, '')   # (no second box after a secondary skill)
        setsk(i, 0, '')
    v = tiles(); assert v[1] == '130/160k' and v[2] == '0/30k', v
    setstaff('rr', 8); page.wait_for_timeout(80)                                                  # +250k = 950k
    addpos(0, 3)                                                                                  # +150k = 1100k
    v = tiles(); assert v[0] == '1100/1080k' and v[2] == '20/30k', v
    t = text(page); assert 'Over budget' not in t and '20k of the 30k Flowing Funds used' in t and 'Legal' in t, t[:900]
    assert 'Flowing Funds' in page.text_content('#app .tile:nth-child(1) .k')
    assert page.eval_on_selector('#app .tile .v', 'e=>e.style.color') == 'var(--gold)'
    setsk(3, 0, 'Catch')                                                                          # +40k Skill Gold: 20+10 = 30, still fits
    v = tiles(); assert v[1] == '170/160k' and v[2] == '30/30k' and 'Over budget' not in text(page), v
    setsk(4, 0, 'Sidestep')                                                                       # 20 + 50 = 70 > 30
    t = text(page); assert 'Over budget: 20k over the team budget and 50k over the Skill Gold, 70k in all, but Flowing Funds only cover 30k.' in t, t[:900]
    assert page.eval_on_selector('#app .tile .v', 'e=>e.style.color') == 'var(--red)'
    setsk(4, 0, ''); setsk(3, 0, '')
    for i in (13, 12, 11): page.click(f'[data-act=lDel][data-i="{i}"]'); page.wait_for_timeout(60)
    setstaff('rr', 3); page.wait_for_timeout(80)
    v = tiles(); assert v[0] == '700/1080k' and v[1] == '130/160k', v
    setsk(6, 0, 'Fend'); setsk(6, 1, 'Pro')
    # stars not allowed tier 3
    assert page.locator('[data-act=lStar]').count() == 0 and 'Tiers 1–4 can’t take Star Players' in text(page)
    # reorder by dragging the grip (row 0 -> after row 2), then with the keyboard, then renumber
    sk = lambda: [x.get('skills', []) for x in store(page, 'lists')[lid]['players']]
    page.locator('#l-mv-0').scroll_into_view_if_needed(); page.evaluate('window.scrollBy(0, 150)'); page.wait_for_timeout(100)
    g0 = page.locator('#l-mv-0').bounding_box(); r2 = page.locator('#l-mv-2').bounding_box()
    page.mouse.move(g0['x'] + g0['width'] / 2, g0['y'] + g0['height'] / 2); page.mouse.down()
    for k in range(1, 9): page.mouse.move(g0['x'] + g0['width'] / 2, g0['y'] + (r2['y'] + r2['height'] * 0.8 - g0['y']) * k / 8); page.wait_for_timeout(20)
    page.mouse.up(); page.wait_for_timeout(1400)
    assert sk()[:3] == [['Dodge'], ['Wrestle', 'Tackle'], ['Block']], sk()[:4]
    page.focus('#l-mv-2'); page.keyboard.press('ArrowUp'); page.wait_for_timeout(1400)
    assert sk()[:3] == [['Dodge'], ['Block'], ['Wrestle', 'Tackle']], sk()[:4]
    assert page.evaluate('document.activeElement.id') == 'l-mv-1'
    page.click('[data-act=lRenum]'); page.wait_for_timeout(1400)
    assert [x['num'] for x in store(page, 'lists')[lid]['players']] == list(range(1, 12))
    page.screenshot(path=OUT + '/list-drag.png', full_page=True)
    # print (A4 landscape PDF)
    page.click('[data-act=lPrint]'); page.wait_for_timeout(350)
    sv = page.evaluate('window.__saved')
    assert sv and sv[-1]['filename'] == 'Euro Humans roster.pdf' and sv[-1]['mimeType'] == 'application/pdf', sv[-1]['filename']
    sh = sv[-1]['data']
    assert sh.startswith('%PDF-1.4') and '/MediaBox [0 0 841.89 595.28]' in sh, sh[:400]
    assert 'Euro Humans' in sh and 'Human Lineman' in sh and 'EuroBowl 2026' in sh
    open(OUT + '/sheet.pdf', 'wb').write(sh.encode('latin1'))
    assert sh.index('(POSITION) Tj') < sh.index('(NAME) Tj'), 'position column should come first'
    assert '0.106 0.322 0.659 rg /F3' in sh and '(Block) Tj' in sh and '(Wrestle) Tj' in sh
    assert '0.098 0.447 0.251 rg /F3' in sh and '(Dodge) Tj' in sh
    assert '(SKILL GLOSSARY) Tj' in sh and 'Skill Glossary' in sh
    assert 'primary skill' not in sh and '(HALF 1) Tj' not in sh and 'Printed ' not in sh
    # switch ruleset to World Cup -> Human 1100 / 52 SPP, 1 stack
    page.select_option('#l-rules', 'wc27'); page.wait_for_timeout(120)
    v = page.eval_on_selector_all('#app .tile .v', 'es=>es.map(e=>e.innerText.replace(/\\n/g,""))')
    # skills: p0 Block 6+2=8; p1 Dodge sec 10+2=12; p2 Wrestle6+Tackle8=14; p6 Fend6+Pro8=14 -> 48
    assert v[0] == '700/1100k' and v[1] == '48/52 SPP' and len(v) == 4, v
    t = text(page); assert '2 players have two skills: this team may stack on 1 player' in t, t[:900]

    # ---------- WC Black Orc with stars & tax
    go(page, 'lists'); page.click('[data-act=newList]'); page.wait_for_timeout(100)
    fill(page, {'name': 'WC Orcs', 'rules': 'wc27', 'race': 'black-orc'}); submit(page); page.wait_for_timeout(200)
    lid2 = page.url.split('#list-')[1]
    addpos(0, 5); addpos(1, 6)   # 5 bruisers 225 + 6 black orcs 540 = 765
    assert page.locator('.posgrid [data-act=lStar]').count() == 1
    page.click('[data-act=lStar]'); page.wait_for_timeout(100)
    assert dlg_open(page)
    dt = page.inner_text('#dlg')
    assert 'Nobbla Blackwart' in dt and 'Varag Ghoul-Chewer' in dt and 'Banned in World Cup 2027' in dt
    assert page.locator('#spList [data-sp-add="Morg \'n\' Thorg"]').count() == 1   # allowed again in rules pack v3.2
    page.click('[data-sp-add="Nobbla Blackwart"]'); page.wait_for_timeout(120)
    assert not dlg_open(page)
    v = page.eval_on_selector_all('#app .tile .v', 'es=>es.map(e=>e.innerText.replace(/\\n/g,""))')
    assert v[0] == '885/1180k' and v[1] == '18/72 SPP', v
    assert 'Nobbla Blackwart' in text(page) and 'Chainsaw' in text(page)
    page.click('[data-act=lStarDel][data-i="0"]'); page.wait_for_timeout(100)
    page.click('[data-act=lStar]'); page.wait_for_timeout(100)
    page.click('[data-sp-add="Varag Ghoul-Chewer"]'); page.wait_for_timeout(120)
    v = page.eval_on_selector_all('#app .tile .v', 'es=>es.map(e=>e.innerText.replace(/\\n/g,""))')
    assert v[0] == '1025/1180k' and v[1] == '24/72 SPP', v
    page.click('[data-act=lStar]'); page.wait_for_timeout(100)
    page.click('[data-sp-add="Akhorne the Squirrel"]'); page.wait_for_timeout(120)
    v = page.eval_on_selector_all('#app .tile .v', 'es=>es.map(e=>e.innerText.replace(/\\n/g,""))')
    assert v[0] == '1105/1180k' and v[1] == '32/72 SPP', v   # World Cup 2027 v3.2 taxes cumulative Star Player cost: 260k + 80k = 340k -> 32 SPP
    assert page.locator('[data-act=lStar]').is_disabled()
    page.click('[data-act=lStarDel][data-i="1"]'); page.wait_for_timeout(100)
    setsk(5, 0, 'Guard'); setsk(5, 1, 'Mighty Blow'); setsk(6, 0, 'Stand Firm'); setsk(6, 1, 'Juggernaut')
    t = text(page); assert 'may stack on 1 player (each Star Player uses one)' in t, t[:900]
    # big guy / position max
    addpos(2); assert 'Trained Troll' in text(page)
    assert page.locator('[data-act=lAdd][data-i="2"]').is_disabled()
    # inducement: bribes cheaper (and up to 6) with Bribery and Corruption; blocked when out of gold
    assert 'Bribes (50k, 0-6)' in text(page) and page.is_disabled('[data-act=lInd][data-k=bribes][data-d="1"]')   # 1140/1180k: only 40k left
    page.click('[data-act=lStarDel][data-i="0"]'); settle()                                                       # remove Varag (260k) -> 880/1180k (300k left = 6 bribes)
    for _ in range(6): page.click('[data-act=lInd][data-k=bribes][data-d="1"]'); settle()
    assert page.inner_text('#l-ind-bribes') == '6' and page.is_disabled('[data-act=lInd][data-k=bribes][data-d="1"]') and 'Bribes: at most' not in text(page)
    page.wait_for_timeout(1300); assert store(page, 'lists')[lid2]['ind']['bribes'] == 6
    for _ in range(6): page.click('[data-act=lInd][data-k=bribes][data-d="-1"]'); settle()
    page.select_option('#l-rules', 'eb26'); page.wait_for_timeout(150)   # EuroBowl: Dodgy League Rep 80k for these teams
    assert 'Dodgy League Rep (80k, 0-1)' in text(page) and 'Wandering Apothecaries (100k, 0-2)' in text(page)
    page.select_option('#l-rules', 'wc27'); page.wait_for_timeout(150)

    # ---------- EB Ogre stars + Snotling insignificant
    go(page, 'lists'); page.click('[data-act=newList]'); page.wait_for_timeout(100)
    fill(page, {'name': 'Gut', 'rules': 'eb26', 'race': 'ogre'}); submit(page); page.wait_for_timeout(200)
    addpos(0, 6); addpos(1, 5)
    page.click('[data-act=lStar]'); page.wait_for_timeout(100)
    assert page.locator('#spList [data-sp-add="Morg \'n\' Thorg"]').count() == 0
    assert 'Banned in EuroBowl 2026' in page.inner_text('#dlg')
    page.click('[data-sp-add="Akhorne the Squirrel"]'); page.wait_for_timeout(100)
    page.click('[data-act=lStar]'); page.wait_for_timeout(100)
    assert page.locator('[data-sp-add="Grak & Crumbleberry"]').is_disabled()
    page.click('[data-sp-add="Fungus the Loon"]'); page.wait_for_timeout(100)
    v = page.eval_on_selector_all('#app .tile .v', 'es=>es.map(e=>e.innerText.replace(/\\n/g,""))')
    assert v[1] == '80/270k' and v[2] == '0/50k', v  # 2 veterans x 40k; Flowing Funds are a separate pool
    assert page.locator('[data-act=lStar]').is_disabled()
    page.click('[data-act=lStarDel][data-i="1"]'); page.wait_for_timeout(80)
    page.click('[data-act=lStarDel][data-i="0"]'); page.wait_for_timeout(80)
    page.click('[data-act=lStar]'); page.wait_for_timeout(100)
    page.click('[data-sp-add="Grak & Crumbleberry"]'); page.wait_for_timeout(100)
    t = text(page); assert 'Grak' in t and 'Crumbleberry' in t
    v = page.eval_on_selector_all('#app .tile .v', 'es=>es.map(e=>e.innerText.replace(/\\n/g,""))')
    assert v[1] == '80/270k' and '+2★' in v[3], v
    assert page.locator('[data-act=lStar]').is_disabled()
    go(page, 'lists'); page.click('[data-act=newList]'); page.wait_for_timeout(100)
    fill(page, {'name': 'Snots', 'rules': 'eb26', 'race': 'snotling'}); submit(page); page.wait_for_timeout(200)
    addpos(0, 7); addpos(1, 2); addpos(2, 2)
    assert 'More players with the Insignificant trait' in text(page)
    addpos(3, 2); addpos(4, 1)
    assert 'More players with the Insignificant trait' not in text(page)

    for h in ['home', 'standings', 'fixtures', 'teams', 'playoffs', 'leaders', 'lists', 'league', 'list-' + lid, 'list-' + lid2, 'team-' + tid['Alpha']]:
        go(page, h); assert 'Something went wrong' not in text(page), h
    go(page, 'team-' + tid['Alpha']); page.click('[data-act=teamPrint]'); page.wait_for_timeout(350)
    svt = page.evaluate('window.__saved')[-1]
    assert svt['filename'] == 'Alpha roster.pdf' and svt['mimeType'] == 'application/pdf' and svt['data'].startswith('%PDF-1.4') and '/MediaBox [0 0 841.89 595.28]' in svt['data'], svt['filename']
    open(OUT + '/teamsheet.pdf', 'wb').write(svt['data'].encode('latin1'))
    for theme in ['light', 'dark']:
        page.evaluate(f'document.documentElement.dataset.theme="{theme}"')
        go(page, 'list-' + lid); page.screenshot(path=OUT + f'/b-{theme}.png', full_page=True)
    go(page, 'standings'); page.screenshot(path=OUT + '/b-standings.png', full_page=True)
    # viewer mode after a refused write
    page.evaluate('window.__denyWrites=true'); go(page, 'list-' + lid)
    page.fill('#l-name', 'Changed'); page.wait_for_timeout(1500)
    assert page.locator('#l-name').is_disabled() and page.locator('[data-act=lPrint]').count() == 1 and page.locator('[data-act=lAdd]').first.is_disabled()
    n0 = len(page.evaluate('window.__saved')); page.click('[data-act=lPrint]'); page.wait_for_timeout(350)
    assert len(page.evaluate('window.__saved')) == n0 + 1
    page.set_viewport_size({'width': 380, 'height': 800})
    for h in ['list-' + lid, 'lists', 'standings']:
        go(page, h); sw = page.evaluate('document.documentElement.scrollWidth'); assert sw <= 381, (h, sw)
        page.screenshot(path=OUT + f'/bm-{h[:5]}.png', full_page=True)
    b.close()
print('ERRORS', errors)
