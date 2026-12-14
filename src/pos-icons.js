/* ---------- 16-bit full-body pixel art sprites for every Blood Bowl positional (20×20 pixel grid).
   Original retro tactical-game sprite art drawn for Tapiola Blood Bowl: warm-highlight / cool-shadow
   3-tone pixel ramps, crisp 4-way silhouette outlines, dynamic full-body stances, pitch shadows,
   and 50 hand-pixeled full-body bespoke sprites for monsters, secret weapons, and iconic specialists. ---------- */
const _PI_PX = (() => {
  const OUT = '#12101a';
  const AURA = new Set(['~', '*', '!', '^', '%']);

  // Hue-shifted 16-bit pixel ramp: warm highlight (H), base midtone (M), cool-indigo shadow (S)
  function hexRgb(h) {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function mix(a, b, t) {
    const r = Math.round(a[0] + (b[0] - a[0]) * t);
    const g = Math.round(a[1] + (b[1] - a[1]) * t);
    const bl = Math.round(a[2] + (b[2] - a[2]) * t);
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
  }
  const WARM = [255, 246, 214], COOL = [22, 16, 40];
  function ramp(hex) {
    const c = hexRgb(hex);
    return [mix(c, WARM, 0.30), hex, mix(c, COOL, 0.38)];
  }

  // Standard shared material pixels (highlights, midtones, shadows, VFX)
  const BASE_PAL = {
    o: OUT,
    k: '#1a1726',
    w: '#f6f8fb',
    M: '#e2eaf5', m: '#94a3b8', n: '#4b596e', // steel / iron
    L: '#c28550', l: '#875329', t: '#4a2b14', // leather / wood
    R: '#ff6647', r: '#cc2222', q: '#731218', // crimson / flame / blood
    Y: '#fef08a', y: '#eab308', z: '#a16207', // gold / bright yellow
    G: '#bef264', g: '#65a30d', v: '#365314', // toxic / warpstone / foliage
    C: '#99f6e4', c: '#22b8cf', x: '#155e75', // cyan / ice / spectral
    P: '#fda4af', p: '#e11d48',               // pink / tongue / snout
    F: '#b45309', f: '#78350f',               // football leather
    '~': '#7dd3fc', // unoutlined wind / frost swoosh
    '*': '#fef08a', // unoutlined bright yellow spark / magic star
    '!': '#f97316', // unoutlined flame ember
    '^': '#a3e635', // unoutlined poison / warpstone glow
    '%': '#cbd5e1'  // unoutlined smoke puff
  };

  function makePal(skin, hair, jersey, accent, eye = '#facc15') {
    const [S, s, d] = ramp(skin || '#ebb894');
    const [H, h, e] = ramp(hair || '#6b4423');
    const [J, j, u] = ramp(jersey || '#2563eb');
    const [A, a, b] = ramp(accent || '#eab308');
    return Object.assign({}, BASE_PAL, { S, s, d, H, h, e, J, j, u, A, a, b, E: eye });
  }

  // Paint a string-array sprite onto a 20×20 buffer with optional (dx, dy) offset
  function blit(buf, rows, dx = 0, dy = 0) {
    if (!rows) return;
    for (let y = 0; y < rows.length; y++) {
      const row = rows[y];
      const ty = y + dy;
      if (ty < 0 || ty >= 20) continue;
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '.' || ch === ' ') continue;
        const tx = x + dx;
        if (tx >= 0 && tx < 20) buf[ty][tx] = ch;
      }
    }
  }

  // Compile 20×20 char grid -> RLE SVG paths (1 <path> per color) + 4-way crisp silhouette outline + pitch shadow
  function compile(buf, pal, hover = false) {
    const out = Array.from({ length: 20 }, () => Array(20).fill(null));
    let minX = 20, maxX = -1;
    // 1. Resolve palette colors + find ground footprint
    for (let y = 0; y < 20; y++) {
      for (let x = 0; x < 20; x++) {
        const ch = buf[y][x];
        if (!ch) continue;
        out[y][x] = pal[ch] || OUT;
        if (!AURA.has(ch) && y >= 15 && y <= 18) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
        }
      }
    }
    // 2. Automatic 4-directional 1px crisp pixel-art outline around solid pixels
    const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
    for (let y = 0; y < 20; y++) {
      for (let x = 0; x < 20; x++) {
        if (buf[y][x]) continue;
        for (let k = 0; k < 4; k++) {
          const nx = x + dirs[k][0], ny = y + dirs[k][1];
          if (nx >= 0 && nx < 20 && ny >= 0 && ny < 20) {
            const nc = buf[ny][nx];
            if (nc && !AURA.has(nc)) { out[y][x] = OUT; break; }
          }
        }
      }
    }
    // 3. Pitch ground shadow under boots/wheels (or hovering shadow for flying/floating units)
    let shadow = '';
    if (hover) {
      shadow = '<rect x="6" y="18" width="8" height="1" fill="#000" opacity=".32"/>';
    } else if (minX <= maxX) {
      const sx = Math.max(1, minX - 1), sw = Math.min(18 - sx + 1, maxX - minX + 3);
      shadow = `<rect x="${sx}" y="18" width="${sw}" height="1" fill="#000" opacity=".35"/>`;
    }
    // 4. Horizontal RLE grouped by color -> minimal SVG path count
    const byColor = Object.create(null);
    for (let y = 0; y < 20; y++) {
      let x = 0;
      while (x < 20) {
        const c = out[y][x];
        if (!c) { x++; continue; }
        let x2 = x + 1;
        while (x2 < 20 && out[y][x2] === c) x2++;
        const w = x2 - x;
        (byColor[c] || (byColor[c] = [])).push(`M${x} ${y}h${w}v1h-${w}z`);
        x = x2;
      }
    }
    let body = shadow;
    for (const c in byColor) body += `<path d="${byColor[c].join('')}" fill="${c}"/>`;
    return body;
  }

  /* ============================================================================
     MODULAR FULL-BODY PIXEL-ART LAYERS (20×20) FOR HUMANOID & RACE ARCHETYPES
     ============================================================================ */

  // Back layers (drawn behind torso & head: flowing capes, long tails, beast tails)
  const BACK = {
    none: null,
    cape: [
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '.....aa......aa.....',
      '....Aaa......aab....',
      '....Aaa......aab....',
      '...Aaaa......aaab...',
      '...Aaa........aab...',
      '...aa..........ab...',
      '...ab..........bb...',
      '...bb..........bb...',
      '....b..........b....',
      '....................',
      '....................',
      '....................',
      '....................'
    ],
    rattail: [
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '..P.................',
      '..Pp................',
      '...p................',
      '...Pp...............',
      '....Ppp.............',
      '....................',
      '....................',
      '....................',
      '....................'
    ],
    liztail: [
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '..S.................',
      '..Ss................',
      '...Ssd..............',
      '....ssd.............',
      '....................',
      '....................',
      '....................',
      '....................'
    ]
  };

  // Full-body stances (legs, boots/hooves, torso, shoulder armor, dynamic arms)
  // Each returns { dy: headYOffset, grid: string[20] }
  const BODY = {
    // Grounded athletic Blood Bowl lineman stance (boots at y=16..17)
    line: { dy: 0, g: [
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '.....AAjjjjjja......',
      '....AAJjjjjjjab.....',
      '....SSJjjajjuSS.....',
      '....sdJjjjjjusd.....',
      '.....dJjjjjjud......',
      '......lLLlllt.......',
      '......Jju.jju.......',
      '......jju.jju.......',
      '.....LLl...llt......',
      '.....llt...ttt......',
      '....................',
      '....................'
    ]},
    // Thrower passing stance (left arm balancing, right arm cocked holding football!)
    throw: { dy: 0, g: [
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '................FwF.',
      '.....AAjjjjjja..Fff.',
      '....AAJjjjjjjaSSf...',
      '...SS.Jjjajjusd.....',
      '...sd.Jjjjjju.......',
      '......Jjjjjju.......',
      '......lLLlllt.......',
      '.....Jju...jju......',
      '.....jju...jju......',
      '....LLl.....llt.....',
      '....llt.....ttt.....',
      '....................',
      '....................'
    ]},
    // Catcher / Runner agile mid-stride sprint pose!
    catch: { dy: 0, g: [
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '......AJjjjja..SS...',
      '.....AAJjjjjjaSS....',
      '....SS.Jjjajju......',
      '....d..Jjjjjju......',
      '.......lLLlllt......',
      '......Jju..Jju......',
      '.....Jju....jju.....',
      '....LLl.....jju.....',
      '....llt......llt....',
      '.............ttt....',
      '....................',
      '....................'
    ]},
    // Blitzer heavy armored charging pose (spiked broad pauldrons + gauntlets)
    blitz: { dy: 0, g: [
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....M..........M....',
      '...AAAJjjjjjjAAa....',
      '...AAaJjjajjuAab....',
      '...Mm.Jjjjjju.Mm....',
      '...mn.Jjjjjju.mn....',
      '......aAAaaab.......',
      '.....Jju...Jju......',
      '.....Mmu...Mmu......',
      '.....mnu...mnu......',
      '....MMm.....mmn.....',
      '....mmn.....nnn.....',
      '....................',
      '....................'
    ]},
    // Heavy Blocker / Knight / Big Un tank stance (massive shoulders & greaves)
    block: { dy: 0, g: [
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '...MM..........MM...',
      '..AAaJJjjjjjjaAAb...',
      '..AAaJjjAAjjuaAAb...',
      '..Mm.Jjjjjjju.Mmn...',
      '..mn.Jjjjjjju.mnn...',
      '.....aAAAaaab.......',
      '.....Jju..Jju.......',
      '.....Mmu..Mmu.......',
      '.....mnu..mnu.......',
      '....MMm....mmn......',
      '....mmn....nnn......',
      '....................',
      '....................'
    ]},
    // Bare-chested athletic / fur-trimmed warrior (Norse, Amazon, Marauder, Beastman)
    bare: { dy: 0, g: [
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '.....AASssssda......',
      '....AASssddssab.....',
      '....SsSssddssSs.....',
      '....sdSssssddsd.....',
      '......aAAaaab.......',
      '......Jjjjjju.......',
      '......Jju.jju.......',
      '......Ssd.ssd.......',
      '.....LLl...llt......',
      '.....llt...ttt......',
      '....................',
      '....................'
    ]},
    // Hoofed Beastman / Khorngor / Pestigor full-body furred warrior!
    beast: { dy: 0, g: [
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '.....AAJjjjjaa......',
      '....AAJjjjjjjab.....',
      '....SSJjjajjuSS.....',
      '....sdJjjjjjusd.....',
      '......aAAaaab.......',
      '......Ssd.ssd.......',
      '.....Ssd...ssd......',
      '.....sdd...sdd......',
      '.....kkk...kkk......',
      '.....k.k...k.k......',
      '....................',
      '....................'
    ]},
    // Long Robe / Assassin / Cultist / Night Goblin full-body tunic
    robe: { dy: 0, g: [
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '.....AJjjjjjja......',
      '....AJjjjajjjau.....',
      '....SSJjjajjuSS.....',
      '....sdJjjajjusd.....',
      '.....JJjjajjuu......',
      '.....Jjjjajjuu......',
      '.....Jjjjajjuu......',
      '....JJjjjajjuuu.....',
      '.....llt...ttt......',
      '.....ttt...ttt......',
      '....................',
      '....................'
    ]},
    // Bony Skeleton full-body (visible ribcage & shin bones!)
    skel: { dy: 0, g: [
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '.....AAJjjjjaa......',
      '....AA.SkSkS.ab.....',
      '....S..SsssS..S.....',
      '....d..SkSkS..d.....',
      '.......aAAab........',
      '.......Jjjju........',
      '.......Sd.Sd........',
      '.......Sd.Sd........',
      '......LLl.llt.......',
      '......llt.ttt.......',
      '....................',
      '....................'
    ]},
    // Stout wide Dwarf / Chaos Dwarf full-body chassis (shorter legs, wide armor, dy=+2)
    dwarf: { dy: 2, g: [
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '...AAAJjjjjjjAAa....',
      '...AAaJjjjjjuAab....',
      '...SS.Jjjjjju.SS....',
      '...sd.aAAaaab.sd....',
      '.....Jjj...jju......',
      '.....Mmu...mnu......',
      '....MMm.....mmn.....',
      '....mmn.....nnn.....',
      '....................',
      '....................'
    ]},
    // Compact nimble Stunty full-body chassis (Goblins, Halflings, Gnomes, Snotlings, Skinks, dy=+4)
    stunty: { dy: 4, g: [
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '.....AJjjjjja.......',
      '....SSJjjajjuSS.....',
      '....sdJjjjjjusd.....',
      '......lLLlllt.......',
      '.....Ssd...ssd......',
      '.....LLl...llt......',
      '....................',
      '....................'
    ]},
    // Crouched speedy Skaven / Ghoul stance (lean forward, agile claws, dy=+1)
    crouch: { dy: 1, g: [
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '.....AAJjjjjaa......',
      '....SSJjjajjuSS.....',
      '....sdJjjjjjusd.....',
      '......lLLlllt.......',
      '.....Jju...Jju......',
      '....Ssd.....ssd.....',
      '....sdd.....sdd.....',
      '...SSs.......ssd....',
      '....................',
      '....................',
      '....................'
    ]}
  };

  // Race heads (positioned for dy=0 at y=3..8; automatically shifts down for dwarf +2 / stunty +4!)
  const HEAD = {
    human: [
      '....................',
      '....................',
      '....................',
      '.......SSSSsd.......',
      '......SSssssdd......',
      '......SkSssskd......',
      '......Ssssssdd......',
      '.......ssddds.......',
      '....................'
    ],
    elf: [
      '....................',
      '....................',
      '....................',
      '.......SSSSsd.......',
      '....SSsSssssdsSS....',
      '.....ssSkssskss.....',
      '......Ssssssdd......',
      '.......ssddds.......',
      '....................'
    ],
    dwarf: [
      '....................',
      '....................',
      '....................',
      '.......SSSSsd.......',
      '......SSssssdd......',
      '......SkSssskd......',
      '.....HHHhHHhhhe.....',
      '.....HHhHhhHhhe.....',
      '......HhHhhHhe......',
      '......HhhHhhhe......',
      '.......hHhhhe.......',
      '........hhhe........'
    ],
    cdwarf: [
      '....................',
      '....................',
      '....................',
      '....................',
      '.......SSSSsd.......',
      '......SkEkSkEd......',
      '......Swsddswd......',
      '.....HHHyyyyhhe.....',
      '.....HHhHyyHhhe.....',
      '......HhHyyHhe......',
      '......HhhHhhhe......',
      '.......hHhhhe.......'
    ],
    orc: [
      '....................',
      '....................',
      '....................',
      '......SSSSssdd......',
      '....SsSssssssdss....',
      '.....sSkEsSkEsd.....',
      '.....SwSssssdwS.....',
      '......SwddddwS......',
      '....................'
    ],
    goblin: [
      '....................',
      '....................',
      '....................',
      '.......SSSSsd.......',
      '...SSssSssssdssSS...',
      '....ssSkEsSkEss.....',
      '......Ssskssdd......',
      '.......ssddds.......',
      '....................'
    ],
    ngoblin: [
      '....................',
      '.........Jj.........',
      '........Jjj.........',
      '.......Jjjju........',
      '......Jjjjjju.......',
      '....SsJkkEkkJuSs....',
      '.....sJkkkkkJss.....',
      '......Jjjjjju.......',
      '....................'
    ],
    snot: [
      '....................',
      '....................',
      '....................',
      '.......SSSSsd.......',
      '..SSsssSssssdsssSS..',
      '....ssSkEsSkEss.....',
      '......Swwwwwdd......',
      '.......ssddds.......',
      '....................'
    ],
    gnoblar: [
      '....................',
      '....................',
      '....................',
      '.......SSSSsd.......',
      '..SSsssSssssdsssSS..',
      '....ssSkSssskss.....',
      '......SsSSssdd......',
      '.......sSSdds.......',
      '....................'
    ],
    gnome: [
      '....................',
      '....................',
      '....................',
      '.......SSSSsd.......',
      '......SkSssskd......',
      '......SssPPssd......',
      '.....wwwwwmwwww.....',
      '......wwwwmwww......',
      '.......wwwwww.......',
      '........wwww........'
    ],
    skaven: [
      '....................',
      '....................',
      '.....SS......SS.....',
      '.....SpsSSSSspS.....',
      '......SSssssdd......',
      '......SkEsSkEd......',
      '.......Sssssd.......',
      '........spps........',
      '........w..w........'
    ],
    skink: [
      '....................',
      '........A..A........',
      '.......AAaaAA.......',
      '......SSSSssdd......',
      '......SYkssSYk......',
      '......Ssssssdd......',
      '.......ssddds.......',
      '....................',
      '....................'
    ],
    saurus: [
      '....................',
      '.......A.AA.A.......',
      '......AAaaaaAA......',
      '.....SSSSssssdd.....',
      '.....SYkSsssSYk.....',
      '.....Ssssssssdd.....',
      '.....Swskkkkswd.....',
      '......ssddddss......',
      '....................'
    ],
    beast: [
      '....................',
      '....w..........w....',
      '....ww........ww....',
      '.....w.SSSSsd.w.....',
      '......SSssssdd......',
      '......SkEsSkEd......',
      '......SHHhhHhd......',
      '.......Hkhkhd.......',
      '....................'
    ],
    khornegor: [
      '....................',
      '...w............w...',
      '...ww..........ww...',
      '....ww.SSSSsd.ww....',
      '......SSssssdd......',
      '......SkEsSkEd......',
      '......SHHhhHhd......',
      '.......Hhyyh........',
      '....................'
    ],
    pestigor: [
      '....................',
      '...w................',
      '...ww..........w....',
      '....ww.SSSSsd.w.....',
      '......SSssssdd......',
      '......SkEsSkEd......',
      '......SGHhhHhd......',
      '.......Hhhhhd.......',
      '....................'
    ],
    skel: [
      '....................',
      '....................',
      '....................',
      '.......SSSSsd.......',
      '......SSssssdd......',
      '......SkEkSkEd......',
      '.......SsSkSs.......',
      '.......SkSkSd.......',
      '....................'
    ],
    zombie: [
      '....................',
      '....................',
      '....................',
      '......SSkSssdd......',
      '......SwksSkkd......',
      '......SsssSkkd......',
      '......Ssssssdd......',
      '.......skkPds.......',
      '....................'
    ],
    ghoul: [
      '....................',
      '....................',
      '....................',
      '......SSSSssdd......',
      '....SsSssssssdss....',
      '......SkEsSkEd......',
      '......Swskkswd......',
      '.......ssddds.......',
      '....................'
    ],
    vamp: [
      '....................',
      '....................',
      '.......kkkkkk.......',
      '......kkSSSSkk......',
      '.....sSSkSSkSSs.....',
      '......SkEkSkEd......',
      '......Ssssssdd......',
      '.......swddws.......',
      '....................'
    ],
    thrall: [
      '....................',
      '....................',
      '.......HHHHhh.......',
      '......HHhhhhhe......',
      '......SSssssdd......',
      '......SkSssskd......',
      '......Ssssssdd......',
      '.......ssddrr.......',
      '....................'
    ]
  };

  // Headgear & Helmets (drawn over HEAD at same dy!)
  const HAT = {
    none: null,
    cap: [
      '....................',
      '....................',
      '.......JJAAjj.......',
      '......JJJAAjju......',
      '......Jjjjjjju......'
    ],
    fbhelm: [
      '....................',
      '....................',
      '.......JJAAjj.......',
      '......JJJAAjju......',
      '......JjjAAjju......',
      '......J......u......',
      '......Mmmmmmmn......',
      '.......M.mm.n.......'
    ],
    helm: [
      '....................',
      '....................',
      '......JJJAAjju......',
      '.....JJjjAAjjju.....',
      '.....JjjjAAjjju.....'
    ],
    bhelm: [
      '....................',
      '....AA........AA....',
      '.....AJJJAAjjuA.....',
      '.....JJjjAAjjju.....',
      '.....JjjjAAjjju.....'
    ],
    whelm: [
      '....................',
      '...AA..........AA...',
      '....AA.JJjjju.AA....',
      '.....AAJjjjjuAA.....',
      '......JJjjjjju......'
    ],
    band: [
      '....................',
      '....................',
      '....................',
      '......JJJJjjjuA.....',
      '...............AA...'
    ],
    pot: [
      '....................',
      '........MMMM........',
      '......MMmmmmnn......',
      '.....MMmmmmmmnn.....',
      '....MMmmmmmmmmnn....'
    ],
    knight: [
      '....................',
      '.......AAAAAA.......',
      '......JJJAAjju......',
      '......JJJAAjju......',
      '......JkkAAkku......',
      '......JjjAAjju......',
      '......JjjAAjju......',
      '.......JjAAju.......'
    ],
    grail: [
      '.......YYYYYY.......',
      '........YYYY........',
      '......JJJyyjju......',
      '......JJJyyjju......',
      '......JkkAAkku......',
      '......JjjAAjju......',
      '......JjjAAjju......',
      '.......JjAAju.......'
    ],
    guardhelm: [
      '....................',
      '.......JJjjju.......',
      '......MMmJJmnn......',
      '......MMmJJmnn......',
      '......MkkJJkkn......',
      '......MmmJJmnn......',
      '......MmmJJmnn......',
      '.......MmJJmn.......'
    ],
    cavalier: [
      '.............AAA....',
      '............AAaaa...',
      '......JJJJjjju......',
      '....JJJJJJjjjuuu....'
    ],
    chaoshelm: [
      '...w............w...',
      '...ww..........ww...',
      '....wwJJJAAjjuww....',
      '......JJJAAjju......',
      '......JkEkSkEu......',
      '......Jjjkkjju......',
      '......Jjjkkjju......',
      '.......Jjkkju.......'
    ],
    khorne: [
      '...JJ..........JJ...',
      '...JJA........AJJ...',
      '....JJA......AJJ....',
      '.....JJJAAAAJJJ.....',
      '......JjjAAjju......',
      '......JkEkSkEu......',
      '......Jjjjjjju......',
      '.......Jjjjju.......'
    ],
    cdhat: [
      '.......JJjjju.......',
      '......JAAAAAAu......',
      '......JJjjjjju......',
      '....AAJAAAAAAuAA....',
      '.....AJjjjjjjuA.....'
    ],
    cdflame: [
      '.........!!.........',
      '........!YR!........',
      '.......RRYRRr.......',
      '......JJJAAjju......',
      '......JjjAAjju......'
    ],
    viking: [
      '....w..........w....',
      '...ww..........ww...',
      '....w.MMMAAmnn.w....',
      '......MMmAAmnn......',
      '......MmmAAmnn......'
    ],
    valkyrie: [
      '..ww............ww..',
      '...www........www...',
      '....wwJJJAAjjuww....',
      '......JjjAAjju......',
      '......JjjAAjju......'
    ],
    hehelm: [
      '.........AA.........',
      '........JAAu........',
      '.......JJAAju.......',
      '......JJJAAjju......',
      '......JjjAAjju......'
    ],
    phoenix: [
      '......A..AA..A......',
      '.....AAAJAAuAAA.....',
      '......AAJAAuAA......',
      '......JJJAAjju......',
      '......JjjAAjju......'
    ],
    dragon: [
      '...AA....AA....AA...',
      '....AA..JAAu..AA....',
      '.....AAJJAAjuAA.....',
      '......JJJAAjju......',
      '......JjjAAjju......'
    ],
    lion: [
      '....................',
      '.....ww......ww.....',
      '....wwwwwwwwwwww....',
      '...wwwmmmmmmmmwww...',
      '...ww..........ww...'
    ],
    eagle: [
      '....A..A.AA.A..A....',
      '.....AAaaAAaaAA.....',
      '......AAaaaaAA......',
      '......JJJJjjju......'
    ],
    python: [
      '....................',
      '........AAAA........',
      '......JJJAAjju......',
      '.....JJjjAAjjju.....',
      '.....Jjjjjjjjju.....'
    ],
    piranha: [
      '.........AA.........',
      '........AAAa........',
      '.......AAaaa........',
      '......JJJJjjju......'
    ],
    jaguar: [
      '....................',
      '.....JJ......JJ.....',
      '.....JAJjjjJAJu.....',
      '.....JjjjAjjjju.....'
    ],
    gnomecap: [
      '..........AA........',
      '.........JJju.......',
      '........JJjjju......',
      '.......JJjjjjju.....',
      '......JJjjjjjjju....'
    ],
    crown: [
      '....................',
      '......A..AA..A......',
      '......AAaAAaAA......',
      '......AAaaaaAA......'
    ],
    nemes: [
      '....................',
      '......JJJJjjju......',
      '.....JAAAaaAAAu.....',
      '.....JJjjjjjjju.....',
      '.....JA......Au.....',
      '.....Jj......ju.....',
      '.....JA......Au.....',
      '.....Jj......ju.....'
    ],
    assassin: [
      '....................',
      '....................',
      '......JJJJjjju......',
      '.....JAAAaaAAAu.....',
      '.....Jjjjjjjjju.....',
      '....................',
      '......Jjjjjjju......',
      '.......Jjjjju.......'
    ],
    collar: [
      '....................',
      '....................',
      '....................',
      '....................',
      '...uu..........uu...',
      '...uJu........uJu...',
      '....uJu......uJu....',
      '.....uJ......Ju.....'
    ]
  };

  // Held Role Props (football, shield, dagger, axe, speed trail, flame, blitz gauntlet)
  const PROP = {
    none: null,
    ball: [
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '...............FFw..',
      '..............FFwFf.',
      '..............Fff...'
    ],
    shield: [
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '..............AAAa..',
      '..............Aaaab.',
      '..............Aaaab.',
      '..............Aaaab.',
      '...............aab..',
      '................b...'
    ],
    dagger: [
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '.................MM.',
      '................MMm.',
      '...............MMm..',
      '..............MMm...',
      '.............LLl....',
      '............llt.....'
    ],
    axe: [
      '....................',
      '....................',
      '....................',
      '....................',
      '...............MMM..',
      '..............MMmmM.',
      '..............MMmmM.',
      '...............lmn..',
      '...............l....',
      '...............l....',
      '...............l....',
      '...............l....',
      '...............t....'
    ],
    flame: [
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '................!...',
      '...............!Y!.*',
      '..............!RYR!.',
      '..............RRYRr.',
      '...............RRr..'
    ],
    wing: [
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '..~.................',
      '.~~.................',
      '..~.................'
    ],
    spike: [
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '...............MM...',
      '..............MMm...',
      '.............MMm....'
    ]
  };

  /* ============================================================================
     50 HAND-PIXELED FULL-BODY BESPOKE 20×20 SPRITES
     (Every Monster, Secret Weapon, Contraption, Animal & Iconic Blood Bowl Star!)
     ============================================================================ */
  const BESPOKE = {
    // FANATIC: Full-body spinning whirlwind of death swinging a MASSIVE spiked cast-iron ball & chain!
    'Fanatic': { pal: makePal('#6ea336','#3b4368','#4f46e5','#eab308','#facc15'), g: [
      '....................',
      '...~~~~~~~~~~~~.....',
      '..~............~....',
      '......JJ............',
      '.....JJju.......M...',
      '....JJjjju....M.n.M.',
      '....JkkEku.....nkn..',
      '...JJjjjjju...nMknn.',
      '..~JJjjjjjuM.mMknkk.',
      '...~JJjjju..m.nkkkk.',
      '....Jjjjju....M.n.M.',
      '..~~~Jjjju......M...',
      '.....Jjjjju.........',
      '....~Jjjjjju........',
      '.....llt.llt........',
      '.~~~~~~~~~~~~~......',
      '....~~~~~~~~~~......',
      '....................',
      '....................',
      '....................'
    ]},

    // LOONEY: Full-body braced goblin revving a HUGE toothed steel chainsaw with yellow sparks!
    'Looney': { pal: makePal('#6ea336','#3f6212','#dc2626','#eab308','#38bdf8'), g: [
      '....................',
      '....................',
      '................*...',
      '...............*!*..',
      '.....SSss.....MMm*..',
      '..SsSsssssS..MMmm...',
      '...sSCEsCEs.MMmm....',
      '....Sssssd.MMmm.....',
      '.....ssss.MMmm......',
      '....RRRRrMMmm.......',
      '...SRRRyRMmm........',
      '...sRRRRRRr.........',
      '....sRRRrr..........',
      '.....Jjjju..........',
      '.....Ssd.ssd........',
      '....Ssd...ssd.......',
      '....LLl...llt.......',
      '....llt...ttt.......',
      '....................',
      '....................'
    ]},

    // BOMMA: Full-body wide-stance goblin hefting a GIANT black cast-iron sizzling bomb overhead!
    'Bomma': { pal: makePal('#6ea336','#3f6212','#334155','#f97316','#ef4444'), g: [
      '..............*.....',
      '.........n...*!*....',
      '.......nnkk.L!*.....',
      '......nMkkkkL.......',
      '.....nMnkkkkk.......',
      '.....nkkkkkkk.......',
      '.....kkkkkkkk.......',
      '......kkkkkk........',
      '....SS.SSsd.SS......',
      '..SsSssSssdsSsS.....',
      '...sSSkEsSkESs......',
      '.....Swwwwsd........',
      '......Jjjju.........',
      '......Jjjju.........',
      '.....Ssd.ssd........',
      '.....ssd.ssd........',
      '....LLl...llt.......',
      '....llt...ttt.......',
      '....................',
      '....................'
    ]},

    // DOOM DIVER: Full-body aviator goblin soaring head-first on giant spread bat-glider wings!
    'Doom Diver': { hover: true, pal: makePal('#6ea336','#78350f','#b45309','#eab308','#38bdf8'), g: [
      '....................',
      '....................',
      '....................',
      '..LL...........LL...',
      '.LLLLL.......LLLLL..',
      '.LLlllLL...LLlllLL..',
      '.LLllllLLLLLllllLL..',
      '.LllltLLsssLLtlllL..',
      '..LlltlSCECSltllL...',
      '..LlltlSsssdltllL...',
      '...Lll.tLlltl.llL...',
      '...Ll...Jjjj...lL...',
      '.......SJjjjS.......',
      '........SsdS........',
      '.......Ss..sS.......',
      '......LLl..llt......',
      '....................',
      '....................',
      '....................',
      '....................'
    ]},

    // POGOER: Full-body helmeted goblin balanced high on a giant yellow coiled pogo stick!
    'Pogoer': { pal: makePal('#6ea336','#3f6212','#ca8a04','#eab308','#ef4444'), g: [
      '....................',
      '.......JJjjju.......',
      '......JJjjjjju......',
      '...SsSssssssdsS.....',
      '....sSkEsSkEss......',
      '......Sssssd........',
      '.....SSJjjjSS.......',
      '.....sSJjjjSs.......',
      '......YYJJYY........',
      '.......YjjY.........',
      '.......YssY.........',
      '......LLYYll........',
      '........YY..........',
      '.......wwww.........',
      '........YY..........',
      '.......wwww.........',
      '........YY..........',
      '.......MMMM.........',
      '....................',
      '....................'
    ]},

    // 'OOLIGAN: Full-body red-mohawk punk goblin in striped scarf blasting a gold megaphone!
    "'Ooligan": { pal: makePal('#6ea336','#dc2626','#991b1b','#eab308','#ef4444'), g: [
      '....................',
      '.......RR...........',
      '......RRr...........',
      '......SSss..........',
      '...SsSsssssS........',
      '....sSkEsSkEs.......',
      '.....Ssssssd....*...',
      '......sssss...YY....',
      '.....YyRyYy.YYYY.*..',
      '....SSJjjjYYYYYY....',
      '....sdJjjjYYYYYY.*..',
      '......Jjjju.YYYY....',
      '......Jjjju...YY....',
      '......lLLlt.....*...',
      '.....Ssd.ssd........',
      '.....ssd.ssd........',
      '....LLl...llt.......',
      '....llt...ttt.......',
      '....................',
      '....................'
    ]},

    // CAVE SQUIG: Full-body giant bouncing red toothy ball-monster on 2 clawed legs!
    'Cave Squig': { pal: makePal('#dc2626','#facc15','#991b1b','#facc15','#facc15'), g: [
      '....................',
      '.......Y..Y.........',
      '......YYyyYY........',
      '.....RRRRrrrr.......',
      '....RRRRrrrrrq......',
      '...RRRRErrERrrq.....',
      '...RRRrrrrrrrq......',
      '..RRRwwwwwwwwrq.....',
      '..RRwkwwkwwkwrrq....',
      '..RRkkkkkkkkkrrq....',
      '..RRkkkkkkkkkrrq....',
      '...Rkwkkkkkwkrq.....',
      '...RRwwwwwwwrrq.....',
      '....RRrrrrrrrq......',
      '.....rrq..rrq.......',
      '....rrq....rrq......',
      '...wrrq....rrqw.....',
      '...w..w....w..w.....',
      '....................',
      '....................'
    ]},

    // SQUIG HOPPER: Full-body Night Goblin riding on top of a leaping red Cave Squig!
    'Squig Hopper': { pal: makePal('#dc2626','#4338ca','#4338ca','#facc15','#facc15'), g: [
      '.........J..........',
      '........JJj.........',
      '.......JJjju........',
      '......JkkEkkJ.......',
      '......JJjjjju.......',
      '.....JjjjJjjju......',
      '.....RRRRrrrr.......',
      '....RRRRErERrq......',
      '...RRRwwwwwwrrq.....',
      '...RRwkkwkkwrrq.....',
      '...RRkkkkkkkrrq.....',
      '...RRkwkkkwkrrq.....',
      '....RRwwwwwrrq......',
      '.....RRrrrrrq.......',
      '.....rrq..rrq.......',
      '....rrq....rrq......',
      '...wrrq....rrqw.....',
      '....................',
      '....................',
      '....................'
    ]},

    // SQUIG HERDER: Full-body hooded Night Goblin jabbing a tall 3-pronged golden trident!
    'Squig Herder': { pal: makePal('#6a9938','#3b4368','#3b4368','#eab308','#facc15'), g: [
      '....................',
      '........J......Y.Y.Y',
      '.......JJj.....Y.Y.Y',
      '......JJjju....YYYYY',
      '.....JJjjjju.....y..',
      '...SsJkkEkkJs....y..',
      '....sJkkkkkJs....y..',
      '.....JJjjjju.....y..',
      '....JJjjjjjju...Sy..',
      '....JJjjjjjjjuSSy...',
      '....Jjjjjjjjju..y...',
      '....Jjjjjjjjju..y...',
      '....Jjjjjjjjju..y...',
      '....Jjjjjjjjju..y...',
      '...JJjjjjjjjju..y...',
      '...Jjjjjjjjjju..y...',
      '....Ssd...ssd...y...',
      '....llt...ttt.......',
      '....................',
      '....................'
    ]},

    // SQUIG WRANGLER: Full-body hooded Night Goblin swinging heavy steel chain & orange capture ring!
    'Squig Wrangler': { pal: makePal('#6a9938','#4338ca','#4338ca','#f97316','#f97316'), g: [
      '....................',
      '........J...........',
      '.......JJj.....RRR..',
      '......JJjju...R...R.',
      '.....JJjjjju..R...R.',
      '...SsJkkEkkJs..RRR..',
      '....sJkkkkkJs....M..',
      '.....JJjjjju.....m..',
      '....JJjjjjjju...M...',
      '....JJjjjjjjjuSSm...',
      '....JjjjjjjjjuM.....',
      '....Jjjjjjjjju......',
      '....Jjjjjjjjju......',
      '....Jjjjjjjjju......',
      '...JJjjjjjjjju......',
      '...Jjjjjjjjjju......',
      '....Ssd...ssd.......',
      '....llt...ttt.......',
      '....................',
      '....................'
    ]},

    // FUN HOPPA: Tiny full-body Snotling bouncing on a bright yellow coiled spring!
    'Fun Hoppa': { pal: makePal('#82b83a','#4d7c0f','#b45309','#facc15','#ef4444'), g: [
      '....................',
      '....................',
      '.......SSss.........',
      '....SsSsssssS.......',
      '.....sSkEsSkEs......',
      '......Swwwwsd.......',
      '.....SSJjjjSS.......',
      '......SJjjjS........',
      '.......YYYY.........',
      '........YY..........',
      '.......wwww.........',
      '........YY..........',
      '.......wwww.........',
      '........YY..........',
      '.......wwww.........',
      '........YY..........',
      '.......YYYY.........',
      '....................',
      '....................',
      '....................'
    ]},

    // STILTY RUNNA: Tiny full-body Snotling perched high on TWO tall wooden stilts!
    'Stilty Runna': { pal: makePal('#82b83a','#4d7c0f','#b45309','#eab308','#ef4444'), g: [
      '....................',
      '.......SSss.........',
      '....SsSsssssS.......',
      '.....sSkEsSkEs......',
      '......Swwwwsd.......',
      '.....SSJjjjSS.......',
      '......SJjjjS........',
      '.......SsdS.........',
      '......L.ss.L........',
      '......L....L........',
      '.....LLL..LLL.......',
      '......l....l........',
      '......l....l........',
      '.....Ll....lL.......',
      '.....l......l.......',
      '.....l......l.......',
      '....lt......lt......',
      '....tt......tt......',
      '....................',
      '....................'
    ]},

    // FUNGUS FLINGA: Tiny full-body Snotling hefting a GIANT spotted red toadstool overhead!
    'Fungus Flinga': { pal: makePal('#82b83a','#4d7c0f','#b45309','#ef4444','#ef4444'), g: [
      '......RRRRrr........',
      '....RRwRRRrwrr......',
      '...RRRRRRwRRRrr.....',
      '...RRwRRRRRRwrr.....',
      '...RRRRRRRRRRrr.....',
      '....qqqqqqqqqq......',
      '.......wwww.........',
      '.......wmmw.........',
      '....SS.wmmw.SS......',
      '..SsSssSSsdsSsS.....',
      '...sSSkEsSkESs......',
      '.....Swwwwsd........',
      '......Jjjju.........',
      '......Jjjju.........',
      '.....Ssd.ssd........',
      '.....ssd.ssd........',
      '....Ssd...ssd.......',
      '....................',
      '....................',
      '....................'
    ]},

    // PUMP WAGON: Full-body rickety wooden battle-cart with iron spikes, big wheels & tiny Snotling!
    'Pump Wagon': { pal: makePal('#82b83a','#92400e','#b45309','#eab308','#ef4444'), g: [
      '....................',
      '....................',
      '.......SSss.........',
      '.....sSsssssS.......',
      '......SkEkSs........',
      '....LLLLLLLLll......',
      '....LlllLlllLl......',
      '..MMLLLLLLLLllMM....',
      '.MMmLlllLlllLlmMM...',
      '..M.LLLLLLLLll.M....',
      '....Llltttttll......',
      '....tttttttttt......',
      '...MMMM....MMMM.....',
      '..MMmmmn..MMmmmn....',
      '..MmYYmn..MmYYmn....',
      '..MMmmmn..MMmmmn....',
      '...nnnn....nnnn.....',
      '....................',
      '....................',
      '....................'
    ]},

    // DEATHROLLER: Full-body Dwarven steamroller with spiked front roller, brass chassis & dwarf pilot!
    'Deathroller': { pal: makePal('#efc29b','#92400e','#c25e0c','#eab308','#1e40af'), g: [
      '..............%%....',
      '.............%%.%...',
      '............MMm.....',
      '......JJj...Mmn.....',
      '.....SSss...Mmn.....',
      '.....HHhh...Mmn.....',
      '....JJJJJJJJJmm.....',
      '...JJjjjjjjjjjju....',
      '...JjjYYjjjjjjju....',
      '...Jjjjjjjjjjjju....',
      '...uuuuuuuuuuuuu....',
      '..MMmMMmMMmMMmMMm...',
      '.MMmMMmMMmMMmMMmMM..',
      'MMmnMMmnMMmnMMmnMMn.',
      '.MMmnMMmnMMmnMMmnM..',
      '..mnnmnnmnnmnnmnn...',
      '....................',
      '....................',
      '....................',
      '....................'
    ]},

    // BULL CENTAUR: Full-body 4-legged charging armored bull rising into horned tall-hatted Chaos Dwarf!
    'Bull Centaur': { pal: makePal('#d8a98a','#1f1b1b','#991b1b','#eab308','#ff6b2b'), g: [
      '....JJjj............',
      '...JAAAAu...........',
      '..wJJjjjuw..........',
      '.w.JAAAAu.w.........',
      '...SSssdd...........',
      '...SkEkEd...........',
      '...HHyyhh...........',
      '...Hhyyhhe..........',
      '..AAJjjjAA..........',
      '..SSJyyjSSLLLLll....',
      '...dJjjjuLLJJJJll...',
      '....LLLLLLLyyyylll..',
      '....LllllllJJJJllt..',
      '....Llllllllllllt...',
      '....Lll.ll..ll.lt...',
      '...Lll..lt..ll..lt..',
      '...kk...kk..kk..kk..',
      '....................',
      '....................',
      '....................'
    ]},

    // OGRE: Full-body massive broad-shouldered brute with iron belly gutplate & club fists!
    'Ogre': { pal: makePal('#d9a679','#4a3525','#6b4a35','#94a3b8','#141210'), g: [
      '....................',
      '......SSSSssdd......',
      '.....SSssssssdd.....',
      '.....SkSssssskd.....',
      '.....Swskkkkswd.....',
      '......SSssssdd......',
      '...SSSJJjjjjjjSSS...',
      '..SSSSJjjjjjjuSSSS..',
      '..SSsSJjMMMMjuSsSS..',
      '..ssddJMMmmMMusssd..',
      '..ssddJMmmmmMusssd..',
      '...dd.Jmmnnmmu.dd...',
      '.....JJjjjjjju......',
      '....JJju...jju......',
      '....Jjj.....jju.....',
      '....LLl.....llt.....',
      '...LLll.....lltt....',
      '...tttt.....tttt....',
      '....................',
      '....................'
    ]},

    // OGRE BLOCKER: Full-body iron-helmed Ogre juggernaut with gleaming gold gutplate!
    'Ogre Blocker': { pal: makePal('#d9a679','#4a3525','#8a4f24','#eab308','#141210'), g: [
      '.........YY.........',
      '.....MMMmYYmnnn.....',
      '.....MMmmYYmnnn.....',
      '.....SkSssssskd.....',
      '.....Swskkkkswd.....',
      '......SSssssdd......',
      '..MMmSJJjjjjjjSMmn..',
      '..MmnSJjjjjjjuSMmn..',
      '..SSsSJjYYYYjuSsSS..',
      '..ssddJYYyyYYusssd..',
      '..ssddJYyyyyYusssd..',
      '...dd.Jyyzzyyu.dd...',
      '.....JJjjjjjju......',
      '....JJju...jju......',
      '....Mmu.....mnu.....',
      '....MMm.....mmn.....',
      '...MMmm.....mmnn....',
      '...nnnn.....nnnn....',
      '....................',
      '....................'
    ]},

    // OGRE RUNT PUNTER: Full-body Ogre mid-punt kicking a wide-eared green Gnoblar through the air!
    'Ogre Runt Punter': { pal: makePal('#d9a679','#4a3525','#8a4f24','#eab308','#141210'), g: [
      '....................',
      '..............GG....',
      '............gGGGg...',
      '....LLll...gGkGkGg..',
      '...LLlllt...GkkkG...',
      '...SSssdd....GGG....',
      '...SkSskd...*.......',
      '...Sssssd..*........',
      '..SSJjjjuS*.........',
      '..SSJMMjuS..........',
      '..sdJMmjud..........',
      '....Jjjju...........',
      '....Jjjju..mn.......',
      '...Jjj..JJmmnM......',
      '...Jjj...mmnnMM.....',
      '..LLl.....nnnn......',
      '..llt...............',
      '..ttt...............',
      '....................',
      '....................'
    ]},

    // TROLL: Full-body hunched massive-armed teal-green Troll with hanging nose & dangling fists!
    'Troll': { pal: makePal('#5a9481','#7cb39f','#3f6657','#94a3b8','#facc15'), g: [
      '....................',
      '.....SSSSssssdd.....',
      '...SsSssssssssdSs...',
      '....sSkEsSSsSkEs....',
      '.....SssSSSSssd.....',
      '.....SwsSSSSswd.....',
      '....SSssSddSssdd....',
      '..SSSSSsssssssSSSd..',
      '.SSSSssJjjjjjussSSd.',
      '.SSsssSJjjjjjuSssdd.',
      '.SSssddJjjjjjussddd.',
      '.SSsdd..lLLlt..sddd.',
      '.SSsd..SSs.ssd..sdd.',
      '..SSd..Ssd.ssd..sd..',
      '.......Ssd.ssd......',
      '......SSsd.ssdd.....',
      '......sddd.sddd.....',
      '....................',
      '....................',
      '....................'
    ]},

    // TRAINED TROLL: Full-body hunched Troll wearing steel brow-band & studded iron training collar!
    'Trained Troll': { pal: makePal('#5f9482','#7cb39f','#3b4d3e','#94a3b8','#facc15'), g: [
      '....................',
      '.....MMMMmmmmnn.....',
      '...SsSssssssssdSs...',
      '....sSkEsSSsSkEs....',
      '.....SssSSSSssd.....',
      '.....SwsSSSSswd.....',
      '....MwMMwMMwMMmn....',
      '..SSSSSmmmmmmmSSSd..',
      '.SSSSssJjjjjjussSSd.',
      '.SSsssSJjjjjjuSssdd.',
      '.SSssddJjjjjjussddd.',
      '.SSsdd..lLLlt..sddd.',
      '.SSsd..SSs.ssd..sdd.',
      '..SSd..Ssd.ssd..sd..',
      '.......Ssd.ssd......',
      '......SSsd.ssdd.....',
      '......sddd.sddd.....',
      '....................',
      '....................',
      '....................'
    ]},

    // MINOTAUR: Full-body hulking bull-monster with sweeping curved horns, gold nose-ring & hooves!
    'Minotaur': { pal: makePal('#78472b','#a87351','#8c2020','#eab308','#ef4444'), g: [
      '.w................w.',
      '.ww..............ww.',
      '..ww...SSSSsd...ww..',
      '...ww.SSssssdd.ww...',
      '.....SSkEsSkEdd.....',
      '.....SSSHHHhddd.....',
      '......SHHYYHhd......',
      '..SSSSSJJyyJJSSSSd..',
      '.SSSSssJjjjjjussSSd.',
      '.SSssddJjjjjjussddd.',
      '.SSsd..yYYYYz..sddd.',
      '..sd...Jjjjju...sd..',
      '......SSs..ssd......',
      '.....SSsd..ssdd.....',
      '.....sdd....sdd.....',
      '.....kkk....kkk.....',
      '.....k.k....k.k.....',
      '....................',
      '....................',
      '....................'
    ]},

    // KROXIGOR: Full-body towering crocodile-snouted Aztec lizard titan with gold crest & tail!
    'Kroxigor': { pal: makePal('#187a6b','#f59e0b','#115e59','#eab308','#facc15'), g: [
      '......Y..YY..Y......',
      '.....YYyyYYyyYY.....',
      '.....SSSSssssdd.....',
      '.....SYkSsssSYk.....',
      '....SSssssssssdd....',
      '....Swswskkswswd....',
      '.....SSssssssdd.....',
      '..SSSSSYYyyYYSSSSd..',
      '.SSSSssJjjjjjussSSd.',
      '.SSssddJjjjjjussddd.',
      '.SSsd..YYYYYY..sddd.',
      '.w..d..Jjjjju..d..w.',
      '....S.SSs..ssd......',
      '...SsSSsd..ssdd.....',
      '..SSsSsd....ssdd....',
      '......sdd..sddd.....',
      '.....wsdd..sddw.....',
      '....................',
      '....................',
      '....................'
    ]},

    // ALTERN FOREST TREEMAN: Full-body ancient oak Ent with sturdy root-legs & autumn-moss canopy!
    'Altern Forest Treeman': { pal: makePal('#7c5434','#65a30d','#5c3c22','#ca8a04','#facc15'), g: [
      '.....GGGGggYYYY.....',
      '...GGGGGggggYYYYY...',
      '..GGGGGggggggYYYyy..',
      '..GGGGggggggggyyzz..',
      '...gggggSSSSsgggg...',
      '.....SSSssssdd......',
      '....SSkEsSSkEdd.....',
      '..SSSssssssssdSSS...',
      '.SSSsdSskkkksdSSSd..',
      '.SSsd.SSgGGgSS.ssd..',
      '.SSd..SSsggssS..sd..',
      '.sd...SSssssdd...d..',
      '.....SSSssssddd.....',
      '....SSss....ssdd....',
      '...SSsd......ssdd...',
      '..SSsd........ssdd..',
      '..sdd..........sdd..',
      '....................',
      '....................',
      '....................'
    ]},

    // LOREN FOREST TREEMAN: Full-body emerald woodland spirit Ent with glowing emerald eyes!
    'Loren Forest Treeman': { pal: makePal('#66452b','#16a34a','#4d321d','#22c55e','#86efac'), g: [
      '.....GGGGggGGGG.....',
      '...GGGGGggggGGGGG...',
      '..GGGGGggggggGGGgg..',
      '..GGGGggggggggggvv..',
      '...gggggSSSSsgggg...',
      '.....SSSssssdd......',
      '....SSkEsSSkEdd.....',
      '..SSSssssssssdSSS...',
      '.SSSsdSskkkksdSSSd..',
      '.SSsd.SSgGGgSS.ssd..',
      '.SSd..SSsggssS..sd..',
      '.sd...SSssssdd...d..',
      '.....SSSssssddd.....',
      '....SSss....ssdd....',
      '...SSsd......ssdd...',
      '..SSsd........ssdd..',
      '..sdd..........sdd..',
      '....................',
      '....................',
      '....................'
    ]},

    // RAT OGRE: Full-body hunched massive mutant Skaven brute with glowing green warpstone spikes & tail!
    'Rat Ogre': { pal: makePal('#8a6f5d','#4a3b31','#5b21b6','#a3e635','#a3e635'), g: [
      '....................',
      '....S..........S....',
      '....Ss.SSSSsd.sS....',
      '..G..SSSssssdd..G...',
      '..Gg.SSkEsSkEd.gG...',
      '...Gg..Sspps..gG....',
      '...GGgSws..swgGG....',
      '..SSSSJJjjjjjuSSSd..',
      '.SSSSsJjjjjjjuSSSd..',
      '.SSssdJjjjjjjuSsdd..',
      '.SSsd..lLLlllt.sdd..',
      '.w..d..Ssd.ssd.d..w.',
      '..P...SSd...ssd.....',
      '..Pp..Ssd...ssd.....',
      '...Pp.sdd...sdd.....',
      '.....wsdd...sddw....',
      '....................',
      '....................',
      '....................',
      '....................'
    ]},

    // GUTTER RUNNER: Full-body crouched purple-hooded ninja rat with glowing red eyes & green warp-blade!
    'Gutter Runner': { pal: makePal('#7c6350','#2e231a','#4c1d95','#a3e635','#ef4444'), g: [
      '....................',
      '....................',
      '.....SS......SS.....',
      '.....SsJJJJjjsS.....',
      '......JJjjjjju......',
      '......JkkEkEku......',
      '......JJjjjjju......',
      '.......Jjjjju....G..',
      '.....JJjjjjjju..GGg.',
      '....JJjjjjjjju.GGg..',
      '..P.SSJjjjjjjuGGg...',
      '..Pp..JjjjjjuSSg....',
      '...p..lLLlllt.......',
      '...PpJju...Jju......',
      '....SJju...jju......',
      '....ssd.....ssd.....',
      '...SSs.......ssd....',
      '....................',
      '....................',
      '....................'
    ]},

    // BLOATER: Full-body swollen Nurgle juggernaut with rusted trefoil helm, single horn & green pus belly!
    'Bloater': { pal: makePal('#6d8734','#a3e635','#465924','#a3e635','#a3e635'), g: [
      '....w...............',
      '....ww.MMmmnn.......',
      '.....wMMmmmmnn......',
      '......MmmGmmnn......',
      '......MmGmGmnn......',
      '......Mmmmmmnn......',
      '...MMmJJjjjjjuMMn...',
      '..MMmnJjjjjjjuMmnn..',
      '..JjjjJSGGGGSuJjuu..',
      '..JjjjSGgGGggSJjuu..',
      '..Ssd.SGggGggS.sdd..',
      '...d..SSggggdd..d...',
      '.....JJjjjjjju......',
      '....JJju...jju......',
      '....Mmu.....mnu.....',
      '....MMm.....mmn.....',
      '...MMmm.....mmnn....',
      '....................',
      '....................',
      '....................'
    ]},

    // ROTSPAWN: Full-body writhing Nurgle Chaos Spawn with huge cyclops eye, fang maw & 6 tentacles!
    'Rotspawn': { pal: makePal('#75943a','#fef08a','#465924','#a3e635','#fef08a'), g: [
      '....G..........G....',
      '...Gg..........gG...',
      '....Gg.SSSSsd.gG....',
      '.....SSssssssdd.....',
      '..G..SSsYYYYssd..G..',
      '.Gg.SSsYYkkYYssd.gG.',
      '..GgSSsYYYYYYssdgG..',
      '...GSSssssssssddG...',
      '....SSwwwwwwwwdd....',
      '....Sswkwkkwkwdd....',
      '....Sskkkkkkkkdd....',
      '....SSswwwwwwsdd....',
      '...SSssGssssGssdd...',
      '..SSss..SssS..ssdd..',
      '.SSsd..SS..SS..ssdd.',
      '.ssd...sd..sd...sdd.',
      '..d.............sd..',
      '....................',
      '....................',
      '....................'
    ]},

    // BLOODSPAWN: Full-body monstrous horned crimson Khorne daemon-beast with giant lobster pincer-claw!
    'Bloodspawn': { pal: makePal('#b91c1c','#eab308','#5c0d0d','#eab308','#fde047'), g: [
      '..Y..............Y..',
      '..YY............YY..',
      '...YY..RRRRrr..YY...',
      '....YYRRRrrrrrYY....',
      '.....RRkEsSkErr.....',
      '.....RRrrrrrrrq.....',
      '.....Rwrrrrrrwq.....',
      '..RRRRJJjjjjjuRRr...',
      '.RRRRrJjjjjjjuRRR...',
      '.RRrrqJjjjjjjuRRrr..',
      '.RRrq..YYYYYY..RRR..',
      '..rq...Jjjjju..RRrr.',
      '......RRr..rrq..RRR.',
      '.....RRrq..rrqq.RRr.',
      '.....rrq....rrq..Rr.',
      '.....kkk....kkk.....',
      '.....k.k....k.k.....',
      '....................',
      '....................',
      '....................'
    ]},

    // VARGHEIST: Full-body winged vampire bat-fiend with HUGE spread crimson bat wings!
    'Vargheist': { pal: makePal('#8f7a85','#6b122b','#6b122b','#ef4444','#ef4444'), g: [
      '....................',
      '.....S........S.....',
      '.....Ss.SSsd.sS.....',
      '.RR...SSSssdd...RR..',
      'RRRRr.SkEkSkE.rRRRR.',
      'RRrrqq.Sssssd.qqrrRR',
      'RRrrqqSSwddwSSqqrrRR',
      'RRrrq.SSssssdd.qrrRR',
      '.Rrq..SSsrrsdd..qrR.',
      '.Rrq..SSssssdd..qrR.',
      '..q....SSssdd....q..',
      '.......Ssdssd.......',
      '......SSd..sdd......',
      '......Ssd..sdd......',
      '.....SSd....sdd.....',
      '.....w.w....w.w.....',
      '....................',
      '....................',
      '....................',
      '....................'
    ]},

    // WEREWOLF: Full-body lunging grey wolf-beast with glowing yellow eyes, bushy tail & silver claws!
    'Werewolf': { pal: makePal('#6b7280','#cbd5e1','#4a3c5e','#facc15','#facc15'), g: [
      '....................',
      '.....S........S.....',
      '.....Ss.SSsd.sS.....',
      '......SSSssdd.......',
      '......SkEkSkE.......',
      '......SSwwwsd.......',
      '.......Swkww........',
      '.....SSJJjjjjuSS....',
      '....SSSJJjjjjuSSMM..',
      '...SSsdJjjjjju.MMM..',
      '...ssd.Jjjjjju..MM..',
      '..SS...lLLlllt......',
      '..Ssd.SSs..SSs......',
      '...sdSSd....ssd.....',
      '....SSd......ssd....',
      '....w.w......w.w....',
      '....................',
      '....................',
      '....................',
      '....................'
    ]},

    // ULFWERENER: Full-body hulking frost-white Norse wolf-beast with icy blue eyes & frost claws!
    'Ulfwerener': { pal: makePal('#cbd5e1','#f8fafc','#2c5c8f','#38bdf8','#38bdf8'), g: [
      '....................',
      '.....S........S.....',
      '.....Ss.SSsd.sS.....',
      '......SSSssdd.......',
      '......SkEkSkE.......',
      '......SSwwwsd.......',
      '.......Swkww........',
      '....SSSJJjjjjuSSS...',
      '...SSSSJJjjjjuSSCC..',
      '..SSssdJjjjjju.CCC..',
      '..ssdd.Jjjjjju..CC..',
      '..SS...lLLlllt......',
      '..Ssd.SSs..SSs......',
      '...sdSSd....ssd.....',
      '....SSd......ssd....',
      '....w.w......w.w....',
      '....................',
      '....................',
      '....................',
      '....................'
    ]},

    // YHETEE: Full-body massive shaggy snow-white frost monster with cyan ice horns & ice claws!
    'Yhetee': { pal: makePal('#e2f1f8','#93c5fd','#bae6fd','#38bdf8','#ffffff'), g: [
      '...C............C...',
      '...Cc..........cC...',
      '....Cc.SSSSsd.cC....',
      '.....SSSssssdd......',
      '....SSSHkEkHddd.....',
      '....SSSHwwwHddd.....',
      '..SSSSSSssssdSSSS...',
      '.SSSSssSssssdSSSss..',
      '.SSssddSssssdSsddd..',
      '.SSsd..SSssdd..sdd..',
      '.CCsd..SSssdd..sCC..',
      '.CCd..SSs..ssd..CC..',
      '.....SSsd..ssdd.....',
      '.....SSd....sdd.....',
      '....SSsd....ssdd....',
      '....C.C......C.C....',
      '....................',
      '....................',
      '....................',
      '....................'
    ]},

    // BEER BOAR: Full-body trotting tusky wild boar on 4 hooves carrying a foaming golden beer mug!
    'Beer Boar': { pal: makePal('#9a643d','#e0a97d','#8d5a36','#d97706','#141210'), g: [
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '.............www....',
      '.....SS..SS.wwwww...',
      '....SSSSSSSSYYYYy...',
      '...SSsssssssYyyYy...',
      '..SSssSkSskSYyyYy...',
      '..SSssSHHHhSYyyy....',
      '..SSsswHkhHwy.......',
      '...SssswHHwdd.......',
      '...SSssssssdd.......',
      '....Ssd..Ssd........',
      '....ssd..ssd........',
      '....kkk..kkk........',
      '....................',
      '....................',
      '....................'
    ]},

    // WOODLAND FOX: Full-body nimble leaping russet orange fox with crisp white chest & fluffy tail!
    'Woodland Fox': { pal: makePal('#ea732e','#f8f5ee','#ea732e','#f8f5ee','#141210'), g: [
      '....................',
      '....................',
      '....................',
      '..........S....S....',
      '.........SwS..SwS...',
      '.........SSssssdd...',
      '.........SkSssskd...',
      '..ww.....Swwwwssd...',
      '.wwwS.....wwkwwd....',
      '.wwSSS...SSwwwdd....',
      '..SSSSS.SSssssdd....',
      '...SSSsdSSssssdd....',
      '.....dddSSssddd.....',
      '.......SSd..SSd.....',
      '......SSd....ssd....',
      '......kk......kk....',
      '....................',
      '....................',
      '....................',
      '....................'
    ]},

    // WRAITH: Full-body floating tattered spectral cyan phantom holding a towering curved reaper scythe!
    'Wraith': { hover: true, pal: makePal('#2c7078','#5ef2e6','#2c7078','#99f6e4','#5ef2e6'), g: [
      '....................',
      '..........CCCCCC....',
      '........CCCCCCCCM...',
      '.......CC.....CCM...',
      '......JJ.......CM...',
      '.....JJju.......m...',
      '....JJjjju......m...',
      '....JkkEku......m...',
      '...JJkkkkJu.....m...',
      '...JJjjjjju....Cm...',
      '...JjjjjjjuCC..Cm...',
      '...Jjjjjjjju....m...',
      '...Jjjjjjjju....m...',
      '...Jjjjjjjju....m...',
      '...Jju.Jju.u....m...',
      '...ju...u.......m...',
      '................m...',
      '....................',
      '....................',
      '....................'
    ]},

    // FLESH GOLEM: Full-body hulking stitched Frankenstein colossus with gleaming steel neck bolts!
    'Flesh Golem': { pal: makePal('#7c9a7c','#3f4f3f','#463b59','#94a3b8','#e2f564'), g: [
      '....................',
      '......SSSSssdd......',
      '.....SSkSkSkSdd.....',
      '.....SSssssssdd.....',
      '.....SkEsSSkEdd.....',
      '....MMsssssssMM.....',
      '....mmSskkkksnm.....',
      '..SSSSJJjjjjjuSSSd..',
      '.SSSSsJjjjjjjuSSSd..',
      '.SSssdJjjjjjjuSsdd..',
      '.SSsd..lLLlllt.sdd..',
      '..sd...Jjjjju...sd..',
      '......JJj..jju......',
      '......Jju..jju......',
      '.....MMm....mmn.....',
      '.....MMm....mmn.....',
      '....MMmm....mmnn....',
      '....................',
      '....................',
      '....................'
    ]},

    // MUMMY: Full-body hulking bandaged undead colossus with gold Pharaoh collar & glowing cyan eyes!
    'Mummy': { pal: makePal('#ede4ce','#a89878','#d6c8a8','#eab308','#38e8d6'), g: [
      '....................',
      '......SSSSssdd......',
      '.....SSddddssdd.....',
      '.....SkEsSSkEdd.....',
      '.....SSssssssdd.....',
      '......SSddddss......',
      '..SSSSYYYYYYYYSSSd..',
      '.SSSSsSSddddSSsSSd..',
      '.SSssdSSssssSSssdd..',
      '.SSsd.SSddddSS.sdd..',
      '..sd..SSssssSS..sd..',
      '......YYYYYYYY......',
      '.....SSss..ssdd.....',
      '.....SSdd..ddss.....',
      '.....SSss..ssdd.....',
      '....SSdd....ddss....',
      '....ssdd....ssdd....',
      '....................',
      '....................',
      '....................'
    ]},

    // TOMB GUARDIAN: Full-body towering gilded Pharaoh-Nemes bandaged titan with turquoise tower shield!
    'Tomb Guardian': { pal: makePal('#e8dbc0','#eab308','#9a6f15','#38e8d6','#38e8d6'), g: [
      '......YYYYyyyy......',
      '.....YCCCCccCCy.....',
      '.....YSSSSssddY.....',
      '....YCSkEkSkEdCY....',
      '....YYSSssssddYY....',
      '....YCYSSddSSYCY....',
      '..YYYYYYYYYYYYCCc...',
      '.YYYyyJJjjjjjuCCcc..',
      '.SSssdJjjjjjjuCyyc..',
      '.SSsd.JjjjjjjuCyyc..',
      '..sd..JjjjjjjuCCcc..',
      '......YYYYYYYY.Ccc..',
      '.....SSss..ssdd.c...',
      '.....SSdd..ddss.....',
      '.....YYyy..yyzz.....',
      '....YYyy....yyzz....',
      '....zzzz....zzzz....',
      '....................',
      '....................',
      '....................'
    ]},

    // CHAMELEON SKINK: Full-body crouched lime-green lizard with curled tail, turret eyes & shooting pink tongue!
    'Chameleon Skink': { pal: makePal('#4ade80','#f97316','#166534','#facc15','#141210'), g: [
      '....................',
      '....................',
      '....................',
      '.......R..R.........',
      '......RRrrRR........',
      '.....SSSSssdd.......',
      '....SYYkssYYkd......',
      '....SYYkssYYkd..p...',
      '.....SsssssssPPpPp..',
      '......Ssssssd..PP...',
      '.....SSJjjjju.......',
      '....SSsJjjjju.......',
      '..SS.sdJjjjju.......',
      '.SSd...lLLllt.......',
      '.SsS..SSd..ssd......',
      '..SS..Ssd..ssd......',
      '.....SSs....ssd.....',
      '....................',
      '....................',
      '....................'
    ]},

    // TROLL SLAYER: Full-body stout bare-chested Dwarf with towering orange mohawk, beard & raised battle-axe!
    'Troll Slayer': { pal: makePal('#efc29b','#ea580c','#efc29b','#2563eb','#141210'), g: [
      '........RR..........',
      '.......RRYr.........',
      '......RRRYrr........',
      '......RRRrrr........',
      '......SSssdd....MM..',
      '......SkSskd...MMMm.',
      '.....RRRRrrrr..MMmm.',
      '.....RRrRRrrr..MMmn.',
      '...SSRRrrRRrrSS.l...',
      '...SSsRrrRrrsSS.l...',
      '...Ssd.RrrRr.sSl....',
      '...sd..RRRRr..ll....',
      '.....AAjjjjjAA.l....',
      '.....Jjj...jju.l....',
      '.....Mmu...mnu......',
      '....LLl.....llt.....',
      '....llt.....ttt.....',
      '....................',
      '....................',
      '....................'
    ]},

    // WARDANCER: Full-body dynamic leaping Wood Elf with towering crimson-gold mohawk & twin silver blades!
    'Wardancer': { pal: makePal('#f3ccb0','#dc2626','#166534','#facc15','#141210'), g: [
      '.........R..........',
      '........RYr.........',
      '.......RRYrr........',
      '......SSsssdd.......',
      '....SsSkssskdSs.....',
      '......Sssssdd.......',
      '..M....ssdds....M...',
      '.MMm..AJjjjja..mMM..',
      '..MMmSSJjjjjSSmMM...',
      '...MMSsJjyjJssMM....',
      '....d..Jjjjju..d....',
      '.......yYYYYz.......',
      '......Jju..Jju......',
      '.....Jju....jju.....',
      '....LLl.....jju.....',
      '....llt......llt....',
      '.............ttt....',
      '....................',
      '....................',
      '....................'
    ]},

    // WITCH ELF: Full-body fierce Dark Elf in crimson bikini armor with flowing hair, tiara & bloody claws!
    'Witch Elf': { pal: makePal('#e8dfee','#4c1d95','#991b1b','#e879f9','#ef4444'), g: [
      '....................',
      '.......A..AA........',
      '......HAAAaHH.......',
      '....HHSSSSssHH......',
      '...HHsSkEsSkEsH.....',
      '...HH.SsssssdHH.....',
      '...H...ssdds..H..R..',
      '......AJjjjja...RR..',
      '.....SSJjjjjSS.RR...',
      '....SS.Sssssd.RR....',
      '....d..Jjjjju.......',
      '.......Jjjjju.......',
      '......Ssd..Ssd......',
      '.....Ssd....ssd.....',
      '.....Jju....jju.....',
      '....JJju....jjju....',
      '....uuu......uuu....',
      '....................',
      '....................',
      '....................'
    ]},

    // DARK ELF ASSASSIN: Full-body sleek masked Druchii killer with shadow cloak & twin angled silver daggers!
    'Dark Elf Assassin': { pal: makePal('#e2d8e8','#1c1726','#3b1f66','#a855f7','#e879f9'), g: [
      '....................',
      '....................',
      '.......JJjjju.......',
      '......JAAaaAAu......',
      '....SsJkEkSkEjsS....',
      '......Jjjjjjju......',
      '.......Jjjjju.......',
      '.....AAJjjjjaAA.....',
      '....SS.Jjjjju.SS....',
      '...MMd.Jjjjju.dMM...',
      '..MMm..Jjjjju..mMM..',
      '..Mm...aAAaab...mM..',
      '......JJj..jju......',
      '.....JJju..jjuu.....',
      '.....jju....jju.....',
      '....kkk......kkk....',
      '....................',
      '....................',
      '....................',
      '....................'
    ]},

    // GNOME ILLUSIONIST: Full-body bearded Gnome in blue robes & tall pointed wizard hat casting a golden star!
    'Gnome Illusionist': { pal: makePal('#f2c5a0','#f2efe8','#2563eb','#facc15','#141210'), g: [
      '....................',
      '.........J..........',
      '........JJj.........',
      '.......JJyju........',
      '......JJjjjju.......',
      '....JJJJjjjjjuu.....',
      '......SkSsskd....*..',
      '......SssPPds...*Y*.',
      '.....wwwwwwwww...*..',
      '....JJwwwwwwwju.....',
      '...SSJjjwwwjjjSS....',
      '...sdJjjjjjjju......',
      '.....JjjjAjjju......',
      '.....JjjjAjjju......',
      '....JJjjjAjjjuu.....',
      '.....LLl...llt......',
      '.....llt...ttt......',
      '....................',
      '....................',
      '....................'
    ]},

    // GNOME BEASTMASTER: Full-body bearded Gnome in pointed red cap holding a curved wooden shepherd's crook!
    'Gnome Beastmaster': { pal: makePal('#f2c5a0','#f2efe8','#65a30d','#dc2626','#141210'), g: [
      '....................',
      '....................',
      '.........AA.........',
      '........AAaa........',
      '.......AAaaa........',
      '......AAaaaaa...LLl.',
      '......SkSsskd..L..L.',
      '......SssPPds..l..l.',
      '.....wwwwwwwww.l....',
      '.....Jwwwwwwwu.l....',
      '....SSJjjwwwjuSl....',
      '....sdJjjjjjju.l....',
      '......lLLlllt..l....',
      '......Jju.jju..l....',
      '......jju.jju..l....',
      '.....LLl...llt.l....',
      '.....llt...ttt.l....',
      '....................',
      '....................',
      '....................'
    ]},

    // HALFLING HEFTY: Full-body chubby Halfling in steel cooking-pot helm holding a cast-iron frying pan!
    'Halfling Hefty': { pal: makePal('#f3c7a2','#6b4423','#c25e0c','#eab308','#141210'), g: [
      '....................',
      '....................',
      '....................',
      '........MMMM........',
      '......MMmmmmnn......',
      '....MMmmmmmmmmnn....',
      '......SSssssdd......',
      '......SkSssskd......',
      '......Ssssssdd......',
      '.......ssddds...MMM.',
      '.....JJjjjjju..MMmmM',
      '....SSJjjjjjjuSMmmmM',
      '....sdJjjjjjju.MMmmM',
      '.....JJjjjjjju..MMM.',
      '......lLLlllt....m..',
      '.....Ssd...ssd...m..',
      '.....LLl...llt......',
      '....................',
      '....................',
      '....................'
    ]},

    // BLACK ORC: Full-body massive broad-shouldered gunmetal-iron Black Orc with horned helm & tusks!
    'Black Orc': { pal: makePal('#46782c','#1e3a12','#2b303a','#64748b','#ff5938'), g: [
      '....M..........M....',
      '....Mm........mM....',
      '.....nmmmmmmnn......',
      '....SSnnnnnnnnSS....',
      '....SSkEsSSkEssd....',
      '....SwSssnnssSwd....',
      '....SwnnkkkkmmwS....',
      '..nnmJJjjjjjjjumnn..',
      '..mnnJjjjjjjjjuMnn..',
      '..SSsJjjMnmjjjuSsS..',
      '..ssdJjjjjjjjjuSsd..',
      '.....nMmmnMmn.......',
      '.....Jju..Jju.......',
      '.....nnu..nnu.......',
      '.....Mnu..mnu.......',
      '....nmm....mnn......',
      '....nnn....nnn......',
      '....................',
      '....................',
      '....................'
    ]},

    // SLANN LINEMAN: Full-body crouching Aztec frog-warrior with perched gold eyes & webbed feet!
    'Slann Lineman': { pal: makePal('#22a89f','#a7f3d0','#0f766e','#eab308','#facc15'), g: [
      '....................',
      '....................',
      '....................',
      '......SY....SY......',
      '.....SYkS..SYkS.....',
      '.....SSSSssssdd.....',
      '....SSssssssssdd....',
      '.....Sskkkkkksd.....',
      '......SSssssdd......',
      '.....SSYYyyYYSS.....',
      '....SSsJjjjjusSS....',
      '....ssdJjjjjussd....',
      '.....d..YYYY..d.....',
      '.....SSs....ssd.....',
      '....SSd......ssd....',
      '...SSsd......ssdd...',
      '...s..d......s..d...',
      '....................',
      '....................',
      '....................'
    ]},

    // SLANN CATCHER: Full-body leaping sky-blue Aztec frog-warrior!
    'Slann Catcher': { pal: makePal('#38bdf8','#bae6fd','#0369a1','#facc15','#fef08a'), g: [
      '....................',
      '....................',
      '......SY....SY......',
      '.....SYkS..SYkS.....',
      '.....SSSSssssdd.....',
      '....SSssssssssdd....',
      '.....Sskkkkkksd.....',
      '......SSssssdd..SS..',
      '.....SSYYyyYYSSSS...',
      '...~SSsJjjjjuSS.....',
      '..~~.sdJjjjju.......',
      '........YYYY........',
      '......SSs..SSs......',
      '.....SSd....ssd.....',
      '....SSd......ssd....',
      '....s.d......s.d....',
      '....................',
      '....................',
      '....................',
      '....................'
    ]},

    // SLANN BLITZER: Full-body golden-crested armored emerald Aztec frog-warrior!
    'Slann Blitzer': { pal: makePal('#16a34a','#bbf7d0','#14532d','#eab308','#facc15'), g: [
      '........YY..........',
      '.......YYYY.........',
      '......SYyySY........',
      '.....SYkSSSYkS......',
      '.....SSSSssssdd.....',
      '....SSssssssssdd....',
      '.....Sskkkkkksd.....',
      '...YY.SSssssdd.YY...',
      '..YYySSJjjjjjuSSyy..',
      '..YyySsJjjjjjusSyy..',
      '...sd..Jjjjjju..sd..',
      '.......YYYYYY.......',
      '.....SSs....ssd.....',
      '....SSd......ssd....',
      '...YYsd......ssyy...',
      '...y..y......y..y...',
      '....................',
      '....................',
      '....................',
      '....................'
    ]}
  };

  return { BACK, BODY, HEAD, HAT, PROP, BESPOKE, makePal, blit, compile };
})();

/* Full-body pixel art definitions for all 132 Blood Bowl positionals:
   [body, head, skin, hair, jersey, accent, hat, prop, back, eye]
   (Positionals in _PI_PX.BESPOKE render their hand-pixeled 20×20 full-body sprite directly.) */
const POS_CHIBI = {
  // Amazon
  'Eagle Warrior':        ['bare',  'human',     '#d89b72','#2d1e17','#17806f','#eab308','eagle',    'none',  'none',   '#141210'],
  'Python Warrior':       ['throw', 'human',     '#d89b72','#2d1e17','#17806f','#22c55e','python',   'none',  'none',   '#141210'],
  'Piranha Warrior':      ['catch', 'human',     '#d89b72','#2d1e17','#0f766e','#38bdf8','piranha',  'wing',  'none',   '#141210'],
  'Jaguar Warrior':       ['block', 'human',     '#d89b72','#2d1e17','#115e59','#f59e0b','jaguar',   'shield','none',   '#141210'],
  // Black Orc
  'Goblin Bruiser':       ['stunty','goblin',    '#6b9b34','#3f6212','#363b45','#94a3b8','helm',     'spike', 'none',   '#ef4444'],
  'Black Orc':            ['block', 'orc',       '#46782c','#1e3a12','#30343d','#94a3b8','none',     'none',  'none',   '#ff5938'],
  'Trained Troll':        ['block', 'orc',       '#5f9482','#84a98c','#3f4a3c','#a3b18a','none',     'none',  'none',   '#facc15'],
  // Bretonnian
  'Bretonnian Squire':    ['line',  'human',     '#f0c39a','#6b4423','#2a4f9e','#eab308','cap',      'none',  'none',   '#141210'],
  'Knight Catcher':       ['catch', 'human',     '#f0c39a','#6b4423','#2a4f9e','#f8fafc','knight',   'wing',  'cape',   '#141210'],
  'Knight Thrower':       ['throw', 'human',     '#f0c39a','#6b4423','#2a4f9e','#eab308','knight',   'none',  'cape',   '#141210'],
  'Grail Knight':         ['block', 'human',     '#f0c39a','#6b4423','#1d3f8a','#eab308','grail',    'shield','cape',   '#141210'],
  // Chaos Chosen
  'Beastman Lineman':     ['beast', 'beast',     '#855a3d','#ad8256','#8c2020','#eab308','none',     'none',  'none',   '#ef4444'],
  'Chaos Chosen':         ['blitz', 'human',     '#d4b59e','#27272a','#8c2020','#eab308','chaoshelm','none',  'cape',   '#facc15'],
  'Minotaur':             ['block', 'beast',     '#78472b','#a87351','#8c2020','#eab308','none',     'none',  'none',   '#ef4444'],
  'Ogre':                 ['block', 'human',     '#d9a679','#4a3525','#6b4a35','#cbd5e1','none',     'none',  'none',   '#141210'],
  'Troll':                ['block', 'orc',       '#5a9481','#7da896','#3f6657','#9ca3af','none',     'none',  'none',   '#facc15'],
  // Chaos Dwarf
  'Hobgoblin Lineman':    ['line',  'goblin',    '#c47a44','#7c2d12','#8a3515','#eab308','cap',      'none',  'none',   '#ef4444'],
  'Sneaky Stabba':        ['robe',  'goblin',    '#c47a44','#7c2d12','#4d2222','#d97706','assassin', 'dagger','none',   '#ef4444'],
  'Chaos Dwarf Blocker':  ['dwarf', 'cdwarf',    '#d8a98a','#262323','#8c2020','#eab308','cdhat',    'shield','none',   '#ff6b2b'],
  'Flamesmith':           ['dwarf', 'cdwarf',    '#d8a98a','#262323','#a83a14','#f97316','cdflame',  'flame', 'none',   '#ff6b2b'],
  'Bull Centaur':         ['block', 'cdwarf',    '#c99778','#1e1b1b','#991b1b','#eab308','none',     'none',  'none',   '#ff6b2b'],
  // Chaos Renegade
  'Renegade Human':       ['line',  'human',     '#e5b894','#27272a','#5b21b6','#c084fc','fbhelm',   'none',  'none',   '#141210'],
  'Renegade Goblin':      ['stunty','goblin',    '#659432','#365314','#5b21b6','#c084fc','band',     'none',  'none',   '#ef4444'],
  'Renegade Orc':         ['blitz', 'orc',       '#4d7c2b','#2a4716','#5b21b6','#c084fc','none',     'none',  'none',   '#ef4444'],
  'Renegade Skaven':      ['crouch','skaven',    '#7c6350','#3f3228','#5b21b6','#c084fc','band',     'none',  'rattail','#ef4444'],
  'Renegade Dark Elf':    ['catch', 'elf',       '#dfd3e3','#1e1b2e','#5b21b6','#a855f7','band',     'dagger','none',   '#a855f7'],
  'Renegade Human Thrower':['throw','human',     '#e5b894','#27272a','#5b21b6','#c084fc','fbhelm',   'none',  'none',   '#141210'],
  'Rat Ogre':             ['block', 'skaven',    '#8a6f5d','#4a3b31','#5b21b6','#a3e635','none',     'none',  'rattail','#a3e635'],
  // Dark Elf
  'Dark Elf Lineman':     ['line',  'elf',       '#e2d8e8','#1c1726','#3b1f66','#a855f7','helm',     'none',  'none',   '#141210'],
  'Dark Elf Runner':      ['throw', 'elf',       '#e2d8e8','#1c1726','#3b1f66','#d946ef','band',     'none',  'cape',   '#141210'],
  'Dark Elf Assassin':    ['robe',  'elf',       '#e2d8e8','#1c1726','#3b1f66','#a855f7','none',     'none',  'none',   '#e879f9'],
  'Dark Elf Blitzer':     ['blitz', 'elf',       '#e2d8e8','#1c1726','#3b1f66','#9333ea','bhelm',    'none',  'cape',   '#141210'],
  'Witch Elf':            ['bare',  'elf',       '#e8dfee','#4c1d95','#991b1b','#e879f9','none',     'none',  'none',   '#ef4444'],
  // Dwarf
  'Dwarf Lineman':        ['dwarf', 'dwarf',     '#efc29b','#8c5526','#1e40af','#eab308','helm',     'none',  'none',   '#141210'],
  'Dwarf Runner':         ['dwarf', 'dwarf',     '#efc29b','#a86529','#1e40af','#eab308','whelm',    'ball',  'none',   '#141210'],
  'Dwarf Blitzer':        ['dwarf', 'dwarf',     '#efc29b','#614025','#1e40af','#eab308','bhelm',    'spike', 'none',   '#141210'],
  'Troll Slayer':         ['dwarf', 'dwarf',     '#efc29b','#ea580c','#efc29b','#2563eb','none',     'none',  'none',   '#141210'],
  'Deathroller':          ['block', 'dwarf',     '#c25e0c','#94a3b8','#c25e0c','#eab308','none',     'none',  'none',   '#141210'],
  // Elven Union
  'Elf Lineman':          ['line',  'elf',       '#f3ccb0','#e6c25e','#1d74c4','#f8fafc','cap',      'none',  'none',   '#141210'],
  'Elf Thrower':          ['throw', 'elf',       '#f3ccb0','#e6c25e','#1d74c4','#38bdf8','band',     'none',  'none',   '#141210'],
  'Elf Catcher':          ['catch', 'elf',       '#f3ccb0','#e6c25e','#1d74c4','#facc15','whelm',    'wing',  'none',   '#141210'],
  'Elf Blitzer':          ['blitz', 'elf',       '#f3ccb0','#e6c25e','#1d74c4','#f8fafc','bhelm',    'none',  'cape',   '#141210'],
  // Gnome
  'Gnome Lineman':        ['stunty','gnome',     '#f2c5a0','#f2efe8','#448527','#dc2626','gnomecap', 'none',  'none',   '#141210'],
  'Woodland Fox':         ['stunty','gnome',     '#ea732e','#f8f5ee','#448527','#eab308','none',     'none',  'none',   '#141210'],
  'Gnome Illusionist':    ['robe',  'gnome',     '#f2c5a0','#f2efe8','#2563eb','#facc15','none',     'none',  'none',   '#141210'],
  'Gnome Beastmaster':    ['stunty','gnome',     '#f2c5a0','#f2efe8','#65a30d','#dc2626','none',     'none',  'none',   '#141210'],
  'Altern Forest Treeman':['block', 'gnome',     '#7c5434','#65a30d','#5c3c22','#65a30d','none',     'none',  'none',   '#facc15'],
  // Goblin
  'Goblin Lineman':       ['stunty','goblin',    '#6ea336','#3f6212','#65a30d','#eab308','cap',      'none',  'none',   '#ef4444'],
  'Looney':               ['stunty','goblin',    '#6ea336','#3f6212','#dc2626','#facc15','none',     'none',  'none',   '#38bdf8'],
  'Bomma':                ['stunty','goblin',    '#6ea336','#3f6212','#334155','#f97316','none',     'none',  'none',   '#ef4444'],
  "'Ooligan":             ['stunty','goblin',    '#6ea336','#3f6212','#991b1b','#eab308','none',     'none',  'none',   '#ef4444'],
  'Doom Diver':           ['stunty','goblin',    '#6ea336','#3f6212','#b45309','#facc15','none',     'none',  'none',   '#38bdf8'],
  'Fanatic':              ['stunty','goblin',    '#6ea336','#3f6212','#4f46e5','#facc15','none',     'none',  'none',   '#facc15'],
  'Pogoer':               ['stunty','goblin',    '#6ea336','#3f6212','#ca8a04','#fef08a','none',     'none',  'none',   '#ef4444'],
  // Halfling
  'Halfling Hopeful':     ['stunty','human',     '#f3c7a2','#8b5a2b','#c25e0c','#eab308','pot',      'none',  'none',   '#141210'],
  'Halfling Hefty':       ['stunty','human',     '#f3c7a2','#6b4423','#c25e0c','#eab308','none',     'none',  'none',   '#141210'],
  'Halfling Catcher':     ['stunty','human',     '#f3c7a2','#9a6324','#15803d','#facc15','whelm',    'wing',  'none',   '#141210'],
  // High Elf
  'High Elf Lineman':     ['line',  'elf',       '#f5d5bc','#f4d06f','#1d4ed8','#eab308','hehelm',   'none',  'cape',   '#141210'],
  'Phoenix Warrior':      ['throw', 'elf',       '#f5d5bc','#f4d06f','#c25e0c','#facc15','phoenix',  'none',  'cape',   '#141210'],
  'Dragon Prince':        ['blitz', 'elf',       '#f5d5bc','#f4d06f','#1e3a8a','#eab308','dragon',   'none',  'cape',   '#141210'],
  'White Lion':           ['bare',  'elf',       '#f5d5bc','#f4d06f','#1d4ed8','#f8fafc','lion',     'spike', 'cape',   '#141210'],
  // Human
  'Human Lineman':        ['line',  'human',     '#efc29b','#5c3d2e','#2563eb','#f8fafc','fbhelm',   'none',  'none',   '#141210'],
  'Human Catcher':        ['catch', 'human',     '#efc29b','#5c3d2e','#2563eb','#facc15','whelm',    'wing',  'none',   '#141210'],
  'Human Thrower':        ['throw', 'human',     '#efc29b','#5c3d2e','#2563eb','#f8fafc','fbhelm',   'none',  'none',   '#141210'],
  'Human Blitzer':        ['blitz', 'human',     '#efc29b','#5c3d2e','#2563eb','#facc15','bhelm',    'none',  'none',   '#141210'],
  // Imperial Nobility
  'Imperial Retainer':    ['line',  'human',     '#f0c4a0','#4b3621','#7c2258','#eab308','cap',      'none',  'none',   '#141210'],
  'Imperial Thrower':     ['throw', 'human',     '#f0c4a0','#4b3621','#7c2258','#facc15','cavalier', 'none',  'cape',   '#141210'],
  'Bodyguard':            ['block', 'human',     '#f0c4a0','#4b3621','#7c2258','#cbd5e1','guardhelm','shield','cape',   '#141210'],
  'Noble Blitzer':        ['blitz', 'human',     '#f0c4a0','#4b3621','#7c2258','#f8fafc','cavalier', 'none',  'cape',   '#141210'],
  // Khorne
  'Bloodborn Marauder':   ['bare',  'human',     '#e2ad87','#3b1d14','#a81d1d','#eab308','band',     'none',  'none',   '#141210'],
  'Khorngor':             ['beast', 'khornegor', '#993226','#6b221b','#a81d1d','#eab308','none',     'spike', 'none',   '#facc15'],
  'Bloodseeker':          ['block', 'human',     '#d49c78','#291410','#a81d1d','#eab308','khorne',   'shield','cape',   '#facc15'],
  'Bloodspawn':           ['block', 'khornegor', '#b91c1c','#eab308','#5c0d0d','#eab308','none',     'none',  'none',   '#fde047'],
  // Lizardmen
  'Skink Lineman':        ['stunty','skink',     '#22b59e','#eab308','#0f766e','#facc15','none',     'none',  'liztail','#facc15'],
  'Chameleon Skink':      ['stunty','skink',     '#4ade80','#f97316','#166534','#a3e635','none',     'none',  'liztail','#141210'],
  'Saurus Blocker':       ['block', 'saurus',    '#1c8c85','#eab308','#115e59','#f59e0b','none',     'shield','liztail','#facc15'],
  'Kroxigor':             ['block', 'saurus',    '#187a6b','#f59e0b','#115e59','#facc15','none',     'none',  'liztail','#facc15'],
  // Necromantic Horror
  'Zombie Lineman':       ['line',  'zombie',    '#8ba888','#4a5d48','#4a4c56','#94a3b8','none',     'none',  'none',   '#141210'],
  'Ghoul Runner':         ['crouch','ghoul',     '#94a694','#4b5563','#524269','#a78bfa','none',     'wing',  'none',   '#e2f564'],
  'Wraith':               ['robe',  'skel',      '#2c7078','#5ef2e6','#1e3a42','#5ef2e6','none',     'none',  'none',   '#5ef2e6'],
  'Flesh Golem':          ['block', 'zombie',    '#7c9a7c','#3f4f3f','#463b59','#94a3b8','none',     'none',  'none',   '#e2f564'],
  'Werewolf':             ['crouch','human',     '#6b7280','#cbd5e1','#4a3c5e','#facc15','none',     'none',  'none',   '#facc15'],
  // Night Goblins
  'Night Goblin Lineman': ['robe',  'ngoblin',   '#6a9938','#3b4368','#3b4368','#eab308','none',     'none',  'none',   '#facc15'],
  'Squig Herder':         ['robe',  'ngoblin',   '#6a9938','#3b4368','#3b4368','#eab308','none',     'none',  'none',   '#facc15'],
  'Squig Wrangler':       ['robe',  'ngoblin',   '#6a9938','#4338ca','#4338ca','#f97316','none',     'none',  'none',   '#f97316'],
  'Squig Hopper':         ['stunty','ngoblin',   '#dc2626','#facc15','#4338ca','#eab308','none',     'none',  'none',   '#facc15'],
  'Cave Squig':           ['stunty','ngoblin',   '#dc2626','#facc15','#991b1b','#facc15','none',     'none',  'none',   '#facc15'],
  // Norse
  'Norse Raider':         ['bare',  'human',     '#f1c49d','#d4a03a','#3269a3','#e2e8f0','viking',   'none',  'none',   '#141210'],
  'Beer Boar':            ['stunty','human',     '#9a643d','#e0a97d','#3269a3','#d97706','none',     'none',  'none',   '#141210'],
  'Norse Berserker':      ['bare',  'dwarf',     '#f1c49d','#c2410c','#3269a3','#cbd5e1','viking',   'axe',   'none',   '#141210'],
  'Valkyrie':             ['throw', 'human',     '#f3c8a4','#eab308','#3269a3','#f8fafc','valkyrie', 'none',  'cape',   '#141210'],
  'Ulfwerener':           ['crouch','human',     '#cbd5e1','#f8fafc','#2c5c8f','#7dd3fc','none',     'none',  'none',   '#38bdf8'],
  'Yhetee':               ['block', 'human',     '#e2f1f8','#93c5fd','#1e40af','#bae6fd','none',     'none',  'none',   '#ffffff'],
  // Nurgle
  'Rotter Lineman':       ['line',  'zombie',    '#899e58','#4d5d2b','#53662e','#a3e635','none',     'none',  'none',   '#a3e635'],
  'Pestigor':             ['beast', 'pestigor',  '#788c46','#a3b370','#53662e','#c2d94e','none',     'spike', 'none',   '#a3e635'],
  'Bloater':              ['block', 'zombie',    '#6d8734','#a3e635','#465924','#a3e635','none',     'none',  'none',   '#a3e635'],
  'Rotspawn':             ['block', 'zombie',    '#75943a','#fef08a','#465924','#a3e635','none',     'none',  'none',   '#fef08a'],
  // Ogre
  'Gnoblar Lineman':      ['stunty','gnoblar',   '#7e9668','#4a5c3d','#8a4f24','#d4a373','none',     'none',  'none',   '#141210'],
  'Ogre Blocker':         ['block', 'human',     '#d9a679','#4a3525','#8a4f24','#eab308','none',     'none',  'none',   '#141210'],
  'Ogre Runt Punter':     ['block', 'human',     '#d9a679','#4a3525','#8a4f24','#f97316','none',     'none',  'none',   '#141210'],
  // Orc
  'Orc Lineman':          ['line',  'orc',       '#519435','#2b541a','#357a28','#eab308','cap',      'none',  'none',   '#ef4444'],
  'Orc Thrower':          ['throw', 'orc',       '#519435','#2b541a','#357a28','#facc15','helm',     'none',  'none',   '#ef4444'],
  'Orc Blitzer':          ['blitz', 'orc',       '#519435','#2b541a','#357a28','#eab308','bhelm',    'none',  'none',   '#ef4444'],
  'Big Un Blocker':       ['block', 'orc',       '#428228','#1e4212','#23591c','#64748b','bhelm',    'shield','none',   '#ef4444'],
  // Shambling Undead
  'Skeleton Lineman':     ['skel',  'skel',      '#ede6d6','#fde047','#526173','#cbd5e1','cap',      'none',  'none',   '#fde047'],
  'Wight Blitzer':        ['blitz', 'skel',      '#e2e8f0','#38bdf8','#3f4f63','#eab308','crown',    'none',  'cape',   '#38bdf8'],
  'Mummy':                ['block', 'skel',      '#ede4ce','#a89878','#57534e','#eab308','none',     'none',  'none',   '#38e8d6'],
  // Skaven
  'Skaven Clanrat':       ['crouch','skaven',    '#947459','#4a3728','#8a3515','#eab308','cap',      'none',  'rattail','#ef4444'],
  'Skaven Thrower':       ['throw', 'skaven',    '#947459','#4a3728','#8a3515','#facc15','band',     'none',  'rattail','#ef4444'],
  'Gutter Runner':        ['crouch','skaven',    '#7c6350','#2e231a','#4c1d95','#a3e635','none',     'none',  'rattail','#ef4444'],
  'Skaven Blitzer':       ['blitz', 'skaven',    '#85664c','#3d2d20','#8a3515','#eab308','bhelm',    'none',  'rattail','#ef4444'],
  // Slann
  'Slann Lineman':        ['crouch','skink',     '#22a89f','#a7f3d0','#0f766e','#eab308','none',     'none',  'none',   '#facc15'],
  'Slann Catcher':        ['catch', 'skink',     '#38bdf8','#bae6fd','#0369a1','#facc15','none',     'none',  'none',   '#fef08a'],
  'Slann Blitzer':        ['blitz', 'skink',     '#16a34a','#bbf7d0','#14532d','#eab308','none',     'none',  'none',   '#facc15'],
  // Snotling
  'Snotling Lineman':     ['stunty','snot',      '#82b83a','#4d7c0f','#b45309','#eab308','none',     'none',  'none',   '#ef4444'],
  'Fun Hoppa':            ['stunty','snot',      '#82b83a','#4d7c0f','#b45309','#facc15','none',     'none',  'none',   '#ef4444'],
  'Stilty Runna':         ['stunty','snot',      '#82b83a','#4d7c0f','#b45309','#d4a373','none',     'none',  'none',   '#ef4444'],
  'Fungus Flinga':        ['stunty','snot',      '#82b83a','#4d7c0f','#8a3515','#ef4444','none',     'none',  'none',   '#ef4444'],
  'Pump Wagon':           ['block', 'snot',      '#92400e','#64748b','#b45309','#eab308','none',     'none',  'none',   '#ef4444'],
  // Tomb Kings
  'Tomb Kings Thrower':   ['throw', 'skel',      '#ede4ce','#38e8d6','#b8851a','#38e8d6','nemes',    'none',  'cape',   '#38e8d6'],
  'Tomb Kings Blitzer':   ['blitz', 'skel',      '#ede4ce','#facc15','#b8851a','#eab308','nemes',    'none',  'cape',   '#facc15'],
  'Tomb Guardian':        ['block', 'skel',      '#e8dbc0','#9a8254','#9a6f15','#38e8d6','none',     'none',  'none',   '#38e8d6'],
  // Vampire
  'Thrall Lineman':       ['line',  'thrall',    '#e8cfc2','#3f3f46','#5c1226','#94a3b8','none',     'none',  'none',   '#141210'],
  'Vampire Runner':       ['catch', 'vamp',      '#f1e8eb','#1e1b20','#7d142e','#4c0d1f','collar',   'wing',  'cape',   '#ef4444'],
  'Vampire Thrower':      ['throw', 'vamp',      '#f1e8eb','#1e1b20','#7d142e','#eab308','collar',   'none',  'cape',   '#ef4444'],
  'Vampire Blitzer':      ['blitz', 'vamp',      '#f1e8eb','#1e1b20','#7d142e','#4c0d1f','collar',   'none',  'cape',   '#ef4444'],
  'Vargheist':            ['block', 'vamp',      '#8f7a85','#2e1065','#6b122b','#ef4444','none',     'none',  'none',   '#ef4444'],
  // Wood Elf
  'Wood Elf Lineman':     ['line',  'elf',       '#f3ccb0','#854d0e','#30782c','#a3e635','cap',      'none',  'none',   '#141210'],
  'Wood Elf Thrower':     ['throw', 'elf',       '#f3ccb0','#854d0e','#30782c','#facc15','band',     'none',  'none',   '#141210'],
  'Wood Elf Catcher':     ['catch', 'elf',       '#f3ccb0','#854d0e','#30782c','#86efac','whelm',    'wing',  'cape',   '#141210'],
  'Wardancer':            ['catch', 'elf',       '#f3ccb0','#dc2626','#166534','#facc15','none',     'none',  'none',   '#141210'],
  'Loren Forest Treeman': ['block', 'elf',       '#66452b','#16a34a','#4d321d','#22c55e','none',     'none',  'none',   '#86efac']
};

const _PI_CACHE = Object.create(null);

/* Render a crisp 20×20 16-bit full-body pixel art SVG sprite for any Blood Bowl positional. */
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
      if (lc.includes('throw')) spec = ['throw','human','#efc29b','#5c3d2e','#3b4252','#eab308','fbhelm','none','none','#141210'];
      else if (lc.includes('catch') || lc.includes('run')) spec = ['catch','human','#efc29b','#5c3d2e','#3b4252','#facc15','whelm','wing','none','#141210'];
      else if (lc.includes('blitz')) spec = ['blitz','human','#efc29b','#5c3d2e','#3b4252','#eab308','bhelm','none','none','#141210'];
      else if (lc.includes('block') || lc.includes('guard')) spec = ['block','human','#efc29b','#5c3d2e','#3b4252','#cbd5e1','helm','shield','none','#141210'];
      else spec = ['line','human','#efc29b','#5c3d2e','#3b4252','#94a3b8','cap','none','none','#141210'];
    }
  }
  const tkSkel = (resolvedKey === 'Skeleton Lineman' && raceKey === 'tomb-kings');
  const cacheKey = resolvedKey + (tkSkel ? '|tk' : '');
  let inner = _PI_CACHE[cacheKey];
  if (!inner) {
    const { BACK, BODY, HEAD, HAT, PROP, BESPOKE, makePal, blit, compile } = _PI_PX;
    const buf = Array.from({ length: 20 }, () => Array(20).fill(null));
    if (BESPOKE[resolvedKey]) {
      const sp = BESPOKE[resolvedKey];
      blit(buf, sp.g, 0, 0);
      inner = compile(buf, sp.pal, !!sp.hover);
    } else {
      const [bd, hd, sk, hr, j, a, hat, prop, back, eye] = spec;
      const jersey = tkSkel ? '#b8851a' : j;
      const accent = tkSkel ? '#38e8d6' : a;
      const hatKey = tkSkel ? 'nemes' : hat;
      const bodyObj = BODY[bd] || BODY.line;
      const dy = bodyObj.dy || 0;
      const pal = makePal(sk, hr, jersey, accent, eye);
      if (back && BACK[back]) blit(buf, BACK[back], 0, Math.min(dy, 2));
      blit(buf, bodyObj.g, 0, 0);
      if (HEAD[hd]) blit(buf, HEAD[hd], 0, dy);
      if (HAT[hatKey]) blit(buf, HAT[hatKey], 0, dy);
      if (PROP[prop]) blit(buf, PROP[prop], 0, dy > 2 ? 2 : 0);
      inner = compile(buf, pal, false);
    }
    _PI_CACHE[cacheKey] = inner;
  }
  const title = key.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
  return `<svg class="pchi" width="${sz}" height="${sz}" viewBox="0 0 20 20" shape-rendering="crispEdges" aria-hidden="true" title="${title}">${inner}</svg>`;
}
