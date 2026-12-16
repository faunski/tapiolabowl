# Training ground (#training): tackle zones, dodge rolls, block dice with assists and Guard, passes and interceptions; dragging, keyboard, skills, phone layout.
import os as _os
REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.path.join(REPO, 'tests', 'out'); _os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
import re, json
from playwright.sync_api import sync_playwright
PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []
# the league's range chart (row = squares up/down, column = squares across), as in src/data.js
CHART = ['TQQQSSSLLLLBBB', 'QQQQSSSLLLLBBB', 'QQQSSSSLLLLBBB', 'QQSSSSSLLLBBB-', 'SSSSSSLLLLBBB-', 'SSSSSLLLLBBB--', 'SSSSLLLLLBBB--',
         'LLLLLLLLBBB---', 'LLLLLLLBBBB---', 'LLLLLBBBBB----', 'LLLBBBBBB-----', 'BBBBBBB-------', 'BBBBB---------', 'BBB-----------']
def go(page, h): page.goto(PAGE + '#' + h); page.wait_for_timeout(250)
def exp(page): return page.inner_text('#app .trexp')
def st(page): return page.evaluate("JSON.parse(localStorage.getItem('tbb-training'))")
def cell(page, x, y):
    b = page.locator(f'.trc[data-x="{x}"][data-y="{y}"]').bounding_box(); return b['x'] + b['width'] / 2, b['y'] + b['height'] / 2
def drag(page, pid, x, y):
    b = page.locator(f'.trpl[data-pid="{pid}"]').bounding_box(); page.mouse.move(b['x'] + b['width'] / 2, b['y'] + b['height'] / 2); page.mouse.down()
    tx, ty = cell(page, x, y); page.mouse.move(tx, ty, steps=8); page.mouse.up(); page.wait_for_timeout(250)
def tap(page, pid): page.click(f'.trpl[data-pid="{pid}"]'); page.wait_for_timeout(200)
def pos(page, pid): p = [q for q in st(page)['pl'] if q['id'] == pid][0]; return p['x'], p['y']
def dodge_at(page, x, y): return page.evaluate(f"(()=>{{const r=[...document.querySelectorAll('.trdn')].find(t=>{{const c=document.querySelector('.trc[data-x=\"{x}\"][data-y=\"{y}\"]'),b=c.getBoundingClientRect(),q=t.getBoundingClientRect();return q.left>=b.left-1&&q.right<=b.right+1&&q.top>=b.top-1&&q.bottom<=b.bottom+1}});return r?r.textContent:null}})()")

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 1280, 'height': 900})
    ctx.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx.add_init_script(path=REPO + '/tests/mock.js')
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.on('console', lambda m: errors.append('console: ' + m.text) if (m.type == 'error' and 'ERR_FAILED' not in m.text) or 'FSCHECK' in m.text else None)
    page.goto(PAGE + '#training'); page.wait_for_selector('#trBoard')
    page.evaluate("localStorage.removeItem('tbb-training')")
    page.reload(); page.wait_for_selector('#trBoard')
    assert page.locator('#tabs a[href="#training"][aria-current=page]').count() == 1 and 'Training ground' in page.text_content('#app h2')
    assert page.locator('.trpl').count() == 6

    # ---------- tackle zones: standing players only; who's marked
    t = exp(page); assert 'Marked now: Red 1 (by Blue 1) · Blue 1 (by Red 1).' in t, t
    assert page.locator('.trpl[data-pid="h1"] .trmk').count() == 1 and page.locator('.trpl[data-pid="h3"] .trmk').count() == 0   # Blue 3 next to Red 3 is lying down
    tap(page, 'a3'); page.uncheck('#app [data-tr=down]'); page.wait_for_timeout(200)
    assert 'Red 3 (by Blue 3)' in exp(page) and page.locator('.trpl[data-pid="h3"] .trmk').count() == 1
    page.screenshot(path=OUT + '/training-tz.png')

    # ---------- dodging: −1 per opposing tackle zone on the square moved into; Tackle switches Dodge off; Stunty ignores the penalty
    page.select_option('#trScen', 'dodge'); page.wait_for_timeout(250)
    assert dodge_at(page, 5, 6) == '3+' and dodge_at(page, 7, 6) == '5+' and dodge_at(page, 5, 4) == '4+', [dodge_at(page, 5, 6), dodge_at(page, 7, 6), dodge_at(page, 5, 4)]
    page.click('.trc[data-x="7"][data-y="6"]'); page.wait_for_timeout(200); t = exp(page)
    assert 'needs 5+ (33%)' in t and '−2 2 opposing tackle zones' in t and 'Tackle on Blue 2 switches their Dodge re-roll off' in t, t
    tap(page, 'a2'); page.uncheck('#app [data-trsk="Tackle"]'); page.wait_for_timeout(150); tap(page, 'h1')
    page.click('.trc[data-x="7"][data-y="6"]'); page.wait_for_timeout(200); assert '33%, 56% with the re-roll' in exp(page), exp(page)
    page.check('#app [data-trsk="Stunty"]'); page.wait_for_timeout(200); assert dodge_at(page, 7, 6) == '3+' and 'Stunty' in exp(page)
    page.uncheck('#app [data-trsk="Stunty"]'); page.check('#app [data-trsk="Two Heads"]'); page.wait_for_timeout(200); assert dodge_at(page, 7, 6) == '4+'
    page.select_option('#app [data-tr=ag]', '2'); page.wait_for_timeout(200); assert dodge_at(page, 7, 6) == '3+'
    tap(page, 'h1'); assert 'Tap a player' in exp(page)   # tapped twice: let go of Red 1
    tap(page, 'h2'); t = exp(page); assert "Red 2 isn't marked" in t and dodge_at(page, 2, 7) == '–', t
    tap(page, 'a1'); assert "Red 2 isn't marked" in exp(page) and 'Blue 1' in page.inner_text('#app .treditor')   # someone else: only their settings
    page.screenshot(path=OUT + '/training-dodge.png')

    # ---------- blocking: dice from strength with assists; Guard; Defensive; Horns on a blitz
    page.select_option('#trScen', 'block'); page.wait_for_timeout(250); t = exp(page)
    assert '2 block dice, Red 1' in t and 'Strength 4 against 3' in t, t
    assert 'Red 2: marked by Blue 3, so can' in t and 'Red 3: marked by Blue 2, but has Guard' in t and 'Blue 4: marked by Red 4, so can' in t, t
    assert page.locator('.trast:not(.no)').count() == 1 and page.locator('.trast.no').count() == 2
    page.screenshot(path=OUT + '/training-block.png')
    tap(page, 'a2'); page.check('#app [data-trsk="Defensive"]'); page.wait_for_timeout(150); tap(page, 'h1'); tap(page, 'a1')
    t = exp(page); assert '1 block die' in t and 'Guard switched off by Defensive on Blue 2' in t, t
    tap(page, 'a2'); page.uncheck('#app [data-trsk="Defensive"]'); page.wait_for_timeout(150)
    drag(page, 'a4', 6, 8); tap(page, 'h1'); tap(page, 'a1'); assert '2 block dice' in exp(page)   # Blue 4 moved away: no defensive assist anyway
    tap(page, 'a1'); page.select_option('#app [data-tr=st]', '5'); page.wait_for_timeout(150); tap(page, 'h1'); tap(page, 'a1')
    t = exp(page); assert '2 block dice' in t and "Blue 1's coach chooses" in t, t   # 4 against 5
    tap(page, 'h1'); page.check('#app [data-trsk="Horns"]'); page.wait_for_timeout(150); tap(page, 'a1'); assert '1 block die' not in exp(page) and "Blue 1's coach" in exp(page)
    page.check('#trBlitz'); page.wait_for_timeout(200); t = exp(page); assert '1 block die' in t and '+1 Horns (blitz)' in t, t   # 5 against 5
    tap(page, 'a1'); page.select_option('#app [data-tr=st]', '1'); page.wait_for_timeout(150); tap(page, 'h1'); tap(page, 'a1')
    assert '3 block dice, Red 1' in exp(page), exp(page)   # 5 against 1

    # ---------- passing: range band, throw and catch rolls, interceptions, Cloud Burster
    page.select_option('#trScen', 'pass'); page.wait_for_timeout(250); t = exp(page)
    assert 'Short pass (6 squares in a straight line)' in t and 'needs 5+' in t and '−1 Short pass' in t and 'marked by 1 opposing player' in t, t
    assert 'Red 2 catches an accurate pass on 3+' in t and 'Blue 1: 6+' in t and 'Blue 2' not in t.split('Could intercept')[1], t
    assert page.locator('.trint').count() == 1 and page.locator('.trband').count() == sum(1 for x in range(15) for y in range(11) if CHART[abs(y - 5)][abs(x - 3)] in 'QSLB' if abs(x - 3) <= 13 and abs(y - 5) <= 13)
    assert page.locator('.trband.Q').count() == sum(1 for x in range(15) for y in range(11) if abs(x - 3) <= 13 and CHART[abs(y - 5)][abs(x - 3)] == 'Q') == 36 and page.locator('.trband.B').count() > 0
    page.screenshot(path=OUT + '/training-pass.png')
    page.check('#app [data-trsk="Accurate"]'); page.check('#app [data-trsk="Nerves of Steel"]'); page.wait_for_timeout(200); t = exp(page)
    assert 'needs 3+' in t and '+1 Accurate' in t and 'no penalty for being marked' in t, t
    page.check('#app [data-trsk="Cloud Burster"]'); page.wait_for_timeout(200); assert 'not allowed: Cloud Burster' in exp(page)
    page.click('.trc[data-x="14"][data-y="0"]'); page.wait_for_timeout(200); assert 'Long bomb (11 squares one way, 5 the other)' in exp(page), exp(page)
    page.click('.trc[data-x="12"][data-y="7"]'); page.wait_for_timeout(200); assert 'Long pass (9 squares one way, 2 the other)' in exp(page), exp(page)
    page.click('.trc[data-x="4"][data-y="4"]'); page.wait_for_timeout(200); assert 'Quick pass' in exp(page) and 'Nobody is in the target square' in exp(page)
    tap(page, 'h2'); t = exp(page)   # a team-mate tapped while Red 1 throws: the target
    assert 'Red 2 catches' in t and 'catching' in page.inner_text('#app .treditor'), t
    tap(page, 'a1'); assert 'Red 2 catches' in exp(page) and 'Blue 1' in page.inner_text('#app .treditor')   # an opponent: only their settings
    page.check('#app [data-trsk="Very Long Legs"]'); page.wait_for_timeout(200); assert 'Blue 1: ' in exp(page) and 'Very Long Legs' in exp(page)   # ignores Cloud Burster
    tap(page, 'h1'); assert 'throwing' in page.inner_text('#app .treditor'); tap(page, 'h1'); assert 'Tap the player who throws' in exp(page)   # twice: let go

    # ---------- dragging, the keyboard, adding and removing, and it's all still there after a reload
    page.click('[data-act=trMode][data-id=tz]'); page.wait_for_timeout(200)
    drag(page, 'h2', 12, 2); assert pos(page, 'h2') == (12, 2)
    drag(page, 'h2', 3, 5); assert pos(page, 'h2') == (12, 2)   # an occupied square: back where it was
    page.focus('.trpl[data-pid="h2"]'); page.keyboard.press('ArrowDown'); page.wait_for_timeout(200); page.keyboard.press('ArrowLeft'); page.wait_for_timeout(200)
    assert pos(page, 'h2') == (11, 3) and page.evaluate("document.activeElement.dataset.pid") == 'h2'
    page.keyboard.press('Enter'); page.wait_for_timeout(200); assert st(page)['sel'] == 'h2' and 'Red 2' in page.inner_text('#app .treditor')
    page.click('[data-act=trAdd][data-id=a]'); page.wait_for_timeout(200); assert page.locator('.trpl').count() == 7 and st(page)['ed'] == 'a5' and st(page)['sel'] == 'h2'
    page.click('[data-act=trDel]'); page.wait_for_timeout(200); assert page.locator('.trpl').count() == 6 and not any(p['id'] == 'a5' for p in st(page)['pl'])
    page.reload(); page.wait_for_timeout(700); assert pos(page, 'h2') == (11, 3) and page.input_value('#trScen') == 'pass'
    page.click('[data-act=trReset]'); page.wait_for_timeout(200); assert pos(page, 'h2') == (9, 5)
    # a skill name in the explanation opens the glossary card
    page.click('[data-act=trMode][data-id=pass]'); page.wait_for_timeout(200); page.select_option('#trScen', 'pass'); page.wait_for_timeout(250)
    page.click('#app .trexp a.skl'); page.wait_for_timeout(300); assert page.evaluate("document.getElementById('skPop')?.matches(':popover-open')"), 'skill card'
    page.keyboard.press('Escape')
    # ---------- skill name tabs, translucent 1-square Range Ruler, Jump & Leap, Push/Chain Surf, Fouling, Pick-up & Secure the Ball
    assert abs(float(page.get_attribute('.trrbody', 'height')) - 40.0) < 0.2
    sk_tabs = page.eval_on_selector_all('.trskt', 'es=>es.map(e=>e.textContent)')
    assert 'Pass' in sk_tabs and 'Catch' in sk_tabs, sk_tabs
    page.select_option('#trScen', 'jump'); page.wait_for_timeout(200)
    assert 'Standard Jump' in exp(page) and 'needs 5+' in exp(page) and page.locator('.trarc').count() == 1
    page.select_option('#trScen', 'leap'); page.wait_for_timeout(200)
    assert 'Leap' in page.eval_on_selector_all('.trskt', 'es=>es.map(e=>e.textContent)') and 'reduces negative jump modifiers by 1' in exp(page)
    page.select_option('#trScen', 'push'); page.wait_for_timeout(200)
    assert 'Sidestep' in exp(page) and 'Frenzy' in exp(page)
    page.select_option('#trScen', 'chain'); page.wait_for_timeout(200)
    assert 'Chain Push required!' in exp(page) and 'CROWD' in exp(page) and page.locator('.trsurf').count() == 1
    page.select_option('#trScen', 'foul'); page.wait_for_timeout(200)
    assert 'Put the Boot In' in exp(page) and 'Dirty Player' in exp(page) and 'Sneaky Git' in exp(page)
    page.select_option('#trScen', 'pickup'); page.wait_for_timeout(200)
    assert 'Not allowed' in exp(page) and 'within 2 squares' in exp(page)
    page.click('.trc[data-x="6"][data-y="5"]'); page.wait_for_timeout(150); assert 'Legal — 2+' in exp(page)
    tap(page, 'a1'); page.click('[data-act=trMakeAct]'); page.wait_for_timeout(150); assert st(page)['sel'] == 'a1'
    # nothing about it reaches the league database
    assert page.evaluate("[...window.__store.keys()].filter(k=>/train/i.test(k)).length") == 0

    # ---------- dark mode and a phone (the board stands upright there)
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.click('[data-act=trMode][data-id=block]'); page.wait_for_timeout(200); page.select_option('#trScen', 'block'); page.wait_for_timeout(250)
    page.screenshot(path=OUT + '/training-dark.png', full_page=True)
    page.set_viewport_size({'width': 390, 'height': 844}); go(page, 'training'); page.wait_for_timeout(250)
    assert page.evaluate('document.documentElement.scrollWidth') <= 390
    vb = page.get_attribute('#trBoard', 'viewBox').split(); assert int(vb[2]) < int(vb[3]), vb   # taller than wide
    bb = page.locator('.trpl[data-pid="h1"]').bounding_box(); assert bb['width'] >= 26, bb   # big enough to drag with a finger
    drag(page, 'h4', 2, 9); assert pos(page, 'h4') == (2, 9)
    page.screenshot(path=OUT + '/training-390-dark.png', full_page=True)
    page.evaluate('document.documentElement.dataset.theme="light"'); page.select_option('#trScen', 'pass'); page.wait_for_timeout(250)
    page.screenshot(path=OUT + '/training-390.png', full_page=True)
    b.close()
print('ERRORS', errors)
