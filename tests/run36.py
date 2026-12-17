# Matches page: "Upcoming matches" (not played yet, soonest first) above "Past matches" (every played match, newest first), whatever date a match has.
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
def order(page, sec): return page.eval_on_selector_all(f'#{sec} .fx a.fxm', 'es=>es.map(e=>e.getAttribute("href").split("-").pop())')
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
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'Season 1'})
    as_user(page, 'own', True, 'fixtures')
    # ---------- nothing yet: just the usual empty note, no parts
    assert page.locator('#fxUp').count() == 0 and page.locator('#fxPast').count() == 0 and 'No matches here yet' in text(page)
    T = {'vik': ('Vikings', 'norse', 'Norse'), 'gob': ('Gobbos', 'goblin', 'Goblin'), 'orc': ('Orcs', 'orc', 'Orc'), 'red': ('Reds', 'human', 'Human')}
    for k, (n, rk, r) in T.items(): put(page, f'teams/{k}', {'name': n, 'raceKey': rk, 'race': r, 'rerolls': 0, 'rerollCost': 50, 'fans': 1, 'ownerId': 'own', 'c1': '#aa2222', 'c2': '#ffffff'})
    put(page, 'lists/l1', {'name': 'Euro Vikings', 'coach': 'Boss', 'race': 'norse', 'rules': 'eb26', 'players': [], 'ownerId': 'own', 'createdAt': 1, 'updatedAt': 1})
    put(page, 'lists/l2', {'name': 'Cup Gobbos', 'coach': 'Boss', 'race': 'goblin', 'rules': 'wc27', 'players': [], 'ownerId': 'own', 'createdAt': 2, 'updatedAt': 2})
    P = {'status': 'played', 'hs': 2, 'as': 1}
    put(page, 'matches/p1', {'kind': 'league', 'round': 3, 'date': '2027-03-01', 'home': 'vik', 'away': 'gob', 'createdAt': 1, **P})   # played, but the date says it's months away
    put(page, 'matches/p2', {'kind': 'league', 'round': 1, 'date': '2026-11-01', 'home': 'orc', 'away': 'red', 'createdAt': 2, **P})
    put(page, 'matches/p3', {'kind': 'league', 'round': 1, 'home': 'vik', 'away': 'orc', 'createdAt': 3, **P})   # played, no date
    put(page, 'matches/p4', {'kind': 'friendly', 'date': '2026-11-20', 'home': 'gob', 'away': 'red', 'createdAt': 4, **P})
    put(page, 'matches/p5', {'kind': 'playoff', 'roundLabel': 'Final', 'date': '2026-12-05', 'home': 'vik', 'away': 'red', 'createdAt': 9, **P})
    put(page, 'matches/p6', {'kind': 'lists', 'date': '2026-11-25', 'home': 'l1', 'away': 'l2', 'homeName': 'Euro Vikings', 'homeRace': 'norse', 'awayName': 'Cup Gobbos', 'awayRace': 'goblin', 'createdAt': 10, **P})
    put(page, 'matches/p7', {'kind': 'league', 'round': 3, 'date': '2026-11-10', 'home': 'orc', 'away': 'gob', 'createdAt': 11, **P})   # same round as p1, earlier date: must NOT be pulled up above newer matches
    put(page, 'matches/u1', {'kind': 'league', 'round': 2, 'date': '2026-12-20', 'home': 'gob', 'away': 'orc', 'status': 'scheduled', 'createdAt': 5})
    put(page, 'matches/u2', {'kind': 'league', 'round': 3, 'date': '2026-12-10', 'home': 'red', 'away': 'vik', 'status': 'scheduled', 'createdAt': 6})
    put(page, 'matches/u3', {'kind': 'league', 'round': 4, 'home': 'orc', 'away': 'vik', 'status': 'scheduled', 'createdAt': 7})   # no date yet
    put(page, 'matches/u4', {'kind': 'league', 'round': 1, 'date': '2026-11-02', 'home': 'gob', 'away': 'vik', 'status': 'scheduled', 'createdAt': 8})   # its date has passed, but no result yet
    as_user(page, 'own', True, 'fixtures'); page.wait_for_timeout(200)

    # ---------- two parts, upcoming above past
    assert page.locator('#fxUp h2').text_content().strip() == 'Upcoming matches' and page.locator('#fxPast h2').text_content().strip() == 'Past matches'
    assert page.evaluate("document.querySelector('#fxUp').compareDocumentPosition(document.querySelector('#fxPast'))&4"), 'upcoming comes first'
    assert order(page, 'fxUp') == ['u4', 'u2', 'u1', 'u3'], order(page, 'fxUp')   # by date, soonest first, undated last
    assert order(page, 'fxPast') == ['p1', 'p5', 'p6', 'p4', 'p7', 'p2', 'p3'], order(page, 'fxPast')   # every played match regardless of type, newest first, undated last
    assert page.locator('#fxUp .round h3, #fxPast .round h3').count() == 0
    up_rounds = page.eval_on_selector_all('#fxUp .round', "es=>es.map(e=>e.querySelector('.mktag').innerText.trim().toLowerCase())")
    assert up_rounds == ['league – round 1', 'league – round 3', 'league – round 2', 'league – round 4'], up_rounds   # the cards follow their matches' dates
    assert page.locator('#fxPast .round').count() == 1, 'all past matches regardless of match type are grouped together in one card'
    past_tags = page.eval_on_selector_all('#fxPast .round .fx .mktag', "es=>es.map(e=>e.innerText.trim().toLowerCase())")
    assert past_tags == ['league – round 3', 'playoff – final', 'team list one-off', 'friendly', 'league – round 3', 'league – round 1', 'league – round 1'], past_tags
    page.screenshot(path=OUT + '/fx-split.png', full_page=True)

    # ---------- a result moves a match from upcoming to past in strict date order
    put(page, 'matches/u2', {'kind': 'league', 'round': 3, 'date': '2026-12-10', 'home': 'red', 'away': 'vik', 'createdAt': 6, **P}); page.wait_for_timeout(300)
    assert 'u2' not in order(page, 'fxUp') and order(page, 'fxPast')[:3] == ['p1', 'u2', 'p5'], order(page, 'fxPast')

    # ---------- the Show and Team filters
    page.select_option('#fxStatus', 'scheduled'); page.wait_for_timeout(200)
    assert page.locator('#fxPast').count() == 0 and order(page, 'fxUp') == ['u4', 'u1', 'u3']
    page.select_option('#fxStatus', 'played'); page.wait_for_timeout(200)
    assert page.locator('#fxUp').count() == 0 and len(order(page, 'fxPast')) == 8 and page.locator('#fxPast .round').count() == 1
    page.select_option('#fxStatus', 'all'); page.select_option('#fxTeam', 'red'); page.wait_for_timeout(200)
    assert order(page, 'fxUp') == [] and 'Nothing left to play' in page.inner_text('#fxUp') and order(page, 'fxPast') == ['u2', 'p5', 'p4', 'p2'], order(page, 'fxPast')
    page.select_option('#fxTeam', ''); page.wait_for_timeout(200)

    # ---------- dark and a phone
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(150)
    page.screenshot(path=OUT + '/fx-split-dark.png', full_page=True)
    page.evaluate('document.documentElement.dataset.theme="light"')
    page.set_viewport_size({'width': 390, 'height': 844}); go(page, 'fixtures'); page.wait_for_timeout(250)
    assert page.evaluate('document.documentElement.scrollWidth') <= 390
    page.screenshot(path=OUT + '/fx-split-390.png', full_page=True)
    b.close()
print('ERRORS', errors)
