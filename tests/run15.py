# Journeymen, full-time End match, own-team fan rolls, clearing a result, news-to-match link.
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
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'Season 1', 'started': True})
    put(page, 'matches/m1', {'kind': 'league', 'round': 1, 'date': '2026-12-06', 'home': 'reds', 'away': 'blues', 'status': 'scheduled', 'createdAt': 1})
    as_user(page, 'own', True, 'home'); page.wait_for_timeout(200)
    # ---------- the to-do points out the missing players; the pre-game adds free journeymen
    assert 'add 2 free journeymen' in page.inner_text('.todo'), page.inner_text('.todo')
    go(page, 'pre-m1'); page.wait_for_timeout(200)
    page.click('[data-act=addJourney][data-k=h]'); page.wait_for_timeout(400)
    J = [p for p in store(page, 'players').values() if p.get('journeyman')]
    assert len(J) == 2 and all(p['teamId'] == 'reds' and p['posKey'] == 'Human Lineman' and p['paid'] == 0 and 'Loner (4+)' in p['skills'] and p['jmMatch'] == 'm1' for p in J), J
    assert len({p['num'] for p in J} | {i + 1 for i in range(9)}) == 11   # numbers 10 and 11, no clashes
    assert page.locator('[data-act=addJourney]').count() == 0 and '2 JM' in page.inner_text('#plfold-h summary')
    page.click('#plfold-h summary'); page.wait_for_timeout(120)
    assert text(page).count('Journeyman') >= 2
    page.screenshot(path=OUT + '/jm-pre.png', full_page=True)
    jids = [k for k, p in store(page, 'players').items() if p.get('journeyman')]
    page.click('[data-act=preRoll][data-k=d3H]'); page.wait_for_timeout(100)
    page.click('[data-act=preRoll][data-k=d3A]'); page.wait_for_timeout(100)
    page.click('[data-act=startLive]'); page.wait_for_timeout(300)
    m = store(page, 'matches')['m1']; assert all(j in m['pre']['plH'] for j in jids) and len(m['pre']['plH']) == 11, m['pre']
    # ---------- full time: only the banner's End match button, no Forfeit
    page.evaluate("window.claude.use('db').then(db=>db.doc('matches/m1').update({live:{half:2,turnH:8,turnA:8,active:''}}))"); page.wait_for_timeout(250)
    assert page.locator('[data-act=forfeit]').count() == 0 and page.locator('[data-act=endLive]').count() == 1
    page.click('[data-act=ev][data-k=td][data-s=h]'); page.wait_for_timeout(100); fill(page, {'pid': jids[0]}); submit(page)   # a journeyman scores
    page.click('[data-act=endLive]'); page.wait_for_timeout(150); submit(page); page.wait_for_timeout(300)
    # ---------- post-game: the Blues coach can't roll the Reds' dedicated fans
    put(page, 'members/u2', {'name': 'Two', 'createdAt': 1}); put(page, 'roles/u2', {'role': 'coach'})
    as_user(page, 'u2', False, 'post-m1'); page.wait_for_timeout(300)
    assert page.locator('[data-act=poRoll][data-k=fanH]').count() == 0 and "Waiting for Reds's coach" in text(page) and page.locator('[data-act=poRoll][data-k=fanA]').count() == 1, text(page)[text(page).find('4. Ded'):][:400]
    page.click('[data-act=poRoll][data-k=fanA]'); page.wait_for_timeout(250); assert store(page, 'matches')['m1']['postRolls']['fanA']['by'] == 'u2'
    as_user(page, 'own', True, 'post-m1'); page.wait_for_timeout(300)
    page.click('[data-act=poRoll][data-k=fanH]'); page.wait_for_timeout(250)
    def enter_roll(k, value):
        page.select_option(f'#po-{k}', value)
        page.click('#dsub')
        page.wait_for_selector(f'span.rolled#po-{k}')
    # A catastrophe leaves only 20k, too little for the 50k journeyman.
    enter_roll('emH', '1')
    enter_roll('emCaH', '2')
    for k in ['ffH', 'ffA', 'fanDH', 'fanDA', 'emA']:
        if page.locator(f'[data-act=poRoll][data-k={k}]').count(): page.click(f'[data-act=poRoll][data-k={k}]'); page.wait_for_timeout(250)
    for k in ['emSubH', 'emSubA', 'emMiH', 'emMiA', 'emCaH', 'emCaA']:
        if page.locator(f'[data-act=poRoll][data-k={k}]').count(): page.click(f'[data-act=poRoll][data-k={k}]'); page.wait_for_timeout(250)
    for s in ['h', 'a']:
        if page.locator(f'[data-act=mvpRoll][data-k={s}]').count(): page.click(f'[data-act=mvpRoll][data-k={s}]'); page.wait_for_timeout(250)
    # journeymen: keep the scorer, let the other go
    assert page.locator('[data-jmkeep]').count() == 2
    page.check(f'[data-jmkeep="{jids[0]}"]'); page.wait_for_timeout(100)
    page.screenshot(path=OUT + '/jm-post.png', full_page=True)
    page.click('[data-act=postSave]')
    page.wait_for_function("document.querySelector('#toast').innerText.includes('Hiring those journeymen costs')")
    assert store(page, 'matches')['m1']['status'] == 'scheduled'
    assert store(page, 'players')[jids[0]]['journeyman']
    assert len(store(page, 'ledger')) == 2
    # Correct the admin roll. The hire and the result can now be saved together.
    page.click('[data-act=poReset][data-k=emH]'); page.click('#dsub')
    enter_roll('emH', '6')
    enter_roll('emMiH', '1')
    page.click('[data-act=postSave]'); page.wait_for_timeout(600)
    assert '#match-m1' in page.url, (page.inner_text('#toast'), page.url)
    pl = store(page, 'players'); kept, gone = pl[jids[0]], pl[jids[1]]
    assert not kept['journeyman'] and kept['status'] == 'active' and 'Loner' not in kept['skills'] and kept['paid'] == 50, kept
    assert gone['status'] == 'released', gone
    assert any(e['amount'] == -50 and 'journeyman' in e['note'] for e in store(page, 'ledger').values())
    # ---------- an advancement after this game, then clear the result: everything from it goes
    put(page, 'players/r1', {**store(page, 'players')['r1'], 'sppAdj': 40})
    go(page, 'player-r1'); page.click('[data-act=addAdv]'); page.wait_for_timeout(150); fill(page, {'track': 'cp', 'skill': 'Dodge' if False else 'Fend'}); submit(page); page.wait_for_timeout(300)
    a = store(page, 'players')['r1']['adv']; assert a and a[-1]['mid'] == 'm1', a
    m = store(page, 'matches')['m1']; assert m['status'] == 'played' and m.get('mvpRoll') and m.get('postRolls'), m.keys()
    fans_before = store(page, 'teams')['reds']['fans']; dfan = m['post']['fans']['h']
    go(page, 'match-m1'); page.click('[data-act=unplay]'); page.wait_for_timeout(200)
    t = page.inner_text('#dlg'); assert 'Also undone' in t and 'Red2: Fend' in t, t
    page.screenshot(path=OUT + '/unplay-confirm.png')
    page.click('#dsub'); page.wait_for_timeout(500)
    m = store(page, 'matches')['m1']
    assert m['status'] == 'scheduled' and not any(k in m for k in ['mvpRoll', 'postRolls', 'post', 'stats', 'forfeit']), m.keys()
    assert not store(page, 'players')['r1']['adv'], store(page, 'players')['r1']['adv']
    assert store(page, 'teams')['reds']['fans'] == max(1, min(7, fans_before - dfan))
    # ---------- the news story links clearly to its match
    put(page, 'matches/m2', {'kind': 'league', 'round': 2, 'date': '2026-12-08', 'home': 'blues', 'away': 'reds', 'status': 'played', 'hs': 1, 'as': 2, 'createdAt': 2})
    page.evaluate("window.claude.use('db').then(db=>db.doc('news/n1').set({title:'Reds win away',text:'What a game.',mid:'m2',pics:[],by:'own',name:'Boss',at:Date.now()}))"); page.wait_for_timeout(300)
    go(page, 'news-n1'); page.wait_for_timeout(200); lk = page.locator('.nmatch')
    assert lk.count() == 1 and '1 – 2' in lk.inner_text() and 'See the match' in lk.inner_text() and lk.locator('.crest').count() == 2
    page.screenshot(path=OUT + '/news-link.png')
    lk.click(); page.wait_for_timeout(200); assert page.url.endswith('#match-m2')
    # ---------- a journeyman left over without a post-game shows on the to-do and can be hired from the player page
    put(page, 'players/jx', {**pl[jids[1]], 'status': 'active', 'jmMatch': 'm2'}); go(page, 'home'); page.wait_for_timeout(200)
    assert 'journeyman from a past game' in page.inner_text('.todo')
    go(page, 'player-jx'); page.click('[data-act=hireJm]'); page.wait_for_timeout(300); assert not store(page, 'players')['jx']['journeyman']
    # ---------- home: Recent changes folds away and stays folded; space under the news
    go(page, 'home'); page.wait_for_timeout(200)
    assert page.evaluate("document.getElementById('rcFold').open"); page.click('#rcFold summary h3'); page.wait_for_timeout(150)
    go(page, 'home'); page.wait_for_timeout(200); assert not page.evaluate("document.getElementById('rcFold').open")
    page.click('#rcFold summary h3'); page.wait_for_timeout(150); assert page.evaluate("document.getElementById('rcFold').open")
    assert page.evaluate("(()=>{const b=document.querySelector('.newsbox').closest('.hblk');return b.nextElementSibling.getBoundingClientRect().top-b.getBoundingClientRect().bottom})()") >= 20   # room under the news
    b.close()
print('ERRORS', errors)
