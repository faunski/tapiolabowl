# Race emblems next to team lists (and race names of league teams); variants of a team list (switch, create, sync, delete); the custom-budget ruleset with a treasury set by hand.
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
    put(page, 'members/c1', {'name': 'Coach One', 'createdAt': 2}); put(page, 'roles/c1', {'role': 'coach'})
    put(page, 'members/c2', {'name': 'Coach Two', 'createdAt': 3}); put(page, 'roles/c2', {'role': 'coach'})
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'Season 1'})
    put(page, 'teams/t1', {'name': 'Vikings', 'raceKey': 'norse', 'race': 'Norse', 'rerolls': 2, 'rerollCost': 60, 'fans': 2, 'ownerId': 'own', 'c1': '#aa2222', 'c2': '#ffffff', 'createdAt': 1})
    put(page, 'teams/t2', {'name': 'Gobbos', 'raceKey': 'goblin', 'race': 'Goblin', 'rerolls': 0, 'rerollCost': 60, 'fans': 1, 'ownerId': 'c1', 'c1': '#22aa22', 'c2': '#ffffff', 'createdAt': 2})
    base = {'teamId': 't1', 'status': 'active', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'pos': 'Norse Raider', 'posKey': 'Norse Raider', 'cost': 50, 'skills': 'Block, Drunkard, Thick Skull', 'pri': 'GS', 'sec': 'AP'}
    put(page, 'players/a', {**base, 'num': 1, 'name': 'Bjorn Axebiter', 'adv': [{'vt': 'pc', 'track': 'rp', 'skill': 'Tackle', 'value': 20, 'spp': 6}], 'spp': 8, 'createdAt': 1})
    put(page, 'players/b', {**base, 'num': 2, 'name': 'Sigrid', 'pos': 'Valkyrie', 'posKey': 'Valkyrie', 'ma': 7, 'pa': 3, 'av': 8, 'cost': 95, 'skills': 'Catch, Dauntless, Pass, Strip Ball', 'adv': [], 'createdAt': 2})
    LP = lambda n, k: [{'pos': n, 'name': f'{k}{i}', 'num': i + 1, 'skills': ['Tackle'] if i == 0 else []} for i in range(11)]
    put(page, 'lists/l1', {'name': 'Euro Vikings', 'coach': 'Boss', 'race': 'norse', 'rules': 'eb26', 'players': LP('Norse Raider', 'Ulf'), 'rr': 2, 'apo': True, 'ac': 1, 'ch': 0, 'fans': 0, 'ind': {}, 'stars': [], 'notes': 'Kick to the left.', 'ownerId': 'own', 'createdAt': 1, 'updatedAt': 5})
    put(page, 'lists/l2', {'name': 'Cup Raiders', 'coach': 'Boss', 'race': 'norse', 'rules': 'wc27', 'players': [], 'ownerId': 'own', 'createdAt': 2, 'updatedAt': 9})
    put(page, 'lists/l3', {'name': 'Cup Gobbos', 'coach': 'Coach One', 'race': 'goblin', 'rules': 'wc27', 'players': [], 'ownerId': 'c1', 'createdAt': 3, 'updatedAt': 3})
    put(page, 'lists/l4', {'name': 'Rotters', 'coach': 'Coach Two', 'race': 'shambling-undead', 'rules': 'eb26', 'players': [], 'ownerId': 'c2', 'createdAt': 4, 'updatedAt': 4})
    as_user(page, 'own', True, 'lists')
    # ---------- race categorization under each top category: click a race to open its team lists
    put(page, 'lists/l3', {**store(page, 'lists')['l3'], 'c1': '#3355ff', 'c2': '#ffcc00'})
    assert page.locator('#app .tcard').count() == 0 and page.locator('#app .lrace-btn svg.remb').count() == 4
    page.click('#app .lcat[data-cat=wc27] .lrace-btn[data-race=goblin]'); page.wait_for_timeout(150)
    page.wait_for_function("""getComputedStyle(document.querySelector('#app a[href="#list-l3"].tcard')).getPropertyValue('--pri') === '#3355ff'""")
    page.click('#app .lcat[data-cat=eb26] .lrace-btn[data-race=shambling-undead]'); page.wait_for_timeout(150)
    cv = lambda n: page.locator('#app .tcard', has_text=n).evaluate('c=>[getComputedStyle(c).getPropertyValue("--pri"),getComputedStyle(c).getPropertyValue("--sec")]')
    assert cv('Cup Gobbos') == ['#3355ff', '#ffcc00'] and cv('Rotters') == ['#565d65', '#f2f6f0'], (cv('Cup Gobbos'), cv('Rotters'))
    assert page.locator('#app .tcard', has_text='Rotters').locator('.tcoach').inner_text() == 'Coach Coach Two'
    go(page, 'list-l4'); assert [page.input_value('#l-c1'), page.input_value('#l-c2')] == ['#565d65', '#f2f6f0']
    go(page, 'lists')
    # ---------- emblems: on the race cards, list cards, the list page, the side panel and the stat block
    assert page.locator('#app .lrace-btn svg.remb').count() == 4 and page.locator('#app .tcard svg.remb').count() >= 2
    go(page, 'list-l1'); assert page.locator('#app .lhead svg.remb').count() == 1 and 'Euro Vikings' in page.text_content('#app .lhead h2')
    go(page, 'block-l1'); assert page.locator('#app .sbhead svg.remb').count() == 1
    page.set_viewport_size({'width': 1900, 'height': 1000}); go(page, 'home'); assert page.locator('#side .sbox').nth(1).locator('svg.remb').count() == 2
    # ---------- left sidebar (#side): My team and My team lists can be consolidated and stay collapsed across navigation
    assert page.locator('#side .sbox[data-skey=teams] .sbody').is_visible() and page.locator('#side .sbox[data-skey=lists] .sbody').is_visible()
    page.click('#side .sfold[data-sfold=teams]'); page.click('#side .sfold[data-sfold=lists]'); page.wait_for_timeout(100)
    assert page.locator('#side .sbox[data-skey=teams] .sbody').is_hidden() and page.locator('#side .sbox[data-skey=lists] .sbody').is_hidden()
    go(page, 'teams')
    assert page.locator('#side .sbox[data-skey=teams] .sbody').is_hidden() and page.locator('#side .sbox[data-skey=lists] .sbody').is_hidden()
    page.click('#side .sfold[data-sfold=teams]'); page.click('#side .sfold[data-sfold=lists]'); page.wait_for_timeout(100)
    assert page.locator('#side .sbox[data-skey=teams] .sbody').is_visible() and page.locator('#side .sbox[data-skey=lists] .sbody').is_visible()
    page.set_viewport_size({'width': 1280, 'height': 900})
    go(page, 'teams'); assert page.locator('#app .tcard .rlab svg.remb').count() == 2
    go(page, 'team-t1'); assert page.locator('#app .racelink svg.remb').count() == 1 and page.inner_text('#app .racelink').replace('›', '').strip() == 'Norse'
    go(page, 'race-goblin'); assert page.locator('#app .racehead h1 svg.remb').count() == 1
    # every race has one, and they are all different
    em = page.evaluate("TEAM_KEYS.map(k=>RACE_EMBLEM[k]?RACE_EMBLEM[k][1]:null)"); assert None not in em and len(set(em)) == len(em) == 32

    # ---------- variants: a list starts with none (no menu, no variant name, nothing called "EuroBowl 2026"), just a button that explains itself
    go(page, 'list-l1')
    assert page.locator('#l-variant').count() == 0 and page.locator('#l-vname').count() == 0
    vb = page.locator('#app [data-act=lVariant]'); assert vb.count() == 1 and 'Variants are other versions' in vb.get_attribute('title')
    assert 'EuroBowl 2026' not in page.inner_text('#app .lhead')
    page.click('#app .lhead [data-act=varHelp]'); page.wait_for_timeout(200); assert 'Variants are other versions' in page.inner_text('#dlg'); page.keyboard.press('Escape'); page.wait_for_timeout(200)
    vb.click(); page.wait_for_timeout(300)
    assert page.evaluate('document.getElementById("dlg").open') and 'Start from a copy of this list' in page.inner_text('#dlgForm')
    # the two choices are small round buttons, side by side with their text
    rb = page.eval_on_selector_all('#dlgForm input[type=radio]', 'es=>es.map(e=>{const r=e.getBoundingClientRect(),t=e.nextElementSibling.getBoundingClientRect();return [Math.round(r.width),Math.round(r.height),Math.round(t.left-r.right),Math.round(Math.abs(r.top-t.top))]})')
    assert all(w <= 22 and h <= 22 and 0 <= gap <= 14 and dy <= 6 for w, h, gap, dy in rb), rb
    page.screenshot(path=OUT + '/variant-dialog.png')
    fill(page, {'rules': 'wc27', 'vname': 'Cup build', 'curname': 'Euro build', 'from': 'copy'}); submit(page)
    L = store(page, 'lists'); new = [k for k, v in L.items() if v.get('vname') == 'Cup build']; assert len(new) == 1, L.keys()
    nid = new[0]; assert page.url.endswith('#list-' + nid)
    assert L[nid]['group'] == 'l1' and L['l1']['group'] == 'l1' and L['l1']['vname'] == 'Euro build' and L[nid]['rules'] == 'wc27' and len(L[nid]['players']) == 11 and L[nid]['players'][0]['skills'] == ['Tackle'] and L[nid]['name'] == 'Euro Vikings'
    opts = page.eval_on_selector_all('#l-variant option', 'os=>os.map(o=>o.textContent)'); assert opts == ['Euro build · EuroBowl 2026', 'Cup build · World Cup 2027', '＋ New variant…'], opts
    assert 'Variants are other versions' in page.get_attribute('#app .vpick', 'title') and page.locator('#l-vname').count() == 1
    assert page.input_value('#l-rules') == 'wc27' and 'SPP for skills' in page.text_content('#app .hero')
    # switching goes straight to the other one; Back still returns to where we came from
    page.select_option('#l-variant', 'l1'); page.wait_for_timeout(300); assert page.url.endswith('#list-l1')
    assert 'Team lists' in page.inner_text('#app .back') or 'Home' in page.inner_text('#app .back')
    assert store(page, 'lists')['l1'].get('pickedAt', 0) > store(page, 'lists')[nid].get('pickedAt', 0)   # remembered on the list, for your other devices
    # ... and the site remembers it: the side panel and stat block link open the variant you were last on; the overview opens race lists per category
    go(page, 'lists')
    page.click('#app .lcat[data-cat=eb26] .lrace-btn[data-race=norse]'); page.wait_for_timeout(120)
    page.click('#app .lcat[data-cat=wc27] .lrace-btn[data-race=norse]'); page.wait_for_timeout(120)
    assert page.get_attribute('#app .lcat[data-cat=eb26] .tcard:has-text("Euro Vikings")', 'href') == '#list-l1'
    assert page.get_attribute('#app .lcat[data-cat=wc27] .tcard:has-text("Euro Vikings")', 'href') == '#list-' + nid
    assert page.locator('#app .lcat[data-cat=custom]').count() == 0   # empty categories are hidden
    go(page, 'list-' + nid); go(page, 'home'); page.click('#myBtn'); page.wait_for_timeout(300)
    assert page.locator(f'#side a[href="#block-{nid}"]').count() == 1 and page.locator('#side a[href="#block-l1"]').count() == 0
    page.keyboard.press('Escape'); page.wait_for_timeout(200)
    as_user(page, 'own', True, 'home'); page.click('#myBtn'); page.wait_for_timeout(300)
    assert page.locator(f'#side a[href="#block-{nid}"]').count() == 1 and page.locator('#side a[href="#block-l1"]').count() == 0   # still after a reload
    page.keyboard.press('Escape'); page.wait_for_timeout(200)
    # another device (nothing remembered there) follows the choice saved on the list: the last one picked from the menu
    page.evaluate("localStorage.removeItem('tbb-variant')"); go(page, 'teams'); page.click('#myBtn'); page.wait_for_timeout(300)
    assert page.locator('#side a[href="#block-l1"]').count() == 1 and page.locator(f'#side a[href="#block-{nid}"]').count() == 0
    page.keyboard.press('Escape'); page.wait_for_timeout(200)
    go(page, 'list-l1')
    # renaming the team renames every variant
    page.fill('#l-name', 'Fjord Raiders'); page.wait_for_timeout(1600)
    L = store(page, 'lists'); assert L['l1']['name'] == 'Fjord Raiders' and L[nid]['name'] == 'Fjord Raiders', (L['l1']['name'], L[nid]['name'])
    # edits are never lost when switching quickly: change one variant, switch at once, change the other
    page.fill('#l-vname', 'Euro A'); page.select_option('#l-variant', nid); page.wait_for_timeout(250)
    page.fill('#app [data-lf=notes]', 'Cup notes'); page.wait_for_timeout(1800)
    L = store(page, 'lists'); assert L['l1']['vname'] == 'Euro A' and L[nid]['notes'] == 'Cup notes', (L['l1'].get('vname'), L[nid]['notes'])
    page.select_option('#l-variant', 'l1'); page.wait_for_timeout(250); page.fill('#l-vname', 'Euro'); page.wait_for_timeout(1600); page.select_option('#l-variant', nid); page.wait_for_timeout(250)
    # overview groups by EuroBowl 2026 and World Cup 2027, then by race; clicking Norse opens Fjord Raiders (and Cup Raiders in WC)
    go(page, 'lists')
    cats = page.eval_on_selector_all('#app .lcat', 'es=>es.map(e=>e.dataset.cat)')
    assert cats == ['eb26', 'wc27'], cats
    page.click('#app .lcat[data-cat=eb26] .lrace-btn[data-race=norse]'); page.wait_for_timeout(120)
    page.click('#app .lcat[data-cat=wc27] .lrace-btn[data-race=norse]'); page.wait_for_timeout(120)
    c_eb = page.locator('#app .lcat[data-cat=eb26] .tcard', has_text='Fjord Raiders')
    c_wc = page.locator('#app .lcat[data-cat=wc27] .tcard', has_text='Fjord Raiders')
    assert c_eb.count() == 1 and 'Euro' in c_eb.inner_text() and c_eb.get_attribute('href') == '#list-l1', c_eb.inner_text()
    assert c_wc.count() == 1 and 'Cup build' in c_wc.inner_text() and c_wc.get_attribute('href') == '#list-' + nid, c_wc.inner_text()
    page.screenshot(path=OUT + '/lists-variants.png')
    page.click('#myBtn'); page.wait_for_timeout(300); t = page.locator('#side .sbox').nth(1).inner_text()
    assert t.count('Fjord Raiders') == 1 and '2 variants' in t, t
    page.keyboard.press('Escape'); page.wait_for_timeout(200)
    # a list without variants shows its ruleset, not a variant name
    c = page.locator('#app .tcard', has_text='Cup Raiders').inner_text(); assert 'World Cup 2027' in c and 'variant' not in c.lower(), c

    # ---------- custom budget: a third variant with a 1600k treasury
    go(page, 'list-l1'); page.select_option('#l-variant', '__new'); page.wait_for_timeout(300)
    assert page.locator('#dlgForm [name=budget]').is_hidden()
    fill(page, {'rules': 'custom'}); assert page.locator('#dlgForm [name=budget]').is_visible()
    fill(page, {'vname': 'House rules', 'budget': '1600', 'from': 'copy'}); submit(page)
    L = store(page, 'lists'); cid = [k for k, v in L.items() if v.get('vname') == 'House rules'][0]
    assert L[cid]['rules'] == 'custom' and L[cid]['budget'] == 1600 and L[cid]['group'] == 'l1'
    h = page.text_content('#app .hero'); assert '1600k' in h and 'Treasury spent' in h, h
    # 11 Raiders at 50k + 2 re-rolls (2×60k... from the copy) + apothecary 50k + 1 assistant 10k + Tackle as a primary skill (20k)
    v = page.evaluate("cfg().val"); spent = 11 * 50 + 2 * 60 + 50 + 10 + v['p']
    assert f'{spent}' in h and f"{v['p']}k" in h, (spent, h)
    assert page.input_value('#l-budget') == '1600' and 'Legal' in h
    page.screenshot(path=OUT + '/list-custom.png', full_page=True)
    # going over the treasury is an error; the box keeps whatever is typed (in steps of 5)
    page.fill('#l-budget', '700'); page.dispatch_event('#l-budget', 'change'); page.wait_for_timeout(1400)
    assert 'Over the treasury' in page.inner_text('#app') and store(page, 'lists')[cid]['budget'] == 700
    page.fill('#l-budget', '1600'); page.dispatch_event('#l-budget', 'change'); page.wait_for_timeout(1400)
    # Star Players are allowed and paid from the treasury
    assert page.locator('#app [data-act=lStar]').count() == 1
    # stat block and printable text say "Treasury"
    go(page, 'block-' + cid); a = page.inner_text('#app'); assert 'House rules' in a and 'Custom budget' in a and 'TREASURY' in a.upper() and 'EXTRA SKILLS' in a.upper(), a[:600]
    txt = page.evaluate(f"listText(draftOf('{cid}'))"); assert 'Treasury' in txt and '1600k' in txt, txt[:300]
    # a brand-new custom list from the Team lists page
    go(page, 'lists'); page.click('#app [data-act=newList]'); page.wait_for_timeout(250)
    fill(page, {'name': 'Big Spenders', 'rules': 'custom', 'budget': '1600', 'race': 'ogre'}); assert '1600k' in page.inner_text('#tierHint') or 'treasury' in page.inner_text('#tierHint')
    submit(page); L = store(page, 'lists'); bs = [k for k, v in L.items() if v.get('name') == 'Big Spenders'][0]
    assert L[bs]['budget'] == 1600 and L[bs]['group'] == bs and page.url.endswith('#list-' + bs)
    # Custom budget appears last on #lists, grouped by existing budgets and then by race
    go(page, 'lists'); page.click('#app [data-act=newList]'); page.wait_for_timeout(250)
    fill(page, {'name': 'Mid Budget', 'rules': 'custom', 'budget': '1150', 'race': 'halfling'}); submit(page)
    go(page, 'lists')
    cats = page.eval_on_selector_all('#app .lcat', 'es=>es.map(e=>e.dataset.cat)')
    assert cats == ['eb26', 'wc27', 'custom'], cats
    buds = page.eval_on_selector_all('#app .lcat[data-cat=custom] .lcat-sub', 'es=>es.map(e=>e.dataset.budget)')
    assert buds == ['1150', '1600'], buds
    page.click('#app .lcat-sub[data-budget="1150"] .lrace-btn[data-race=halfling]'); page.wait_for_timeout(120)
    assert page.locator('#app .lcat-sub[data-budget="1150"] .tcard', has_text='Mid Budget').count() == 1
    page.click('#app .lcat-sub[data-budget="1600"] .lrace-btn[data-race=norse]'); page.wait_for_timeout(120)
    assert page.locator('#app .lcat-sub[data-budget="1600"] .tcard', has_text='Fjord Raiders').get_attribute('href') == '#list-' + cid
    page.click('#app .lcat-sub[data-budget="1600"] .lrace-btn[data-race=ogre]'); page.wait_for_timeout(120)
    assert page.locator('#app .lcat-sub[data-budget="1600"] .tcard', has_text='Big Spenders').count() == 1
    page.click('#app .lcat-sub[data-budget="1600"] .lrace-btn[data-race=ogre]'); page.wait_for_timeout(120)
    assert page.locator('#app .lcat-sub[data-budget="1600"] .lrace-panel').count() == 0
    page.screenshot(path=OUT + '/lists-categorized.png', full_page=True)

    # ---------- friendlies show both emblems and which variant played
    page.evaluate("window.claude.use('db').then(db=>db.doc('matches/f1').set({kind:'lists',home:'l1',away:'l3',homeName:'Fjord Raiders',homeRace:'norse',awayName:'Cup Gobbos',awayRace:'goblin',date:'2026-12-01',status:'played',hs:2,as:1,createdAt:1}))"); page.wait_for_timeout(300)
    go(page, 'fixtures'); assert page.locator('#app .lfx svg.remb').count() == 2
    go(page, 'lfx-f1'); assert page.locator('#app .lfxhead svg.remb').count() == 2
    page.screenshot(path=OUT + '/lfx-emblems.png')

    # ---------- deleting a variant goes to another one; the last one deletes the list
    go(page, 'list-' + cid); page.click('#app [data-act=lDelList]'); page.wait_for_timeout(250)
    assert 'other 2 variants stay' in page.inner_text('#dlgForm'), page.inner_text('#dlgForm')
    submit(page); page.wait_for_timeout(300); L = store(page, 'lists'); assert cid not in L and page.url.endswith('#list-' + nid)
    # duplicate makes a separate team, not a variant
    go(page, 'list-' + nid); page.click('#app [data-act=lDup]'); page.wait_for_timeout(500)
    L = store(page, 'lists'); dup = [k for k, v in L.items() if v.get('name') == 'Fjord Raiders (copy)'][0]; assert L[dup]['group'] == dup and L[dup]['vname'] == ''

    # ---------- someone else's list: the variant menu is there to switch, but not to create; non-admins can still open race categories on #lists
    as_user(page, 'c2', False, 'lists')
    page.click('#app .lcat[data-cat=eb26] .lrace-btn[data-race=norse]'); page.wait_for_timeout(120)
    assert page.locator('#app .lcat[data-cat=eb26] .tcard', has_text='Fjord Raiders').count() == 1
    page.click('#app .lcat[data-cat=eb26] .lrace-btn[data-race=norse]'); page.wait_for_timeout(120)
    assert page.locator('#app .lcat[data-cat=eb26] .lrace-panel').count() == 0
    go(page, 'list-l1')
    opts = page.eval_on_selector_all('#l-variant option', 'os=>os.map(o=>o.textContent)'); assert '＋ New variant…' not in opts and len(opts) == 2, opts

    # ---------- the team list's stat block: no site menu, one line per player, and back to the top of the list
    as_user(page, 'own', True, 'list-l1'); page.set_viewport_size({'width': 1280, 'height': 900})
    go(page, 'lists'); go(page, 'list-l1')
    page.evaluate('window.scrollTo(0, document.body.scrollHeight)'); page.wait_for_timeout(150); assert page.evaluate('scrollY') > 300
    page.click('#app a.btn.pri[href="#block-l1"]'); page.wait_for_timeout(300)
    assert page.locator('header.top').is_hidden() and page.locator('#app .back').is_visible()
    assert 'SG' not in page.inner_text('#app .sbt tbody'), page.inner_text('#app .sbt tbody')[:300]
    assert page.evaluate("document.querySelectorAll('#app .sbt tbody tr')[0].querySelector('.b-x').innerHTML") == '50k'
    assert '+20k SG' in page.evaluate("listSheetData(draftOf('l1')).pdfRows.map(row=>row.subVal)")   # the printed roster keeps it
    page.screenshot(path=OUT + '/block-nomenu.png')
    page.click('#app .back'); page.wait_for_timeout(300)
    assert page.url.endswith('#list-l1') and page.evaluate('scrollY') == 0 and page.locator('header.top').is_visible()
    # the league team's stat block hides the menu too, matching team lists
    go(page, 'teamblock-t1'); assert page.locator('header.top').is_hidden() and page.locator('#app .back').is_visible()
    page.set_viewport_size({'width': 390, 'height': 800}); go(page, 'block-l1'); assert page.locator('header.top').is_hidden(); no_overflow(page)
    page.screenshot(path=OUT + '/block-nomenu-390.png')

    # ---------- looks: light, dark and a phone
    go(page, 'list-l2'); page.screenshot(path=OUT + '/list-novariant.png')
    as_user(page, 'own', True, 'list-l1')
    for theme in ['light', 'dark']:
        page.evaluate(f'document.documentElement.dataset.theme="{theme}"')
        page.set_viewport_size({'width': 1280, 'height': 900}); go(page, 'list-l1'); page.screenshot(path=OUT + f'/list-variant-{theme}.png')
        go(page, 'lists'); page.screenshot(path=OUT + f'/lists-emblems-{theme}.png')
        page.set_viewport_size({'width': 390, 'height': 800})
        for h in ['list-l1', 'lists', 'teams', 'block-l1']:
            go(page, h); no_overflow(page)
        go(page, 'list-l1'); page.screenshot(path=OUT + f'/list-variant-390-{theme}.png')
        go(page, 'list-l2'); no_overflow(page); page.screenshot(path=OUT + f'/list-novariant-390-{theme}.png')
    b.close()
print('ERRORS', errors)
