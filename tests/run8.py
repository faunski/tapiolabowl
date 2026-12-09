# Printable league roster: column order and colours for skills gained after hiring.
import os as _os
REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.path.join(REPO, 'tests', 'out'); _os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
import re, json
from playwright.sync_api import sync_playwright
PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []
def as_user(page, uid, owner, h='home'):
    st = page.evaluate('window.__store?Object.fromEntries(window.__store.entries()):{}')
    page.add_init_script('window.__seed=' + json.dumps({'store': st, 'uid': uid, 'owner': owner}))
    page.goto(PAGE + '#' + h); page.reload(); page.wait_for_timeout(400); page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')
def put(page, path, obj): page.evaluate("([p,o])=>window.claude.use('db').then(db=>db.doc(p).set(o))", [path, obj]); page.wait_for_timeout(30)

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
    put(page, 'teams/reds', {'name': 'Reds', 'raceKey': 'human', 'race': 'Human', 'rerolls': 2, 'rerollCost': 50, 'fans': 2, 'ownerId': 'own', 'c1': '#aa2222', 'c2': '#ffffff'})
    base = {'teamId': 'reds', 'status': 'active', 'ma': 7, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'pos': 'Human Blitzer', 'posKey': 'Human Blitzer', 'cost': 85, 'skills': 'Block, Tackle', 'pri': 'GS', 'sec': 'AD'}
    put(page, 'players/a', {**base, 'num': 1, 'name': 'Anna', 'adv': [
        {'vt': 'p', 'track': 'cp', 'skill': 'Guard', 'value': 20, 'spp': 6},
        {'vt': 'se', 'track': 'cs', 'skill': 'Dodge', 'value': 50, 'spp': 12},
        {'vt': 'ma', 'track': 'rc', 'value': 20, 'spp': 18}]})
    put(page, 'players/b', {**base, 'num': 2, 'name': 'Bea', 'adv': [{'vt': 'pe', 'track': 'rp', 'skill': 'Mighty Blow', 'value': 30, 'spp': 3}]})
    put(page, 'players/c', {**base, 'num': 3, 'name': 'Cid', 'pos': 'Human Lineman', 'posKey': 'Human Lineman', 'skills': '', 'pri': 'G', 'sec': 'ASD', 'cost': 50, 'adv': []})
    as_user(page, 'own', True, 'team-reds')
    page.click('[data-act=teamPrint]'); page.wait_for_timeout(350)
    sv = page.evaluate('window.__saved')[-1]
    assert sv['filename'] == 'Reds roster.pdf' and sv['mimeType'] == 'application/pdf', sv['filename']
    pdf_s = sv['data']
    assert pdf_s.startswith('%PDF-1.4') and '/MediaBox [0 0 841.89 595.28]' in pdf_s
    open(OUT + '/teamsheet8.pdf', 'wb').write(pdf_s.encode('latin1'))
    assert pdf_s.index('(POSITION) Tj') < pdf_s.index('(NAME) Tj')
    assert '0.106 0.322 0.659 rg /F3' in pdf_s and '(Guard) Tj' in pdf_s and '(Mighty Blow) Tj' in pdf_s
    assert '0.098 0.447 0.251 rg /F3' in pdf_s and '(Dodge) Tj' in pdf_s
    assert '(Block, Tackle, ) Tj' in pdf_s
    assert '(SKILL GLOSSARY) Tj' in pdf_s and 'primary skill' not in pdf_s and '(HALF 1) Tj' not in pdf_s and 'Printed ' not in pdf_s
    assert 'Bone Head' not in pdf_s   # only skills present on this team appear in the glossary
    # Also verify teamSheet() HTML helper keeps Position before Name, landscape @page, and primary/secondary skill classes
    sh = page.evaluate("teamSheet('reds')")
    assert '@page{size:A4 landscape' in sh and sh.index('>Position</th>') < sh.index('>Name</th>')
    assert '<span class="sk-add sk-p">Guard</span>' in sh and '<span class="sk-add sk-s">Dodge</span>' in sh and '<span class="sk-add sk-p">Mighty Blow</span>' in sh
    assert 'Block, Tackle, <span' in sh and 'sk-add">' not in sh
    sp = ctx.new_page(); sp.set_content(sh.replace('window.print()', '0')); sp.wait_for_timeout(100)
    cells = sp.eval_on_selector_all('tbody tr', 'rs=>rs.map(r=>[...r.cells].slice(0,3).map(c=>c.innerText.trim()))')
    assert cells[0] == ['1', 'Human Blitzer', 'Anna'] and cells[2] == ['3', 'Human Lineman', 'Cid'], cells
    sty = sp.eval_on_selector('.sk-p', 'e=>[getComputedStyle(e).fontStyle,getComputedStyle(e).color]')
    assert sty == ['italic', 'rgb(27, 82, 168)'], sty
    sp.screenshot(path=OUT + '/print-team.png', full_page=True)
    sp.set_viewport_size({'width': 390, 'height': 800}); sp.screenshot(path=OUT + '/print-team-390.png', full_page=True)

    # ---------- "My team" sidebar
    page.bring_to_front()
    put(page, 'teams/blues', {'name': 'Blues', 'raceKey': 'orc', 'race': 'Orc', 'rerolls': 0, 'rerollCost': 60, 'fans': 3, 'ownerId': 'u2', 'c1': '#2233aa', 'c2': '#ffffff'})
    put(page, 'teams/greens', {'name': 'Greens', 'raceKey': 'wood-elf', 'race': 'Wood Elf', 'rerolls': 0, 'rerollCost': 50, 'fans': 1, 'ownerId': 'u3', 'c1': '#22aa44', 'c2': '#ffffff'})
    put(page, 'matches/m1', {'kind': 'league', 'round': 1, 'date': '2026-12-20', 'home': 'reds', 'away': 'blues', 'status': 'scheduled', 'createdAt': 1})
    put(page, 'matches/m2', {'kind': 'league', 'round': 2, 'date': '2027-01-10', 'home': 'greens', 'away': 'reds', 'status': 'scheduled', 'createdAt': 2})
    put(page, 'matches/m3', {'kind': 'league', 'round': 1, 'date': '2026-12-20', 'home': 'greens', 'away': 'blues', 'status': 'scheduled', 'createdAt': 3})
    page.goto(PAGE + '#home'); page.wait_for_timeout(400)
    assert page.locator('#myBtn').is_visible() and not page.locator('#side').is_visible()
    page.click('#myBtn'); page.wait_for_timeout(350)
    side = page.inner_text('#side')
    assert page.locator('#side').is_visible() and 'Reds' in side and 'v Blues' in side and '@ Greens' in side and 'Greens v Blues' not in side, side
    assert page.get_attribute('#myBtn', 'aria-expanded') == 'true'
    assert page.eval_on_selector_all('#side .smatch', 'es=>es.map(e=>e.getAttribute("href"))') == ['#match-m1', '#match-m2']
    page.screenshot(path=OUT + '/side-open.png')
    page.click('#side .slinks a[href="#roster-reds"]'); page.wait_for_timeout(400)
    assert page.url.endswith('#roster-reds') and not page.locator('#side').is_visible()
    page.click('#myBtn'); page.wait_for_timeout(300); page.keyboard.press('Escape'); page.wait_for_timeout(300)
    assert not page.locator('#side').is_visible()
    page.click('#myBtn'); page.wait_for_timeout(300); page.click('#sideBack', position={'x': 1200, 'y': 500}); page.wait_for_timeout(300)
    assert not page.locator('#side').is_visible()
    # the home banner picture loads and is shown whole
    go(page, 'home') if 'go' in dir() else None
    assert page.evaluate('(()=>new Promise(r=>{const i=new Image();i.onload=()=>r(i.naturalWidth);i.onerror=()=>r(0);i.src="banner-hero.webp"}))()') == 2400
    # brand ball picture loads
    assert page.evaluate('(()=>{const i=document.querySelector(".brand img.ball");return i&&i.complete&&i.naturalWidth>0})()')
    for theme in ['light', 'dark']:
        page.evaluate(f'document.documentElement.dataset.theme="{theme}"')
        page.set_viewport_size({'width': 1280, 'height': 900}); page.goto(PAGE + '#home'); page.wait_for_timeout(400)
        page.click('#myBtn'); page.wait_for_timeout(350); page.screenshot(path=OUT + f'/side-{theme}.png')
        page.set_viewport_size({'width': 1900, 'height': 1000}); page.goto(PAGE + '#roster-reds'); page.wait_for_timeout(400)
        assert page.locator('#side').is_visible() and not page.locator('#myBtn').is_visible(), 'docked on wide screens'
        box = page.locator('#side').bounding_box(); main = page.evaluate('(()=>{const r=document.querySelector("#app").getBoundingClientRect(),cs=getComputedStyle(document.querySelector("#app"));return r.left+parseFloat(cs.paddingLeft)})()')
        assert box['x'] + box['width'] < main, (box, main)
        page.screenshot(path=OUT + f'/side-wide-{theme}.png')
        page.set_viewport_size({'width': 390, 'height': 800}); page.goto(PAGE + '#home'); page.wait_for_timeout(400)
        assert page.evaluate('document.documentElement.scrollWidth') <= 391
        page.screenshot(path=OUT + f'/side-390-{theme}-closed.png')
        page.click('#bnMore'); page.wait_for_timeout(250); page.click('#moreSideBtn'); page.wait_for_timeout(350); page.screenshot(path=OUT + f'/side-390-{theme}.png')
        page.keyboard.press('Escape'); page.wait_for_timeout(300)
    # team overview shows the roster table, with gained skills coloured
    for theme in ['light', 'dark']:
        page.evaluate(f'document.documentElement.dataset.theme="{theme}"')
        page.set_viewport_size({'width': 1280, 'height': 900}); page.goto(PAGE + '#team-reds'); page.wait_for_timeout(400)
        assert page.locator('#app table .sk-p').count() >= 2 and page.locator('#app table .sk-s').count() == 1 and 'Player cards' in page.inner_text('#app')
        page.screenshot(path=OUT + f'/overview-{theme}.png', full_page=True)
        page.set_viewport_size({'width': 390, 'height': 800}); page.goto(PAGE + '#home'); page.goto(PAGE + '#team-reds'); page.wait_for_timeout(400)
        assert page.evaluate('document.documentElement.scrollWidth') <= 391
        page.screenshot(path=OUT + f'/overview-390-{theme}.png', full_page=True)
    # a visitor (not signed in) gets no sidebar
    as_user(page, '', False, 'home'); page.wait_for_timeout(200)
    assert page.locator('#myBtn').count() == 0 and not page.locator('#side').is_visible()
    b.close()
print('ERRORS', errors)
