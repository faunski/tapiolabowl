/* ---------- 32×32 16-Bit Pixel-Art Unit Portraits for every Blood Bowl positional.
   Original retro tactical-RPG pixel art drawn for Tapiola Blood Bowl:
   - True 32×32 integer pixel grid compiled to crisp RLE SVG paths (shape-rendering="crispEdges")
   - 5-tone hue-shifted pixel ramps (warm parchment highlights -> cool deep-indigo shadows)
   - Directional top-left key lighting + Bayer 2×2 ordered dithering + selective 1px silhouette outlines
   - Race-matched atmospheric portrait backdrops & beveled metallic unit frames
   - 55 bespoke feature-focused portraits for special units, secret weapons, monsters & iconic stars ---------- */
const _PI32 = (() => {
  const BAYER = [[0, 2], [3, 1]];
  const WARM = [255, 244, 206], COOL = [14, 10, 26];

  function hexRgb(h) {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbHex(r, g, b) {
    const cl = v => Math.max(0, Math.min(255, Math.round(v)));
    return '#' + ((1 << 24) | (cl(r) << 16) | (cl(g) << 8) | cl(b)).toString(16).slice(1);
  }
  function mix(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }
  const _RAMP_CACHE = Object.create(null);
  function ramp(hex) {
    if (_RAMP_CACHE[hex]) return _RAMP_CACHE[hex];
    const c = hexRgb(hex);
    return (_RAMP_CACHE[hex] = [
      rgbHex(...mix(c, WARM, 0.50)),
      rgbHex(...mix(c, WARM, 0.22)),
      hex,
      rgbHex(...mix(c, COOL, 0.38)),
      rgbHex(...mix(c, COOL, 0.68))
    ]);
  }

  // Shared dark-fantasy material ramps
  const M = {
    iron:     ramp('#6a778a'),
    darkIron: ramp('#3d4656'),
    silver:   ramp('#b8c4d4'),
    gold:     ramp('#d49b24'),
    bronze:   ramp('#9c6632'),
    wood:     ramp('#7d4e2a'),
    leather:  ramp('#8c491f'),
    bone:     ramp('#dfd5bc'),
    crimson:  ramp('#b82824'),
    darkRed:  ramp('#6e141c'),
    flame:    ramp('#f97316'),
    gob:      ramp('#628f32'),
    snot:     ramp('#78ad38'),
    orc:      ramp('#47782c'),
    troll:    ramp('#548776'),
    teal:     ramp('#1f7a6c'),
    spec:     ramp('#2e7d87'),
    blade:    ramp('#8ff0e4'),
    warp:     ramp('#84cc16'),
    plague:   ramp('#657a30'),
    purple:   ramp('#4b3582'),
    blue:     ramp('#2b569e'),
    wolf:     ramp('#6d7686'),
    snow:     ramp('#cfdbe6'),
    ice:      ramp('#38bdf8'),
    fur:      ramp('#6e452b'),
    fox:      ramp('#d96827'),
    skin:     ramp('#d9a378'),
    pale:     ramp('#dcd2de'),
    shadow:   ramp('#181424'),
    black:    ramp('#24202e'),
    green:    ramp('#2d6e2e'),
    orange:   ramp('#e05a19')
  };

  // Race-matched atmospheric portrait backdrop palettes: [topBg, botBg, rimGlow, frameHex]
  const THEME = {
    human:    ['#152038','#0b101d','#2b62b8','#3c5682'],
    bret:     ['#162240','#0b1120','#3a6cc9','#59709e'],
    imp:      ['#2b1426','#120a14','#9e2c6b','#7d476c'],
    dwarf:    ['#261e16','#120e0c','#c27324','#7d603c'],
    cdwarf:   ['#2e1312','#12090c','#c93d18','#853c28'],
    chaos:    ['#2b1014','#12080c','#a81d24','#7a2c2e'],
    khorne:   ['#330e12','#14070a','#cc2222','#8c2828'],
    reneg:    ['#1f1533','#0d0a17','#7c3aed','#594385'],
    orc:      ['#1a2416','#0c120b','#4f8528','#4d633c'],
    blkorc:   ['#1e2126','#0d0f12','#5c6b7a','#525c6b'],
    goblin:   ['#192414','#0b120a','#689928','#4c6632'],
    ngob:     ['#141933','#0a0d1c','#4658b8','#455085'],
    snot:     ['#261914','#120c0a','#b85424','#754832'],
    skaven:   ['#1a2118','#0c100c','#6ea824','#54693b'],
    darkelf:  ['#1f1330','#0d0917','#8536bd','#5c3f80'],
    highelf:  ['#132240','#091124','#d49e2a','#6b7a9e'],
    elven:    ['#12243b','#091221','#2484c7','#3c6d99'],
    woodelf:  ['#122618','#09140d','#2e8c3c','#3f6e49'],
    gnome:    ['#152617','#0b140d','#529932','#496e42'],
    halfling: ['#261d13','#120e0a','#bd7422','#7a5b38'],
    lizard:   ['#0e2624','#071414','#1c8c78','#35736a'],
    slann:    ['#0e242b','#071217','#2294a8','#356c7a'],
    undead:   ['#162026','#0a1014','#2a7c87','#456169'],
    tomb:     ['#261e12','#120e09','#c79524','#856b35'],
    vamp:     ['#2b0e18','#12070c','#a81c38','#782b3f'],
    norse:    ['#132133','#09111c','#388cc7','#486d8a'],
    nurgle:   ['#1d2412','#0d1209','#739924','#566634'],
    ogre:     ['#261a12','#120c09','#b56526','#755136']
  };

  class Px {
    constructor(themeKey = 'human') {
      this.bg = Array.from({ length: 32 }, () => Array(32).fill('#121622'));
      this.fg = Array.from({ length: 32 }, () => Array(32).fill(null));
      this.vfx = Array.from({ length: 32 }, () => Array(32).fill(null));
      const th = THEME[themeKey] || THEME.human;
      this.frame = th[3];
      this.rim = th[2];
      this.backdrop(th[0], th[1], th[2]);
    }
    backdrop(topHex, botHex, glowHex, gx = 16, gy = 14, gr = 14) {
      const t = hexRgb(topHex), b = hexRgb(botHex), g = glowHex ? hexRgb(glowHex) : null;
      for (let y = 1; y < 31; y++) {
        for (let x = 1; x < 31; x++) {
          const f = (y - 1) / 29;
          const d = (BAYER[y & 1][x & 1] - 1.5) * 0.08;
          let col = mix(t, b, Math.max(0, Math.min(1, Math.round((f + d) * 4) / 4)));
          if (g) {
            const dist = Math.hypot(x - gx, y - gy) / gr;
            if (dist < 1) {
              const q = Math.max(0, Math.min(1, Math.round(((1 - dist) * 0.36 + d * 0.45) * 3) / 3));
              col = mix(col, g, q);
            }
          }
          this.bg[y][x] = rgbHex(...col);
        }
      }
    }
    set(x, y, col, layer = 'fg') {
      x = Math.round(x); y = Math.round(y);
      if (x < 1 || x > 30 || y < 1 || y > 30) return;
      this[layer][y][x] = col;
    }
    rect(x, y, w, h, col, layer = 'fg') {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, col, layer);
    }
    oval(cx, cy, rx, ry, r5, rim = null) {
      const x0 = Math.max(1, Math.floor(cx - rx - 1)), x1 = Math.min(30, Math.ceil(cx + rx + 1));
      const y0 = Math.max(1, Math.floor(cy - ry - 1)), y1 = Math.min(30, Math.ceil(cy + ry + 1));
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const nx = (x - cx) / rx, ny = (y - cy) / ry;
          const d2 = nx * nx + ny * ny;
          if (d2 > 1.0) continue;
          const nz = Math.sqrt(Math.max(0, 1 - d2));
          const lum = -0.56 * nx - 0.64 * ny + 0.52 * nz + (BAYER[y & 1][x & 1] - 1.5) * 0.095;
          const idx = lum > 0.72 ? 0 : lum > 0.40 ? 1 : lum > 0.06 ? 2 : lum > -0.26 ? 3 : 4;
          if (rim && d2 > 0.74 && (nx * 0.7 + ny * 0.25) > 0.48) this.fg[y][x] = rim;
          else this.fg[y][x] = r5[idx];
        }
      }
    }
    poly(pts, r5, light = [-0.58, -0.72], bias = 0.14) {
      let minX = 31, maxX = 0, minY = 31, maxY = 0;
      for (let i = 0; i < pts.length; i++) {
        const px = pts[i][0], py = pts[i][1];
        if (px < minX) minX = px; if (px > maxX) maxX = px;
        if (py < minY) minY = py; if (py > maxY) maxY = py;
      }
      const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
      const rw = Math.max(1, (maxX - minX) / 2), rh = Math.max(1, (maxY - minY) / 2);
      for (let y = Math.max(1, Math.floor(minY)); y <= Math.min(30, Math.ceil(maxY)); y++) {
        for (let x = Math.max(1, Math.floor(minX)); x <= Math.min(30, Math.ceil(maxX)); x++) {
          let inside = false;
          for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
            const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
            if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
          }
          if (!inside) continue;
          const nx = (x - cx) / rw, ny = (y - cy) / rh;
          const lum = light[0] * nx * 0.52 + light[1] * ny * 0.52 + bias + (BAYER[y & 1][x & 1] - 1.5) * 0.085;
          const idx = lum > 0.54 ? 0 : lum > 0.24 ? 1 : lum > -0.08 ? 2 : lum > -0.38 ? 3 : 4;
          this.fg[y][x] = r5[idx];
        }
      }
    }
    line(x0, y0, x1, y1, col, w = 1, layer = 'fg') {
      x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
      const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
      const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let err = dx - dy;
      while (true) {
        if (w <= 1) this.set(x0, y0, col, layer);
        else for (let oy = 0; oy < w; oy++) for (let ox = 0; ox < w; ox++) this.set(x0 + ox, y0 + oy, col, layer);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 > -dy) { err -= dy; x0 += sx; }
        if (e2 < dx) { err += dx; y0 += sy; }
      }
    }
    // Curved quadratic bezier stroke with tapering radius (ideal for horns, scythes, tails, tongues!)
    curve(x0, y0, cx, cy, x1, y1, r5, rad0 = 2.0, rad1 = 0.6, layer = 'fg') {
      const steps = 22;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps, mt = 1 - t;
        const x = mt * mt * x0 + 2 * mt * t * cx + t * t * x1;
        const y = mt * mt * y0 + 2 * mt * t * cy + t * t * y1;
        const r = rad0 + (rad1 - rad0) * t;
        if (r <= 0.85) {
          this.set(x, y, r5[t > 0.65 ? 0 : 1], layer);
        } else {
          const ri = Math.ceil(r);
          for (let oy = -ri; oy <= ri; oy++) {
            for (let ox = -ri; ox <= ri; ox++) {
              if (ox * ox + oy * oy <= r * r + 0.15) {
                const idx = (ox + oy) < -0.4 ? 0 : (ox + oy) < 0.5 ? 1 : (ox + oy) < 1.3 ? 2 : 3;
                this.set(x + ox, y + oy, r5[idx], layer);
              }
            }
          }
        }
      }
    }
    // Compile 32×32 pixel buffer -> minimal RLE SVG paths + 1px dark silhouette sel-out + beveled frame
    compile() {
      const out = Array.from({ length: 32 }, (_, y) => this.bg[y].slice());
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (let y = 1; y < 31; y++) {
        for (let x = 1; x < 31; x++) {
          if (this.fg[y][x]) continue;
          for (let k = 0; k < 4; k++) {
            const ny = y + dirs[k][1], nx = x + dirs[k][0];
            if (ny >= 1 && ny <= 30 && nx >= 1 && nx <= 30 && this.fg[ny][nx]) {
              out[y][x] = '#0b0d14';
              break;
            }
          }
        }
      }
      for (let y = 1; y < 31; y++) {
        for (let x = 1; x < 31; x++) {
          if (this.fg[y][x]) out[y][x] = this.fg[y][x];
          if (this.vfx[y][x]) out[y][x] = this.vfx[y][x];
        }
      }
      // Crisp 1px beveled dark-fantasy unit portrait frame
      const fc = hexRgb(this.frame);
      const fTop = rgbHex(...mix(fc, WARM, 0.28));
      const fBot = rgbHex(...mix(fc, COOL, 0.52));
      for (let i = 1; i < 31; i++) {
        out[0][i] = fTop; out[i][0] = fTop;
        out[31][i] = fBot; out[i][31] = fBot;
      }
      out[0][0] = null; out[0][31] = null; out[31][0] = null; out[31][31] = null;
      out[1][1] = fTop; out[1][30] = this.frame; out[30][1] = this.frame; out[30][30] = fBot;

      const byColor = Object.create(null);
      for (let y = 0; y < 32; y++) {
        let x = 0;
        while (x < 32) {
          const col = out[y][x];
          if (!col) { x++; continue; }
          let x2 = x + 1;
          while (x2 < 32 && out[y][x2] === col) x2++;
          const w = x2 - x;
          (byColor[col] || (byColor[col] = [])).push(`M${x} ${y}h${w}v1h-${w}z`);
          x = x2;
        }
      }
      let paths = '';
      for (const col in byColor) paths += `<path d="${byColor[col].join('')}" fill="${col}"/>`;
      return paths;
    }
  }

  /* ============================================================================
     SHARED PIXEL-ART PORTRAIT BUILDERS (for clean Blood Bowl role props & busts)
     ============================================================================ */

  // Prominent foreground Blood Bowl football (held on right for Throwers!)
  function drawFootball(c, x = 23, y = 24) {
    c.oval(x, y, 5.2, 3.6, M.leather);
    c.line(x - 2, y, x + 2, y, '#f8fafc', 1);
    c.set(x - 1, y - 1, '#f8fafc'); c.set(x - 1, y + 1, '#f8fafc');
    c.set(x + 1, y - 1, '#f8fafc'); c.set(x + 1, y + 1, '#f8fafc');
  }
  // Prominent foreground heraldic shield (for Blockers / Knights / Bodyguards)
  function drawShield(c, r5, trim, x = 24, y = 24) {
    c.poly([[x - 4, y - 5], [x + 4, y - 5], [x + 4, y + 1], [x, y + 5], [x - 4, y + 1]], r5);
    c.line(x, y - 4, x, y + 4, trim[0], 1);
    c.line(x - 3, y - 1, x + 3, y - 1, trim[1], 1);
  }
  // Prominent speed wind-trails & winged emblem (for Catchers / Runners)
  function drawSpeed(c, col = '#fde047') {
    c.line(2, 13, 6, 13, col, 1, 'vfx');
    c.line(3, 17, 7, 17, col, 1, 'vfx');
    c.line(2, 21, 5, 21, col, 1, 'vfx');
  }
  // Prominent gleaming spiked gauntlet / punch-dagger (for Blitzers)
  function drawBlitzerSpike(c, r5 = M.iron) {
    c.poly([[21, 21], [29, 17], [26, 24], [29, 27], [21, 27]], r5);
    c.line(28, 17, 25, 22, '#ffffff', 1);
  }
  // Curved poisoned/steel dagger
  function drawDagger(c, blade = M.silver, x = 24, y = 20) {
    c.curve(x - 2, y + 6, x + 2, y + 1, x + 5, y - 6, blade, 1.8, 0.5);
    c.line(x - 4, y + 5, x, y + 7, M.gold[1], 1);
    c.line(x - 2, y + 6, x - 4, y + 9, M.wood[2], 1);
  }

  /* ============================================================================
     55 BESPOKE FEATURE-FOCUSED 32×32 PIXEL-ART PORTRAITS
     ============================================================================ */
  const BESPOKE = {
    // 1. FANATIC: Massive spiked cast-iron wrecking ball + taut steel chain + cyclone vortex + spinning goblin hood!
    'Fanatic': () => {
      const c = new Px('ngob');
      c.line(3, 25, 13, 27, '#60a5fa', 1, 'vfx'); c.line(13, 27, 26, 24, '#93c5fd', 1, 'vfx');
      c.line(4, 7, 15, 5, '#60a5fa', 1, 'vfx'); c.line(15, 5, 26, 8, '#3b82f6', 1, 'vfx');
      c.line(2, 18, 9, 21, '#93c5fd', 1, 'vfx');
      c.poly([[11, 6], [4, 16], [5, 25], [14, 25], [15, 15]], M.purple);
      c.poly([[6, 14], [12, 14], [11, 19], [6, 19]], M.shadow);
      c.set(8, 16, '#fef08a', 'vfx'); c.set(11, 16, '#fef08a', 'vfx');
      for (let i = 0; i < 6; i++) {
        const cx = 12 + i * 1.4, cy = 20 - i * 0.9;
        c.set(cx, cy, i % 2 ? M.silver[0] : M.iron[1]);
        c.set(cx, cy + 1, M.darkIron[3]);
      }
      for (const [sx, sy] of [[22, 6], [22, 22], [14, 14], [29, 14], [16, 8], [28, 8], [16, 20], [28, 20]]) {
        c.line(22, 14, sx, sy, M.iron[1], 1);
        c.set(sx, sy, M.silver[0]);
      }
      c.oval(22, 14, 6.2, 6.2, M.darkIron, '#60a5fa');
      c.set(19, 11, M.silver[0]); c.set(20, 10, M.silver[0]); c.set(19, 12, M.iron[1]);
      return c.compile();
    },

    // 2. LOONEY: Huge diagonal roaring toothed steel chainsaw + crimson motor + goggled goblin eyes!
    'Looney': () => {
      const c = new Px('goblin');
      c.backdrop('#261515', '#120a0d', '#99261b', 22, 10, 14);
      c.frame = '#7a3530';
      c.poly([[3, 10], [8, 11], [7, 14]], M.gob);
      c.oval(11, 12, 4.6, 4.3, M.gob);
      c.oval(9, 11, 1.9, 1.9, M.ice); c.oval(13, 11, 1.9, 1.9, M.ice);
      c.set(9, 11, '#0b0d14'); c.set(13, 11, '#0b0d14');
      c.poly([[3, 17], [14, 17], [15, 27], [4, 27]], M.crimson);
      c.rect(5, 19, 6, 2, M.gold[1]); c.rect(5, 22, 6, 1, M.crimson[4]);
      c.poly([[12, 21], [27, 6], [30, 9], [15, 25]], M.silver);
      c.line(14, 21, 27, 8, M.darkIron[3], 1);
      for (let i = 0; i < 6; i++) {
        c.set(14 + i * 2.2, 17 - i * 2.1, M.silver[0]);
        c.set(17 + i * 2.2, 23 - i * 2.1, M.iron[1]);
      }
      for (const [px, py, col] of [[28, 4, '#fef08a'], [30, 6, '#f97316'], [26, 3, '#f97316'], [29, 11, '#fef08a'], [24, 5, '#fef08a']]) c.set(px, py, col, 'vfx');
      return c.compile();
    },

    // 3. BOMMA: Giant glossy cast-iron sphere bomb + blazing fiery fuse spark + grinning goblin below!
    'Bomma': () => {
      const c = new Px('goblin');
      c.backdrop('#2b1610', '#110b0e', '#d97706', 24, 7, 13);
      c.frame = '#8a4b25';
      c.poly([[2, 21], [9, 22], [7, 26]], M.gob); c.poly([[25, 21], [18, 22], [20, 26]], M.gob);
      c.oval(14, 24, 6.2, 5.2, M.gob);
      c.set(11, 23, '#ef4444'); c.set(12, 23, '#fef08a'); c.set(16, 23, '#ef4444'); c.set(17, 23, '#fef08a');
      c.line(11, 26, 17, 26, '#f8fafc', 1);
      c.oval(15, 13, 8.2, 7.8, M.darkIron, '#f97316');
      c.set(11, 9, M.silver[0]); c.set(12, 8, M.silver[0]); c.set(10, 10, M.iron[1]); c.set(11, 10, M.iron[1]);
      c.rect(13, 4, 4, 2, M.iron[2]); c.rect(13, 4, 2, 1, M.silver[0]);
      c.line(17, 4, 21, 3, M.wood[1], 1); c.line(21, 3, 24, 6, M.wood[0], 1);
      c.oval(25, 7, 2.6, 2.6, M.flame);
      for (const [px, py, col] of [[25, 7, '#fef08a'], [24, 7, '#fff'], [25, 4, '#fef08a'], [28, 6, '#fef08a'], [27, 9, '#f97316'], [22, 8, '#fef08a']]) c.set(px, py, col, 'vfx');
      return c.compile();
    },

    // 4. DOOM DIVER: Giant stitched leather bat-glider wings soaring out of twilight clouds + aviator goggles!
    'Doom Diver': () => {
      const c = new Px('elven');
      c.backdrop('#1b2a44', '#0e1626', '#60a5fa', 16, 10, 15);
      c.frame = '#7a5934';
      // Wide bat-wing leather glider spanning edge-to-edge
      c.poly([[2, 11], [9, 7], [16, 12], [23, 7], [30, 11], [27, 24], [21, 21], [16, 24], [11, 21], [5, 24]], M.leather);
      c.line(16, 12, 6, 22, M.wood[4], 1); c.line(16, 12, 26, 22, M.wood[4], 1); c.line(16, 12, 16, 23, M.wood[4], 1);
      // Goblin aviator head + leather cap + big glinting cyan goggles
      c.oval(16, 15, 5.2, 5.0, M.gob);
      c.poly([[11, 13], [12, 9], [20, 9], [21, 13]], M.wood);
      c.oval(13.5, 14, 2.2, 2.0, M.ice); c.oval(18.5, 14, 2.2, 2.0, M.ice);
      c.set(13, 13, '#ffffff'); c.set(18, 13, '#ffffff');
      c.line(14, 18, 18, 18, '#f8fafc', 1);
      // Cloud/wind rush lines
      c.line(3, 5, 8, 5, '#93c5fd', 1, 'vfx'); c.line(24, 5, 29, 5, '#93c5fd', 1, 'vfx');
      return c.compile();
    },

    // 5. POGOER: Heavy coiled steel spring & brass pogo mechanism leaping upward + helmed goblin!
    'Pogoer': () => {
      const c = new Px('goblin');
      // Tall gold pogo shaft & heavy coiled silver spring
      c.rect(15, 12, 3, 17, M.gold[2]); c.rect(15, 12, 1, 17, M.gold[0]);
      c.rect(9, 16, 14, 2, M.gold[1]);
      for (let y = 20; y <= 26; y += 2) {
        c.line(12, y, 20, y + 1, M.silver[0], 1);
        c.line(12, y + 1, 20, y + 1, M.iron[3], 1);
      }
      c.rect(13, 28, 6, 2, M.iron[1]);
      // Spiked-helm goblin grinning at top
      c.poly([[5, 9], [11, 10], [10, 13]], M.gob); c.poly([[27, 9], [21, 10], [22, 13]], M.gob);
      c.oval(16, 10, 5.2, 4.8, M.gob);
      c.poly([[11, 9], [13, 4], [19, 4], [21, 9]], M.gold);
      c.set(14, 10, '#ef4444'); c.set(18, 10, '#ef4444');
      c.line(13, 13, 19, 13, '#f8fafc', 1);
      // Bounce lines
      c.line(7, 27, 10, 29, '#facc15', 1, 'vfx'); c.line(25, 27, 22, 29, '#facc15', 1, 'vfx');
      return c.compile();
    },

    // 6. 'OOLIGAN: Giant blasting brass megaphone + sonic wave arcs + red punk mohawk & scarf!
    "'Ooligan": () => {
      const c = new Px('goblin');
      c.backdrop('#261414', '#120b0d', '#b8321b', 20, 18, 14);
      c.frame = '#7a3b2e';
      // Red punk mohawk + goblin face on left
      c.poly([[11, 3], [15, 4], [14, 10], [10, 10]], M.crimson);
      c.poly([[2, 11], [8, 12], [7, 15]], M.gob);
      c.oval(12, 13, 5.0, 4.8, M.gob);
      c.set(10, 12, '#ef4444'); c.set(14, 12, '#ef4444');
      // Striped crimson/gold hooligan scarf
      c.poly([[5, 20], [18, 20], [19, 29], [4, 29]], M.crimson);
      c.rect(7, 20, 9, 3, M.gold[1]); c.rect(9, 20, 2, 3, M.crimson[2]); c.rect(13, 20, 2, 3, M.crimson[2]);
      // HUGE blasting brass megaphone dominating right!
      c.poly([[14, 19], [27, 11], [28, 26], [14, 23]], M.gold);
      c.poly([[25, 13], [27, 12], [28, 25], [25, 24]], M.darkRed);
      // Loud yellow sonic blast arcs
      c.line(29, 13, 30, 12, '#fef08a', 1, 'vfx');
      c.line(29, 18, 30, 18, '#fef08a', 1, 'vfx');
      c.line(29, 23, 30, 24, '#fef08a', 1, 'vfx');
      return c.compile();
    },

    // 7. CAVE SQUIG: Ferocious horned crimson ball-monster filling portrait with gaping fanged maw!
    'Cave Squig': () => {
      const c = new Px('ngob');
      c.backdrop('#2b1014', '#12080d', '#b82424', 16, 16, 15);
      c.frame = '#7a2c2e';
      // Stubby clawed feet
      c.poly([[8, 24], [6, 29], [11, 29], [12, 25]], M.darkRed);
      c.poly([[24, 24], [26, 29], [21, 29], [20, 25]], M.darkRed);
      // Bone ridge horns on top
      c.poly([[11, 7], [13, 3], [15, 7]], M.gold); c.poly([[17, 7], [19, 3], [21, 7]], M.gold);
      // Huge round crimson Squig body
      c.oval(16, 16, 11.2, 10.2, M.crimson, '#ff6647');
      // Angry recessed yellow eyes
      c.rect(10, 9, 4, 2, '#0b0d14'); c.set(11, 10, '#fef08a', 'vfx'); c.set(12, 10, '#facc15', 'vfx');
      c.rect(18, 9, 4, 2, '#0b0d14'); c.set(19, 10, '#facc15', 'vfx'); c.set(20, 10, '#fef08a', 'vfx');
      // Massive gaping dark jaw lined with sharp white fangs!
      c.oval(16, 19, 8.2, 5.2, M.shadow);
      for (const tx of [10, 13, 16, 19, 22]) {
        c.line(tx, 15, tx, 17, '#ffffff', 1);
        c.set(tx, 18, '#cbd5e1');
      }
      for (const tx of [12, 16, 20]) c.line(tx, 22, tx, 23, '#f8fafc', 1);
      return c.compile();
    },

    // 8. SQUIG HOPPER: Pointed indigo Night Goblin hood riding atop a leaping crimson Cave Squig!
    'Squig Hopper': () => {
      const c = new Px('ngob');
      // Leaping crimson Cave Squig bottom two-thirds
      c.oval(16, 21, 9.2, 7.6, M.crimson, '#f97316');
      c.oval(16, 23, 6.4, 3.6, M.shadow);
      for (const tx of [11, 14, 17, 20]) c.line(tx, 20, tx, 22, '#ffffff', 1);
      c.set(12, 17, '#fef08a', 'vfx'); c.set(20, 17, '#fef08a', 'vfx');
      // Hooded Night Goblin rider perched on top + prodder lance!
      c.line(22, 14, 29, 4, M.gold[1], 1); c.set(29, 4, '#fef08a', 'vfx');
      c.poly([[16, 2], [9, 14], [23, 14]], M.purple);
      c.poly([[12, 10], [20, 10], [19, 14], [13, 14]], M.shadow);
      c.set(14, 12, '#fef08a', 'vfx'); c.set(18, 12, '#fef08a', 'vfx');
      return c.compile();
    },

    // 9. SQUIG HERDER: Hooded Night Goblin wielding a prominent 3-pronged golden squig-prodder!
    'Squig Herder': () => {
      const c = new Px('ngob');
      c.poly([[4, 30], [7, 21], [19, 21], [22, 30]], M.purple);
      c.poly([[13, 4], [5, 16], [7, 22], [19, 22], [21, 16]], M.purple);
      c.oval(13, 16, 4.5, 3.8, M.shadow);
      c.set(11, 16, '#fef08a', 'vfx'); c.set(15, 16, '#fef08a', 'vfx');
      // Prominent 3-pronged golden trident prodder on right!
      c.line(25, 29, 26, 6, M.gold[2], 2);
      c.line(22, 12, 29, 12, M.gold[1], 1);
      c.line(22, 12, 22, 5, M.gold[0], 1);
      c.line(26, 12, 26, 4, M.gold[0], 1);
      c.line(29, 12, 29, 5, M.gold[0], 1);
      return c.compile();
    },

    // 10. SQUIG WRANGLER: Hooded Night Goblin swinging a heavy steel chain & glowing orange snare ring!
    'Squig Wrangler': () => {
      const c = new Px('ngob');
      c.poly([[3, 30], [6, 21], [18, 21], [21, 30]], M.purple);
      c.poly([[12, 4], [4, 16], [6, 22], [18, 22], [20, 16]], M.purple);
      c.oval(12, 16, 4.4, 3.8, M.shadow);
      c.set(10, 16, '#f97316', 'vfx'); c.set(14, 16, '#f97316', 'vfx');
      // Curved steel chain + fiery orange iron capture-snare loop!
      c.curve(18, 23, 25, 21, 27, 13, M.silver, 1.2, 1.0);
      c.oval(25, 9, 4.4, 4.4, M.flame);
      c.oval(25, 9, 2.3, 2.3, M.shadow);
      return c.compile();
    },

    // 11. FUN HOPPA: Grinning wide-eared Snotling bouncing on a bright coiled steel/gold spring!
    'Fun Hoppa': () => {
      const c = new Px('snot');
      c.rect(15, 14, 3, 15, M.gold[2]); c.rect(15, 14, 1, 15, M.gold[0]);
      c.rect(10, 17, 12, 2, M.gold[1]);
      for (let y = 21; y <= 27; y += 2) c.line(12, y, 20, y + 1, M.silver[0], 1);
      c.poly([[3, 8], [11, 10], [9, 14]], M.snot); c.poly([[29, 8], [21, 10], [23, 14]], M.snot);
      c.oval(16, 11, 5.4, 5.0, M.snot);
      c.set(14, 10, '#ef4444'); c.set(18, 10, '#ef4444');
      c.line(13, 13, 19, 13, '#ffffff', 1);
      return c.compile();
    },

    // 12. STILTY RUNNA: Tall towering timber stilts striding high + cheeky Snotling perched at top!
    'Stilty Runna': () => {
      const c = new Px('snot');
      // Towering strapped wooden stilts!
      c.line(12, 14, 8, 29, M.wood[1], 2); c.line(20, 14, 24, 29, M.wood[2], 2);
      c.rect(8, 21, 5, 2, M.gold[1]); c.rect(19, 21, 5, 2, M.gold[1]);
      c.poly([[11, 14], [21, 14], [20, 20], [12, 20]], M.leather);
      c.poly([[4, 7], [11, 9], [10, 12]], M.snot); c.poly([[28, 7], [21, 9], [22, 12]], M.snot);
      c.oval(16, 9, 5.0, 4.6, M.snot);
      c.set(14, 9, '#ef4444'); c.set(18, 9, '#ef4444');
      c.line(13, 11, 19, 11, '#ffffff', 1);
      return c.compile();
    },

    // 13. FUNGUS FLINGA: Giant glowing spotted red toadstool mushroom radiating eerie green spores!
    'Fungus Flinga': () => {
      const c = new Px('snot');
      c.backdrop('#1e2614', '#0d120a', '#84cc16', 16, 12, 15);
      // Giant red-and-white spotted toadstool cap
      c.poly([[14, 11], [20, 11], [19, 19], [15, 19]], M.bone);
      c.oval(17, 9, 9.5, 6.2, M.crimson, '#fef08a');
      c.rect(7, 12, 20, 3, M.crimson[4]);
      c.oval(12, 7, 1.7, 1.5, M.snow); c.oval(18, 6, 1.6, 1.4, M.snow); c.oval(23, 9, 1.7, 1.5, M.snow);
      // Mischievous Snotling below holding the stem
      c.poly([[3, 21], [10, 22], [9, 25]], M.snot); c.poly([[25, 21], [19, 22], [20, 25]], M.snot);
      c.oval(14, 24, 5.2, 4.6, M.snot);
      c.set(12, 23, '#ef4444'); c.set(16, 23, '#ef4444'); c.line(12, 26, 16, 26, '#fff', 1);
      // Glowing green toxic spore pixels
      for (const [px, py] of [[5, 6], [6, 16], [28, 6], [28, 16], [26, 21]]) c.set(px, py, '#bef264', 'vfx');
      return c.compile();
    },

    // 14. PUMP WAGON: Spiky armored timber war-wagon with iron-banded wheels & Snotling crew!
    'Pump Wagon': () => {
      const c = new Px('snot');
      // Snotling driver popping out of wooden battlement
      c.poly([[8, 7], [13, 8], [12, 11]], M.snot); c.poly([[24, 7], [19, 8], [20, 11]], M.snot);
      c.oval(16, 8, 4.2, 3.8, M.snot);
      c.set(14, 8, '#ef4444'); c.set(18, 8, '#ef4444');
      // Slatted armored wooden wagon chassis + protruding steel ram-spikes!
      c.poly([[5, 11], [27, 11], [25, 22], [7, 22]], M.wood);
      c.line(11, 11, 11, 22, M.wood[4], 1); c.line(16, 11, 16, 22, M.wood[4], 1); c.line(21, 11, 21, 22, M.wood[4], 1);
      c.rect(5, 15, 22, 2, M.darkIron[2]);
      c.poly([[2, 16], [6, 14], [6, 18]], M.silver); c.poly([[30, 16], [26, 14], [26, 18]], M.silver);
      // Heavy iron-rimmed spoked wheels
      c.oval(9, 24, 4.8, 4.8, M.darkIron); c.oval(9, 24, 1.8, 1.8, M.gold);
      c.oval(23, 24, 4.8, 4.8, M.darkIron); c.oval(23, 24, 1.8, 1.8, M.gold);
      return c.compile();
    },

    // 15. DEATHROLLER: Heavy 3/4 armored Dwarven iron steamroller + massive spiked drum + exhaust!
    'Deathroller': () => {
      const c = new Px('dwarf');
      c.oval(24, 4, 3.2, 2.2, M.silver); c.oval(27, 6, 2.0, 1.6, M.iron);
      c.poly([[20, 6], [24, 6], [24, 14], [20, 14]], M.darkIron);
      c.poly([[5, 12], [25, 12], [27, 20], [4, 20]], M.gold);
      c.rect(7, 14, 16, 1, M.gold[4]);
      c.oval(13, 10, 3.2, 3.2, M.blue); c.rect(11, 10, 5, 2, M.skin[1]); c.poly([[10, 12], [16, 12], [15, 15], [11, 15]], M.wood);
      c.poly([[3, 19], [28, 19], [29, 27], [2, 27]], M.iron);
      for (let x = 6; x <= 25; x += 4) {
        c.line(x, 20, x, 27, M.darkIron[4], 1);
        c.set(x + 1, 21, M.silver[0]); c.set(x + 1, 25, M.silver[0]);
      }
      c.set(2, 23, M.silver[0]); c.set(29, 23, M.silver[0]);
      return c.compile();
    },

    // 16. BULL CENTAUR: Powerful close-up armored Chaos Dwarf bull-chest + sweeping horns + tall Babylonian helm!
    'Bull Centaur': () => {
      const c = new Px('cdwarf');
      // Muscular armored bull torso & charging chest at bottom
      c.poly([[4, 21], [27, 20], [30, 29], [2, 29]], M.fur);
      c.poly([[7, 20], [26, 20], [28, 26], [6, 26]], M.crimson);
      c.line(8, 23, 25, 23, M.gold[0], 1);
      // Colossal curved ivory bull horns sweeping wide!
      c.curve(11, 10, 4, 9, 2, 3, M.bone, 2.2, 0.7);
      c.curve(19, 10, 26, 9, 28, 3, M.bone, 2.2, 0.7);
      // Tall Babylonian Chaos Dwarf iron-and-gold helm + glowing furnace eyes + braided beard
      c.poly([[10, 2], [20, 2], [21, 11], [9, 11]], M.crimson);
      c.line(10, 5, 20, 5, M.gold[0], 1); c.line(10, 8, 20, 8, M.gold[1], 1);
      c.rect(11, 11, 8, 4, M.skin[2]);
      c.set(13, 12, '#ff6b2b', 'vfx'); c.set(17, 12, '#ff6b2b', 'vfx');
      c.poly([[10, 14], [20, 14], [18, 23], [12, 23]], M.black);
      c.line(13, 16, 13, 21, M.gold[0], 1); c.line(17, 16, 17, 21, M.gold[0], 1);
      return c.compile();
    },

    // 17. OGRE RUNT PUNTER: Huge iron-cleated Ogre punting boot kicking a terrified Gnoblar skyward!
    'Ogre Runt Punter': () => {
      const c = new Px('ogre');
      c.poly([[2, 13], [10, 10], [14, 22], [6, 25]], M.wood);
      c.poly([[5, 22], [18, 17], [23, 20], [21, 25], [8, 29]], M.iron);
      c.poly([[16, 18], [22, 19], [21, 24], [16, 25]], M.darkIron);
      c.set(23, 19, M.silver[0]); c.set(24, 18, M.silver[0]);
      c.set(12, 28, M.silver[0]); c.set(17, 26, M.silver[0]);
      c.line(19, 15, 22, 11, '#facc15', 1, 'vfx'); c.set(21, 14, '#f97316', 'vfx'); c.set(18, 13, '#fef08a', 'vfx');
      c.poly([[17, 7], [22, 8], [21, 10]], M.gob); c.poly([[30, 7], [26, 8], [27, 10]], M.gob);
      c.oval(24, 8, 3.5, 3.3, M.gob);
      c.set(23, 7, '#ffffff'); c.set(25, 7, '#ffffff'); c.set(24, 9, '#0b0d14');
      return c.compile();
    },

    // 18. OGRE: Hulking tusked Ogre brute + iconic circular riveted iron belly gutplate!
    'Ogre': () => {
      const c = new Px('ogre');
      c.poly([[2, 30], [5, 19], [27, 19], [30, 30]], M.fur);
      // Iconic Blood Bowl Ogre circular riveted iron gutplate!
      c.oval(16, 26, 6.2, 4.8, M.iron);
      c.oval(16, 26, 2.5, 2.0, M.silver);
      // Massive bull-necked Ogre head with heavy brow & jutting underbite tusks
      c.oval(16, 13, 8.2, 7.2, M.skin);
      c.line(10, 10, 14, 11, '#0b0d14', 1); c.line(22, 10, 18, 11, '#0b0d14', 1);
      c.set(12, 12, '#0b0d14'); c.set(20, 12, '#0b0d14');
      c.line(11, 17, 21, 17, '#0b0d14', 1);
      c.poly([[12, 17], [13, 14], [14, 17]], M.bone); c.poly([[18, 17], [19, 14], [20, 17]], M.bone);
      return c.compile();
    },

    // 19. OGRE BLOCKER: Iron-helmed Ogre juggernaut + gleaming gilded brass gutplate!
    'Ogre Blocker': () => {
      const c = new Px('ogre');
      c.poly([[2, 30], [5, 19], [27, 19], [30, 30]], M.leather);
      c.oval(16, 26, 6.2, 4.8, M.gold);
      c.oval(16, 26, 2.4, 2.0, M.bone);
      c.oval(16, 14, 8.0, 6.8, M.skin);
      // Heavy riveted iron skull-helm with brass crest
      c.oval(16, 9, 8.2, 5.0, M.darkIron);
      c.rect(15, 3, 2, 7, M.gold[0]);
      c.rect(10, 11, 12, 4, M.skin[2]);
      c.set(12, 12, '#0b0d14'); c.set(20, 12, '#0b0d14');
      c.line(11, 17, 21, 17, '#0b0d14', 1);
      c.poly([[12, 17], [13, 14], [14, 17]], M.bone); c.poly([[18, 17], [19, 14], [20, 17]], M.bone);
      return c.compile();
    },

    // 20. TROLL: Lumpy warty moss-green Warhammer Troll + huge drooping hooked nose & fang grin!
    'Troll': () => {
      const c = new Px('orc');
      c.poly([[2, 30], [5, 19], [27, 19], [30, 30]], M.troll);
      c.poly([[2, 12], [9, 11], [8, 16]], M.troll); c.poly([[30, 12], [23, 11], [24, 16]], M.troll);
      c.oval(16, 13, 8.2, 7.6, M.troll);
      c.set(11, 8, M.warp[1]); c.set(21, 9, M.warp[2]); // warts
      c.rect(10, 10, 3, 2, '#0b0d14'); c.set(11, 11, '#facc15', 'vfx');
      c.rect(19, 10, 3, 2, '#0b0d14'); c.set(20, 11, '#facc15', 'vfx');
      // Huge bulbous drooping Troll nose!
      c.oval(16, 15, 2.8, 3.2, ramp('#6aa38f'));
      c.line(10, 19, 22, 19, '#0b0d14', 1);
      c.poly([[11, 19], [12, 16], [13, 19]], M.bone); c.poly([[19, 19], [20, 16], [21, 19]], M.bone);
      return c.compile();
    },

    // 21. TRAINED TROLL: Warty Troll strapped into heavy riveted iron brow-band & training collar!
    'Trained Troll': () => {
      const c = new Px('blkorc');
      c.poly([[2, 30], [5, 19], [27, 19], [30, 30]], M.troll);
      // Heavy bolted steel training collar
      c.poly([[7, 21], [25, 21], [24, 26], [8, 26]], M.darkIron);
      c.set(10, 23, M.silver[0]); c.set(16, 23, M.silver[0]); c.set(22, 23, M.silver[0]);
      c.poly([[2, 12], [9, 11], [8, 16]], M.troll); c.poly([[30, 12], [23, 11], [24, 16]], M.troll);
      c.oval(16, 13, 8.0, 7.4, M.troll);
      // Iron brow-plate
      c.rect(8, 8, 16, 3, M.darkIron[2]); c.line(9, 8, 23, 8, M.silver[0], 1);
      c.rect(10, 11, 3, 2, '#0b0d14'); c.set(11, 12, '#facc15', 'vfx');
      c.rect(19, 11, 3, 2, '#0b0d14'); c.set(20, 12, '#facc15', 'vfx');
      c.oval(16, 15, 2.6, 3.0, ramp('#6aa38f'));
      c.line(10, 19, 22, 19, '#0b0d14', 1);
      c.poly([[11, 19], [12, 16], [13, 19]], M.bone); c.poly([[19, 19], [20, 16], [21, 19]], M.bone);
      return c.compile();
    },

    // 22. MINOTAUR: Colossal furious bull-beast with sweeping curved ivory horns & gold nose-ring!
    'Minotaur': () => {
      const c = new Px('chaos');
      c.poly([[2, 30], [5, 20], [27, 20], [30, 30]], M.crimson);
      c.poly([[6, 21], [26, 21], [24, 26], [8, 26]], M.bronze);
      // Colossal sweeping curved bull horns!
      c.curve(9, 11, 2, 10, 2, 2, M.bone, 2.6, 0.7);
      c.curve(23, 11, 30, 10, 30, 2, M.bone, 2.6, 0.7);
      c.oval(16, 14, 7.6, 7.2, M.fur);
      c.rect(10, 11, 3, 2, '#0b0d14'); c.set(11, 12, '#ef4444', 'vfx');
      c.rect(19, 11, 3, 2, '#0b0d14'); c.set(20, 12, '#ef4444', 'vfx');
      c.oval(16, 19, 5.2, 3.4, ramp('#9e6b4a'));
      c.set(14, 18, '#0b0d14'); c.set(18, 18, '#0b0d14');
      // Gleaming gold nose-ring!
      c.oval(16, 22, 2.8, 2.6, M.gold); c.oval(16, 22, 1.3, 1.2, M.shadow);
      return c.compile();
    },

    // 23. KROXIGOR: 3/4-profile crocodile-snouted Aztec lizard titan with interlocking teeth & gold crest!
    'Kroxigor': () => {
      const c = new Px('lizard');
      // Massive scaled shoulders + gold Aztec collar
      c.poly([[2, 30], [5, 20], [25, 20], [28, 30]], M.teal);
      c.poly([[5, 21], [23, 21], [21, 26], [7, 26]], M.gold);
      // Swept gold Aztec temple crest
      c.poly([[6, 10], [3, 4], [10, 6], [14, 2], [18, 7], [21, 9]], M.gold);
      // 3/4-profile armored crocodile head + long protruding toothed jaws!
      c.poly([[6, 10], [19, 9], [28, 13], [29, 17], [17, 22], [7, 20]], M.teal);
      // Fierce golden reptilian eye under heavy brow ridge
      c.rect(12, 11, 4, 2, '#facc15'); c.set(14, 11, '#0b0d14'); c.set(14, 12, '#0b0d14');
      // Long jagged crocodile grin with interlocking white fangs!
      c.line(15, 17, 28, 16, '#0b0d14', 1);
      for (const [tx, ty] of [[17, 18], [20, 18], [23, 17], [26, 17]]) c.set(tx, ty, '#ffffff');
      for (const [tx, ty] of [[18, 16], [22, 16], [25, 15]]) c.set(tx, ty, '#f8fafc');
      return c.compile();
    },

    // 24. CHAMELEON SKINK: Vivid jungle-green chameleon in 3/4 profile zapping a curled pink sticky tongue!
    'Chameleon Skink': () => {
      const c = new Px('lizard');
      const CHAM = ramp('#36b858');
      c.poly([[3, 30], [6, 21], [20, 21], [22, 30]], M.green);
      // Orange sail-crest + angled chameleon head
      c.poly([[8, 9], [11, 3], [14, 7], [17, 5], [18, 10]], M.orange);
      c.oval(13, 15, 6.8, 5.8, CHAM);
      // Big independent turret eye
      c.oval(14, 13, 3.0, 3.0, M.gold); c.set(15, 13, '#0b0d14'); c.set(13, 12, '#ffffff');
      // Shooting curled pink sticky tongue across right side!
      c.curve(18, 17, 25, 18, 29, 13, ramp('#f43f5e'), 1.3, 1.1);
      c.oval(28, 13, 1.8, 1.8, ramp('#fda4af'));
      return c.compile();
    },

    // 25. ALTERN FOREST TREEMAN: Ancient gnarled oak-bark spirit face + rich Bayer-dithered autumn-oak canopy!
    'Altern Forest Treeman': () => {
      const c = new Px('gnome');
      c.poly([[2, 30], [5, 18], [27, 18], [30, 30]], M.wood);
      c.line(9, 20, 8, 29, M.wood[4], 1); c.line(23, 20, 24, 29, M.wood[4], 1);
      // Rich layered leafy oak & autumn-gold canopy crown
      c.oval(10, 7, 6.5, 4.8, M.gob); c.oval(22, 7, 6.5, 4.8, M.gold); c.oval(16, 6, 7.2, 4.8, M.green);
      // Carved gnarled wooden bark face + glowing amber eyes + mossy beard
      c.poly([[8, 10], [24, 10], [23, 22], [16, 25], [9, 22]], M.wood);
      c.rect(10, 14, 4, 2, '#0b0d14'); c.set(12, 14, '#fef08a', 'vfx'); c.set(11, 15, '#f59e0b', 'vfx');
      c.rect(18, 14, 4, 2, '#0b0d14'); c.set(20, 14, '#fef08a', 'vfx'); c.set(19, 15, '#f59e0b', 'vfx');
      c.line(12, 19, 20, 19, '#0b0d14', 1);
      c.poly([[11, 22], [21, 22], [19, 27], [16, 25], [13, 27]], M.gob);
      return c.compile();
    },

    // 26. LOREN FOREST TREEMAN: Ancient woodland Ent with glowing emerald spirit eyes & lush emerald canopy!
    'Loren Forest Treeman': () => {
      const c = new Px('woodelf');
      c.poly([[2, 30], [5, 18], [27, 18], [30, 30]], M.fur);
      c.line(9, 20, 8, 29, M.fur[4], 1); c.line(23, 20, 24, 29, M.fur[4], 1);
      c.oval(10, 7, 6.5, 4.8, M.green); c.oval(22, 7, 6.5, 4.8, M.teal); c.oval(16, 6, 7.2, 4.8, ramp('#1e8a3e'));
      c.poly([[8, 10], [24, 10], [23, 22], [16, 25], [9, 22]], M.fur);
      c.rect(10, 14, 4, 2, '#0b0d14'); c.set(12, 14, '#86efac', 'vfx'); c.set(11, 15, '#22c55e', 'vfx');
      c.rect(18, 14, 4, 2, '#0b0d14'); c.set(20, 14, '#86efac', 'vfx'); c.set(19, 15, '#22c55e', 'vfx');
      c.line(12, 19, 20, 19, '#0b0d14', 1);
      c.poly([[11, 22], [21, 22], [19, 27], [16, 25], [13, 27]], ramp('#22c55e'));
      return c.compile();
    },

    // 27. RAT OGRE: Hulking mutant Skaven monster with jagged neon-green warpstone shards erupting from its back!
    'Rat Ogre': () => {
      const c = new Px('skaven');
      c.poly([[2, 30], [5, 19], [27, 19], [30, 30]], M.purple);
      // Huge jagged glowing green warpstone crystals erupting from shoulders!
      c.poly([[5, 21], [2, 10], [9, 16]], M.warp);
      c.poly([[27, 21], [30, 10], [23, 16]], M.warp);
      c.poly([[8, 18], [6, 11], [11, 15]], M.warp);
      // Torn angular rat ears + snarling pointed mutant beast snout
      c.poly([[9, 10], [5, 3], [13, 7]], M.fur); c.poly([[23, 10], [27, 3], [19, 7]], M.fur);
      c.poly([[8, 12], [12, 7], [20, 7], [24, 12], [22, 19], [16, 23], [10, 19]], M.fur);
      c.set(12, 12, '#a3e635', 'vfx'); c.set(13, 12, '#fef08a', 'vfx');
      c.set(19, 12, '#a3e635', 'vfx'); c.set(20, 12, '#fef08a', 'vfx');
      c.oval(16, 17, 2.2, 1.6, ramp('#d97b84'));
      c.line(13, 19, 13, 22, '#ffffff', 1); c.line(19, 19, 19, 22, '#ffffff', 1);
      return c.compile();
    },

    // 28. GUTTER RUNNER: Shadow-hooded Skaven ninja with glowing red eyes & dripping green warp-blade!
    'Gutter Runner': () => {
      const c = new Px('skaven');
      c.backdrop('#19132b', '#0b0914', '#84cc16', 23, 19, 13);
      c.frame = '#594285';
      c.poly([[3, 30], [6, 20], [24, 20], [27, 30]], M.purple);
      c.oval(8, 9, 3.0, 3.0, M.fur); c.oval(22, 9, 3.0, 3.0, M.fur);
      c.poly([[7, 13], [11, 6], [19, 6], [23, 13], [15, 22]], M.purple);
      c.rect(10, 12, 10, 3, '#0b0d14');
      c.set(12, 13, '#ef4444', 'vfx'); c.set(13, 13, '#fef08a', 'vfx');
      c.set(18, 13, '#ef4444', 'vfx'); c.set(17, 13, '#fef08a', 'vfx');
      // Gleaming green curved warpstone fighting blade!
      c.curve(21, 26, 26, 21, 29, 11, M.warp, 2.0, 0.6);
      c.set(29, 11, '#fef08a', 'vfx'); c.set(27, 16, '#bef264', 'vfx');
      return c.compile();
    },

    // 29. BLOATER: Rusted horned Nurgle iron plague-helm with 3 glowing green trefoil holes & boil belly!
    'Bloater': () => {
      const c = new Px('nurgle');
      c.poly([[2, 30], [5, 19], [27, 19], [30, 30]], M.plague);
      c.oval(16, 26, 7.6, 4.6, ramp('#7a9436'));
      c.set(13, 25, '#bef264', 'vfx'); c.set(19, 26, '#bef264', 'vfx'); c.set(16, 28, '#a3e635', 'vfx');
      // Single jagged ivory plague-horn
      c.curve(11, 8, 7, 5, 6, 2, M.bone, 2.0, 0.6);
      // Corroded iron Nurgle dome helm with 3 glowing toxic trefoil ports!
      c.oval(16, 13, 7.6, 7.0, M.darkIron, '#84cc16');
      c.oval(16, 10, 1.8, 1.8, M.warp);
      c.oval(13, 15, 1.8, 1.8, M.warp);
      c.oval(19, 15, 1.8, 1.8, M.warp);
      c.set(16, 10, '#fef08a', 'vfx'); c.set(13, 15, '#fef08a', 'vfx'); c.set(19, 15, '#fef08a', 'vfx');
      return c.compile();
    },

    // 30. ROTSPAWN: Writhing olive-green tentacles radiating around a huge staring cyclops eye & fang maw!
    'Rotspawn': () => {
      const c = new Px('nurgle');
      c.curve(9, 16, 3, 15, 2, 9, M.plague, 2.2, 0.8);
      c.curve(23, 16, 29, 15, 30, 9, M.plague, 2.2, 0.8);
      c.curve(10, 10, 6, 5, 9, 2, M.plague, 1.8, 0.7);
      c.curve(22, 10, 26, 5, 23, 2, M.plague, 1.8, 0.7);
      c.curve(9, 23, 4, 26, 2, 29, M.plague, 2.0, 0.8);
      c.curve(23, 23, 28, 26, 30, 29, M.plague, 2.0, 0.8);
      c.oval(16, 16, 9.2, 8.6, M.plague, '#a3e635');
      // Giant staring yellow cyclops eye!
      c.oval(16, 12, 4.2, 3.8, M.gold);
      c.oval(16, 12, 1.8, 2.2, M.shadow);
      c.set(15, 11, '#ffffff', 'vfx');
      // Jagged toothed maw below
      c.oval(16, 21, 5.8, 3.0, M.shadow);
      for (const tx of [12, 15, 18, 20]) c.set(tx, 19, '#f8fafc');
      return c.compile();
    },

    // 31. BLOODSPAWN: Brutal brass-horned crimson Khorne daemon + massive mutated crimson pincer-claw!
    'Bloodspawn': () => {
      const c = new Px('khorne');
      c.poly([[2, 30], [5, 20], [26, 20], [29, 30]], M.darkRed);
      c.curve(10, 10, 4, 7, 3, 2, M.gold, 2.2, 0.7);
      c.curve(22, 10, 28, 7, 29, 2, M.gold, 2.2, 0.7);
      c.poly([[14, 7], [16, 2], [18, 7]], M.gold);
      c.poly([[8, 13], [12, 7], [20, 7], [24, 13], [22, 20], [16, 23], [10, 20]], M.crimson);
      c.set(12, 12, '#fef08a', 'vfx'); c.set(13, 12, '#facc15', 'vfx');
      c.set(19, 12, '#facc15', 'vfx'); c.set(20, 12, '#fef08a', 'vfx');
      c.line(11, 18, 21, 18, '#0b0d14', 1);
      for (const tx of [12, 15, 18, 20]) c.line(tx, 18, tx, 20, '#ffffff', 1);
      // Huge mutated daemon pincer-claw slashing foreground right!
      c.poly([[18, 25], [24, 19], [30, 19], [25, 24], [30, 28], [22, 29]], M.crimson);
      c.line(23, 20, 29, 19, '#ff8a66', 1);
      return c.compile();
    },

    // 32. VARGHEIST: Wide jagged crimson bat-wings framing a snarling pale fanged vampire-bat fiend!
    'Vargheist': () => {
      const c = new Px('vamp');
      // Huge jagged bat-wings spanning the whole tile!
      c.poly([[1, 10], [8, 9], [12, 15], [9, 26], [5, 22], [2, 25]], M.darkRed);
      c.poly([[31, 10], [24, 9], [20, 15], [23, 26], [27, 22], [30, 25]], M.darkRed);
      const BAT = ramp('#7f6c78');
      c.poly([[9, 11], [5, 2], [13, 8]], BAT); c.poly([[23, 11], [27, 2], [19, 8]], BAT);
      c.oval(16, 15, 6.8, 6.6, BAT);
      c.set(13, 13, '#ef4444', 'vfx'); c.set(19, 13, '#ef4444', 'vfx');
      c.set(13, 12, '#fef08a', 'vfx'); c.set(19, 12, '#fef08a', 'vfx');
      c.line(12, 18, 20, 18, '#0b0d14', 1);
      c.line(13, 18, 13, 21, '#ffffff', 1); c.line(19, 18, 19, 21, '#ffffff', 1);
      return c.compile();
    },

    // 33. WRAITH: Floating spectral grim hood + glowing cyan eyes + towering curved moonlit scythe!
    'Wraith': () => {
      const c = new Px('undead');
      c.line(25, 29, 24, 6, M.iron[2], 2);
      c.poly([[24, 5], [12, 3], [7, 6], [16, 7], [23, 10]], M.blade);
      c.line(24, 5, 12, 3, '#ffffff', 1);
      c.poly([[14, 5], [6, 13], [5, 27], [9, 24], [13, 28], [17, 24], [21, 27], [20, 13]], M.spec);
      c.oval(13, 15, 4.2, 4.8, M.shadow);
      c.set(11, 15, '#5ef2e6', 'vfx'); c.set(15, 15, '#5ef2e6', 'vfx');
      c.set(11, 14, '#ffffff', 'vfx'); c.set(15, 14, '#ffffff', 'vfx');
      return c.compile();
    },

    // 34. FLESH GOLEM: Flat-top stitched Frankenstein brow + iron staples + thick steel neck-bolts!
    'Flesh Golem': () => {
      const c = new Px('undead');
      const FLESH = ramp('#779477');
      c.poly([[2, 30], [5, 20], [27, 20], [30, 30]], M.purple);
      // Gleaming thick steel neck-bolts!
      c.poly([[3, 17], [9, 17], [9, 21], [3, 21]], M.silver);
      c.poly([[23, 17], [29, 17], [29, 21], [23, 21]], M.silver);
      // Heavy squared Frankenstein skull with dark brow shadow & forehead stitches
      c.poly([[9, 5], [23, 5], [24, 21], [8, 21]], FLESH);
      c.line(10, 9, 22, 9, '#0b0d14', 1);
      for (const sx of [12, 16, 20]) c.line(sx, 8, sx, 10, M.silver[0], 1);
      c.rect(11, 13, 3, 2, '#0b0d14'); c.set(12, 14, '#e2f564', 'vfx');
      c.rect(18, 13, 3, 2, '#0b0d14'); c.set(19, 14, '#e2f564', 'vfx');
      c.line(12, 19, 20, 19, '#0b0d14', 1);
      return c.compile();
    },

    // 35. WEREWOLF: Fierce 3/4 snarling grey wolf predator + jagged fangs + slashing claws!
    'Werewolf': () => {
      const c = new Px('darkelf');
      c.poly([[3, 30], [6, 21], [24, 21], [27, 30]], M.purple);
      c.poly([[8, 11], [5, 2], [13, 7]], M.wolf); c.poly([[20, 11], [23, 2], [15, 7]], M.wolf);
      c.oval(14, 14, 6.8, 6.2, M.wolf);
      c.oval(14, 18, 4.2, 3.2, M.snow);
      c.rect(13, 16, 3, 2, '#0b0d14');
      c.set(10, 12, '#facc15', 'vfx'); c.set(11, 12, '#fef08a', 'vfx');
      c.set(17, 12, '#facc15', 'vfx'); c.set(18, 12, '#fef08a', 'vfx');
      c.set(11, 20, '#ffffff'); c.set(11, 21, '#e2e8f0'); c.set(17, 20, '#ffffff'); c.set(17, 21, '#e2e8f0');
      c.line(21, 20, 29, 16, '#f8fafc', 1, 'vfx');
      c.line(22, 23, 29, 19, '#cbd5e1', 1, 'vfx');
      c.line(22, 26, 28, 23, '#ef4444', 1, 'vfx');
      return c.compile();
    },

    // 36. ULFWERENER: Hulking snow-white Norse wolf-beast with icy cyan glowing eyes & frost claws!
    'Ulfwerener': () => {
      const c = new Px('norse');
      c.poly([[2, 30], [5, 21], [25, 21], [28, 30]], M.blue);
      c.poly([[8, 11], [5, 2], [13, 7]], M.snow); c.poly([[20, 11], [23, 2], [15, 7]], M.snow);
      c.oval(14, 14, 7.0, 6.2, M.snow, '#38bdf8');
      c.oval(14, 18, 4.2, 3.2, M.silver);
      c.rect(13, 16, 3, 2, '#0b0d14');
      c.set(10, 12, '#38bdf8', 'vfx'); c.set(11, 12, '#ffffff', 'vfx');
      c.set(17, 12, '#38bdf8', 'vfx'); c.set(18, 12, '#ffffff', 'vfx');
      c.set(11, 20, '#ffffff'); c.set(17, 20, '#ffffff');
      c.line(21, 20, 29, 16, '#7dd3fc', 1, 'vfx');
      c.line(22, 23, 29, 19, '#38bdf8', 1, 'vfx');
      return c.compile();
    },

    // 37. YHETEE: Shaggy ice-white snow-monster with jagged glacial cyan ice horns & frost claws!
    'Yhetee': () => {
      const c = new Px('norse');
      c.poly([[2, 30], [5, 19], [27, 19], [30, 30]], M.snow);
      c.curve(9, 10, 4, 7, 4, 2, M.ice, 2.2, 0.6);
      c.curve(23, 10, 28, 7, 28, 2, M.ice, 2.2, 0.6);
      c.oval(16, 14, 8.2, 7.4, M.snow, '#38bdf8');
      c.oval(16, 15, 5.2, 4.2, ramp('#7db8e8'));
      c.set(13, 13, '#ffffff', 'vfx'); c.set(19, 13, '#ffffff', 'vfx');
      c.line(12, 18, 20, 18, '#0b0d14', 1);
      c.set(13, 17, '#ffffff'); c.set(19, 17, '#ffffff');
      c.line(22, 22, 29, 18, '#7dd3fc', 1, 'vfx'); c.line(23, 25, 29, 22, '#38bdf8', 1, 'vfx');
      return c.compile();
    },

    // 38. BEER BOAR: Rugged tusky wild boar head beside a foaming oak-and-iron ale tankard!
    'Beer Boar': () => {
      const c = new Px('norse');
      c.backdrop('#241a12', '#100c09', '#c27b24', 22, 18, 14);
      c.frame = '#7a5934';
      c.oval(6, 10, 2.8, 3.4, M.fur); c.oval(18, 10, 2.8, 3.4, M.fur);
      c.oval(12, 17, 8.0, 7.4, M.fur);
      c.set(9, 14, '#0b0d14'); c.set(15, 14, '#0b0d14');
      c.oval(12, 20, 4.2, 2.8, M.skin);
      c.set(11, 20, '#0b0d14'); c.set(13, 20, '#0b0d14');
      c.poly([[8, 21], [5, 17], [9, 19]], M.bone); c.poly([[16, 21], [19, 17], [15, 19]], M.bone);
      // Foaming golden-oak beer tankard!
      c.poly([[20, 17], [28, 17], [28, 28], [20, 28]], M.gold);
      c.line(21, 20, 27, 20, M.darkIron[2], 1); c.line(21, 25, 27, 25, M.darkIron[2], 1);
      c.line(29, 19, 29, 25, M.gold[2], 1);
      c.oval(24, 15, 4.6, 2.6, M.snow);
      return c.compile();
    },

    // 39. WOODLAND FOX: Regal 3/4-profile russet fox with keen amber eye, white cheek-ruff & bushy tail!
    'Woodland Fox': () => {
      const c = new Px('gnome');
      // Bushy white-tipped tail sweeping up on right
      c.curve(20, 26, 28, 24, 27, 12, M.fox, 3.6, 2.2);
      c.oval(27, 13, 2.6, 2.8, M.snow);
      // Tall fox ears
      c.poly([[7, 12], [4, 3], [12, 8]], M.fox); c.poly([[17, 12], [21, 3], [14, 8]], M.fox);
      c.poly([[7, 10], [6, 5], [10, 8]], M.snow); c.poly([[17, 10], [19, 5], [15, 8]], M.snow);
      // Pointed fox head + crisp white cheek ruff
      c.poly([[5, 15], [9, 8], [17, 8], [21, 15], [13, 24]], M.fox);
      c.poly([[6, 17], [13, 24], [20, 17], [16, 17], [13, 20], [10, 17]], M.snow);
      c.set(10, 14, '#0b0d14'); c.set(10, 13, '#fef08a');
      c.set(16, 14, '#0b0d14'); c.set(16, 13, '#fef08a');
      c.rect(12, 21, 3, 2, '#0b0d14');
      return c.compile();
    },

    // 40. TROLL SLAYER: Towering fiery orange mohawk crest, scarred brow, braided beard & rune-axe!
    'Troll Slayer': () => {
      const c = new Px('dwarf');
      c.backdrop('#261510', '#110d12', '#c2410c', 14, 10, 14);
      c.frame = '#8a4b25';
      c.poly([[12, 2], [16, 4], [18, 11], [8, 11], [9, 5]], M.orange);
      c.line(12, 3, 13, 10, '#fef08a', 1);
      c.poly([[3, 29], [6, 21], [21, 21], [24, 29]], M.skin);
      c.line(6, 24, 9, 27, '#2563eb', 1); c.line(7, 23, 10, 26, '#38bdf8', 1);
      c.oval(13, 14, 5.2, 4.5, M.skin);
      c.line(9, 12, 12, 13, M.orange[3], 1); c.line(17, 12, 14, 13, M.orange[3], 1);
      c.set(11, 14, '#0b0d14'); c.set(15, 14, '#0b0d14');
      c.poly([[7, 16], [19, 16], [17, 27], [13, 29], [9, 27]], M.orange);
      c.line(11, 19, 11, 26, M.orange[4], 1); c.line(15, 19, 15, 26, M.orange[4], 1);
      c.line(23, 29, 25, 10, M.wood[2], 2);
      c.poly([[20, 10], [29, 8], [28, 19], [20, 16]], M.silver);
      c.line(28, 9, 27, 18, '#ffffff', 1);
      return c.compile();
    },

    // 41. WARDANCER: Dramatic swept crimson-and-gold mohawk crest + emerald war-paint + curved war-blade!
    'Wardancer': () => {
      const c = new Px('woodelf');
      c.poly([[4, 30], [7, 21], [23, 21], [26, 30]], M.green);
      c.line(10, 22, 15, 27, M.gold[0], 1); c.line(20, 22, 15, 27, M.gold[0], 1);
      // Sweeping crimson mohawk crest!
      c.poly([[15, 2], [19, 5], [19, 11], [11, 11], [12, 5]], M.crimson);
      c.line(15, 3, 15, 10, '#facc15', 1);
      c.poly([[4, 11], [10, 13], [9, 16]], M.skin); c.poly([[26, 11], [20, 13], [21, 16]], M.skin);
      c.oval(15, 15, 5.2, 5.5, M.skin);
      c.set(13, 14, '#0b0d14'); c.set(17, 14, '#0b0d14');
      c.line(11, 17, 13, 17, '#22c55e', 1); c.line(17, 17, 19, 17, '#22c55e', 1);
      // Gleaming curved elven war-blade across right!
      c.curve(21, 27, 27, 21, 29, 9, M.silver, 2.0, 0.6);
      c.set(29, 9, '#ffffff', 'vfx');
      return c.compile();
    },

    // 42. WITCH ELF: Flowing dark-crimson hair, spiked silver Khainite crown, pale gaze & bloody dagger!
    'Witch Elf': () => {
      const c = new Px('darkelf');
      c.backdrop('#29101b', '#120810', '#be123c', 16, 14, 14);
      c.frame = '#7a2b46';
      c.poly([[6, 25], [7, 9], [16, 5], [25, 9], [26, 25]], M.darkRed);
      c.poly([[5, 30], [8, 22], [22, 22], [25, 30]], M.crimson);
      c.poly([[3, 12], [10, 13], [9, 16]], M.pale); c.poly([[27, 12], [20, 13], [21, 16]], M.pale);
      c.oval(15, 15, 5.2, 5.4, M.pale);
      // Spiked silver Khainite crown!
      c.poly([[10, 10], [12, 5], [15, 8], [18, 5], [20, 10]], M.silver);
      c.set(13, 14, '#ef4444', 'vfx'); c.set(17, 14, '#ef4444', 'vfx');
      // Blood-tipped curved dagger!
      c.curve(21, 27, 26, 22, 29, 12, M.silver, 1.8, 0.6);
      c.set(29, 12, '#ef4444', 'vfx'); c.set(28, 14, '#dc2626', 'vfx');
      return c.compile();
    },

    // 43. DARK ELF ASSASSIN: Shadow-cowled Druchii mask + glowing amethyst eyes + twin crossed daggers!
    'Dark Elf Assassin': () => {
      const c = new Px('darkelf');
      c.poly([[4, 30], [7, 21], [25, 21], [28, 30]], M.purple);
      c.poly([[2, 11], [10, 13], [9, 16]], M.pale); c.poly([[30, 11], [22, 13], [23, 16]], M.pale);
      c.oval(16, 14, 6.2, 6.6, M.purple);
      c.rect(11, 12, 10, 4, M.pale[2]);
      c.set(13, 13, '#e879f9', 'vfx'); c.set(19, 13, '#e879f9', 'vfx');
      c.poly([[10, 16], [22, 16], [21, 21], [11, 21]], M.shadow);
      // Twin wicked curved blades framing both sides!
      c.curve(4, 26, 2, 19, 6, 12, M.silver, 1.6, 0.5);
      c.curve(28, 26, 30, 19, 26, 12, M.silver, 1.6, 0.5);
      return c.compile();
    },

    // 44. GNOME ILLUSIONIST: Tall pointed star-stitched midnight wizard hat + white beard + glowing arcane orb!
    'Gnome Illusionist': () => {
      const c = new Px('elven');
      c.poly([[4, 30], [7, 21], [23, 21], [26, 30]], M.blue);
      c.oval(15, 16, 5.2, 4.6, M.skin);
      c.poly([[9, 18], [21, 18], [19, 26], [15, 28], [11, 26]], M.snow);
      c.set(13, 15, '#0b0d14'); c.set(17, 15, '#0b0d14'); c.oval(15, 17, 1.6, 1.2, ramp('#e89a84'));
      // Tall pointed wizard hat with gold star!
      c.poly([[4, 13], [15, 2], [26, 13]], M.blue);
      c.line(5, 13, 25, 13, M.gold[1], 1);
      c.set(15, 8, '#fef08a', 'vfx'); c.set(15, 7, '#facc15', 'vfx'); c.set(15, 9, '#facc15', 'vfx'); c.set(14, 8, '#facc15', 'vfx'); c.set(16, 8, '#facc15', 'vfx');
      // Glowing floating golden arcane orb on right!
      c.oval(25, 20, 3.2, 3.2, M.gold);
      c.set(24, 19, '#ffffff', 'vfx'); c.set(25, 16, '#fef08a', 'vfx'); c.set(29, 20, '#fef08a', 'vfx');
      return c.compile();
    },

    // 45. GNOME BEASTMASTER: Classic red pointed Gnome cap + white beard + curved wooden shepherd's crook!
    'Gnome Beastmaster': () => {
      const c = new Px('gnome');
      c.poly([[3, 30], [6, 21], [21, 21], [24, 30]], M.green);
      c.oval(13, 16, 5.2, 4.6, M.skin);
      c.poly([[7, 18], [19, 18], [17, 26], [13, 28], [9, 26]], M.snow);
      c.set(11, 15, '#0b0d14'); c.set(15, 15, '#0b0d14'); c.oval(13, 17, 1.6, 1.2, ramp('#e89a84'));
      // Tall floppy crimson gnome cap!
      c.poly([[6, 13], [14, 2], [21, 6], [20, 13]], M.crimson);
      c.set(20, 5, '#fef08a');
      // Prominent carved shepherd's crook on right!
      c.line(25, 29, 25, 12, M.wood[1], 2);
      c.curve(25, 13, 26, 7, 29, 11, M.wood, 1.5, 1.0);
      return c.compile();
    },

    // 46. HALFLING HEFTY: Dented cast-iron stew-pot helmet + heavy cast-iron frying pan buckler!
    'Halfling Hefty': () => {
      const c = new Px('halfling');
      c.poly([[4, 30], [7, 21], [23, 21], [26, 30]], M.leather);
      c.oval(14, 16, 5.8, 5.2, M.skin);
      c.set(12, 15, '#0b0d14'); c.set(16, 15, '#0b0d14'); c.line(12, 18, 16, 18, M.skin[4], 1);
      // Cast-iron stew-pot helmet with top handle & rim!
      c.oval(14, 11, 6.4, 4.8, M.iron);
      c.rect(6, 12, 16, 2, M.silver[1]);
      c.line(12, 5, 16, 5, M.silver[0], 1); c.set(12, 6, M.iron[1]); c.set(16, 6, M.iron[1]);
      // Cast-iron frying pan held up on right!
      c.oval(24, 22, 4.8, 4.8, M.darkIron);
      c.oval(24, 22, 2.8, 2.8, M.shadow);
      c.line(24, 27, 24, 30, M.silver[1], 2);
      return c.compile();
    },

    // 47. HALFLING HOPEFUL: Sturdy Halfling wearing classic dented tin cooking-pot helmet!
    'Halfling Hopeful': () => {
      const c = new Px('halfling');
      c.poly([[5, 30], [8, 21], [24, 21], [27, 30]], M.leather);
      c.line(12, 22, 16, 26, M.gold[1], 1); c.line(20, 22, 16, 26, M.gold[1], 1);
      c.oval(16, 16, 6.0, 5.4, M.skin);
      c.set(14, 15, '#0b0d14'); c.set(18, 15, '#0b0d14'); c.line(14, 18, 18, 18, M.skin[4], 1);
      c.oval(16, 11, 6.6, 4.8, M.iron);
      c.rect(8, 12, 16, 2, M.silver[1]);
      c.line(14, 5, 18, 5, M.silver[0], 1); c.set(14, 6, M.iron[1]); c.set(18, 6, M.iron[1]);
      return c.compile();
    },

    // 48. HALFLING CATCHER: Nimble Halfling in green winged cap holding an oversized leather catcher's mitt!
    'Halfling Catcher': () => {
      const c = new Px('halfling');
      c.poly([[5, 30], [8, 21], [23, 21], [26, 30]], M.green);
      c.oval(15, 16, 5.6, 5.2, M.skin);
      c.set(13, 15, '#0b0d14'); c.set(17, 15, '#0b0d14'); c.line(13, 18, 17, 18, M.skin[4], 1);
      c.oval(15, 11, 6.0, 4.4, M.green);
      c.poly([[9, 10], [4, 5], [11, 8]], M.gold); c.poly([[21, 10], [26, 5], [19, 8]], M.gold);
      // Oversized stitched leather catcher's mitt / football on right!
      drawFootball(c, 24, 23);
      drawSpeed(c, '#facc15');
      return c.compile();
    },

    // 49. BLACK ORC: Massive gunmetal-iron horned skull-helm + heavy steel jaw-guard + huge ivory tusks!
    'Black Orc': () => {
      const c = new Px('blkorc');
      c.poly([[2, 30], [5, 19], [27, 19], [30, 30]], M.darkIron);
      c.oval(6, 24, 4.6, 3.8, M.iron); c.oval(26, 24, 4.6, 3.8, M.iron);
      c.poly([[2, 13], [8, 12], [7, 16]], M.orc); c.poly([[30, 13], [24, 12], [25, 16]], M.orc);
      // Swept iron helm horns
      c.curve(9, 9, 5, 6, 4, 2, M.silver, 1.8, 0.6);
      c.curve(23, 9, 27, 6, 28, 2, M.silver, 1.8, 0.6);
      c.oval(16, 14, 7.6, 7.2, M.orc);
      // Heavy riveted iron dome helm + brow guard
      c.oval(16, 10, 8.0, 5.0, M.darkIron, '#94a3b8');
      c.rect(10, 12, 12, 3, M.orc[2]);
      c.set(12, 13, '#ff5938', 'vfx'); c.set(13, 13, '#fef08a', 'vfx');
      c.set(20, 13, '#ff5938', 'vfx'); c.set(19, 13, '#fef08a', 'vfx');
      // Heavy steel jaw-plate + massive jutting tusks!
      c.poly([[10, 17], [22, 17], [21, 22], [11, 22]], M.iron);
      c.poly([[11, 18], [9, 13], [13, 17]], M.bone); c.poly([[21, 18], [23, 13], [19, 17]], M.bone);
      return c.compile();
    },

    // 50. MUMMY: Layered tattered linen wrappings + glowing turquoise eyes + gilded Egyptian collar!
    'Mummy': () => {
      const c = new Px('undead');
      c.poly([[2, 30], [5, 19], [27, 19], [30, 30]], M.bone);
      c.line(6, 24, 26, 24, M.bone[4], 1); c.line(4, 28, 28, 28, M.bone[4], 1);
      c.poly([[8, 20], [24, 20], [21, 25], [11, 25]], M.gold);
      c.oval(16, 13, 7.4, 7.4, M.bone);
      c.line(9, 9, 23, 9, M.bone[4], 1); c.line(9, 17, 23, 17, M.bone[4], 1); c.line(11, 20, 21, 20, M.bone[4], 1);
      c.rect(10, 12, 4, 3, '#0b0d14'); c.set(12, 13, '#5ef2e6', 'vfx');
      c.rect(18, 12, 4, 3, '#0b0d14'); c.set(20, 13, '#5ef2e6', 'vfx');
      return c.compile();
    },

    // 51. TOMB GUARDIAN: Towering gilded Pharaoh striped Nemes headdress + glowing turquoise eyes + Khemri shield!
    'Tomb Guardian': () => {
      const c = new Px('tomb');
      c.poly([[2, 30], [5, 20], [26, 20], [29, 30]], M.bronze);
      // Grand striped gold-and-turquoise Pharaoh Nemes!
      c.poly([[5, 22], [8, 5], [16, 3], [24, 5], [27, 22], [22, 22], [21, 10], [11, 10], [10, 22]], M.gold);
      for (const y of [7, 11, 15, 19]) c.line(7, y, 25, y, '#22d3ee', 1);
      c.oval(16, 14, 5.6, 6.2, M.bone);
      c.rect(11, 13, 4, 2, '#0b0d14'); c.set(13, 13, '#5ef2e6', 'vfx');
      c.rect(17, 13, 4, 2, '#0b0d14'); c.set(19, 13, '#5ef2e6', 'vfx');
      drawShield(c, M.blade, M.gold, 25, 25);
      return c.compile();
    },

    // 52. SLANN LINEMAN: Sleek 3/4-angle Mesoamerican teal frog-warrior with perched golden eyes & Aztec gold collar!
    'Slann Lineman': () => {
      const c = new Px('slann');
      const FROG = ramp('#1fa39a');
      c.poly([[4, 30], [7, 21], [25, 21], [28, 30]], M.teal);
      c.poly([[9, 21], [23, 21], [20, 26], [12, 26]], M.gold);
      c.oval(11, 9, 3.2, 3.2, FROG); c.oval(21, 9, 3.2, 3.2, FROG);
      c.oval(11, 9, 1.8, 1.6, M.gold); c.oval(21, 9, 1.8, 1.6, M.gold);
      c.line(10, 9, 12, 9, '#0b0d14', 1); c.line(20, 9, 22, 9, '#0b0d14', 1);
      c.oval(16, 16, 8.2, 5.4, FROG);
      c.line(10, 17, 22, 17, '#0b0d14', 1);
      c.oval(7, 15, 1.6, 1.6, M.gold); c.oval(25, 15, 1.6, 1.6, M.gold);
      return c.compile();
    },

    // 53. SLANN CATCHER: Agile sky-blue Aztec frog-warrior with speed wind-trails!
    'Slann Catcher': () => {
      const c = new Px('slann');
      const SKY = ramp('#2898db');
      c.poly([[5, 30], [8, 21], [24, 21], [27, 30]], M.blue);
      c.poly([[9, 21], [23, 21], [20, 26], [12, 26]], M.gold);
      c.oval(11, 9, 3.2, 3.2, SKY); c.oval(21, 9, 3.2, 3.2, SKY);
      c.oval(11, 9, 1.8, 1.6, M.gold); c.oval(21, 9, 1.8, 1.6, M.gold);
      c.line(10, 9, 12, 9, '#0b0d14', 1); c.line(20, 9, 22, 9, '#0b0d14', 1);
      c.oval(16, 16, 8.0, 5.2, SKY);
      c.line(10, 17, 22, 17, '#0b0d14', 1);
      drawSpeed(c, '#fef08a');
      return c.compile();
    },

    // 54. SLANN BLITZER: Jungle-emerald armored frog-warrior crowned with a spiked Aztec gold war-crest!
    'Slann Blitzer': () => {
      const c = new Px('lizard');
      const JADE = ramp('#1d8f44');
      c.poly([[3, 30], [6, 20], [26, 20], [29, 30]], M.green);
      c.oval(6, 24, 4.2, 3.4, M.gold); c.oval(26, 24, 4.2, 3.4, M.gold);
      // Tall Aztec gold war-crest!
      c.poly([[10, 8], [16, 2], [22, 8]], M.gold);
      c.oval(11, 10, 3.0, 3.0, JADE); c.oval(21, 10, 3.0, 3.0, JADE);
      c.oval(11, 10, 1.6, 1.5, M.gold); c.oval(21, 10, 1.6, 1.5, M.gold);
      c.oval(16, 16, 8.0, 5.2, JADE);
      c.line(10, 17, 22, 17, '#0b0d14', 1);
      drawBlitzerSpike(c, M.gold);
      return c.compile();
    },

    // 55. SNEAKY STABBA: Dark-hooded Hobgoblin backstabber with gleaming curved poisoned dagger!
    'Sneaky Stabba': () => {
      const c = new Px('cdwarf');
      const HOB = ramp('#bd7440');
      c.poly([[4, 30], [7, 21], [24, 21], [27, 30]], M.darkRed);
      c.poly([[2, 12], [9, 13], [8, 16]], HOB); c.poly([[28, 12], [21, 13], [22, 16]], HOB);
      c.oval(15, 15, 6.2, 6.4, M.darkRed);
      c.rect(10, 12, 10, 4, HOB[2]);
      c.set(12, 13, '#ef4444', 'vfx'); c.set(18, 13, '#ef4444', 'vfx');
      c.poly([[9, 16], [21, 16], [20, 21], [10, 21]], M.shadow);
      drawDagger(c, M.silver, 24, 19);
      c.set(29, 13, '#a3e635', 'vfx');
      return c.compile();
    }
  };

  /* ============================================================================
     MODULAR 32×32 PIXEL-ART PORTRAIT BUILDER FOR ALL 77 HUMANOID POSITIONALS
     (Richly shaded 5-tone armor, race heads, iconic Blood Bowl helmets & role props!)
     ============================================================================ */
  function drawHumanoid(spec) {
    const [theme, bd, hd, skHex, hrHex, jHex, aHex, hat, prop] = spec;
    const c = new Px(theme);
    const sk = ramp(skHex), hr = ramp(hrHex), j = ramp(jHex), a = ramp(aHex);

    // 1. Back cloak / royal mantle if royal or armored knight
    if (bd === 'royal') {
      c.poly([[3, 30], [7, 19], [25, 19], [29, 30]], a);
    }

    // 2. Broad Blood Bowl shoulders / armor chest (y=20..30)
    if (bd === 'arm' || bd === 'big') {
      c.poly([[2, 30], [5, 20], [27, 20], [30, 30]], j);
      c.oval(6, 24, 4.6, 3.8, a); c.oval(26, 24, 4.6, 3.8, a);
      if (hat === 'bhelm' || prop === 'spike') {
        c.poly([[4, 20], [2, 16], [7, 20]], M.silver);
        c.poly([[28, 20], [30, 16], [25, 20]], M.silver);
      }
    } else if (bd === 'fur') {
      c.poly([[3, 30], [6, 20], [26, 20], [29, 30]], j);
      c.poly([[4, 23], [8, 19], [12, 22], [16, 19], [20, 22], [24, 19], [28, 23], [25, 26], [7, 26]], a);
    } else if (bd === 'bare') {
      c.poly([[3, 30], [6, 20], [26, 20], [29, 30]], sk);
      c.line(8, 22, 13, 29, a[1], 2); c.line(24, 22, 19, 29, a[1], 2);
    } else if (bd === 'robe') {
      c.poly([[4, 30], [7, 20], [25, 20], [28, 30]], j);
      c.poly([[11, 20], [21, 20], [16, 29]], a);
    } else if (bd === 'royal') {
      c.poly([[6, 30], [9, 20], [23, 20], [26, 30]], j);
      c.line(16, 21, 16, 30, a[0], 1);
    } else if (bd === 'light') {
      c.poly([[6, 30], [9, 21], [23, 21], [26, 30]], j);
      c.poly([[10, 21], [22, 21], [20, 25], [12, 25]], a);
    } else {
      c.poly([[4, 30], [7, 20], [25, 20], [28, 30]], j);
      c.oval(7, 24, 3.6, 3.0, a); c.oval(25, 24, 3.6, 3.0, a);
    }

    // 3. Sculpted Race Head (y=6..21)
    if (hd === 'elf' || hd === 'darkelf') {
      c.poly([[2, 11], [10, 12], [9, 16]], sk); c.poly([[30, 11], [22, 12], [23, 16]], sk);
      c.oval(16, 14, 5.6, 6.2, sk);
      c.set(13, 14, hd === 'darkelf' ? '#581c87' : '#0b0d14');
      c.set(19, 14, hd === 'darkelf' ? '#581c87' : '#0b0d14');
      c.line(12, 12, 15, 13, '#0b0d14', 1); c.line(20, 12, 17, 13, '#0b0d14', 1);
    } else if (hd === 'dwarf' || hd === 'cdwarf') {
      c.oval(16, 13, 6.4, 5.4, sk);
      c.line(11, 11, 14, 12, '#0b0d14', 1); c.line(21, 11, 18, 12, '#0b0d14', 1);
      if (hd === 'cdwarf') {
        c.set(13, 13, '#ff6b2b', 'vfx'); c.set(19, 13, '#ff6b2b', 'vfx');
      } else {
        c.set(13, 13, '#0b0d14'); c.set(19, 13, '#0b0d14');
      }
      // Rich braided beard!
      c.poly([[9, 15], [23, 15], [22, 24], [16, 28], [10, 24]], hr);
      const bLine = hd === 'cdwarf' ? M.gold[0] : hr[4];
      c.line(13, 18, 13, 25, bLine, 1); c.line(16, 18, 16, 26, bLine, 1); c.line(19, 18, 19, 25, bLine, 1);
      if (hd === 'cdwarf') { c.set(12, 16, '#f8fafc'); c.set(20, 16, '#f8fafc'); }
    } else if (hd === 'orc') {
      c.poly([[2, 12], [9, 11], [8, 16]], sk); c.poly([[30, 12], [23, 11], [24, 16]], sk);
      c.oval(16, 14, 7.2, 6.8, sk);
      c.line(10, 11, 14, 12, '#0b0d14', 1); c.line(22, 11, 18, 12, '#0b0d14', 1);
      c.set(12, 13, '#ef4444', 'vfx'); c.set(20, 13, '#ef4444', 'vfx');
      c.line(11, 18, 21, 18, '#0b0d14', 1);
      c.poly([[11, 18], [10, 15], [13, 18]], M.bone); c.poly([[21, 18], [22, 15], [19, 18]], M.bone);
    } else if (hd === 'goblin' || hd === 'snot' || hd === 'gnoblar') {
      c.poly([[1, 11], [10, 12], [8, 17]], sk); c.poly([[31, 11], [22, 12], [24, 17]], sk);
      c.oval(16, 15, 6.2, 5.8, sk);
      c.set(13, 14, hd === 'gnoblar' ? '#0b0d14' : '#ef4444');
      c.set(19, 14, hd === 'gnoblar' ? '#0b0d14' : '#ef4444');
      if (hd === 'gnoblar') c.oval(16, 17, 2.2, 2.4, sk);
      else if (hd === 'snot') c.line(12, 18, 20, 18, '#ffffff', 1);
      else c.line(16, 15, 17, 17, '#0b0d14', 1);
    } else if (hd === 'ngoblin') {
      c.poly([[3, 15], [9, 14], [8, 18]], sk); c.poly([[29, 15], [23, 14], [24, 18]], sk);
      c.poly([[16, 3], [7, 15], [9, 22], [23, 22], [25, 15]], j);
      c.oval(16, 16, 4.8, 4.0, M.shadow);
      c.set(14, 16, '#fef08a', 'vfx'); c.set(18, 16, '#fef08a', 'vfx');
    } else if (hd === 'gnome') {
      c.oval(16, 15, 5.8, 5.2, sk);
      c.poly([[10, 17], [22, 17], [20, 25], [16, 27], [12, 25]], M.snow);
      c.set(13, 14, '#0b0d14'); c.set(19, 14, '#0b0d14'); c.oval(16, 16, 1.8, 1.3, ramp('#e89a84'));
    } else if (hd === 'skaven') {
      c.oval(8, 9, 3.2, 3.2, sk); c.oval(24, 9, 3.2, 3.2, sk);
      c.oval(8, 9, 1.5, 1.5, ramp('#d98a92')); c.oval(24, 9, 1.5, 1.5, ramp('#d98a92'));
      c.poly([[9, 13], [12, 7], [20, 7], [23, 13], [16, 22]], sk);
      c.set(13, 13, '#ef4444', 'vfx'); c.set(19, 13, '#ef4444', 'vfx');
      c.set(16, 18, '#d97b84'); c.line(15, 20, 15, 22, '#ffffff', 1); c.line(17, 20, 17, 22, '#ffffff', 1);
    } else if (hd === 'skink' || hd === 'saurus') {
      c.poly([[9, 9], [6, 3], [12, 6], [16, 2], [20, 6], [26, 3], [23, 9]], a);
      c.oval(16, 15, hd === 'saurus' ? 7.4 : 6.4, hd === 'saurus' ? 6.6 : 5.8, sk);
      c.rect(11, 13, 3, 2, '#facc15'); c.set(12, 13, '#0b0d14'); c.set(12, 14, '#0b0d14');
      c.rect(18, 13, 3, 2, '#facc15'); c.set(19, 13, '#0b0d14'); c.set(19, 14, '#0b0d14');
      if (hd === 'saurus') {
        c.line(11, 18, 21, 18, '#0b0d14', 1);
        c.set(12, 19, '#ffffff'); c.set(16, 19, '#ffffff'); c.set(20, 19, '#ffffff');
      }
    } else if (hd === 'beast' || hd === 'khornegor' || hd === 'pestigor') {
      c.curve(10, 10, 4, 8, 4, 2, M.bone, 2.2, 0.7);
      if (hd === 'pestigor') c.poly([[21, 10], [26, 7], [25, 4], [20, 8]], M.bone);
      else c.curve(22, 10, 28, 8, 28, 2, M.bone, 2.2, 0.7);
      c.oval(16, 14, 6.8, 6.4, sk);
      c.set(13, 13, hd === 'pestigor' ? '#a3e635' : hd === 'khornegor' ? '#facc15' : '#ef4444', 'vfx');
      c.set(19, 13, hd === 'pestigor' ? '#a3e635' : hd === 'khornegor' ? '#facc15' : '#ef4444', 'vfx');
      c.oval(16, 19, 4.0, 2.6, hr);
      if (hd === 'khornegor') { c.oval(16, 21, 2.0, 1.8, M.gold); c.set(16, 21, '#0b0d14'); }
    } else if (hd === 'skel') {
      c.oval(16, 13, 6.2, 6.4, sk);
      c.rect(12, 18, 8, 4, sk[2]);
      c.rect(11, 12, 4, 3, '#0b0d14'); c.set(13, 13, hrHex, 'vfx');
      c.rect(17, 12, 4, 3, '#0b0d14'); c.set(19, 13, hrHex, 'vfx');
      c.set(16, 16, '#0b0d14');
      for (const tx of [13, 15, 17, 19]) c.line(tx, 19, tx, 21, '#0b0d14', 1);
    } else if (hd === 'zombie') {
      c.oval(16, 14, 6.6, 6.6, sk);
      c.line(11, 9, 16, 11, '#0b0d14', 1);
      c.oval(13, 14, 1.8, 1.8, M.snow); c.set(13, 14, '#0b0d14');
      c.line(18, 13, 20, 15, '#0b0d14', 1); c.line(20, 13, 18, 15, '#0b0d14', 1);
      c.line(12, 19, 20, 19, '#0b0d14', 1);
    } else if (hd === 'ghoul') {
      c.poly([[3, 12], [10, 12], [9, 16]], sk); c.poly([[29, 12], [22, 12], [23, 16]], sk);
      c.oval(16, 15, 6.4, 6.0, sk);
      c.set(13, 13, '#e2f564', 'vfx'); c.set(19, 13, '#e2f564', 'vfx');
      c.line(12, 18, 20, 18, '#0b0d14', 1); c.set(13, 19, '#fff'); c.set(19, 19, '#fff');
    } else if (hd === 'vamp') {
      c.poly([[4, 12], [10, 12], [9, 16]], sk); c.poly([[28, 12], [22, 12], [23, 16]], sk);
      c.oval(16, 14, 6.0, 6.4, sk);
      c.poly([[10, 12], [11, 7], [21, 7], [22, 12], [19, 10], [16, 12], [13, 10]], M.black);
      c.set(13, 14, '#ef4444', 'vfx'); c.set(19, 14, '#ef4444', 'vfx');
      c.line(14, 18, 14, 20, '#ffffff', 1); c.line(18, 18, 18, 20, '#ffffff', 1);
    } else if (hd === 'thrall') {
      c.oval(16, 14, 5.8, 6.2, sk);
      c.poly([[10, 11], [12, 7], [20, 7], [22, 11]], hr);
      c.set(13, 14, '#4c1d95'); c.set(19, 14, '#4c1d95');
      c.set(19, 21, '#dc2626', 'vfx'); c.set(20, 22, '#ef4444', 'vfx');
    } else {
      // Sculpted heroic Human head
      c.oval(16, 15, 5.8, 6.0, sk);
      c.line(12, 13, 15, 14, '#0b0d14', 1); c.line(20, 13, 17, 14, '#0b0d14', 1);
      c.set(13, 15, '#0b0d14'); c.set(19, 15, '#0b0d14');
    }

    // 4. Prominent Iconic Blood Bowl Helmet / Headdress (aligned cleanly above brow so eyes gleam!)
    if (hat === 'fbhelm') {
      c.oval(16, 10, 6.8, 5.2, j, c.rim);
      c.poly([[14, 4], [18, 4], [18, 12], [14, 12]], a);
      c.rect(11, 13, 10, 4, sk[2]);
      c.line(12, 13, 15, 14, '#0b0d14', 1); c.line(20, 13, 17, 14, '#0b0d14', 1);
      c.set(13, 15, '#0b0d14'); c.set(19, 15, '#0b0d14');
      c.line(11, 18, 21, 18, M.silver[1], 1); c.line(12, 20, 20, 20, M.iron[2], 1); c.line(16, 17, 16, 21, M.silver[0], 1);
    } else if (hat === 'cap') {
      c.oval(16, 8.5, 6.6, 3.8, j, c.rim);
      c.rect(15, 4, 2, 6, a[0]);
      c.line(10, 12, 22, 12, j[4], 1);
    } else if (hat === 'helm') {
      c.oval(16, 8.5, 7.0, 4.0, j, c.rim);
      c.rect(14, 4, 4, 6, a[1]);
      c.line(10, 12, 22, 12, j[4], 1);
    } else if (hat === 'bhelm') {
      c.oval(16, 8.5, 7.0, 4.0, j, c.rim);
      c.poly([[10, 7], [5, 2], [12, 5]], a); c.poly([[22, 7], [27, 2], [20, 5]], a);
      c.rect(14, 4, 4, 6, a[0]);
      c.line(10, 12, 22, 12, j[4], 1);
    } else if (hat === 'whelm') {
      c.oval(16, 8.5, 6.6, 3.8, j, c.rim);
      c.poly([[9, 9], [3, 2], [11, 6]], a); c.poly([[23, 9], [29, 2], [21, 6]], a);
      c.line(10, 12, 22, 12, j[4], 1);
    } else if (hat === 'band') {
      c.rect(9, 9, 14, 3, j[2]); c.line(10, 9, 22, 9, j[0], 1);
      c.poly([[23, 10], [28, 13], [25, 15], [22, 12]], a);
    } else if (hat === 'knight' || hat === 'grail' || hat === 'guardhelm') {
      if (hat === 'grail') {
        c.poly([[11, 2], [21, 2], [18, 7], [14, 7]], M.gold);
      } else if (hat === 'guardhelm') {
        c.oval(16, 5, 6.2, 3.2, j);
      } else {
        c.oval(16, 4, 5.0, 2.8, a);
      }
      const hm = hat === 'guardhelm' ? M.silver : j;
      const tr = hat === 'guardhelm' ? j : (hat === 'grail' ? M.gold : a);
      c.poly([[9, 7], [23, 7], [23, 19], [16, 23], [9, 19]], hm);
      c.rect(11, 13, 10, 2, '#0b0d14');
      c.line(16, 8, 16, 21, tr[0], 1);
      if (hat === 'grail') c.line(11, 9, 21, 9, M.gold[0], 1);
    } else if (hat === 'cavalier') {
      c.curve(20, 7, 26, 3, 29, 7, a, 2.2, 1.2);
      c.poly([[4, 11], [9, 6], [23, 6], [28, 11]], j);
    } else if (hat === 'chaoshelm') {
      c.curve(9, 10, 3, 8, 2, 2, M.bone, 2.2, 0.7);
      c.curve(23, 10, 29, 8, 30, 2, M.bone, 2.2, 0.7);
      c.poly([[10, 6], [22, 6], [23, 18], [16, 23], [9, 18]], j);
      c.line(16, 7, 16, 22, a[0], 1);
      c.rect(11, 13, 10, 3, '#0b0d14');
      c.set(13, 14, '#fef08a', 'vfx'); c.set(19, 14, '#fef08a', 'vfx');
      c.line(10, 10, 22, 10, a[1], 1);
    } else if (hat === 'khorne') {
      c.poly([[9, 12], [4, 1], [10, 3], [13, 8], [19, 8], [22, 3], [28, 1], [23, 12]], j);
      c.line(6, 3, 10, 9, a[0], 1); c.line(26, 3, 22, 9, a[0], 1);
      c.poly([[9, 9], [23, 9], [22, 19], [16, 22], [10, 19]], j);
      c.rect(11, 13, 10, 2, '#0b0d14');
      c.set(13, 14, '#fef08a', 'vfx'); c.set(19, 14, '#fef08a', 'vfx');
      c.poly([[13, 9], [19, 9], [17, 12], [15, 12]], a);
    } else if (hat === 'cdhat') {
      c.curve(10, 9, 4, 8, 4, 3, a, 1.6, 0.6);
      c.curve(22, 9, 28, 8, 28, 3, a, 1.6, 0.6);
      c.poly([[10, 11], [11, 2], [21, 2], [22, 11]], j);
      c.line(11, 5, 21, 5, a[0], 1); c.line(10, 8, 22, 8, a[1], 1);
      c.line(10, 11, 22, 11, M.darkIron[3], 1);
    } else if (hat === 'cdflame') {
      c.poly([[11, 8], [16, 1], [21, 8]], M.flame);
      c.set(16, 4, '#fef08a', 'vfx'); c.set(15, 6, '#fef08a', 'vfx'); c.set(17, 6, '#facc15', 'vfx');
      c.poly([[10, 11], [11, 6], [21, 6], [22, 11]], j);
      c.line(10, 9, 22, 9, a[0], 1);
    } else if (hat === 'viking') {
      c.curve(9, 9, 4, 7, 4, 2, M.bone, 1.9, 0.6);
      c.curve(23, 9, 28, 7, 28, 2, M.bone, 1.9, 0.6);
      c.oval(16, 8.5, 6.8, 3.8, M.iron);
      c.line(16, 5, 16, 12, M.gold[0], 1);
    } else if (hat === 'valkyrie') {
      c.poly([[9, 9], [2, 2], [11, 5]], M.snow); c.poly([[23, 9], [30, 2], [21, 5]], M.snow);
      c.oval(16, 8.5, 6.6, 3.8, j);
      c.rect(15, 4, 2, 6, a[0]);
    } else if (hat === 'hehelm') {
      c.poly([[10, 11], [16, 2], [22, 11]], j);
      c.line(16, 3, 16, 10, a[0], 1);
    } else if (hat === 'phoenix') {
      c.poly([[8, 11], [6, 4], [11, 7], [16, 1], [21, 7], [26, 4], [24, 11]], j);
      c.line(16, 3, 16, 10, a[0], 1);
    } else if (hat === 'dragon') {
      c.poly([[9, 11], [3, 3], [11, 7], [16, 2], [21, 7], [29, 3], [23, 11]], j);
      c.rect(14, 5, 4, 5, a[0]);
    } else if (hat === 'lion') {
      c.oval(16, 9, 8.0, 4.6, M.snow);
      c.oval(10, 5, 2.2, 2.2, M.snow); c.oval(22, 5, 2.2, 2.2, M.snow);
      c.set(10, 5, M.iron[2]); c.set(22, 5, M.iron[2]);
      c.rect(10, 12, 12, 4, sk[2]);
      c.set(13, 14, '#0b0d14'); c.set(19, 14, '#0b0d14');
      c.poly([[5, 21], [27, 21], [24, 27], [16, 25], [8, 27]], M.snow);
    } else if (hat === 'eagle') {
      c.poly([[8, 11], [4, 4], [10, 8], [13, 2], [16, 7], [19, 2], [22, 8], [28, 4], [24, 11]], a);
      c.rect(9, 10, 14, 2, j[2]);
    } else if (hat === 'python') {
      c.oval(16, 8.5, 6.8, 4.0, j);
      c.poly([[16, 2], [19, 6], [16, 9], [13, 6]], a);
    } else if (hat === 'piranha') {
      c.poly([[12, 11], [16, 2], [20, 11]], a);
      c.rect(9, 10, 14, 2, j[2]);
    } else if (hat === 'jaguar') {
      c.poly([[9, 11], [7, 5], [12, 8], [20, 8], [25, 5], [23, 11]], j);
      c.set(12, 9, a[0]); c.set(16, 8, a[0]); c.set(20, 9, a[0]);
    } else if (hat === 'gnomecap') {
      c.poly([[7, 12], [16, 2], [23, 6], [22, 12]], a);
      c.set(22, 5, '#fef08a');
    } else if (hat === 'crown') {
      c.poly([[9, 9], [8, 3], [12, 6], [16, 2], [20, 6], [24, 3], [23, 9]], a);
    } else if (hat === 'nemes') {
      c.poly([[6, 21], [8, 6], [16, 4], [24, 6], [26, 21], [22, 21], [21, 10], [11, 10], [10, 21]], j);
      c.line(8, 8, 24, 8, a[0], 1); c.line(7, 12, 25, 12, a[0], 1);
    } else if (hat === 'collar') {
      c.poly([[7, 23], [3, 12], [10, 16]], j);
      c.poly([[25, 23], [29, 12], [22, 16]], j);
    }

    // 5. Prominent Foreground Role Props!
    if (prop === 'ball') drawFootball(c, 23, 24);
    else if (prop === 'shield') drawShield(c, a, j, 25, 24);
    else if (prop === 'wing') drawSpeed(c, a[0]);
    else if (prop === 'spike') drawBlitzerSpike(c, M.silver);
    else if (prop === 'dagger') drawDagger(c, M.silver, 24, 19);
    else if (prop === 'axe') {
      c.line(23, 29, 25, 11, M.wood[2], 2);
      c.poly([[21, 11], [29, 9], [28, 19], [21, 17]], M.silver);
      c.line(28, 10, 27, 18, '#ffffff', 1);
    } else if (prop === 'flame') {
      c.oval(25, 22, 3.8, 5.2, M.flame);
      c.oval(25, 23, 2.0, 2.8, M.gold);
      c.set(25, 23, '#fef08a', 'vfx'); c.set(25, 16, '#f97316', 'vfx');
    }

    return c.compile();
  }

  return { BESPOKE, drawHumanoid };
})();

/* Complete 132-positional registry:
   [theme, body, head, skin, hair/detail, jersey, accent, hat, prop]
   (Positionals in _PI32.BESPOKE render their custom 32×32 feature-focused composition directly.) */
const POS_CHIBI = {
  // Amazon
  'Eagle Warrior':        ['lizard',  'bare', 'human',    '#d89b72','#2d1e17','#17806f','#eab308','eagle',    'none'],
  'Python Warrior':       ['lizard',  'light','human',    '#d89b72','#2d1e17','#17806f','#22c55e','python',   'ball'],
  'Piranha Warrior':      ['lizard',  'bare', 'human',    '#d89b72','#2d1e17','#0f766e','#38bdf8','piranha',  'spike'],
  'Jaguar Warrior':       ['lizard',  'arm',  'human',    '#d89b72','#2d1e17','#115e59','#f59e0b','jaguar',   'shield'],
  // Black Orc
  'Goblin Bruiser':       ['blkorc',  'arm',  'goblin',   '#6b9b34','#3f6212','#363b45','#94a3b8','helm',     'spike'],
  'Black Orc':            ['blkorc',  'big',  'orc',      '#46782c','#1e3a12','#30343d','#94a3b8','none',     'none'],
  'Trained Troll':        ['blkorc',  'big',  'orc',      '#5f9482','#84a98c','#3f4a3c','#a3b18a','none',     'none'],
  // Bretonnian
  'Bretonnian Squire':    ['bret',    'std',  'human',    '#f0c39a','#6b4423','#2a4f9e','#eab308','cap',      'none'],
  'Knight Catcher':       ['bret',    'royal','human',    '#f0c39a','#6b4423','#2a4f9e','#f8fafc','knight',   'wing'],
  'Knight Thrower':       ['bret',    'royal','human',    '#f0c39a','#6b4423','#2a4f9e','#eab308','knight',   'ball'],
  'Grail Knight':         ['bret',    'arm',  'human',    '#f0c39a','#6b4423','#1d3f8a','#eab308','grail',    'shield'],
  // Chaos Chosen
  'Beastman Lineman':     ['chaos',   'fur',  'beast',    '#855a3d','#ad8256','#8c2020','#d4a03a','none',     'none'],
  'Chaos Chosen':         ['chaos',   'arm',  'human',    '#d4b59e','#27272a','#8c2020','#eab308','chaoshelm','spike'],
  'Minotaur':             ['chaos',   'big',  'beast',    '#78472b','#a87351','#8c2020','#eab308','none',     'none'],
  'Ogre':                 ['ogre',    'big',  'human',    '#d9a679','#4a3525','#6b4a35','#cbd5e1','none',     'none'],
  'Troll':                ['orc',     'big',  'orc',      '#5a9481','#7da896','#3f6657','#9ca3af','none',     'none'],
  // Chaos Dwarf
  'Hobgoblin Lineman':    ['cdwarf',  'std',  'goblin',   '#c47a44','#7c2d12','#8a3515','#d97706','cap',      'none'],
  'Sneaky Stabba':        ['cdwarf',  'robe', 'goblin',   '#c47a44','#7c2d12','#4d2222','#d97706','none',     'none'],
  'Chaos Dwarf Blocker':  ['cdwarf',  'arm',  'cdwarf',   '#d8a98a','#262323','#8c2020','#eab308','cdhat',    'shield'],
  'Flamesmith':           ['cdwarf',  'arm',  'cdwarf',   '#d8a98a','#262323','#a83a14','#f97316','cdflame',  'flame'],
  'Bull Centaur':         ['cdwarf',  'big',  'cdwarf',   '#c99778','#1e1b1b','#991b1b','#eab308','none',     'none'],
  // Chaos Renegade
  'Renegade Human':       ['reneg',   'std',  'human',    '#e5b894','#27272a','#5b21b6','#c084fc','fbhelm',   'none'],
  'Renegade Goblin':      ['reneg',   'std',  'goblin',   '#659432','#365314','#5b21b6','#c084fc','band',     'none'],
  'Renegade Orc':         ['reneg',   'arm',  'orc',      '#4d7c2b','#2a4716','#5b21b6','#c084fc','none',     'spike'],
  'Renegade Skaven':      ['reneg',   'light','skaven',   '#7c6350','#3f3228','#5b21b6','#c084fc','band',     'none'],
  'Renegade Dark Elf':    ['reneg',   'light','darkelf',  '#dfd3e3','#1e1b2e','#5b21b6','#c084fc','band',     'dagger'],
  'Renegade Human Thrower':['reneg',  'std',  'human',    '#e5b894','#27272a','#5b21b6','#c084fc','fbhelm',   'ball'],
  'Rat Ogre':             ['skaven',  'big',  'skaven',   '#8a6f5d','#4a3b31','#5b21b6','#a3e635','none',     'none'],
  // Dark Elf
  'Dark Elf Lineman':     ['darkelf', 'std',  'darkelf',  '#e2d8e8','#1c1726','#3b1f66','#a855f7','helm',     'none'],
  'Dark Elf Runner':      ['darkelf', 'light','darkelf',  '#e2d8e8','#1c1726','#3b1f66','#e879f9','band',     'ball'],
  'Dark Elf Assassin':    ['darkelf', 'robe', 'darkelf',  '#e2d8e8','#1c1726','#3b1f66','#a855f7','none',     'none'],
  'Dark Elf Blitzer':     ['darkelf', 'arm',  'darkelf',  '#e2d8e8','#1c1726','#3b1f66','#c084fc','bhelm',    'spike'],
  'Witch Elf':            ['darkelf', 'bare', 'darkelf',  '#e8dfee','#4c1d95','#991b1b','#e879f9','none',     'none'],
  // Dwarf
  'Dwarf Lineman':        ['dwarf',   'arm',  'dwarf',    '#efc29b','#8c5526','#1e40af','#eab308','helm',     'none'],
  'Dwarf Runner':         ['dwarf',   'std',  'dwarf',    '#efc29b','#a86529','#1e40af','#eab308','whelm',    'ball'],
  'Dwarf Blitzer':        ['dwarf',   'arm',  'dwarf',    '#efc29b','#614025','#1e40af','#eab308','bhelm',    'spike'],
  'Troll Slayer':         ['dwarf',   'bare', 'dwarf',    '#efc29b','#ea580c','#efc29b','#2563eb','none',     'none'],
  'Deathroller':          ['dwarf',   'big',  'dwarf',    '#c25e0c','#94a3b8','#c25e0c','#eab308','none',     'none'],
  // Elven Union
  'Elf Lineman':          ['elven',   'std',  'elf',      '#f3ccb0','#e6c25e','#1d74c4','#f8fafc','cap',      'none'],
  'Elf Thrower':          ['elven',   'light','elf',      '#f3ccb0','#e6c25e','#1d74c4','#38bdf8','band',     'ball'],
  'Elf Catcher':          ['elven',   'light','elf',      '#f3ccb0','#e6c25e','#1d74c4','#facc15','whelm',    'wing'],
  'Elf Blitzer':          ['elven',   'arm',  'elf',      '#f3ccb0','#e6c25e','#1d74c4','#f8fafc','bhelm',    'spike'],
  // Gnome
  'Gnome Lineman':        ['gnome',   'std',  'gnome',    '#f2c5a0','#f2efe8','#448527','#dc2626','gnomecap', 'none'],
  'Woodland Fox':         ['gnome',   'light','gnome',    '#ea732e','#f8f5ee','#448527','#eab308','none',     'none'],
  'Gnome Illusionist':    ['elven',   'robe', 'gnome',    '#f2c5a0','#f2efe8','#2563eb','#facc15','none',     'none'],
  'Gnome Beastmaster':    ['gnome',   'fur',  'gnome',    '#f2c5a0','#f2efe8','#65a30d','#dc2626','none',     'none'],
  'Altern Forest Treeman':['gnome',   'big',  'gnome',    '#7c5434','#65a30d','#5c3c22','#65a30d','none',     'none'],
  // Goblin
  'Goblin Lineman':       ['goblin',  'std',  'goblin',   '#6ea336','#3f6212','#65a30d','#eab308','cap',      'none'],
  'Looney':               ['goblin',  'std',  'goblin',   '#6ea336','#3f6212','#dc2626','#facc15','none',     'none'],
  'Bomma':                ['goblin',  'std',  'goblin',   '#6ea336','#3f6212','#334155','#f97316','none',     'none'],
  "'Ooligan":             ['goblin',  'std',  'goblin',   '#6ea336','#3f6212','#991b1b','#eab308','none',     'none'],
  'Doom Diver':           ['goblin',  'std',  'goblin',   '#6ea336','#3f6212','#b45309','#facc15','none',     'none'],
  'Fanatic':              ['ngob',    'robe', 'goblin',   '#6ea336','#3f6212','#4f46e5','#facc15','none',     'none'],
  'Pogoer':               ['goblin',  'std',  'goblin',   '#6ea336','#3f6212','#ca8a04','#fef08a','none',     'none'],
  // Halfling
  'Halfling Hopeful':     ['halfling','std',  'human',    '#f3c7a2','#8b5a2b','#c25e0c','#eab308','none',     'none'],
  'Halfling Hefty':       ['halfling','arm',  'human',    '#f3c7a2','#6b4423','#c25e0c','#eab308','none',     'none'],
  'Halfling Catcher':     ['halfling','light','human',    '#f3c7a2','#9a6324','#15803d','#facc15','none',     'none'],
  // High Elf
  'High Elf Lineman':     ['highelf', 'royal','elf',      '#f5d5bc','#f4d06f','#1d4ed8','#eab308','hehelm',   'none'],
  'Phoenix Warrior':      ['highelf', 'royal','elf',      '#f5d5bc','#f4d06f','#c25e0c','#facc15','phoenix',  'ball'],
  'Dragon Prince':        ['highelf', 'arm',  'elf',      '#f5d5bc','#f4d06f','#1e3a8a','#eab308','dragon',   'wing'],
  'White Lion':           ['highelf', 'fur',  'elf',      '#f5d5bc','#f4d06f','#1d4ed8','#f8fafc','lion',     'axe'],
  // Human
  'Human Lineman':        ['human',   'std',  'human',    '#efc29b','#5c3d2e','#2563eb','#f8fafc','fbhelm',   'none'],
  'Human Catcher':        ['human',   'light','human',    '#efc29b','#5c3d2e','#2563eb','#facc15','whelm',    'wing'],
  'Human Thrower':        ['human',   'std',  'human',    '#efc29b','#5c3d2e','#2563eb','#f8fafc','fbhelm',   'ball'],
  'Human Blitzer':        ['human',   'arm',  'human',    '#efc29b','#5c3d2e','#2563eb','#eab308','fbhelm',   'spike'],
  // Imperial Nobility
  'Imperial Retainer':    ['imp',     'std',  'human',    '#f0c4a0','#4b3621','#7c2258','#eab308','cap',      'none'],
  'Imperial Thrower':     ['imp',     'royal','human',    '#f0c4a0','#4b3621','#7c2258','#facc15','cavalier', 'ball'],
  'Bodyguard':            ['imp',     'arm',  'human',    '#f0c4a0','#4b3621','#7c2258','#cbd5e1','guardhelm','shield'],
  'Noble Blitzer':        ['imp',     'royal','human',    '#f0c4a0','#4b3621','#7c2258','#f8fafc','cavalier', 'spike'],
  // Khorne
  'Bloodborn Marauder':   ['khorne',  'bare', 'human',    '#e2ad87','#3b1d14','#a81d1d','#eab308','band',     'none'],
  'Khorngor':             ['khorne',  'fur',  'khornegor','#993226','#6b221b','#a81d1d','#eab308','none',     'spike'],
  'Bloodseeker':          ['khorne',  'arm',  'human',    '#d49c78','#291410','#a81d1d','#eab308','khorne',   'shield'],
  'Bloodspawn':           ['khorne',  'big',  'khornegor','#b91c1c','#eab308','#5c0d0d','#eab308','none',     'none'],
  // Lizardmen
  'Skink Lineman':        ['lizard',  'light','skink',    '#22b59e','#eab308','#0f766e','#facc15','none',     'none'],
  'Chameleon Skink':      ['lizard',  'light','skink',    '#4ade80','#f97316','#166534','#a3e635','none',     'none'],
  'Saurus Blocker':       ['lizard',  'arm',  'saurus',   '#1c8c85','#eab308','#115e59','#f59e0b','none',     'shield'],
  'Kroxigor':             ['lizard',  'big',  'saurus',   '#187a6b','#f59e0b','#115e59','#facc15','none',     'none'],
  // Necromantic Horror
  'Zombie Lineman':       ['undead',  'std',  'zombie',   '#8ba888','#4a5d48','#4a4c56','#94a3b8','none',     'none'],
  'Ghoul Runner':         ['undead',  'light','ghoul',    '#94a694','#4b5563','#524269','#a78bfa','none',     'wing'],
  'Wraith':               ['undead',  'robe', 'skel',     '#2c7078','#5ef2e6','#1e3a42','#5ef2e6','none',     'none'],
  'Flesh Golem':          ['undead',  'big',  'zombie',   '#7c9a7c','#3f4f3f','#463b59','#94a3b8','none',     'none'],
  'Werewolf':             ['darkelf', 'arm',  'human',    '#6b7280','#cbd5e1','#4a3c5e','#facc15','none',     'none'],
  // Night Goblins
  'Night Goblin Lineman': ['ngob',    'robe', 'ngoblin',  '#6a9938','#3b4368','#3b4368','#eab308','none',     'none'],
  'Squig Herder':         ['ngob',    'robe', 'ngoblin',  '#6a9938','#3b4368','#3b4368','#eab308','none',     'none'],
  'Squig Wrangler':       ['ngob',    'robe', 'ngoblin',  '#6a9938','#4338ca','#4338ca','#f97316','none',     'none'],
  'Squig Hopper':         ['ngob',    'robe', 'ngoblin',  '#dc2626','#facc15','#4338ca','#eab308','none',     'none'],
  'Cave Squig':           ['ngob',    'big',  'ngoblin',  '#dc2626','#facc15','#991b1b','#facc15','none',     'none'],
  // Norse
  'Norse Raider':         ['norse',   'fur',  'human',    '#f1c49d','#d4a03a','#3269a3','#e2e8f0','viking',   'none'],
  'Beer Boar':            ['norse',   'light','human',    '#9a643d','#e0a97d','#3269a3','#d97706','none',     'none'],
  'Norse Berserker':      ['norse',   'bare', 'dwarf',    '#f1c49d','#c2410c','#3269a3','#cbd5e1','viking',   'axe'],
  'Valkyrie':             ['norse',   'royal','human',    '#f3c8a4','#eab308','#3269a3','#f8fafc','valkyrie', 'ball'],
  'Ulfwerener':           ['norse',   'arm',  'human',    '#cbd5e1','#f8fafc','#2c5c8f','#7dd3fc','none',     'none'],
  'Yhetee':               ['norse',   'big',  'human',    '#e2f1f8','#93c5fd','#1e40af','#bae6fd','none',     'none'],
  // Nurgle
  'Rotter Lineman':       ['nurgle',  'std',  'zombie',   '#899e58','#4d5d2b','#53662e','#a3e635','none',     'none'],
  'Pestigor':             ['nurgle',  'fur',  'pestigor', '#788c46','#a3b370','#53662e','#c2d94e','none',     'spike'],
  'Bloater':              ['nurgle',  'big',  'zombie',   '#6d8734','#a3e635','#465924','#a3e635','none',     'none'],
  'Rotspawn':             ['nurgle',  'big',  'zombie',   '#75943a','#fef08a','#465924','#a3e635','none',     'none'],
  // Ogre
  'Gnoblar Lineman':      ['ogre',    'std',  'gnoblar',  '#7e9668','#4a5c3d','#8a4f24','#d4a373','none',     'none'],
  'Ogre Blocker':         ['ogre',    'big',  'human',    '#d9a679','#4a3525','#8a4f24','#eab308','none',     'none'],
  'Ogre Runt Punter':     ['ogre',    'big',  'human',    '#d9a679','#4a3525','#8a4f24','#f97316','none',     'none'],
  // Orc
  'Orc Lineman':          ['orc',     'std',  'orc',      '#519435','#2b541a','#357a28','#eab308','cap',      'none'],
  'Orc Thrower':          ['orc',     'std',  'orc',      '#519435','#2b541a','#357a28','#facc15','helm',     'ball'],
  'Orc Blitzer':          ['orc',     'arm',  'orc',      '#519435','#2b541a','#357a28','#eab308','bhelm',    'spike'],
  'Big Un Blocker':       ['orc',     'big',  'orc',      '#428228','#1e4212','#23591c','#94a3b8','bhelm',    'shield'],
  // Shambling Undead
  'Skeleton Lineman':     ['undead',  'std',  'skel',     '#ede6d6','#fde047','#526173','#cbd5e1','cap',      'none'],
  'Wight Blitzer':        ['undead',  'arm',  'skel',     '#e2e8f0','#38bdf8','#3f4f63','#eab308','crown',    'spike'],
  'Mummy':                ['undead',  'big',  'skel',     '#ede4ce','#a89878','#57534e','#eab308','none',     'none'],
  // Skaven
  'Skaven Clanrat':       ['skaven',  'std',  'skaven',   '#947459','#4a3728','#8a3515','#eab308','cap',      'none'],
  'Skaven Thrower':       ['skaven',  'light','skaven',   '#947459','#4a3728','#8a3515','#facc15','band',     'ball'],
  'Gutter Runner':        ['skaven',  'robe', 'skaven',   '#7c6350','#2e231a','#4c1d95','#a3e635','none',     'none'],
  'Skaven Blitzer':       ['skaven',  'arm',  'skaven',   '#85664c','#3d2d20','#8a3515','#eab308','bhelm',    'spike'],
  // Slann
  'Slann Lineman':        ['slann',   'light','skink',    '#22a89f','#a7f3d0','#0f766e','#eab308','none',     'none'],
  'Slann Catcher':        ['slann',   'light','skink',    '#38bdf8','#bae6fd','#0369a1','#facc15','none',     'none'],
  'Slann Blitzer':        ['lizard',  'arm',  'skink',    '#16a34a','#bbf7d0','#14532d','#eab308','none',     'none'],
  // Snotling
  'Snotling Lineman':     ['snot',    'std',  'snot',     '#82b83a','#4d7c0f','#b45309','#eab308','none',     'none'],
  'Fun Hoppa':            ['snot',    'std',  'snot',     '#82b83a','#4d7c0f','#b45309','#facc15','none',     'none'],
  'Stilty Runna':         ['snot',    'std',  'snot',     '#82b83a','#4d7c0f','#b45309','#d4a373','none',     'none'],
  'Fungus Flinga':        ['snot',    'std',  'snot',     '#82b83a','#4d7c0f','#8a3515','#ef4444','none',     'none'],
  'Pump Wagon':           ['snot',    'big',  'snot',     '#92400e','#64748b','#b45309','#eab308','none',     'none'],
  // Tomb Kings
  'Tomb Kings Thrower':   ['tomb',    'royal','skel',     '#ede4ce','#38e8d6','#b8851a','#38e8d6','nemes',    'ball'],
  'Tomb Kings Blitzer':   ['tomb',    'arm',  'skel',     '#ede4ce','#facc15','#b8851a','#eab308','nemes',    'spike'],
  'Tomb Guardian':        ['tomb',    'big',  'skel',     '#e8dbc0','#9a8254','#9a6f15','#38e8d6','none',     'none'],
  // Vampire
  'Thrall Lineman':       ['vamp',    'std',  'thrall',   '#e8cfc2','#3f3f46','#5c1226','#94a3b8','none',     'none'],
  'Vampire Runner':       ['vamp',    'royal','vamp',     '#f1e8eb','#1e1b20','#7d142e','#4c0d1f','collar',   'wing'],
  'Vampire Thrower':      ['vamp',    'royal','vamp',     '#f1e8eb','#1e1b20','#7d142e','#eab308','collar',   'ball'],
  'Vampire Blitzer':      ['vamp',    'arm',  'vamp',     '#f1e8eb','#1e1b20','#7d142e','#4c0d1f','collar',   'spike'],
  'Vargheist':            ['vamp',    'big',  'vamp',     '#8f7a85','#2e1065','#6b122b','#ef4444','none',     'none'],
  // Wood Elf
  'Wood Elf Lineman':     ['woodelf', 'light','elf',      '#f3ccb0','#854d0e','#30782c','#a3e635','cap',      'none'],
  'Wood Elf Thrower':     ['woodelf', 'light','elf',      '#f3ccb0','#854d0e','#30782c','#facc15','band',     'ball'],
  'Wood Elf Catcher':     ['woodelf', 'light','elf',      '#f3ccb0','#854d0e','#30782c','#86efac','whelm',    'wing'],
  'Wardancer':            ['woodelf', 'light','elf',      '#f3ccb0','#dc2626','#166534','#facc15','none',     'none'],
  'Loren Forest Treeman': ['woodelf', 'big',  'elf',      '#66452b','#16a34a','#4d321d','#22c55e','none',     'none']
};

const _PI_CACHE = Object.create(null);

/* Render a crisp 32×32 16-bit pixel-art unit portrait SVG for any Blood Bowl positional. */
function posIcon(name, sz = 22, raceKey = '') {
  const key = String(name || '').trim();
  if (!key) return '';
  let resolvedKey = key;
  let spec = POS_CHIBI[key];
  if (!spec) {
    const lc = key.toLowerCase();
    const strip = lc.replace(/\s+(lineman|linemen|blocker|runner|thrower|catcher|blitzer)$/i, '').trim();
    for (const k in POS_CHIBI) {
      const kl = k.toLowerCase();
      if (kl === lc || kl === strip || lc.startsWith(kl + ' ')) { resolvedKey = k; spec = POS_CHIBI[k]; break; }
    }
    if (!spec) {
      if (lc.includes('throw')) spec = ['human','std','human','#efc29b','#5c3d2e','#3b4252','#eab308','fbhelm','ball'];
      else if (lc.includes('catch') || lc.includes('run')) spec = ['human','light','human','#efc29b','#5c3d2e','#3b4252','#facc15','whelm','wing'];
      else if (lc.includes('blitz')) spec = ['human','arm','human','#efc29b','#5c3d2e','#3b4252','#eab308','bhelm','spike'];
      else if (lc.includes('block') || lc.includes('guard')) spec = ['human','arm','human','#efc29b','#5c3d2e','#3b4252','#cbd5e1','helm','shield'];
      else spec = ['human','std','human','#efc29b','#5c3d2e','#3b4252','#94a3b8','cap','none'];
    }
  }
  const tkSkel = (resolvedKey === 'Skeleton Lineman' && raceKey === 'tomb-kings');
  const cacheKey = resolvedKey + (tkSkel ? '|tk' : '');
  let inner = _PI_CACHE[cacheKey];
  if (!inner) {
    if (_PI32.BESPOKE[resolvedKey]) {
      inner = _PI32.BESPOKE[resolvedKey]();
    } else if (tkSkel) {
      inner = _PI32.drawHumanoid(['tomb','std','skel','#ede6d6','#38e8d6','#b8851a','#38e8d6','nemes','none']);
    } else {
      inner = _PI32.drawHumanoid(spec);
    }
    _PI_CACHE[cacheKey] = inner;
  }
  const title = key.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
  return `<svg class="pchi" width="${sz}" height="${sz}" viewBox="0 0 32 32" shape-rendering="crispEdges" aria-hidden="true" title="${title}">${inner}</svg>`;
}
