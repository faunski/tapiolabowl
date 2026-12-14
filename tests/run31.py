# Match calendar: coaches can click any day and add a match on it; the form opens with that date filled in.
import os as _os
REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.path.join(REPO, 'tests', 'out'); _os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
import re, json
from playwright.sync_api import sync_playwright
PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []
def go(page, h): page.goto(PAGE + '#' + h); page.wait_for_timeout(250)
def as_user(page, uid, owner, h='home'):
    st = page.evaluate('window.__store?Object.fromEntries(window.__store.entries()):{}')
    page.add_init_script('window.__seed=' + json.dumps({'store': st, 'uid': uid, 'owner': owner}))
    page.goto(PAGE + '#' + h); page.reload(); page.wait_for_timeout(400); page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')
def put(page, path, obj): page.evaluate("([p,o])=>window.claude.use('db').then(db=>db.doc(p).set(o))", [path, obj]); page.wait_for_timeout(30)
def fill(page, values):
    for name, val in values.items():
        if name == 'from': page.check(f'#dlgForm [name="from"][value="{val}"]'); continue
        loc = page.locator(f'#dlgForm [name="{name}"]'); t = loc.get_attribute('type'); tag = loc.evaluate('e=>e.tagName')
        if t == 'checkbox':
            if bool(val) != loc.is_checked(): loc.click()
        elif t == 'radio': page.check(f'#dlgForm [name="{name}"][value="{val}"]')
        elif tag == 'SELECT': loc.select_option(val)
        else: loc.fill(str(val))
def submit(page): page.click('#dsub'); page.wait_for_timeout(400)
def store(page, col):
    d = page.evaluate('Object.fromEntries([...window.__store.entries()])')
    return {k[len(col) + 1:]: v for k, v in d.items() if k.startswith(col + '/') and k.count('/') == col.count('/') + 1}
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
    put(page, 'members/c1', {'name': 'Coach One', 'createdAt': 2}); put(page, 'roles/c1', {'role': 'coach'})
    put(page, 'members/c2', {'name': 'Coach Two', 'createdAt': 3}); put(page, 'roles/c2', {'role': 'coach'})
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'Season 1'})
    put(page, 'teams/t1', {'name': 'Vikings', 'raceKey': 'norse', 'race': 'Norse', 'rerolls': 2, 'rerollCost': 60, 'fans': 2, 'ownerId': 'own', 'c1': '#aa2222', 'c2': '#ffffff', 'createdAt': 1})
    put(page, 'teams/t2', {'name': 'Gobbos', 'raceKey': 'goblin', 'race': 'Goblin', 'rerolls': 0, 'rerollCost': 60, 'fans': 1, 'ownerId': 'c1', 'c1': '#22aa22', 'c2': '#ffffff', 'createdAt': 2})
    put(page, 'teams/t1', {'name': 'Vikings', 'raceKey': 'norse', 'race': 'Norse', 'rerolls': 2, 'rerollCost': 60, 'fans': 2, 'ownerId': 'own', 'createdAt': 1})
    put(page, 'teams/t2', {'name': 'Gobbos', 'raceKey': 'goblin', 'race': 'Goblin', 'rerolls': 0, 'rerollCost': 60, 'fans': 1, 'ownerId': 'c1', 'createdAt': 2})
    put(page, 'teams/t3', {'name': 'Rotters', 'raceKey': 'shambling-undead', 'race': 'Shambling Undead', 'rerolls': 0, 'rerollCost': 70, 'fans': 1, 'ownerId': 'c2', 'createdAt': 3})
    put(page, 'lists/l1', {'name': 'Euro Vikings', 'coach': 'Boss', 'race': 'norse', 'rules': 'eb26', 'players': [], 'ownerId': 'own', 'createdAt': 1, 'updatedAt': 1})
    put(page, 'lists/l2', {'name': 'Cup Gobbos', 'coach': 'Coach One', 'race': 'goblin', 'rules': 'wc27', 'players': [], 'ownerId': 'c1', 'createdAt': 2, 'updatedAt': 2})
    as_user(page, 'own', True, 'home')
    import datetime as _dt; _t = _dt.date.today(); days = [_t.replace(day=10).isoformat(), _t.replace(day=20).isoformat()]
    put(page, 'matches/m1', {'kind': 'league', 'round': 1, 'home': 't1', 'away': 't2', 'date': days[0], 'status': 'scheduled', 'createdAt': 1})
    go(page, 'home'); page.wait_for_timeout(200)
    cal = '#app .cal.blk'
    # an empty day is clickable now; picking it shows "Add a match"
    page.click(f'{cal} [data-act=calDay][data-id="{days[1]}"]'); page.wait_for_timeout(250)
    assert page.locator(f'{cal} .cd.sel').get_attribute('id') == f'cd-blk-{days[1]}'
    assert 'No matches on this day' in page.inner_text(f'{cal} .calday')
    btn = page.locator(f'{cal} .calday [data-act=addMatch]'); assert btn.count() == 1 and 'Add a match' in btn.text_content()
    page.screenshot(path=OUT + '/cal-add.png')
    btn.click(); page.wait_for_timeout(300)
    assert page.evaluate('document.getElementById("dlg").open') and page.input_value('#dlgForm [name=date]') == days[1]
    fill(page, {'kind': 'league', 'home': 't3', 'away': 't2'}); submit(page)
    M = store(page, 'matches'); new = [k for k, v in M.items() if k != 'm1']; assert len(new) == 1, M
    m = M[new[0]]; assert m['date'] == days[1] and m['home'] == 't3' and m['away'] == 't2' and m['kind'] == 'league' and m['status'] == 'scheduled', m
    assert page.url.endswith('#match-' + new[0])
    # back on the calendar, the day now has its match (and the button is still there to add another)
    go(page, 'home'); page.click(f'{cal} [data-act=calDay][data-id="{days[1]}"]'); page.wait_for_timeout(250)
    assert 'Rotters' in page.inner_text(f'{cal} .calday') and page.locator(f'{cal} .calday [data-act=addMatch]').count() == 1
    # a day that already has a match: the same button
    page.click(f'{cal} [data-act=calDay][data-id="{days[0]}"]'); page.wait_for_timeout(250)
    page.click(f'{cal} .calday [data-act=addMatch]'); page.wait_for_timeout(300); assert page.input_value('#dlgForm [name=date]') == days[0]
    page.keyboard.press('Escape'); page.wait_for_timeout(200)
    # a one-off friendly between two team lists, from the calendar
    page.click(f'{cal} [data-act=calDay][data-id="{days[1]}"]'); page.wait_for_timeout(250); page.click(f'{cal} .calday [data-act=addMatch]'); page.wait_for_timeout(300)
    fill(page, {'kind': 'lists', 'lhome': 'l1', 'laway': 'l2'}); assert page.input_value('#dlgForm [name=date]') == days[1]; submit(page)
    M = store(page, 'matches'); lf = [k for k, v in M.items() if v.get('kind') == 'lists']; assert len(lf) == 1 and M[lf[0]]['date'] == days[1] and page.url.endswith('#lfx-' + lf[0])
    go(page, 'home'); page.click(f'{cal} [data-act=calDay][data-id="{days[1]}"]'); page.wait_for_timeout(250)
    g = page.locator(f'{cal} .calday a.cgame.lfx'); assert g.count() == 1 and 'Euro Vikings' in g.inner_text() and 'Team list one-off' in g.inner_text() and g.get_attribute('href') == '#lfx-' + lf[0]
    assert page.locator(f'{cal} #cd-blk-{days[1]} .dots i').count() == 2
    page.locator(f'{cal}').screenshot(path=OUT + '/cal-oneoff.png')
    # the "Add match" button on the Matches page still starts with no date
    go(page, 'fixtures'); page.click('#app [data-act=addMatch]'); page.wait_for_timeout(300); assert page.input_value('#dlgForm [name=date]') == ''
    page.keyboard.press('Escape'); page.wait_for_timeout(200)
    # a coach gets it too (friendlies and one-off friendlies, no league games)
    as_user(page, 'c1', False, 'home'); page.click(f'{cal} [data-act=calDay][data-id="{days[1]}"]'); page.wait_for_timeout(250)
    page.click(f'{cal} .calday [data-act=addMatch]'); page.wait_for_timeout(300)
    assert page.input_value('#dlgForm [name=date]') == days[1] and page.eval_on_selector_all('#dlgForm [name=kind] option', 'os=>os.map(o=>o.value)') == ['friendly', 'lists']
    page.keyboard.press('Escape'); page.wait_for_timeout(200)
    # a visitor: no button, and empty days stay plain
    as_user(page, '', False, 'home')
    assert page.locator(f'{cal} [data-act=addMatch]').count() == 0 and page.locator(f'{cal} button[data-act=calDay][data-id="{days[1]}"]').count() == 1
    assert page.locator(f'{cal} span.cd').count() > 10
    # wide screens: the calendar at the right edge has it too
    as_user(page, 'own', True, 'home'); page.set_viewport_size({'width': 1900, 'height': 1000}); page.wait_for_timeout(300)
    page.click(f'#calSide [data-act=calDay][data-id="{days[1]}"]'); page.wait_for_timeout(250)
    assert page.locator('#calSide [data-act=addMatch]').count() == 1
    page.screenshot(path=OUT + '/cal-add-wide.png')
    for theme in ['light', 'dark']:
        page.evaluate(f'document.documentElement.dataset.theme="{theme}"'); page.set_viewport_size({'width': 390, 'height': 800}); go(page, 'home')
        page.click(f'{cal} [data-act=calDay][data-id="{days[1]}"]'); page.wait_for_timeout(250); no_overflow(page)
        page.locator(f'{cal}').screenshot(path=OUT + f'/cal-add-390-{theme}.png')
    b.close()
print('ERRORS', errors)
