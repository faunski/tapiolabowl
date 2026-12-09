# Friendly league games: shared D3 x 10k + 10k winnings (+10k for winner, independent of fan factor) and no MVP roll.
import os as _os
REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.path.join(REPO, 'tests', 'out'); _os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
import re, json
from playwright.sync_api import sync_playwright
PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []

def go(page, h): page.goto(PAGE + '#' + h); page.wait_for_timeout(250)
def text(page): return page.inner_text('#app')
def toast(page): return page.inner_text('#toast')
def submit(page): page.click('#dsub'); page.wait_for_timeout(250)
def store(page, col):
    d = page.evaluate('Object.fromEntries([...window.__store.entries()])')
    return {k[len(col) + 1:]: v for k, v in d.items() if k.startswith(col + '/') and k.count('/') == col.count('/') + 1}
def as_user(page, uid, owner, h='home'):
    st = page.evaluate('window.__store?Object.fromEntries(window.__store.entries()):{}')
    page.add_init_script('window.__seed=' + json.dumps({'store': st, 'uid': uid, 'owner': owner}))
    page.goto(PAGE + '#' + h); page.reload(); page.wait_for_timeout(400); page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')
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
    put(page, 'members/u2', {'name': 'Coach Two', 'createdAt': 2}); put(page, 'roles/u2', {'role': 'coach'})
    put(page, 'league/main', {'name': 'Tapiola', 'season': 'Season 1', 'started': True})
    put(page, 'teams/reds', {'name': 'Reikland Reavers', 'raceKey': 'human', 'race': 'Human', 'rerolls': 2, 'rerollCost': 50, 'fans': 3, 'ownerId': 'own', 'c1': '#aa2222', 'c2': '#ffffff'})
    put(page, 'teams/blues', {'name': 'Orcland Raiders', 'raceKey': 'orc', 'race': 'Orc', 'rerolls': 2, 'rerollCost': 60, 'fans': 2, 'ownerId': 'u2', 'c1': '#2233aa', 'c2': '#ffffff'})
    put(page, 'ledger/l-r', {'teamId': 'reds', 'amount': 30, 'note': 'Starting treasury', 'date': '2026-12-01', 'at': 1})
    put(page, 'ledger/l-b', {'teamId': 'blues', 'amount': 30, 'note': 'Starting treasury', 'date': '2026-12-01', 'at': 1})
    put(page, 'players/r1', {'teamId': 'reds', 'num': 1, 'name': 'Anna', 'pos': 'Human Blitzer', 'posKey': 'Human Blitzer', 'ma': 7, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 85, 'skills': 'Block', 'status': 'active', 'adv': []})
    put(page, 'players/b1', {'teamId': 'blues', 'num': 1, 'name': 'Grim', 'pos': 'Orc Blitzer', 'posKey': 'Orc Blitzer', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 10, 'cost': 85, 'skills': 'Block', 'status': 'active', 'adv': []})
    # Friendly match in post-game (even with pre-game fan factor rolled, friendly winnings ignore it)
    put(page, 'matches/fr1', {'kind': 'friendly', 'round': 0, 'date': '2026-12-08', 'home': 'reds', 'away': 'blues', 'status': 'scheduled', 'phase': 'post',
        'pre': {'d3H': 3, 'd3A': 3, 'ffH': 6, 'ffA': 5, 'weather': 'Nice', 'plH': ['r1'], 'plA': ['b1']},
        'live': {'on': False, 'half': 2, 'turnH': 8, 'turnA': 8, 'hs': 2, 'as': 1, 'hcas': 1, 'acas': 0}, 'createdAt': 1})
    put(page, 'matches/fr1/events/e1', {'t': 'td', 'team': 'h', 'pid': 'r1', 'half': 1, 'turn': 4, 'at': 10})
    put(page, 'matches/fr1/events/e2', {'t': 'td', 'team': 'h', 'pid': 'r1', 'half': 2, 'turn': 3, 'at': 20})
    put(page, 'matches/fr1/events/e3', {'t': 'td', 'team': 'a', 'pid': 'b1', 'half': 2, 'turn': 6, 'at': 30})
    # League match for control check
    put(page, 'matches/lg1', {'kind': 'league', 'round': 1, 'date': '2026-12-09', 'home': 'reds', 'away': 'blues', 'status': 'scheduled', 'phase': 'post',
        'pre': {'d3H': 2, 'd3A': 1, 'ffH': 5, 'ffA': 3, 'weather': 'Nice', 'plH': ['r1'], 'plA': ['b1']},
        'live': {'on': False, 'half': 2, 'turnH': 8, 'turnA': 8, 'hs': 1, 'as': 0, 'hcas': 0, 'acas': 0}, 'createdAt': 2})
    put(page, 'matches/lg1/events/e1', {'t': 'td', 'team': 'h', 'pid': 'r1', 'half': 1, 'turn': 4, 'at': 10})

    # ---------- 1. Friendly post-game UI: shared D3 winnings, no fan factor, no stalling, no MVP
    go(page, 'post-fr1'); page.wait_for_timeout(250)
    t = text(page)
    assert 'Friendly game house rule' in t and 'Shared winnings roll (D3)' in t, t[:1200]
    assert 'Friendly games do not have an MVP roll.' in t, t[:2000]
    assert page.locator('[data-act=poRoll][data-k=winD3][data-n=d3]').count() == 1
    assert page.locator('[data-act=poRoll][data-k=ffH], [data-act=poRoll][data-k=ffA], [data-po=stallH], [data-po=stallA]').count() == 0
    assert page.locator('[data-act=mvpRoll], [data-act=mvpEnter], [data-nom]').count() == 0
    # Saving before rolling D3 is refused
    page.click('[data-act=postSave]'); page.wait_for_timeout(200)
    assert 'Roll the friendly winnings D3 first.' in toast(page), toast(page)

    # Enter real-dice D3 = 2 -> Home wins (2-1): 40k, Away loses: 30k
    page.select_option('#po-winD3', '2'); page.wait_for_timeout(150); submit(page); page.wait_for_timeout(250)
    amts = page.eval_on_selector_all('.po-win.fr .po-win-amt b', 'es=>es.map(e=>e.innerText.trim())')
    assert amts == ['40k', '30k'], amts
    wt = page.inner_text('.po-win.fr')
    assert '(D3 2 × 10k) + 10k + 10k win' in wt and '(D3 2 × 10k) + 10k' in wt, wt

    # Screenshots of friendly post-game in light, dark, and 390px
    for th in ['light', 'dark']:
        page.evaluate(f'document.documentElement.dataset.theme="{th}"'); page.wait_for_timeout(80)
        page.screenshot(path=OUT + f'/r52-friendly-post-{th}.png', full_page=True)
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(120)
    assert page.evaluate('document.documentElement.scrollWidth') <= 391, page.evaluate('document.documentElement.scrollWidth')
    page.screenshot(path=OUT + '/r52-friendly-post-390.png', full_page=True)
    page.set_viewport_size({'width': 1280, 'height': 900}); page.evaluate('document.documentElement.dataset.theme="light"'); page.wait_for_timeout(100)

    # Draw (1-1) -> both get 30k
    page.fill('#po-hs', '1'); page.dispatch_event('#po-hs', 'change'); page.wait_for_timeout(150)
    assert page.eval_on_selector_all('.po-win.fr .po-win-amt b', 'es=>es.map(e=>e.innerText.trim())') == ['30k', '30k']
    # Away wins (1-2) -> Home 30k, Away 40k
    page.fill('#po-as', '2'); page.dispatch_event('#po-as', 'change'); page.wait_for_timeout(150)
    assert page.eval_on_selector_all('.po-win.fr .po-win-amt b', 'es=>es.map(e=>e.innerText.trim())') == ['30k', '40k']
    # Home concedes -> Home 0k, Away 40k, still NO MVP
    page.select_option('#po-conc', 'home'); page.wait_for_timeout(150)
    assert page.eval_on_selector_all('.po-win.fr .po-win-amt b', 'es=>es.map(e=>e.innerText.trim())') == ['0k', '40k']
    assert 'Conceded: no winnings' in page.inner_text('.po-win.fr')
    assert page.locator('[data-act=mvpRoll]').count() == 0

    # Restore to 2-1 Home win, admin resets winD3, coach u2 rolls winD3 digitally
    page.select_option('#po-conc', ''); page.wait_for_timeout(150)
    page.fill('#po-hs', '2'); page.dispatch_event('#po-hs', 'change'); page.wait_for_timeout(100)
    page.fill('#po-as', '1'); page.dispatch_event('#po-as', 'change'); page.wait_for_timeout(150)
    page.click('[data-act=poReset][data-k=winD3]'); page.wait_for_timeout(150); submit(page); page.wait_for_timeout(200)
    assert page.locator('[data-act=poRoll][data-k=winD3]').count() == 1

    as_user(page, 'u2', False, 'post-fr1')
    page.click('[data-act=poRoll][data-k=winD3]'); page.wait_for_timeout(250)
    d3 = int(store(page, 'matches')['fr1']['postRolls']['winD3']['v'])
    assert d3 in (1, 2, 3), d3
    exp_h, exp_a = d3 * 10 + 20, d3 * 10 + 10
    assert page.eval_on_selector_all('.po-win.fr .po-win-amt b', 'es=>es.map(e=>e.innerText.trim())') == [f'{exp_h}k', f'{exp_a}k']

    # Roll dedicated fans (u2 rolls fanA, boss rolls fanH) and save — no MVP required or awarded
    page.click('[data-act=poRoll][data-k=fanA]'); page.wait_for_timeout(200)
    as_user(page, 'own', True, 'post-fr1')
    page.click('[data-act=poRoll][data-k=fanH]'); page.wait_for_timeout(200)
    page.click('[data-act=postSave]'); page.wait_for_timeout(500)
    m = store(page, 'matches')['fr1']
    assert m['status'] == 'played' and m['winH'] == exp_h and m['winA'] == exp_a, m
    assert m['stats']['r1']['td'] == 2 and m['stats']['r1'].get('mvp', 0) == 0, m['stats']
    assert m['stats']['b1']['td'] == 1 and m['stats']['b1'].get('mvp', 0) == 0, m['stats']
    assert 'mvpRoll' not in m

    # ---------- 2. Manual reportForm on friendly omits MVP column and shows friendly note
    go(page, 'match-fr1'); page.click('[data-act=report]'); page.wait_for_timeout(150)
    assert page.locator('#dlgForm [name^="mvp_"]').count() == 0
    assert 'Friendly game house rule' in page.inner_text('#dlgForm')
    page.click('#dlgForm [data-close]'); page.wait_for_timeout(100)

    # ---------- 3. Regular league match still uses fan factor winnings and MVP rolls
    go(page, 'post-lg1'); page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the match")'); page.wait_for_timeout(150)
    assert page.locator('.po-win .po-win-ff').count() == 2 and page.locator('[data-act=mvpRoll]').count() == 2, (page.locator('.po-win .po-win-ff').count(), page.locator('[data-act=mvpRoll]').count(), text(page)[:500])
    assert 'Friendly game house rule' not in text(page)
    go(page, 'match-lg1'); page.click('[data-act=report]'); page.wait_for_timeout(150)
    assert page.locator('#dlgForm [name^="mvp_"]').count() >= 2
    page.click('#dlgForm [data-close]')

    b.close()
print('ERRORS', errors)
