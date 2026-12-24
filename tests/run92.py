# The small coloured labels (pills, skill badges, legends, SPP chips) must be readable in light mode:
# their text needs a contrast of at least 4.5:1 against what is behind it, on a card, on the
# Team Captain bar, directly on the page background and on the bar that stays dark in both themes
# ("Pre-game has started" on a match page). Dark mode keeps its bright colours, and so does the role
# label on the dark wooden top bar of the live match's Fantasy Tavern look.
import os as _os, re, json
from playwright.sync_api import sync_playwright

REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.environ.get('SCRATCH_DIR') or _os.path.join(REPO, 'tests', 'out')
_os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []
bad = []

def player(num, name, **kw):
    return {'teamId': 'hum', 'num': num, 'name': name, 'status': 'active', 'pos': 'Human Lineman', 'posKey': 'Human Lineman',
            'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 50, 'skills': '', 'pri': 'G', 'sec': 'ASD', 'adv': [], **kw}

seed = {
    'league/main': {'name': 'Tapiola Bowl', 'season': 'Season 1', 'startTr': 1000},
    'members/own': {'name': 'Boss', 'owner': True, 'createdAt': 1},
    'teams/hum': {'name': 'Eagles', 'raceKey': 'human', 'race': 'Human', 'ownerId': 'own', 'c1': '#1c4480', 'c2': '#f4d35e',
                  'rerolls': 2, 'rerollCost': 50, 'fans': 1, 'apothecary': True, 'captainId': 'p1'},
    'ledger/a': {'teamId': 'hum', 'amount': 1000, 'note': 'Starting treasury', 'date': '2026-12-01', 'at': 1},
    'players/p1': player(1, 'Captain Kai', skills='Block, Dodge, Guard, Pass'),                        # one skill of each colour between p1 and p2
    'players/p2': player(2, 'Mutant Mo', skills='Dirty Player, Claws, Loner (4+)', inj=[{'kind': 'si', 'date': '2026-12-02', 'gp': 0}]),   # misses the next game
    'players/p3': player(3, 'Veteran Vee', sppAdj=40, ev=[{'k': 'td', 'n': 2, 'date': '2026-12-05'}],
                         adv=[{'vt': 'pc', 'skill': 'Tackle', 'spp': 6, 'value': 20}, {'vt': 'sc', 'skill': 'Sure Hands', 'spp': 12, 'value': 40}]),
    'players/p4': player(4, 'Rookie Ro', sppAdj=6),                                                    # can advance: a to-do on the home page
    # three friendlies under way: one in its pre-game and one in its post-game, for the dark bar on their match pages,
    # and one being played, for the Fantasy Tavern look of its live page
    'members/riv': {'name': 'Rival', 'createdAt': 2},
    'teams/orc': {'name': 'Gougers', 'raceKey': 'orc', 'race': 'Orc', 'ownerId': 'riv', 'c1': '#2f6b2f', 'c2': '#111111', 'rerolls': 2, 'rerollCost': 60, 'fans': 1},
    'matches/mpre': {'kind': 'friendly', 'round': 0, 'date': '2026-12-20', 'home': 'hum', 'away': 'orc', 'status': 'scheduled', 'phase': 'pre', 'createdAt': 5},
    'matches/mpost': {'kind': 'friendly', 'round': 0, 'date': '2026-12-21', 'home': 'orc', 'away': 'hum', 'status': 'scheduled', 'phase': 'post',
                      'pre': {'d3H': 3, 'd3A': 3, 'ffH': 6, 'ffA': 5, 'weather': 'Nice', 'plH': [], 'plA': ['p1']},
                      'live': {'on': False, 'half': 2, 'turnH': 8, 'turnA': 8, 'hs': 1, 'as': 1, 'hcas': 0, 'acas': 0}, 'createdAt': 6},
    'matches/mlive': {'kind': 'friendly', 'round': 0, 'date': '2026-12-22', 'home': 'hum', 'away': 'orc', 'status': 'scheduled', 'phase': 'live',
                      'pre': {'weather': 'Perfect Conditions', 'plH': ['p1', 'p3', 'p4'], 'plA': []},
                      'live': {'on': True, 'half': 1, 'turnH': 1, 'turnA': 0, 'active': 'h', 'hs': 0, 'as': 0, 'hcas': 0, 'acas': 0}, 'createdAt': 7},
}

# every element that is one of the small coloured labels
LABELS = ('.pill, a.skl, .skc, .sk, .sk-cat-pill, .skleg-c, .adv-spp, .tlc, .tp-d, .tp-inj, .ind-petty, .sk-leg, .reschip, .poschip, '
          '.lpick-cost, .posb-c, .h2h-c, .rbadge, .ndiff-k, .mtl-tag, .lv-clk-t')
# labels from match days, head-to-head tables and the rulings page, checked as they are styled inside a card
# (this small league has no page that shows them)
SWATCHES = ('<section class="card" id="swatches"><span class="tp-d pos">+30k</span> <span class="tp-d neg">-20k</span> <span class="tp-inj dead">Dead Dan</span> '
            '<span class="ind-petty good">+30k petty cash</span> <button type="button" class="reschip">Apo ready</button>'
            '<div class="lpick lpick-apo has"><span class="lpick-cost">50k</span></div>'
            '<button type="button" class="btn posb starb"><span class="posb-n">A star</span><span class="posb-c">290k</span></button>'
            '<a class="h2h-c rW" href="#home">2–1</a> <a class="h2h-c rD" href="#home">1–1</a> <a class="h2h-c rL" href="#home">0–2</a> '
            '<span class="rbadge rb-ruling">Ruling</span> <span class="rbadge rb-errata">Errata</span> <span class="rbadge rb-change">Change</span> <span class="rbadge rb-faq">FAQ</span> '
            '<div class="ndiff-row naf"><span class="ndiff-k">NAF Tournament</span></div>'
            '<span class="mtl-tag bad">turnover</span> <span class="mtl-tag good">touchdown</span> '
            '<button type="button" class="btn sm lv-clk run"><span class="lv-clk-t">3:59</span></button> <button type="button" class="btn sm lv-clk warn"><span class="lv-clk-t">0:30</span></button> '
            '<button type="button" class="btn sm lv-clk over"><span class="lv-clk-t">0:00</span></button></section>')

MEASURE = r"""([sel, extra]) => {
  if (extra) document.getElementById('app').insertAdjacentHTML('beforeend', extra);
  const parse = s => {
    let m = /^rgba?\(([^)]+)\)$/.exec(s);
    if (m) { const v = m[1].split(/[\s,\/]+/).map(Number); return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1]; }
    m = /^color\(srgb ([^)]+)\)$/.exec(s);
    if (m) { const v = m[1].split(/[\s\/]+/).map(Number); return [v[0] * 255, v[1] * 255, v[2] * 255, v.length > 3 ? v[3] : 1]; }
    return null;
  };
  const over = (c, b) => [0, 1, 2].map(i => c[i] * c[3] + b[i] * (1 - c[3]));
  const mix = (c, b, o) => [0, 1, 2].map(i => c[i] * o + b[i] * (1 - o));
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  const out = [];
  for (const el of document.querySelectorAll(sel)) {
    // not checked: switched-off choices, used-up chips, and the cards and match rows of players who can't play, which are greyed out on purpose
    if (!el.getClientRects().length || el.closest('[disabled], .lpick.off, .reschip.used, .pcard.out, .plr.off, dialog')) continue;
    if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;   // no text of its own
    const chain = []; for (let n = el; n; n = n.parentElement) chain.unshift(n);
    // what is painted behind the text: every background from the page down to the label, one on top of the other.
    // A gradient gives one candidate per colour in it, and the worst one counts.
    let curs = [[255, 255, 255]], sure = true, host = null; const groups = [];
    for (const n of chain) {
      const cs = getComputedStyle(n), o = parseFloat(cs.opacity), bg = parse(cs.backgroundColor), img = cs.backgroundImage;
      if (o < 1) groups.push([curs[0].slice(), o]);
      if (bg && bg[3] > 0) { curs = curs.map(c => over(bg, c)); if (bg[3] === 1) { sure = true; if (n !== el) host = n; } }
      if (img !== 'none') {
        const stops = /url\(/.test(img) ? [] : (img.match(/rgba?\([^)]+\)|color\(srgb [^)]+\)/g) || []).map(parse).filter(Boolean);
        if (stops.length) curs = curs.flatMap(c => stops.map(st => over(st, c))).slice(0, 16); else sure = false;   // a picture: can't tell what is behind
      }
    }
    const cs = getComputedStyle(el), col = parse(cs.color); if (!col) continue;
    let ratio = Infinity, bg, fg;
    for (const cur of curs) {
      let cb = cur, cf = over(col, cur);
      for (const [backdrop, o] of [...groups].reverse()) { cb = mix(cb, backdrop, o); cf = mix(cf, backdrop, o); }
      const a = lum(cf), b = lum(cb), r = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      if (r < ratio) { ratio = r; bg = cb; fg = cf; }
    }
    const px = parseFloat(cs.fontSize), big = px >= 24 || (px >= 18.66 && parseInt(cs.fontWeight) >= 700);
    out.push({ kind: el.tagName.toLowerCase() + '.' + [...el.classList].join('.') + (el.dataset.cat ? '[' + el.dataset.cat + ']' : ''), text: el.textContent.trim().slice(0, 24),
               ratio: Math.round(ratio * 100) / 100, need: big ? 3 : 4.5, fg: hex(fg), bg: hex(bg), sure, raw: cs.color,
               on: el.closest('.livebar') ? 'dark bar' : el.closest('.capbar') ? 'captain bar' : host === document.documentElement ? 'page' : 'card' });   // card: any solid panel
  }
  return out;
}"""

# kinds that have to be found (pattern for the kind, and where it sits if that matters), so the check can't pass by finding nothing
MUST = [(r'pill\.gold', 'captain bar'), (r'pill\.gold', 'card'), (r'pill\.gold', 'dark bar'), (r'pill\.grn', 'card'), (r'pill\.grn', 'page'), (r'pill\.red', 'card'),
        *[(rf'a\.skl\.sk-badge\[{c}\]', 'card') for c in 'GASPMDT'], *[(rf'sk-cat-pill\[{c}\]', None) for c in 'GASPMDT'],
        (r'skleg-c\[P\]', 'card'), (r'skleg-c\[A\]', 'card'), (r'^a\.skl$', 'card'), (r'sk\.skl-chip', None), (r'adv-spp', 'card'), (r'tlc\.spp', None),
        (r'sk-leg\.sk-p', 'card'), (r'sk-leg\.sk-s', 'card'), (r'poschip\.hire\.none', None),
        (r'tp-d\.pos', None), (r'tp-d\.neg', None), (r'tp-inj\.dead', None), (r'ind-petty\.good', None), (r'reschip', None), (r'lpick-cost', None), (r'posb-c', None),
        (r'h2h-c\.rW', None), (r'h2h-c\.rD', None), (r'h2h-c\.rL', None), (r'rb-ruling', None), (r'rb-errata', None), (r'rb-change', None), (r'rb-faq', None),
        (r'ndiff-k', None), (r'mtl-tag\.bad', None), (r'mtl-tag\.good', None), (r'lv-clk-t', None)]

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 1280, 'height': 900})
    ctx.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx.add_init_script(path=REPO + '/tests/mock.js')
    ctx.add_init_script('window.__seed=' + json.dumps({'store': seed, 'uid': 'own', 'owner': True}))
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.on('console', lambda m: errors.append('console: ' + m.text) if (m.type == 'error' and 'ERR_FAILED' not in m.text) or 'FSCHECK' in m.text else None)

    def scan(theme, width):
        page.set_viewport_size({'width': width, 'height': 900})
        found = []
        for h in ['home', 'team-hum', 'roster-hum', 'player-p1', 'player-p3', 'skills', 'coach-own', 'match-mpre', 'match-mpost']:   # the swatches are added to the team page
            page.goto(PAGE + '#' + h)
            page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')
            page.evaluate(f'document.documentElement.dataset.theme="{theme}"'); page.wait_for_timeout(350)
            got = page.evaluate(MEASURE, [LABELS, SWATCHES if h == 'team-hum' else ''])
            for g in got: g['page'] = h
            found += got
            if h in ('team-hum', 'player-p3', 'coach-own', 'match-mpre'): page.screenshot(path=OUT + f'/run92-{h}-{theme}-{width}.png')
        return found

    # ---------- light mode: every label reads at 4.5:1 or better, at desktop and phone width
    for width in [1280, 390]:
        found = scan('light', width)
        for kind, on in MUST:
            if not any(re.search(kind, f['kind']) and on in (None, f['on']) and f['sure'] for f in found): bad.append(f'light {width}px: no {kind} label was found' + (f' on a {on}' if on else '') + ', so it was not checked')
        worst = {}
        for f in found:
            k = (f['kind'], f['on'], f['fg'], f['bg'])
            if k not in worst: worst[k] = f
        for f in sorted(worst.values(), key=lambda f: f['ratio']):
            if f['sure'] and f['ratio'] < f['need']: bad.append(f"light {width}px: {f['kind']} {f['text']!r} on a {f['on']} (#{f['page']}) is too pale: {f['ratio']}:1, text {f['fg']} on {f['bg']}")
        checked = [f for f in found if f['sure']]   # a label on top of a picture can't be measured
        print(f'light {width}px: {len(checked)} labels of {len(worst)} kinds checked, lowest contrast {min(f["ratio"] for f in checked)}:1, {len(found) - len(checked)} on a picture skipped')

    # ---------- dark mode keeps its own bright label colours
    found = scan('dark', 1280)
    GOLD, GREEN, RED, PINK = 'rgb(234, 179, 8)', 'rgb(34, 197, 94)', 'rgb(239, 68, 68)', 'rgb(255, 92, 106)'
    DARK = [('pill.gold', GOLD), ('pill.grn', GREEN), ('pill.red', RED), ('a.skl.sk-badge[G]', 'rgb(94, 181, 247)'), ('a.skl.sk-badge[A]', 'rgb(102, 187, 106)'),
            ('a.skl.sk-badge[S]', 'rgb(239, 83, 80)'), ('a.skl.sk-badge[P]', 'rgb(255, 167, 38)'), ('a.skl.sk-badge[M]', 'rgb(199, 116, 232)'),
            ('a.skl.sk-badge[D]', 'rgb(38, 198, 184)'), ('a.skl.sk-badge[T]', 'rgb(159, 178, 188)'), ('adv-spp', 'rgb(242, 198, 65)'), ('tlc.spp', PINK),
            ('tp-d.pos', GREEN), ('tp-d.neg', RED), ('tp-inj.dead', RED), ('ind-petty.good', GREEN), ('reschip', PINK), ('lpick-cost', PINK), ('posb-c', GOLD),
            ('sk-leg.sk-p', 'rgb(59, 158, 255)'), ('sk-leg.sk-s', 'rgb(34, 229, 107)'), ('h2h-c.rW', GREEN), ('h2h-c.rD', GOLD), ('h2h-c.rL', RED),
            ('rb-ruling', PINK), ('rb-errata', RED), ('rb-change', GOLD), ('rb-faq', 'rgb(138, 182, 255)'), ('ndiff-k', PINK), ('mtl-tag.bad', RED), ('mtl-tag.good', GREEN),
            ('lv-clk-t|3:59', GREEN), ('lv-clk-t|0:30', 'rgb(253, 224, 71)'), ('lv-clk-t|0:00', RED)]
    for key, want in DARK:
        kind, _, text = key.partition('|')
        got = {f['raw'] for f in found if kind in f['kind'] and (not text or f['text'] == text) and not (kind == 'lpick-cost' and f['text'] != '50k')}
        if got != {want}: bad.append(f'dark: {key} text should stay {want}, it is {sorted(got)}')

    # ---------- the Fantasy Tavern look of the live match has a dark wooden top bar whatever the theme:
    # the role label on it keeps its bright colour when Light is picked
    page.set_viewport_size({'width': 1600, 'height': 900})
    page.evaluate("localStorage.setItem('bb.lvskin', 'fantasy')")
    page.goto(PAGE + '#live-mlive')
    page.wait_for_function('document.documentElement.dataset.lvskin === "fantasy"')
    page.evaluate('document.documentElement.dataset.theme="light"'); page.wait_for_timeout(350)
    role = page.locator('header.top .chip .pill')
    if role.count() != 1 or not role.is_visible() or role.inner_text() != 'Admin': bad.append('fantasy look: no Admin label was found in the top bar, so it was not checked')
    else:
        got = role.evaluate('e => getComputedStyle(e).color')
        if got != GREEN: bad.append(f'fantasy look, Light theme: the Admin label on the dark top bar should stay {GREEN}, it is {got}')
    page.screenshot(path=OUT + '/run92-tavern-light-1600.png')
    b.close()

print('ERRORS', errors)
assert not errors, errors
assert not bad, '\n' + '\n'.join(bad)
print('run92 PASS: the small coloured labels are readable in light mode')
