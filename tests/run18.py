# Match pages show both teams' race art (left/right, fading together); League page: Recent changes at the bottom, foldable.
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


def bg(page): return page.evaluate("""()=>{const b=document.querySelector('.bgart'),[l,r]=b.querySelectorAll('.bgs'),cs=e=>getComputedStyle(e);
  return {duel:b.classList.contains('duel'),both:b.classList.contains('both'),root:document.documentElement.dataset.art||'',
    l:l.dataset.art||'',r:r.dataset.art||'',lshow:cs(l).display!=='none',rshow:cs(r).display!=='none',limg:cs(l).backgroundImage,rimg:cs(r).backgroundImage,
    lmask:cs(l).maskImage||cs(l).webkitMaskImage,rmask:cs(r).maskImage||cs(r).webkitMaskImage}}""")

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
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'Season 1'})
    T = lambda id, name, race, rk: put(page, 'teams/' + id, {'name': name, 'raceKey': rk, 'race': race, 'rerolls': 0, 'rerollCost': 50, 'fans': 1, 'ownerId': 'own', 'c1': '#aa2222', 'c2': '#ffffff'})
    T('vik', 'Vikings', 'Norse', 'norse'); T('gob', 'Gobbos', 'Goblin', 'goblin'); T('hum', 'Reds', 'Human', 'human'); T('hum2', 'Blues', 'Human', 'human')
    M = lambda id, h, a, rnd: put(page, 'matches/' + id, {'kind': 'league', 'round': rnd, 'date': '2026-12-20', 'home': h, 'away': a, 'status': 'scheduled', 'createdAt': rnd})
    M('m1', 'vik', 'gob', 1); M('m2', 'hum', 'vik', 2); M('m3', 'vik', 'hum', 3); M('m4', 'hum', 'hum2', 4)
    for i in range(14): page.evaluate("([i])=>window.claude.use('db').then(db=>db.doc('log/l'+i).set({text:'Change number '+i,by:'own',name:'Boss',at:1000+i}))", [i])
    as_user(page, 'own', True, 'home'); page.wait_for_timeout(300)

    # both teams have art: Norse left, Goblin right, crossfading (only the right side fades)
    go(page, 'match-m1'); page.wait_for_timeout(250); x = bg(page)
    assert x['duel'] and x['both'] and x['l'] == 'norse' and x['r'] == 'goblin' and x['root'] == '', x
    assert 'art-norse.jpg' in x['limg'] and 'art-goblin.jpg' in x['rimg'] and x['lshow'] and x['rshow'], x
    assert x['lmask'] in ('none', '') and 'gradient' in x['rmask'], x
    for theme in ['light', 'dark']:
        page.evaluate(f'document.documentElement.dataset.theme="{theme}"'); page.wait_for_timeout(150)
        page.screenshot(path=OUT + f'/duel-{theme}.png')
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(200); page.screenshot(path=OUT + '/duel-dark-390.png')
    page.set_viewport_size({'width': 1280, 'height': 900}); page.evaluate('document.documentElement.dataset.theme="light"')
    # only one side has art: it fades into the league picture on the other side
    go(page, 'match-m2'); x = bg(page)
    assert x['duel'] and not x['both'] and x['l'] == '' and x['r'] == 'norse' and not x['lshow'] and x['rshow'] and 'gradient' in x['rmask'], x
    go(page, 'match-m3'); x = bg(page)
    assert x['duel'] and not x['both'] and x['l'] == 'norse' and x['lshow'] and 'gradient' in x['lmask'], x
    page.screenshot(path=OUT + '/duel-one.png')
    # pre-game page too
    go(page, 'pre-m1'); x = bg(page); assert x['duel'] and x['both'], x
    # neither has art: the normal background
    go(page, 'match-m4'); x = bg(page); assert not x['duel'] and not x['lshow'] and not x['rshow'] and x['root'] == '', x
    # other pages are unchanged: a team page uses its single race picture, home has none
    go(page, 'team-vik'); x = bg(page); assert not x['duel'] and x['root'] == 'norse' and not x['lshow'], x
    go(page, 'home'); x = bg(page); assert not x['duel'] and x['root'] == '', x

    assert 'SPLATTERS' not in open(REPO + '/src/index.html').read() and 'grain' not in open(REPO + '/src/index.html').read()   # both decorations were taken off
    # ---------- the race next to team names on match pages
    go(page, 'match-m1')
    big = page.inner_text('#app .big'); assert 'Vikings(Norse)' in big.replace(' ', '').replace('\n', '') and 'Gobbos(Goblin)' in big.replace(' ', '').replace('\n', ''), big
    assert page.locator('#app .card h3 .trace').count() == 2
    page.locator('#app .big').screenshot(path=OUT + '/race-tag-match.png')
    go(page, 'pre-m1'); h = page.inner_text('#app h2.crh'); assert '(Norse)' in h and '(Goblin)' in h, h
    page.set_viewport_size({'width': 390, 'height': 844}); go(page, 'match-m2'); page.wait_for_timeout(150)
    page.locator('#app .big').screenshot(path=OUT + '/race-tag-390.png')
    assert page.evaluate("document.documentElement.scrollWidth") <= 390
    page.set_viewport_size({'width': 1280, 'height': 900})
    go(page, 'home'); assert '(Norse)' not in page.inner_text('#app .hero, #app .round') if page.locator('#app .round').count() else True   # not on the lists, only on match pages
    # ... and on the Matches & Results page, after both names in every row
    go(page, 'fixtures')
    r1 = page.inner_text("#app .fx:has(a.fxm[href='#match-m1'])").replace('\n', ' ')
    assert '(Norse)' in r1 and '(Goblin)' in r1, r1
    assert page.locator('#app .fx .trace').count() == 8   # 4 matches x 2 teams
    page.screenshot(path=OUT + '/race-tag-fixtures.png')
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(150)
    assert page.evaluate("document.documentElement.scrollWidth") <= 390
    page.screenshot(path=OUT + '/race-tag-fixtures-390.png'); page.set_viewport_size({'width': 1280, 'height': 900})
    # ---------- home: an upcoming-match row opens the match page; its button still goes to the pre-game
    put(page, 'teams/vik', {**store(page, 'teams')['vik'], 'ownerId': 'own'}); go(page, 'home'); page.wait_for_timeout(200)
    row = page.locator('li:has(a.upm)').filter(has_text='Gobbos').first
    assert row.locator('a.btn').get_attribute('href') == '#pre-m1', row.inner_html()
    row.locator('a.upm').click(); page.wait_for_timeout(300)
    assert page.evaluate('location.hash') == '#match-m1'
    # ---------- League page: Recent changes is the last box, folds away and stays folded
    go(page, 'league')
    last = page.evaluate("(()=>{const c=[...document.querySelectorAll('#app .card')];return c[c.length-1].id})()")
    assert last == 'lgFold', last
    assert page.evaluate("document.getElementById('lgFold').open") and 'Change number 13' in page.inner_text('#lgFold')
    assert 'Show older changes (4)' in page.inner_text('#lgFold')
    page.click('#lgFold > summary h3'); page.wait_for_timeout(150)
    assert not page.evaluate("document.getElementById('lgFold').open") and not page.locator('#lgFold li').first.is_visible()
    page.locator('#lgFold').screenshot(path=OUT + '/league-changes-closed.png')
    go(page, 'standings'); go(page, 'league')
    assert not page.evaluate("document.getElementById('lgFold').open")   # remembered
    # the home box's "All changes" link lands on it, opened
    go(page, 'home'); page.click('#rcFold a[data-goto=lgFold]'); page.wait_for_timeout(400)
    assert page.evaluate("location.hash") == '#league' and page.evaluate("document.getElementById('lgFold').open")
    top = page.evaluate("document.getElementById('lgFold').getBoundingClientRect().top")
    assert 0 <= top < 300, top
    page.click('#lgFold > summary h3'); page.wait_for_timeout(150)   # home and league boxes fold separately
    go(page, 'home'); assert page.evaluate("document.getElementById('rcFold').open")
    b.close()
print('ERRORS', errors)
