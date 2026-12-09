# One-off team list page: Stat block and printable roster at the top right, staff and inducement pick lists; the profile shows each team list once, not every variant; the Leaders page has just the top lists (season awards taken out).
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
    if not (abs(hb['y'] - ab['y']) < 60 and ab['x'] + ab['width'] > 1150): errors.append(f'buttons not at the top right: {hb} {ab}')
    assert page.locator('#app .lhead .vpick select#l-variant').count() == 1   # the variant picker stays in the header too
    # staff and inducements: +/- stepper with current count in the middle for both staff and inducements, totals in pills next to the headings
    st = page.locator('#app .lbuild .lbuild-col > section.card').first; ind = page.locator('#app .lbuild > section.card')
    assert st.locator('.lpick').count() == 5 and st.locator('.lpick-ctl').count() == 4 and page.locator('#app .lbuild .lpick-in').count() == 0
    assert st.locator('#l-rr').inner_text() == '2' and st.locator('#l-apo').is_checked()
    assert st.locator('.pill').inner_text() == '180k', st.locator('.pill').inner_text()   # 2 Norse re-rolls (60k) + apothecary + 1 assistant
    assert ind.locator('#l-ind-bribes').inner_text() == '1' and ind.locator('.lpick-ctl').count() == ind.locator('.lpick').count()
    # each row's price shows what the ones bought cost together; only the apothecary turns green when bought
    assert st.locator('.lpick').nth(0).locator('.lpick-cost').inner_text() == '2 × 60k = 120k', st.locator('.lpick-cost').all_inner_texts()
    assert st.locator('.lpick').nth(2).locator('.lpick-cost').inner_text() == '10k'
    cc = lambda i: st.locator('.lpick-cost').nth(i).evaluate('e=>getComputedStyle(e).color')
    assert cc(0) == cc(2) and cc(4) != cc(2), [cc(0), cc(2), cc(4)]   # re-rolls bought, cheerleaders not: same colour; apothecary (bought) green
    bc = ind.locator('.lpick:has(#l-ind-bribes) .lpick-cost').inner_text(); assert bc.endswith('= ' + bc.split(' × ')[1].split(' ')[0]) and bc.startswith('1 × '), bc
    assert float(st.locator('.pill.ltot').evaluate('e=>parseFloat(getComputedStyle(e).fontSize)')) >= 15
    # "Left to spend" just above the staff and inducements: Team budget + Flowing Funds only (no Skill Gold)
    lb = page.locator('#app .lleftbar'); assert lb.count() == 1
    tiles = page.eval_on_selector_all('#app .hero .tile .v', 'es=>es.map(e=>e.innerText.replace(/\\s/g,""))')
    used, mx = [int(x) for x in tiles[0].rstrip('k').split('/')]
    lefts = lb.locator('.lleft b').all_inner_texts()
    assert lb.locator('.lleft span').all_inner_texts() == ['Team budget', 'Flowing Funds'] and lefts == [f'{mx - used}k', '30k'], (lefts, tiles)
    lbb, stb = lb.bounding_box(), page.locator('#app .lbuild').bounding_box(); assert 0 < stb['y'] - (lbb['y'] + lbb['height']) < 40, (lbb, stb)
    page.click('[data-act=lStaff][data-k=ac][data-d="1"]'); page.wait_for_timeout(1800)
    assert st.locator('#l-ac').inner_text() == '2' and store(page, 'lists')['l1']['ac'] == 2
    def settle(): page.evaluate('() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))')
    def step(k, d, n=1):
        for _ in range(n): page.click(f'[data-act=lStaff][data-k={k}][data-d="{d}"]'); settle()
    # Capping team gold + Flowing Funds: remaining Team budget clamps at 0k (never negative), Flowing Funds shows remainder, and out-of-gold disables buying staff & inducements
    # l1: 11 Norse Raiders (550) + 2 RR (120) + apo (50) + 2 ac (20) + 1 bribe (100) = 840k; budget 1100k + 30k FF = 1130k max (290k left)
    step('rr', 1, 4)                                                              # +240 = 1080k (20k team + 30k FF = 50k avail)
    assert lb.locator('.lleft b').all_inner_texts() == ['20k', '30k'], lb.locator('.lleft b').all_inner_texts()
    assert page.is_disabled('[data-act=lStaff][data-k=rr][data-d="1"]')           # 60k RR > 50k avail
    assert not page.is_disabled('[data-act=lStaff][data-k=ac][data-d="1"]')       # 10k AC <= 50k avail
    assert page.is_disabled('[data-act=lInd][data-k=bribes][data-d="1"]')         # 100k Bribes > 50k avail
    assert not page.is_disabled('[data-act=lInd][data-k=kegs][data-d="1"]')       # 50k Kegs <= 50k avail
    assert not page.is_disabled('[data-act=lInd][data-k=mascot][data-d="1"]')     # 25k Mascot <= 50k avail
    step('ac', 1, 4)                                                              # +40 = 1120k (0k team, 10k FF)
    assert lb.locator('.lleft b').all_inner_texts() == ['0k', '10k'], lb.locator('.lleft b').all_inner_texts()
    assert page.is_disabled('[data-act=lStaff][data-k=ac][data-d="1"]')           # ac max 6 reached
    assert page.is_disabled('[data-act=lInd][data-k=mascot][data-d="1"]')         # 25k Mascot > 10k avail
    assert not page.is_disabled('[data-act=lStaff][data-k=ch][data-d="1"]')       # 10k cheerleader <= 10k FF
    step('ch', 1, 1)                                                              # +10 = 1130k (0k team, 0k FF)
    assert lb.locator('.lleft b').all_inner_texts() == ['0k', '0k'], lb.locator('.lleft b').all_inner_texts()
    for k in ['rr', 'ac', 'ch', 'fans']:
        assert page.is_disabled(f'[data-act=lStaff][data-k={k}][data-d="1"]'), k
    for k in ['bribes', 'kegs', 'mascot', 'weather']:
        assert page.is_disabled(f'[data-act=lInd][data-k={k}][data-d="1"]'), k
    # Can still decrement existing bribe -> frees 100k so buying mascot/kegs/bribes works again
    assert not page.is_disabled('[data-act=lInd][data-k=bribes][data-d="-1"]')
    page.click('[data-act=lInd][data-k=bribes][data-d="-1"]'); settle()
    assert ind.locator('#l-ind-bribes').inner_text() == '0' and not page.is_disabled('[data-act=lInd][data-k=bribes][data-d="1"]')
    page.click('[data-act=lInd][data-k=bribes][data-d="1"]'); settle()
    assert ind.locator('#l-ind-bribes').inner_text() == '1'
    # Can still uncheck apothecary and reduce staff; unchecking apo frees 50k so apo can be re-checked, but spending 10k blocks re-checking apo
    assert not page.is_disabled('#l-apo')
    page.uncheck('#l-apo'); settle()                                              # 1080k (20k team, 30k FF = 50k avail)
    assert not page.is_disabled('#l-apo')
    step('ch', 1, 1)                                                              # 1090k (10k team, 30k FF = 40k avail)
    assert page.is_disabled('#l-apo')                                             # 50k apo > 40k avail
    # Restore l1 to clean screenshot state (2 RR, 2 AC, 0 CH, apo checked)
    step('ch', -1, 2); step('ac', -1, 4); step('rr', -1, 4)
    page.check('#l-apo'); settle(); page.wait_for_timeout(1200)
    # World Cup variant: leftBar shows only Team budget (no SPP), and Custom variant shows only Treasury
    go(page, 'list-l1b')
    assert page.locator('#app .lleftbar .lleft span').all_inner_texts() == ['Team budget']
    go(page, 'list-l1c')
    assert page.locator('#app .lleftbar .lleft span').all_inner_texts() == ['Treasury']
    # Shambling Undead at EuroBowl: Wandering Apothecaries greyed out and disabled
    go(page, 'list-l2'); ind = page.locator('#app .lbuild > section.card')
    assert ind.locator('.lpick.off #l-ind-wapo').count() == 1 and page.is_disabled('[data-act=lInd][data-k=wapo][data-d="1"]') and page.is_disabled('[data-act=lInd][data-k=wapo][data-d="-1"]')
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

    # ---------- leaders: the top lists in order (empty ones folded into 'No entries yet') (season awards were taken out)
    put(page, 'teams/reds', {'name': 'Reds', 'raceKey': 'human', 'race': 'Human', 'rerolls': 3, 'rerollCost': 50, 'fans': 2, 'ownerId': 'own', 'c1': '#aa2222', 'c2': '#ffffff'})
    put(page, 'teams/blues', {'name': 'Blues', 'raceKey': 'orc', 'race': 'Orc', 'rerolls': 1, 'rerollCost': 60, 'fans': 3, 'ownerId': 'own', 'c1': '#2233aa', 'c2': '#ffffff'})
    for t, pre, pos in [('reds', 'r', 'Human Lineman'), ('blues', 'b', 'Orc Lineman')]:
        for i in range(3): put(page, f'players/{pre}{i}', {'teamId': t, 'num': i + 1, 'name': f'{t[:-1].title()}{i+1}', 'pos': pos, 'posKey': pos, 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 50, 'skills': '', 'status': 'active', 'adv': []})
    put(page, 'matches/m0', {'kind': 'league', 'round': 1, 'date': '2026-12-01', 'home': 'reds', 'away': 'blues', 'status': 'played', 'hs': 2, 'as': 1, 'hcas': 1, 'acas': 0, 'createdAt': 1,
        'stats': {'r0': {'td': 2, 'mvp': 1}, 'b0': {'td': 1, 'cp': 3}, 'r1': {'cas': 1}}, 'injuries': [{'pid': 'b0', 'kind': 'si'}]})
    go(page, 'leaders')
    order = page.eval_on_selector_all('#app .card h3', 'es=>es.map(e=>e.textContent.trim())')
    assert order == ['Star Player Points', 'Touchdowns', 'Casualties', 'Completed passes', 'MVP awards', 'Games played'], order
    assert 'Interceptions' in page.inner_text('#app .lead-empty')   # nobody has one yet: listed under 'No entries yet'
    assert page.locator('#app .award, #app .awardgrid').count() == 0
    page.screenshot(path=f'{OUT}/r41_leaders.png', full_page=True)
    page.set_viewport_size({'width': 390, 'height': 900}); go(page, 'leaders'); no_overflow(page)
    page.screenshot(path=f'{OUT}/r41_leaders_390.png', full_page=True)
    b.close()
print('ERRORS', errors)
