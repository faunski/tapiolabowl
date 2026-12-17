# Training ground on touch mobile devices (390x844, has_touch=True):
# verifies touch-drag (without scroll hijack), drop-target highlight, Tap-to-Move mode,
# 4-way thumb nudge buttons (respecting portrait pitch rotation), quick Prone toggle,
# and compact horizontal mode bar with zero overflow.
import os as _os, re, json
from playwright.sync_api import sync_playwright

REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
SCRATCH = _os.environ.get('SCRATCH_DIR', _os.path.join(REPO, 'tests', 'out'))
_os.makedirs(SCRATCH, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
PAGE = 'file://' + REPO + '/build/claude/index.html'

errors = []
def st(page): return page.evaluate("JSON.parse(localStorage.getItem('tbb-training'))")
def pos(page, pid): p = [q for q in st(page)['pl'] if q['id'] == pid][0]; return p['x'], p['y']

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    ctx.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx.add_init_script(path=REPO + '/tests/mock.js')
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.on('console', lambda m: errors.append('console: ' + m.text) if (m.type == 'error' and 'ERR_FAILED' not in m.text) else None)

    page.goto(PAGE + '#training')
    page.wait_for_selector('#trBoard', timeout=5000)
    page.evaluate("localStorage.removeItem('tbb-training')")
    page.goto(PAGE + '#training'); page.reload()
    page.wait_for_selector('#trBoard', timeout=5000)
    page.wait_for_timeout(250)

    # Zero horizontal overflow on 390px phone
    assert page.evaluate('document.documentElement.scrollWidth') <= 391
    # Compact single-row horizontal scrollable mode strip (does not stack into 4 rows!)
    mode_h = page.locator('.trmodes').bounding_box()['height']
    assert mode_h <= 56, f'Expected compact single-row scrollable mode strip on phone, got height {mode_h}'

    # 1. Real touch tap selects a player (h1)
    page.locator('.trpl[data-pid="h1"]').tap()
    page.wait_for_timeout(200)
    assert st(page)['sel'] == 'h1' and 'Red 1' in page.inner_text('.trtouch')

    # 2. Tap-to-Move mode: tap "Tap to move" -> tap empty square (10, 2) -> moves Red 1 cleanly!
    page.locator('[data-act="trMoveTog"]').tap()
    page.wait_for_timeout(150)
    assert page.locator('.trframe.is-move').count() == 1 and 'Tap any empty square' in page.inner_text('.trtouch')
    page.screenshot(path=_os.path.join(SCRATCH, 'run68_training_move_390.png'), full_page=True)
    page.locator('.trc[data-x="10"][data-y="2"]').tap()
    page.wait_for_timeout(200)
    assert pos(page, 'h1') == (10, 2), f'Tap-to-move failed: {pos(page, "h1")}'
    assert page.locator('.trframe.is-move').count() == 0, 'Tap-to-move should turn off after moving'

    # 3. 4-way thumb nudge pad (respecting rotated portrait pitch: up = x-1, right = y+1)
    page.locator('[data-act="trStep"][data-dx="0"][data-dy="-1"]').tap()  # Up -> x-1 (9, 2)
    page.wait_for_timeout(150)
    assert pos(page, 'h1') == (9, 2), pos(page, 'h1')
    page.locator('[data-act="trStep"][data-dx="1"][data-dy="0"]').tap()   # Right -> y+1 (9, 3)
    page.wait_for_timeout(150)
    assert pos(page, 'h1') == (9, 3), pos(page, 'h1')

    # 4. Quick Prone / Stand up button on touch bar
    page.locator('[data-act="trProne"]').tap()
    page.wait_for_timeout(150)
    assert [q for q in st(page)['pl'] if q['id'] == 'h1'][0]['down'] is True
    assert 'Stand up' in page.locator('[data-act="trProne"]').text_content()
    page.locator('[data-act="trProne"]').tap()
    page.wait_for_timeout(150)
    assert [q for q in st(page)['pl'] if q['id'] == 'h1'][0]['down'] is False

    # 5. Touch drag with pointerType='touch' (including lift offset & live #trDrop highlight, zero scroll!)
    scroll_before = page.evaluate('window.scrollY')
    moved_ok = page.evaluate('''() => {
      const svg = document.getElementById('trBoard');
      const g = document.querySelector('.trpl[data-pid="h1"]');
      const dest = document.querySelector('.trc[data-x="12"][data-y="6"]');
      const gb = g.getBoundingClientRect(), db = dest.getBoundingClientRect();
      // Account for the -24 SVG unit touch lift when targeting cell (12,6):
      const ctm = svg.getScreenCTM();
      const liftPx = 24 * ctm.d;
      const sx = gb.left + gb.width/2, sy = gb.top + gb.height/2;
      const tx = db.left + db.width/2, ty = db.top + db.height/2 + liftPx;
      g.dispatchEvent(new PointerEvent('pointerdown', {bubbles:true, pointerId:7, pointerType:'touch', clientX:sx, clientY:sy, button:0}));
      document.dispatchEvent(new PointerEvent('pointermove', {bubbles:true, pointerId:7, pointerType:'touch', clientX:tx, clientY:ty}));
      const dropVis = getComputedStyle(document.getElementById('trDrop')).display !== 'none';
      document.dispatchEvent(new PointerEvent('pointerup', {bubbles:true, pointerId:7, pointerType:'touch', clientX:tx, clientY:ty}));
      return dropVis;
    }''')
    page.wait_for_timeout(200)
    assert moved_ok, 'Live #trDrop highlight should be visible during touch drag'
    assert pos(page, 'h1') == (12, 6), f'Touch drag should land on (12,6), got {pos(page, "h1")}'
    assert page.evaluate('window.scrollY') == scroll_before

    # 6. Verify touchstart on .trpl is preventDefault'd (prevents mobile scroll hijack!)
    prevented = page.evaluate('''() => {
      const g = document.querySelector('.trpl[data-pid="h1"]');
      const t = new Touch({identifier:1, target:g, clientX:10, clientY:10});
      const ev = new TouchEvent('touchstart', {bubbles:true, cancelable:true, touches:[t], targetTouches:[t], changedTouches:[t]});
      g.dispatchEvent(ev);
      return ev.defaultPrevented;
    }''')
    assert prevented, 'touchstart on .trpl must call preventDefault to stop mobile scroll hijacking'

    page.screenshot(path=_os.path.join(SCRATCH, 'run68_training_mobile_390.png'), full_page=True)
    ctx.close()
    b.close()

assert not errors, 'Console/page errors:\n' + '\n'.join(errors)
print('run68 PASS: mobile touch training ground (scroll-safe touch drag, drop highlight, Tap-to-Move, 4-way nudge, Prone toggle) verified!')
