# Search finds names typed without the dots: "hamaran" finds Hämärän, "yrjo" finds Yrjö.
# Typing the dots, capital letters, or dots the name doesn't have still works.
import os as _os, re, json
from playwright.sync_api import sync_playwright

REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.environ.get('SCRATCH_DIR') or _os.path.join(REPO, 'tests', 'out')
_os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []
bad = []

PLAYER = {'status': 'active', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 50, 'skills': '', 'pri': 'G', 'sec': 'ASD', 'adv': []}
seed = {
    'league/main': {'name': 'Tapiola Bowl', 'season': 'Season 1', 'startTr': 1000},
    'members/own': {'name': 'Boss', 'owner': True, 'createdAt': 1},
    'members/c1': {'name': 'Väinö Örn', 'createdAt': 2},
    'roles/c1': {'role': 'coach'},
    'teams/moy': {'name': 'Hämärän Möyhijät', 'raceKey': 'orc', 'race': 'Orc', 'ownerId': 'c1', 'rerolls': 2, 'rerollCost': 60, 'fans': 1},
    'teams/red': {'name': 'Reds', 'raceKey': 'human', 'race': 'Human', 'ownerId': 'own', 'rerolls': 2, 'rerollCost': 50, 'fans': 1},
    'players/p1': {**PLAYER, 'teamId': 'moy', 'num': 1, 'name': 'Yrjö Äkäinen', 'pos': 'Orc Lineman', 'posKey': 'Orc Lineman'},
    'players/p2': {**PLAYER, 'teamId': 'red', 'num': 2, 'name': 'Redd', 'pos': 'Human Lineman', 'posKey': 'Human Lineman'},
    'lists/l1': {'name': 'Räyhän kööri', 'coach': 'Boss', 'race': 'norse', 'rules': 'eb26', 'players': [], 'ownerId': 'own', 'createdAt': 1, 'updatedAt': 1},
    'news/n1': {'title': 'Yöjuna vei voiton', 'text': 'Tiukka peli.', 'pics': [], 'by': 'own', 'name': 'Boss', 'at': 5},
}

# what is typed -> (kind of result, name that must be found)
FINDS = [
    ('hamaran', 'Team', 'Hämärän Möyhijät'),
    ('moyhijat', 'Team', 'Hämärän Möyhijät'),
    ('yrjo akainen', 'Orc Lineman', 'Yrjö Äkäinen'),
    ('vaino', 'Coach', 'Väinö Örn'),
    ('rayhan koori', 'Team list', 'Räyhän kööri'),
    ('yojuna', 'News', 'Yöjuna vei voiton'),
    ('hämärän', 'Team', 'Hämärän Möyhijät'),      # typed with the dots
    ('HÄMÄRÄN MÖYH', 'Team', 'Hämärän Möyhijät'),  # capitals
    ('HAMARAN', 'Team', 'Hämärän Möyhijät'),
    ('rëdd', 'Human Lineman', 'Redd'),            # dots the name doesn't have
    ('redd', 'Human Lineman', 'Redd'),
]

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 1280, 'height': 900})
    ctx.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx.add_init_script(path=REPO + '/tests/mock.js')
    ctx.add_init_script('window.__seed=' + json.dumps({'store': seed, 'uid': 'own', 'owner': True}))
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.on('console', lambda m: errors.append('console: ' + m.text) if (m.type == 'error' and 'ERR_FAILED' not in m.text) or 'FSCHECK' in m.text else None)
    page.goto(PAGE + '#home')
    page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")'); page.wait_for_timeout(300)
    page.keyboard.press('/'); page.wait_for_timeout(250)
    assert page.evaluate('document.getElementById("dlg").open'), 'the search box did not open'

    def rows(q):
        page.fill('#srchQ', q); page.wait_for_timeout(120)
        # [name, what it is]; a team's name comes after the letters on its crest, so take the last line
        return page.eval_on_selector_all('#srchRes a', 'as=>as.map(a=>[a.querySelector("b").innerText.trim().split("\\n").pop(),a.querySelector("span").innerText.trim()])')

    for q, kind, name in FINDS:
        got = rows(q)
        if not any(n == name and kind in sub for n, sub in got): bad.append(f'typing {q!r} should find {name!r} ({kind}), found {[n for n, _ in got]}')
    rows('moyhijat'); page.locator('#dlg').screenshot(path=OUT + '/run91-search.png')
    # still nothing for nonsense, and a word that is in no name finds no team, player, list, coach or story
    if rows('zzzz') or 'Nothing found' not in page.inner_text('#srchRes'): bad.append('typing nonsense should say Nothing found')
    stray = [n for n, _ in rows('hamaran yojuna')]
    if stray: bad.append(f'every typed word has to match: "hamaran yojuna" should find nothing, found {stray}')
    # Enter opens the first result
    rows('yrjo akainen'); page.press('#srchQ', 'Enter'); page.wait_for_timeout(300)
    if page.evaluate('location.hash') != '#player-p1': bad.append('Enter on "yrjo akainen" should open the player, went to ' + page.evaluate('location.hash'))
    b.close()

print('ERRORS', errors)
assert not errors, errors
assert not bad, '\n' + '\n'.join(bad)
print('run91 PASS: search finds names typed without the dots')
