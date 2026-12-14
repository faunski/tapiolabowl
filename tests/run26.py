# Season extras: head-to-head on match pages, form and streaks, calendars (feeds, files and the home page calendar), the round summary, league records, the player timeline, the backup reminder, the home-screen app and link previews.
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

def money(page, tid):   # the treasury as the team page shows it
    if not page.url.endswith('#team-' + tid): go(page, 'team-' + tid); page.wait_for_timeout(150)
    v = page.eval_on_selector_all('#app .tile', "ts=>ts.filter(t=>/Treasury/i.test(t.querySelector('.k')?.textContent||'')).map(t=>t.querySelector('.v').innerText)")
    assert len(v) == 1, v
    return int(v[0].replace(',', '').replace('k', '').replace('−', '-').strip())
def head(page): return page.eval_on_selector('#app .teamhead', '''e=>{const r=e.querySelector('.thrank'),b=e.getBoundingClientRect(),rb=r?.getBoundingClientRect(),tr=r?.querySelector('.trophy path');
    return {rank:r?.querySelector('b').innerText||null,trophy:tr?tr.getAttribute('fill'):null,right:r?Math.round(b.right-rb.right):null,race:e.querySelector('.racelink')?.innerText.replace('›','').trim(),
      href:e.querySelector('a.racelink')?.getAttribute('href')||null,raceFs:parseFloat(getComputedStyle(e.querySelector('.racelink')).fontSize)}}''')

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
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'Season 1', 'seasons': [{'name': 'Season 0', 'ended': '2026-06-30', 'table': [{'id': 't1', 'name': 'Vikings', 'pos': 1, 'pts': 9, 'p': 3, 'w': 3, 'd': 0, 'l': 0, 'tf': 5, 'ta': 1, 'cf': 2, 'ca': 1}]}]})
    from datetime import date, timedelta
    D = lambda n: (date.today() + timedelta(days=n)).isoformat()
    teams = [('t1', 'Vikings', 'norse', 'Norse', 'own'), ('t2', 'Gobbos', 'goblin', 'Goblin', 'c1'), ('t3', 'Elves', 'wood-elf', 'Wood Elf', 'c1'), ('t4', 'Reds', 'human', 'Human', 'c1')]
    for i, (k, n, rk, r, o) in enumerate(teams):
        put(page, f'teams/{k}', {'name': n, 'raceKey': rk, 'race': r, 'rerolls': 0, 'rerollCost': 60, 'fans': 1, 'ownerId': o, 'c1': '#aa2222', 'c2': '#ffffff', 'createdAt': i})
    for i, (pid, tid, n) in enumerate([('p1', 't1', 'Bjorn'), ('p2', 't2', 'Snik'), ('p3', 't3', 'Leaf'), ('p4', 't4', 'Red Rick')]):
        put(page, f'players/{pid}', {'teamId': tid, 'name': n, 'pos': 'Lineman', 'num': i + 1, 'cost': 50, 'createdAt': i})
    M = lambda **k: {'kind': 'league', 'status': 'played', 'hcas': 0, 'acas': 0, 'createdAt': 1, **k}
    put(page, 'matches/m8', M(round=1, date='2026-05-01', home='t1', away='t2', hs=1, **{'as': 0}, archived='Season 0'))
    put(page, 'matches/m1', M(round=1, date=D(-34), home='t1', away='t2', hs=3, **{'as': 1}, hcas=2, acas=1, stats={'p1': {'td': 2, 'mvp': 1}, 'p2': {'td': 1}}))
    put(page, 'matches/m2', M(round=1, date=D(-34), home='t3', away='t4', hs=1, **{'as': 1}, hcas=3, stats={'p3': {'td': 1, 'mvp': 1}, 'p4': {'cas': 1}}, injuries=[{'pid': 'p4', 'kind': 'si'}]))
    put(page, 'matches/m3', M(round=2, date=D(-20), home='t1', away='t3', hs=2, **{'as': 0}, stats={'p1': {'td': 1, 'mvp': 1}, 'p3': {}}, injuries=[{'pid': 'p3', 'kind': 'dead'}]))
    put(page, 'matches/m4', M(round=2, date=D(-20), home='t2', away='t4', hs=0, **{'as': 2}, acas=4, stats={'p4': {'td': 2, 'cas': 2}}))
    put(page, 'matches/m5', {'kind': 'league', 'round': 3, 'date': D(3), 'home': 't2', 'away': 't1', 'status': 'scheduled', 'createdAt': 5})
    put(page, 'matches/m6', {'kind': 'league', 'round': 3, 'date': D(3), 'home': 't4', 'away': 't3', 'status': 'scheduled', 'createdAt': 6})
    put(page, 'matches/m7', {'kind': 'friendly', 'date': D(13), 'home': 't1', 'away': 't2', 'status': 'scheduled', 'createdAt': 7})
    put(page, 'players/p1', {'teamId': 't1', 'name': 'Bjorn', 'pos': 'Lineman', 'num': 1, 'cost': 50, 'createdAt': 0, 'adv': [{'track': 'rp', 'vt': 'rp', 'skill': 'Block', 'spp': 6, 'value': 20, 'mid': 'm1', 'at': 1}]})
    put(page, 'matches/m9', {'kind': 'friendly', 'home': 't2', 'away': 't3', 'status': 'scheduled', 'createdAt': 9})   # no date yet, and these two have never met
    as_user(page, 'own', True, 'home'); page.wait_for_timeout(400)

    import subprocess
    from PIL import Image
    def clip_patch(): page.evaluate("navigator.clipboard.writeText=async t=>{window.__clip=t}")
    def no_xscroll(): return page.evaluate('document.documentElement.scrollWidth') <= page.viewport_size['width']
    def txt(sel): return page.inner_text(sel)
    def cal_pick(day):   # the home calendar: page through the months until the day can be picked, then pick it
        for _ in range(3):
            if page.locator(f'#app [data-act=calDay][data-id="{day}"]').count(): break
            cur = page.evaluate("document.querySelector('#app .cd.sel, #app button.cd')?.id.slice(-10).slice(0,7)")
            page.locator(f'#app [data-act=calMove][data-id="{1 if day[:7] > cur else -1}"]').click(); page.wait_for_timeout(200)
        page.locator(f'#app .cdays [data-act=calDay][data-id="{day}"]').click(); page.wait_for_timeout(250)

    # ---------- round summary on the home page
    hs = txt('#app .rsum')
    assert 'Round 2 summary' in hs and '2 of 2 games played' in hs, hs
    for want in ['Vikings beat Elves 2–0', 'Reds caused 4 against Gobbos', 'Red Rick (Reds): 2 touchdowns', 'Bjorn (Vikings)', 'Leaf (Elves)']:
        assert want in hs, (want, hs)
    assert page.locator('#app .rsum .rsres li').count() == 2
    clip_patch(); page.click('#app [data-act=roundCopy]'); page.wait_for_timeout(200)
    clip = page.evaluate('window.__clip')
    assert clip.startswith('Tapiola Blood Bowl · Round 2') and 'Vikings 2 – 0 Elves' in clip and 'Gobbos 0 – 2 Reds' in clip and 'Most casualties: Reds caused 4 against Gobbos' in clip and 'MVP: Bjorn (Vikings)' in clip, clip

    # ---------- the home calendar (a home block below 1760 px)
    assert page.locator('#calSide').is_hidden() and page.locator('#app .hblk[data-k=cal] .cal.blk').count() == 1
    assert 'w2' in page.get_attribute('#app .hblk[data-k=cal]', 'class').split()   # half width but alone on its row (Standings and Coming up pair up before it): it fills the row
    sel = page.eval_on_selector('#app .cal.blk', 'e=>[e.querySelector(".cd.sel")?.id,e.querySelectorAll(".calday .cgame").length,e.querySelector(".cd.today")?.id||e.querySelector(".cd.today")?.textContent]')
    assert sel[0] == f'cd-blk-{D(3)}' and sel[1] == 2, sel   # the next match day is picked to start with, with its two games
    g = txt('#app .cal.blk .calday'); assert 'Gobbos' in g and 'Vikings' in g and 'Reds' in g and 'Elves' in g and 'Round 3' in g, g
    cal_pick(D(13)); g = txt('#app .cal.blk .calday'); assert 'Friendly' in g and page.locator('#app .cal.blk .calday .cgame').count() == 1, g
    assert page.evaluate("document.activeElement.id") == f'cd-blk-{D(13)}'   # keyboard focus stays on the day
    cal_pick(D(-20)); g = txt('#app .cal.blk .calday'); assert '2–0' in g and '0–2' in g, g   # played: the scores
    assert 'Next match day' in g
    page.locator('#app .cal.blk .calday [data-act=calDay]').click(); page.wait_for_timeout(250)
    assert page.locator(f'#app .cd.sel#cd-blk-{D(3)}').count() == 1
    m0 = txt('#app .calhd b'); page.click('#app [data-act=calMove][data-id="1"]'); page.wait_for_timeout(200); m1 = txt('#app .calhd b')
    assert m0 != m1 and page.evaluate("document.activeElement.id") == 'cm-blk-n'
    page.click('#app [data-act=calMove][data-id="-1"]'); page.wait_for_timeout(200); assert txt('#app .calhd b') == m0
    page.click('#app .cal.blk .calday a.cgame'); page.wait_for_timeout(300); assert '#match-m' in page.url, page.url
    go(page, 'home'); page.wait_for_timeout(300)
    page.locator('#app .hblk[data-k=cal]').screenshot(path=OUT + '/cal-block.png')
    dots = page.eval_on_selector_all('#app .cal.blk button.cd.has', 'es=>es.map(e=>e.querySelectorAll("i").length)')
    assert dots and all(1 <= n <= 3 for n in dots), dots

    # ---------- wide screens: the calendar sits at the right edge, "My team" at the left, both below the header
    page.set_viewport_size({'width': 1900, 'height': 1000}); go(page, 'standings'); go(page, 'home'); page.wait_for_timeout(400)
    assert page.locator('#calSide').is_visible() and page.locator('#app .hblk[data-k=cal]').count() == 0
    box = page.eval_on_selector('#calSide', 'e=>{const b=e.getBoundingClientRect(),m=document.querySelector("main").getBoundingClientRect(),h=document.querySelector("header.top").getBoundingClientRect(),s=document.querySelector("#side").getBoundingClientRect();return [b.left-m.right,b.top-h.bottom,b.right,s.top-h.bottom,innerWidth]}')
    assert box[0] > 0 and box[1] >= 8 and box[2] < box[4] and box[3] >= 8, box
    assert page.locator('#calSide .cal.edge .cgame').count() == 2
    page.click('#calSide [data-act=calMove][data-id="1"]'); page.wait_for_timeout(250); assert page.evaluate("document.activeElement.id") == 'cm-edge-n'
    page.screenshot(path=OUT + '/home-wide.png')
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(200); page.screenshot(path=OUT + '/home-wide-dark.png'); page.evaluate('document.documentElement.dataset.theme="light"')
    go(page, 'standings'); page.wait_for_timeout(200); assert page.locator('#calSide').is_hidden()   # home page only
    page.set_viewport_size({'width': 1280, 'height': 900}); page.wait_for_timeout(200)

    # ---------- head to head on the match page
    go(page, 'match-m5'); page.wait_for_timeout(300)
    h = page.locator('#app .h2h'); t = h.inner_text()
    w = h.locator('.h2side b').all_inner_texts(); assert w == ['0', '2'] and h.locator('.h2mid b').inner_text() == '0', (w, t)
    assert 'Touchdowns 1 – 4' in t and 'Earlier games: 2' in t and h.locator('.h2list li').count() == 2 and 'Season 0' in t, t   # earlier seasons count too
    h.screenshot(path=OUT + '/h2h.png')
    go(page, 'match-m6'); page.wait_for_timeout(200); assert page.locator('#app .h2mid b').inner_text() == '1'   # one draw
    go(page, 'match-m1'); page.wait_for_timeout(200); t = txt('#app .h2h'); assert 'Their other games: 1' in t and page.locator('#app .h2side b').all_inner_texts() == ['1', '0'], t
    go(page, 'match-m9'); page.wait_for_timeout(200); assert 'The first time these teams meet' in txt('#app .h2h')
    click_link = lambda sel: (page.locator(sel).first.click(), page.wait_for_timeout(300))
    go(page, 'match-m5'); click_link('#app .h2list a'); assert page.url.endswith('#match-m1'), page.url

    # ---------- form and streaks
    go(page, 'team-t1'); page.wait_for_timeout(200)
    f = txt('#app .thform'); assert 'League form' in f and '2 wins in a row' in f and page.locator('#app .thform .form b').all_inner_texts() == ['W', 'W'], f
    go(page, 'team-t2'); page.wait_for_timeout(200); assert '2 defeats in a row' in txt('#app .thform')
    go(page, 'standings'); page.wait_for_timeout(200)
    st = page.eval_on_selector_all('#app tbody tr', 'rs=>rs.map(r=>[r.querySelector(".tlink span")?.innerText,r.querySelector(".strk")?.innerText,r.querySelector(".strk")?.title])')
    assert ['Vikings', 'W2', '2 wins in a row'] in st and ['Gobbos', 'L2', '2 defeats in a row'] in st and ['Reds', 'W1', 'Won the last game'] in st and ['Elves', 'L1', 'Lost the last game'] in st, st
    page.screenshot(path=OUT + '/standings-streaks.png')

    # ---------- calendars: subscribe to a team or the league, or one match; or download a file
    go(page, 'team-t1'); page.wait_for_timeout(200); page.click('#app [data-act=calAdd]'); page.wait_for_timeout(200)
    assert dlg(page) and 'Vikings: matches in your calendar' in page.inner_text('#dlg')
    hrefs = page.eval_on_selector_all('#dlg a', 'as=>as.map(a=>a.getAttribute("href"))')
    assert 'webcal://tapiolabowl.org/calendar/t1.ics' in hrefs and 'https://calendar.google.com/calendar/render?cid=webcal%3A%2F%2Ftapiolabowl.org%2Fcalendar%2Ft1.ics' in hrefs, hrefs
    assert page.input_value('#calUrl') == 'https://tapiolabowl.org/calendar/t1.ics'
    clip_patch(); page.click('#dlg [data-act=calCopy]'); page.wait_for_timeout(150); assert page.evaluate('window.__clip') == 'https://tapiolabowl.org/calendar/t1.ics'
    page.locator('#dlg').screenshot(path=OUT + '/cal-dialog.png')
    page.click('#dlg [data-act=calFile]'); page.wait_for_timeout(250)
    sv = page.evaluate('window.__saved[window.__saved.length-1]'); ics = sv['data'].replace('\r\n ', '')
    assert sv['filename'] == 'Vikings matches.ics' and ics.count('BEGIN:VEVENT') == 4 and 'match-m8@' not in ics and 'X-WR-CALNAME:Vikings · Tapiola Blood Bowl' in ics, (sv['filename'], ics)
    assert f"SUMMARY:Blood Bowl: Gobbos v Vikings" in ics and 'SUMMARY:Blood Bowl: Vikings 3–1 Gobbos' in ics and f"DTSTART;VALUE=DATE:{D(3).replace('-', '')}" in ics
    assert all(len(l.encode()) <= 75 for l in sv['data'].split('\r\n')), 'folded lines'
    page.keyboard.press('Escape'); page.wait_for_timeout(150)
    go(page, 'fixtures'); page.wait_for_timeout(200); page.click('#app [data-act=calAdd]'); page.wait_for_timeout(200)
    assert 'All league matches' in page.inner_text('#dlg') and page.input_value('#calUrl') == 'https://tapiolabowl.org/calendar/league.ics'
    page.keyboard.press('Escape'); page.wait_for_timeout(150)
    go(page, 'match-m1'); assert page.locator('#app [data-act=calAdd]').count() == 0   # played: no calendar button
    go(page, 'match-m9'); assert page.locator('#app [data-act=calAdd]').count() == 0   # no date yet
    go(page, 'match-m5'); page.wait_for_timeout(200); page.click('#app [data-act=calAdd]'); page.wait_for_timeout(200)
    gl = page.get_attribute('#dlg a.btn.pri', 'href'); d0, d1 = D(3).replace('-', ''), D(4).replace('-', '')
    assert gl.startswith('https://calendar.google.com/calendar/render?action=TEMPLATE') and f'dates={d0}%2F{d1}' in gl and 'Gobbos+v+Vikings' in gl, gl
    page.click('#dlg [data-act=calFile]'); page.wait_for_timeout(250)
    sv = page.evaluate('window.__saved[window.__saved.length-1]'); assert sv['filename'] == 'Gobbos v Vikings.ics' and sv['data'].count('BEGIN:VEVENT') == 1 and 'UID:match-m5@tapiolabowl.org' in sv['data'], sv
    page.keyboard.press('Escape'); page.wait_for_timeout(150)
    # the Worker behind the calendar addresses has its own test
    r = subprocess.run(['node', REPO + '/tests/worker-test.mjs'], capture_output=True, text=True, timeout=120)
    if 'ERRORS []' not in r.stdout: errors.append('worker-test: ' + r.stdout[-500:] + r.stderr[-500:])

    # ---------- league records
    go(page, 'leaders'); page.wait_for_timeout(200); page.click("#app a[href='#records']"); page.wait_for_timeout(300)
    assert page.url.endswith('#records') and page.get_attribute("#tabs a[href='#stats']", 'aria-current') == 'page'
    rec = page.eval_on_selector_all('#app .rec', 'cs=>Object.fromEntries(cs.map(c=>[c.closest(".grid").previousElementSibling.textContent.trim()+" / "+c.querySelector("h4").innerText,[c.querySelector(".recv b")?.innerText||"",c.querySelector("ul")?.innerText||""]]))')
    def R(k): assert k in rec, (k, list(rec)); return rec[k]
    v, w = R('In one game: players / MOST TOUCHDOWNS'); assert v == '2' and 'Bjorn' in w and 'Red Rick' in w, (v, w)
    v, w = R('In one game: teams / BIGGEST WIN'); assert v == '2' and w.count('\n') >= 2, (v, w)   # three games won by two
    v, w = R('In one game: teams / HIGHEST-SCORING GAME'); assert v == '4' and 'Vikings 3–1 Gobbos' in w, (v, w)
    v, w = R('Careers / DEADLIEST PLAYER'); assert v == '3' and 'Red Rick' in w, (v, w)
    v, w = R('Teams, all time / LONGEST WINNING RUN'); assert v == '3' and 'Vikings' in w and 'still going' in w, (v, w)   # Season 0 counts too
    v, w = R('Teams, all time / MOST PLAYERS LOST'); assert v == '1' and 'Elves' in w, (v, w)
    v, w = R('In one game: players / MOST COMPLETED PASSES'); assert v == '', (v, w)   # nobody yet
    assert 'Season 0' in txt('#app .champs') and 'Vikings' in txt('#app .champs')
    page.screenshot(path=OUT + '/records.png', full_page=True)

    # ---------- player career timeline
    go(page, 'player-p1'); page.wait_for_timeout(300)
    tl = page.eval_on_selector_all('#app .tl > li', 'ls=>ls.map(l=>l.innerText.replace(/\\s+/g," "))')
    assert len(tl) == 2 and tl[0].startswith('v Elves 2–0 WON') and 'TD' in tl[0] and 'MVP' in tl[0], tl   # newest first
    assert tl[1].startswith('v Gobbos 3–1 WON') and '2 × TD' in tl[1] and 'New skill: Block' in tl[1] and 'SPP' in tl[1], tl
    assert 'Career timeline 2 games' in txt('#app .sec h3:has(+ .tl)')
    page.locator('#app .tl').screenshot(path=OUT + '/timeline.png')
    go(page, 'player-p3'); page.wait_for_timeout(200); tl = txt('#app .tl'); assert 'Dead' in tl and '@ Vikings 0–2' in tl.replace('\n', ' ') and 'LOST' in tl, tl
    put(page, 'players/p2', {'teamId': 't2', 'name': 'Snik', 'pos': 'Lineman', 'num': 2, 'cost': 50, 'createdAt': 1, 'ev': [{'k': 'td', 'n': 2, 'date': D(-1), 'note': 'old game', 'at': 1}], 'inj': [{'kind': 'bh', 'date': D(-2), 'at': 1}]})
    go(page, 'player-p2'); page.wait_for_timeout(300)
    tl = page.eval_on_selector_all('#app .tl > li', 'ls=>ls.map(l=>l.innerText.replace(/\\s+/g," "))')
    assert tl[0].startswith('2 × Touchdown') and 'Added by hand: old game' in tl[0] and 'Badly Hurt' in tl[1] and tl[2].startswith('@ Vikings 1–3 LOST'), tl

    # ---------- backup reminder (commissioner and admins only)
    go(page, 'home'); page.wait_for_timeout(300)
    bk = txt('#app .bknote'); assert 'No backup has been downloaded yet' in bk and '5 results' in bk, bk
    page.locator('#app .bknote').screenshot(path=OUT + '/backup-note.png')
    page.click('#app .bknote [data-act=export]'); page.wait_for_timeout(400)
    assert page.evaluate('window.__saved[window.__saved.length-1].filename').endswith('.json')
    assert page.locator('#app .bknote').count() == 0 and page.evaluate("window.__store.get('league/main').lastBackup") > 0
    go(page, 'league'); page.wait_for_timeout(200); assert 'Last backup just now' in txt('#app')
    for i in range(3): put(page, f'matches/x{i}', {'kind': 'friendly', 'date': D(-1), 'home': 't3', 'away': 't4', 'status': 'played', 'hs': 1, 'as': 0, 'updatedAt': 99999999999999, 'createdAt': 20 + i})
    go(page, 'home'); page.wait_for_timeout(300); bk = txt('#app .bknote'); assert '3 results have been added since the last backup' in bk, bk
    page.click('#app [data-act=bkLater]'); page.wait_for_timeout(300); assert page.locator('#app .bknote').count() == 0

    # ---------- the home-screen app: a card on phones, the Install button where the browser offers one
    page.set_viewport_size({'width': 390, 'height': 844}); page.evaluate('window.__installDemo=true'); go(page, 'standings'); go(page, 'home'); page.wait_for_timeout(300)
    ic = txt('#app .instcard'); assert 'Put the league on your home screen' in ic and 'Add to Home screen' in ic and page.locator('#app [data-act=installGo]').count() == 0, ic
    page.locator('#app .instcard').screenshot(path=OUT + '/install-card-390.png')
    page.click('#app [data-act=installOff]'); page.wait_for_timeout(250); assert page.locator('#app .instcard').count() == 0
    page.evaluate("localStorage.removeItem('tbb-install-off');const e=new Event('beforeinstallprompt',{cancelable:true});e.prompt=async()=>{window.__prompted=1};e.userChoice=Promise.resolve({outcome:'accepted'});window.dispatchEvent(e)"); page.wait_for_timeout(300)
    page.click('#app [data-act=installGo]'); page.wait_for_timeout(300); assert page.evaluate('window.__prompted') == 1 and 'Installed' in page.inner_text('#toast')
    # ---------- phone width: nothing spills sideways
    for h in ['home', 'records', 'player-p1', 'match-m5', 'team-t1', 'standings']:
        go(page, h); page.wait_for_timeout(250); assert no_xscroll(), h
    go(page, 'home'); page.wait_for_timeout(250); page.screenshot(path=OUT + '/home-390.png', full_page=True)
    go(page, 'match-m5'); page.wait_for_timeout(250); page.locator('#app .h2h').screenshot(path=OUT + '/h2h-390.png')
    page.evaluate('document.documentElement.dataset.theme="dark"'); go(page, 'player-p1'); page.wait_for_timeout(250); page.screenshot(path=OUT + '/timeline-dark-390.png', full_page=True); page.evaluate('document.documentElement.dataset.theme="light"')
    # ---------- a coach doesn't see the backup reminder
    page.set_viewport_size({'width': 1280, 'height': 900}); as_user(page, 'c1', False, 'home'); page.wait_for_timeout(300)
    page.evaluate("localStorage.removeItem('tbb-backup-later');localStorage.removeItem('tbb-backup-at')"); go(page, 'standings'); go(page, 'home'); page.wait_for_timeout(300)
    assert page.locator('#app .bknote').count() == 0 and page.locator('#app .rsum').count() == 1
    b.close()

# ---------- the files a phone and a link preview fetch
man = json.load(open(REPO + '/site/manifest.webmanifest'))
assert man['display'] == 'standalone' and man['start_url'] == '/' and man['name'] == 'Tapiola Blood Bowl'
for ic in man['icons']:
    w, h = map(int, ic['sizes'].split('x')); im = Image.open(REPO + '/site/' + ic['src']); assert im.size == (w, h), ic
assert any(i.get('purpose') == 'maskable' for i in man['icons'])
html = open(REPO + '/site/index.html').read()
for tag in ['<link rel="manifest" href="manifest.webmanifest">', '<link rel="apple-touch-icon" href="apple-touch-icon.png">', 'property="og:image" content="https://tapiolabowl.org/og-image.jpg"', 'name="twitter:card" content="summary_large_image"', 'property="og:title" content="Tapiola Blood Bowl"']:
    assert tag in html, tag
assert Image.open(REPO + '/site/og-image.jpg').size == (1200, 630) and Image.open(REPO + '/site/apple-touch-icon.png').size == (180, 180)
print('ERRORS', errors)
