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
    page.click('[data-act=teamPrint]'); page.wait_for_timeout(200)
    sh = page.evaluate('window.__saved')[-1]['data']
    open(OUT + '/teamsheet8.html', 'w').write(sh)
    assert sh.index('>Position</th>') < sh.index('>Name</th>')
    assert '<span class="sk-add sk-p">Guard</span>' in sh and '<span class="sk-add sk-s">Dodge</span>' in sh and '<span class="sk-add sk-p">Mighty Blow</span>' in sh, sh[sh.find('<tbody>'):][:1200]
    assert 'Block, Tackle, <span' in sh and 'sk-add">' not in sh   # starting skills stay plain, nothing uncoloured here
    sp = ctx.new_page(); sp.set_content(sh.replace('window.print()', '0')); sp.wait_for_timeout(100)
    cells = sp.eval_on_selector_all('tbody tr', 'rs=>rs.map(r=>[...r.cells].slice(0,3).map(c=>c.innerText.trim()))')
    assert cells[0] == ['1', 'Human Blitzer', 'Anna'] and cells[2] == ['3', 'Human Lineman', 'Cid'], cells
    sty = sp.eval_on_selector('.sk-p', 'e=>[getComputedStyle(e).fontStyle,getComputedStyle(e).color]')
    assert sty == ['italic', 'rgb(31, 95, 191)'], sty
    sp.screenshot(path=OUT + '/print-team.png', full_page=True)
    sp.set_viewport_size({'width': 390, 'height': 800}); sp.screenshot(path=OUT + '/print-team-390.png', full_page=True)
    sp2 = ctx.new_page(); sp2.set_content(open(OUT + '/sheet.html').read().replace('window.print()', '0')) if _os.path.exists(OUT + '/sheet.html') else None
    if _os.path.exists(OUT + '/sheet.html'): sp2.wait_for_timeout(100); sp2.screenshot(path=OUT + '/print-list.png', full_page=True)
    b.close()
print('ERRORS', errors)
