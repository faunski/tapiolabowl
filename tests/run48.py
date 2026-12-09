# Compact post-game layout and collapsible, roster-like MVP nominee selector with positionals, stats, SPP, match highlights, injuries, and skills.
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
def store(page, col):
    d = page.evaluate('Object.fromEntries([...window.__store.entries()])')
    return {k[len(col) + 1:]: v for k, v in d.items() if k.startswith(col + '/') and k.count('/') == col.count('/') + 1}
def text(page): return page.inner_text('#app')
def submit(page): page.click('#dsub'); page.wait_for_timeout(300)
def no_overflow(page):
    w = page.evaluate('document.documentElement.scrollWidth')
    assert w <= 391, w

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
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'Season 1', 'started': True})
    put(page, 'teams/reds', {'name': 'Reikland Reavers', 'raceKey': 'human', 'race': 'Human', 'rerolls': 3, 'rerollCost': 50, 'fans': 3, 'ownerId': 'own', 'c1': '#aa2222', 'c2': '#ffffff'})
    put(page, 'teams/blues', {'name': 'Orcland Raiders', 'raceKey': 'orc', 'race': 'Orc', 'rerolls': 2, 'rerollCost': 60, 'fans': 2, 'ownerId': 'own', 'c1': '#2233aa', 'c2': '#ffffff'})
    put(page, 'ledger/l1', {'teamId': 'reds', 'amount': 240, 'note': 'Start', 'date': '2026-12-01', 'at': 1})
    put(page, 'ledger/l2', {'teamId': 'blues', 'amount': 60, 'note': 'Start', 'date': '2026-12-01', 'at': 1})

    humans = [
        ('r0', 1, 'Griff Oberwald Jr', 'Blitzer', 7, 3, 3, 4, 9, 85, 'Block', [{'vt': 'p', 'skill': 'Dodge', 'spp': 6}]),
        ('r1', 2, 'Helmut Thrower', 'Thrower', 6, 3, 3, 2, 9, 80, 'Pass, Sure Hands', []),
        ('r2', 3, 'Sammy Catcher', 'Catcher', 8, 2, 3, 5, 8, 65, 'Catch, Dodge', []),
        ('r3', 4, 'Grimm Crunch', 'Ogre', 5, 5, 4, 5, 10, 140, 'Bone Head, Loner (4+), Mighty Blow, Thick Skull', []),
        ('r4', 5, 'Hans Line', 'Human Lineman', 6, 3, 3, 4, 9, 50, '', []),
        ('r5', 6, 'Karl Line', 'Human Lineman', 6, 3, 3, 4, 9, 50, 'Wrestle', []),
        ('r6', 7, 'Otto Line', 'Human Lineman', 6, 3, 3, 4, 9, 50, 'Loner (4+)', []),
    ]
    for idx, (pid, num, name, pos, ma, st, ag, pa, av, cost, sk, adv) in enumerate(humans):
        doc = {'teamId': 'reds', 'ord': idx, 'num': num, 'name': name, 'pos': pos, 'posKey': pos, 'ma': ma, 'st': st, 'ag': ag, 'pa': pa, 'av': av, 'cost': cost, 'skills': sk, 'status': 'active', 'adv': adv}
        if pid == 'r0':
            doc['sppAdj'] = 6
        if pid == 'r6':
            doc['journeyman'] = True
            doc['jmMatch'] = 'm1'
        put(page, 'players/' + pid, doc)

    orcs = [
        ('b0', 1, 'Varag Bash', 'Big Un Blocker', 5, 4, 4, 6, 10, 95, 'Animosity (Big Un Blockers), Mighty Blow', []),
        ('b1', 2, 'Ugluk Guard', 'Black Orc', 4, 4, 4, 5, 10, 90, 'Brawler, Grab', []),
        ('b2', 3, 'Skarsnik', 'Goblin', 6, 2, 3, 4, 8, 40, 'Dodge, Right Stuff, Stunty', []),
        ('b3', 4, 'Gorgutz', 'Blitzer', 6, 3, 3, 4, 9, 85, 'Block', []),
        ('b4', 5, 'Morg', 'Orc Lineman', 5, 3, 3, 4, 10, 50, '', []),
        ('b5', 6, 'Grish', 'Orc Lineman', 5, 3, 3, 4, 10, 50, '', []),
        ('b6', 7, 'Zog', 'Orc Lineman', 5, 3, 3, 4, 10, 50, '', []),
    ]
    for idx, (pid, num, name, pos, ma, st, ag, pa, av, cost, sk, adv) in enumerate(orcs):
        put(page, 'players/' + pid, {'teamId': 'blues', 'ord': idx, 'num': num, 'name': name, 'pos': pos, 'posKey': pos, 'ma': ma, 'st': st, 'ag': ag, 'pa': pa, 'av': av, 'cost': cost, 'skills': sk, 'status': 'active', 'adv': adv})

    put(page, 'matches/m1', {
        'kind': 'league', 'round': 3, 'date': '2026-12-08', 'home': 'reds', 'away': 'blues',
        'status': 'scheduled', 'phase': 'live', 'createdAt': 1,
        'pre': {'ffH': 4, 'ffA': 3, 'plH': [p[0] for p in humans], 'plA': [p[0] for p in orcs]},
        'live': {'on': True, 'half': 2, 'turnH': 8, 'turnA': 8, 'active': ''}
    })
    events = [
        ('e1', {'t': 'td', 'team': 'h', 'pid': 'r0', 'half': 1, 'turn': 4, 'at': 10}),
        ('e2', {'t': 'cp', 'team': 'h', 'pid': 'r1', 'half': 1, 'turn': 4, 'at': 11}),
        ('e3', {'t': 'cas', 'team': 'h', 'pid': 'r3', 'vpid': 'b4', 'out': 'dead', 'spp': True, 'half': 1, 'turn': 6, 'at': 12}),
        ('e4', {'t': 'cas', 'team': 'a', 'pid': 'b0', 'vpid': 'r5', 'out': 'si', 'spp': True, 'half': 2, 'turn': 3, 'at': 13}),
        ('e5', {'t': 'td', 'team': 'a', 'pid': 'b3', 'half': 2, 'turn': 7, 'at': 14}),
    ]
    for eid, ev in events:
        put(page, 'matches/m1/events/' + eid, ev)

    go(page, 'live-m1')
    page.click('[data-act=endLive]'); page.wait_for_timeout(150); submit(page); page.wait_for_timeout(350)
    assert '#post-m1' in page.url, page.url

    # ---------- 1. Desktop (1280x900) compact layout assertions ----------
    hcas_bb = page.locator('#po-hcas').bounding_box()
    date_bb = page.locator('#po-date').bounding_box()
    conc_bb = page.locator('#po-conc').bounding_box()
    tgrid_bb = page.locator('.po-out .tgrid').bounding_box()
    assert date_bb['x'] > hcas_bb['x'] + hcas_bb['width'] - 1, (hcas_bb, date_bb)
    assert conc_bb['x'] > hcas_bb['x'] + hcas_bb['width'] - 1, (hcas_bb, conc_bb)
    assert date_bb['y'] + date_bb['height'] > tgrid_bb['y'] and date_bb['y'] < tgrid_bb['y'] + tgrid_bb['height'], (tgrid_bb, date_bb)

    # 2. Winnings: single compact .po-win with both teams, fan factors, stalling, and winnings math
    assert page.locator('.po-win .po-win-row').count() == 2
    assert '55k' in page.locator('.po-win').inner_text()
    page.check('[data-po=stallA]'); page.wait_for_timeout(150)
    assert '45k' in page.locator('.po-win').inner_text()
    page.uncheck('[data-po=stallA]'); page.wait_for_timeout(150)

    # 4. Dedicated fans and 5. Expensive mistakes sit side-by-side
    c4_bb = page.locator('section.card:has(h3:text("4. Dedicated fans"))').bounding_box()
    c5_bb = page.locator('section.card:has(h3:text("5. Expensive mistakes"))').bounding_box()
    assert abs(c4_bb['y'] - c5_bb['y']) < 5 and c5_bb['x'] > c4_bb['x'], (c4_bb, c5_bb)

    # 6. After saving and 7. Match story sit side-by-side
    c6_bb = page.locator('section.card:has(h3:text("6. After saving"))').bounding_box()
    c7_bb = page.locator('section.card:has(h3:text("7. Match story"))').bounding_box()
    assert abs(c6_bb['y'] - c7_bb['y']) < 5 and c7_bb['x'] > c6_bb['x'], (c6_bb, c7_bb)

    # ---------- 2. Collapsible MVP roster assertions ----------
    assert page.evaluate('document.getElementById("mvpfold-h").open') is False
    sum_h = page.inner_text('#mvpfold-h summary')
    assert '6/6 nominated' in sum_h and '7 played' in sum_h, sum_h

    chips_loc = page.locator('#mvpfold-h + .mvp-chips')
    assert chips_loc.is_visible()
    chips_txt = chips_loc.inner_text()
    for pos in ['Blitzer', 'Thrower', 'Catcher', 'Ogre', 'Human Lineman']:
        assert pos in chips_txt, (pos, chips_txt)

    # Screenshot collapsed dark desktop
    page.screenshot(path=OUT + '/post-compact-dark.png', full_page=True)

    # Open #mvpfold-h
    page.click('#mvpfold-h summary'); page.wait_for_timeout(150)
    assert page.evaluate('document.getElementById("mvpfold-h").open') is True
    assert not chips_loc.is_visible()

    rows_h = page.locator('#mvpfold-h .plr.mvp-r')
    assert rows_h.count() == 7
    r0_txt = page.locator('#mvpfold-h .plr[data-pid=r0]').inner_text()
    assert 'Griff Oberwald Jr' in r0_txt and 'Blitzer' in r0_txt and '1 TD' in r0_txt and 'Block' in r0_txt and 'Dodge' in r0_txt, r0_txt
    assert page.locator('#mvpfold-h .plr[data-pid=r0] .plst span').all_inner_texts() == ['MA\n7', 'ST\n3', 'AG\n3+', 'PA\n4+', 'AV\n9+', 'SPP\n3'], page.locator('#mvpfold-h .plr[data-pid=r0] .plst span').all_inner_texts()
    r3_txt = page.locator('#mvpfold-h .plr[data-pid=r3]').inner_text()
    assert 'Ogre' in r3_txt and '1 CAS' in r3_txt and 'Mighty Blow' in r3_txt, r3_txt
    r5_txt = page.locator('#mvpfold-h .plr[data-pid=r5]').inner_text()
    assert 'Human Lineman' in r5_txt and 'MNG' in r5_txt, r5_txt
    r6_txt = page.locator('#mvpfold-h .plr[data-pid=r6]').inner_text()
    assert 'Journeyman' in r6_txt, r6_txt
    b4_txt = page.locator('#mvpfold-a .plr[data-pid=b4]').text_content()
    assert 'Dead' in b4_txt and 'Orc Lineman' in b4_txt, b4_txt

    # Toggling a nominee checkbox updates count and keeps #mvpfold-h open across re-render
    page.uncheck('#mvpfold-h [data-nom=h][value=r4]'); page.wait_for_timeout(150)
    assert page.evaluate('document.getElementById("mvpfold-h").open') is True
    assert '5/6 nominated' in page.inner_text('#mvpfold-h summary')
    page.check('#mvpfold-h [data-nom=h][value=r6]'); page.wait_for_timeout(150)
    assert page.evaluate('document.getElementById("mvpfold-h").open') is True
    assert '6/6 nominated' in page.inner_text('#mvpfold-h summary')

    # Clicking a skill link opens #skPop without toggling that player's checkbox
    r0_cb = page.locator('#mvpfold-h [data-nom=h][value=r0]')
    before_checked = r0_cb.is_checked()
    page.click('#mvpfold-h .plr[data-pid=r0] a.skl >> nth=0'); page.wait_for_timeout(150)
    assert page.locator('#skPop').is_visible()
    assert r0_cb.is_checked() == before_checked
    page.click('#skPop .x'); page.wait_for_timeout(100)

    # Screenshots with #mvpfold-h open (dark and light desktop)
    page.evaluate('window.scrollTo(0,0)'); page.wait_for_timeout(100)
    page.screenshot(path=OUT + '/post-compact-dark-open.png', full_page=True)
    page.evaluate("document.documentElement.dataset.theme='light'"); page.wait_for_timeout(100)
    page.screenshot(path=OUT + '/post-compact-light.png', full_page=True)

    # ---------- 3. Phone (390x844) screenshots & overflow check ----------
    page.set_viewport_size({'width': 390, 'height': 844}); page.evaluate('window.scrollTo(0,0)'); page.wait_for_timeout(200)
    no_overflow(page)
    page.screenshot(path=OUT + '/post-compact-390-open.png', full_page=True)
    page.click('#mvpfold-h summary'); page.wait_for_timeout(120)
    page.evaluate("document.documentElement.dataset.theme='dark';window.scrollTo(0,0)"); page.wait_for_timeout(100)
    no_overflow(page)
    page.screenshot(path=OUT + '/post-compact-390.png', full_page=True)

    # ---------- 4. Rolling MVP locks checkboxes, shows positional in .mvpres, hides .mvp-chips ----------
    page.set_viewport_size({'width': 1280, 'height': 900}); page.wait_for_timeout(150)
    page.click('[data-act=mvpRoll][data-k=h]'); page.wait_for_timeout(250)
    assert page.locator('#mvpfold-h + .mvp-chips').count() == 0
    assert page.eval_on_selector_all('[data-nom=h]', 'es=>es.every(e=>e.disabled)')
    mvp_res_txt = page.locator('.mvpres').first.inner_text()
    assert any(pos in mvp_res_txt for pos in ['Blitzer', 'Thrower', 'Catcher', 'Ogre', 'Human Lineman']), mvp_res_txt

    b.close()
print('ERRORS', errors)
