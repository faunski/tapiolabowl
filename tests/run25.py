# "← Back" on team, race, match and player pages goes back to the page you came from (and its scroll position); the race button fills in on hover.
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
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'Season 1'})
    teams = [('t1', 'Vikings', 'norse', 'Norse'), ('t2', 'Gobbos', 'goblin', 'Goblin'), ('t3', 'Elves', 'wood-elf', 'Wood Elf'), ('t4', 'Reds', 'human', 'Human'), ('t5', 'Newbies', 'orc', 'Orc')]
    for i, (k, n, rk, r) in enumerate(teams):
        put(page, f'teams/{k}', {'name': n, 'raceKey': rk, 'race': r, 'rerolls': 0, 'rerollCost': 60, 'fans': 1, 'ownerId': 'c1' if k == 't4' else 'own', 'c1': '#aa2222', 'c2': '#ffffff', 'createdAt': i})
    # results: t1 > t2 > t3 > t4 in the table; t5 hasn't played
    res = [('m1', 't1', 't2', 2, 0), ('m2', 't1', 't3', 1, 0), ('m3', 't2', 't3', 1, 0), ('m4', 't3', 't4', 1, 0), ('m5', 't1', 't4', 3, 0), ('m6', 't2', 't4', 2, 1)]
    for i, (m, h, a, hs, as_) in enumerate(res):
        put(page, f'matches/{m}', {'kind': 'league', 'round': 1, 'date': '2026-12-01', 'home': h, 'away': a, 'status': 'played', 'hs': hs, 'as': as_, 'createdAt': i})
    put(page, 'players/p1', {'teamId': 't1', 'name': 'Bjorn', 'pos': 'Lineman', 'num': 1, 'createdAt': 1})
    as_user(page, 'own', True, 'home'); page.wait_for_timeout(300)


    def back(): return page.eval_on_selector('#app a.btn.back', 'e=>[e.getAttribute("href"),e.innerText.replace("←","").trim()]')
    def click(sel): page.locator(sel).first.scroll_into_view_if_needed(); page.locator(sel).first.click(); page.wait_for_timeout(300)
    def at(h): assert page.url.endswith('#' + h), (page.url, h)

    # ---------- home -> team -> back to home, where you were on the page
    page.set_viewport_size({'width': 1280, 'height': 600}); page.wait_for_timeout(200)
    lk = page.locator("#app a[href='#team-t1']").last; lk.scroll_into_view_if_needed(); page.evaluate('window.scrollBy(0,40)'); page.wait_for_timeout(100)
    y0 = page.evaluate('scrollY'); assert y0 > 100, y0
    lk.click(); page.wait_for_timeout(300); at('team-t1')
    assert back() == ['#home', 'Home'], back()
    click('#app a.btn.back'); at('home'); assert abs(page.evaluate('scrollY') - y0) < 3, page.evaluate('scrollY')
    # ---------- team -> race -> back to the team; the team's own back still says Home
    page.evaluate('window.scrollTo(0,0)'); click("#app a[href='#team-t1']"); click('#app a.racelink'); at('race-norse')
    assert back() == ['#team-t1', 'Vikings'], back()
    page.select_option('#raceSel', 'goblin'); page.wait_for_timeout(300); at('race-goblin')   # looking at another race doesn't add a step
    assert back() == ['#team-t1', 'Vikings'], back()
    click('#app a.btn.back'); at('team-t1'); assert back() == ['#home', 'Home'], back()
    # the team's tabs are one page: back from the roster tab is still Home
    page.goto(page.url.split('#')[0] + '#roster-t1'); page.wait_for_timeout(300); assert back() == ['#home', 'Home'], back()
    page.goto(page.url.split('#')[0] + '#team-t1'); page.wait_for_timeout(300)
    # ---------- the browser's own back button keeps it in step
    click('#app a.racelink'); at('race-norse'); page.go_back(); page.wait_for_timeout(300); at('team-t1'); assert back() == ['#home', 'Home'], back()
    # ---------- matches -> match -> team -> back to the match -> back to Matches
    click("#tabs a[href='#fixtures']"); at('fixtures')
    click("#app a.fxm[href='#match-m1']"); at('match-m1'); assert back() == ['#fixtures', 'Matches'], back()
    click("#app .big.mhead a.tn[href='#team-t2']"); at('team-t2'); assert back() == ['#match-m1', 'Match'], back()
    click('#app a.btn.back'); at('match-m1'); assert back() == ['#fixtures', 'Matches'], back()
    click('#app a.btn.back'); at('fixtures')
    # ---------- a team's match list -> match: back goes to the team
    page.goto(page.url.split('#')[0] + '#games-t1'); page.wait_for_timeout(300)
    click("#app a.fxm[href='#match-m1']"); at('match-m1'); assert back() == ['#games-t1', 'Vikings'], back()
    # ---------- player page: from the team it goes back to the team; from the race page... back to the race page
    page.goto(page.url.split('#')[0] + '#team-t1'); page.wait_for_timeout(300)
    click("#app a[href='#player-p1']"); at('player-p1'); assert back() == ['#team-t1', 'Vikings'], back()
    click('#app a.btn.back'); at('team-t1')
    # ---------- opened directly (a shared link): the usual place
    for h, want in [('race-norse', ['#teams', 'Teams']), ('team-t2', ['#teams', 'Teams']), ('match-m1', ['#fixtures', 'Matches']), ('player-p1', ['#team-t1', 'Vikings'])]:
        page.goto(PAGE + '#' + h); page.reload(); page.wait_for_timeout(400); page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')
        assert back() == want, (h, back())

    # ---------- the race button: the whole button fills in on hover, nothing gets underlined
    page.set_viewport_size({'width': 1280, 'height': 900}); go(page, 'team-t1'); page.mouse.move(0, 0); page.wait_for_timeout(200)
    st = lambda: page.eval_on_selector('#app a.racelink', 'e=>{const c=getComputedStyle(e);return [c.backgroundColor,c.textDecorationLine,getComputedStyle(e.querySelector("span")).textDecorationLine,e.title]}')
    s0 = st(); page.hover('#app a.racelink'); page.wait_for_timeout(300); s1 = st()
    assert s1[0] != s0[0] and s1[1] == 'none' and s1[2] == 'none' and s1[3] == '', (s0, s1)
    page.locator('#app .teamhead').screenshot(path=OUT + '/racelink-hover.png')
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(200); page.locator('#app .teamhead').screenshot(path=OUT + '/racelink-hover-dark.png')
    b.close()
print('ERRORS', errors)
