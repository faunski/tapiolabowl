# Team page removes "Team value" tile (keeping only "Current team value"),
# and clicking text/number/select/textarea inputs (including readonly treasury/reroll cost) no longer shows an aggressive yellow outline.
import os as _os
import re, json
REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.path.join(REPO, 'tests', 'out'); _os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
from playwright.sync_api import sync_playwright
PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []

def go(page, h):
    page.goto(PAGE + '#' + h)
    page.wait_for_timeout(250)

def as_user(page, uid, owner, h='home'):
    st = page.evaluate('window.__store?Object.fromEntries(window.__store.entries()):{}')
    page.add_init_script('window.__seed=' + json.dumps({'store': st, 'uid': uid, 'owner': owner}))
    page.goto(PAGE + '#' + h)
    page.reload()
    page.wait_for_timeout(350)
    page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')

def put(page, path, obj):
    page.evaluate("([p,o])=>window.claude.use('db').then(db=>db.doc(p).set(o))", [path, obj])
    page.wait_for_timeout(20)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 1280, 'height': 900})
    ctx.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx.add_init_script(path=REPO + '/tests/mock.js')
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.on('console', lambda m: errors.append('console: ' + m.text) if (m.type == 'error' and 'ERR_FAILED' not in m.text) or 'FSCHECK' in m.text else None)

    page.goto(PAGE); as_user(page, 'own', True)
    put(page, 'members/own', {'name': 'Commissioner', 'owner': True, 'createdAt': 1})
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'Season 1', 'started': False})
    put(page, 'teams/reds', {'name': 'Reikland Reavers', 'raceKey': 'human', 'race': 'Human', 'rerolls': 3, 'rerollCost': 50, 'fans': 3, 'ownerId': 'own', 'c1': '#aa2222', 'c2': '#ffffff'})
    put(page, 'ledger/l1', {'teamId': 'reds', 'amount': 200, 'note': 'Start', 'date': '2026-12-01', 'at': 1})
    put(page, 'players/r1', {'teamId': 'reds', 'ord': 0, 'num': 1, 'name': 'Griff', 'pos': 'Blitzer', 'posKey': 'Blitzer', 'ma': 7, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 85, 'skills': 'Block', 'status': 'active', 'adv': [], 'inj': []})
    put(page, 'players/r2', {'teamId': 'reds', 'ord': 1, 'num': 2, 'name': 'Karl', 'pos': 'Human Lineman', 'posKey': 'Human Lineman', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 50, 'skills': '', 'status': 'active', 'mng': True, 'adv': [], 'inj': []})

    # 1. Team page: only Current team value (no Team value tile)
    go(page, 'team-reds')
    tiles = page.evaluate('[...document.querySelectorAll(".hero .tile")].map(t=>[t.querySelector(".k").textContent.trim(),t.querySelector(".tico")?.dataset.ico||""])')
    assert tiles == [
        ['Current team value', 'scales'],
        ['Treasury', 'coin'],
        ['Players available or injured', 'helmet'],
        ['Dedicated fans', 'crowd'],
    ], f'Unexpected team tiles: {tiles}'
    assert not any(k == 'Team value' for k, _ in tiles), f'Team value should be removed: {tiles}'

    for theme in ['dark', 'light']:
        page.evaluate(f'document.documentElement.dataset.theme="{theme}"'); page.wait_for_timeout(60)
        page.locator('.hero').first.screenshot(path=OUT + f'/team51-hero-{theme}.png')

    # Phone 390px check
    page.set_viewport_size({'width': 390, 'height': 844})
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(80)
    sw = page.evaluate('document.documentElement.scrollWidth')
    assert sw <= 390, f'Horizontal overflow on 390px team page: {sw}'
    page.locator('.hero').first.screenshot(path=OUT + '/team51-hero-390.png')

    # 2. Add team dialog: clicking inputs (name, rerollCost, start, notes, raceKey) has NO yellow outline
    page.set_viewport_size({'width': 1280, 'height': 900})
    go(page, 'teams')
    page.click('[data-act=addTeam]')
    page.wait_for_selector('dialog[open] input[name=rerollCost]')

    # Check border color of readonly inputs before clicking
    line_dark = page.evaluate('getComputedStyle(document.querySelector("dialog[open] input[name=start]")).borderTopColor')
    for sel in ['input[name=name]', 'input[name=rerollCost]', 'input[name=start]', 'textarea[name=notes]', 'select[name=raceKey]']:
        el = page.locator('dialog[open] ' + sel)
        el.click(force=True)
        page.wait_for_timeout(40)
        st = page.evaluate("""s => {
            const e = document.querySelector('dialog[open] ' + s);
            const cs = getComputedStyle(e);
            return { outlineStyle: cs.outlineStyle, outlineWidth: cs.outlineWidth, outlineColor: cs.outlineColor, borderColor: cs.borderTopColor, ro: !!e.readOnly };
        }""", sel)
        assert st['outlineStyle'] == 'none', f'Unexpected outline on {sel}: {st}'
        if st['ro']:
            assert st['borderColor'] == line_dark, f'Readonly input {sel} changed border on click: {st} vs {line_dark}'

    # Screenshot with Starting treasury clicked (dark & light)
    page.locator('dialog[open] input[name=start]').click(force=True); page.wait_for_timeout(60)
    page.locator('dialog[open]').screenshot(path=OUT + '/dlg51-ro-dark.png')
    page.evaluate('document.documentElement.dataset.theme="light"'); page.wait_for_timeout(60)
    page.locator('dialog[open] input[name=rerollCost]').click(force=True); page.wait_for_timeout(60)
    page.locator('dialog[open]').screenshot(path=OUT + '/dlg51-ro-light.png')
    # Also screenshot with editable Team name clicked in dark
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(60)
    page.locator('dialog[open] input[name=name]').click(); page.wait_for_timeout(60)
    page.locator('dialog[open]').screenshot(path=OUT + '/dlg51-edit-dark.png')

    b.close()
print('ERRORS', errors)
assert not errors, errors
