#!/usr/bin/env python3
"""Blood splatter decorations for the site.

Draws a set of random splatter shapes (SVG), and writes the CSS that places them on
panels, number tiles, the menu bar and the page margins into src/index.html, between
the /* SPLATTERS START */ and /* SPLATTERS END */ markers.

  python3 tools/splatters.py            # redraw them (change SEED for a new set)
  python3 tools/splatters.py --remove   # take every splatter off the site

Standard library only. Shapes are random but repeatable (fixed seeds).
"""
import math, random, re, sys, os

SEED = 1994
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, 'src', 'index.html')
START, END = '/* SPLATTERS START', '/* SPLATTERS END */'
LIGHT = ('#7a0b10', '.16')   # colour, opacity on the light theme
DARK = ('#d42330', '.22')    # ...and on the dark theme

# ---------- shape helpers (drawn in a 400 x 400 box, integer coordinates) ----------
def f(v): return str(int(round(v)))
def blob(pts):   # smooth closed curve through the points, always drawn clockwise so overlapping pieces don't cut holes in each other
    if sum(pts[i - 1][0] * pts[i][1] - pts[i][0] * pts[i - 1][1] for i in range(len(pts))) < 0: pts = pts[::-1]
    n = len(pts); d = f"M{f(pts[0][0])} {f(pts[0][1])}"
    for i in range(n):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6); c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        d += f"C{f(c1[0])} {f(c1[1])} {f(c2[0])} {f(c2[1])} {f(p2[0])} {f(p2[1])}"
    return d + 'Z'
def dot(x, y, r):
    r = max(1, round(r)); return f"M{f(x - r)} {f(y)}a{r} {r} 0 1 1 {2 * r} 0a{r} {r} 0 1 1 {-2 * r} 0Z"
def drop(x, y, r, ang, tail):   # a droplet with a pointed tail pointing back along its flight: two tangent lines and an arc
    r = max(1, r); tail = max(tail, r * 1.3)
    tx, ty = x - tail * math.cos(ang), y - tail * math.sin(ang)
    a = math.acos(min(1, r / tail))            # angle from the centre->tail line to the tangent points
    b = ang + math.pi                          # direction from centre to tail
    p1 = (x + r * math.cos(b + a), y + r * math.sin(b + a)); p2 = (x + r * math.cos(b - a), y + r * math.sin(b - a))
    rr = max(1, round(r))
    return f"M{f(tx)} {f(ty)}L{f(p1[0])} {f(p1[1])}A{rr} {rr} 0 1 1 {f(p2[0])} {f(p2[1])}Z"
def body(rnd, cx, cy, R, spikes, wob=.1, stretch=1.0, ang=0.0):   # the main splash with ragged spikes
    N = 72; sa = [rnd.uniform(0, 2 * math.pi) for _ in range(spikes)]
    sl = [rnd.choice([rnd.uniform(.1, .4)] * 3 + [rnd.uniform(.5, 1.4)]) for _ in sa]; sw = [rnd.uniform(.02, .07) for _ in sa]
    base = [rnd.uniform(-wob, wob) for _ in range(9)]; pts = []
    for i in range(N):
        t = 2 * math.pi * i / N
        r = R * (1 + sum(base[k] * math.sin((k + 2) * t + k * 1.7) for k in range(9)))
        for a, l, w in zip(sa, sl, sw):
            dd = math.atan2(math.sin(t - a), math.cos(t - a)); r += R * l * math.exp(-(dd / w) ** 2)
        x, y = r * math.cos(t) * stretch, r * math.sin(t)
        pts.append((cx + x * math.cos(ang) - y * math.sin(ang), cy + x * math.sin(ang) + y * math.cos(ang)))
    tips = [(cx + R * (1 + l) * math.cos(a) * 1.0, cy + R * (1 + l) * math.sin(a)) for a, l in zip(sa, sl)]
    return blob(pts), list(zip(sa, sl, tips))

# ---------- the kinds of splatter ----------
def burst(rnd, R=None):   # a big hit: blob, spikes, droplets flung out
    R = R or rnd.uniform(26, 46); cx, cy = 200 + rnd.uniform(-20, 20), 200 + rnd.uniform(-20, 20)
    d, tips = body(rnd, cx, cy, R, rnd.randint(12, 26), stretch=rnd.uniform(.8, 1.3), ang=rnd.uniform(0, 3.14))
    for a, l, (tx, ty) in tips:
        if rnd.random() < .6: dist = R * (1 + l) + rnd.uniform(6, 30); d += drop(cx + dist * math.cos(a), cy + dist * math.sin(a), rnd.uniform(2, 7), a, rnd.uniform(6, 18))
    for _ in range(rnd.randint(15, 45)):
        a = rnd.uniform(0, 2 * math.pi); dist = R * rnd.uniform(1.2, 4); r = rnd.uniform(.8, 6) * (1.5 - dist / (4 * R))
        d += drop(cx + dist * math.cos(a), cy + dist * math.sin(a), max(1, r), a, r * rnd.uniform(1, 3)) if rnd.random() < .4 else dot(cx + dist * math.cos(a), cy + dist * math.sin(a), max(.8, r))
    return d
def spray(rnd):   # a directional spray: drops in a cone, bigger near the source
    a0 = rnd.uniform(0, 2 * math.pi); sx, sy = 200 - 120 * math.cos(a0), 200 - 120 * math.sin(a0); d = ''
    d0, _ = body(rnd, sx, sy, rnd.uniform(10, 18), rnd.randint(5, 10), stretch=1.6, ang=a0); d += d0
    for _ in range(rnd.randint(40, 80)):
        a = a0 + rnd.gauss(0, .32); dist = rnd.uniform(20, 280) ** 1.0; r = max(1, rnd.uniform(1, 9) * (1 - dist / 320))
        d += drop(sx + dist * math.cos(a), sy + dist * math.sin(a), r, a, r * rnd.uniform(1.5, 5))
    return d
def castoff(rnd):   # swung weapon: a curved line of drops getting smaller
    cx, cy = 200 + rnd.uniform(-60, 60), 200 + rnd.uniform(-60, 60); R = rnd.uniform(110, 190); a0 = rnd.uniform(0, 2 * math.pi); sweep = rnd.uniform(1, 2) * rnd.choice([-1, 1]); d = ''
    n = rnd.randint(14, 26)
    for i in range(n):
        t = i / n; a = a0 + sweep * t; x, y = cx + R * math.cos(a), cy + R * math.sin(a)
        r = max(1, (1 - t) * rnd.uniform(4, 10) + rnd.uniform(-1, 1)); fa = a + math.copysign(math.pi / 2, sweep)
        d += drop(x + rnd.uniform(-4, 4), y + rnd.uniform(-4, 4), r, fa, r * rnd.uniform(2, 4))
    return d
def drips(rnd):   # a splash that ran down
    cx, cy = 200 + rnd.uniform(-30, 30), 120 + rnd.uniform(-20, 20); R = rnd.uniform(26, 40)
    d, _ = body(rnd, cx, cy, R, rnd.randint(8, 16), stretch=rnd.uniform(1.1, 1.6))
    for _ in range(rnd.randint(1, 4)):
        x = cx + rnd.uniform(-R, R); L = rnd.uniform(60, 220); w = rnd.uniform(2.5, 6)
        pts = [(x - w, cy)] + [(x - w * (1 - i / 10 * .5) + rnd.uniform(-.8, .8), cy + L * i / 10) for i in range(1, 11)]
        pts += [(x + w * .9, cy + L * (1 - i / 10)) for i in range(0, 11)]
        d += blob(pts) + dot(x, cy + L + w * .4, w * 1.35)
    for _ in range(rnd.randint(6, 18)):
        a = rnd.uniform(0, 2 * math.pi); dist = R * rnd.uniform(1.3, 2.8); d += dot(cx + dist * math.cos(a), cy + dist * math.sin(a), rnd.uniform(1, 4))
    return d
def mist(rnd):   # a fine, uneven speckle
    d = ''; cx, cy = 200, 200
    for _ in range(rnd.randint(70, 140)):
        a = rnd.uniform(0, 2 * math.pi); dist = abs(rnd.gauss(0, 85)); d += dot(cx + dist * math.cos(a) * 1.3, cy + dist * math.sin(a), rnd.choice([1, 1, 1.5, 2, 2.5, 3.5]))
    return d
def smear(rnd):   # a dragged streak
    ang = rnd.uniform(-.6, .6) + rnd.choice([0, math.pi]); d, _ = body(rnd, 200, 200, rnd.uniform(18, 26), rnd.randint(4, 9), wob=.18, stretch=rnd.uniform(3, 4.5), ang=ang)
    for _ in range(rnd.randint(4, 9)):
        o = rnd.uniform(-22, 22); L = rnd.uniform(80, 170); x0, y0 = 200 - L * math.cos(ang) + o * math.sin(ang), 200 - L * math.sin(ang) - o * math.cos(ang)
        d += drop(x0 + 2 * L * math.cos(ang) * rnd.uniform(.5, 1), y0 + 2 * L * math.sin(ang) * rnd.uniform(.5, 1), rnd.uniform(1, 3), ang, rnd.uniform(20, 60))
    return d

KINDS = [('burst', burst), ('spray', spray), ('castoff', castoff), ('drips', drips), ('mist', mist), ('smear', smear),
         ('burst', lambda r: burst(r, r.uniform(18, 24))), ('spray', spray), ('burst', burst)]

def svg(d, col, op): return f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 400'><path fill='{col}' fill-opacity='{op}' d='{d}'/></svg>"
def uri(s): return 'url("data:image/svg+xml,' + s.replace('#', '%23').replace('<', '%3C').replace('>', '%3E') + '")'

def css():
    shapes = [fn(random.Random(SEED * 31 + i)) for i, (_, fn) in enumerate(KINDS)]
    n = len(shapes); names = [f'--sp{i}' for i in range(n)]
    light = ';'.join(f'{names[i]}:{uri(svg(shapes[i], *LIGHT))}' for i in range(n))
    dark = ';'.join(f'{names[i]}-d:{uri(svg(shapes[i], *DARK))}' for i in range(n))
    swap = ';'.join(f'{names[i]}:var({names[i]}-d)' for i in range(n))
    rnd = random.Random(SEED)
    def place(k, size, x, y): return f'var(--sp{k}) {x} {y}/{size}px no-repeat'
    def corner(size):   # mostly inside the panel, a bit cut off at the edge
        side = rnd.choice(['left', 'right']); vert = rnd.choice(['top', 'bottom'])
        return f'{side} {-int(size * rnd.uniform(.08, .3))}px', f'{vert} {-int(size * rnd.uniform(.08, .3))}px'
    def anywhere(size):   # somewhere along the panel, not only in a corner
        return f'{rnd.randint(5, 95)}%', f'{rnd.choice(["top", "bottom"])} {-int(size * rnd.uniform(.1, .35))}px'
    SIZES = [80, 110, 150, 200, 260, 330, 420]
    rules = []
    def look(sizes, counts, nones, k):   # one look: 1-3 splatters as background-image layers (the panel keeps its own colour)
        if k in nones: return 'background-image:none'
        L = []
        for m in range(rnd.choice(counts)):
            size = rnd.choice(sizes); x, y = (corner if m == 0 else anywhere)(size); L.append((rnd.randrange(n), size, x, y))
        return ('background-image:' + ','.join(f'var(--sp{a})' for a, *_ in L) + ';background-repeat:no-repeat;'
                'background-size:' + ','.join(f'{z}px' for _, z, *_ in L) + ';background-position:' + ','.join(f'{x} {y}' for *_, x, y in L))
    # panels, match lists, news cards, notices, the latest-result box: 13 looks, 2 of them plain.
    # The page numbers its panels in order (data-sp, see splatTag() in src/index.html), so neighbours differ.
    for k in range(13):
        rules.append(f':where(.card,.round,.ncard,.note,.big:not(.night))[data-sp="{k}"]{{{look(SIZES, [1, 1, 2, 2, 3], (4, 10), k)}}}')
    # number tiles: smaller, on about half of them
    for k in range(13):
        if k % 2: continue
        rules.append(f'.tile[data-sp="{k}"]{{{look([70, 100, 140, 180], [1], (), k)}}}')
    # the dashed "nothing here" boxes
    rules.append(f'.empty[data-sp="1"],.empty[data-sp="6"],.empty[data-sp="11"]{{{look([220, 300], [1], (), 0)}}}')
    # menu bar: one at each end, different kinds
    rules.append('.top{background-image:var(--sp1),var(--sp4),var(--sp6);background-repeat:no-repeat;background-size:170px,120px,90px;'
                 'background-position:left calc(max(4vw,16px) - 70px) top -60px,right calc(max(4vw,16px) + 40px) bottom -60px,58% top -40px}')
    # the page margins, behind the panels (scrolls with the page)
    rules.append('main{background:var(--sp0) left -150px top 520px/300px no-repeat,var(--sp3) right -110px top 1250px/240px no-repeat,'
                 'var(--sp2) left -120px top 2300px/280px no-repeat,var(--sp8) right -60px top 3200px/180px no-repeat}')
    return (f"{START}: generated by tools/splatters.py. To take every splatter off the site, run `python3 tools/splatters.py --remove`"
            f" (or delete from here to SPLATTERS END). Panels with their own background picture keep it; the page tags panels with data-sp in splatTag(). */\n"
            f":root{{{light};{dark}}}\n"
            f"@media(prefers-color-scheme:dark){{:root:not([data-theme=light]){{{swap}}}}}\n:root[data-theme=dark]{{{swap}}}\n"
            + '\n'.join(rules) + f"\n{END}")

def main():
    s = open(PAGE, encoding='utf-8').read()
    block = '' if '--remove' in sys.argv else css()
    if START in s:
        i = s.index(START); j = s.index(END, i) + len(END)
        if not block and s[j:j + 1] == '\n': j += 1
        s = s[:i] + block + s[j:]
    elif block:
        k = s.index('/* ---------- painted underlines')   # goes in right after the underline rules
        k = s.index('\n', s.index('main h2{', k)) + 1
        s = s[:k] + block + '\n' + s[k:]
    open(PAGE, 'w', encoding='utf-8').write(s)
    if '--preview' in sys.argv:   # tests/out/splatters.html: every shape on light and dark
        shapes = [fn(random.Random(SEED * 31 + i)) for i, (_, fn) in enumerate(KINDS)]
        cells = ''.join(f"<div style='background:{bg};padding:6px'><img width=200 src=\"data:image/svg+xml,{svg(d, col, '.9').replace('#', '%23').replace('<', '%3C').replace('>', '%3E')}\"></div>" for d in shapes for bg, col in (('#fff', LIGHT[0]), ('#0c1310', DARK[0])))
        open(os.path.join(ROOT, 'tests', 'out', 'splatters.html'), 'w').write(f"<body style='margin:0;display:grid;grid-template-columns:repeat(6,212px)'>{cells}</body>")
    print('Splatters', 'removed' if not block else f'written ({len(block) // 1024} KB of CSS)')

if __name__ == '__main__':
    main()
