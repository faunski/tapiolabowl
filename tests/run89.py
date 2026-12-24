# Very long names must not push a page sideways on a phone:
# a coach name without spaces on the coach's profile, a long team name under "League opponents not yet scheduled",
# and a long word in a treasury note (both on a team's "Matches & treasury" tab).
import os as _os, re, json
from playwright.sync_api import sync_playwright

REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.environ.get('SCRATCH_DIR') or _os.path.join(REPO, 'tests', 'out')
_os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []
bad = []

COACH = 'coach_without_a_space'
LONG_TEAM = 'Grand Old Wanderers of the Northern Marshes and Beyond'
LONG_WORD = 'Lentokonesuihkuturbiinimoottoriapu'

def team(name, key, race, owner, **kw):
    return {'name': name, 'raceKey': key, 'race': race, 'ownerId': owner, 'c1': '#1c4480', 'c2': '#f4d35e',
            'rerolls': 2, 'rerollCost': 50, 'fans': 1, 'apothecary': True, **kw}

seed = {
    'league/main': {'name': 'Tapiola Bowl', 'season': 'Season 1', 'startTr': 1000, 'rosterMax': 16},
    'members/own': {'name': 'Commissioner', 'owner': True, 'createdAt': 1},
    'members/c1': {'name': COACH, 'createdAt': 2},
    'roles/c1': {'role': 'coach'},
    'teams/hum': team('Eagles', 'human', 'Human', 'c1'),
    'teams/orc': team('Boyz', 'orc', 'Orc', 'own'),
    'teams/slv': team(LONG_TEAM, 'chaos-dwarf', 'Chaos Dwarf', 'own'),
    'ledger/a': {'teamId': 'hum', 'amount': 1000, 'note': 'Starting treasury', 'date': '2026-12-01', 'at': 1},
    'ledger/b': {'teamId': 'orc', 'amount': 1000, 'note': 'Starting treasury', 'date': '2026-12-01', 'at': 1},
    'ledger/c': {'teamId': 'orc', 'amount': 30, 'note': 'Winnings vs ' + LONG_WORD, 'date': '2026-12-19', 'at': 2},
}

def open_as(b, who):
    ctx = b.new_context(viewport={'width': 390, 'height': 844})
    ctx.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx.add_init_script(path=REPO + '/tests/mock.js')
    sd = {'store': seed, 'uid': None, 'owner': False, 'viewonly': True} if who == 'visitor' else {'store': seed, 'uid': 'own', 'owner': True}
    ctx.add_init_script('window.__seed=' + json.dumps(sd))
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.on('console', lambda m: errors.append('console: ' + m.text) if (m.type == 'error' and 'ERR_FAILED' not in m.text) or 'FSCHECK' in m.text else None)
    return ctx, page

def go(page, h, w, theme='dark'):
    page.set_viewport_size({'width': w, 'height': 844})
    page.goto(PAGE + '#' + h)
    page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')
    page.evaluate(f'document.documentElement.dataset.theme="{theme}"')
    page.wait_for_timeout(300)
    return page.inner_text('#app').lower()

def sideways(page):
    """How many px the page can be scrolled sideways (0 when everything fits the screen)."""
    return page.evaluate('document.documentElement.scrollWidth-document.documentElement.clientWidth')

def spill(page, sel, box=None):
    """How many px the element reaches past the right edge of its box, or of the screen without one (0 when it fits)."""
    return page.evaluate('''([sel,box])=>{const e=document.querySelector(sel);if(!e)return 'missing';
      const edge=box?e.closest(box).getBoundingClientRect().right:document.documentElement.clientWidth;
      return Math.max(0,Math.round(e.getBoundingClientRect().right-edge))}''', [sel, box])

def expect_fits(page, what, sels={}):
    got = {'page scrolls sideways': sideways(page), **{name: spill(page, *sel) for name, sel in sels.items()}}
    off = {k: v for k, v in got.items() if v == 'missing' or v > 1}
    if off: bad.append(f'{what}: {off}')

def check(b, who):
    ctx, page = open_as(b, who)
    for w in (390, 360):
        for theme in ('dark', 'light'):
            at = f'{who}, {w}px, {theme}'
            assert COACH in go(page, 'coach-c1', w, theme)
            expect_fits(page, f'coach profile ({at})', {'coach name': ('#app h2',)})
            page.screenshot(path=f'{OUT}/run89-coach-{who}-{w}-{theme}.png')
            # the Eagles' own treasury notes are short, so only the long opponent name can widen this page
            txt = go(page, 'games-hum', w, theme)
            assert 'league opponents not yet scheduled' in txt and LONG_TEAM.lower()[:20] in txt and LONG_WORD.lower() not in txt
            expect_fits(page, f'long opponent name ({at})')
            page.locator('a.pill[href="#team-slv"]').scroll_into_view_if_needed()
            page.screenshot(path=f'{OUT}/run89-opponent-{who}-{w}-{theme}.png')
            assert LONG_WORD.lower() in go(page, 'games-orc', w, theme)
            expect_fits(page, f'long word in a treasury note ({at})', {'treasury log sticks out of its card': ('table.ledger', '.card')})
            page.locator('table.ledger').scroll_into_view_if_needed()
            page.screenshot(path=f'{OUT}/run89-treasury-{who}-{w}-{theme}.png')
    # a normal name still sits on one line beside the avatar on a wide screen
    go(page, 'coach-own', 1280)
    one_line = page.evaluate('''()=>{const h=document.querySelector('#app h2'),a=document.querySelector('#app .av').getBoundingClientRect(),r=h.getBoundingClientRect();
      return r.height<parseFloat(getComputedStyle(h).lineHeight)*1.5&&r.left>=a.right&&r.top<a.bottom}''')
    if not one_line: bad.append(f'short coach name is not on one line beside the avatar ({who}, 1280px)')
    ctx.close()

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME)
    check(b, 'visitor')
    check(b, 'owner')
    b.close()
print('ERRORS', errors)
assert not errors, errors
assert not bad, '\n'.join(bad)
print('run89 PASS: long names stay inside a phone screen')
