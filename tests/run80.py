# Design-system tidy-up (December 2026):
# - shared text-size tokens (--fs-*) exist and the stylesheet uses them instead of loose px sizes
# - result/accent text colours are readable (WCAG AA 4.5:1) on cards in light and dark
# - all small labels (pills, badges, tags) share one height
# - small buttons are at least 40 px tall on a 390 px phone; no sideways overflow
import os as _os, re
from playwright.sync_api import sync_playwright

REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.environ.get('SCRATCH_DIR', _os.path.join(REPO, 'tests', 'out'))
_os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
PAGE = 'file://' + REPO + '/build/claude/index.html'

errors = []

CONTRAST_JS = r"""
(names) => {
  const probe = document.createElement('div');
  document.body.appendChild(probe);
  const rgb = (v, prop) => { probe.style[prop] = v; const c = getComputedStyle(probe)[prop]; probe.style[prop] = '';
    return c.match(/[\d.]+/g).slice(0, 3).map(Number); };
  const lum = c => { const [r, g, b] = c.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; });
    return .2126 * r + .7152 * g + .0722 * b; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
  const bg = rgb('var(--card)', 'backgroundColor');
  const out = {};
  for (const n of names) out[n] = +ratio(rgb('var(' + n + ')', 'color'), bg).toFixed(2);
  probe.remove();
  return out;
}
"""

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 1280, 'height': 900})
    ctx.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx.add_init_script(path=REPO + '/tests/mock.js')
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.goto(PAGE + '#skills')
    page.wait_for_timeout(600)

    # 1. Text-size tokens
    sizes = page.evaluate("""() => ['10','11','12','13','14','15','16','17','18','19','20','22','24','26','28','30','36','44']
        .map(n => getComputedStyle(document.documentElement).getPropertyValue('--fs-' + n).trim())""")
    assert all(s.endswith('px') for s in sizes), sizes
    css = ''.join(open(_os.path.join(REPO, 'src', 'styles', f)).read()
                  for f in sorted(_os.listdir(_os.path.join(REPO, 'src', 'styles'))) if f.endswith('.css'))
    # every px font size outside the motto lettering samples (.mf-*) must use a --fs-* token
    loose = [m for m in re.findall(r'([^{}]*)\{[^{}]*font-size:\s*\d+(?:\.\d+)?px', css) if 'mf' not in m]
    assert not loose, loose[:10]
    # and every --fs-* token the stylesheet uses must exist. The browser drops a font-size line that names an
    # unknown token, and the text quietly takes the size of whatever is around it.
    used = sorted({int(n) for n in re.findall(r'var\(--fs-(\d+)\)', css)})
    got = page.evaluate("ns => ns.map(n => getComputedStyle(document.documentElement).getPropertyValue('--fs-' + n).trim())", used)
    unknown = [f'--fs-{n}' for n, v in zip(used, got) if v != f'{n}px']
    assert not unknown, f'text sizes the styles use but 01-base.css does not define: {unknown}'

    # 2. Readable colours in both themes
    names = ['--win', '--draw', '--loss', '--gold', '--acc-tx', '--ink', '--mute']
    for theme in ['light', 'dark']:
        page.evaluate(f'document.documentElement.dataset.theme="{theme}"'); page.wait_for_timeout(150)
        r = page.evaluate(CONTRAST_JS, names)
        low = {k: v for k, v in r.items() if v < 4.5}
        assert not low, (theme, r)

    # 3. Labels share one base shape
    page.evaluate("""() => { const d = document.createElement('div'); d.id = 'lblProbe';
        d.innerHTML = '<span class="pill">Block</span><span class="rbadge">R1</span><span class="st-badge">MNG</span><span class="scout-pill">x</span>';
        document.querySelector('main, #app, body').appendChild(d); }""")
    hs = page.evaluate("[...document.querySelectorAll('#lblProbe > span')].map(e => Math.round(e.getBoundingClientRect().height))")
    assert max(hs) - min(hs) <= 2, hs
    radius = page.evaluate("[...new Set([...document.querySelectorAll('#lblProbe > span')].map(e => getComputedStyle(e).borderTopLeftRadius))].join()")
    assert radius == '2px', radius   # the site's sharp-cornered look (04-theme-motion.css)

    # 4. Phone: comfortable small buttons, no sideways overflow
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(200)
    page.evaluate("""() => { const d = document.createElement('div'); d.id = 'btnProbe';
        d.innerHTML = '<button class="btn sm">Do it</button><button class="btn xs">x</button>';
        document.querySelector('main, #app, body').appendChild(d); }""")
    bh = page.evaluate("[...document.querySelectorAll('#btnProbe button')].map(e => Math.round(e.getBoundingClientRect().height))")
    assert bh[0] >= 40 and bh[1] >= 36, bh
    page.evaluate("document.getElementById('btnProbe').remove(); document.getElementById('lblProbe').remove()")
    for h in ['#home', '#standings', '#skills', '#lists']:
        page.goto(PAGE + h); page.wait_for_timeout(400)
        sw = page.evaluate('document.documentElement.scrollWidth')
        assert sw <= 391, (h, sw)
    page.screenshot(path=OUT + '/ds80-phone.png')
    b.close()

print('ERRORS', errors)
