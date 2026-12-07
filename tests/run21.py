# Match day on a phone: the pre-game squad list (position, characteristics, tick who plays), the slim match bar that replaces the site header on the pre-game, live and post-game pages, bigger buttons, actions pinned to the bottom, and live matches opening the live page from Matches & Results.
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
def vis(page, sel): return page.locator(sel).first.is_visible()
def h(page, sel): return page.locator(sel).first.bounding_box()['height']
def flow_ok(page, step):
    assert page.evaluate('document.documentElement.dataset.flow') == step
    assert not vis(page, 'header.top') and vis(page, '#app .fbar'), 'phones: the site header gives way to the match bar'
    assert page.inner_text('#app .fsteps [aria-current=step]').strip().lower() == {'pre': 'pre-game', 'live': 'live', 'post': 'post-game'}[step]
    assert page.locator('#app .nofl:visible').count() == 0   # the big heading and the old back button are hidden
    assert page.evaluate("document.documentElement.scrollWidth") <= 390, 'nothing sticks out sideways'
    for b in page.locator('#app .btn:visible').all():
        bb = b.bounding_box()
        if bb and bb['height']: assert bb['height'] >= 44, (b.inner_text(), bb)   # big enough to tap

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
    put(page, 'members/u2', {'name': 'Two', 'createdAt': 2}); put(page, 'roles/u2', {'role': 'coach'})
    put(page, 'teams/reds', {'name': 'Reikland Reavers', 'raceKey': 'human', 'race': 'Human', 'rerolls': 0, 'rerollCost': 50, 'fans': 2, 'ownerId': 'own', 'c1': '#aa2222', 'c2': '#ffffff'})
    put(page, 'teams/blues', {'name': 'Orcland Raiders', 'raceKey': 'orc', 'race': 'Orc', 'rerolls': 0, 'rerollCost': 60, 'fans': 3, 'ownerId': 'u2', 'c1': '#2233aa', 'c2': '#ffffff'})
    put(page, 'ledger/l1', {'teamId': 'reds', 'amount': 1000, 'note': 'Start', 'date': '2026-12-01', 'at': 1})
    put(page, 'ledger/l2', {'teamId': 'blues', 'amount': 1000, 'note': 'Start', 'date': '2026-12-01', 'at': 1})
    for i in range(11): put(page, f'players/r{i}', {'teamId': 'reds', 'num': i + 1, 'name': f'Red{i+1}', 'pos': 'Human Lineman', 'posKey': 'Human Lineman', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 50, 'skills': '', 'pri': 'G', 'sec': 'ASD', 'status': 'active', 'adv': []})
    put(page, 'players/r11', {'teamId': 'reds', 'num': 12, 'name': 'Grimm', 'pos': 'Ogre', 'posKey': 'Ogre', 'ma': 5, 'st': 5, 'ag': 4, 'pa': 5, 'av': 10, 'cost': 140, 'skills': 'Bone Head, Mighty Blow, Thick Skull', 'pri': 'S', 'sec': 'AG', 'status': 'active', 'adv': [{'vt': 'p', 'skill': 'Block', 'spp': 6}]})
    for i in range(11): put(page, f'players/b{i}', {'teamId': 'blues', 'num': i + 1, 'name': f'Blue{i+1}', 'pos': 'Orc Lineman', 'posKey': 'Orc Lineman', 'ma': 5, 'st': 3, 'ag': 3, 'pa': 4, 'av': 10, 'cost': 50, 'skills': '', 'pri': 'GS', 'sec': 'AD', 'status': 'active', 'adv': []})
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'Season 1', 'started': True})
    put(page, 'matches/m1', {'kind': 'league', 'round': 1, 'date': '2026-12-06', 'home': 'reds', 'away': 'blues', 'status': 'scheduled', 'createdAt': 1})
    as_user(page, 'own', True, 'pre-m1'); page.wait_for_timeout(300)

    # ---------- desktop: the usual header and heading; the squad list shows positions and characteristics
    assert vis(page, 'header.top') and not vis(page, '#app .fbar') and vis(page, '#app h2.crh')
    rows = page.locator('#app .plist').first.locator('.plr')
    assert rows.count() == 12
    og = page.locator('#app .plr:has(input[value=r11])')
    t = og.inner_text(); assert 'Grimm' in t and 'Ogre' in t and 'Mighty Blow' in t and 'Block' in t and '10+' in t, t
    assert og.locator('.plst span').all_inner_texts() == ['MA\n5', 'ST\n5', 'AG\n4+', 'PA\n5+', 'AV\n10+'], og.locator('.plst span').all_inner_texts()
    assert page.inner_text('#plc-h') == '12' and '12 of 12 ticked' in page.inner_text('#app .plhead')
    page.screenshot(path=OUT + '/squad-light.png', full_page=True)
    # untick by tapping anywhere on the row: counted at once, the row dims
    page.locator('#app .plr:has(input[value=r3]) .plm').click(); page.wait_for_timeout(80)
    assert page.inner_text('#plc-h') == '11' and 'off' in page.get_attribute('#app .plr:has(input[value=r3])', 'class')
    # None, then All
    page.click('[data-act=plSet][data-k=h][data-v=none]'); page.wait_for_timeout(150)
    assert page.inner_text('#plc-h') == '0' and page.locator('#app .plist').first.locator('input:checked').count() == 0
    page.click('[data-act=plSet][data-k=h][data-v=all]'); page.wait_for_timeout(150)
    assert page.inner_text('#plc-h') == '12'
    page.locator('#app .plr:has(input[value=r11])').click(); page.wait_for_timeout(80)   # the Ogre sits this one out
    page.click('[data-act=savePre]'); page.wait_for_timeout(300)
    assert sorted(store(page, 'matches')['m1']['pre']['plH']) == sorted(f'r{i}' for i in range(11))
    # a coach from outside the match sees the list but can't change it
    put(page, 'members/u3', {'name': 'Three', 'createdAt': 3}); put(page, 'roles/u3', {'role': 'coach'})
    as_user(page, 'u3', False, 'pre-m1'); page.wait_for_timeout(300)   # a coach from outside this match
    assert page.locator('#app .plr input:disabled').count() == 23 and page.locator('[data-act=plSet]').count() == 0
    as_user(page, 'own', True, 'pre-m1'); page.wait_for_timeout(300)
    assert page.inner_text('#plc-h') == '11'

    # ---------- phone: pre-game
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(250)
    flow_ok(page, 'pre')
    fb = page.locator('#app .fbar').bounding_box(); assert fb['y'] == 0 and fb['height'] < 80, fb
    assert 'Reikland Reavers' in page.inner_text('#app .fbt') and 'Orcland Raiders' in page.inner_text('#app .fbt')
    act = page.locator('#app .flowact').bounding_box(); assert abs(act['y'] + act['height'] - 844) < 2, act   # Kick off pinned to the bottom
    assert vis(page, '#app .flowact [data-act=startLive]') and not vis(page, '#app .flowact .ghost')
    page.screenshot(path=OUT + '/flow-pre-390.png')
    page.locator('#app .plist').first.scroll_into_view_if_needed(); page.wait_for_timeout(100)
    page.screenshot(path=OUT + '/flow-squad-390.png')
    page.evaluate('window.scrollTo(0,document.body.scrollHeight)'); page.wait_for_timeout(100)
    assert abs(page.locator('#app .fbar').bounding_box()['y']) < 1, 'the match bar stays at the top while scrolling'
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.evaluate('window.scrollTo(0,0)'); page.wait_for_timeout(100)
    page.screenshot(path=OUT + '/flow-pre-dark-390.png')
    page.evaluate('document.documentElement.dataset.theme="light"')
    # ---------- phone: live
    page.click('#app .flowact [data-act=startLive]'); page.wait_for_timeout(400)
    assert '#live-m1' in page.url; flow_ok(page, 'live')
    assert '0–0' in page.inner_text('#app .fbt')
    ev = page.locator('#app .evb').first.locator('.btn')
    assert ev.count() == 6 and all(x.bounding_box()['height'] >= 60 for x in ev.all())
    assert len({round(x.bounding_box()['y']) for x in ev.all()}) == 2, 'three to a row'
    page.screenshot(path=OUT + '/flow-live-390.png')
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(100)
    page.screenshot(path=OUT + '/flow-live-dark-390.png'); page.evaluate('document.documentElement.dataset.theme="light"')
    page.click('[data-act=ev][data-k=td][data-s=h]'); page.wait_for_timeout(150); fill(page, {'pid': 'r0'}); submit(page); page.wait_for_timeout(300)
    assert '1–0' in page.inner_text('#app .fbt'), page.inner_text('#app .fbt')
    # ---------- Matches & Results: the live match opens the live page; the back arrow leaves the match flow
    page.click('#app .fbk'); page.wait_for_timeout(250)
    assert '#match-m1' in page.url and vis(page, 'header.top') and page.evaluate('document.documentElement.dataset.flow') is None
    go(page, 'fixtures'); assert page.get_attribute('#app a.fxm', 'href') == '#live-m1'
    page.click('#app a.fxm'); page.wait_for_timeout(300); assert '#live-m1' in page.url
    # ---------- phone: post-game
    page.evaluate("window.claude.use('db').then(db=>db.doc('matches/m1').update({live:{half:2,turnH:8,turnA:8,active:''}}))"); page.wait_for_timeout(250)
    page.click('[data-act=endLive]'); page.wait_for_timeout(150); submit(page); page.wait_for_timeout(400)
    assert '#post-m1' in page.url; flow_ok(page, 'post')
    act = page.locator('#app .flowact').bounding_box(); assert abs(act['y'] + act['height'] - 844) < 2, act
    page.screenshot(path=OUT + '/flow-post-390.png')
    for k in ['ffH', 'ffA', 'fanH', 'fanA', 'emH', 'emA', 'emSubH', 'emSubA']:
        if page.locator(f'[data-act=poRoll][data-k={k}]').count(): page.click(f'[data-act=poRoll][data-k={k}]'); page.wait_for_timeout(250)
    for s in ['h', 'a']:
        if page.locator(f'[data-act=mvpRoll][data-k={s}]').count(): page.click(f'[data-act=mvpRoll][data-k={s}]'); page.wait_for_timeout(250)
    page.click('#app .flowact [data-act=postSave]'); page.wait_for_timeout(700)
    assert '#match-m1' in page.url and vis(page, 'header.top'), (page.url, page.inner_text('#toast'))
    go(page, 'fixtures'); assert page.get_attribute('#app a.fxm', 'href') == '#match-m1'   # played: back to the match page
    # ---------- desktop again: nothing of the phone layout shows
    page.set_viewport_size({'width': 1280, 'height': 900}); go(page, 'post-m1')
    assert vis(page, 'header.top') and not vis(page, '#app .fbar')
    b.close()
print('ERRORS', errors)
