# One-off team list page: Stat block and printable roster at the top right, compact staff and inducement cards (unavailable inducements folded away); the profile shows each team list once, not every variant; season awards are compact and sit below the SPP, touchdown and casualty leader lists.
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
def put(page, path, obj): page.evaluate("([p,o])=>window.claude.use('db').then(db=>db.doc(p).set(o))", [path, obj]); page.wait_for_timeout(30)
def fill(page, values):
    for name, val in values.items():
        if name == 'from': page.check(f'#dlgForm [name="from"][value="{val}"]'); continue
        loc = page.locator(f'#dlgForm [name="{name}"]'); t = loc.get_attribute('type'); tag = loc.evaluate('e=>e.tagName')
        if t == 'checkbox':
            if bool(val) != loc.is_checked(): loc.click()
        elif t == 'radio': page.check(f'#dlgForm [name="{name}"][value="{val}"]')
        elif tag == 'SELECT': loc.select_option(val)
        else: loc.fill(str(val))
def submit(page): page.click('#dsub'); page.wait_for_timeout(400)
def store(page, col):
    d = page.evaluate('Object.fromEntries([...window.__store.entries()])')
    return {k[len(col) + 1:]: v for k, v in d.items() if k.startswith(col + '/') and k.count('/') == col.count('/') + 1}
def no_overflow(page): assert page.evaluate('document.documentElement.scrollWidth') <= 391, page.evaluate('document.documentElement.scrollWidth')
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
    LP = lambda n, k: [{'pos': n, 'name': f'{k}{i}', 'num': i + 1, 'skills': []} for i in range(11)]
    # one team with three variants (l1 the original), and a second team without variants
    put(page, 'lists/l1', {'name': 'Euro Vikings', 'coach': 'Boss', 'race': 'norse', 'rules': 'eb26', 'players': LP('Norse Raider', 'Ulf'), 'rr': 2, 'apo': True, 'ac': 1, 'ind': {'bribes': 1}, 'stars': [], 'ownerId': 'own', 'createdAt': 1, 'updatedAt': 5})
    put(page, 'lists/l1b', {'name': 'Euro Vikings', 'coach': 'Boss', 'race': 'norse', 'rules': 'wc27', 'group': 'l1', 'vname': 'Cup', 'players': [], 'ownerId': 'own', 'createdAt': 2, 'updatedAt': 6})
    put(page, 'lists/l1c', {'name': 'Euro Vikings', 'coach': 'Boss', 'race': 'norse', 'rules': 'custom', 'budget': 1200, 'group': 'l1', 'players': [], 'ownerId': 'own', 'createdAt': 3, 'updatedAt': 7})
    put(page, 'lists/l2', {'name': 'Rotters', 'coach': 'Boss', 'race': 'shambling-undead', 'rules': 'eb26', 'players': [], 'ownerId': 'own', 'createdAt': 4, 'updatedAt': 4})

    # ---------- the list page: Stat block and Printable roster in the header, not at the bottom
    go(page, 'list-l1')
    top = page.locator('#app .lhead .lacts')
    assert top.locator('a.btn.pri[href="#block-l1"]').count() == 1 and top.locator('[data-act=lPrint][data-id=l1]').count() == 1
    assert page.locator('#app [data-act=lPrint]').count() == 1 and page.locator('#app a[href="#block-l1"]').count() == 1
    hb, ab = page.locator('#app .lhead h2').bounding_box(), top.bounding_box()
    if not (abs(hb['y'] - ab['y']) < 60 and ab['x'] > 900): errors.append(f'buttons not at the top right: {hb} {ab}')
    assert page.locator('#app .lhead .vpick select#l-variant').count() == 1   # the variant picker stays in the header too
    # compact staff and inducements: one row each, small number boxes, totals in the headings
    st = page.locator('#app .lcards .card').nth(0); ind = page.locator('#app .lcards .card').nth(1)
    assert st.locator('.lrow').count() == 5 and st.locator('#l-rr').input_value() == '2' and st.locator('#l-apo').is_checked()
    assert st.locator('h3').inner_text().endswith('180k'), st.locator('h3').inner_text()   # 2 Norse re-rolls (60k) + apothecary + 1 assistant
    w = page.evaluate("document.querySelector('#l-rr').getBoundingClientRect().width")
    if w > 70: errors.append(f'staff number box too wide: {w}')
    h_st, h_ind = st.bounding_box()['height'], ind.bounding_box()['height']
    if max(h_st, h_ind) > 330: errors.append(f'staff/inducement cards still tall: {h_st} {h_ind}')
    assert ind.locator('#l-ind-bribes').input_value() == '1'
    page.fill('#l-ac', '2'); page.locator('#l-ac').dispatch_event('change'); page.wait_for_timeout(1800)
    assert store(page, 'lists')['l1']['ac'] == 2
    # Shambling Undead at EuroBowl: Wandering Apothecaries folded under "not available", still disabled
    go(page, 'list-l2'); ind = page.locator('#app .lcards .card').nth(1)
    assert ind.locator('details.lnone #l-ind-wapo').count() == 1 and page.is_disabled('#l-ind-wapo')
    assert ind.locator('.lcomp').first.locator('#l-ind-mortuary').count() == 1
    assert 'not available' in ind.locator('details.lnone summary').inner_text()
    for th in ['light', 'dark']:
        page.evaluate(f"document.documentElement.dataset.theme='{th}'"); go(page, 'list-l1')
        page.screenshot(path=f'{OUT}/r41_list_{th}.png', full_page=True)
    page.set_viewport_size({'width': 390, 'height': 900}); go(page, 'list-l1'); no_overflow(page)
    page.screenshot(path=f'{OUT}/r41_list_390.png', full_page=True)
    page.set_viewport_size({'width': 1280, 'height': 900}); page.evaluate("document.documentElement.dataset.theme='light'")

    # ---------- profile: each team list once (the variant you were last on), with the number of variants
    go(page, 'profile'); rows = page.locator('#app a.fx[href^="#list-"]')
    hrefs = [rows.nth(i).get_attribute('href') for i in range(rows.count())]
    assert len(hrefs) == 2 and '#list-l2' in hrefs and sum(h.startswith('#list-l1') for h in hrefs) == 1, hrefs
    assert '3 variants' in page.inner_text('#app'), page.inner_text('#app')[:1500]
    page.screenshot(path=f'{OUT}/r41_profile.png', full_page=True)

    # ---------- leaders: season awards below the SPP / TD / casualty lists, compact
    put(page, 'teams/reds', {'name': 'Reds', 'raceKey': 'human', 'race': 'Human', 'rerolls': 3, 'rerollCost': 50, 'fans': 2, 'ownerId': 'own', 'c1': '#aa2222', 'c2': '#ffffff'})
    put(page, 'teams/blues', {'name': 'Blues', 'raceKey': 'orc', 'race': 'Orc', 'rerolls': 1, 'rerollCost': 60, 'fans': 3, 'ownerId': 'own', 'c1': '#2233aa', 'c2': '#ffffff'})
    for t, pre, pos in [('reds', 'r', 'Human Lineman'), ('blues', 'b', 'Orc Lineman')]:
        for i in range(3): put(page, f'players/{pre}{i}', {'teamId': t, 'num': i + 1, 'name': f'{t[:-1].title()}{i+1}', 'pos': pos, 'posKey': pos, 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 50, 'skills': '', 'status': 'active', 'adv': []})
    put(page, 'matches/m0', {'kind': 'league', 'round': 1, 'date': '2026-12-01', 'home': 'reds', 'away': 'blues', 'status': 'played', 'hs': 2, 'as': 1, 'hcas': 1, 'acas': 0, 'createdAt': 1,
        'stats': {'r0': {'td': 2, 'mvp': 1}, 'b0': {'td': 1, 'cp': 3}, 'r1': {'cas': 1}}, 'injuries': [{'pid': 'b0', 'kind': 'si'}]})
    go(page, 'leaders')
    order = page.evaluate("""(()=>{const el=[...document.querySelectorAll('#app .card h3, #app .awardgrid')];return el.map(e=>e.classList.contains('awardgrid')?'AWARDS':e.textContent.trim())})()""")
    ai = order.index('AWARDS')
    assert order[:ai] == ['Star Player Points', 'Touchdowns', 'Casualties'], order
    assert order[ai + 1:ai + 3] == ['Completed passes', 'Interceptions'], order
    aw = page.locator('#app .award').first.bounding_box()
    if aw['height'] > 120 or aw['width'] > 330: errors.append(f'award cards still big: {aw}')
    page.screenshot(path=f'{OUT}/r41_leaders.png', full_page=True)
    page.set_viewport_size({'width': 390, 'height': 900}); go(page, 'leaders'); no_overflow(page)
    page.screenshot(path=f'{OUT}/r41_leaders_390.png', full_page=True)
    b.close()
print('ERRORS', errors)
