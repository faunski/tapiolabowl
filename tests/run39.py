# Gemini's match-day batch: pre-game shared live with roll locks, the match page following the game, turnover buttons and automatic turnovers, the appearance setting, logos with no icon, friendlies without a round.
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
def M1(page): return store(page, 'matches')['m1']
def evs(page): return list(store(page, 'matches/m1/events').values())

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
    put(page, 'members/u1', {'name': 'One', 'createdAt': 1}); put(page, 'roles/u1', {'role': 'coach'})
    put(page, 'members/u2', {'name': 'Two', 'createdAt': 1}); put(page, 'roles/u2', {'role': 'coach'})
    put(page, 'teams/reds', {'name': 'Reds', 'raceKey': 'human', 'race': 'Human', 'rerolls': 0, 'rerollCost': 50, 'fans': 2, 'ownerId': 'u1', 'c1': '#aa2222', 'c2': '#ffffff'})
    put(page, 'teams/blues', {'name': 'Blues', 'raceKey': 'orc', 'race': 'Orc', 'rerolls': 0, 'rerollCost': 60, 'fans': 3, 'ownerId': 'u2', 'c1': '#2233aa', 'c2': '#ffffff'})
    for t in ['reds', 'blues']: put(page, f'ledger/l{t}', {'teamId': t, 'amount': 1000, 'note': 'Start', 'date': '2026-12-01', 'at': 1})
    for i in range(11): put(page, f'players/r{i}', {'teamId': 'reds', 'num': i + 1, 'name': f'Red{i+1}', 'pos': 'Human Lineman', 'posKey': 'Human Lineman', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 50, 'skills': '', 'pri': 'G', 'sec': 'ASD', 'status': 'active', 'adv': []})
    for i in range(11): put(page, f'players/b{i}', {'teamId': 'blues', 'num': i + 1, 'name': f'Blue{i+1}', 'pos': 'Orc Lineman', 'posKey': 'Orc Lineman', 'ma': 5, 'st': 3, 'ag': 3, 'pa': 4, 'av': 10, 'cost': 50, 'skills': '', 'pri': 'GS', 'sec': 'AD', 'status': 'active', 'adv': []})
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'Season 1', 'started': True})
    base = {'kind': 'league', 'round': 1, 'date': '2026-12-06', 'home': 'reds', 'away': 'blues', 'status': 'scheduled', 'createdAt': 1}
    put(page, 'matches/m1', base)

    # ---------- the Blues coach is looking at the match page when the commissioner starts the pre-game: they're taken there
    as_user(page, 'u2', False, 'match-m1'); page.wait_for_timeout(200)
    assert page.url.endswith('#match-m1') and 'Pre-game has started' not in text(page)
    put(page, 'matches/m1', {**base, 'phase': 'pre', 'pre': {'startedAt': 1, 'at': 1}}); page.wait_for_timeout(500)
    assert page.url.endswith('#pre-m1'), page.url
    # someone arriving later sees a "pre-game has started" bar instead of being moved
    as_user(page, 'guest', False, 'match-m1'); page.wait_for_timeout(200)
    assert page.url.endswith('#match-m1') and 'Pre-game has started' in text(page) and page.locator("#app a.livebar[href='#pre-m1']").count() == 1
    assert 'watching the pre-game live' in (go(page, 'pre-m1') or text(page))

    # ---------- the Blues coach rolls their fans, weather, stadium & secret objective: each roll locks and secrets stay hidden from the opponent
    as_user(page, 'u2', False, 'pre-m1'); page.wait_for_timeout(200)
    assert page.locator('[data-prepl]').count() == 0 and page.locator('#pre-stadium').count() == 0 and page.locator('.pre-obj').count() == 0
    page.click('[data-act=preRoll][data-k=d3A]'); page.wait_for_timeout(300)
    pre = M1(page)['pre']; assert 1 <= pre['d3A'] <= 3 and pre['d3ALock']['how'] == 'rolled' and pre['d3ALock']['name'] == 'Two', pre
    assert page.locator('[data-act=preRoll][data-k=d3A]').count() == 0 and page.is_disabled('#pre-d3a') and 'rolled by Two' not in text(page)
    assert page.is_disabled('[data-act=startLive]') and 'Roll before kick-off' in text(page)
    page.click('[data-act=preWx]'); page.wait_for_timeout(300)
    pre = M1(page)['pre']; assert pre['weather'] and pre['wxLock']['how'] == 'rolled' and pre['wxRoll'], pre
    assert page.locator('[data-act=preWx]').count() == 0 and page.is_disabled('#pre-wxsel')
    # Stadium optional toggle + one-time roll lock
    page.check('[data-pre=useSt]'); page.wait_for_timeout(200)
    assert page.locator('#pre-stadium').count() == 1 and page.locator('[data-act=preStRoll]').count() == 1
    page.click('[data-act=preStRoll]'); page.wait_for_timeout(300)
    pre = M1(page)['pre']; assert pre['stadium'] and pre['stLock']['how'] == 'rolled' and pre['stRoll'], pre
    assert page.locator('[data-act=preStRoll]').count() == 0 and page.is_disabled('#pre-stadium') and page.is_disabled('[data-pre=useSt]')
    # Secret objectives optional toggle + one-time roll lock + private to rolling coach
    page.check('[data-pre=useObj]'); page.wait_for_timeout(200)
    assert page.locator('[data-act=preObjRoll][data-k=a]').count() == 1 and page.locator('[data-act=preObjRoll][data-k=h]').count() == 0
    page.click('[data-act=preObjRoll][data-k=a]'); page.wait_for_timeout(300)
    pre = M1(page)['pre']; assert pre['objA']['name'] and pre['objALock']['how'] == 'rolled', pre
    away_obj_name = pre['objA']['name']
    assert away_obj_name in text(page) and page.locator('[data-act=preObjRoll][data-k=a]').count() == 0 and page.is_disabled('[data-pre=useObj]')
    assert page.locator('[data-act=preReset]').count() == 0   # only admins can reset a roll
    page.screenshot(path=OUT + '/g3-pre-coach.png', full_page=True)
    # opponent coach (Reds) does NOT see Blues' secret objective, only that one was drawn; can draw their own
    as_user(page, 'u1', False, 'pre-m1'); page.wait_for_timeout(200)
    away_box = page.locator('#app .obj-side').nth(1).inner_text()
    assert away_obj_name not in away_box and 'hidden until revealed' in away_box and page.locator('#pre-obja').count() == 0, away_box
    assert page.locator('[data-act=preObjRoll][data-k=h]').count() == 1
    # ---------- the commissioner sees both secret objectives, cannot re-roll a locked fan factor directly, and can reset any roll made by mistake
    as_user(page, 'own', True, 'pre-m1'); page.wait_for_timeout(200)
    assert away_obj_name in text(page) and page.locator('[data-act=preReset]').count() == 4
    assert page.is_disabled('#pre-d3a') and page.locator('[data-act=preRoll][data-k=d3A]').count() == 0
    assert page.locator('[data-act=preReset][data-k=d3A]').count() == 1 and page.is_disabled('[data-act=startLive]')
    # rolling Reds fan factor locks it even for admin, hides roller name, and unlocks Kick off
    page.click('[data-act=preRoll][data-k=d3H]'); page.wait_for_timeout(250)
    assert page.is_disabled('#pre-d3h') and page.locator('[data-act=preRoll][data-k=d3H]').count() == 0 and 'rolled by Boss' not in text(page)
    assert not page.is_disabled('[data-act=startLive]')
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(150)
    page.screenshot(path=OUT + '/r39_pre_fans_dark.png', full_page=True)
    # Compact Inducements modal (med 660px) dark/light/390px
    page.click('[data-act=preInd][data-k=h]'); page.wait_for_timeout(200)
    dlg_bb = page.locator('#dlg').bounding_box()
    assert dlg_bb and dlg_bb['width'] <= 670, dlg_bb
    page.locator('#dlg').screenshot(path=OUT + '/r39_inducements_dark.png')
    page.evaluate('document.documentElement.dataset.theme="light"'); page.wait_for_timeout(150)
    page.locator('#dlg').screenshot(path=OUT + '/r39_inducements_light.png')
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(200)
    assert page.evaluate('document.documentElement.scrollWidth') <= 390
    page.locator('#dlg').screenshot(path=OUT + '/r39_inducements_390.png')
    page.set_viewport_size({'width': 1280, 'height': 900}); page.click('#dlgForm [data-close]'); page.wait_for_timeout(150)

    page.click('[data-act=preReset][data-k=d3A]'); page.wait_for_timeout(200); submit(page); page.wait_for_timeout(250)
    assert page.is_disabled('[data-act=startLive]')
    page.evaluate("const b=document.querySelector('[data-act=startLive]');b.disabled=false;b.click()"); page.wait_for_timeout(200)
    assert page.url.endswith('#pre-m1') and 'Blues' in page.inner_text('#toast'), page.inner_text('#toast')
    page.click('[data-act=preReset][data-k=st]'); page.wait_for_timeout(200); submit(page); page.wait_for_timeout(250)
    page.click('[data-act=preReset][data-k=objA]'); page.wait_for_timeout(200); submit(page); page.wait_for_timeout(250)
    pre = M1(page)['pre']
    assert not pre['d3A'] and pre['d3ALock'] is None and not pre['stadium'] and pre['stLock'] is None and pre['objA'] is None and pre['objALock'] is None and pre['wxLock'], pre

    # ---------- live: a Turnover button for the team whose turn it is
    put(page, 'matches/m1', {**M1(page), 'phase': 'live', 'live': {'on': True, 'half': 1, 'turnH': 1, 'turnA': 0, 'active': 'h', 'hs': 0, 'as': 0, 'hcas': 0, 'acas': 0, 'startedAt': 1, 'updatedAt': 1}})
    go(page, 'live-m1'); page.wait_for_timeout(300)
    assert page.locator('#app .tobtn').count() == 1 and page.locator('#app .lv:has(.turn.on) .tobtn').count() == 1
    page.click('#app .tobtn'); page.wait_for_timeout(400)
    L = M1(page)['live']; assert L['active'] == 'a' and L['turnA'] == 1 and L['turnH'] == 1, L
    assert any(e['t'] == 'to' and e['team'] == 'h' for e in evs(page)) and 'Turnover' in page.inner_text('#app .feed')
    def log(k, s, vals):
        page.click(f'[data-act=ev][data-k={k}][data-s={s}]'); page.wait_for_timeout(120); fill(page, vals); submit(page); page.wait_for_timeout(250)
        assert not dlg(page), page.inner_text('#dmsg')
    # an interception by the Reds in the Blues' turn: the Reds' turn next
    log('int', 'h', {'pid': 'r1'}); L = M1(page)['live']; assert L['active'] == 'h' and L['turnH'] == 2, L
    # a Blues player hurt in the Reds' turn (it isn't the Blues' turn): no turnover
    log('inj', 'a', {'vpid': 'b2', 'out': 'bh'}); L = M1(page)['live']; assert L['active'] == 'h' and L['turnH'] == 2, L
    # a Reds player falls over in their own turn: turnover
    log('inj', 'h', {'vpid': 'r2', 'out': 'bh'}); L = M1(page)['live']; assert L['active'] == 'a' and L['turnA'] == 2, L
    feed = page.inner_text('#app .feed'); assert 'Red3: Badly Hurt (turnover)' in feed and 'Blue3: Badly Hurt (turnover)' not in feed and 'Blue3: Badly Hurt' in feed and 'Red2 (turnover)' in feed, feed
    E = {(e['t'], e.get('vpid') or e.get('pid')): e for e in evs(page)}; assert E[('inj', 'r2')].get('to') is True and 'to' not in E[('inj', 'b2')] and E[('int', 'r1')].get('to') is True
    page.screenshot(path=OUT + '/g3-live.png', full_page=True)
    page.set_viewport_size({'width': 390, 'height': 844}); go(page, 'live-m1'); page.wait_for_timeout(300)
    assert page.evaluate('document.documentElement.scrollWidth') <= 390
    page.screenshot(path=OUT + '/g3-live-390.png', full_page=True); page.set_viewport_size({'width': 1280, 'height': 900})

    # ---------- appearance: light, dark or the device's setting, kept in this browser
    go(page, 'profile'); page.click('[data-act=setTheme][data-t=dark]'); page.wait_for_timeout(200)
    assert page.evaluate('document.documentElement.dataset.theme') == 'dark' and page.evaluate("localStorage.getItem('tbb-theme')") is None   # dark is the default: nothing to save
    page.screenshot(path=OUT + '/g3-theme-dark.png', clip={'x': 0, 'y': 0, 'width': 1280, 'height': 600})
    page.reload(); page.wait_for_timeout(500); assert page.evaluate('document.documentElement.dataset.theme') == 'dark'
    page.click('[data-act=setTheme][data-t=auto]'); page.wait_for_timeout(200)
    assert page.evaluate("document.documentElement.dataset.theme") is None and page.evaluate("localStorage.getItem('tbb-theme')") == 'auto'
    page.reload(); page.wait_for_timeout(500); assert page.evaluate("document.documentElement.dataset.theme") is None   # the device's setting is kept
    page.click('[data-act=setTheme][data-t=light]'); page.wait_for_timeout(200); page.reload(); page.wait_for_timeout(500)
    assert page.evaluate('document.documentElement.dataset.theme') == 'light' and page.get_attribute('#themeColor', 'content') == '#f4f6f2'
    # a new visitor (nothing saved) gets dark mode, whatever the device prefers
    page.click('[data-act=setTheme][data-t=dark]'); page.wait_for_timeout(200)
    assert page.evaluate("localStorage.getItem('tbb-theme')") is None
    page.emulate_media(color_scheme='light'); page.reload(); page.wait_for_timeout(500)
    assert page.evaluate('document.documentElement.dataset.theme') == 'dark' and page.get_attribute('#themeColor', 'content') == '#0c1310'
    assert page.locator('[data-act=setTheme][data-t=dark]').get_attribute('aria-pressed') == 'true'
    page.emulate_media(color_scheme='no-preference')

    # ---------- a logo with no icon
    go(page, 'team-reds'); page.locator('#app [data-act=logo]').first.click(); page.wait_for_timeout(250)
    page.click("#dlgForm .lopt:has(input[name=icon][value=none])"); page.wait_for_timeout(100); submit(page); page.wait_for_timeout(300)
    assert store(page, 'teams')['reds']['crestDesign']['icon'] == 'none'
    assert page.eval_on_selector('#app .teamhead svg.crest', 'e=>e.querySelectorAll("text").length') == 0

    # ---------- a friendly has no round: the field is greyed out, and switching back to league brings the round back
    go(page, 'fixtures'); page.click('#app [data-act=addMatch]'); page.wait_for_timeout(250)
    page.select_option('#dlgForm [name=kind]', 'friendly'); page.wait_for_timeout(100); assert page.is_disabled('#dlgForm [name=round]')
    page.select_option('#dlgForm [name=kind]', 'league'); page.wait_for_timeout(100); assert not page.is_disabled('#dlgForm [name=round]') and page.input_value('#dlgForm [name=round]') == '1'
    page.keyboard.press('Escape')
    b.close()
print('ERRORS', errors)
