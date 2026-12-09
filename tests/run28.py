# "My team lists" box beside "My team" (drawer on phones, docked on wide screens) and the stat block pages for team lists and league teams.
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
    as_user(page, 'own', True, 'home')

    # ---------- the drawer has "My team" and, below it, "My team lists" (own lists only, newest first)
    assert page.text_content('#myBtn').strip() == 'My team'
    page.click('#myBtn'); page.wait_for_timeout(350)
    boxes = page.eval_on_selector_all('#side .sbox h3', 'es=>es.map(e=>e.innerText.trim())'); assert [x.upper() for x in boxes] == ['MY TEAM', 'MY TEAM LISTS'], boxes
    lb = page.locator('#side .sbox').nth(1); t = lb.inner_text()
    assert 'Cup Raiders' in t and 'Euro Vikings' in t and 'Cup Gobbos' not in t and 'Rotters' not in t, t
    assert t.index('Cup Raiders') < t.index('Euro Vikings'), t
    assert lb.locator('.slinks a').evaluate_all('es=>es.map(e=>e.getAttribute("href"))') == ['#block-l2', '#list-l2', '#block-l1', '#list-l1']
    assert page.locator('#side .sbox').first.locator('a[href="#teamblock-t1"]').count() == 1
    page.screenshot(path=OUT + '/side-lists-open.png')
    # stat block of a team list, from the drawer
    page.click('#side a[href="#block-l1"]'); page.wait_for_timeout(400)
    assert page.url.endswith('#block-l1') and not page.locator('#side').is_visible()
    a = page.inner_text('#app')
    for s in ['Euro Vikings', 'Norse', 'EuroBowl', 'Legal roster', 'Kick to the left.', 'Re-rolls', 'Apothecary', 'Special rules', 'Ulf0', 'Norse Raider', 'Block, Drunkard, Thick Skull']: assert s.lower() in a.lower(), (s, a[:1500])
    assert page.locator('#app table.sbt tbody tr').count() == 11
    first = page.eval_on_selector('#app table.sbt tbody tr', 'tr=>[...tr.cells].map(c=>c.innerText.trim())')
    assert first[:7] == ['1', 'Ulf0\nNorse Raider', '6', '3', '3+', '4+', '8+'] and 'Tackle' in first[7] and first[8].startswith('50k'), first
    assert page.locator('#app table.sbt .sk-add.sk-p').count() == 1   # the extra skill is shown as a primary skill
    assert page.get_attribute('#app .back', 'href') == '#list-l1' or 'Home' in page.inner_text('#app .back')
    assert page.locator('#app [data-act=lPrint][data-id=l1]').count() == 1 and page.locator('#app a[href="#list-l1"]').count() >= 1
    assert page.locator('#tabs a[href="#lists"]').get_attribute('aria-current') == 'page'
    # the list page has a button to it
    go(page, 'lists'); go(page, 'list-l1'); page.click('#app a.btn[href="#block-l1"]'); page.wait_for_timeout(300)
    assert page.url.endswith('#block-l1') and 'Team list' in page.inner_text('#app .back')
    page.click('#app .back'); page.wait_for_timeout(300); assert page.url.endswith('#list-l1')
    # an illegal list says so and links to the problems
    go(page, 'block-l2'); a = page.inner_text('#app'); assert 'Not legal' in a and 'to fix' in a and 'No players yet.' in a, a[:800]
    # league team stat block
    go(page, 'team-t1'); page.click('#app a.btn[href="#teamblock-t1"]'); page.wait_for_timeout(300)
    a = page.inner_text('#app')
    for s in ['Vikings', 'Bjorn Axebiter', 'Sigrid', 'Valkyrie', 'Team value', 'Treasury', 'SPP', 'Value']: assert s.lower() in a.lower(), (s, a[:1500])
    assert page.locator('#app table.sbt tbody tr').count() == 2 and page.locator('#app table.sbt .sk-add').count() == 1
    assert page.locator('#tabs a[href="#teams"]').get_attribute('aria-current') == 'page'
    go(page, 'block-nope'); assert "doesn't exist" in page.inner_text('#app')
    go(page, 'teamblock-nope'); assert "doesn't exist" in page.inner_text('#app')

    for theme in ['light', 'dark']:
        page.evaluate(f'document.documentElement.dataset.theme="{theme}"')
        page.set_viewport_size({'width': 1280, 'height': 900})
        for h in ['block-l1', 'teamblock-t1']:
            go(page, h); page.screenshot(path=OUT + f'/{h}-{theme}.png', full_page=True)
        # phone: each player is a small card: name and position, the stats in one row of boxes, then the skills
        page.set_viewport_size({'width': 390, 'height': 800})
        for h in ['block-l1', 'teamblock-t1']:
            go(page, h); no_overflow(page)
            r = page.eval_on_selector('#app table.sbt tbody tr', '''tr=>{const b=s=>[...tr.querySelectorAll(s)].map(e=>e.getBoundingClientRect()),st=b('.b-st'),x=b('.b-x'),w=b('.b-who')[0],k=b('.b-sk')[0],t=tr.getBoundingClientRect();
              return {row:[...st,...x].every(r=>Math.abs(r.top-st[0].top)<2),below:st[0].top>=w.bottom-1&&k.top>=st[0].bottom-1,inside:[...st,...x,w,k].every(r=>r.left>=t.left-1&&r.right<=t.right+1),n:st.length+x.length,
                lab:getComputedStyle(tr.querySelector('.b-st'),'::before').content}}''')
            assert r['row'] and r['below'] and r['inside'] and r['n'] in (6, 7) and r['lab'] == '"MA"', (h, r)
            page.screenshot(path=OUT + f'/{h}-390-{theme}.png', full_page=True)
        go(page, 'home'); page.click('#bnMore'); page.wait_for_timeout(250); page.click('#moreSideBtn'); page.wait_for_timeout(350); page.screenshot(path=OUT + f'/side-lists-390-{theme}.png')
        page.keyboard.press('Escape'); page.wait_for_timeout(300)
        # wide screens: two boxes, one under the other, docked left of the page; stat blocks hide the menu and panels
        page.set_viewport_size({'width': 1900, 'height': 1000}); go(page, 'teamblock-t1'); page.wait_for_timeout(200)
        assert page.locator('header.top').is_hidden() and page.locator('#side').is_hidden()
        go(page, 'team-t1'); page.wait_for_timeout(200)
        assert page.locator('#side').is_visible() and not page.locator('#myBtn').is_visible()
        bx = page.eval_on_selector_all('#side .sbox', 'es=>es.map(e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.bottom,r.right]})')
        main = page.evaluate('(()=>{const r=document.querySelector("#app").getBoundingClientRect(),cs=getComputedStyle(document.querySelector("#app"));return r.left+parseFloat(cs.paddingLeft)})()')
        assert len(bx) == 2 and bx[1][1] > bx[0][2] and bx[0][3] < main and abs(bx[0][0] - bx[1][0]) < 1, (bx, main)
        assert page.locator('#side .slinks a[href="#team-t1"]').get_attribute('aria-current') == 'page'
        page.screenshot(path=OUT + f'/side-lists-wide-{theme}.png')
    page.evaluate('document.documentElement.dataset.theme="light"'); page.set_viewport_size({'width': 1280, 'height': 900})

    # ---------- a coach with lists but no league team still gets the box, with its own close button
    as_user(page, 'c2', False, 'home')
    assert page.text_content('#myBtn').strip() == 'My team lists'
    page.click('#myBtn'); page.wait_for_timeout(350)
    assert page.locator('#side .sbox').count() == 1 and 'Rotters' in page.inner_text('#side') and 'Upcoming games' not in page.inner_text('#side')
    page.click('#sideX'); page.wait_for_timeout(300); assert not page.locator('#side').is_visible()
    # someone else's list: the stat block is there to look at, the link says "Open list"
    go(page, 'block-l1'); assert 'Open list' in page.inner_text('#app') and 'Edit list' not in page.inner_text('#app')
    # a visitor gets no panel, but can still open a stat block
    as_user(page, '', False, 'home')
    assert page.locator('#myBtn').count() == 0 and not page.locator('#side').is_visible()
    go(page, 'block-l1'); assert page.locator('#app table.sbt tbody tr').count() == 11
    b.close()
print('ERRORS', errors)
