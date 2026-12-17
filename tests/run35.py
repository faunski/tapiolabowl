# Gemini's Rules section merged with the rest of the site: menu (Rules + Training), the skill glossary as a Rules sub-page,
# glossary links from the Rules skill directory and search, the printable skills list, the passing range chart using the
# Training ground's range bands, and the home page's results mixing league games and one-off friendlies.
import os as _os
REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.path.join(REPO, 'tests', 'out'); _os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
import re, json
from playwright.sync_api import sync_playwright
PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []
# the league's Third Season range chart (row = squares up/down, column = squares across), as in src/data.js
CHART = ['TQQQSSSLLLLBBB', 'QQQQSSSLLLLBBB', 'QQQSSSSLLLLBBB', 'QQSSSSSLLLBBB-', 'SSSSSSLLLLBBB-', 'SSSSSLLLLBBB--', 'SSSSLLLLLBBB--',
         'LLLLLLLLBBB---', 'LLLLLLLBBBB---', 'LLLLLBBBBB----', 'LLLBBBBBB-----', 'BBBBBBB-------', 'BBBBB---------', 'BBB-----------']
def go(page, h): page.goto(PAGE + '#' + h); page.wait_for_timeout(300)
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
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'Season 1'})
    put(page, 'teams/t1', {'name': 'Vikings', 'raceKey': 'norse', 'race': 'Norse', 'rerolls': 2, 'rerollCost': 60, 'fans': 2, 'ownerId': 'own', 'createdAt': 1})
    put(page, 'teams/t2', {'name': 'Gobbos', 'raceKey': 'goblin', 'race': 'Goblin', 'rerolls': 0, 'rerollCost': 60, 'fans': 1, 'ownerId': 'own', 'createdAt': 2})
    put(page, 'lists/l1', {'name': 'Euro Vikings', 'coach': 'Boss', 'race': 'norse', 'rules': 'eb26', 'players': [], 'ownerId': 'own', 'createdAt': 1, 'updatedAt': 1})
    put(page, 'lists/l2', {'name': 'Cup Gobbos', 'coach': 'Boss', 'race': 'goblin', 'rules': 'wc27', 'players': [], 'ownerId': 'own', 'createdAt': 2, 'updatedAt': 2})
    put(page, 'matches/m1', {'kind': 'league', 'round': 1, 'date': '2026-11-01', 'home': 't1', 'away': 't2', 'status': 'played', 'hs': 2, 'as': 1, 'hcas': 0, 'acas': 0, 'createdAt': 1})
    put(page, 'matches/m2', {'kind': 'league', 'round': 2, 'date': '2026-11-08', 'home': 't2', 'away': 't1', 'status': 'played', 'hs': 0, 'as': 0, 'hcas': 1, 'acas': 0, 'createdAt': 2})
    put(page, 'matches/f1', {'kind': 'lists', 'date': '2026-11-15', 'home': 'l1', 'away': 'l2', 'homeName': 'Euro Vikings', 'homeRace': 'norse', 'homeCoach': 'Boss', 'awayName': 'Cup Gobbos', 'awayRace': 'goblin', 'awayCoach': 'Boss', 'status': 'played', 'hs': 3, 'as': 2, 'createdAt': 3})
    as_user(page, 'own', True, 'home')

    # ---------- menu: Rules and Training both there, in order, and still one row at 1280 px
    tabs = page.eval_on_selector_all('#tabs a', 'a=>a.map(x=>x.getAttribute("href"))')
    assert tabs == ['#standings', '#fixtures', '#teams', '#playoffs', '#stats', '#lists', '#rules', '#training', '#members', '#league'], tabs
    assert 'mnav' not in (page.get_attribute('.top', 'class') or ''), 'menu folded at 1280 px'
    # ... and on one row (beside Home) at every common laptop and desktop width, signed in with the My teams button showing:
    # the header first drops the name by your initials, then the Admin badge and the "My teams" text, before it wraps
    assert page.inner_text('#tabs a[href="#fixtures"]').strip() == 'Matches'
    for w in (1200, 1280, 1366, 1440, 1536, 1600, 1920, 2560):
        page.set_viewport_size({'width': w, 'height': 900}); page.wait_for_timeout(250)
        c = page.get_attribute('.top', 'class') or ''
        assert 'two' not in c and 'mnav' not in c, (w, c)
        assert page.evaluate("(()=>{const n=document.querySelector('#tabs');return n.scrollWidth<=n.clientWidth+1})()"), w
        assert page.evaluate("document.querySelector('.top').offsetHeight") < 80, w
    page.set_viewport_size({'width': 1920, 'height': 900}); page.wait_for_timeout(250)
    assert not page.is_visible('.who .chip .nm')   # the name by your initials goes first (with the Odds button in the header, the Admin badge goes too at this width)
    page.set_viewport_size({'width': 1000, 'height': 900}); page.wait_for_timeout(250)
    assert 'two' in (page.get_attribute('.top', 'class') or '') and page.is_visible('.who .chip .nm'), 'too narrow: tabs get their own row, and the name comes back'
    page.set_viewport_size({'width': 1280, 'height': 900}); page.wait_for_timeout(250)
    page.screenshot(path=OUT + '/merge-header-1280.png', clip={'x': 0, 'y': 0, 'width': 1280, 'height': 70})

    # ---------- home: latest league result as the big card; the list below mixes in the friendly
    t = page.inner_text('#app')
    assert page.locator('#app .big.mhead.hres').count() == 1
    tc = page.text_content('#app'); assert 'More results' in tc and 'Earlier results' not in tc, t[:600]
    assert page.locator('#app .round a[href="#lfx-f1"], #app .round [href="#lfx-f1"]').count() >= 1
    assert page.locator('#app .round [href="#match-m1"]').count() >= 1 and page.locator('#app .round [href="#match-m2"]').count() == 0   # m2 is the big card
    page.screenshot(path=OUT + '/merge-home.png', full_page=True)

    # ---------- the skill glossary sits under Rules
    go(page, 'rules')
    assert page.locator('#app .rsub a[href="#skills"]').count() == 1
    assert page.locator('#app a[href="#training"]').count() >= 1   # the Training ground is linked from the Rules guide
    page.click('#app .rsub a[href="#skills"]'); page.wait_for_timeout(300)
    assert page.url.endswith('#skills')
    assert page.locator('#tabs a[href="#rules"][aria-current=page]').count() == 1
    assert page.locator('#app .rsub a[href="#skills"][aria-selected=true]').count() == 1
    assert page.locator('#app .gsk').count() == 110
    go(page, 'skill-guard'); assert page.locator('#tabs a[href="#rules"][aria-current=page]').count() == 1
    page.screenshot(path=OUT + '/merge-skills.png')

    # ---------- one glossary, two views: cards (with starting positions) or a list; the old Rules skills chapter opens it
    go(page, 'rules'); assert page.locator('#app .rcard').count() == 13 and page.locator('#app a.rcard[href="#rule-skills-traits"]').count() == 0
    go(page, 'rule-skills-traits'); assert page.locator('#app .gsk').count() == 110 and page.locator('#app .rsub a[href="#skills"][aria-selected=true]').count() == 1
    assert page.locator('#app article.gsk').count() == 110 and page.locator('#app [data-act=glossView][data-id=cards][aria-pressed=true]').count() == 1
    page.click('#app [data-act=glossView][data-id=list]'); page.wait_for_timeout(300)
    assert page.locator('#app .gsk.grow').count() == 110 and page.locator('#app article.gsk').count() == 0
    row = page.locator('#app #skill-mightyblow.grow')
    want = page.evaluate("SKILL_INFO.mightyblow.d.replace(/\\[([^\\]]+)\\]/g,'$1')")
    assert want in row.inner_text() and 'Strength' in row.inner_text() and 'Active' in row.inner_text() and 'Elite' in row.inner_text(), row.inner_text()
    page.fill('#skq', 'passive'); page.wait_for_timeout(200)
    vis = page.locator('#app .gsk.grow:visible').count(); assert 10 < vis < 110, vis
    page.fill('#skq', ''); page.click('#app button[data-gcat="M"]'); page.wait_for_timeout(200)
    assert page.locator('#app .gsk.grow:visible').count() == 12 and '12 entries' in page.inner_text('#skCount')
    page.click('#app button[data-gcat=""]'); page.wait_for_timeout(100)
    page.reload(); page.wait_for_timeout(600)
    assert page.locator('#app .gsk.grow').count() == 110, 'list view is remembered'
    go(page, 'skill-guard'); page.wait_for_timeout(300)
    assert page.locator('#app #skill-guard.grow.hit').count() == 1, 'a link to one skill highlights its row'
    page.screenshot(path=OUT + '/glossary-list.png')
    page.click('#app .gbasics summary'); page.wait_for_timeout(150)
    assert 'Elite skills' in page.inner_text('#app .gbasics') and page.locator('#app .gbasics a[href="#skill-frenzy"]').count() == 1
    page.click('#app [data-act=glossView][data-id=cards]'); page.wait_for_timeout(300)
    assert page.locator('#app article.gsk').count() == 110
    go(page, 'rule-blocking'); assert page.locator('#app .rchips a[href="#skills"]').count() == 1
    go(page, 'rules-naf'); assert page.locator('#app a[href="#skills"]').count() >= 2   # sub-menu, and rulings about skills
    go(page, 'rules'); page.fill('#rulesSearch', 'guard'); page.wait_for_timeout(400)
    assert page.locator('#app a.rskhit[href="#skill-guard"]').count() == 1

    # ---------- printable skills list in Downloads
    go(page, 'rules-downloads')
    assert page.locator('#app .dcard').count() == 5 and page.locator('#app [data-act=rulesDl][data-id=skills]').count() == 1
    html = page.evaluate("BBRules.DOWNLOAD_PACKS.find(p=>p.id==='skills').gen()")
    n = page.evaluate('Object.keys(SKILL_INFO).length')
    assert html.count('<tr>') == n, (html.count('<tr>'), n)
    for m in ['Skills &amp; Traits', 'General (', 'Agility (', 'Strength (', 'Passing (', 'Mutation (', 'Traits (', 'Mighty Blow', 'Elite']:
        assert m in html, m
    assert '[' not in re.sub(r'<[^>]+>', '', html.split('<body>')[1]), 'glossary [links] left in the printout'
    p2 = ctx.new_page(); p2.set_content(html); p2.wait_for_timeout(150); p2.screenshot(path=OUT + '/print-skills.png', full_page=True); p2.close()

    # ---------- passing range chart, printable chart, Rules diagram and Training ground all follow the league's Third Season chart
    go(page, 'home'); page.click('[data-act=passChart]'); page.wait_for_timeout(300)
    got = page.evaluate("[...Array(14).keys()].map(dy=>[...Array(14).keys()].map(dx=>document.querySelector(`#pcGrid td[data-dx='${dx}'][data-dy='${dy}']`).textContent).join(''))")
    assert [r.replace('–', '-') for r in got] == CHART, got
    page.click('#pcGrid td[data-dx="7"][data-dy="0"]'); page.wait_for_timeout(150)
    assert 'Long Pass' in page.inner_text('#pcInfo'), page.inner_text('#pcInfo')
    page.click('#pcGrid td[data-dx="12"][data-dy="5"]'); page.wait_for_timeout(150)
    assert 'Out of range' in page.inner_text('#pcInfo'), page.inner_text('#pcInfo')
    page.keyboard.press('Escape'); page.wait_for_timeout(200)
    tpl = page.evaluate("BBRules.DOWNLOAD_PACKS.find(p=>p.id==='templates').gen()")
    cells = re.findall(r'<td class="c" style="background:[^"]*">([^<]*)</td>', tpl)
    assert len(cells) == 196, len(cells)
    printed = [''.join(cells[(13 - dy) * 14:(14 - dy) * 14]).replace('–', '-') for dy in range(14)]
    assert printed == CHART, printed
    go(page, 'rule-passing'); t = page.inner_text('#app')
    assert 'SHORT (4–6 sq)' in t and 'LONG (7–10 sq)' in t and 'QUICK (1–3 sq)' in t, 'diagram labels'
    page.evaluate("localStorage.setItem('tbb-training',JSON.stringify({scen:'empty',mode:'pass',sel:'h1',ed:'h1',tgt:'',sq:[8,5],blitz:false,pl:[{id:'h1',team:'h',n:1,x:1,y:5,st:3,ag:3,pa:3,sk:[],down:false}]}))")
    for sq, want in [((7, 5), 'Short pass (6 squares in a straight line)'), ((8, 5), 'Long pass (7 squares in a straight line)'), ((11, 5), 'Long pass (10 squares in a straight line)'),
                     ((12, 5), 'Long bomb (11 squares in a straight line)'), ((14, 3), 'Long bomb (13 squares one way, 2 the other)'), ((14, 1), 'out of range'), ((5, 2), 'Short pass (4 squares one way, 3 the other)')]:
        page.evaluate(f"(()=>{{const s=JSON.parse(localStorage.getItem('tbb-training'));s.sq=[{sq[0]},{sq[1]}];localStorage.setItem('tbb-training',JSON.stringify(s))}})()")
        go(page, 'training'); page.reload(); page.wait_for_timeout(500); t = page.inner_text('#app .trexp')
        assert want in t, (sq, t[:200])
    shaded = page.evaluate("Object.fromEntries([...document.querySelectorAll('.trband')].map(r=>{const t=r.nextElementSibling;return [Math.round(+r.getAttribute('x')/40)+','+Math.round(+r.getAttribute('y')/40),t.textContent]}))")
    for x in range(15):
        for y in range(11):
            c = CHART[abs(y - 5)][abs(x - 1)] if abs(x - 1) <= 13 else '-'
            assert shaded.get(f'{x},{y}', '-') == (c if c in 'QSLB' else '-'), (x, y, shaded.get(f'{x},{y}'), c)
    assert "Pass ranges follow the league's range chart" in page.inner_text('#app'), 'footnote'

    # ---------- phone: Rules sub-menu with the glossary fits
    page.set_viewport_size({'width': 390, 'height': 800})
    go(page, 'skills'); no_overflow(page); page.screenshot(path=OUT + '/merge-skills-390.png')
    go(page, 'rules'); no_overflow(page)
    page.evaluate('document.documentElement.dataset.theme="dark"'); go(page, 'home'); no_overflow(page); page.screenshot(path=OUT + '/merge-home-390-dark.png', full_page=True)
    b.close()
print('ERRORS', errors)
