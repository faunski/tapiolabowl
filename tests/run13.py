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
def tiles(page): return page.eval_on_selector_all('#app .tile .v', 'es=>es.map(e=>e.innerText.replace(/\\n/g,""))')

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
    # seed teams/players/ledger
    put(page, 'teams/reds', {'name': 'Reds', 'raceKey': 'human', 'race': 'Human', 'rerolls': 0, 'rerollCost': 50, 'fans': 2, 'ownerId': 'own', 'c1': '#aa2222', 'c2': '#ffffff'})
    put(page, 'teams/blues', {'name': 'Blues', 'raceKey': 'orc', 'race': 'Orc', 'rerolls': 0, 'rerollCost': 60, 'fans': 3, 'ownerId': 'u2', 'c1': '#2233aa', 'c2': '#ffffff', 'brutes': True})
    put(page, 'ledger/l1', {'teamId': 'reds', 'amount': 1000, 'note': 'Start', 'date': '2026-12-01', 'at': 1})
    put(page, 'ledger/l2', {'teamId': 'blues', 'amount': 1000, 'note': 'Start', 'date': '2026-12-01', 'at': 1})
    for i in range(9): put(page, f'players/r{i}', {'teamId': 'reds', 'num': i + 1, 'name': f'Red{i+1}', 'pos': 'Human Lineman', 'posKey': 'Human Lineman', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 50, 'skills': '', 'pri': 'G', 'sec': 'ASD', 'status': 'active', 'adv': []})
    for i in range(11): put(page, f'players/b{i}', {'teamId': 'blues', 'num': i + 1, 'name': f'Blue{i+1}', 'pos': 'Orc Lineman', 'posKey': 'Orc Lineman', 'ma': 5, 'st': 3, 'ag': 3, 'pa': 4, 'av': 10, 'cost': 50, 'skills': '', 'pri': 'GS', 'sec': 'AD', 'status': 'active', 'adv': []})
    put(page, 'players/b11', {'teamId': 'blues', 'num': 12, 'name': 'Blitz', 'pos': 'Orc Blitzer', 'posKey': 'Orc Blitzer', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 10, 'cost': 85, 'skills': 'Block, Break Tackle', 'pri': 'GS', 'sec': 'AD', 'status': 'active', 'adv': []})
    put(page, 'matches/m1', {'kind': 'league', 'round': 1, 'date': '', 'home': 'reds', 'away': 'blues', 'status': 'scheduled', 'createdAt': 1,
        'pre': {'weather': 'Perfect Conditions', 'plH': [f'r{i}' for i in range(9)], 'plA': [f'b{i}' for i in range(12)]}, 'live': {'on': True, 'half': 1, 'turnH': 0, 'turnA': 0, 'hs': 0, 'as': 0}})
    as_user(page, 'own', True, 'live-m1')
    L = lambda: store(page, 'matches')['m1']['live']
    ev = lambda: list(store(page, 'matches/m1/events').values())
    def endturn(): page.click('[data-act=endTurn]'); page.wait_for_timeout(150)
    def kick(kt=None):
        page.click('.kickbar [data-act=kickoff]'); page.wait_for_timeout(120)
        if kt: fill(page, {'kt': kt})
        fill(page, {'kr': '7'}); submit(page); assert not dlg(page), page.inner_text('#dmsg')
    assert page.locator('[data-act=endTurn]').count() == 0   # nobody's turn before the kick-off

    # ---------- turns alternate: the receiving team goes first, End turn passes it on
    kick('a')
    l = L(); assert l['active'] == 'h' and l['turnH'] == 1 and l['turnA'] == 0 and l['recv1'] == 'h', l
    assert page.locator('[data-act=endTurn]').count() == 1 and page.locator('.lv .turn.on').count() == 1 and 'Their turn' in text(page)
    endturn(); l = L(); assert l['active'] == 'a' and l['turnA'] == 1, l
    endturn(); l = L(); assert l['active'] == 'h' and l['turnH'] == 2, l
    page.click('[data-act=turnBack]'); page.wait_for_timeout(150); l = L(); assert l['active'] == 'a' and l['turnH'] == 1 and l['turnA'] == 1, l
    page.click('[data-act=turnBack]'); page.wait_for_timeout(150); l = L(); assert l['active'] == 'h' and l['turnH'] == 1 and l['turnA'] == 0, l
    page.click('[data-act=turnBack]'); page.wait_for_timeout(150); l = L(); assert l['turnH'] == 1, l   # can't go before the first turn
    # a touchdown ends the turn; the scorer kicks and the other team plays next
    page.click('[data-act=ev][data-k=td][data-s=h]'); page.wait_for_timeout(100); fill(page, {'pid': 'r0'}); submit(page)
    l = L(); assert not l.get('active') and l['hs'] == 1, l
    assert page.locator('[data-act=endTurn]').count() == 0 and 'Touchdown Reds' in text(page)
    page.click('.kickbar [data-act=kickoff]'); page.wait_for_timeout(120); assert page.input_value('#dlgForm [name=kt]') == 'h'
    page.click('#koRoll'); page.wait_for_timeout(50); submit(page)
    if dlg(page): fill(page, {'wxs': 'Perfect Conditions'}); submit(page)   # a weather roll asks for the new weather
    l = L(); assert l['active'] == 'a' and l['turnA'] == 1, l
    k = [e for e in ev() if e['t'] == 'kick'][-1]; assert k['dice'].startswith('2D6:'), k
    assert '2D6:' in page.inner_text('.feed') if page.locator('.feed').count() else '2D6:' in text(page)

    # ---------- dice bar rolls go into the feed
    page.click('[data-act=dice][data-k=d6]'); page.wait_for_timeout(200)
    d = [e for e in ev() if e['t'] == 'dice']; assert len(d) == 1 and d[0]['text'].startswith('D6:') and d[0]['team'] == 'a', d
    page.click('[data-act=dice][data-k="2d6"]'); page.wait_for_timeout(200)
    assert len([e for e in ev() if e['t'] == 'dice']) == 2 and 'Dice' in text(page) and 'D6:' in text(page)

    # ---------- casualty roll: D16 then D6 for a lasting injury
    page.click('[data-act=ev][data-k=cas][data-s=a]'); page.wait_for_timeout(120)
    page.evaluate('window.__r=Math.random;Math.random=()=>0.8'); page.click('#casRollBtn'); page.evaluate('Math.random=window.__r')
    assert page.input_value('#dlgForm [name=out]') == 'li-ag' and 'D16: 13' in page.inner_text('#casOut') and 'Dislocated Hip' in page.inner_text('#casOut'), page.inner_text('#casOut')
    fill(page, {'pid': 'b11', 'vpid': 'r2'}); submit(page); assert not dlg(page), page.inner_text('#dmsg')
    assert not [e for e in ev() if e['t'] == 'cas'], 'Mid-turn casualty should not commit to events before turn ends'
    c = [e for e in L().get('turnBuf', []) if e['t'] == 'cas'][-1]; assert c['out'] == 'li-ag' and 'Dislocated Hip' in c['dice'], c
    assert 'D16: 13' in text(page)
    # rolled, then changed by hand: the roll is not stored
    page.click('[data-act=ev][data-k=cas][data-s=a]'); page.wait_for_timeout(120)
    page.evaluate('window.__r=Math.random;Math.random=()=>0.0'); page.click('#casRollBtn'); page.evaluate('Math.random=window.__r')
    assert page.input_value('#dlgForm [name=out]') == 'bh'
    fill(page, {'pid': '', 'vpid': 'r3', 'out': 'dead'}); submit(page)
    c = [e for e in L().get('turnBuf', []) if e['t'] == 'cas'][-1]; assert c['out'] == 'dead' and 'dice' not in c, c
    # own injury dialog has the roll too; 15-16 is Dead
    page.click('[data-act=ev][data-k=inj][data-s=h]'); page.wait_for_timeout(120)
    page.evaluate('window.__r=Math.random;Math.random=()=>0.99'); page.click('#casRollBtn'); page.evaluate('Math.random=window.__r')
    assert page.input_value('#dlgForm [name=out]') == 'dead'; page.click('#dlgForm [data-close]')

    # ---------- half-time and full time once both teams have had 8 turns
    put(page, 'matches/m1', {**store(page, 'matches')['m1'], 'live': {**L(), 'turnH': 8, 'turnA': 8, 'active': 'a'}}); page.wait_for_timeout(150)
    endturn(); assert not L().get('active') and 'Half-time' in text(page) and 'Reds kick off the second half' in text(page), text(page)[:800]
    assert page.locator('.kickbar [data-act=kickoff]').count() == 0
    page.click('.kickbar [data-act=half]'); page.wait_for_timeout(100); submit(page); page.wait_for_timeout(150)
    l = L(); assert l['half'] == 2 and l['turnH'] == 0 and l['turnA'] == 0, l
    page.click('.kickbar [data-act=kickoff]'); page.wait_for_timeout(120); assert page.input_value('#dlgForm [name=kt]') == 'h'   # first-half receivers kick
    fill(page, {'kr': '7'}); submit(page)
    l = L(); assert l['active'] == 'a' and l['turnA'] == 1 and l['recv1'] == 'h', l
    for theme in ['light', 'dark']:
        page.evaluate(f'document.documentElement.dataset.theme="{theme}"'); page.wait_for_timeout(80)
        page.screenshot(path=OUT + f'/live-turns-{theme}.png', full_page=True)
    put(page, 'matches/m1', {**store(page, 'matches')['m1'], 'live': {**L(), 'turnH': 8, 'turnA': 8, 'active': 'h'}}); page.wait_for_timeout(150)
    endturn(); assert 'Full time' in text(page) and page.locator('.kickbar [data-act=endLive]').count() == 1
    page.set_viewport_size({'width': 390, 'height': 844}); go(page, 'live-m1')
    assert page.evaluate('document.documentElement.scrollWidth') <= 391
    page.screenshot(path=OUT + '/live-turns-390.png', full_page=True)
    page.set_viewport_size({'width': 1280, 'height': 900})
    # ---------- lore log: words and pictures during the game, apart from the match feed
    import io
    from PIL import Image
    buf = io.BytesIO(); Image.new('RGB', (900, 600), (170, 40, 40)).save(buf, 'PNG')
    put(page, 'matches/m3', {'kind': 'friendly', 'round': 0, 'date': '', 'home': 'reds', 'away': 'blues', 'status': 'scheduled', 'createdAt': 3,
        'pre': {'weather': 'Perfect Conditions'}, 'live': {'on': True, 'half': 1, 'turnH': 2, 'turnA': 1, 'active': 'h', 'hs': 0, 'as': 0}})
    go(page, 'live-m3'); page.wait_for_timeout(150)
    assert 'Completed pass' in page.inner_text('.evb') and 'Completion' not in text(page)
    assert page.locator('[data-act=endLive]').count() == 0 and page.locator('[data-act=forfeit]').count() == 1   # ending early isn't offered
    page.click('[data-act=loreAdd]'); page.wait_for_timeout(150)
    cam_info = page.evaluate("""(()=>{const c=document.querySelector('#lfCam'),f=document.querySelector('#lfFiles'),cl=c.closest('label'),fl=f.closest('label');return {cap:c.getAttribute('capture'),acc:c.getAttribute('accept'),cmul:c.hasAttribute('multiple'),cpri:cl.classList.contains('pri'),fpri:fl.classList.contains('pri'),fmul:f.hasAttribute('multiple'),first:!!(cl.compareDocumentPosition(fl)&Node.DOCUMENT_POSITION_FOLLOWING)}})()""")
    assert cam_info == {'cap': 'environment', 'acc': 'image/*', 'cmul': False, 'cpri': True, 'fpri': False, 'fmul': True, 'first': True}, cam_info
    submit(page); assert dlg(page) and 'Write something' in page.inner_text('#dmsg')
    fill(page, {'text': 'The Troll ate the ball carrier.\n\nThe crowd went wild.'})
    page.set_input_files('#lfCam', files=[{'name': 'cam.jpg', 'mimeType': '', 'buffer': buf.getvalue()}]); page.wait_for_timeout(500)
    assert page.locator('#lfThumbs img').count() == 1
    page.screenshot(path=OUT + '/lore-cam-dlg.png')
    page.set_input_files('#lfFiles', files=[{'name': 'pitch.png', 'mimeType': 'image/png', 'buffer': buf.getvalue()}]); page.wait_for_timeout(500)
    assert page.locator('#lfThumbs img').count() == 2
    page.click('#lfThumbs button >> nth=1'); page.wait_for_timeout(100)
    assert page.locator('#lfThumbs img').count() == 1
    submit(page); page.wait_for_timeout(300); assert not dlg(page), page.inner_text('#dmsg')
    ev3 = list(store(page, 'matches/m3/events').values()); lo = [e for e in ev3 if e['t'] == 'lore']
    assert len(lo) == 1 and lo[0]['turn'] == 2 and lo[0]['half'] == 1 and len(lo[0]['pics']) == 1 and lo[0]['name'] == 'Boss', lo
    assert store(page, 'pics')[lo[0]['pics'][0]]['match'] == 'm3'
    page.click('[data-act=ev][data-k=cp][data-s=h]'); page.wait_for_timeout(100); fill(page, {'pid': 'r1'}); submit(page)
    feedtxt = page.inner_text('.feedlore section >> nth=0'); loretxt = page.inner_text('.lore')
    assert 'Completed pass' in feedtxt and 'Troll ate' not in feedtxt and 'Troll ate' in loretxt and 'half 1, turn 2' in loretxt, (feedtxt, loretxt)
    page.wait_for_timeout(300); assert page.evaluate("(()=>{const i=document.querySelector('.lore img[data-pic]');return !!i&&i.src.startsWith('data:image/jpeg')})()")
    for theme in ['light', 'dark']:
        page.evaluate(f'document.documentElement.dataset.theme="{theme}"'); page.wait_for_timeout(60)
        page.screenshot(path=OUT + f'/lore-live-{theme}.png', full_page=True)
    page.evaluate('document.documentElement.dataset.theme="light"')
    # a viewer who isn't a coach sees it but can't add or delete
    as_user(page, 'viewer', False, 'live-m3'); page.wait_for_timeout(200)
    assert 'Troll ate' in page.inner_text('.lore') and page.locator('[data-act=loreAdd]').count() == 0 and page.locator('[data-act=loreDel]').count() == 0
    as_user(page, 'own', True, 'live-m3')
    # forfeit ends it; the match page keeps the lore and the feed
    page.click('[data-act=forfeit]'); page.wait_for_timeout(150); page.check('#dlgForm [name=who][value=h]'); submit(page); page.wait_for_timeout(300)
    assert '#post-m3' in page.url and page.input_value('#po-conc') == 'home' and page.input_value('#po-as') == '2' and page.input_value('#po-hs') == '0'
    go(page, 'match-m3'); page.wait_for_timeout(200)
    assert 'Troll ate' in page.inner_text('.lore') and page.locator('.feedarch').count() == 1
    assert page.locator('.big .crest').count() == 2 and page.locator('.card h3 .crest').count() == 2   # team logos on the result page
    page.click('.feedarch summary'); page.wait_for_timeout(80); fa = page.inner_text('.feedarch')
    assert 'Forfeit' in fa and 'gave up' in fa and 'Completed pass' in fa and 'Troll' not in fa, fa
    page.screenshot(path=OUT + '/match-lore.png', full_page=True)
    page.click('[data-act=loreDel]'); page.wait_for_timeout(150); submit(page); page.wait_for_timeout(300)
    assert not [e for e in store(page, 'matches/m3/events').values() if e['t'] == 'lore'] and lo[0]['pics'][0] not in store(page, 'pics')

    # ---------- injured and dead players get a clear red notice
    pl = store(page, 'players')
    put(page, 'players/r5', {**pl['r5'], 'inj': [{'kind': 'sh', 'date': '2026-12-01', 'gp': 0}]})
    put(page, 'players/r6', {**pl['r6'], 'inj': [{'kind': 'dead', 'date': '2026-12-02', 'gp': 0}]})
    put(page, 'players/r7', {**pl['r7'], 'inj': [{'kind': 'si', 'date': '2026-12-02', 'gp': 0, 'mng': False}, {'kind': 'li-av', 'date': '2026-12-02', 'gp': 0, 'mng': False}]})
    go(page, 'player-r5'); b5 = page.inner_text('.injb'); assert 'Injured: misses the next game'.lower() in b5.lower() and 'Seriously Hurt' in b5 and page.locator('.injb svg.skull').count() == 1, b5
    for theme in ['light', 'dark']:
        page.evaluate(f'document.documentElement.dataset.theme="{theme}"'); page.wait_for_timeout(60); page.screenshot(path=OUT + f'/injured-{theme}.png')
    page.evaluate('document.documentElement.dataset.theme="light"')
    go(page, 'player-r6'); b6 = page.inner_text('.injb.dead'); assert 'dead' in b6.lower() and 'was killed' in b6, b6
    page.screenshot(path=OUT + '/dead.png')
    go(page, 'player-r7'); b7 = page.inner_text('.injb.perm'); assert '1 niggling injury' in b7 and '−1 AV' in b7, b7
    go(page, 'player-r8'); assert page.locator('.injb').count() == 0

    # ---------- top bar: Home + season in the corner; every tab fully visible at common widths
    for w in [1920, 1600, 1440, 1366, 1280, 1100, 900, 800]:
        page.set_viewport_size({'width': w, 'height': 900}); go(page, 'home'); page.wait_for_selector('#homeLink[aria-current=page]', timeout=5000); page.wait_for_timeout(150)
        r = page.evaluate('''(()=>{const n=document.getElementById('tabs'),a=[...n.querySelectorAll('a')],nb=n.getBoundingClientRect(),last=a[a.length-1].getBoundingClientRect();
          return {over:n.scrollWidth>n.clientWidth+1,lastR:last.right,navR:nb.right,two:document.querySelector('.top').classList.contains('two'),txt:a[a.length-1].innerText,home:document.getElementById('homeLink').innerText}})()''')
        assert r['lastR'] <= r['navR'] + 1 and r['txt'] == 'League' and not page.evaluate("document.getElementById('tabs').classList.contains('more')"), (w, r)
        assert r['home'].split('\n')[0] == 'Home' and 'Season 1' in r['home'], r
        page.wait_for_selector('#homeLink[aria-current=page]', timeout=5000)
        if w in (1600, 1280):
            for theme in ['light', 'dark']:
                page.evaluate(f'document.documentElement.dataset.theme="{theme}"'); page.wait_for_timeout(60)
                page.screenshot(path=OUT + f'/topbar-{w}-{theme}.png', clip={'x': 0, 'y': 0, 'width': w, 'height': 120})
    page.set_viewport_size({'width': 390, 'height': 844}); go(page, 'home'); page.wait_for_timeout(150)
    # phones: top header bar is hidden completely; thumb-friendly bottom tab bar (#bnav) + More sheet replace it
    assert page.is_visible('#bnav') and not page.is_visible('header.top') and not page.is_visible('#navToggle') and not page.is_visible('#tabs')
    page.screenshot(path=OUT + '/topbar-390.png')
    page.click('#bnMore'); page.wait_for_timeout(300)
    vis = page.evaluate("[...document.querySelectorAll('#moreSheet a')].map(a=>{const r=a.getBoundingClientRect();return r.width>0&&r.left>=0&&r.right<=innerWidth})")
    assert vis and all(vis), vis
    page.screenshot(path=OUT + '/topbar-390-open.png')
    page.click('#moreSheet a[href="#playoffs"]'); page.wait_for_timeout(300); assert page.url.endswith('#playoffs') and 'open' not in (page.get_attribute('#moreSheet', 'class') or '')
    # a live match or a waiting sign-up doesn't move the tabs (the badges take no space)
    page.set_viewport_size({'width': 1280, 'height': 900}); go(page, 'standings'); page.wait_for_timeout(200)
    y0 = page.evaluate("document.querySelector('#tabs a[href=\"#teams\"]').getBoundingClientRect().top"); h0 = page.evaluate("document.querySelector('.top').offsetHeight")
    w0 = page.evaluate("document.querySelector('#tabs a[href=\"#fixtures\"]').offsetWidth")
    assert page.locator('#tabs .tlive').count() == 1   # a match is live right now
    for mid, mm in store(page, 'matches').items():
        if (mm.get('live') or {}).get('on'): page.evaluate("id=>window.claude.use('db').then(db=>db.doc('matches/'+id).update({live:{on:false}}))", mid)
    page.wait_for_timeout(300); assert page.locator('#tabs .tlive').count() == 0
    assert page.evaluate("document.querySelector('#tabs a[href=\"#teams\"]').getBoundingClientRect().top") == y0 and page.evaluate("document.querySelector('.top').offsetHeight") == h0
    assert page.evaluate("document.querySelector('#tabs a[href=\"#fixtures\"]').offsetWidth") == w0
    page.click('#seasBtn'); page.wait_for_timeout(150); assert page.is_visible('#seasMenu'); page.keyboard.press('Escape')
    b.close()
print('ERRORS', errors)
