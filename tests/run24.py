# Team page title (league place with a trophy for the top three, race link), race pages, changing race (starts the team again), and the team edit lock once the league has started.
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

def money(page, tid):   # the treasury as the team page shows it
    if not page.url.endswith('#team-' + tid): go(page, 'team-' + tid); page.wait_for_timeout(150)
    v = page.eval_on_selector_all('#app .tile', "ts=>ts.filter(t=>/Treasury/i.test(t.querySelector('.k')?.innerText||'')).map(t=>t.querySelector('.v').innerText)")
    assert len(v) == 1, v
    return int(v[0].lower().replace(',', '').replace('k', '').replace('−', '-').strip())
def head(page): return page.eval_on_selector('#app .teamhead', '''e=>{const r=e.querySelector('.thrank'),b=e.getBoundingClientRect(),rb=r?.getBoundingClientRect(),tr=r?.querySelector('.trophy path');
    return {rank:r?.querySelector('b').innerText||null,trophy:tr?tr.getAttribute('fill'):null,right:r?Math.round(b.right-rb.right):null,race:e.querySelector('.racelink')?.innerText.replace('›','').trim(),
      href:e.querySelector('a.racelink')?.getAttribute('href')||null,raceFs:parseFloat(getComputedStyle(e.querySelector('.racelink')).fontSize)}}''')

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
    put(page, 'members/c1', {'name': 'Coach One', 'createdAt': 2}); put(page, 'roles/c1', {'role': 'coach'})
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'Season 1'})
    teams = [('t1', 'Vikings', 'norse', 'Norse'), ('t2', 'Gobbos', 'goblin', 'Goblin'), ('t3', 'Elves', 'wood-elf', 'Wood Elf'), ('t4', 'Reds', 'human', 'Human'), ('t5', 'Newbies', 'orc', 'Orc')]
    for i, (k, n, rk, r) in enumerate(teams):
        put(page, f'teams/{k}', {'name': n, 'raceKey': rk, 'race': r, 'rerolls': 0, 'rerollCost': 60, 'fans': 1, 'ownerId': 'c1' if k == 't4' else 'own', 'c1': '#aa2222', 'c2': '#ffffff', 'createdAt': i})
    # results: t1 > t2 > t3 > t4 in the table; t5 hasn't played
    res = [('m1', 't1', 't2', 2, 0), ('m2', 't1', 't3', 1, 0), ('m3', 't2', 't3', 1, 0), ('m4', 't3', 't4', 1, 0), ('m5', 't1', 't4', 3, 0), ('m6', 't2', 't4', 2, 1)]
    for i, (m, h, a, hs, as_) in enumerate(res):
        put(page, f'matches/{m}', {'kind': 'league', 'round': 1, 'date': '2026-12-01', 'home': h, 'away': a, 'status': 'played', 'hs': hs, 'as': as_, 'createdAt': i})
    as_user(page, 'own', True, 'team-t1'); page.wait_for_timeout(300)

    # ---------- team title: place in the league on the right, a trophy for the top three
    want = {'t1': ('1st', '#d4a017'), 't2': ('2nd', '#a8b0b8'), 't3': ('3rd', '#b8733a'), 't4': ('5th', None)}   # behind the team with no games (same points, better TD difference)
    for k, (rk, tc) in want.items():
        go(page, f'team-{k}'); page.wait_for_timeout(150); h = head(page)
        assert h['rank'] == rk and h['trophy'] == tc and h['right'] is not None and h['right'] < 30, (k, h)
    go(page, 'team-t5'); h = head(page); assert h['rank'] is None, h   # no games yet: no place shown
    go(page, 'team-t1'); h = head(page)
    assert h['race'] == 'Norse' and h['href'] == '#race-norse' and h['raceFs'] >= 18, h   # the race, bigger, links to its page
    assert 'in the league' not in page.inner_text('#app .teamhead .sub')   # the place moved out of the small text
    page.screenshot(path=OUT + '/teamhead-light.png')
    page.evaluate('document.documentElement.dataset.theme="dark"'); go(page, 'team-t2'); page.screenshot(path=OUT + '/teamhead-dark.png'); page.evaluate('document.documentElement.dataset.theme="light"')

    # ---------- race page
    go(page, 'team-t1'); page.click('#app a.racelink'); page.wait_for_timeout(300)
    assert page.url.endswith('#race-norse') and page.inner_text('#app h1') == 'Norse', (page.url, page.eval_on_selector_all('#app h1', 'es=>es.map(e=>e.innerText)'))
    R = page.evaluate("({...TEAMS.norse,lore:RACE_LORE.norse})")
    t = page.inner_text('#app')
    assert R['lore'][0] in t and R['lore'][1] in t and 'Favoured of Khorne' in t and '60k each' in t and 'Allowed' in t, t[:600]
    rows = page.eval_on_selector_all('#app table.rpos tbody tr', 'rs=>rs.map(r=>[...r.cells].map(c=>c.innerText.trim()))')
    assert len(rows) == len(R['p']), rows
    for row, q in zip(rows, R['p']):
        pa = '–' if q['pa'] is None else f"{q['pa']}+"
        assert row[0] == str(q['max']) and row[1].startswith(q['n']) and row[2] == f"{q['cost']}k" and row[3:8] == [str(q['ma']), str(q['st']), f"{q['ag']}+", pa, f"{q['av']}+"] and row[8] == (q['sk'] or '–'), (row, q)
        assert row[9] == (q['pri'] or '–') and row[10] == (q['sec'] or '–'), (row, q)
    assert page.locator('#app .rteams a[href="#team-t1"]').count() == 1   # this league's Norse teams
    assert page.locator('#tabs a[href="#teams"][aria-current=page]').count() == 1
    assert 'pitch-bg.webp' in page.evaluate("getComputedStyle(document.querySelector('.bgart'),'::before').backgroundImage")
    page.screenshot(path=OUT + '/race-light.png', full_page=True)
    page.select_option('#raceSel', 'lizardmen'); page.wait_for_timeout(300)
    assert page.url.endswith('#race-lizardmen') and page.inner_text('#app h1') == 'Lizardmen' and 'Big Guy' not in page.inner_text('#app .rfacts')
    go(page, 'race-chaos-chosen'); page.wait_for_function('document.querySelector("#app h1")?.innerText==="Chaos Chosen"'); assert 'Up to 1 in total' in page.inner_text('#app .rfacts') and page.locator('#app .rpos .pill').count() == 3   # Big Guy limit
    go(page, 'race-shambling-undead'); page.wait_for_function('document.querySelector("#app h1")?.innerText==="Shambling Undead"'); assert 'Not allowed' in page.inner_text('#app .rfacts')
    go(page, 'race-nonsense'); assert "There's no such race" in page.inner_text('#app')
    # every race has its lore, page and table
    keys = page.evaluate('TEAM_KEYS')
    for k in keys:
        go(page, f'race-{k}')
        n = page.evaluate(f"[RACE_LORE['{k}']?.[0]?.length||0,RACE_LORE['{k}']?.[1]?.length||0,document.querySelectorAll('#app table.rpos tbody tr').length,TEAMS['{k}'].p.length]")
        assert n[0] > 60 and n[1] > 40 and n[2] == n[3], (k, n)
    go(page, 'race-norse'); page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(150); page.screenshot(path=OUT + '/race-dark.png'); page.evaluate('document.documentElement.dataset.theme="light"')

    # ---------- edit team: no "Third Season" in the roster label
    go(page, 'team-t5'); page.click('[data-act=editTeam]'); page.wait_for_timeout(250)
    lab = page.inner_text('#dlgForm label:has([name=raceKey])'); assert lab.startswith('Team roster') and 'Third Season' not in lab, lab
    page.keyboard.press('Escape'); page.wait_for_timeout(150)

    # ---------- changing race starts the team again (before the league starts, the team's own coach can do it)
    base = {'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 50, 'skills': '', 'status': 'active', 'teamId': 't4'}
    put(page, 'players/p1', {**base, 'num': 1, 'name': 'Red One', 'posKey': 'Human Lineman', 'pos': 'Human Lineman'})
    put(page, 'players/p2', {**base, 'num': 2, 'name': 'Red Two', 'posKey': 'Human Blitzer', 'pos': 'Human Blitzer', 'cost': 85})
    put(page, 'players/p3', {**base, 'num': 3, 'name': 'Red Three', 'posKey': 'Human Lineman', 'pos': 'Human Lineman', 'status': 'dead'})
    put(page, 'matches/m4', {**store(page, 'matches')['m4'], 'stats': {'p2': {'td': 1}}})   # p2 has match history
    put(page, 'teams/t4', {**store(page, 'teams')['t4'], 'rerolls': 2, 'assistants': 1, 'cheerleaders': 1, 'apothecary': True, 'fans': 3, 'staffPaid': {'fans': [10, 10]}, 'inducements': [{'id': 'i1', 'name': 'Bribes', 'cost': 100, 'qty': 1}]})
    put(page, 'ledger/l1', {'teamId': 't4', 'amount': 1000, 'note': 'Starting treasury', 'date': '2026-11-01', 'at': 1})
    put(page, 'ledger/l2', {'teamId': 't4', 'amount': -735, 'note': 'Hires', 'date': '2026-11-01', 'at': 2})
    as_user(page, 'c1', False, 'team-t4'); page.wait_for_timeout(300)
    before = money(page, 't4'); assert before != 1000, before
    page.click('[data-act=editTeam]'); page.wait_for_timeout(250)
    assert not page.locator('#dlgForm [name=raceKey]').is_disabled() and page.locator('#raceWarn').is_hidden()   # coach can change the race; no warning yet
    page.select_option('#dlgForm [name=raceKey]', 'dwarf'); page.wait_for_timeout(150)
    w = page.inner_text('#raceWarn'); assert page.locator('#raceWarn').is_visible() and 'All 3 players are removed' in w and '1 with match history stays on record as released' in w and 'back to 1,000k' in w and "it's 265k now" in w, w
    page.screenshot(path=OUT + '/race-change-warning.png')
    submit(page); assert dlg(page) and 'Tick the box' in page.inner_text('#dlgErr, #dlg'), 'saved without the tick'
    st = store(page, 'teams')['t4']; assert st['raceKey'] == 'human' and st['rerolls'] == 2   # nothing changed yet
    page.select_option('#dlgForm [name=raceKey]', 'human'); page.wait_for_timeout(100); assert page.locator('#raceWarn').is_hidden() and not page.is_checked('#dlgForm [name=raceOk]')   # back: no warning
    page.select_option('#dlgForm [name=raceKey]', 'dwarf'); page.check('#dlgForm [name=raceOk]'); submit(page); page.wait_for_timeout(500)
    assert not dlg(page), page.inner_text('#dlg')
    st = store(page, 'teams')['t4']
    assert st['raceKey'] == 'dwarf' and st['race'] == 'Dwarf' and st['rerollCost'] == 60 and st['brutes'] is True, st
    assert (st['rerolls'], st['assistants'], st['cheerleaders'], st['apothecary'], st['fans'], st['staffPaid'], st['inducements']) == (0, 0, 0, False, 1, {}, []), st
    pl = store(page, 'players'); assert 'p1' not in pl and 'p3' not in pl and pl['p2']['status'] == 'released', pl   # unused players gone, the one with history kept as released
    assert money(page, 't4') == 1000, money(page, 't4')
    led = [x for x in store(page, 'ledger').values() if x['teamId'] == 't4' and 'Race changed to Dwarf' in x['note']]; assert len(led) == 1 and led[0]['amount'] == 1000 - before, led
    assert 'Dwarf' in head(page)['race']
    # same race again: nothing reset (e.g. just renaming the team)
    page.click('[data-act=editTeam]'); page.wait_for_timeout(250); page.fill('#dlgForm [name=name]', 'Red Dwarfs'); submit(page); page.wait_for_timeout(400)
    assert store(page, 'teams')['t4']['name'] == 'Red Dwarfs' and money(page, 't4') == 1000 and len(store(page, 'ledger')) == 3

    # ---------- the league starts: the coach can only change the notes; the commissioner can change everything
    as_user(page, 'own', True, 'team-t4'); put(page, 'league/main', {**store(page, 'league')['main'], 'started': True}); page.wait_for_timeout(200)
    as_user(page, 'c1', False, 'team-t4'); page.wait_for_timeout(300)
    page.click('[data-act=editTeam]'); page.wait_for_timeout(250)
    assert page.locator('#teamLocked').is_visible() and 'only the motto and notes' in page.inner_text('#teamLocked')
    dis = page.eval_on_selector_all('#dlgForm input, #dlgForm select, #dlgForm textarea', 'es=>es.filter(e=>!e.disabled).map(e=>e.name)')
    assert dis == ['motto', 'mottoFont', 'notes'], dis   # only the motto, motto font and notes stay editable
    page.screenshot(path=OUT + '/team-edit-locked.png')
    page.fill('#dlgForm [name=notes]', 'Bring snacks'); submit(page); page.wait_for_timeout(400)
    st = store(page, 'teams')['t4']; assert st['notes'] == 'Bring snacks' and st['name'] == 'Red Dwarfs' and st['raceKey'] == 'dwarf', st
    as_user(page, 'own', True, 'team-t4'); page.wait_for_timeout(300)
    page.click('[data-act=editTeam]'); page.wait_for_timeout(250)
    assert page.locator('#teamLocked').count() == 0 and not page.locator('#dlgForm [name=name]').is_disabled() and not page.locator('#dlgForm [name=raceKey]').is_disabled()
    page.fill('#dlgForm [name=name]', 'Red Dwarves'); submit(page); page.wait_for_timeout(400)
    assert store(page, 'teams')['t4']['name'] == 'Red Dwarves'

    # ---------- phone
    page.set_viewport_size({'width': 390, 'height': 844}); go(page, 'team-t1'); page.wait_for_timeout(200)
    assert page.evaluate('document.documentElement.scrollWidth') <= 390
    hb = page.locator('#app .teamhead').bounding_box(); rb = page.locator('#app .thrank').bounding_box()
    assert rb['x'] >= hb['x'] and rb['x'] + rb['width'] <= hb['x'] + hb['width'] + 1, (hb, rb)
    page.screenshot(path=OUT + '/teamhead-390.png')
    go(page, 'race-norse'); page.wait_for_timeout(200)
    assert page.evaluate('document.documentElement.scrollWidth') <= 390
    page.screenshot(path=OUT + '/race-390.png', full_page=True)
    b.close()
print('ERRORS', errors)
