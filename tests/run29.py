# Skill glossary: every skill and trait, searchable; skill names on rosters, team lists, stat blocks, race and player pages open a card; the advancement picker explains the chosen skill.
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
    base = {'teamId': 't1', 'status': 'active', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'pos': 'Norse Raider', 'posKey': 'Norse Raider', 'cost': 50, 'skills': 'Block, Drunkard, Thick Skull', 'pri': 'GS', 'sec': 'AP'}
    put(page, 'players/a', {**base, 'num': 1, 'name': 'Bjorn Axebiter', 'adv': [{'vt': 'pc', 'track': 'rp', 'skill': 'Tackle', 'value': 20, 'spp': 6}], 'spp': 8, 'createdAt': 1})
    put(page, 'players/b', {**base, 'num': 2, 'name': 'Sigrid', 'pos': 'Valkyrie', 'posKey': 'Valkyrie', 'ma': 7, 'pa': 3, 'av': 8, 'cost': 95, 'skills': 'Catch, Dauntless, Pass, Strip Ball', 'adv': [], 'createdAt': 2})
    LP = lambda n, k: [{'pos': n, 'name': f'{k}{i}', 'num': i + 1, 'skills': ['Tackle'] if i == 0 else []} for i in range(11)]
    put(page, 'lists/l1', {'name': 'Euro Vikings', 'coach': 'Boss', 'race': 'norse', 'rules': 'eb26', 'players': LP('Norse Raider', 'Ulf'), 'rr': 2, 'apo': True, 'ac': 1, 'ch': 0, 'fans': 0, 'ind': {}, 'stars': [], 'notes': 'Kick to the left.', 'ownerId': 'own', 'createdAt': 1, 'updatedAt': 5})
    put(page, 'lists/l2', {'name': 'Cup Raiders', 'coach': 'Boss', 'race': 'norse', 'rules': 'wc27', 'players': [], 'ownerId': 'own', 'createdAt': 2, 'updatedAt': 9})
    put(page, 'lists/l3', {'name': 'Cup Gobbos', 'coach': 'Coach One', 'race': 'goblin', 'rules': 'wc27', 'players': [], 'ownerId': 'c1', 'createdAt': 3, 'updatedAt': 3})
    put(page, 'lists/l4', {'name': 'Rotters', 'coach': 'Coach Two', 'race': 'shambling-undead', 'rules': 'eb26', 'players': [], 'ownerId': 'c2', 'createdAt': 4, 'updatedAt': 4})
    as_user(page, 'own', True, 'skills')
    def visible(): return page.eval_on_selector_all('#app .gsk:not([hidden])', 'es=>es.sort((a,b)=>(+getComputedStyle(a).order)-(+getComputedStyle(b).order)).map(e=>e.querySelector("h3 a").innerText)')
    # ---------- the glossary: everything, alphabetical, with category, elite and active/passive tags
    n = page.locator('#app .gsk').count(); assert n == 110, n
    assert visible()[:3] == ['Accurate', 'Always Hungry', 'Animal Savagery'], visible()[:3]
    blk = page.inner_text('#skill-block'); assert 'General skill' in blk and 'Elite' in blk and 'Active' in blk and 'Both Down' in blk, blk
    assert 'Trait' in page.inner_text('#skill-loner') and 'Passive' in page.inner_text('#skill-loner')
    # who starts with it, linking to the race pages
    page.click('#skill-thickskull summary'); assert page.locator('#skill-thickskull details a[href="#race-norse"]').count() == 1
    assert 'Norse Raider' in page.inner_text('#skill-thickskull details')
    # search: matches names and descriptions, name matches first
    page.fill('#skq', 'dodge'); page.wait_for_timeout(100)
    v = visible(); assert v[0] == 'Dodge' and 'Tackle' in v and 'Two Heads' in v and 'Block' not in v, v
    assert 'names that match first' in page.inner_text('#skCount')
    page.fill('#skq', 'zzzz'); page.wait_for_timeout(100); assert visible() == [] and page.locator('#skNone').is_visible()
    page.fill('#skq', ''); page.click('#app [data-gcat=M]'); page.wait_for_timeout(100)
    v = visible(); assert len(v) == 12 and 'Claws' in v and page.get_attribute('#app [data-gcat=M]', 'aria-pressed') == 'true', v
    page.click('#app [data-gcat=T]'); v = visible(); assert 'Loner' in v and 'Block' not in v and len(v) == 110 - 72, (len(v), v)
    page.fill('#skq', 'stunty'); page.wait_for_timeout(100); assert visible()[0] == 'Stunty'
    # a link inside a description goes to that entry on the page, which is highlighted, and the search is cleared
    page.click('#app [data-gcat=""]'); page.fill('#skq', 'frenzy'); page.wait_for_timeout(100)
    page.click('#skill-hitandrun a.skl[href="#skill-frenzy"]'); page.wait_for_timeout(400)
    assert page.url.endswith('#skill-frenzy') and page.locator('#skill-frenzy.hit').count() == 1 and page.input_value('#skq') == ''
    top = page.eval_on_selector('#skill-frenzy', 'e=>e.getBoundingClientRect().top'); assert 0 < top < 200, top
    assert len(visible()) == 110
    for theme in ['light', 'dark']:
        page.evaluate(f'document.documentElement.dataset.theme="{theme}"')
        page.set_viewport_size({'width': 1280, 'height': 900}); go(page, 'skills'); page.screenshot(path=OUT + f'/skills-{theme}.png')
        page.set_viewport_size({'width': 390, 'height': 800}); go(page, 'skill-mightyblow'); no_overflow(page); page.screenshot(path=OUT + f'/skills-390-{theme}.png')
    page.evaluate('document.documentElement.dataset.theme="light"'); page.set_viewport_size({'width': 1280, 'height': 900})

    # ---------- team roster: skills are links that open a card, without leaving the page or opening the player
    go(page, 'team-t1')
    links = page.eval_on_selector_all('#app table .skl', 'es=>es.map(e=>e.innerText)'); assert 'Block' in links and 'Tackle' in links and 'Thick Skull' in links, links
    assert page.locator('#app table .sk-add .skl').count() == 1   # the gained skill keeps its italics and colour
    page.locator('#app table .skl', has_text='Drunkard').first.click(); page.wait_for_timeout(200)
    assert page.url.endswith('#team-t1') and page.evaluate("document.querySelector('#skPop').matches(':popover-open')")
    pop = page.inner_text('#skPop'); assert 'Drunkard' in pop and 'Rush' in pop and 'Trait' in pop, pop
    page.screenshot(path=OUT + '/skill-pop.png')
    page.keyboard.press('Escape'); page.wait_for_timeout(100); assert not page.evaluate("document.querySelector('#skPop').matches(':popover-open')")
    # a skill named in the card opens that one in the same card; its glossary link goes to the glossary
    page.locator('#app table .skl', has_text='Tackle').first.click(); page.wait_for_timeout(150)
    page.click('#skPop a.skl[href="#skill-dodge"]'); page.wait_for_timeout(150); assert 'Once per turn' in page.inner_text('#skPop')
    page.click('#skPop .more'); page.wait_for_timeout(400)
    assert page.url.endswith('#skill-dodge') and not page.evaluate("document.querySelector('#skPop').matches(':popover-open')")
    # player page chips
    go(page, 'player-a'); assert page.locator('#app .skchips .skl').count() == 4 and page.locator('#app a[href="#skills"]').count() == 1
    page.locator('#app .skchips .skl', has_text='Thick Skull').click(); page.wait_for_timeout(150); assert 'Knocked Out on a 9' in page.inner_text('#skPop')
    page.keyboard.press('Escape')
    # stat block, team list, race page
    go(page, 'block-l1'); assert page.locator('#app .b-sk .skl').count() >= 11 * 4
    page.locator('#app .b-sk .skl', has_text='Unsteady').first.click(); page.wait_for_timeout(150); assert 'Secure the Ball' in page.inner_text('#skPop'); page.keyboard.press('Escape')
    go(page, 'list-l1'); assert page.locator('#app .ltab .skills .skl').count() == 11 * 4
    page.locator('#app .ltab tbody tr').first.locator('td.skills').click(position={'x': 2, 'y': 2}); page.wait_for_timeout(200)
    assert page.url.endswith('#list-l1')   # clicking an empty bit of the row doesn't follow a skill link
    assert page.locator('#app #l-s0-0 option[value="Tackle"]').get_attribute('title').startswith('Opposing players')
    go(page, 'race-norse'); assert page.locator('#app .rsk .skl').count() > 10
    # ---------- advancement picker explains the chosen skill
    go(page, 'player-b'); page.click('#app [data-act=addAdv]'); page.wait_for_timeout(250)
    page.select_option('#dlgForm [name=track]', 'cp'); page.wait_for_timeout(100)
    page.fill('#dlgForm [name=skill]', 'wrest'); page.wait_for_timeout(100)
    assert page.locator('#skOpts .sko[data-sk="Wrestle"]').get_attribute('title').startswith('When a Both Down')
    page.click('#skOpts .sko[data-sk="Wrestle"]'); page.wait_for_timeout(100)
    d = page.inner_text('#skOpts .skdesc'); assert d.strip().startswith('Wrestle:') and 'Both Down' in d, d
    page.screenshot(path=OUT + '/adv-skilldesc.png')
    page.keyboard.press('Escape'); page.wait_for_timeout(200)
    # ---------- site search finds skills
    go(page, 'home'); page.keyboard.press('/'); page.wait_for_timeout(200); page.fill('#srchQ', 'mighty'); page.wait_for_timeout(150)
    r = page.inner_text('#srchRes'); assert 'Mighty Blow' in r and 'Strength skill' in r, r
    page.keyboard.press('Enter'); page.wait_for_timeout(400); assert page.url.endswith('#skill-mightyblow')
    # ---------- phone: the card fits on screen
    page.set_viewport_size({'width': 390, 'height': 800}); go(page, 'block-l1')
    page.locator('#app .b-sk .skl', has_text='Thick Skull').first.click(); page.wait_for_timeout(200)
    b2 = page.eval_on_selector('#skPop', 'e=>{const r=e.getBoundingClientRect();return [r.left,r.right,r.top,r.bottom]}'); assert b2[0] >= 8 and b2[1] <= 382 and b2[2] >= 0 and b2[3] <= 800, b2
    page.screenshot(path=OUT + '/skill-pop-390.png')
    # a visitor sees it all too
    as_user(page, '', False, 'skills'); assert page.locator('#app .gsk').count() == 110
    b.close()
print('ERRORS', errors)
