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
    put(page, 'matches/m1', {'kind': 'league', 'round': 1, 'date': '', 'home': 'reds', 'away': 'blues', 'status': 'scheduled', 'createdAt': 1})
    as_user(page, 'own', True, 'match-m1')

    # ---------- pre-game
    page.click('a[href="#pre-m1"]'); page.wait_for_timeout(250)
    t = text(page)
    v = tiles(page)
    assert v[0] == '550k' and v[3] == '635k', v          # reds 450 + 2 journeymen; blues 635
    assert 'Needs 2 journeymen' in t and 'favourites by 85k' in t, t[:800]
    # favourite (blues) buys kegs from treasury -> petty 135
    page.click('[data-act=preInd][data-k=a]'); page.wait_for_timeout(120)
    assert page.eval_on_selector_all('#dlgForm [data-ind-src]', 'bs=>bs.map(b=>b.getAttribute("data-ind-src"))') == ['treasury', 'free']
    page.click('#dlgForm [data-ind-add="kegs"]'); page.wait_for_timeout(200)
    page.click('#dlgForm [data-close]'); page.wait_for_timeout(150); assert not dlg(page)
    pt = page.inner_text('.petty'); assert 'petty cash left' in pt.lower() and '135k' in pt and 'of 135k total' in pt and '50k of 50k left' in pt, pt
    assert 'added to the underdog' in text(page)
    page.screenshot(path=OUT + '/petty-light.png', full_page=True); page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(60); page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(100); page.screenshot(path=OUT + '/petty-dark-390.png', full_page=True); page.set_viewport_size({'width': 1280, 'height': 900}); page.evaluate('document.documentElement.dataset.theme="light"')
    page.click('[data-act=preInd][data-k=h]'); page.wait_for_timeout(120)
    assert '135k' in page.inner_text('#indModal .ind-hud')
    page.click('#dlgForm [data-ind-add="bribes"]'); page.wait_for_timeout(200)   # 100 petty -> 35k left
    assert '35k' in page.inner_text('#indModal .ind-hud')
    page.click('#dlgForm [data-ind-add="kegs"]'); page.wait_for_timeout(200)     # 35k petty + 15k treasury split!
    page.click('#dlgForm [data-ind-add="kegs"]'); page.wait_for_timeout(150)     # 15 + 50 > 50k underdog treasury cap
    assert '35k treasury cap' in page.inner_text('#indMsg'), page.inner_text('#indMsg')
    page.click('#dlgForm [data-ind-src="treasury"]'); page.wait_for_timeout(80)
    page.click('#dlgForm [data-ind-add="mascot"]'); page.wait_for_timeout(200)   # +25k treasury (40k used)
    page.click('#dlgForm [data-ind-add="tempCh"]'); page.wait_for_timeout(150)   # +5k treasury (45k used)
    page.click('#dlgForm [data-ind-add="tempCh"]'); page.wait_for_timeout(150)   # +5k treasury (50k used)
    page.click('#dlgForm [data-ind-add="tempCh"]'); page.wait_for_timeout(150)   # over 50k cap
    assert 'at most 50k' in page.inner_text('#indMsg'), page.inner_text('#indMsg')
    page.click('#dlgForm [data-close]'); page.wait_for_timeout(150); assert not dlg(page)
    led = store(page, 'ledger')
    assert any(e['amount'] == -50 and e['teamId'] == 'blues' for e in led.values())
    assert sum(e['amount'] for e in led.values() if e['teamId'] == 'reds' and e['amount'] < 0) == -50
    assert not any(e['amount'] == -100 for e in led.values())  # petty cash not charged
    # fans: roll buttons
    page.click('[data-act=preRoll][data-k=d3H]'); page.wait_for_timeout(100)
    page.select_option('#pre-d3a', '2'); page.wait_for_timeout(100)
    d3h = int(page.input_value('#pre-d3h')); assert 1 <= d3h <= 3
    page.click('[data-act=preWx]'); page.wait_for_timeout(80)
    assert 'Rolled' in text(page)
    page.select_option('#pre-wxsel', '__other'); page.wait_for_timeout(80)
    page.fill('#pre-weather', 'Fog'); page.dispatch_event('#pre-weather', 'change'); page.wait_for_timeout(80)
    page.select_option('#pre-wxsel', 'Perfect Conditions'); page.wait_for_timeout(80)
    page.click('[data-act=startLive]'); page.wait_for_timeout(300)
    assert '#live-m1' in page.url
    m = store(page, 'matches')['m1']
    assert m['live']['on'] and m['pre']['ffA'] == 5 and m['pre']['ffH'] == d3h + 2 and m['pre']['weather'] == 'Perfect Conditions' and len(m['pre']['plH']) == 9, m

    # ---------- live
    def log(k, s, vals):
        page.click(f'[data-act=ev][data-k={k}][data-s={s}]'); page.wait_for_timeout(100); fill(page, vals); submit(page)
        assert not dlg(page), page.inner_text('#dmsg')
    assert 'Start the match with the kick-off' in text(page) and 'Perfect Conditions' in text(page)
    page.click('.kickbar [data-act=kickoff]'); page.wait_for_timeout(120)
    fill(page, {'kt': 'a', 'kr': '7'}); submit(page); assert not dlg(page)
    assert 'Start the match with the kick-off' not in text(page) and 'Brilliant Coaching' in text(page)
    assert store(page, 'matches')['m1']['live']['active'] == 'h'   # Reds receive, so they take turn 1
    log('cp', 'h', {'pid': 'r1'})
    log('td', 'h', {'pid': 'r0'})
    assert 'Touchdown Reds! Set up for the next kick-off' in text(page)
    page.click('.kickbar [data-act=kickoff]'); page.wait_for_timeout(120)
    assert page.input_value('#dlgForm [name=kt]') == 'h'   # scoring team kicks
    page.click('#koRoll'); page.wait_for_timeout(50); fill(page, {'kr': '8'}); page.wait_for_timeout(50)
    assert page.locator('#koWx').is_visible()
    fill(page, {'wxs': 'Blizzard'}); submit(page); assert not dlg(page)
    m = store(page, 'matches')['m1']; assert m['pre']['weather'] == 'Blizzard' and m['live']['drives'] == 2, m
    assert 'Changing Weather' in text(page) and 'weather now Blizzard' in text(page)
    page.click('[data-act=wxChange]'); page.wait_for_timeout(100); page.click('#wxRollBtn'); page.wait_for_timeout(50)
    assert 'Rolled' in page.inner_text('#wxRollOut'); fill(page, {'wxs': 'Perfect Conditions'}); submit(page)
    assert store(page, 'matches')['m1']['pre']['weather'] == 'Perfect Conditions'
    log('cas', 'a', {'pid': 'b11', 'vpid': 'r2', 'out': 'si'})
    log('cas', 'a', {'pid': '', 'vpid': 'r3', 'out': 'bh'})
    log('inj', 'a', {'vpid': 'b3', 'out': 'li-ma'})
    log('td', 'a', {'pid': 'b0'})
    m = store(page, 'matches')['m1']; assert m['live']['hs'] == 1 and m['live']['as'] == 1 and m['live']['acas'] == 2 and m['live']['turnH'] == 2, m['live']
    assert page.locator('#app .big.live .dsc').all_inner_texts() == ['1', '1'], page.inner_text('#app .big.live')   # the live score, one number at each end
    # undo away TD
    page.click('.fe [data-act=evDel] >> nth=0'); page.wait_for_timeout(200)
    m = store(page, 'matches')['m1']; assert m['live']['as'] == 0, m['live']
    assert page.locator('[data-act=half]').count() == 0 and page.locator('.lvtools [data-act=kickoff]').count() == 0   # no manual kick-off or early 2nd half button
    put(page, 'matches/m1', {**m, 'live': {**m['live'], 'turnH': 8, 'turnA': 8, 'active': ''}}); page.wait_for_timeout(150)
    page.click('.kickbar [data-act=half]'); page.wait_for_timeout(100); submit(page); page.wait_for_timeout(150)
    assert store(page, 'matches')['m1']['live']['half'] == 2 and '2nd half' in text(page) and 'Second half: time for the kick-off' in text(page)
    log('note', 'h', {'text': 'Blitz! kick-off'})
    page.click('[data-act=dice][data-k=d6]'); assert 'D6:' in page.inner_text('#diceOut')
    # spectator view
    as_user(page, 'viewer', False, 'home')
    t = ' '.join(text(page).split()); assert 'Reds 1 – 0 Blues' in t and '2nd half' in t, t[:400]
    page.screenshot(path=OUT + '/home-live.png', full_page=True)
    assert 'live' in page.inner_text('#tabs a[href="#fixtures"]').lower()
    page.click('.livebar'); page.wait_for_timeout(250)
    assert page.locator('[data-act=ev]').count() == 0 and 'Touchdown' in text(page) and "watching" in text(page)
    page.screenshot(path=OUT + '/live-viewer.png', full_page=True)
    # coach of blues can log
    as_user(page, 'u2', False, 'live-m1')
    put(page, 'members/u2', {'name': 'Two', 'createdAt': 1}); put(page, 'roles/u2', {'role': 'coach'}); page.wait_for_timeout(150)
    assert page.locator('[data-act=ev]').count() > 0
    as_user(page, 'own', True, 'live-m1')
    page.screenshot(path=OUT + '/live-coach.png', full_page=True)
    page.set_viewport_size({'width': 380, 'height': 800}); go(page, 'live-m1')
    assert page.evaluate('document.documentElement.scrollWidth') <= 381
    page.screenshot(path=OUT + '/live-mobile.png', full_page=True)
    page.set_viewport_size({'width': 1280, 'height': 900}); go(page, 'live-m1')

    # ---------- shared phases: a second viewer on the pre-game page is moved to the live page
    go(page, 'pre-m1'); page.wait_for_timeout(300); assert '#live-m1' in page.url and 'kicked off' in page.inner_text('#toast')
    # ---------- post-game: ending the match moves everyone and locks logging
    assert page.locator('[data-act=endLive]').count() == 0 and page.locator('[data-act=forfeit]').count() == 1   # can't end before the 16 turns are played
    page.evaluate("window.claude.use('db').then(db=>db.doc('matches/m1').update({live:{half:2,turnH:8,turnA:8,active:''}}))"); page.wait_for_timeout(250)
    assert page.locator('[data-act=forfeit]').count() == 0 and 'Full time' in text(page)
    page.click('.kickbar [data-act=endLive]'); page.wait_for_timeout(150); assert 'Logging stops for everyone' in page.inner_text('#dlgForm'); submit(page); page.wait_for_timeout(300)
    assert '#post-m1' in page.url and store(page, 'matches')['m1']['phase'] == 'post' and not store(page, 'matches')['m1']['live']['on']
    go(page, 'live-m1'); page.wait_for_timeout(300); assert '#post-m1' in page.url, page.url        # can't go back to logging
    go(page, 'pre-m1'); page.wait_for_timeout(300); assert '#post-m1' in page.url
    assert page.locator('[data-act=ev]').count() == 0
    # someone presses "Back to the live match": everyone goes back to live
    page.click('[data-act=backToLive]'); page.wait_for_timeout(150); submit(page); page.wait_for_timeout(300)
    assert '#live-m1' in page.url and store(page, 'matches')['m1']['phase'] == 'live' and store(page, 'matches')['m1']['live']['on']
    # another coach ends it on their device: this page follows to the post-game
    page.evaluate("window.claude.use('db').then(db=>db.doc('matches/m1').update({phase:'post',live:{on:false}}))"); page.wait_for_timeout(400)
    assert '#post-m1' in page.url and 'The game has ended' in page.inner_text('#toast'), page.url
    assert page.locator('[data-act=backToLive]').count() == 1
    assert page.input_value('#po-hs') == '1' and page.input_value('#po-as') == '0' and page.input_value('#po-acas') == '1'   # the casualty with no player earned no SPP, so it isn't counted
    ffh = d3h + 2
    t = text(page); win_h = (ffh + 5) / 2 + 1 + 1; win_a = (ffh + 5) / 2 + 0 + 1
    def k(x): return (f"{int(round(x*10)):,}k")
    assert k(win_h) in t and k(win_a) in t, (k(win_h), k(win_a), t[:1500])
    # stalling removes the +1
    page.check('[data-po=stallA]'); page.wait_for_timeout(120)
    assert k(win_a - 1) in text(page)
    # MVPs
    page.click('[data-act=mvpRoll][data-k=h]'); page.wait_for_timeout(200)
    r = store(page, 'matches')['m1']['mvpRoll']['h']; assert len(r['picked']) == 1 and r['picked'][0] in r['noms'] and r['name'] == 'Boss', r
    assert page.locator('[data-act=mvpRoll][data-k=h]').count() == 0 and page.eval_on_selector_all('[data-nom=h]', 'es=>es.every(e=>e.disabled)')   # rolled once, then locked
    page.click('[data-act=mvpClear][data-k=h]'); page.wait_for_timeout(100); page.click('#dlg [data-close]'); page.wait_for_timeout(100)   # admin reset is offered but cancelled
    # the other coach rolls the Blues MVP on their own device: it shows up here without reloading
    noms = page.eval_on_selector_all('[data-nom=a]:checked', 'es=>es.map(e=>e.value)')
    page.evaluate("n=>window.claude.use('db').then(db=>db.doc('matches/m1').update({mvpRoll:{a:{noms:n,picked:[n[1]],roll:'2',by:'u2',name:'Two',at:1}}}))", noms); page.wait_for_timeout(300)
    t = page.inner_text('.mvpres >> nth=1'); assert 'rolled 2 by Two' in t and page.locator('[data-act=mvpRoll]').count() == 0, t
    page.screenshot(path=OUT + '/post-mvp.png', full_page=True)
    def rd(k, v):   # a result rolled with real dice: pick it, confirm, and it's locked
        page.select_option(f'#po-{k}', v); page.wait_for_timeout(120); assert 'Enter a real-dice roll' in page.inner_text('#dlg'); page.click('#dsub'); page.wait_for_timeout(250)
        assert page.locator(f'select#po-{k}').count() == 0 and page.locator(f'span.rolled#po-{k}').count() == 1, k
    assert page.locator('span.rolled#po-ffH').count() == 1 and 'from the pre-game' in page.inner_text('#po-ffH')   # fan factors from the pre-game are locked
    # fans: reds won (df 2) -> roll; blues lost (df 3)
    rd('fanH', '5'); rd('fanA', '1')
    t = text(page); assert 'Change: +1 → 3' in t and 'Change: -1 → 2' in t, t[t.find('4. Dedicated'):][:600]
    r = store(page, 'matches')['m1']['postRolls']; assert r['fanH']['v'] == '5' and r['fanH']['how'] == 'entered' and r['fanA']['v'] == '1', r
    assert page.locator('[data-act=poRoll][data-k=fanH]').count() == 0   # can't roll again
    page.click('[data-act=poReset][data-k=fanH]'); page.wait_for_timeout(100); page.click('#dsub'); page.wait_for_timeout(250)   # the admin resets it
    assert page.locator('[data-act=poRoll][data-k=fanH]').count() == 1 and store(page, 'matches')['m1']['postRolls']['fanH'].get('reset')
    rd('fanH', '5')
    # the Roll button rolls once and locks too; a second roll is refused even if pressed on another device
    page.click('[data-act=poRoll][data-k=emA]'); page.wait_for_timeout(250); v = store(page, 'matches')['m1']['postRolls']['emA']['v']
    assert page.locator('[data-act=poRoll][data-k=emA]').count() == 0 and 1 <= int(v) <= 6
    page.click('[data-act=poReset][data-k=emA]'); page.wait_for_timeout(100); page.click('#dsub'); page.wait_for_timeout(250)
    # expensive mistakes: reds treasury = 1000-50 + winnings ; blues = 1000 -50 + win
    rd('emH', '1')
    assert 'Catastrophe' in text(page)
    rd('emCaH', '7')
    rd('emA', '6')
    assert 'Minor incident' in text(page)
    rd('emMiA', '2')
    t = text(page)
    rh_base = 950 + int(round(win_h * 10)); assert f'Loses {rh_base - 70:,}k' in t, (rh_base, t[t.find('5. Expensive'):][:800])
    # optional match story with a picture
    from PIL import Image as _I
    _I.new('RGB', (2400, 1600), (150, 30, 30)).save(OUT + '/_pic.png'); _I.new('RGB', (800, 600), (30, 90, 160)).save(OUT + '/_pic2.png')
    page.fill('#po-storyTitle', 'Mud and glory'); page.fill('#po-storyText', 'The Reds scored late.\n\nThe crowd went wild.')
    page.set_input_files('[data-storypics]', [OUT + '/_pic.png', OUT + '/_pic2.png']); page.wait_for_timeout(1500)
    assert page.locator('.thumbs .th').count() == 2 and page.input_value('#po-storyTitle') == 'Mud and glory'
    page.click('[data-act=poPicDel][data-i="1"]'); page.wait_for_timeout(150); assert page.locator('.thumbs .th').count() == 1
    page.screenshot(path=OUT + '/post-story.png', full_page=True)
    page.click('[data-act=postSave]'); page.wait_for_timeout(900)
    print('TOAST', page.inner_text('#toast'))
    news = store(page, 'news'); assert len(news) == 1, news
    nid, n = next(iter(news.items())); assert n['title'] == 'Mud and glory' and n['mid'] == 'm1' and len(n['pics']) == 1 and n['by'] == 'own', n
    pic = store(page, 'pics')[n['pics'][0]]; assert pic['data'].startswith('data:image/jpeg;base64,') and len(pic['data']) < 600000 and pic['news'] == nid
    go(page, 'home'); page.wait_for_timeout(400)
    assert 'league news' in text(page).lower() and 'mud and glory' in text(page).lower() and page.evaluate('document.querySelector(".ncover img").src.startsWith("data:image/jpeg")')
    page.screenshot(path=OUT + '/home-news.png', full_page=True)
    go(page, 'match-m1'); page.wait_for_timeout(300); assert 'match story' in text(page).lower() and 'The crowd went wild.' in text(page)
    page.click('.ngb'); page.wait_for_timeout(200); assert dlg(page) and page.locator('#dlgForm .lbimg').count() == 1; page.click('#dlgForm [data-close]')
    # write, edit and delete a news post
    go(page, 'home'); page.click('[data-act=newsWrite]'); page.wait_for_timeout(150)
    fill(page, {'title': 'Transfer window opens', 'text': 'Coaches, get your gold ready.'}); page.set_input_files('#nfFiles', [OUT + '/_pic2.png']); page.wait_for_timeout(800)
    assert page.locator('#nfThumbs .th').count() == 1; submit(page); page.wait_for_timeout(500); assert not dlg(page), page.inner_text('#dmsg')
    n2 = [v for v in store(page, 'news').values() if v['title'] == 'Transfer window opens'][0]; assert len(n2['pics']) == 1 and n2['mid'] == ''
    assert page.eval_on_selector_all('.newsbox .ncard h3', 'hs=>hs.map(h=>h.textContent.trim())')[:2] == ['Transfer window opens', 'Mud and glory']
    n2id = [k for k, v in store(page, 'news').items() if v['title'] == 'Transfer window opens'][0]
    go(page, 'news-' + n2id); page.click('[data-act=newsEdit]'); page.wait_for_timeout(300)
    fill(page, {'title': 'Transfer window is open'}); page.click('#nfThumbs button'); page.wait_for_timeout(100); submit(page); page.wait_for_timeout(400)
    e2 = store(page, 'news')[n2id]; assert e2['title'] == 'Transfer window is open' and e2['pics'] == [] and n2['pics'][0] not in store(page, 'pics')
    page.click('[data-act=newsDel]'); page.wait_for_timeout(150); submit(page); page.wait_for_timeout(300)
    assert n2id not in store(page, 'news') and page.url.endswith('#news')
    go(page, 'pre-m1')
    m = store(page, 'matches')['m1']
    assert m['status'] == 'played' and m['hs'] == 1 and m['as'] == 0 and m['hcas'] == 0 and m['acas'] == 1 and m['post']['done'] and not m['live']['on'], m
    assert m['stats']['r0']['td'] == 1 and m['stats']['r1']['cp'] == 1 and m['stats']['b11']['cas'] == 1, m['stats']
    assert {'pid': 'r2', 'kind': 'si'} in m['injuries'] and {'pid': 'r3', 'kind': 'bh'} in m['injuries'] and {'pid': 'b3', 'kind': 'li-ma'} in m['injuries']
    assert sum(int(s['mvp']) for s in m['stats'].values()) == 2
    assert m['winH'] == round(win_h * 10) and m['winA'] == round((win_a - 1) * 10), (m['winH'], m['winA'])
    tm = store(page, 'teams'); assert tm['reds']['fans'] == 3 and tm['blues']['fans'] == 2 and tm['reds']['inducements'] == [] and tm['blues']['inducements'] == []
    assert any(e['amount'] == -(rh_base - 70) and e['teamId'] == 'reds' for e in store(page, 'ledger').values())
    go(page, 'team-reds'); t = text(page)
    assert '70k' in t.lower() and 'treasury' in t.lower(), t[:600]
    go(page, 'post-m1'); assert 'post-game: done' in text(page).lower()
    go(page, 'standings'); r = page.eval_on_selector_all('#app tbody tr', 'rs=>rs.map(r=>[...r.cells].map(c=>c.innerText.trim()))')
    assert 'Reds' in r[0][1].split('\n') and r[0][-2] == '3', r
    go(page, 'player-r3'); assert 'Badly Hurt' in text(page)
    go(page, 'player-b3'); assert 'Movement Allowance (MA) · base 5' in text(page)

    # ---------- concession via post-game with live
    put(page, 'matches/m2', {'kind': 'league', 'round': 2, 'date': '', 'home': 'blues', 'away': 'reds', 'status': 'scheduled', 'createdAt': 2})
    go(page, 'pre-m2'); page.select_option('#pre-d3h', '1'); page.wait_for_timeout(60); page.select_option('#pre-d3a', '1'); page.wait_for_timeout(60)
    page.click('[data-act=startLive]'); page.wait_for_timeout(300)
    log('td', 'h', {'pid': 'b0'}); log('td', 'h', {'pid': 'b1'}); log('td', 'h', {'pid': 'b2'}); log('td', 'a', {'pid': 'r0'})
    page.click('[data-act=forfeit]'); page.wait_for_timeout(150); submit(page); assert dlg(page) and 'Choose the team' in page.inner_text('#dmsg')
    page.check('#dlgForm [name=who][value=a]'); submit(page); page.wait_for_timeout(300)
    assert '#post-m2' in page.url and store(page, 'matches')['m2']['forfeit'] == 'away' and page.input_value('#po-conc') == 'away'
    assert any(e['t'] == 'forfeit' and e['team'] == 'a' for e in store(page, 'matches/m2/events').values())
    assert page.input_value('#po-hs') == '3' and page.input_value('#po-as') == '0'
    t = text(page); assert 'two MVPs' in t and 'conceded, so no MVP' in t and 'Conceded: no winnings' in t
    # blues fan factor 2+1=3, reds 3+1=4 -> attendance 7, (7+3)x10 = 100k
    assert '(fan attendance 7 + 3 TD) × 10k' in t, t[t.find('2. Winnings'):][:500]
    page.click('[data-act=mvpRoll][data-k=h]'); page.wait_for_timeout(100)
    rd('fanH', '6'); rd('fanDA', '3')
    t = text(page); assert 'Change: -2 → 1' in t, t[t.find('4. Dedicated'):][:700]   # reds df 3 -> min 1
    for s in ['H', 'A']:
        if page.locator(f'select#po-em{s}').count(): rd(f'em{s}', '5')
        for sub in ('emSub', 'emMi', 'emCa'):
            if page.locator(f'select#po-{sub}{s}').count(): rd(f'{sub}{s}', '1' if sub != 'emCa' else '7')
    page.click('[data-act=postSave]'); page.wait_for_timeout(400)
    m2 = store(page, 'matches')['m2']
    assert m2['conc'] == 'away' and m2['hs'] == 3 and m2['as'] == 0 and m2['winA'] == 0 and m2['winH'] == 100, m2
    assert m2['stats']['r0']['td'] == 0 and sum(int(s['mvp']) for pid, s in m2['stats'].items() if pid.startswith('b')) == 2
    assert store(page, 'teams')['reds']['fans'] == 1
    # match page without live still offers manual entry; and post-game after manual report
    put(page, 'matches/m3', {'kind': 'friendly', 'date': '', 'home': 'reds', 'away': 'blues', 'status': 'scheduled', 'createdAt': 3})
    go(page, 'match-m3'); page.click('[data-act=report]'); page.wait_for_timeout(120)
    for cb in page.locator('#dlgForm input[name^="pl_"]').all():
        if cb.is_checked(): cb.click()
    fill(page, {'hs': 0, 'as': 0}); submit(page)
    if dlg(page): submit(page)
    go(page, 'match-m3'); assert page.locator('a[href="#post-m3"]').count() == 1
    go(page, 'post-m3'); assert page.input_value('#po-hs') == '0' and 'Filled in from the match report' in text(page)
    for theme in ['light', 'dark']:
        page.evaluate(f'document.documentElement.dataset.theme="{theme}"')
        go(page, 'post-m3'); page.screenshot(path=OUT + f'/post-{theme}.png', full_page=True)
        go(page, 'pre-m3'); page.screenshot(path=OUT + f'/pre-{theme}.png', full_page=True)
    b.close()
print('ERRORS', errors)
