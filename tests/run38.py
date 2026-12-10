# Gemini's second batch of polish: hire buttons on the position chips, skill chips on player cards, rules ↔ training links, skill links in rules text, player page buttons.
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
    put(page, 'teams/a', {'name': 'Alpha Orcs', 'raceKey': 'orc', 'race': 'Orc', 'rerolls': 0, 'rerollCost': 60, 'fans': 1, 'ownerId': 'own', 'c1': '#2a5d9f', 'c2': '#ffffff'})
    put(page, 'players/p1', {'name': 'Grukk', 'teamId': 'a', 'pos': 'Orc Blitzer', 'posKey': 'Orc Blitzer', 'skills': 'Block', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 10, 'num': 1, 'cost': 80, 'createdAt': 1})
    as_user(page, 'own', True, 'roster-a')

    # ---------- position chips hire that position
    chips = page.locator('#app .poschip.hire'); assert chips.count() >= 4, chips.count()
    page.click("#app .poschip.hire[data-pos='Orc Thrower']"); page.wait_for_timeout(250); assert dlg(page)
    assert page.eval_on_selector('#dlgForm [name=posKey]', 'e=>e.value') == 'Orc Thrower'; page.keyboard.press('Escape'); page.wait_for_timeout(200)
    page.click("#app .poschip.hire[data-pos='Orc Lineman'], #app .poschip.hire >> nth=0"); page.wait_for_timeout(250); assert dlg(page); page.keyboard.press('Escape'); page.wait_for_timeout(200)
    page.locator('#app .poschips').screenshot(path=OUT + '/g2-poschips.png')

    # ---------- a skill on a player card opens the skill, not the player
    page.click('#app .pcard .skl-chip'); page.wait_for_timeout(300)
    assert page.url.endswith('#roster-a') and page.evaluate("document.querySelector('#skPop')?.matches(':popover-open')"), page.url
    assert 'Block' in page.inner_text('#skPop'); page.keyboard.press('Escape'); page.wait_for_timeout(150)

    # ---------- player page: buttons in two groups, the motto still on the banner
    go(page, 'player-p1')
    assert page.locator('#app .tbar .tbar-pri [data-act=addAdv]').count() == 1 and page.locator('#app .tbar .tbar-sec [data-act=firePlayer]').count() == 1 and page.locator('#app .tbar .tbar-sec [data-act=delPlayer]').count() == 0
    assert page.locator('#app .teamhead .motto .mbtn').count() == 1
    page.screenshot(path=OUT + '/g2-player.png', clip={'x': 0, 'y': 60, 'width': 1280, 'height': 420})

    # ---------- rules chapters open the matching practice on the training ground
    for ch, mode in [('tackle-zones', 'tz'), ('moving-dodging', 'dodge'), ('blocking', 'block'), ('passing', 'pass')]:
        go(page, 'rule-' + ch); page.click(f"#app [data-act=trOpen][data-id={mode}]"); page.wait_for_timeout(400)
        assert page.url.endswith('#training'), page.url
        assert page.locator(f"#app .trmodes [data-id={mode}][aria-selected=true]").count() == 1, mode
        assert page.locator('#app .trrule a.rlink').get_attribute('href') == '#rule-' + ch
    go(page, 'rule-passing'); page.click('#app .rarticle [data-act=passChart]'); page.wait_for_timeout(300); assert dlg(page)
    page.click('#dlgForm [data-act=trOpen]'); page.wait_for_timeout(400); assert page.url.endswith('#training') and not dlg(page)
    assert page.locator('#app .trtools [data-act=passChart]:not([data-tab])').count() == 1   # range chart from the passing practice
    assert page.locator('#app .treditor a.trski').count() > 3   # "?" next to the skills
    page.screenshot(path=OUT + '/g2-training.png', full_page=True)

    # ---------- skill names in the rules text become links, but not ordinary words
    go(page, 'rule-blocking'); page.wait_for_timeout(200)
    linked = page.eval_on_selector_all('#app .rarticle a.skl', 'es=>es.map(e=>e.textContent)')
    print('blocking chapter skill links:', sorted(set(linked)))
    assert linked, linked
    chs = page.evaluate("BBRules.CHAPTERS.map(c=>c.id)")
    allc = []
    for ch in chs:
        go(page, 'rule-' + ch); page.wait_for_timeout(120)
        allc += [ch + ': ' + c for c in page.eval_on_selector_all('#app .rarticle a.skl', 'es=>es.map(e=>{const t=e.parentElement.textContent,i=t.indexOf(e.textContent);return "["+e.textContent+"] "+t.slice(Math.max(0,i-35),i).replace(/\\s+/g," ")+" ‹"+e.textContent+"› "+t.slice(i+e.textContent.length,i+e.textContent.length+35).replace(/\\s+/g," ")})')]
    open(OUT + '/sklinks.txt','w').write('\n'.join(allc))
    go(page, 'rule-passing'); page.screenshot(path=OUT + '/g2-rule-passing.png', clip={'x': 0, 'y': 60, 'width': 1280, 'height': 700})
    page.evaluate('document.documentElement.dataset.theme="dark"'); go(page, 'rules'); page.screenshot(path=OUT + '/g2-rules-dark.png', clip={'x': 0, 'y': 60, 'width': 1280, 'height': 500})
    page.evaluate('document.documentElement.dataset.theme="light"')
    page.set_viewport_size({'width': 390, 'height': 844})
    for h in ['rules', 'rule-blocking', 'skills', 'roster-a', 'player-p1', 'training']:
        go(page, h); page.wait_for_timeout(200); assert page.evaluate('document.documentElement.scrollWidth') <= 390, h
        page.screenshot(path=OUT + f'/g2-{h}-390.png')
    b.close()
print('ERRORS', errors)
