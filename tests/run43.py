# Finnish: the language switch on Profile → Appearance, the page text in Finnish (menus, forms, rules guide, skills, training ground,
# printable sheets), game terms left in English, user-written names untouched, and back to English.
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
        loc = page.locator(f'#dlgForm [name="{name}"]'); tag = loc.evaluate('e=>e.tagName')
        if tag == 'SELECT': loc.select_option(val)
        else: loc.fill(str(val))
def submit(page): page.click('#dsub'); page.wait_for_timeout(300)
def dlg(page): return page.evaluate('document.getElementById("dlg").open')
def text(page): return page.inner_text('#app')
def go(page, h): page.goto(PAGE + '#' + h); page.wait_for_timeout(300)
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
    page.on('console', lambda m: errors.append('console: ' + m.text) if (m.type == 'error' and 'ERR_FAILED' not in m.text) else None)
    page.goto(PAGE); as_user(page, 'own', True)
    put(page, 'members/own', {'name': 'Boss', 'owner': True, 'createdAt': 1})
    put(page, 'league/main', {'name': 'Tapiola', 'season': 'S1'})
    go(page, 'teams'); page.click('[data-act=addTeam]'); page.wait_for_timeout(150)
    fill(page, {'name': 'Reds', 'raceKey': 'human', 'coach': 'Matti'}); submit(page); assert not dlg(page)

    # ---------- English is the default
    go(page, 'home')
    assert page.evaluate('LANG') == 'en' and page.evaluate('document.documentElement.lang') == 'en'
    assert 'Standings' in page.inner_text('body')

    # ---------- the switch is on the Profile page, Appearance (it reloads the page: keep the test data)
    as_user(page, 'own', True, 'profile')
    card = page.locator('#langCard'); assert card.count() == 1
    assert card.locator('[data-l=en]').get_attribute('aria-pressed') == 'true'
    card.locator('[data-l=fi]').click(); page.wait_for_load_state('load'); page.wait_for_timeout(600)
    assert page.evaluate('LANG') == 'fi' and page.evaluate('document.documentElement.lang') == 'fi'
    assert page.evaluate("localStorage.getItem('tbb-lang')") == 'fi'
    # the switch keeps its own labels in their own language
    assert page.locator('#langCard [data-l=fi]').inner_text() == 'Suomi' and page.locator('#langCard [data-l=en]').inner_text() == 'English'
    assert page.locator('#langCard [data-l=fi]').get_attribute('aria-pressed') == 'true'
    assert 'Kieli' in page.inner_text('#langCard')

    # ---------- page text in Finnish; names stay as written; game terms stay English
    go(page, 'home'); body = page.inner_text('body')
    assert 'Sarjataulukko' in body and 'Joukkueet' in body and 'Standings' not in body, body[:1500]
    assert page.get_attribute('#toTop', 'title') == 'Takaisin ylös'
    go(page, 'teams'); t = text(page); assert 'Reds' in t and 'Matti' in t, t[:1500]
    go(page, 'team-' + page.evaluate("Object.keys(Object.fromEntries([...window.__store.entries()].filter(([k])=>k.startsWith('teams/')).map(([k,v])=>[k.slice(6),v])))[0]"))
    t = text(page); assert 'Reds' in t and 'Kassa' in t, t[:2000]
    go(page, 'standings'); assert 'Sarjataulukko' in page.inner_text('body'), text(page)[:800]
    go(page, 'league'); t = text(page); assert 'Liiga' in page.inner_text('body') and 'The league hasn' not in t, t[:2000]

    # rules guide: chapter text translated before drawing (links inside sentences still work)
    go(page, 'rules'); t = text(page); assert 'Blood Bowl -säännöt' in t, t[:1500]
    go(page, 'rule-fouling'); t = text(page)
    assert 'Foulaus, ulosajo, Argue the Call ja Bribet' in t and 'Performing a Foul Action' not in t, t[:2000]
    go(page, 'rule-blocking'); assert page.locator('#app a[href^="#"]').count() > 3
    go(page, 'rules-naf'); t = text(page); assert 'NAF-kilpasäännöt' in t and 'Modifying Dice Rolls' not in t, t[:2000]
    go(page, 'rules-downloads'); t = text(page); assert 'Lataukset ja tulostettavat templaatit' in t, t[:1500]

    # skill glossary: Finnish summaries, English skill names
    go(page, 'skill-' + page.evaluate("SKI[normSk('Dodge')].k")); t = text(page)
    assert 'Dodge' in t and 'väist' in t and 'Once per turn, this player may re-roll a failed dodge' not in t, t[:1500]
    # race lore in Finnish
    go(page, 'race-human'); t = text(page); assert 'Human' in t, t[:800]
    assert page.evaluate("RACE_LORE.human[0]") != '' and page.evaluate("FI_LORE.human[0]") == page.evaluate("RACE_LORE.human[0]")

    # training ground
    go(page, 'training'); t = text(page); assert 'Harjoituskenttä' in page.inner_text('body'), t[:800]

    # printable sheets come out in Finnish too
    sheets = page.evaluate("BBRules.DOWNLOAD_PACKS.map(d=>[d.id,d.gen()])")
    for sid, html in sheets:
        assert '<html lang="fi">' in html, sid
        assert 'Print / Save PDF' not in html and 'Tulosta / tallenna PDF' in html, sid
    cheat = dict(sheets)['cheat-sheet']
    assert 'Pelin kulku' in cheat and 'Sequence of Play' not in cheat and 'Player Down' in cheat
    page.screenshot(path=OUT + '/r43_fi_training.png')

    # the roster PDF's labels in Finnish too
    tid = page.evaluate("[...window.__store.keys()].find(k=>k.startsWith('teams/')).slice(6)")
    st = page.evaluate("id=>{const o=sheetTr(teamSheetData(id));return {cols:o.cols.map(c=>c.h),meta:o.meta.map(m=>m[0])}}", tid)
    assert 'Pelipaikka' in st['cols'] and 'Kassa' in st['meta'], st
    size = page.evaluate("id=>BBRosterPDF.build(sheetTr(teamSheetData(id))).then(b=>b.length||b.byteLength||b.size)", tid)
    assert size and size > 1000, size

    # tt() for text outside the page
    assert page.evaluate("tt('Standings')") == 'Sarjataulukko'
    assert page.evaluate("tt('Season 3')") == 'Kausi 3'

    # ---------- a phone, dark theme
    page.set_viewport_size({'width': 390, 'height': 844}); go(page, 'home'); page.screenshot(path=OUT + '/r43_fi_phone.png')
    page.set_viewport_size({'width': 1280, 'height': 900})

    # ---------- back to English
    go(page, 'profile'); page.locator('#langCard [data-l=en]').click(); page.wait_for_load_state('load'); page.wait_for_timeout(600)
    assert page.evaluate('LANG') == 'en' and page.evaluate("localStorage.getItem('tbb-lang')") is None
    go(page, 'home'); assert 'Standings' in page.inner_text('body') and 'Sarjataulukko' not in page.inner_text('body')
    go(page, 'rule-fouling'); assert 'Fouling, Sent-Off, Argue the Call & Bribes' in text(page)
    b.close()
print('ERRORS', errors)
