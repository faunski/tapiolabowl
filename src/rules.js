/* Blood Bowl Third Season (BB2025) Rules Guide, NAF Competitive Reference, Visual Diagrams & Printable Downloads.
   Inlined by build.py alongside data.js and names.js. */
const BBRules = (() => {
'use strict';

/* ---------- Commissioner custom files (drop PDFs in assets/downloads/ and list them here) ---------- */
const CUSTOM_DOWNLOADS = [
  // Example:
  // { title: 'Tapiola League House Rules', desc: 'Local rules and schedule notes for Season 1.', file: 'downloads/house-rules.pdf', tag: 'PDF' },
];

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s || '').toLowerCase();

/* Render inline cross-links like [[blocking|Block Actions]] or [[naf|NAF Rulings]] */
function rich(txt) {
  return esc(txt).replace(/\[\[([a-z0-9-]+)\|([^\]]+)\]\]/gi, (_, slug, label) => {
    const href = slug === 'naf' ? '#rules-naf' : slug === 'downloads' ? '#rules-downloads' : slug === 'lists' ? '#lists' : '#rule-' + slug;
    return `<a class="rlink" href="${href}">${label}</a>`;
  });
}

/* ---------- Visual SVG Diagrams (theme-aware using CSS variables & crisp turf palette) ---------- */
function pitchGrid(cols, rows, sq, ox, oy, extra = '') {
  let g = `<rect x="${ox}" y="${oy}" width="${cols * sq}" height="${rows * sq}" rx="6" fill="#2a6e3f" stroke="#184727" stroke-width="2"/>`;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if ((r + c) % 2 === 1) g += `<rect x="${ox + c * sq}" y="${oy + r * sq}" width="${sq}" height="${sq}" fill="rgba(255,255,255,.06)"/>`;
    }
  }
  for (let c = 1; c < cols; c++) g += `<line x1="${ox + c * sq}" y1="${oy}" x2="${ox + c * sq}" y2="${oy + rows * sq}" stroke="rgba(255,255,255,.22)" stroke-width="1"/>`;
  for (let r = 1; r < rows; r++) g += `<line x1="${ox}" y1="${oy + r * sq}" x2="${ox + cols * sq}" y2="${oy + r * sq}" stroke="rgba(255,255,255,.22)" stroke-width="1"/>`;
  return g + extra;
}
function tok(cx, cy, r, fill, label, opts = {}) {
  const stroke = opts.stroke || '#fff';
  const dash = opts.prone ? ' stroke-dasharray="3 2"' : '';
  const op = opts.prone ? ' opacity=".82"' : '';
  return `<g${op}><circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="2.2"${dash}/>` +
    (label ? `<text x="${cx}" y="${cy + 4.5}" text-anchor="middle" font-family="Saira Condensed,Barlow,sans-serif" font-weight="800" font-size="${r > 13 ? 13 : 11}" fill="#fff">${label}</text>` : '') +
    (opts.sub ? `<text x="${cx}" y="${cy + r + 11}" text-anchor="middle" font-family="Barlow,sans-serif" font-weight="700" font-size="9.5" fill="#fff" stroke="rgba(0,0,0,.6)" stroke-width="2.5" paint-order="stroke">${opts.sub}</text>` : '') +
    `</g>`;
}
function ballSvg(cx, cy, r = 6.5) {
  return `<g transform="translate(${cx} ${cy}) rotate(-28)"><ellipse rx="${r * 1.35}" ry="${r * 0.85}" fill="#7a3b14" stroke="#fff" stroke-width="1.5"/><line x1="${-r * 0.65}" y1="0" x2="${r * 0.65}" y2="0" stroke="#fff" stroke-width="1.3"/><line x1="${-r * 0.3}" y1="${-r * 0.35}" x2="${-r * 0.3}" y2="${r * 0.35}" stroke="#fff" stroke-width="1.2"/><line x1="0" y1="${-r * 0.35}" x2="0" y2="${r * 0.35}" stroke="#fff" stroke-width="1.2"/><line x1="${r * 0.3}" y1="${-r * 0.35}" x2="${r * 0.3}" y2="${r * 0.35}" stroke="#fff" stroke-width="1.2"/></g>`;
}
function sqFill(c, r, sq, ox, oy, fill, stroke = '') {
  return `<rect x="${ox + c * sq + 1}" y="${oy + r * sq + 1}" width="${sq - 2}" height="${sq - 2}" rx="3" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="2"` : ''}/>`;
}
const sqC = (c, r, sq, ox, oy) => [ox + c * sq + sq / 2, oy + r * sq + sq / 2];

const DIAGRAMS = {
  'pitch-setup': () => {
    const sq = 22, cols = 26, rows = 15, ox = 14, oy = 30;
    const W = ox * 2 + cols * sq, H = oy + rows * sq + 38;
    let ex = '';
    // End zones
    ex += `<rect x="${ox}" y="${oy}" width="${sq}" height="${rows * sq}" fill="rgba(22,74,160,.45)"/>`;
    ex += `<rect x="${ox + 25 * sq}" y="${oy}" width="${sq}" height="${rows * sq}" fill="rgba(180,26,34,.45)"/>`;
    // Wide zones tint
    ex += `<rect x="${ox + sq}" y="${oy}" width="${24 * sq}" height="${4 * sq}" fill="rgba(255,210,70,.09)"/>`;
    ex += `<rect x="${ox + sq}" y="${oy + 11 * sq}" width="${24 * sq}" height="${4 * sq}" fill="rgba(255,210,70,.09)"/>`;
    // Pitch lines: End Zones, Line of Scrimmage, Wide Zone dashed lines
    ex += `<line x1="${ox + sq}" y1="${oy}" x2="${ox + sq}" y2="${oy + rows * sq}" stroke="#fff" stroke-width="2.5"/>`;
    ex += `<line x1="${ox + 25 * sq}" y1="${oy}" x2="${ox + 25 * sq}" y2="${oy + rows * sq}" stroke="#fff" stroke-width="2.5"/>`;
    ex += `<line x1="${ox + 13 * sq}" y1="${oy}" x2="${ox + 13 * sq}" y2="${oy + rows * sq}" stroke="#fff" stroke-width="2.5"/>`;
    ex += `<line x1="${ox + sq}" y1="${oy + 4 * sq}" x2="${ox + 25 * sq}" y2="${oy + 4 * sq}" stroke="#fff" stroke-width="1.6" stroke-dasharray="6 5"/>`;
    ex += `<line x1="${ox + sq}" y1="${oy + 11 * sq}" x2="${ox + 25 * sq}" y2="${oy + 11 * sq}" stroke="#fff" stroke-width="1.6" stroke-dasharray="6 5"/>`;
    // Example kicking team (Blue, left): 3 on LoS centre, 2 per wide zone, 4 deep
    const blue = [[12, 6], [12, 7], [12, 8], [10, 1], [10, 3], [10, 11], [10, 13], [8, 5], [8, 9], [5, 7], [10, 7]];
    for (const [c, r] of blue) ex += tok(...sqC(c, r, sq, ox, oy), 8, '#1f5fbf', '');
    // Example receiving team (Red, right): 3 on LoS centre, 2 in wide zones, rest back
    const red = [[13, 6], [13, 7], [13, 8], [14, 2], [15, 3], [14, 12], [15, 11], [16, 6], [16, 8], [20, 7], [18, 7]];
    for (const [c, r] of red) ex += tok(...sqC(c, r, sq, ox, oy), 8, '#c8232c', '');
    // Zone labels
    const lbl = (x, y, t, sz = 11) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Saira Condensed,Barlow,sans-serif" font-weight="700" font-size="${sz}" fill="currentColor">${t}</text>`;
    const wlbl = (x, y, t) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Barlow,sans-serif" font-weight="700" font-size="10.5" fill="#fff" stroke="rgba(0,0,0,.55)" stroke-width="3" paint-order="stroke">${t}</text>`;
    return `<figure class="rdiag"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Blood Bowl 26 by 15 pitch diagram with End Zones, Wide Zones, Line of Scrimmage and legal 11-player set-ups">
      ${lbl(ox + 6.5 * sq, 19, 'KICKING TEAM HALF (sets up first)', 13)}
      ${lbl(ox + 19.5 * sq, 19, 'RECEIVING TEAM HALF (sets up second)', 13)}
      ${pitchGrid(cols, rows, sq, ox, oy, ex)}
      ${wlbl(ox + 6 * sq, oy + 2 * sq, 'Wide Zone (4 wide · max 2)')}
      ${wlbl(ox + 6 * sq, oy + 13 * sq, 'Wide Zone (4 wide · max 2)')}
      ${wlbl(ox + 6.5 * sq, oy + 7.5 * sq, 'Centre Field (7 wide)')}
      ${wlbl(ox + 13 * sq, oy + 14.3 * sq, 'Line of Scrimmage (min 3 each)')}
      <text x="${ox + 0.5 * sq}" y="${oy + 7.5 * sq}" text-anchor="middle" transform="rotate(-90 ${ox + 0.5 * sq} ${oy + 7.5 * sq})" font-family="Saira Condensed,sans-serif" font-weight="800" font-size="12" fill="#fff">END ZONE</text>
      <text x="${ox + 25.5 * sq}" y="${oy + 7.5 * sq}" text-anchor="middle" transform="rotate(90 ${ox + 25.5 * sq} ${oy + 7.5 * sq})" font-family="Saira Condensed,sans-serif" font-weight="800" font-size="12" fill="#fff">END ZONE</text>
      ${lbl(W / 2, H - 12, '26 squares long (12 + 1 End Zone each half) × 15 squares wide · Official square = 34 mm', 12)}
    </svg><figcaption>Legal set-up: up to 11 players per team, at least 3 in the Centre Field directly on the Line of Scrimmage, and no more than 2 in each Wide Zone.</figcaption></figure>`;
  },

  'tackle-zones': () => {
    const sq = 44, ox = 16, oy = 30;
    const W = 560, H = 268;
    let ex1 = '';
    for (let r = 1; r <= 3; r++) for (let c = 1; c <= 3; c++) if (!(c === 2 && r === 2)) ex1 += sqFill(c, r, sq, ox, oy, 'rgba(31,95,191,.36)', 'rgba(138,182,255,.75)');
    ex1 += tok(...sqC(2, 2, sq, ox, oy), 15, '#1f5fbf', 'B', { sub: 'Standing' });
    ex1 += tok(...sqC(3, 1, sq, ox, oy), 15, '#c8232c', 'M', { sub: 'Marked' });
    ex1 += tok(...sqC(4, 3, sq, ox, oy), 15, '#c8232c', 'O', { sub: 'Open' });
    const ox2 = 302;
    let ex2 = '';
    for (let r = 1; r <= 3; r++) for (let c = 1; c <= 3; c++) if (!(c === 2 && r === 2)) ex2 += `<rect x="${ox2 + c * sq + 4}" y="${oy + r * sq + 4}" width="${sq - 8}" height="${sq - 8}" rx="4" fill="none" stroke="rgba(255,255,255,.38)" stroke-dasharray="4 3" stroke-width="1.4"/>`;
    ex2 += tok(...sqC(2, 2, sq, ox2, oy), 15, '#6b7780', 'D', { prone: true, sub: 'Prone / Distracted' });
    ex2 += tok(...sqC(3, 1, sq, ox2, oy), 15, '#c8232c', 'O', { sub: 'Open (not Marked!)' });
    return `<figure class="rdiag"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Tackle Zones diagram comparing a Standing player with 8 highlighted squares against a Prone or Distracted player with no Tackle Zone">
      <text x="${ox + 2.5 * sq}" y="19" text-anchor="middle" font-family="Saira Condensed,sans-serif" font-weight="700" font-size="14" fill="currentColor">STANDING: 8-SQUARE TACKLE ZONE</text>
      ${pitchGrid(5, 5, sq, ox, oy, ex1)}
      <text x="${ox2 + 2.5 * sq}" y="19" text-anchor="middle" font-family="Saira Condensed,sans-serif" font-weight="700" font-size="14" fill="currentColor">PRONE / STUNNED / DISTRACTED: NO ZONE</text>
      ${pitchGrid(5, 5, sq, ox2, oy, ex2)}
    </svg><figcaption>A Standing player projects a Tackle Zone into all 8 adjacent squares (left). Any opponent in those squares is <b>Marked</b>. Prone, Stunned, or Distracted players lose their Tackle Zone (right).</figcaption></figure>`;
  },

  'scatter-deviation': () => {
    const W = 580, H = 220;
    // Left: D8 compass rose
    const cx = 105, cy = 118, rr = 66;
    const dirs = [[1, -1, -1], [2, 0, -1], [3, 1, -1], [4, -1, 0], [5, 1, 0], [6, -1, 1], [7, 0, 1], [8, 1, 1]];
    let d8 = `<rect x="26" y="38" width="158" height="158" rx="10" fill="#2a6e3f" stroke="#184727" stroke-width="2"/>`;
    for (const [n, dx, dy] of dirs) {
      const x = cx + dx * 48, y = cy + dy * 48;
      d8 += `<line x1="${cx}" y1="${cy}" x2="${cx + dx * 33}" y2="${cy + dy * 33}" stroke="rgba(255,255,255,.55)" stroke-width="2"/>`;
      d8 += `<circle cx="${x}" cy="${y}" r="14" fill="rgba(14,32,20,.78)" stroke="#f2c94c" stroke-width="1.8"/><text x="${x}" y="${y + 5}" text-anchor="middle" font-family="Saira Condensed,sans-serif" font-weight="800" font-size="15" fill="#fff">${n}</text>`;
    }
    d8 += ballSvg(cx, cy, 7.5);
    // Right: 3 mini cards comparing Bounce / Scatter / Deviate
    const sq = 28;
    const panel = (x, title, sub, body) => `<g transform="translate(${x} 38)">
      <text x="56" y="-8" text-anchor="middle" font-family="Saira Condensed,sans-serif" font-weight="800" font-size="14" fill="currentColor">${title}</text>
      ${pitchGrid(4, 4, sq, 0, 0, body)}
      <text x="56" y="${4 * sq + 16}" text-anchor="middle" font-family="Barlow,sans-serif" font-size="11" fill="currentColor" opacity=".82">${sub}</text>
    </g>`;
    const p1 = sqFill(1, 2, sq, 0, 0, 'rgba(242,201,76,.28)') + `<line x1="${1.5 * sq}" y1="${2.5 * sq}" x2="${2.5 * sq}" y2="${1.5 * sq}" stroke="#f2c94c" stroke-width="2.5" marker-end="url(#arrY)"/>` + ballSvg(2.5 * sq, 1.5 * sq, 5.5);
    const p2 = `<polyline points="${0.5 * sq},${2.5 * sq} ${1.5 * sq},${1.5 * sq} ${2.5 * sq},${1.5 * sq} ${2.5 * sq},${0.5 * sq}" fill="none" stroke="#f2c94c" stroke-width="2.5" stroke-dasharray="4 2"/>` +
      `<circle cx="${0.5 * sq}" cy="${2.5 * sq}" r="4" fill="#fff"/>` + `<circle cx="${1.5 * sq}" cy="${1.5 * sq}" r="3.5" fill="#f2c94c"/>` + `<circle cx="${2.5 * sq}" cy="${1.5 * sq}" r="3.5" fill="#f2c94c"/>` + ballSvg(2.5 * sq, 0.5 * sq, 5.5);
    const p3 = `<line x1="${0.5 * sq}" y1="${3.5 * sq}" x2="${3.5 * sq}" y2="${0.5 * sq}" stroke="#f2c94c" stroke-width="2.5"/>` +
      `<circle cx="${0.5 * sq}" cy="${3.5 * sq}" r="4" fill="#fff"/>` + `<text x="${2.2 * sq}" y="${2.8 * sq}" font-family="Saira Condensed,sans-serif" font-weight="800" font-size="12" fill="#f2c94c">D8 + D6</text>` + ballSvg(3.5 * sq, 0.5 * sq, 5.5);
    return `<figure class="rdiag"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Random direction D8 template and comparison of Bounce, Scatter and Deviation">
      <defs><marker id="arrY" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 1L10 5L0 9z" fill="#f2c94c"/></marker></defs>
      <text x="105" y="24" text-anchor="middle" font-family="Saira Condensed,sans-serif" font-weight="800" font-size="14" fill="currentColor">RANDOM DIRECTION (D8)</text>
      ${d8}
      ${panel(205, 'BOUNCE', '1 × D8 (1 sq)', p1)}
      ${panel(330, 'SCATTER (3)', '3 × D8 in a row', p2)}
      ${panel(455, 'DEVIATE', '1 × D8, D6 sq', p3)}
    </svg><figcaption>Keep the D8 Random Direction Template oriented the same way all game. <b>Bounce</b> moves 1 square; <b>Scatter</b> rolls D8 three times (inaccurate pass); <b>Deviate</b> rolls D8 once then D6 squares in that straight line (kick-off).</figcaption></figure>`;
  },

  'dodging': () => {
    const sq = 44, ox = 16, oy = 30, ox2 = 302, W = 560, H = 224;
    let ex1 = '';
    // Blue defender at (1,2) marks (2,2)
    ex1 += sqFill(2, 2, sq, ox, oy, 'rgba(31,95,191,.28)');
    ex1 += sqFill(3, 1, sq, ox, oy, 'rgba(79,208,138,.38)', '#4fd08a');
    ex1 += tok(...sqC(1, 2, sq, ox, oy), 15, '#1f5fbf', 'D');
    ex1 += tok(...sqC(2, 2, sq, ox, oy), 15, '#c8232c', 'R', { sub: 'AG 3+' });
    ex1 += `<line x1="${ox + 2.75 * sq}" y1="${oy + 2.25 * sq}" x2="${ox + 3.45 * sq}" y2="${oy + 1.55 * sq}" stroke="#fff" stroke-width="3" marker-end="url(#arrW)"/>`;
    ex1 += `<text x="${ox + 3.5 * sq}" y="${oy + 1.55 * sq + 4}" text-anchor="middle" font-family="Saira Condensed,sans-serif" font-weight="800" font-size="15" fill="#fff">3+</text>`;

    let ex2 = '';
    ex2 += sqFill(3, 1, sq, ox2, oy, 'rgba(220,53,69,.42)', '#ff6166');
    ex2 += tok(...sqC(1, 2, sq, ox2, oy), 15, '#1f5fbf', 'D');
    ex2 += tok(...sqC(3, 0, sq, ox2, oy), 15, '#1f5fbf', 'D', { sub: '-1' });
    ex2 += tok(...sqC(4, 2, sq, ox2, oy), 15, '#1f5fbf', 'D', { sub: '-1' });
    ex2 += tok(...sqC(2, 2, sq, ox2, oy), 15, '#c8232c', 'R', { sub: 'AG 3+' });
    ex2 += `<line x1="${ox2 + 2.75 * sq}" y1="${oy + 2.25 * sq}" x2="${ox2 + 3.45 * sq}" y2="${oy + 1.55 * sq}" stroke="#fff" stroke-width="3" marker-end="url(#arrW)"/>`;
    ex2 += `<text x="${ox2 + 3.5 * sq}" y="${oy + 1.55 * sq + 4}" text-anchor="middle" font-family="Saira Condensed,sans-serif" font-weight="800" font-size="15" fill="#fff">5+</text>`;

    return `<figure class="rdiag"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Dodging modifiers: dodging into an open square has no penalty, dodging into two Tackle Zones gives minus two">
      <defs><marker id="arrW" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 1L10 5L0 9z" fill="#fff"/></marker></defs>
      <text x="${ox + 2.5 * sq}" y="19" text-anchor="middle" font-family="Saira Condensed,sans-serif" font-weight="800" font-size="14" fill="currentColor">DODGE TO OPEN SQUARE (0 MOD → 3+)</text>
      ${pitchGrid(5, 4, sq, ox, oy, ex1)}
      <text x="${ox2 + 2.5 * sq}" y="19" text-anchor="middle" font-family="Saira Condensed,sans-serif" font-weight="800" font-size="14" fill="currentColor">DODGE INTO 2 ZONES (−2 MOD → 5+)</text>
      ${pitchGrid(5, 4, sq, ox2, oy, ex2)}
    </svg><figcaption>You roll to Dodge when <b>leaving</b> a Marked square, but the −1 penalty counts opponents Marking the square you move <b>into</b> (even if it's the same defender).</figcaption></figure>`;
  },

  'jumping': () => {
    const sq = 44, ox = 16, oy = 30, ox2 = 302, W = 560, H = 224;
    // Left: orthogonal jump (jumper at 1,2, prone at 2,2 -> valid landing: 3,1 / 3,2 / 3,3)
    let ex1 = '';
    for (const [c, r] of [[3, 1], [3, 2], [3, 3]]) ex1 += sqFill(c, r, sq, ox, oy, 'rgba(79,208,138,.42)', '#4fd08a');
    for (const [c, r] of [[1, 1], [2, 1], [1, 3], [2, 3]]) ex1 += sqFill(c, r, sq, ox, oy, 'rgba(0,0,0,.28)');
    ex1 += tok(...sqC(1, 2, sq, ox, oy), 15, '#c8232c', 'J', { sub: 'Jumper' });
    ex1 += tok(...sqC(2, 2, sq, ox, oy), 15, '#1f5fbf', 'P', { prone: true, sub: 'Prone' });
    // Right: diagonal jump (jumper at 1,3, prone at 2,2 -> valid landing: 1,1 / 2,1 / 3,1 / 3,2 / 3,3)
    let ex2 = '';
    for (const [c, r] of [[1, 1], [2, 1], [3, 1], [3, 2], [3, 3]]) ex2 += sqFill(c, r, sq, ox2, oy, 'rgba(79,208,138,.42)', '#4fd08a');
    for (const [c, r] of [[1, 2], [2, 3]]) ex2 += sqFill(c, r, sq, ox2, oy, 'rgba(0,0,0,.28)');
    ex2 += tok(...sqC(1, 3, sq, ox2, oy), 15, '#c8232c', 'J', { sub: 'Jumper' });
    ex2 += tok(...sqC(2, 2, sq, ox2, oy), 15, '#1f5fbf', 'P', { prone: true, sub: 'Prone' });
    return `<figure class="rdiag"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Jumping over a Prone player showing green legal landing squares and dark illegal squares">
      <text x="${ox + 2.5 * sq}" y="19" text-anchor="middle" font-family="Saira Condensed,sans-serif" font-weight="800" font-size="14" fill="currentColor">STRAIGHT JUMP (3 VALID SQUARES)</text>
      ${pitchGrid(5, 4, sq, ox, oy, ex1)}
      <text x="${ox2 + 2.5 * sq}" y="19" text-anchor="middle" font-family="Saira Condensed,sans-serif" font-weight="800" font-size="14" fill="currentColor">DIAGONAL JUMP (5 VALID SQUARES)</text>
      ${pitchGrid(5, 4, sq, ox2, oy, ex2)}
    </svg><figcaption>Jumping over a Prone or Stunned player costs 2 MA. Green squares are legal landing squares (adjacent to the downed player, not already adjacent to the jumper). Apply the higher Tackle Zone count of start or landing square.</figcaption></figure>`;
  },

  'secure-ball': () => {
    const sq = 40, ox = 16, oy = 30, ox2 = 310, W = 570, H = 248;
    const zone = x0 => {
      let s = '';
      for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) s += sqFill(c, r, sq, x0, oy, 'rgba(242,201,76,.16)');
      s += `<rect x="${x0 + 1}" y="${oy + 1}" width="${5 * sq - 2}" height="${5 * sq - 2}" rx="4" fill="none" stroke="#f2c94c" stroke-width="2" stroke-dasharray="6 4"/>`;
      return s;
    };
    let ex1 = zone(ox) + ballSvg(...sqC(2, 2, sq, ox, oy), 8);
    ex1 += tok(...sqC(0, 4, sq, ox, oy), 14, '#c8232c', 'R', { sub: '2+ Pickup' });
    ex1 += `<line x1="${ox + 0.8 * sq}" y1="${oy + 4.2 * sq}" x2="${ox + 2.15 * sq}" y2="${oy + 2.85 * sq}" stroke="#4fd08a" stroke-width="3" marker-end="url(#arrG)"/>`;
    ex1 += tok(...sqC(5, 1, sq, ox, oy), 14, '#1f5fbf', 'D', { sub: '3 sq away' });

    let ex2 = zone(ox2) + ballSvg(...sqC(2, 2, sq, ox2, oy), 8);
    ex2 += tok(...sqC(0, 4, sq, ox2, oy), 14, '#c8232c', 'R');
    ex2 += tok(...sqC(4, 1, sq, ox2, oy), 14, '#1f5fbf', 'D', { sub: 'Within 2 sq!' });
    ex2 += `<line x1="${ox2 + 4.15 * sq}" y1="${oy + 1.65 * sq}" x2="${ox2 + 2.75 * sq}" y2="${oy + 2.35 * sq}" stroke="#ff6166" stroke-width="2.5" stroke-dasharray="4 3"/>`;
    return `<figure class="rdiag"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Secure the Ball 2-square check showing when the action is allowed versus blocked by a standing opponent">
      <defs><marker id="arrG" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 1L10 5L0 9z" fill="#4fd08a"/></marker></defs>
      <text x="${ox + 3 * sq}" y="19" text-anchor="middle" font-family="Saira Condensed,sans-serif" font-weight="800" font-size="14" fill="currentColor">ALLOWED: NO STANDING FOE IN 2 SQ</text>
      ${pitchGrid(6, 5, sq, ox, oy, ex1)}
      <text x="${ox2 + 3 * sq}" y="19" text-anchor="middle" font-family="Saira Condensed,sans-serif" font-weight="800" font-size="14" fill="currentColor">BLOCKED: STANDING FOE INSIDE 2 SQ</text>
      ${pitchGrid(6, 5, sq, ox2, oy, ex2)}
    </svg><figcaption><b>Secure the Ball (Third Season):</b> if no Standing, non-Distracted opponent is within 2 squares of the loose ball (dashed gold 5×5 box) when declaring, move onto the ball and pick it up on a flat 2+ (Pouring Rain −1 still applies), then end activation immediately.</figcaption></figure>`;
  },

  'block-assists': () => {
    const sq = 48, ox = 20, oy = 32, W = 560, H = 240;
    let ex = '';
    // Blocker Red (2,2) ST3 hits Target Blue (3,2) ST3
    ex += sqFill(2, 2, sq, ox, oy, 'rgba(200,35,44,.25)');
    ex += sqFill(3, 2, sq, ox, oy, 'rgba(31,95,191,.25)');
    ex += `<line x1="${ox + 2.75 * sq}" y1="${oy + 2.5 * sq}" x2="${ox + 3.22 * sq}" y2="${oy + 2.5 * sq}" stroke="#f2c94c" stroke-width="4" marker-end="url(#arrY2)"/>`;
    // Offensive assist (valid): Red at (3,1) marking Target, not marked by anyone else
    ex += tok(...sqC(3, 1, sq, ox, oy), 16, '#c8232c', '+1', { stroke: '#4fd08a', sub: 'Free Assist' });
    // Cancelled offensive assist: Red at (3,3) marked by Blue at (4,3)
    ex += tok(...sqC(3, 3, sq, ox, oy), 16, '#c8232c', '✕', { stroke: '#ff6166', sub: 'No Assist' });
    ex += tok(...sqC(4, 3, sq, ox, oy), 16, '#1f5fbf', 'M', { sub: 'Marks' });
    // Defensive assist (valid): Blue at (1,2) marking Blocker, not marked by anyone else
    ex += tok(...sqC(1, 2, sq, ox, oy), 16, '#1f5fbf', '+1', { stroke: '#8ab6ff', sub: 'Def Assist' });
    // Main combatants
    ex += tok(...sqC(2, 2, sq, ox, oy), 17, '#c8232c', 'ST3', { stroke: '#f2c94c', sub: 'Blocker' });
    ex += tok(...sqC(3, 2, sq, ox, oy), 17, '#1f5fbf', 'ST3', { stroke: '#f2c94c', sub: 'Target' });

    const bx = 320;
    return `<figure class="rdiag"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Block assists diagram showing a free offensive assist, a cancelled offensive assist, and a free defensive assist">
      <defs><marker id="arrY2" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 1L10 5L0 9z" fill="#f2c94c"/></marker></defs>
      <text x="${ox + 3 * sq}" y="20" text-anchor="middle" font-family="Saira Condensed,sans-serif" font-weight="800" font-size="14" fill="currentColor">COUNTING ASSISTS ON THE PITCH</text>
      ${pitchGrid(6, 4, sq, ox, oy, ex)}
      <g transform="translate(${bx} 36)" font-family="Barlow,sans-serif" fill="currentColor">
        <text x="0" y="14" font-family="Saira Condensed,sans-serif" font-weight="800" font-size="17">STRENGTH TOTAL</text>
        <text x="0" y="42" font-size="13.5"><tspan font-weight="700" fill="#d9454b">Red Blocker:</tspan> ST 3 + 1 = <tspan font-weight="800">4</tspan></text>
        <text x="0" y="64" font-size="12.5" opacity=".82">• Top Red marks Target &amp; is open (+1)</text>
        <text x="0" y="83" font-size="12.5" opacity=".82">• Bottom Red is Marked by Blue M (0)</text>
        <text x="0" y="114" font-size="13.5"><tspan font-weight="700" fill="#4b8be8">Blue Target:</tspan> ST 3 + 1 = <tspan font-weight="800">4</tspan></text>
        <text x="0" y="136" font-size="12.5" opacity=".82">• Left Blue marks Blocker &amp; is open (+1)</text>
        <rect x="0" y="152" width="222" height="36" rx="8" fill="rgba(242,201,76,.18)" stroke="#c99a2e" stroke-width="1.2"/>
        <text x="111" y="175" text-anchor="middle" font-family="Saira Condensed,sans-serif" font-weight="800" font-size="14">4 vs 4 → Roll 1 Block Die</text>
      </g>
    </svg><figcaption>A teammate gives +1 ST if they Mark the opponent involved in the Block and are <b>not Marked by any other Standing opponent</b> (unless they have the <b>Guard</b> skill).</figcaption></figure>`;
  },

  'block-dice': () => {
    const W = 600, H = 160;
    const faces = [
      { n: 'Player Down', s: 'Blocker down', sub1: 'Armour roll', sub2: '& Turnover!', col: '#b3121b', icon: '<circle cx="32" cy="27" r="11" fill="none" stroke="currentColor" stroke-width="2.6"/><circle cx="28" cy="25" r="2.2" fill="currentColor"/><circle cx="36" cy="25" r="2.2" fill="currentColor"/><path d="M26 37v4M32 37v4M38 37v4M25 36h14" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/>' },
      { n: 'Both Down', s: 'Both down', sub1: 'Block stays up', sub2: 'Wrestle: both Prone', col: '#a8780a', icon: '<path d="M18 42 46 14M18 14 46 42" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><circle cx="32" cy="28" r="6" fill="var(--card,#fff)" stroke="currentColor" stroke-width="2.5"/>' },
      { n: 'Push Back', s: 'Push 1 square', sub1: 'May Follow-up', sub2: '(2 faces on die)', col: '#2f6ea8', icon: '<path d="M16 28h28M34 18l11 10-11 10" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>' },
      { n: 'Stumble', s: 'Push + Down', sub1: 'Push only if Target', sub2: 'has Dodge', col: '#1d7a45', icon: '<path d="M17 37 31 15l7 10 9-9" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="44" cy="36" r="5" fill="none" stroke="currentColor" stroke-width="2.6"/>' },
      { n: 'POW!', s: 'Push + Down', sub1: 'Always knocks', sub2: 'Target down', col: '#1b5a35', icon: '<path d="M32 10 37 22l13-2-9 10 7 12-13-4-7 11-3-13-13-2 11-8-4-12 12 5z" fill="currentColor"/>' },
    ];
    return `<figure class="rdiag"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="The five Blood Bowl Block Die faces: Player Down, Both Down, Push Back, Stumble and POW">
      ${faces.map((f, i) => {
        const x = 6 + i * 118;
        return `<g transform="translate(${x} 6)">
          <rect x="0" y="0" width="112" height="148" rx="10" fill="var(--soft,#eef2ed)" stroke="var(--line,#dce3dc)" stroke-width="1.3"/>
          <g transform="translate(24 8)" style="color:${f.col}"><rect x="4" y="2" width="56" height="52" rx="10" fill="var(--card,#fff)" stroke="${f.col}" stroke-width="2.2"/>${f.icon}</g>
          <text x="56" y="82" text-anchor="middle" font-family="Saira Condensed,sans-serif" font-weight="800" font-size="14.5" fill="currentColor">${f.n}</text>
          <text x="56" y="100" text-anchor="middle" font-family="Barlow,sans-serif" font-weight="600" font-size="10.5" fill="currentColor">${f.s}</text>
          <text x="56" y="118" text-anchor="middle" font-family="Barlow,sans-serif" font-size="9.3" fill="currentColor" opacity=".78">${f.sub1}</text>
          <text x="56" y="132" text-anchor="middle" font-family="Barlow,sans-serif" font-size="9.3" fill="currentColor" opacity=".78">${f.sub2}</text>
        </g>`;
      }).join('')}
    </svg><figcaption>A Block Die has 6 faces: 1 Player Down, 1 Both Down, 2 Push Back, 1 Stumble, and 1 POW!</figcaption></figure>`;
  },

  'pushback-crowd': () => {
    const sq = 44, ox = 16, oy = 30, ox2 = 302, W = 560, H = 224;
    // Left: Pushback 3 squares & Chain Push
    let ex1 = '';
    for (const [c, r] of [[3, 1], [3, 2], [3, 3]]) ex1 += sqFill(c, r, sq, ox, oy, 'rgba(79,208,138,.36)', '#4fd08a');
    ex1 += tok(...sqC(1, 2, sq, ox, oy), 15, '#c8232c', 'B', { sub: 'Blocker' });
    ex1 += tok(...sqC(2, 2, sq, ox, oy), 15, '#1f5fbf', 'T', { sub: 'Target' });
    ex1 += `<line x1="${ox + 2.75 * sq}" y1="${oy + 2.5 * sq}" x2="${ox + 3.45 * sq}" y2="${oy + 1.55 * sq}" stroke="#fff" stroke-width="2.4" marker-end="url(#arrW2)"/>`;
    ex1 += `<line x1="${ox + 2.85 * sq}" y1="${oy + 2.5 * sq}" x2="${ox + 3.45 * sq}" y2="${oy + 2.5 * sq}" stroke="#fff" stroke-width="2.4" marker-end="url(#arrW2)"/>`;
    ex1 += `<line x1="${ox + 2.75 * sq}" y1="${oy + 2.5 * sq}" x2="${ox + 3.45 * sq}" y2="${oy + 3.45 * sq}" stroke="#fff" stroke-width="2.4" marker-end="url(#arrW2)"/>`;
    // Right: Crowd surf off sideline!
    let ex2 = '';
    ex2 += `<rect x="${ox2 + 4 * sq}" y="${oy}" width="${sq}" height="${4 * sq}" fill="rgba(180,26,34,.35)"/>`;
    ex2 += `<line x1="${ox2 + 4 * sq}" y1="${oy}" x2="${ox2 + 4 * sq}" y2="${oy + 4 * sq}" stroke="#fff" stroke-width="3"/>`;
    ex2 += `<text x="${ox2 + 4.5 * sq}" y="${oy + 2 * sq}" text-anchor="middle" transform="rotate(90 ${ox2 + 4.5 * sq} ${oy + 2 * sq})" font-family="Saira Condensed,sans-serif" font-weight="800" font-size="13" fill="#fff">CROWD</text>`;
    ex2 += tok(...sqC(2, 1, sq, ox2, oy), 15, '#c8232c', 'B', { sub: 'Blocker' });
    ex2 += tok(...sqC(3, 1, sq, ox2, oy), 15, '#1f5fbf', 'T', { sub: 'Surfed!' });
    ex2 += tok(...sqC(3, 2, sq, ox2, oy), 15, '#1f5fbf', 'X', { sub: 'Blocks sq' });
    ex2 += tok(...sqC(3, 0, sq, ox2, oy), 15, '#1f5fbf', 'X');
    ex2 += `<line x1="${ox2 + 3.7 * sq}" y1="${oy + 1.5 * sq}" x2="${ox2 + 4.45 * sq}" y2="${oy + 1.5 * sq}" stroke="#ff6166" stroke-width="3.2" marker-end="url(#arrR)"/>`;
    return `<figure class="rdiag"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Pushback direction showing three valid push squares and a Crowd Surf off the sideline">
      <defs>
        <marker id="arrW2" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 1L10 5L0 9z" fill="#fff"/></marker>
        <marker id="arrR" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 1L10 5L0 9z" fill="#ff6166"/></marker>
      </defs>
      <text x="${ox + 2.5 * sq}" y="19" text-anchor="middle" font-family="Saira Condensed,sans-serif" font-weight="800" font-size="14" fill="currentColor">3 VALID PUSHBACK SQUARES</text>
      ${pitchGrid(5, 4, sq, ox, oy, ex1)}
      <text x="${ox2 + 2.5 * sq}" y="19" text-anchor="middle" font-family="Saira Condensed,sans-serif" font-weight="800" font-size="14" fill="currentColor">CROWD SURF (NO EMPTY SQ ON PITCH)</text>
      ${pitchGrid(5, 4, sq, ox2, oy, ex2)}
    </svg><figcaption>Push the target into one of the 3 squares directly away from the Blocker (unoccupied if possible; if all 3 are occupied, Chain Push another player—or push them off the pitch into the Crowd for an immediate Injury Roll!).</figcaption></figure>`;
  },

  'passing-ranges': () => {
    const sq = 32, cols = 15, rows = 5, ox = 16, oy = 32;
    const W = ox * 2 + cols * sq, H = oy + rows * sq + 42;
    let ex = '';
    const band = (c1, c2, fill) => `<rect x="${ox + c1 * sq}" y="${oy}" width="${(c2 - c1) * sq}" height="${rows * sq}" fill="${fill}"/>`;
    ex += band(1, 4, 'rgba(79,208,138,.28)');
    ex += band(4, 7, 'rgba(242,201,76,.26)');
    ex += band(7, 11, 'rgba(240,128,48,.28)');
    ex += band(11, 14, 'rgba(220,53,69,.28)');
    // Interception corridor
    ex += `<line x1="${ox + 0.5 * sq}" y1="${oy + 2.5 * sq}" x2="${ox + 9.5 * sq}" y2="${oy + 1.5 * sq}" stroke="#fff" stroke-width="2.5" stroke-dasharray="6 4"/>`;
    ex += tok(...sqC(0, 2, sq, ox, oy), 12, '#c8232c', 'TH', { sub: 'Thrower' });
    ex += tok(...sqC(5, 2, sq, ox, oy), 12, '#1f5fbf', 'IN', { stroke: '#f2c94c', sub: 'Intercept?' });
    ex += tok(...sqC(9, 1, sq, ox, oy), 12, '#c8232c', 'RC', { sub: 'Receiver' });
    const blbl = (c, t, m) => `<text x="${ox + c * sq}" y="${oy + rows * sq + 16}" text-anchor="middle" font-family="Saira Condensed,sans-serif" font-weight="800" font-size="13" fill="currentColor">${t}</text><text x="${ox + c * sq}" y="${oy + rows * sq + 31}" text-anchor="middle" font-family="Barlow,sans-serif" font-size="11" fill="currentColor" opacity=".8">${m}</text>`;
    return `<figure class="rdiag"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Passing range bands showing Quick Pass, Short Pass, Long Pass, Long Bomb and an interception corridor">
      <text x="${W / 2}" y="20" text-anchor="middle" font-family="Saira Condensed,sans-serif" font-weight="800" font-size="14" fill="currentColor">PASSING RANGE BANDS &amp; INTERCEPTION PATH</text>
      ${pitchGrid(cols, rows, sq, ox, oy, ex)}
      ${blbl(2.5, 'QUICK (1–3 sq)', '0 modifier')}
      ${blbl(5.5, 'SHORT (4–6 sq)', '−1 modifier')}
      ${blbl(9, 'LONG (7–10 sq)', '−2 modifier')}
      ${blbl(12.5, 'LONG BOMB (11–13)', '−3 modifier')}
    </svg><figcaption>Measure from centre of Thrower's square to target square. Any Standing opponent whose square lies under the Range Ruler path between Thrower and landing square may attempt 1 Interception (−3 Accurate / −2 Inaccurate, −1 per Marking player).</figcaption></figure>`;
  },
};

/* ---------- Verified Blood Bowl Third Season (BB2025) Skills & Traits ---------- */
const SKILL_META = {
  // General
  'Block': ['Active', 'On a Both Down Block result, this player may choose not to be Knocked Down.'],
  'Dauntless': ['Active', 'When blocking a stronger opponent, roll D6 + ST; if greater than target\'s ST, match their ST (before assists/modifiers).'],
  'Fend': ['Active', 'Opponents cannot Follow-up after pushing this player back (does not stop Frenzy\'s second block if still adjacent).'],
  'Frenzy*': ['Active', 'Must always Follow-up on a push; if target stays Standing, must immediately make a second Block (using 1 MA if blitzing).'],
  'Kick': ['Active', 'When kicking off (not on LoS or in Wide Zones), halve the Deviation D6 distance (rounding down).'],
  'Pro': ['Active', 'Once per activation, roll 3+ to re-roll a single die (cannot be used on Armour, Injury, Casualty or non-player rolls).'],
  'Steady Footing': ['Active', 'When Knocked Down or Falling Over, roll D6: on a 6, remain Standing instead (no Armour roll, no Turnover).'],
  'Strip Ball': ['Active', 'When pushing back a ball carrier (even without knocking them down), the ball pops loose and Bounces (negated by Sure Hands / Stand Firm).'],
  'Sure Hands': ['Active', 'May re-roll a failed pick-up roll; immune to Strip Ball.'],
  'Tackle': ['Active', 'Opponents cannot use Dodge when leaving this player\'s Tackle Zone or against a Stumble result when blocked by this player.'],
  'Taunt': ['Active', 'When Pushed Back by an opponent\'s Block, the opposing Blocker must Follow-up if able.'],
  'Wrestle': ['Active', 'On a Both Down result, may choose to Place both players Prone (no Armour rolls, no Turnover unless active player held the ball).'],
  // Agility
  'Catch': ['Active', 'May re-roll a failed Catch roll (including Hand-offs, Passes, Kick-offs, and Bounces).'],
  'Defensive': ['Active', 'During the opponent\'s turn, opponents Marked by this player cannot use the Guard or Put the Boot In skills.'],
  'Diving Catch': ['Active', '+1 to Catch an accurate Pass in the target square; may also attempt to Catch a Pass, Kick-off or Throw-in landing in their Tackle Zone (not a Bounce).'],
  'Diving Tackle': ['Active', 'After an opponent rolls (and re-rolls) a Dodge, Jump or Leap out of this Tackle Zone, apply −2 to their roll and Place this player Prone in the vacated square.'],
  'Dodge': ['Active', 'Re-roll one failed Dodge per turn; turns a Stumble Block result against this player into a Push Back (unless opponent has Tackle).'],
  'Hit and Run': ['Active', 'After performing a Block or Stab action (if still Standing and not marked into a turnover), may immediately move 1 free square into an unmarked square.'],
  'Jump Up': ['Active', 'May stand up for free (0 MA). May also declare a Block while Prone on an AG test with +1.'],
  'Leap': ['Active', 'May Jump over any adjacent square (even Standing players or empty squares) for 2 MA, reducing negative TZ modifiers by 1 (to minimum −1 if marked).'],
  'Safe Pair of Hands': ['Active', 'If Knocked Down or Falling Over while holding the ball, place the ball in an adjacent unoccupied square instead of bouncing (cannot be used against Strip Ball).'],
  'Sidestep': ['Active', 'When Pushed Back, this player\'s coach chooses any adjacent unoccupied square instead of the Blocker.'],
  'Sprint': ['Active', 'May attempt to Rush up to 3 times per activation instead of 2.'],
  'Sure Feet': ['Active', 'May re-roll one failed Rush roll per team turn.'],
  // Strength
  'Arm Bar': ['Active', 'If an opponent Falls Over trying to Dodge, Jump or Leap away from this Tackle Zone, apply +1 to the Armour or Injury roll (earns CAS SPP).'],
  'Brawler': ['Active', 'Once per activation when declaring a Block Action (not a Blitz), may re-roll a single Both Down result.'],
  'Break Tackle': ['Active', 'Once per activation, add +1 to a Dodge roll (+2 if ST 5+), declared after rolling and before Diving Tackle.'],
  'Bullseye': ['Active', 'When making a Superb Throw on a Throw Team-mate Action, the thrown player does not Scatter (3) — they land right in the target square.'],
  'Grab': ['Active', 'When declaring a Block Action (not a Blitz), choose any adjacent unoccupied square for the Push Back and cancel Sidestep on the target.'],
  'Guard': ['Active', 'May provide Offensive and Defensive Assists on Blocks even while Marked by other opponents.'],
  'Juggernaut': ['Active', 'On a Blitz, may treat Both Down as Push Back; target cannot use Fend, Stand Firm or Wrestle.'],
  'Mighty Blow': ['Active', 'Apply +1 to either the Armour Roll or the Injury Roll when knocking an opponent down in a Block (choose after rolling).'],
  'Multiple Block': ['Active', 'When declaring a Block Action (not a Blitz), simultaneously Block two adjacent opponents; each target gains +2 ST and no Follow-up is allowed.'],
  'Stand Firm': ['Active', 'May choose not to be Pushed Back (also blocks Chain Pushes, Eye Gouge, and Strip Ball).'],
  'Strong Arm': ['Active', 'Apply +1 to Passing Ability tests when performing a Throw Team-mate Action.'],
  'Thick Skull': ['Passive', 'On an Injury Roll of 8, treated as Stunned instead of Knocked-out (Stunty: 9 becomes KO\'d instead of Badly Hurt).'],
  // Passing
  'Accurate': ['Active', 'Apply +1 to the Passing Ability test on a Quick Pass or Short Pass.'],
  'Cannoneer': ['Active', 'Apply +1 to the Passing Ability test on a Long Pass or Long Bomb.'],
  'Cloud Burster': ['Active', 'On a Long Pass or Long Bomb, force an opponent who succeeds at an Interception to re-roll it.'],
  'Dump-off': ['Active', 'When carrying the ball and an opponent performs a Block (or targeted Special Action) against this player, immediately make a Quick Pass before the Block resolves.'],
  'Give and Go': ['Active', 'After completing a Quick Pass or Hand-off (with no Turnover), may continue moving with remaining MA.'],
  'Hail Mary Pass': ['Active', 'Throw to any square on the pitch regardless of range; rolled as a Long Bomb and always Inaccurate (never Accurate), cannot be intercepted.'],
  'Leader': ['Passive', 'Grants one extra Leader Team Re-roll per half while at least one player with Leader is on the pitch (max 1 per team).'],
  'Nerves of Steel': ['Active', 'Ignore all opposing Tackle Zone modifiers when Passing, Catching, or Intercepting.'],
  'On the Ball': ['Active', 'When opponent declares a Pass, move up to 3 squares before range is measured; also move up to 3 squares after a Kick-off deviates (before landing).'],
  'Pass': ['Active', 'May re-roll a failed Passing Ability test on a Pass Action.'],
  'Punt': ['Active', 'Special Action (once per turn): kick the ball downfield (D8/direction + D6 distance) without causing a Turnover if it lands loose.'],
  'Safe Pass': ['Active', 'On a natural 1 when making a Pass Action, do not Fumble—keep the ball and end activation with no Turnover.'],
  // Mutation
  'Big Hand': ['Active', 'Ignore opposing Tackle Zones and Pouring Rain when picking up the ball.'],
  'Claws': ['Passive', 'On a Block Armour Roll against a Knocked Down opponent, an unmodified 8+ breaks armour regardless of AV (does not stack with Mighty Blow on the Armour roll).'],
  'Disturbing Presence*': ['Passive', 'Opponents within 3 squares suffer −1 to Pass, Throw Team-mate, Throw Bomb, Catch, and Interception rolls (stacks).'],
  'Extra Arms': ['Active', 'Apply +1 to Pick-up, Catch, and Interception rolls.'],
  'Foul Appearance*': ['Passive', 'Before an opponent performs a Block or targeted Special Action against this player, they roll D6: on a 1, the action is wasted.'],
  'Horns': ['Active', 'Gain +1 ST when performing a Block as part of a Blitz Action.'],
  'Iron Hard Skin': ['Passive', 'Opponents cannot apply negative modifiers to this player\'s Armour Value (cancels Claws; Armour cannot be modified by Skills/Traits).'],
  'Monstrous Mouth': ['Active', 'May re-roll a failed Catch roll; immune to Strip Ball.'],
  'Prehensile Tail': ['Active', 'Opponents leaving this player\'s Tackle Zone suffer −1 to their Dodge, Jump, or Leap roll (max one Prehensile Tail per move).'],
  'Tentacles': ['Active', 'When an opponent tries to Dodge, Jump, or Leap out of this Tackle Zone, roll D6 + ST vs D6 + opponent ST: if equal or higher, their move stops in place.'],
  'Two Heads': ['Active', 'Apply +1 to all Dodge rolls.'],
  'Very Long Legs': ['Active', 'Apply +2 to Interception rolls, ignore Cloud Burster, and reduce negative Jump/Leap modifiers by 1.'],
  // Devious (New category in Third Season!)
  'Dirty Player': ['Active', 'Apply +1 to either the Armour Roll or Injury Roll on a Foul Action (choose after rolling).'],
  'Eye Gouge': ['Active', 'When pushing back an opponent in a Block, that target cannot provide Offensive or Defensive Assists until next activated (prevented by Stand Firm).'],
  'Fumblerooski': ['Active', 'During a Move Action while carrying the ball, may drop the ball in a square just vacated without causing a Turnover.'],
  'Lethal Flight': ['Active', 'If thrown via Throw Team-mate and landing/bouncing onto an opponent knocks them down, apply +1 to Armour or Injury (earns CAS SPP).'],
  'Lone Fouler': ['Active', 'When fouling with no Offensive Assists, may re-roll the Armour Roll (a re-rolled double does not cause a Send-off).'],
  'Pile Driver': ['Active', 'After knocking an opponent down in a Block, may Place this player Prone to perform a free Foul (does not count toward 1 Foul/turn limit).'],
  'Put the Boot In': ['Active', 'This player may provide an Offensive Assist on a Foul Action even while Marked by opposing players.'],
  'Quick Foul': ['Active', 'Activation does not end after performing a Foul Action; may continue moving with remaining MA.'],
  'Saboteur': ['Active', 'Secret Weapon only: when Knocked Down by an opponent\'s Block, roll 4+ before Armour to also Knock Down the Blocker (this player is automatically KO\'d).'],
  'Shadowing': ['Active', 'When an opponent successfully Dodges out of this Tackle Zone, roll 4+ to immediately step into the square they vacated (up to MA times/turn).'],
  'Sneaky Git': ['Active', 'Not Sent-off for rolling a double on a Foul Armour Roll (still Sent-off if the Injury Roll is a double).'],
  'Violent Innovator': ['Active', 'Earns Casualty SPP (2 SPP) when causing a Casualty with a Special Action (e.g. Stab, Chainsaw, Projectile Vomit).'],
};

const CORE_TRAITS = [
  ['Big Guy', 'Cannot declare Secure the Ball; usually paired with Loner and a negatrait (Bone Head, Really Stupid, etc.).'],
  ['Loner (X+)', 'To use a Team Re-roll on this player, roll D6 first: only works on X+ (otherwise the Team Re-roll is still spent).'],
  ['Regeneration', 'When suffering a Casualty, roll 4+ before the Casualty Roll to ignore it and move to Reserves (attacker still gets 2 SPP).'],
  ['Right Stuff', 'Can be thrown by a teammate with Throw Team-mate.'],
  ['Stunty*', 'Ignores enemy Tackle Zone penalties when Dodging, suffers −1 to Interceptions, and rolls on the fragile Stunty Injury Table (7–8 KO, 9 Badly Hurt, 10+ Casualty).'],
  ['Secret Weapon', 'Sent-off automatically at the end of any Drive they took part in (Bribes and Argue the Call can save them!).'],
  ['Unsteady', 'Cannot declare a Secure the Ball Action.'],
  ['Bone Head / Really Stupid / Animal Savagery / Unchannelled Fury / Bloodlust', 'Activation traits rolled when declaring an action. Failing Bone Head or Really Stupid makes the player Distracted (loses Tackle Zone and ends activation).'],
  ['Throw Team-mate', 'May throw an adjacent Standing teammate with Right Stuff (Quick or Short Pass range only).'],
  ['Take Root', 'While Standing, roll 2+ on activation or become Rooted (MA 0 until end of Drive or Knocked Down).'],
  ['Stab / Chainsaw / Projectile Vomit / Bombardier / Hypnotic Gaze', 'Special Actions that replace a Block or act as standalone actions; check Declare vs Perform and NAF rulings for exact timing.'],
];

/* The site's skill glossary (SKILL_INFO in src/skills.js, checked against the BB2025 skill texts) is the one
   source for skill summaries; SKILL_META is only the fallback. Skill names link to their glossary entry (#skill-<key>). */
const glossOf = sk => (typeof skInfo === 'function' ? skInfo(String(sk).replace(/\*$/, '')) : null);
function skillMeta(sk) {
  const g = glossOf(sk), m = SKILL_META[sk] || SKILL_META[sk + '*'];
  if (g) return [g.a === 'P' ? 'Passive' : 'Active', g.d.replace(/\[([^\]]+)\]/g, '$1')];
  return m || ['Active', ''];
}
const skLink = (sk, html) => { const g = glossOf(sk); return g ? `<a class="rlink" href="#skill-${g.k}">${html}</a>` : html; };
const traitLinks = name => name.split(' / ').map(t => skLink(t.replace(/\*$/, ''), esc(t))).join(' / ');

/* ---------- 14 Complete Blood Bowl Third Season Chapters ---------- */
const CHAPTERS = [
  {
    id: 'pitch-setup', num: 1, group: 'Basics',
    title: 'The Pitch, Dugouts & Set-Up',
    summary: 'Pitch layout (26×15 squares), End Zones, Wide Zones, legal 11-player set-up, and Dugout boxes.',
    keywords: 'pitch board 26 15 34mm end zone wide zone centre field line of scrimmage los setup 11 players reserves dugout too many players',
    diagram: 'pitch-setup',
    related: ['turn-order', 'kickoff-weather', 'tackle-zones'],
    nafCats: ['General & Actions'],
    blocks: [
      { h: 'Pitch Dimensions & Zones', p: [
        'A standard Blood Bowl pitch is 26 squares long by 15 squares wide (official modern squares are 34 mm × 34 mm). Each team defends one 13-square half, consisting of 12 field squares plus a 1-square End Zone at the back.',
        'Across its width, the pitch is split into a 7-square Centre Field and two 4-square Wide Zones marked by dashed lines. The solid central line dividing the two halves is the Line of Scrimmage (LoS).'
      ]},
      { h: 'Legal Set-Up Before Every Drive', ul: [
        'The kicking team sets up first, followed by the receiving team.',
        'Each team sets up 11 players (or as many available players as they have left in Reserves).',
        'All players must be placed in their own half—never across the Line of Scrimmage.',
        'At least 3 players must stand in the Centre Field directly adjacent to the Line of Scrimmage (if you have 3 or fewer players total, all of them must be placed on the Centre LoS).',
        'No more than 2 players may be placed in each Wide Zone.'
      ]},
      { h: 'Dugouts & Too Many Players', p: [
        'Players not on the pitch wait in one of three Dugout boxes: Reserves (ready for the next Drive), Knocked-out (roll 4+ at the end of each Drive to recover to Reserves), and Casualty / Sent-off (out for the rest of the match).',
        'If a team accidentally sets up more than 11 players and it is caught before the Drive begins, simply fix it. If caught after the first Turn starts, the opposing coach picks the extra player(s) (not holding the ball and not a Star Player) to move straight to Reserves.'
      ]}
    ]
  },
  {
    id: 'profiles-dice', num: 2, group: 'Basics',
    title: 'Player Profiles, Statuses & Dice',
    summary: 'MA, ST, AG, PA, AV explained; Standing, Distracted, Prone & Stunned statuses; dice modifiers and Team Re-rolls.',
    keywords: 'stats characteristics ma st ag pa av standing distracted prone stunned token dice d6 2d6 d8 d16 reroll team reroll loner natural 1 natural 6',
    related: ['tackle-zones', 'moving-dodging', 'skills-traits'],
    nafCats: ['General & Actions'],
    blocks: [
      { h: 'The Five Characteristics', table: {
        head: ['Stat', 'Name', 'How It Works'],
        rows: [
          ['MA', 'Move Allowance', 'How many squares the player can move in a Move Action (plus up to 2 Rush squares). Standing up costs 3 MA.'],
          ['ST', 'Strength', 'Compared (with Assists) in [[blocking|Block Actions]] to decide how many Block Dice are rolled and who chooses.'],
          ['AG', 'Agility', 'Target on a D6 (e.g. 3+) for Dodging, Picking Up, Catching, Jumping, Landing, and Intercepting. Lower is better.'],
          ['PA', 'Passing Ability', 'Target on a D6 (e.g. 3+, or “–” if unable to pass) for [[passing|Pass Actions]] and Throw Team-mate. Lower is better.'],
          ['AV', 'Armour Value', 'Target on 2D6 (e.g. 9+) for an opponent to break this player\'s armour when Knocked Down or Fouled. Higher is tougher.'],
        ]
      }},
      { h: 'The Four Player Statuses (Third Season)', ul: [
        'Standing: Upright and active; projects a [[tackle-zones|Tackle Zone]] and can use Active skills.',
        'Distracted (new in Third Season): Player stays upright with a Distracted token. They have NO Tackle Zone, cannot use Active skills/traits, cannot Catch or Intercept, and if they become Distracted mid-activation their activation ends immediately. Distracted clears automatically as soon as they are next activated (before declaring their action!).',
        'Prone: Lying face-up (or marked with a Prone token). Has no Tackle Zone; must spend 3 MA to stand up when activated (players with base MA 2 or less must roll 4+ to stand up).',
        'Stunned: Lying face-down (or marked with a Stunned token). Cannot be activated during their team\'s next turn; flips to Prone at the end of that turn.'
      ]},
      { h: 'Dice Rules & Team Re-rolls', ul: [
        'On Agility and Passing tests, a natural 1 always fails and a natural 6 always succeeds.',
        'Modifiers can reduce a D6 result below 1 (e.g. rolling 2 with −4 = −2, confirmed in the May 2026 Errata), but a D6 can never be modified above 6.',
        'You may use at most one Team Re-roll per dice roll (and never re-roll a re-rolled die). Team Re-rolls can only be spent during your own Team Turn (and during Charge! on kick-off), never on Armour, Injury, Casualty, or Crowd rolls. Unused Team Re-rolls refresh at Half-Time.',
        'Players with Loner (X+) must first roll X+ on a D6 before a Team Re-roll works—if they fail, the Team Re-roll is still lost.'
      ]}
    ]
  },
  {
    id: 'tackle-zones', num: 3, group: 'Basics',
    title: 'Tackle Zones & Marking',
    summary: 'How the 8 surrounding squares control the pitch, define Marking vs Open players, and apply penalties.',
    keywords: 'tackle zone tz marking marked open adjacent distract prone stunned',
    diagram: 'tackle-zones',
    related: ['moving-dodging', 'blocking', 'ball-handling', 'passing'],
    nafCats: ['General & Actions'],
    blocks: [
      { h: 'What Is a Tackle Zone?', p: [
        'Every Standing player who is not Distracted projects a Tackle Zone into all 8 squares immediately surrounding them (orthogonally and diagonally). Any opposing player standing inside one of those 8 squares is Marked; a player with no opponents adjacent is Open.',
        'Prone, Stunned, and Distracted players have no Tackle Zone and do not Mark anyone.'
      ]},
      { h: 'Every Place Tackle Zones Matter', ul: [
        '[[moving-dodging|Dodging]]: Leaving a Marked square requires a Dodge roll, with −1 per opponent Marking the square you move into.',
        '[[blocking|Blocking & Fouling]]: Teammates Marking the target give +1 Offensive Assist (if not Marked by another opponent).',
        '[[ball-handling|Picking Up & Catching]]: −1 per opposing player Marking the player attempting to pick up or catch the ball.',
        '[[passing|Passing & Intercepting]]: −1 per opponent Marking the thrower or interceptor.',
        '[[kickoff-weather|Kick-Off Events]]: Events like Solid Defence, High Kick, Quick Snap!, and Charge! only allow selecting Open players.'
      ]}
    ]
  },
  {
    id: 'turn-order', num: 4, group: 'Basics',
    title: 'Game Flow, Rounds, Actions & Turnovers',
    summary: 'Two halves of 8 rounds, Pre-Game & End-of-Drive sequences, Declare vs Perform, and the complete Turnover checklist.',
    keywords: 'half halves rounds turns pre-game sequence drive activation declare perform forego turnover end of drive ko recovery extra time penalties',
    related: ['pitch-setup', 'kickoff-weather', 'touchdowns-stalling', 'league-play'],
    nafCats: ['General & Actions'],
    blocks: [
      { h: 'Match Structure', p: [
        'A Blood Bowl match consists of two Halves of 8 Rounds each (16 Turns per coach). In each Round, the receiving team goes first, then the kicking team. At Half-Time, the teams swap who kicks and receives, and Team Re-rolls refresh.',
        'A Drive lasts from Kick-Off until either team scores a Touchdown or the 8th Round of the half finishes. After a Touchdown, the scoring team kicks off to start the next Drive.'
      ]},
      { h: 'Sequences of Play', table: {
        head: ['Phase', 'Steps in Order'],
        rows: [
          ['Pre-Game Sequence', '1. Fans (Dedicated Fans + D3 Fair-Weather Fans = Fan Factor) · 2. Weather (2D6) · 3. Take On Journeymen (league) · 4. Inducements (league) · 5. Roll-off to decide Kicking vs Receiving team.'],
          ['Start of Drive', '1. Set-Up (Kicking team first, then Receiving) · 2. Kick-Off (Nominate Kicker → Place ball → Deviate D8+D6) · 3. Kick-Off Event (2D6) · 4. Ball lands (Catch / Bounce / Touchback).'],
          ['Your Team Turn', 'Advance Turn Marker → Activate players one by one (each declares 1 Action or Foregoes Activation) until all have acted or a Turnover occurs → Flip Stunned players to Prone at end of turn.'],
          ['End of Drive', '1. Secret Weapons sent off (Argue / Bribes) · 2. End-of-Drive effects (e.g. Sweltering Heat) · 3. Recover Knocked-Out players (4+ per player, +1 per Blitzer\'s Best Keg) · 4. Reset for next Drive or Half-Time.'],
        ]
      }},
      { h: 'Actions & “Declare vs Perform”', p: [
        'Each player may be activated once per turn to declare one Action. Unlimited players may declare Move or Block, while these actions are strictly once per team turn: Blitz, Pass, Hand-off, Foul, Throw Team-mate, and Secure the Ball.',
        'Third Season makes a key distinction between declaring an action (at the start of activation) and performing it (when the dice are actually rolled). For example, during a Blitz you declare a Blitz Action—you never declare a Block Action, so skills like Brawler, Grab, and Multiple Block cannot be used on a Blitz! Meanwhile, a free Foul from Pile Driver is performed without declaring a Foul Action, so it does not use up your 1 Foul per turn.'
      ]},
      { h: 'The Turnover Checklist (All Triggers)', note: 'A Turnover immediately ends your Team Turn—even if you still have unactivated players! Always do safe moves first and risky rolls last.', ul: [
        'An active player Falls Over during their own activation (failed Dodge, Rush, Jump, or Landing).',
        'An active-team player is Knocked Down during their own team\'s turn (e.g. Skull or Both Down on a Block, or Crowd Rock from [[touchdowns-stalling|Stalling]]).',
        'An active-team ball carrier is Placed Prone (e.g. Wrestle) or pushed off the pitch.',
        'Failing to pick up the ball (including failing a [[ball-handling|Secure the Ball]] roll).',
        'Fumbling a [[passing|Pass Action]].',
        'Failing to catch a Pass or Hand-off so that the ball comes to rest on the ground (no Turnover if it bounces straight into another active teammate who catches it!).',
        'An opposing player ends up with the ball after a Pass, Hand-off, or successful Interception.',
        'A thrown teammate carrying the ball fails to land safely, lands in the crowd, or is eaten.',
        'An active player is Sent-off for committing a [[fouling|Foul]].',
        'A Touchdown is scored (ends the Drive immediately).'
      ]}
    ]
  },
  {
    id: 'kickoff-weather', num: 5, group: 'Core Play',
    title: 'Weather & Kick-Off Events',
    summary: 'Full Blood Bowl Third Season Weather Table (2D6), Kick-Off sequence, Touchbacks, and Kick-Off Event Table (2D6).',
    keywords: 'weather sweltering heat very sunny pouring rain blizzard kick-off kickoff deviate touchback get the ref time-out solid defence high kick cheering fans brilliant coaching changing weather quick snap charge dodgy snack pitch invasion bounce scatter',
    diagram: 'scatter-deviation',
    related: ['pitch-setup', 'turn-order', 'ball-handling'],
    nafCats: ['Kick-Off & Inducements'],
    blocks: [
      { h: 'Kick-Off Sequence & Touchbacks', ul: [
        'Nominate a Kicking Player (not adjacent to the Line of Scrimmage unless no other option, and not in a Wide Zone).',
        'Place the ball on any target square in the receiving team\'s half. It immediately Deviates (1× D8 direction, 1× D6 squares; halve D6 rounded down if the kicker has Kick).',
        'While the ball is still high in the air, roll 2D6 on the Kick-Off Event Table and resolve it completely.',
        'Then the ball lands: if a player occupies the landing square, they make an unmodified Agility test (minus Marking penalties—NO −1 for a kick-off in Third Season!) to Catch it. If empty or dropped, the ball Bounces 1 square (D8).',
        'Touchback: If the ball ever leaves the pitch or crosses into the kicking team\'s half (from Deviation, Bounce, or Changing Weather), the receiving coach simply hands the ball to any Standing player on their team!'
      ]},
      { h: 'Weather Table (2D6)', table: {
        head: ['2D6', 'Weather', 'Effect'],
        rows: [
          ['2', 'Sweltering Heat', 'At the end of each Drive, roll 1 D3; each coach randomly sends that many players who were on the pitch to Reserves—they must sit out the next Drive.'],
          ['3', 'Very Sunny', '−1 modifier to all Passing Ability tests.'],
          ['4–10', 'Perfect Conditions', 'Clear skies—no special effect.'],
          ['11', 'Pouring Rain', '−1 modifier to Pick-up (including Secure the Ball), Catch, and Interception rolls.'],
          ['12', 'Blizzard', '−1 modifier to all Rush attempts; only Quick Passes and Short Passes may be attempted.'],
        ]
      }},
      { h: 'Kick-Off Event Table (2D6 — Third Season)', table: {
        head: ['2D6', 'Event', 'Effect'],
        rows: [
          ['2', 'Get the Ref', 'Both teams gain 1 free Bribe for the rest of the match.'],
          ['3', 'Time-Out!', 'If the kicking team\'s Turn Marker is on 6, 7, or 8, move both Turn Markers back 1; otherwise move both forward 1.'],
          ['4', 'Solid Defence', 'Kicking coach picks up to D3+3 Open players and re-sets them legally in their half.'],
          ['5', 'High Kick', 'Receiving coach may place 1 Open player directly under the ball\'s landing square.'],
          ['6', 'Cheering Fans', 'Both roll D6 + Cheerleaders. Winner (or both on a tie) gains +1 Offensive Assist on their first Block Action in their next turn.'],
          ['7', 'Brilliant Coaching', 'Both roll D6 + Assistant Coaches. Winner (or both on a tie) gains 1 free Team Re-roll for this Drive.'],
          ['8', 'Changing Weather', 'Roll again on the Weather Table. If the new result is Perfect Conditions, the ball Scatters (3) in the air before landing.'],
          ['9', 'Quick Snap!', 'Receiving coach picks up to D3+3 Open players; each may immediately move 1 square in any direction (even into the opponent\'s half).'],
          ['10', 'Charge!', 'Kicking coach picks up to D3+3 Open players and activates them one by one for free Move actions (1 may Blitz, 1 Throw Team-mate, 1 Kick Team-mate; Team Re-rolls allowed; ends immediately if any falls over or is knocked down).'],
          ['11', 'Dodgy Snack', 'Both roll D6. Lower roller (or both on a tie) randomly picks 1 player on the pitch and rolls D6: on 2+, −1 MA and −1 AV for the Drive; on 1, sent to Reserves for the Drive!'],
          ['12', 'Pitch Invasion', 'Both roll D6 + Fan Factor. Lower roller (or both on a tie) randomly selects D3 players on the pitch—they are immediately Placed Prone and Stunned.'],
        ]
      }}
    ]
  },
  {
    id: 'moving-dodging', num: 6, group: 'Core Play',
    title: 'Moving, Dodging, Jumping & Rushing',
    summary: 'Regular movement, standing up, Dodging modifiers, Jumping over Prone/Stunned players, and Rushing.',
    keywords: 'move movement stand up standing up dodge dodging agility test jump jumping over prone rush rushing gfi go for it diving tackle tentacles shadowing',
    diagram: 'dodging',
    extraDiagram: 'jumping',
    related: ['tackle-zones', 'ball-handling', 'turn-order', 'skills-traits'],
    nafCats: ['General & Actions', 'Skills & Traits'],
    blocks: [
      { h: 'Move Actions & Standing Up', ul: [
        'A player may move up to their Move Allowance (MA) in any direction (including diagonally) into unoccupied squares. Diagonals cost 1 MA just like straight squares.',
        'Standing Up from Prone costs 3 MA (0 MA with Jump Up). Players with base MA 2 or less must roll 4+ on a D6 to stand up (on 1–3, they stay Prone and their activation ends; no Turnover).',
        'A player can never voluntarily move off the pitch.'
      ]},
      { h: 'Dodging Out of Tackle Zones', p: [
        'Whenever you move out of a square where you are Marked, move the piece to the destination square and make an Agility Test (D6 ≥ AG). Apply −1 for each opposing player Marking the destination square (not the square you left!).',
        'If you succeed, keep moving. If you fail, the player Falls Over in the destination square—make an Armour Roll and suffer an immediate [[turn-order|Turnover]]. Remember: the Dodge skill lets you re-roll 1 failed Dodge per turn unless the opponent you left has Tackle.'
      ]},
      { h: 'Jumping Over Prone or Stunned Players', ul: [
        'Costs 2 squares of MA (you may Rush if needed, rolling all Rushes first—failing a Rush falls in your starting square!).',
        'Target must be an unoccupied square adjacent to the Prone/Stunned player, and NOT already adjacent to your starting square (see green squares in the diagram below).',
        'Roll an Agility Test with a penalty equal to the HIGHER of: opponents Marking your starting square, OR opponents Marking the landing square (do not add both!).',
        'On failure, you Fall Over in the landing square (Turnover). On a natural 1, you Fall Over in your starting square instead. A player may Jump more than once per turn if they have the MA!'
      ]},
      { h: 'Rushing (Going For It)', p: [
        'After spending all normal MA, a player may Rush up to 2 extra squares (3 with Sprint). Roll a D6 for each Rush square: 2+ succeeds (3+ in a Blizzard); on a 1, the player trips and Falls Over in that square (Turnover).',
        'If a Rush square also requires a Dodge or Pick-up, always roll the Rush FIRST, then the Dodge, then the Pick-up.'
      ]}
    ]
  },
  {
    id: 'ball-handling', num: 7, group: 'Combat & Ball',
    title: 'Ball Handling, Secure the Ball & Throw-Ins',
    summary: 'Picking up, the new Third Season Secure the Ball action, Catching modifiers, Bouncing, and Crowd Throw-Ins.',
    keywords: 'ball pickup pick up secure the ball 2+ catch catching bounce throw-in crowd corner loose ball pouring rain sure hands',
    diagram: 'secure-ball',
    related: ['moving-dodging', 'passing', 'touchdowns-stalling', 'turn-order'],
    nafCats: ['General & Actions'],
    blocks: [
      { h: 'Picking Up the Ball', p: [
        'Moving voluntarily into a square containing a loose ball forces an immediate Agility Test: −1 per opponent Marking you, −1 in Pouring Rain. Failure causes an immediate [[turn-order|Turnover]] and the ball Bounces 1 square (D8).',
        'If a player is pushed onto a loose ball involuntarily (e.g. from a Block), they cannot pick it up—it simply Bounces without causing a Turnover.'
      ]},
      { h: 'Secure the Ball (New in Third Season!)', note: 'Once per team turn. Cannot be declared by players with the Big Guy keyword or Unsteady trait.', ul: [
        'Requirement: When declaring the action, the ball must be loose on the ground and NO Standing, non-Distracted opponent may be within 2 squares of the ball.',
        'Action: Make a free Move Action that MUST end on the ball\'s square (if you fail to reach it, Turnover). Then roll a D6 (NOT an Agility test): on 2+, you pick up the ball and your activation immediately ends!',
        'Pouring Rain (−1) DOES apply to Secure the Ball (making it 3+), while Agility-test modifiers do not. Rolling a 1 (or failing) causes a Turnover and Bounce.'
      ]},
      { h: 'Catching & Throw-Ins', table: {
        head: ['Catch Situation', 'Roll & Modifiers (Third Season)'],
        rows: [
          ['Accurate Pass / Hand-off / Kick-off / Inaccurate Pass', 'AG test, −1 per Marking opponent, −1 in Pouring Rain. (No extra −1 for Kick-off or Inaccurate Pass in Third Season!)'],
          ['Bouncing Ball / Throw-in from Crowd', 'AG test, −1 for Bounce, −1 per Marking opponent, −1 in Pouring Rain.'],
          ['Ball Leaves the Pitch (Throw-In)', 'Place Throw-In template on the last square the ball occupied facing inward. Roll D6 for direction (1–2 left diagonal, 3–4 straight in, 5–6 right diagonal; from a corner, 1–2 along sideline, 3–4 diagonal, 5–6 along endline) and 2D6 for distance.'],
        ]
      }}
    ]
  },
  {
    id: 'blocking', num: 8, group: 'Combat & Ball',
    title: 'Blocking, Assists, Block Dice & Pushbacks',
    summary: 'Block vs Blitz, Offensive & Defensive Assists, reading all 5 Block Die faces, Chain Pushes, Crowd Surfs, and Follow-Up.',
    keywords: 'block blitz assist assists offensive defensive guard strength st block dice skull both down push back stumble pow chain push crowd surf follow up frenzy',
    diagram: 'block-assists',
    extraDiagram: 'block-dice',
    thirdDiagram: 'pushback-crowd',
    related: ['tackle-zones', 'injuries', 'fouling', 'skills-traits'],
    nafCats: ['General & Actions', 'Skills & Traits'],
    blocks: [
      { h: 'Block Action vs Blitz Action', ul: [
        'Block Action: A Standing player hits one adjacent Standing opponent. Unlimited Block Actions per turn; player cannot move before or after (except Following-up).',
        'Blitz Action (once per team turn): Combines a Move Action with a single Block Action against a target you must be able to reach. Throwing the Block costs 1 square of MA (you may Rush for it), and you may continue spending any remaining MA after the Block!'
      ]},
      { h: 'Comparing Strength & Choosing Block Dice', table: {
        head: ['Modified Strength Comparison', 'Block Dice Rolled', 'Who Chooses the Result?'],
        rows: [
          ['Equal Strength (e.g. 3 vs 3)', '1 Die', 'Blocker\'s Coach'],
          ['Higher Strength (e.g. 4 vs 3)', '2 Dice', 'Stronger Player\'s Coach'],
          ['Over Double Strength (e.g. 7 vs 3, NOT 6 vs 3)', '3 Dice', 'Stronger Player\'s Coach'],
        ]
      }},
      { h: 'Pushbacks, Chain Pushes, Crowd Surfs & Follow-Up', ul: [
        'Whenever Push Back, Stumble, or POW is chosen, push the target 1 square into one of the 3 squares directly away from the Blocker (must pick an unoccupied square if one exists).',
        'Chain Push: If all 3 push squares are occupied, push the target into one of them and immediately push that occupant 1 square away in the same manner until someone lands in an empty square (or the Crowd).',
        'Pushed into the Crowd (Crowd Surf): If a player is pushed off the pitch, they are immediately removed—skip the Armour Roll and roll straight on the [[injuries|Injury Table]]! (A Stunned result sends them to Reserves instead.)',
        'Follow-Up: After pushing a target back, the Blocker may step into the square the target just vacated (free—uses 0 MA; mandatory with Frenzy or opponent\'s Taunt; blocked by Fend).'
      ]}
    ]
  },
  {
    id: 'injuries', num: 9, group: 'Combat & Ball',
    title: 'Armour, Injuries, Casualties & Apothecaries',
    summary: 'Armour rolls, standard & Stunty Injury tables, Third Season D16 Casualty table, Lasting Injuries, Hatred, and Apothecaries.',
    keywords: 'armour armor av injury table stunned ko knocked out casualty d16 badly hurt seriously hurt serious injury niggling lasting injury dead stunty hatred apothecary regeneration crowd surf',
    related: ['blocking', 'fouling', 'league-play'],
    nafCats: ['General & Actions', 'Skills & Traits'],
    blocks: [
      { h: 'Breaking Armour', p: [
        'Whenever a player is Knocked Down, Falls Over, or is Fouled, the opposing coach rolls 2D6 against the player\'s Armour Value (AV). If the modified roll meets or beats the player\'s AV (e.g. 9+ on AV 9+), armour is broken—proceed to the Injury Roll! (Exception: Crowd Surfs skip the Armour Roll and go straight to Injury.)'
      ]},
      { h: 'Injury Tables (2D6)', table: {
        head: ['2D6', 'Standard Injury Table', 'Stunty Injury Table'],
        rows: [
          ['2–6', 'Stunned (remains on pitch face-down / token)', 'Stunned'],
          ['7', 'Stunned', 'Knocked-out (to KO box)'],
          ['8', 'Knocked-out (Thick Skull treats 8 as Stunned)', 'Knocked-out'],
          ['9', 'Knocked-out', 'Badly Hurt (automatic Casualty, no D16 roll; Thick Skull treats as KO)'],
          ['10–12', 'Casualty — roll D16 on Casualty Table', 'Casualty — roll D16 on Casualty Table'],
        ]
      }},
      { h: 'Casualty Table (D16 — Third Season) & Lasting Injuries (D6)', table: {
        head: ['D16', 'Casualty Result', 'League Effect'],
        rows: [
          ['1–8', 'Badly Hurt', 'Misses the rest of this match; no long-term effect.'],
          ['9–10', 'Seriously Hurt', 'Miss Next Game (MNG).'],
          ['11–12', 'Serious Injury', 'Niggling Injury (+1 to future Casualty rolls against this player) + MNG.'],
          ['13–14', 'Lasting Injury', 'MNG + roll D6: 1–2 Head (−1 AV), 3 Knee (−1 MA), 4 Arm (−1 PA), 5 Hip (−1 AG), 6 Shoulder (−1 ST). May Temporarily Retire.'],
          ['15–16', 'Dead!', 'Permanently removed from the roster (unless saved by Apothecary or Regeneration).'],
        ]
      }},
      { h: 'Apothecaries, Regeneration & Hatred (Third Season)', ul: [
        'Regeneration (4+): Roll before the Casualty Roll. On 4+, the player ignores the Casualty and goes to Reserves (the attacker still earns 2 SPP!).',
        'Apothecary (once per match): May turn a Knocked-out result straight into Stunned on the pitch, OR re-roll a D16 Casualty Roll (coach chooses which result to keep; if Badly Hurt is chosen, the player goes to Reserves!). In Third Season, Apothecaries MAY be used on Star Players too.',
        'Hatred (X) (new in Third Season): When a player suffers a Seriously Hurt, Serious Injury, or Lasting Injury from an opposing player in league play, they may gain Hatred against that opponent\'s keyword (re-roll a Skull/Both Down vs them!).'
      ]}
    ]
  },
  {
    id: 'fouling', num: 10, group: 'Combat & Ball',
    title: 'Fouling, Sent-Off, Argue the Call & Bribes',
    summary: 'Putting the boot in, Foul Assists, rolling doubles, Arguing the Call, and using Bribes.',
    keywords: 'foul fouling boot prone stunned assists sent off referee double argue the call bribe bribes sneaky git dirty player pile driver',
    related: ['blocking', 'injuries', 'turn-order'],
    nafCats: ['General & Actions', 'Kick-Off & Inducements', 'Skills & Traits'],
    blocks: [
      { h: 'Performing a Foul Action', ul: [
        'Once per team turn (free Fouls from Pile Driver do not count toward this limit). The player may make a free Move Action first, then Foul one adjacent Prone or Stunned opponent (activation ends afterwards unless they have Quick Foul).',
        'Make an Armour Roll: apply +1 for each Offensive Assist (Standing teammate Marking the target who is not Marked by another opponent) and −1 for each Defensive Assist (Standing opponent Marking the fouler who is not Marked by another player).',
        'Note: Offensive Assists on a Foul are optional if declared before rolling (useful with Sneaky Git!), whereas Defensive Assists are always applied (GW May 2026 FAQ; check [[naf|NAF Rulings]] for tournament handling).'
      ]},
      { h: 'Caught by the Ref, Argue the Call & Bribes', ul: [
        'If the Armour Roll OR the Injury Roll shows a natural double (e.g. 2+2, 5+5), the fouler is Sent-off—removed for the rest of the match and causing an immediate [[turn-order|Turnover]]! (Sneaky Git prevents being sent off on an Armour double, but not an Injury double.)',
        'Argue the Call (before Bribes): Roll D6. On a 6 (“Well, When You Put It Like That…”), the player stays on the pitch with NO Turnover! On 2–5, sent off as normal. On a 1 (“You\'re Outta Here!”), the Head Coach is also ejected and cannot Argue the Call for the rest of the match.',
        'Bribes: Roll D6 — on 2+, the Send-off and Turnover are cancelled (on a 1, the Bribe is wasted). In Third Season, you MAY spend multiple Bribes on a single Send-off (and you can still use Bribes even if your Head Coach was ejected!).'
      ]}
    ]
  },
  {
    id: 'passing', num: 11, group: 'Combat & Ball',
    title: 'Passing, Interceptions, Hand-Offs & Throw Team-Mate',
    summary: 'Simplified Third Season Passing (Accurate / Inaccurate / Fumble), Interceptions without Deflections, Hand-Offs, and Throw Team-Mate.',
    keywords: 'pass passing quick short long bomb range ruler chart accurate inaccurate fumble interception intercept hand-off handoff throw team-mate ttm right stuff bullseye landing',
    diagram: 'passing-ranges',
    related: ['ball-handling', 'turn-order', 'tackle-zones', 'downloads'],
    nafCats: ['General & Actions', 'Skills & Traits'],
    blocks: [
      { h: 'Pass Action Sequence (Third Season)', p: [
        'Once per team turn, the ball carrier may make a free Move Action and then throw the ball. Third Season removed Wildly Inaccurate passes and Deflections—passing is faster and cleaner!'
      ], ul: [
        '1. Declare Target Square (need not contain a teammate).',
        '2. Measure Range using the 34 mm Range Ruler or Passing Range Chart (see [[downloads|Downloads]] for printable to-scale tools!).',
        '3. Test for Accuracy (Passing Ability Test): Roll D6 vs Thrower\'s PA, applying range modifier (Quick 0, Short −1, Long −2, Long Bomb −3), −1 per opponent Marking the Thrower, and −1 in Very Sunny weather.',
        '4. Outcomes: Meet/beat PA (or natural 6) = Accurate Pass (lands on target square). Fail PA = Inaccurate Pass (Scatters 3× D8 from the target square). Natural 1 OR modified 1 or less = Fumbled Pass (ball Bounces from Thrower\'s square; immediate Turnover!).',
        '5. Interceptions (if not Fumbled): One Standing, non-Distracted opponent whose square is crossed by the Range Ruler between Thrower and landing square may roll an Agility Test: −3 vs Accurate, −2 vs Inaccurate, −1 per opponent Marking the interceptor, −1 in Pouring Rain. Natural 6 always succeeds! A successful Interception immediately gives them the ball, awards 2 SPP, and causes a Turnover.',
        '6. Resolve Landing: If a player is in the landing square, they roll to Catch (if empty or dropped, the ball Bounces). If the active team fails to end up with the ball, Turnover!'
      ]},
      { h: 'Hand-Off & Throw Team-Mate', ul: [
        'Hand-Off (once per turn): Move up to MA, then hand the ball to an adjacent Standing teammate. No Passing roll—just a standard Catch roll! (Can be combined with a Pass in the same turn, since they are separate once-per-turn actions.)',
        'Throw Team-Mate (once per turn, requires Throw Team-mate + Right Stuff): Quick Pass (0) or Short Pass (−1) range ONLY. Succeed = Superb Throw (Scatters 3× D8 from target unless Thrower has Bullseye!). Fail = Subpar Throw (Scatters 3× D8 and landing gets −1). Natural 1 / modified ≤1 = Fumbled Throw (Bounces 1 sq from Thrower).',
        'Landing: Thrown teammate rolls AG test (−1 per opponent Marking landing square, −1 on Subpar/Fumbled). Fail = Falls Over (Armour roll; only a Turnover if carrying the ball!). Landing on another player knocks that player down (Armour roll) and the thrown player bounces again!'
      ]}
    ]
  },
  {
    id: 'touchdowns-stalling', num: 12, group: 'Combat & Ball',
    title: 'Scoring Touchdowns & The Stalling Rule',
    summary: 'How Touchdowns are scored (including on your opponent\'s turn) and the Third Season Stalling mechanic.',
    keywords: 'touchdown td score scoring end zone stalling stall rock crowd takes action winnings bonus forego',
    related: ['turn-order', 'ball-handling', 'league-play'],
    nafCats: ['General & Actions', 'Skills & Traits'],
    blocks: [
      { h: 'Scoring a Touchdown', ul: [
        'A Touchdown is scored the instant a Standing player in possession of the ball is in the opposing End Zone during their team\'s turn (ends the Drive immediately, awards 3 SPP, and the scoring team kicks off next).',
        'Opponent\'s Turn Touchdown: If a Standing opposing ball carrier is pushed into your End Zone during your turn, or catches a bouncing ball while Standing in your End Zone, they score immediately at the end of that action! (Exception per NAF/BB2025: if Strip Ball strips the ball as they are pushed into the End Zone, no Touchdown is scored.)'
      ]},
      { h: 'The Third Season Stalling Rule', note: 'New in Third Season! Also tracked for Post-Game Winnings (+10k if your team never Stalled). Check tournament packs—some NAF events turn Stalling off.', ul: [
        'When is a player Stalling? If a player who already has the ball at the start of their activation COULD move into the opposing End Zone and score without rolling ANY dice (no Dodge, no Rush, no Bloodlust, etc.), and ends—or Foregoes—their activation without scoring, they are Stalling!',
        'The Crowd Takes Action: Immediately roll a D6 (cannot be Team Re-rolled!). If the roll is equal to or greater than your team\'s current Turn number (e.g. 2+ on Turn 2, 6+ on Turn 6, impossible on Turn 7–8), an angry fan hurls a rock: the player is Knocked Down (Armour roll, ball bounces) and a Turnover is caused!'
      ]}
    ]
  },
  {
    id: 'league-play', num: 13, group: 'League & Skills',
    title: 'League Play, Inducements, SPP & Post-Game',
    summary: 'Drafting a 1,000k league team, Inducements, Post-Game Winnings, SPP table, Advancement costs, Elite skills, and Expensive Mistakes.',
    keywords: 'league draft 1000k treasury journeymen inducements petty cash post-game winnings dedicated fans spp star player points advancement random primary secondary elite value increase expensive mistakes redraft',
    related: ['injuries', 'touchdowns-stalling', 'skills-traits'],
    nafCats: ['Kick-Off & Inducements'],
    blocks: [
      { h: 'Drafting, Journeymen & Inducements', ul: [
        'New league teams start with 1,000,000 gold pieces (1,000k) to hire at least 11 players (max 16), Team Re-rolls, Sideline Staff (Assistant Coaches 10k, Cheerleaders 10k, Apothecary 50k), and extra Dedicated Fans (10k each, starting at 1).',
        'Journeymen: If you have fewer than 11 available players before a league game (due to MNG/deaths), fill up to 11 with free Linemen carrying the Loner (4+) trait; you may hire them permanently after the match.',
        'Inducements: Compare Current Team Value (CTV, excluding MNG players). The lower-CTV underdog receives Petty Cash equal to the difference (plus may spend Treasury) to buy one-game Inducements: Prayers to Nuffle (10k), Temp Cheerleaders (5k), Part-Time Assistants (20k), Team Mascot (25k), Weather Mage (25k), Blitzer\'s Best Kegs (50k), Bribes (100k / 50k Bribery & Corruption), Wandering Apothecary (100k), Extra Team Training (100k), Halfling Master Chef (300k / 100k Halflings), Mercenaries, Wizards, or up to 2 Star Players.'
      ]},
      { h: 'Post-Game Sequence & Winnings', ul: [
        '1. Winnings = (Fan Attendance ÷ 2 + Touchdowns Scored + 1 if your team never Stalled) × 10,000 gp.',
        '2. Update Dedicated Fans: If you won, roll D6—if higher than current DF, +1 DF. If you lost, roll D6—if lower than current DF, −1 DF (min 1). Draw = no change.',
        '3. Award & Spend SPP (see tables below).',
        '4. Hire, Fire & Temporarily Retire: Hire new players BEFORE firing old ones (confirmed May 2026 FAQ). Re-rolls bought after league start cost double!',
        '5. Expensive Mistakes: If you still hold 100k+ in Treasury, roll D6—higher treasuries risk Minor Incident (lose D3×10k), Major Incident (lose half), or Catastrophe (keep only 2D6×10k).'
      ]},
      { h: 'Earning SPP & Advancement Costs (Third Season)', table: {
        head: ['Action / Advancement', 'SPP', 'Notes / Value Increase'],
        rows: [
          ['Completion / Throw Team-mate / Safe Landing', '1 SPP', 'Pass caught by teammate; thrown teammate lands safely.'],
          ['Casualty Caused / Interception', '2 SPP', 'Block Casualties (or Arm Bar / Lethal Flight / Violent Innovator). Brawlin\' Brutes: 3 SPP CAS, 2 SPP TD.'],
          ['Touchdown', '3 SPP', 'Awarded to the scoring player.'],
          ['Most Valuable Player (MVP)', '4 SPP', 'Chosen randomly from players who played (or league rules).'],
          ['Random Primary (1st → 6th)', '3 / 4 / 6 / 8 / 10 / 15', 'Roll two random skills in a Primary category, pick one. +20k (+30k if Elite).'],
          ['Chosen Primary (1st → 6th)', '6 / 8 / 12 / 16 / 20 / 30', 'Choose any Primary skill. +20k (+30k if Elite: Block, Dodge, Guard, Mighty Blow).'],
          ['Chosen Secondary (1st → 6th)', '10 / 12 / 16 / 20 / 24 / 34', 'Choose any Secondary skill. +40k (+50k if Elite).'],
          ['Characteristic Improvement (1st → 6th)', '14 / 16 / 20 / 24 / 28 / 38', 'Roll D16 on stat table (or take Secondary instead). AV +10k, MA/PA +20k, AG +40k (league/site), ST +80k.'],
        ]
      }}
    ]
  },
  {
    id: 'skills-traits', num: 14, group: 'League & Skills',
    title: 'Skills & Traits Directory (All 72 BB2025 Skills)',
    summary: 'Active vs Passive skills, Elite skills, the new Devious category, and a searchable reference of every Third Season skill & core trait.',
    keywords: 'skills traits active passive mandatory elite block dodge guard mighty blow general agility strength passing mutation devious big guy loner stunty regeneration',
    related: ['profiles-dice', 'blocking', 'passing', 'league-play'],
    nafCats: ['Skills & Traits', 'Star Players'],
    isSkillDir: true,
    blocks: [
      { h: 'How Skills & Traits Work in Third Season', ul: [
        'Active Skills work while the player is Standing and NOT Distracted (unless the skill explicitly states otherwise, e.g. Jump Up). Passive Skills always apply regardless of status.',
        'All skills are optional to use UNLESS marked with an asterisk (*), like Frenzy*, Disturbing Presence*, or Foul Appearance*, which are mandatory.',
        'Elite Skills: Block, Dodge, Guard, and Mighty Blow carry an extra +10k Team Value surcharge in leagues and are typically capped in NAF / Matched Play tournaments.',
        'New Category — Devious (D): Dirty Player, Sneaky Git, Shadowing, Pile Driver, Fumblerooski, plus brand-new Third Season skills like Eye Gouge, Lone Fouler, Put the Boot In, Quick Foul, Lethal Flight, Saboteur, and Violent Innovator!'
      ]}
    ]
  }
];

/* ---------- NAF Competitive Play: League vs Tournament Differences ---------- */
const NAF_DIFFS = [
  {
    title: 'Resurrection Format',
    badge: 'Core Difference',
    league: 'Players earn SPP, buy advancements between matches, and carry Miss Next Game, Niggling Injuries, Lasting Injuries, and Deaths forward.',
    naf: 'Every round resets your roster to its exact starting state. No SPP are gained, no injuries or deaths carry over, and raised Zombies/Rotters disappear after the match.'
  },
  {
    title: 'Team Tiers & Skill Packages',
    badge: 'Team Building',
    league: 'All teams start with 1,000k gold and develop organically over a season.',
    naf: 'Races are grouped into Tiers (typically 3–7 tiers). Lower-tier rosters get extra gold and more Skill Points / Skill Gold upfront so every race can compete on level ground. Try Tapiola\'s built-in EuroBowl 2026 & World Cup 2027 builder on Team lists!'
  },
  {
    title: 'Elite Skill Caps & Stacking',
    badge: 'BB2025 Balance',
    league: 'No hard cap on how many players take Block, Dodge, Guard, or Mighty Blow (each simply adds +10k extra TV).',
    naf: 'Elite skills cost extra Skill Points/Gold and are strictly capped (standard Matched Play caps each individual Elite skill at 4 added copies; many NAF events also cap total Elites or ban/tax stacking 2 skills on one player).'
  },
  {
    title: 'Pre-Bought Inducements & Star Players',
    badge: 'No Petty Cash',
    league: 'Underdog gets Petty Cash equal to the CTV gap right before each match to buy Inducements.',
    naf: 'There is no pre-game Petty Cash phase. Allowed inducements (Bribes, Kegs, Chef, Mascot, Star Players) are bought into your roster upfront. Highlander rule often applies (if both coaches hire the same Star Player, neither plays—or check pack). Mega-Stars (Griff, Morg, Hakflem, H\'thark, Ivan, etc.) are usually banned or heavily taxed.'
  },
  {
    title: 'NAF Races (Including Slann)',
    badge: 'Roster Eligibility',
    league: 'Uses the official Blood Bowl Third Season rosters (plus Spike! Journals).',
    naf: 'NAF sanctions all official Third Season rosters plus the community-maintained NAF Slann roster (Tournament Organisers confirm in their pack whether Slann is active—both EuroBowl 2026 and World Cup 2027 include Slann).'
  },
  {
    title: 'Swiss Rounds, Clocks & Sportsmanship',
    badge: 'Match Conduct',
    league: 'Scheduled fixtures, playoffs with Overtime/Penalties, flexible game length.',
    naf: 'Swiss pairings after Round 1 (similar records play each other), strict ~2h–2h15m rounds (chess clocks often available), no Overtime in Swiss rounds, no “Illegal Procedure” penalties (just politely remind your opponent to move their Turn Marker), and TOs state explicitly whether BB2025 Stalling rules are active.'
  }
];

/* ---------- NAF Recommendations & Clarifications for Third Season (BB2025) ----------
   Verified against NAF Recommendations and Clarifications for BB2025 (v2025-12-22) and GW May 2026 Designer's Commentary & FAQ.
   Types: 'ruling' (NAF Ruling), 'errata' (Errata / Fix), 'change' (BB2025 Change), 'faq' (FAQ Clarification) */
const NAF_RULINGS = [
  // General & Actions
  { cat: 'General & Actions', type: 'ruling', topic: 'Modifying Dice Rolls', pg: '33', rule: 'profiles-dice',
    text: 'Dice rolls may be modified below 1 (and never above 6). Confirmed in GW May 2026 Errata—e.g. rolling a 2 with −4 gives −2.' },
  { cat: 'General & Actions', type: 'change', topic: 'Blitz Action Target', pg: '64', rule: 'blocking',
    text: 'The declared target of a Blitz Action must be within reach of the blitzing player (including possible Rushes). Special Actions replacing the Block still cost 1 MA.' },
  { cat: 'General & Actions', type: 'errata', topic: 'Fouling Assists', pg: '69', rule: 'fouling',
    text: 'NAF Dec 2025 ruled Offensive & Defensive Foul Assists are not optional. Note: GW May 2026 FAQ later ruled Offensive Assists ARE optional if declared before rolling (Defensive Assists remain mandatory)—check your TO\'s precedence order!' },
  { cat: 'General & Actions', type: 'change', topic: 'Catching Kick-Offs & Inaccurate Passes', pg: '49, 72', rule: 'ball-handling',
    text: 'No −1 modifier applies when catching a Kick-off directly or catching an Inaccurate Pass (only a Bouncing ball gives −1).' },
  { cat: 'General & Actions', type: 'change', topic: 'Jumping Over Players (Multiple & Failed Rush)', pg: '56', rule: 'moving-dodging',
    text: 'Jumping is NOT limited to once per activation. If a player fails a Rush while attempting to Jump, they Fall Over in the square they Jumped FROM.' },
  { cat: 'General & Actions', type: 'errata', topic: 'Rushing Order', pg: '58', rule: 'moving-dodging',
    text: 'A player may only Rush after spending all regular Move Allowance (MA).' },
  { cat: 'General & Actions', type: 'errata', topic: 'Secure the Ball & Pouring Rain', pg: '46, 59', rule: 'ball-handling',
    text: 'The −1 modifier from Pouring Rain applies to Secure the Ball (making it a 3+). Agility-test modifiers do not apply. Confirmed in GW May 2026 FAQ.' },
  { cat: 'General & Actions', type: 'faq', topic: 'Secure the Ball Timing', pg: '59', rule: 'ball-handling',
    text: 'The “no Standing opponent within 2 squares” check happens when DECLARING the action. If an opponent moves closer later (e.g. via Shadowing), the action still finishes. Confirmed in GW May 2026 FAQ.' },
  { cat: 'General & Actions', type: 'faq', topic: 'Stalling Roll Cannot Be Re-rolled', pg: '33, 81', rule: 'touchdowns-stalling',
    text: 'The Crowd Takes Action D6 roll for Stalling may NOT be re-rolled with a Team Re-roll or Pro.' },
  { cat: 'General & Actions', type: 'faq', topic: 'Standing Up (MA 2 or Less)', pg: '48, 54, 58', rule: 'profiles-dice',
    text: 'Temporary MA modifiers (such as Dodgy Snack) are ignored when checking whether a player has MA 2 or less and needs a 4+ to stand up.' },
  { cat: 'General & Actions', type: 'change', topic: 'Star Players Count Toward Min 11', pg: '89', rule: 'league-play',
    text: 'In core BB2025 rules, Star Players count toward the 11-player minimum—however, most NAF tournament packs override this and require 11 roster players BEFORE hiring Star Players. Always check the rules pack!' },
  // Kick-Off & Inducements
  { cat: 'Kick-Off & Inducements', type: 'change', topic: 'Apothecaries on Star Players', pg: '32, 68', rule: 'injuries',
    text: 'Apothecaries may be used on ANY player on your team, including Star Players.' },
  { cat: 'Kick-Off & Inducements', type: 'errata', topic: 'Multiple Bribes on One Send-Off', pg: '144', rule: 'fouling',
    text: 'Multiple Bribes may be used against a single Send-off (and Bribes can still be used even if you cannot Argue the Call).' },
  { cat: 'Kick-Off & Inducements', type: 'change', topic: 'Kick-Off: Charge! Re-rolls', pg: '48', rule: 'kickoff-weather',
    text: 'During the Charge! kick-off event, Team Re-rolls and Skills may be used just like in a normal Team Turn. Confirmed in GW May 2026 FAQ.' },
  { cat: 'Kick-Off & Inducements', type: 'faq', topic: 'Kick-Off: Cheering Fans Carry-Over', pg: '48', rule: 'kickoff-weather',
    text: 'The +1 Offensive Assist bonus applies to the winner\'s first Block Action in their next turn (check exact Drive carry-over with TO if a 1-turn score happens without blocking).' },
  { cat: 'Kick-Off & Inducements', type: 'faq', topic: 'Team Mascot & Team Captain', pg: '144, 155', rule: 'league-play',
    text: 'If a Team Mascot re-roll is kept free via Team Captain, you must roll the Mascot 4+ check again the next time you use it. Confirmed in GW May 2026 FAQ.' },
  // Skills & Traits
  { cat: 'Skills & Traits', type: 'errata', topic: 'Brawler with Frenzy / Multiple Block & Pro', pg: '33, 126, 133', rule: 'skills-traits',
    text: 'Brawler cannot be combined with Pro to re-roll two dice of the same Block pool. GW May 2026 FAQ also clarifies Brawler is once per activation (either Frenzy hit, not both) and cannot be used on a Blitz.' },
  { cat: 'Skills & Traits', type: 'faq', topic: 'Break Tackle Timing', pg: '126', rule: 'moving-dodging',
    text: 'Break Tackle may be applied AFTER seeing the Dodge die roll and BEFORE an opponent declares Diving Tackle.' },
  { cat: 'Skills & Traits', type: 'faq', topic: 'Chainsaw Counter-Block', pg: '126', rule: 'skills-traits',
    text: 'The +3 Armour modifier does NOT apply if an opponent fails a Block against the Chainsaw player—only on a Chainsaw Attack or when the Chainsaw player is Knocked Down by an opponent.' },
  { cat: 'Skills & Traits', type: 'change', topic: 'Mighty Blow & Claws on Opponent\'s Turn', pg: '62, 127, 131', rule: 'blocking',
    text: 'Both Mighty Blow and Claws MAY be used during the opponent\'s turn (e.g. when the opponent rolls Skull or Both Down against your player!).' },
  { cat: 'Skills & Traits', type: 'change', topic: 'Dauntless Before Modifiers', pg: '127, 129', rule: 'blocking',
    text: 'Dauntless is resolved BEFORE applying Strength modifiers such as Horns or Assists.' },
  { cat: 'Skills & Traits', type: 'change', topic: 'Diving Catch +1 Condition', pg: '70, 127', rule: 'passing',
    text: 'The +1 Catch bonus applies whenever the player is in the target square of a Pass Action.' },
  { cat: 'Skills & Traits', type: 'change', topic: 'Diving Tackle & Shadowing Order', pg: '55, 127, 135', rule: 'moving-dodging',
    text: 'Order when Dodging away: Tentacles → Move → Dodge roll & re-rolls → Diving Tackle (opponent goes Prone in vacated square) → Shadowing (only if Dodge succeeded and vacated square wasn\'t taken by Diving Tackle).' },
  { cat: 'Skills & Traits', type: 'errata', topic: 'Dodge Optional & Lost When Distracted', pg: '39, 62, 127', rule: 'profiles-dice',
    text: 'Using Dodge against a Stumble is optional. Distracted players CANNOT use Dodge (or Block) because Active skills are disabled while Distracted.' },
  { cat: 'Skills & Traits', type: 'change', topic: 'Dump-Off & Foul Appearance Timing', pg: '128', rule: 'blocking',
    text: 'Both trigger when PERFORMING the Block (right before dice are rolled), NOT when declaring a Blitz at the start of activation.' },
  { cat: 'Skills & Traits', type: 'faq', topic: 'Eye Gouge Scope', pg: '128', rule: 'blocking',
    text: 'Only the direct target of the Block gets Eye Gouged (not Chain-Pushed bystanders). Eye Gouge also blocks Foul Assists.' },
  { cat: 'Skills & Traits', type: 'errata', topic: 'Fumblerooski Square', pg: '128', rule: 'ball-handling',
    text: 'Only applies to the last empty square the player moved out of (cannot drop it onto an occupied square). Also still triggers Stalling check if player could have walked in to score!' },
  { cat: 'Skills & Traits', type: 'faq', topic: 'Leader Re-roll & Team Captain', pg: '130, 155', rule: 'skills-traits',
    text: 'Leader re-roll is available whenever a player with Leader is on the pitch (including returning from KO), and Team Captain can be rolled on a Leader re-roll.' },
  { cat: 'Skills & Traits', type: 'faq', topic: 'Lone Fouler Re-rolled Double', pg: '130', rule: 'fouling',
    text: 'If a Lone Fouler rolls a double on Armour and re-rolls it into a non-double, they are NOT Sent-off. Confirmed in GW May 2026 FAQ.' },
  { cat: 'Skills & Traits', type: 'errata', topic: 'Multiple Block (Special Actions & Assists)', pg: '53, 132', rule: 'blocking',
    text: 'Multiple Block cannot be used with Special Actions or on a Blitz. IMPORTANT: NAF Dec 2025 ruled the two targets do NOT assist each other, whereas GW May 2026 FAQ ruled they DO—verify which your tournament uses!' },
  { cat: 'Skills & Traits', type: 'faq', topic: 'Pile Driver Extra Foul', pg: '69, 133', rule: 'fouling',
    text: 'A free Foul from Pile Driver does NOT count toward your 1 Foul Action per turn limit, and still benefits from Dirty Player / Sneaky Git / Lone Fouler.' },
  { cat: 'Skills & Traits', type: 'errata', topic: 'Projectile Vomit Self-Armour', pg: '133', rule: 'turn-order',
    text: 'Breaking your own armour with Projectile Vomit only causes a Turnover if the vomiting player is carrying the ball.' },
  { cat: 'Skills & Traits', type: 'faq', topic: 'Punt Re-rolls', pg: '33, 134', rule: 'skills-traits',
    text: 'Team Re-rolls may be spent to re-roll the direction or distance die of a Punt Special Action.' },
  { cat: 'Skills & Traits', type: 'errata', topic: 'Safe Pair of Hands vs Strip Ball', pg: '135, 136', rule: 'blocking',
    text: 'Safe Pair of Hands cannot be used when knocked down by a player using Strip Ball.' },
  { cat: 'Skills & Traits', type: 'change', topic: 'Stand Firm Blocks Eye Gouge & Strip Ball', pg: '128, 136', rule: 'blocking',
    text: 'Choosing not to be Pushed Back via Stand Firm prevents both Eye Gouge and Strip Ball from triggering. Confirmed in GW May 2026 FAQ.' },
  { cat: 'Skills & Traits', type: 'errata', topic: 'Strip Ball Pushing Into End Zone', pg: '80, 136', rule: 'touchdowns-stalling',
    text: 'No Touchdown is scored if a ball carrier is pushed into the End Zone and stripped of the ball by Strip Ball.' },
  { cat: 'Skills & Traits', type: 'change', topic: 'Take Root & Tentacles Triggers', pg: '137', rule: 'moving-dodging',
    text: 'Take Root only rolls when the player is Standing. Tentacles triggers whenever an opponent attempts to Dodge, Jump, or Leap out of the Tackle Zone.' },
  // Star Players
  { cat: 'Star Players', type: 'errata', topic: 'Grim Ironjaw (Multiple Block vs Frenzy)', pg: '194', rule: 'blocking',
    text: 'Grim can only use either Multiple Block OR Frenzy on a given Block (if using Multiple Block, ignore Frenzy). Confirmed in GW May 2026 FAQ.' },
  { cat: 'Star Players', type: 'errata', topic: 'Deeproot Strongbranch (Crash Landing)', pg: 'PDF', rule: 'passing',
    text: 'When a teammate thrown by Deeproot bounces into an occupied square, they still crash-land as normal.' },
  { cat: 'Star Players', type: 'errata', topic: 'Dribl & Drull (+1 Modifier)', pg: 'PDF', rule: 'fouling',
    text: 'Their special ability\'s +1 modifier applies to the Injury Roll.' },
  { cat: 'Star Players', type: 'errata', topic: 'Grak & Crumbleberry', pg: 'PDF', rule: 'passing',
    text: 'Picking up Crumbleberry while he carries the ball is NOT a Turnover. If no open square exists around Grak, Bounce Crumbleberry from Grak\'s square.' },
  { cat: 'Star Players', type: 'errata', topic: 'Puggy Baconbreath & Ripper Bolgrot', pg: '195', rule: 'profiles-dice',
    text: 'Their personal once-per-game dice re-roll/modifier abilities apply ONLY to their own personal dice rolls, not globally to the team.' },
  { cat: 'Star Players', type: 'faq', topic: 'Scyla Anfingrimm (4 Blocks)', pg: 'PDF', rule: 'blocking',
    text: 'When Scyla\'s Fury of the Blood God triggers, Scyla makes 4 Blocks in total (Frenzy applies twice).' },
];

const NAF_TYPE_META = {
  ruling: { label: 'NAF Ruling', cls: 'rb-ruling', desc: 'Rule is clear as written, but NAF recommends a competitive adjustment.' },
  errata: { label: 'Errata / Fix', cls: 'rb-errata', desc: 'Fixes an ambiguous rule or unintended interaction.' },
  change: { label: 'BB2025 Change', cls: 'rb-change', desc: 'Different from Second Season (BB2020)—easy for veteran coaches to misplay.' },
  faq:    { label: 'FAQ', cls: 'rb-faq', desc: 'Clarification of a common tabletop question.' },
};

/* ---------- Printable Document Generators (A4 HTML/SVG, 100% offline & print-ready) ---------- */
function printShell(title, extraCss, body, landscape = false) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title><style>
@page{size:A4${landscape ? ' landscape' : ''};margin:10mm}
*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font:9pt/1.32 "Segoe UI",Arial,Helvetica,sans-serif;color:#13201a;margin:0;padding:14px;background:#f4f6f2}
.sheet{background:#fff;max-width:${landscape ? '277mm' : '190mm'};margin:0 auto 14px;padding:10mm;border:1px solid #d5ddd5;border-radius:6px}
.bar{max-width:${landscape ? '277mm' : '190mm'};margin:0 auto 10px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;background:#1b5a35;color:#fff;padding:10px 14px;border-radius:8px;font-size:10pt}
.bar button{font:700 10pt/1 inherit;padding:8px 14px;border:0;border-radius:6px;background:#fff;color:#1b5a35;cursor:pointer}
.bar button:hover{background:#eef2ed}
h1{font-size:15pt;margin:0 0 2px;letter-spacing:.02em;text-transform:uppercase;color:#1b5a35}
h2{font-size:10.5pt;margin:9px 0 4px;padding:2px 6px;background:#1b5a35;color:#fff;text-transform:uppercase;letter-spacing:.04em;border-radius:3px}
.sub{font-size:8.5pt;color:#4a5a50;margin:0 0 8px}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:8mm}
table{border-collapse:collapse;width:100%;margin:3px 0 6px;font-size:8.2pt}
th,td{border:1px solid #b8c4bc;padding:2.5px 4.5px;text-align:left;vertical-align:top}
th{background:#e7eee8;font-weight:700;color:#13201a}
td.c,th.c{text-align:center;white-space:nowrap}
ul,ol{margin:3px 0 6px;padding-left:16px}li{margin:1.5px 0}
.box{border:1px solid #b8c4bc;border-left:3px solid #a8780a;background:#fbfaf5;padding:5px 7px;margin:4px 0;font-size:8.3pt}
.pb{page-break-before:always;break-before:page}
.foot{font-size:7.5pt;color:#56675c;margin-top:8px;border-top:1px solid #dce3dc;padding-top:4px;display:flex;justify-content:space-between}
@media print{body{background:#fff;padding:0}.bar{display:none}.sheet{border:0;margin:0;padding:0;max-width:none;border-radius:0}}
${extraCss}
</style></head><body>
<div class="bar"><span><b>${esc(title)}</b> — Print at <b>100% / Actual Size</b> (A4${landscape ? ' Landscape' : ''}) or Save as PDF</span><button onclick="window.print()">Print / Save PDF</button></div>
${body}
</body></html>`;
}

function genCheatSheet() {
  const page1 = `<div class="sheet">
    <h1>Blood Bowl Third Season — Quick-Reference Sheet</h1>
    <p class="sub">Tapiola Blood Bowl (tapiolabowl.org) · Verified Third Season (BB2025) core tables &amp; sequences · Page 1 of 2</p>
    <div class="cols">
      <div>
        <h2>Sequence of Play</h2>
        <ol>
          <li><b>Pre-Game:</b> Fans (DF + D3) → Weather (2D6) → Journeymen → Inducements → Roll-off to Kick/Receive.</li>
          <li><b>Start of Drive:</b> Set-Up (Kicker first; max 11, min 3 Centre LoS, max 2 per Wide Zone) → Nominate Kicker → Place Kick → Deviate (D8 + D6) → Kick-Off Event (2D6) → Land (Catch / Bounce / Touchback).</li>
          <li><b>Team Turns:</b> 2 Halves × 8 Rounds. Receiving team goes first. Flip Stunned → Prone at end of your turn.</li>
          <li><b>End of Drive:</b> Secret Weapons (Argue / Bribes) → Sweltering Heat → KO Recovery (4+, +1/Keg).</li>
        </ol>
        <h2>Weather Table (2D6)</h2>
        <table><thead><tr><th class="c">2D6</th><th>Condition</th><th>Effect</th></tr></thead><tbody>
          <tr><td class="c"><b>2</b></td><td>Sweltering Heat</td><td>End of Drive: roll D3; each team randomly benches that many players from pitch for next Drive.</td></tr>
          <tr><td class="c"><b>3</b></td><td>Very Sunny</td><td>−1 to all Passing Ability tests.</td></tr>
          <tr><td class="c"><b>4–10</b></td><td>Perfect</td><td>No effect.</td></tr>
          <tr><td class="c"><b>11</b></td><td>Pouring Rain</td><td>−1 to Pick-up (incl. Secure the Ball), Catch, and Interception rolls.</td></tr>
          <tr><td class="c"><b>12</b></td><td>Blizzard</td><td>−1 to Rush rolls; Quick and Short Passes only.</td></tr>
        </tbody></table>
        <h2>Player Actions</h2>
        <table><thead><tr><th>Action</th><th class="c">Limit</th><th>Notes</th></tr></thead><tbody>
          <tr><td><b>Move</b></td><td class="c">Any</td><td>Up to MA + 2 Rushes (2+). Stand up = 3 MA (MA ≤2: 4+).</td></tr>
          <tr><td><b>Block</b></td><td class="c">Any</td><td>Standing vs adjacent Standing opponent.</td></tr>
          <tr><td><b>Blitz</b></td><td class="c">1/turn</td><td>Move + Block (Block costs 1 MA). Declare Blitz, not Block!</td></tr>
          <tr><td><b>Secure Ball</b></td><td class="c">1/turn</td><td>No Standing non-Distracted foe in 2 sq → Move onto ball, 2+ pickup, ends activation. No Big Guys/Unsteady.</td></tr>
          <tr><td><b>Pass</b></td><td class="c">1/turn</td><td>Move then Pass (Quick 0 / Short −1 / Long −2 / Bomb −3).</td></tr>
          <tr><td><b>Hand-Off</b></td><td class="c">1/turn</td><td>Move then give ball to adjacent teammate (Catch roll only).</td></tr>
          <tr><td><b>Foul</b></td><td class="c">1/turn</td><td>Move then Armour roll vs adjacent Prone/Stunned foe.</td></tr>
          <tr><td><b>Throw Mate</b></td><td class="c">1/turn</td><td>Quick/Short only, Right Stuff teammate.</td></tr>
        </tbody></table>
        <div class="box"><b>Stalling (Third Season):</b> Ball carrier who could score with zero dice rolls and finishes/foregoes activation without scoring → roll D6 (no Re-roll): if ≥ current Turn #, Knocked Down + Turnover! Also forfeits +10k no-stalling Winnings bonus.</div>
      </div>
      <div>
        <h2>Kick-Off Event Table (2D6)</h2>
        <table><thead><tr><th class="c">2D6</th><th>Event</th><th>Effect</th></tr></thead><tbody>
          <tr><td class="c"><b>2</b></td><td>Get the Ref</td><td>Both teams gain 1 free Bribe for the match.</td></tr>
          <tr><td class="c"><b>3</b></td><td>Time-Out!</td><td>Kicker on Turn 6–8: both markers −1; else both +1.</td></tr>
          <tr><td class="c"><b>4</b></td><td>Solid Defence</td><td>Kicking team re-sets up to D3+3 Open players legally.</td></tr>
          <tr><td class="c"><b>5</b></td><td>High Kick</td><td>1 Open receiving player moves under the landing square.</td></tr>
          <tr><td class="c"><b>6</b></td><td>Cheering Fans</td><td>D6 + Cheerleaders; winner (or both) gets +1 Off. Assist on first Block next turn.</td></tr>
          <tr><td class="c"><b>7</b></td><td>Brilliant Coaching</td><td>D6 + Assistants; winner (or both) gets 1 free Team Re-roll for Drive.</td></tr>
          <tr><td class="c"><b>8</b></td><td>Changing Weather</td><td>Re-roll Weather. If Perfect, ball Scatters (3) before landing.</td></tr>
          <tr><td class="c"><b>9</b></td><td>Quick Snap!</td><td>Receiving team moves up to D3+3 Open players 1 sq any direction.</td></tr>
          <tr><td class="c"><b>10</b></td><td>Charge!</td><td>Kicking team activates up to D3+3 Open players (free Moves; 1 Blitz, 1 TTM, 1 KTM; Re-rolls OK; stops on fall/knockdown).</td></tr>
          <tr><td class="c"><b>11</b></td><td>Dodgy Snack</td><td>D6 roll-off; loser (or both) picks 1 random player: 2+ = −1 MA/AV for Drive; 1 = sent to Reserves!</td></tr>
          <tr><td class="c"><b>12</b></td><td>Pitch Invasion</td><td>D6 + Fan Factor; loser (or both) randomly Stuns D3 players.</td></tr>
        </tbody></table>
        <h2>The Turnover (Immediate Turn End)</h2>
        <ul>
          <li>Active player Falls Over or active-team player is Knocked Down.</li>
          <li>Active ball carrier is Placed Prone or pushed off the pitch.</li>
          <li>Failed Pick-up (incl. Secure the Ball) or Fumbled Pass.</li>
          <li>Pass/Hand-off not caught by active team (no TO if bounced into another active player who catches it).</li>
          <li>Opponent catches/intercepts your Pass or Hand-off.</li>
          <li>Thrown ball-carrier fails landing, lands in crowd, or is eaten.</li>
          <li>Active player Sent-off for a Foul · or a Touchdown is scored.</li>
        </ul>
      </div>
    </div>
    <div class="foot"><span>Blood Bowl Third Season (BB2025) Quick Reference</span><span>tapiolabowl.org</span></div>
  </div>`;

  const page2 = `<div class="sheet pb">
    <h1>Combat, Passing, Injuries &amp; League Tables</h1>
    <p class="sub">Tapiola Blood Bowl (tapiolabowl.org) · Verified Third Season (BB2025) core tables · Page 2 of 2</p>
    <div class="cols">
      <div>
        <h2>Blocking &amp; Block Dice</h2>
        <p style="margin:3px 0"><b>Assists:</b> +1 ST per Standing teammate Marking opponent who is not Marked by another opponent (Guard ignores). Equal = 1 die; Higher = 2 dice (stronger picks); Over Double = 3 dice (stronger picks).</p>
        <table><thead><tr><th>Face</th><th>Result</th></tr></thead><tbody>
          <tr><td><b>Player Down</b></td><td>Blocker Knocked Down (Turnover!).</td></tr>
          <tr><td><b>Both Down</b></td><td>Both Knocked Down (Block stays up; Wrestle Places both Prone).</td></tr>
          <tr><td><b>Push Back (×2)</b></td><td>Push target 1 sq away; Blocker may Follow-up.</td></tr>
          <tr><td><b>Stumble</b></td><td>Push + Knocked Down (Push only if target has Dodge &amp; Blocker lacks Tackle).</td></tr>
          <tr><td><b>POW!</b></td><td>Push + Knocked Down.</td></tr>
        </tbody></table>
        <h2>Injury Tables (2D6)</h2>
        <table><thead><tr><th class="c">2D6</th><th>Standard</th><th>Stunty</th></tr></thead><tbody>
          <tr><td class="c"><b>2–6</b></td><td>Stunned</td><td>Stunned</td></tr>
          <tr><td class="c"><b>7</b></td><td>Stunned</td><td>Knocked-out</td></tr>
          <tr><td class="c"><b>8</b></td><td>Knocked-out (Thick Skull: Stunned)</td><td>Knocked-out</td></tr>
          <tr><td class="c"><b>9</b></td><td>Knocked-out</td><td>Badly Hurt (auto CAS)</td></tr>
          <tr><td class="c"><b>10–12</b></td><td>Casualty (roll D16)</td><td>Casualty (roll D16)</td></tr>
        </tbody></table>
        <h2>Casualty Table (D16) &amp; Lasting Injury (D6)</h2>
        <table><thead><tr><th class="c">D16</th><th>Result</th><th>Effect</th></tr></thead><tbody>
          <tr><td class="c"><b>1–8</b></td><td>Badly Hurt</td><td>Out for match only.</td></tr>
          <tr><td class="c"><b>9–10</b></td><td>Seriously Hurt</td><td>Miss Next Game (MNG).</td></tr>
          <tr><td class="c"><b>11–12</b></td><td>Serious Injury</td><td>Niggling Injury (+1 future CAS rolls) + MNG.</td></tr>
          <tr><td class="c"><b>13–14</b></td><td>Lasting Injury</td><td>MNG + D6: 1–2 −1 AV · 3 −1 MA · 4 −1 PA · 5 −1 AG · 6 −1 ST.</td></tr>
          <tr><td class="c"><b>15–16</b></td><td>Dead!</td><td>Dead (Apothecary / Regeneration 4+ may save).</td></tr>
        </tbody></table>
        <p style="margin:3px 0;font-size:8pt"><b>Crowd Surf:</b> Skip Armour Roll → straight to Injury Table (Stunned → Reserves).</p>
      </div>
      <div>
        <h2>Passing, Catching &amp; Fouling</h2>
        <ul>
          <li><b>Ranges:</b> Quick (1–3 sq) 0 · Short (4–6) −1 · Long (7–10) −2 · Long Bomb (11–13) −3 (in a straight line; diagonals: see the range chart). Also −1 per Marking foe, −1 Very Sunny.</li>
          <li><b>Outcomes:</b> ≥ PA / nat 6 = Accurate · &lt; PA = Inaccurate (Scatter 3× D8) · nat 1 or mod ≤1 = Fumble (Bounce from thrower, TO).</li>
          <li><b>Interception:</b> 1 Standing foe under Range Ruler rolls AG: −3 Accurate / −2 Inaccurate, −1/Mark, −1 Rain; nat 6 succeeds (2 SPP + TO).</li>
          <li><b>Catching:</b> AG test, −1/Mark, −1 Rain, −1 Bounce (NO −1 for Kick-off or Inaccurate Pass!).</li>
          <li><b>Fouling:</b> Armour roll +1/Off. Assist, −1/Def. Assist. Natural double on Armour or Injury = Sent-off (TO). <b>Argue:</b> 1 Coach ejected, 2–5 Sent-off, 6 Stays! <b>Bribe:</b> 2+ Stays (multiple allowed).</li>
        </ul>
        <h2>Earning SPP &amp; Advancements</h2>
        <table><thead><tr><th>Action</th><th class="c">SPP</th><th>Value Increase</th></tr></thead><tbody>
          <tr><td>Completion / TTM / Safe Landing</td><td class="c">1</td><td>Primary: +20k (+30k Elite)</td></tr>
          <tr><td>Casualty / Interception</td><td class="c">2</td><td>Secondary: +40k (+50k Elite)</td></tr>
          <tr><td>Touchdown</td><td class="c">3</td><td>+1 AV: +10k · +1 MA/PA: +20k</td></tr>
          <tr><td>MVP (random)</td><td class="c">4</td><td>+1 AG: +40k · +1 ST: +80k</td></tr>
        </tbody></table>
        <table><thead><tr><th>Track</th><th class="c">1st</th><th class="c">2nd</th><th class="c">3rd</th><th class="c">4th</th><th class="c">5th</th><th class="c">6th</th></tr></thead><tbody>
          <tr><td>Random Primary</td><td class="c">3</td><td class="c">4</td><td class="c">6</td><td class="c">8</td><td class="c">10</td><td class="c">15</td></tr>
          <tr><td>Chosen Primary</td><td class="c">6</td><td class="c">8</td><td class="c">12</td><td class="c">16</td><td class="c">20</td><td class="c">30</td></tr>
          <tr><td>Chosen Secondary</td><td class="c">10</td><td class="c">12</td><td class="c">16</td><td class="c">20</td><td class="c">24</td><td class="c">34</td></tr>
          <tr><td>Characteristic (D16)</td><td class="c">14</td><td class="c">16</td><td class="c">20</td><td class="c">24</td><td class="c">28</td><td class="c">38</td></tr>
        </tbody></table>
        <h2>Post-Game Sequence (League)</h2>
        <p style="margin:3px 0;font-size:8.2pt"><b>Winnings:</b> (Fan Attendance ÷ 2 + TDs + 1 if no Stalling) × 10k · <b>Dedicated Fans:</b> Win D6 &gt; DF (+1), Loss D6 &lt; DF (−1) · <b>Hire before Firing</b> · <b>Expensive Mistakes:</b> roll D6 if Treasury ≥ 100k.</p>
      </div>
    </div>
    <div class="foot"><span>Blood Bowl Third Season (BB2025) Quick Reference</span><span>tapiolabowl.org</span></div>
  </div>`;

  return printShell('Blood Bowl Third Season Quick-Reference Cheat Sheet', '', page1 + page2);
}

function genTemplatesSheet() {
  // Exact mm-calibrated SVG templates for A4 (210mm x 297mm) -> printable area 190mm x 277mm.
  // Standard modern Blood Bowl pitch square = 34mm.
  // Range Ruler bands (from thrower square centre):
  //   Quick Pass: 0 to 119mm (3.5 sq) | Short Pass: 119 to 238mm (7.0 sq)
  //   Long Pass: 238 to 340mm (10.0 sq) | Long Bomb: 340 to 442mm (13.0 sq)
  // Two-piece interlocking ruler splits cleanly at 220mm so both pieces fit A4 vertically with a 14mm glue/tape tab.
  const page1 = `<div class="sheet" style="padding:4mm">
    <h1 style="font-size:12pt">1:1 To-Scale Passing Range Ruler (34 mm Pitch) — Cut &amp; Tape Pieces A + B</h1>
    <p class="sub" style="margin-bottom:3mm">Print on A4 at <b>100% / Actual Size</b> (disable “Fit to page”). Cut out Piece A and Piece B, align the red <b>JOIN LINE (220 mm)</b>, and tape or glue onto card or acetate.</p>
    <svg xmlns="http://www.w3.org/2000/svg" width="182mm" height="252mm" viewBox="0 0 182 252" style="display:block;margin:0 auto">
      <!-- Calibration Bar -->
      <g transform="translate(1 0.5)">
        <rect x="0" y="0" width="100" height="8" fill="#eef2ed" stroke="#13201a" stroke-width="0.4"/>
        <rect x="0" y="0" width="34" height="8" fill="#1b5a35" fill-opacity="0.22" stroke="#1b5a35" stroke-width="0.45"/>
        <line x1="50" y1="0" x2="50" y2="8" stroke="#13201a" stroke-width="0.35"/>
        <text x="17" y="5.2" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="2.9" fill="#13201a">34 mm (1 sq)</text>
        <text x="75" y="5.2" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="2.9" fill="#13201a">100 mm check</text>
        <text x="103" y="3.6" font-family="Arial,sans-serif" font-weight="700" font-size="3" fill="#b3121b">VERIFY: 100 mm EXACTLY</text>
        <text x="103" y="7.1" font-family="Arial,sans-serif" font-size="2.6" fill="#444">Standard modern GW pitch square = 34 mm</text>
      </g>

      <!-- PIECE A (x=4..50, width=46mm, centre at y=22 -> Quick 22..141 (119mm) -> Short 141..246? Wait: 22+238=260. Put centre at y=13 so 13+238=251! Fits inside 252mm!) -->
      <!--Wait: we need half-square (17mm) tail around centre hole for stability, so start Piece A at y=11, centre at y=19 -> Quick = 19..138 (119mm), Short = 138..240 (102mm? No: 119+119=238mm -> 19+238=257!). Let's split at 204mm (6 squares) so Piece A = 204mm + 16mm tail = 220mm, and Piece B = 238mm! Both fit EASILY in 240mm with huge room! -->
      <!-- Let's verify exact mm:
           0 to 119mm = Quick Pass (0 mod, 3.5 sq)
           119 to 238mm = Short Pass (-1 mod, 7.0 sq) -> split at 204mm (inside Short Pass, or split at 221mm? Even cleaner: split Piece A at 220mm (with 15mm tail above centre = 235mm total), Piece B starts with glue tab at 205..220mm, finishes Short Pass 220..238mm (18mm), Long Pass 238..340mm (102mm), Long Bomb 340..442mm (102mm) -> Piece B total = 15 + 18 + 102 + 102 = 237mm!! BOTH pieces fit comfortably inside 240mm!) -->

      <!-- PIECE A: x=4, width=48mm. Top edge y=12, Thrower centre y=24 (12mm tail), Quick 24..143 (119mm), Short part 1 143..244 (101mm, total 220mm from centre) -->
      <g transform="translate(4 12)">
        <rect x="0" y="0" width="48" height="232" fill="#fff" stroke="#13201a" stroke-width="0.6"/>
        <!-- Quick Pass: y=12 to 131 (119mm) -->
        <rect x="0" y="12" width="48" height="119" fill="#d8f2e1"/>
        <!-- Short Pass part 1: y=131 to 232 (101mm, up to 220mm mark) -->
        <rect x="0" y="131" width="48" height="101" fill="#fdf1c8"/>
        <!-- Thrower Centre Circle at y=12 -->
        <circle cx="24" cy="12" r="8" fill="#fff" stroke="#13201a" stroke-width="0.7"/>
        <circle cx="24" cy="12" r="1.4" fill="#13201a"/>
        <line x1="16" y1="12" x2="32" y2="12" stroke="#13201a" stroke-width="0.35"/>
        <line x1="24" y1="4" x2="24" y2="232" stroke="#13201a" stroke-width="0.25" stroke-dasharray="2 2"/>
        <text x="24" y="3.2" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="2.5" fill="#13201a">THROWER CENTRE (0 mm)</text>
        <!-- Band divider at 119mm (y=131) -->
        <line x1="0" y1="131" x2="48" y2="131" stroke="#13201a" stroke-width="0.7"/>
        <!-- 34mm square ticks along both edges -->
        ${[1,2,3,4,5,6].map(n => `<line x1="0" y1="${12+n*34}" x2="4" y2="${12+n*34}" stroke="#13201a" stroke-width="0.4"/><line x1="44" y1="${12+n*34}" x2="48" y2="${12+n*34}" stroke="#13201a" stroke-width="0.4"/><text x="5.5" y="${13+n*34}" font-family="Arial,sans-serif" font-size="2.5" fill="#333">${n} sq</text>`).join('')}
        <text x="24" y="68" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="5" fill="#144a2b">QUICK PASS</text>
        <text x="24" y="75" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="3.6" fill="#144a2b">Modifier: 0</text>
        <text x="24" y="81" text-anchor="middle" font-family="Arial,sans-serif" font-size="2.8" fill="#144a2b">0 – 119 mm (3.5 sq)</text>
        <text x="24" y="176" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="5" fill="#7c5600">SHORT PASS</text>
        <text x="24" y="183" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="3.6" fill="#7c5600">Modifier: −1</text>
        <text x="24" y="189" text-anchor="middle" font-family="Arial,sans-serif" font-size="2.8" fill="#7c5600">119 – 238 mm (7 sq)</text>
        <line x1="0" y1="232" x2="48" y2="232" stroke="#b3121b" stroke-width="0.9" stroke-dasharray="3 1.5"/>
        <text x="24" y="229.5" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="2.8" fill="#b3121b">PIECE A · CUT &amp; JOIN AT 220 mm</text>
      </g>

      <!-- PIECE B: x=62, width=48mm. Glue tab (14mm: y=0..14), Short end (18mm: y=14..32 -> 238mm), Long Pass (102mm: y=32..134 -> 340mm), Long Bomb (102mm: y=134..236 -> 442mm) -->
      <g transform="translate(62 12)">
        <rect x="0" y="0" width="48" height="236" fill="#fff" stroke="#13201a" stroke-width="0.6"/>
        <!-- Glue overlap tab -->
        <rect x="0" y="0" width="48" height="14" fill="#f3f3f3"/>
        <text x="24" y="8.2" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="2.7" fill="#555">GLUE / TAPE TAB (under Piece A)</text>
        <!-- Short Pass remainder (220..238mm = 18mm) -->
        <rect x="0" y="14" width="48" height="18" fill="#fdf1c8"/>
        <!-- Long Pass (238..340mm = 102mm) -->
        <rect x="0" y="32" width="48" height="102" fill="#fde0c2"/>
        <!-- Long Bomb (340..442mm = 102mm) -->
        <rect x="0" y="134" width="48" height="102" fill="#fad4d6"/>
        <line x1="24" y1="0" x2="24" y2="236" stroke="#13201a" stroke-width="0.25" stroke-dasharray="2 2"/>
        <line x1="0" y1="14" x2="48" y2="14" stroke="#b3121b" stroke-width="0.9" stroke-dasharray="3 1.5"/>
        <text x="24" y="18.2" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="2.25" fill="#b3121b">▲ ALIGN PIECE A HERE (220 mm)</text>
        <line x1="0" y1="32" x2="48" y2="32" stroke="#13201a" stroke-width="0.7"/>
        <line x1="0" y1="134" x2="48" y2="134" stroke="#13201a" stroke-width="0.7"/>
        ${[7,8,9,10,11,12,13].map(n => { const y = 14 + (n * 34 - 220), ty = (n === 7 || n === 10) ? y + 3.2 : n === 13 ? y - 1.5 : y + 1; return `<line x1="0" y1="${y}" x2="4" y2="${y}" stroke="#13201a" stroke-width="0.4"/><line x1="44" y1="${y}" x2="48" y2="${y}" stroke="#13201a" stroke-width="0.4"/><text x="5.5" y="${ty}" font-family="Arial,sans-serif" font-size="2.4" fill="#333">${n} sq</text>`; }).join('')}
        <text x="24" y="78" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="5" fill="#8f3d00">LONG PASS</text>
        <text x="24" y="85" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="3.6" fill="#8f3d00">Modifier: −2</text>
        <text x="24" y="91" text-anchor="middle" font-family="Arial,sans-serif" font-size="2.8" fill="#8f3d00">238 – 340 mm (10 sq)</text>
        <text x="24" y="180" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="5" fill="#8f0d14">LONG BOMB</text>
        <text x="24" y="187" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="3.6" fill="#8f0d14">Modifier: −3</text>
        <text x="24" y="193" text-anchor="middle" font-family="Arial,sans-serif" font-size="2.8" fill="#8f0d14">340 – 442 mm (13 sq)</text>
      </g>

      <!-- RIGHT COLUMN: D8 Scatter Template (60x60mm) + Throw-In Template (60x48mm) + Status Tokens -->
      <g transform="translate(120 14)">
        <text x="30" y="-1.5" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="3.2" fill="#13201a">RANDOM DIRECTION (D8)</text>
        <rect x="0" y="0" width="60" height="60" rx="4" fill="#eef6f0" stroke="#13201a" stroke-width="0.7" stroke-dasharray="2.5 1.5"/>
        <rect x="20" y="20" width="20" height="20" fill="#fff" stroke="#1b5a35" stroke-width="0.5"/>
        <text x="30" y="31.2" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="2.8" fill="#1b5a35">BALL</text>
        ${[[1,10,10],[2,30,10],[3,50,10],[4,10,30],[5,50,30],[6,10,50],[7,30,50],[8,50,50]].map(([n,x,y])=>`<circle cx="${x}" cy="${y}" r="6.5" fill="#1b5a35"/><text x="${x}" y="${y+2.3}" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="6.5" fill="#fff">${n}</text>`).join('')}
      </g>

      <g transform="translate(120 86)">
        <text x="30" y="-1.5" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="3.2" fill="#13201a">THROW-IN TEMPLATE (D6)</text>
        <rect x="0" y="0" width="60" height="44" rx="4" fill="#fdf8ea" stroke="#13201a" stroke-width="0.7" stroke-dasharray="2.5 1.5"/>
        <line x1="0" y1="36" x2="60" y2="36" stroke="#b3121b" stroke-width="0.8"/>
        <text x="30" y="41.5" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="2.7" fill="#b3121b">SIDELINE EDGE</text>
        <line x1="30" y1="34" x2="10" y2="10" stroke="#13201a" stroke-width="0.8"/>
        <line x1="30" y1="34" x2="30" y2="8" stroke="#13201a" stroke-width="0.8"/>
        <line x1="30" y1="34" x2="50" y2="10" stroke="#13201a" stroke-width="0.8"/>
        <circle cx="10" cy="10" r="6" fill="#a8780a"/><text x="10" y="11.7" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="4.4" fill="#fff">1–2</text>
        <circle cx="30" cy="8" r="6" fill="#a8780a"/><text x="30" y="9.7" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="4.4" fill="#fff">3–4</text>
        <circle cx="50" cy="10" r="6" fill="#a8780a"/><text x="50" y="11.7" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="4.4" fill="#fff">5–6</text>
      </g>

      <!-- Third Season Cut-Out Status Tokens (18mm diameter each) -->
      <g transform="translate(120 142)">
        <text x="30" y="-1.5" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="3.1" fill="#13201a">STATUS TOKENS (CUT OUT)</text>
        ${[
          ['PRONE', '#2f6ea8'], ['PRONE', '#2f6ea8'], ['PRONE', '#2f6ea8'],
          ['STUNNED', '#b3121b'], ['STUNNED', '#b3121b'], ['STUNNED', '#b3121b'],
          ['DISTRACT', '#a8780a'], ['DISTRACT', '#a8780a'], ['DISTRACT', '#a8780a'],
          ['ROOTED', '#1b5a35'], ['BONE HD', '#6b4c9a'], ['USED', '#4a5a50'],
        ].map(([t, col], i) => {
          const cx = 10 + (i % 3) * 20, cy = 11 + Math.floor(i / 3) * 21;
          return `<circle cx="${cx}" cy="${cy}" r="8.8" fill="${col}" stroke="#13201a" stroke-width="0.5"/><text x="${cx}" y="${cy + 1.2}" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="2.7" fill="#fff">${t}</text>`;
        }).join('')}
      </g>
    </svg>
  </div>`;

  // Page 2: Universal Square-by-Square Passing Range Chart (works on ANY square size!)
  const bandOf = (dx, dy) => {   // PASS_CHART in data.js, the same as the chart popup and the Training ground
    const c = passBand(dx, dy);
    return { T: ['T', '#13201a', '#fff'], Q: ['Q', '#d8f2e1', '#144a2b'], S: ['S', '#fdf1c8', '#7c5600'], L: ['L', '#fde0c2', '#8f3d00'], B: ['B', '#fad4d6', '#8f0d14'] }[c] || ['–', '#f4f6f2', '#999'];
  };
  let gridRows = '';
  for (let dy = 13; dy >= 0; dy--) {
    gridRows += `<tr><th class="c">${dy}</th>`;
    for (let dx = 0; dx <= 13; dx++) {
      const [ch, bg, fg] = bandOf(dx, dy);
      gridRows += `<td class="c" style="background:${bg};color:${fg};font-weight:700;padding:4px 0">${ch}</td>`;
    }
    gridRows += '</tr>';
  }
  const page2 = `<div class="sheet pb">
    <h1>Universal Passing Range Chart (Any Pitch Size)</h1>
    <p class="sub">Count squares across (horizontal) and up/down (vertical) from the Thrower (<b>T</b>) to the Target square. Works on 29 mm, 34 mm, and custom 40 mm pitches without needing a physical ruler.</p>
    <table style="table-layout:fixed"><thead><tr><th class="c">Δ</th>${Array.from({ length: 14 }, (_, i) => `<th class="c">${i}</th>`).join('')}</tr></thead><tbody>${gridRows}</tbody></table>
    <div class="box">
      <b>Legend:</b>
      <span style="background:#d8f2e1;color:#144a2b;padding:1px 6px;font-weight:700;border-radius:3px">Q = Quick Pass (0)</span> ·
      <span style="background:#fdf1c8;color:#7c5600;padding:1px 6px;font-weight:700;border-radius:3px">S = Short Pass (−1)</span> ·
      <span style="background:#fde0c2;color:#8f3d00;padding:1px 6px;font-weight:700;border-radius:3px">L = Long Pass (−2)</span> ·
      <span style="background:#fad4d6;color:#8f0d14;padding:1px 6px;font-weight:700;border-radius:3px">B = Long Bomb (−3)</span> ·
      <b>–</b> = Out of range.
      <br><span style="font-size:7.8pt;color:#4a5a50">Note: Chart uses centre-to-centre distance matching the 34 mm Range Ruler (3.5 / 7 / 10 / 13 sq). In tournaments, agree with your opponent before kick-off whether to use the physical ruler or chart.</span>
    </div>
    <div class="foot"><span>Tapiola Blood Bowl — Printable Pitch Templates &amp; Passing Chart</span><span>tapiolabowl.org</span></div>
  </div>`;
  return printShell('Blood Bowl Throw Templates, 34mm Range Ruler & Passing Chart', '', page1 + page2);
}

function genNafSheet() {
  const diffRows = NAF_DIFFS.map(d => `<tr><td><b>${esc(d.title)}</b></td><td>${esc(d.league)}</td><td>${esc(d.naf)}</td></tr>`).join('');
  const ruleRows = NAF_RULINGS.map(r => `<tr><td><b>${esc(r.topic)}</b> <span style="color:#555">(p.${esc(r.pg)})</span></td><td class="c">${esc(NAF_TYPE_META[r.type].label)}</td><td>${esc(r.text)}</td></tr>`).join('');
  const body = `<div class="sheet">
    <h1>NAF Competitive Rules &amp; BB2025 Rulings Summary</h1>
    <p class="sub">Tapiola Blood Bowl (tapiolabowl.org) · League vs NAF Tournament differences + NAF BB2025 Recommendations &amp; Clarifications (with GW May 2026 FAQ notes)</p>
    <h2>League Play vs NAF Tournament Play</h2>
    <table><thead><tr><th style="width:18%">Area</th><th style="width:39%">Standard League Play</th><th style="width:43%">NAF Competitive Tournament Play</th></tr></thead><tbody>${diffRows}</tbody></table>
    <h2>NAF Recommendations &amp; Clarifications for Third Season (BB2025)</h2>
    <table><thead><tr><th style="width:24%">Topic (Page)</th><th class="c" style="width:13%">Type</th><th>Tournament Ruling / Clarification</th></tr></thead><tbody>${ruleRows}</tbody></table>
    <div class="foot"><span>Always check your specific Tournament Rules Pack for TO overrides (e.g. Stalling, Slann, Star Player caps).</span><span>tapiolabowl.org</span></div>
  </div>`;
  return printShell('NAF Competitive Blood Bowl (BB2025) Summary Sheet', '', body);
}

function genBlankRoster() {
  const blankRows = Array.from({ length: 16 }, (_, i) => `<tr><td class="c"><b>${i + 1}</b></td><td></td><td></td><td class="c"></td><td class="c"></td><td class="c"></td><td class="c"></td><td class="c"></td><td></td><td class="c"></td><td class="c"></td><td class="c"></td></tr>`).join('');
  const body = `<div class="sheet">
    <h1>Blood Bowl Third Season — Blank Team Roster</h1>
    <p class="sub">Tapiola Blood Bowl (tapiolabowl.org) · Standard 16-player match &amp; league draft sheet</p>
    <table><tbody>
      <tr><td style="width:30%"><b>Team Name:</b></td><td style="width:25%"><b>Race:</b></td><td style="width:25%"><b>Coach / NAF #:</b></td><td style="width:20%"><b>League / Event:</b></td></tr>
      <tr><td><b>Team Value (TV):</b></td><td><b>Current TV (CTV):</b></td><td><b>Treasury:</b></td><td><b>Dedicated Fans:</b></td></tr>
    </tbody></table>
    <table><thead><tr>
      <th class="c" style="width:4%">#</th><th style="width:16%">Player Name</th><th style="width:15%">Position</th>
      <th class="c" style="width:4%">MA</th><th class="c" style="width:4%">ST</th><th class="c" style="width:4%">AG</th><th class="c" style="width:4%">PA</th><th class="c" style="width:4%">AV</th>
      <th style="width:27%">Skills &amp; Traits</th><th class="c" style="width:6%">MNG/NI</th><th class="c" style="width:5%">SPP</th><th class="c" style="width:7%">Value</th>
    </tr></thead><tbody>${blankRows}</tbody></table>
    <table><tbody>
      <tr><td style="width:25%"><b>Re-rolls:</b> ____ × ____k = ____k</td><td style="width:20%"><b>Apothecary:</b> [ ] Yes [ ] No</td><td style="width:18%"><b>Assistants:</b> ____</td><td style="width:18%"><b>Cheerleaders:</b> ____</td><td style="width:19%"><b>Special Rules:</b></td></tr>
      <tr><td colspan="3"><b>Inducements / Star Players:</b></td><td colspan="2"><b>Match Notes / Winnings:</b></td></tr>
    </tbody></table>
    <div class="foot"><span>Blood Bowl Third Season Blank Team Sheet</span><span>tapiolabowl.org</span></div>
  </div>`;
  return printShell('Blood Bowl Third Season Blank Team Roster', 'td{height:19px}', body, true);
}

function genSkillsSheet() {
  // From the site's skill glossary (SKILL_INFO), so the printout always matches the #skills pages.
  const all = typeof SKILL_INFO !== 'undefined' ? Object.values(SKILL_INFO) : [];
  const catOf = v => (typeof SKCAT !== 'undefined' && SKCAT[v.k]) || 'T';
  const names = Object.assign({}, typeof CATN !== 'undefined' ? CATN : {}, { T: 'Traits' });
  const order = ['G', 'A', 'S', 'P', 'M', 'D', 'T'];
  const plain = d => esc(d).replace(/\[([^\]]+)\]/g, '$1');
  const sections = order.map(c => {
    const list = all.filter(v => catOf(v) === c).sort((x, y) => x.n.localeCompare(y.n));
    if (!list.length) return '';
    return `<h2>${esc(names[c] || c)} (${list.length})</h2><table><tbody>${list.map(v => `<tr><td style="width:24%"><b>${esc(v.n)}</b>${typeof ELITE !== 'undefined' && ELITE.has(v.n) ? ' <span class="el">Elite</span>' : ''}<br><span class="ap">${v.a === 'P' ? 'Passive' : 'Active'}</span></td><td>${plain(v.d)}</td></tr>`).join('')}</tbody></table>`;
  }).join('');
  const body = `<div class="sheet">
    <h1>Blood Bowl Third Season — Skills &amp; Traits</h1>
    <p class="sub">Every skill and trait in brief, from the Tapiola Blood Bowl skill glossary (tapiolabowl.org/#skills). Summaries in our own words; the rulebook has the full wording.</p>
    ${sections}
    <div class="foot"><span>Blood Bowl Third Season skills &amp; traits</span><span>tapiolabowl.org</span></div>
  </div>`;
  return printShell('Blood Bowl Third Season Skills & Traits', 'tr{break-inside:avoid}.ap{color:#56675c;font-size:7.5pt}.el{font-size:7pt;font-weight:700;color:#7d5900;background:#f6e7b6;padding:0 4px;border-radius:3px}h2{break-after:avoid}', body);
}

const DOWNLOAD_PACKS = [
  { id: 'cheat-sheet', title: 'Blood Bowl Third Season Quick-Reference Cheat Sheet', tag: '2-page A4',
    desc: 'Every core table on two clean A4 pages: Sequence of Play, Weather, Kick-Off Events, Turnovers, Actions, Block Dice, Injury & Stunty tables, Casualty D16, Passing, Fouling, Stalling, SPP & Post-Game.',
    filename: 'tapiola-bb-third-season-cheat-sheet.html', gen: genCheatSheet },
  { id: 'templates', title: 'Throw Templates, 1:1 34mm Range Ruler & Passing Chart', tag: '2-page A4 · 1:1 Scale',
    desc: 'Two-piece millimetre-accurate 34 mm Range Ruler (with 100 mm scale check bar), D8 Random Direction & Throw-In cut-outs, Third Season Status Tokens (Prone/Stunned/Distracted), plus a Universal Square Passing Chart for any pitch size.',
    filename: 'tapiola-bb-throw-and-pitch-templates.html', gen: genTemplatesSheet },
  { id: 'naf-summary', title: 'NAF Competitive Rules & BB2025 Rulings Sheet', tag: 'Printable A4',
    desc: 'Side-by-side League vs NAF Tournament reference plus the complete NAF Recommendations & Clarifications table (with GW May 2026 FAQ alignment notes) to keep in your tournament bag.',
    filename: 'tapiola-naf-bb2025-summary.html', gen: genNafSheet },
  { id: 'skills', title: 'Skills & Traits List', tag: 'Printable A4',
    desc: 'Every Third Season skill and trait in brief, grouped by category (General, Agility, Strength, Passing, Mutation, Devious, Traits), from the site\'s skill glossary.',
    filename: 'tapiola-bb-skills-and-traits.html', gen: genSkillsSheet },
  { id: 'blank-roster', title: 'Blank Third Season Team Roster Sheet', tag: 'A4 Landscape',
    desc: 'Clean 16-player paper roster with MA/ST/AG/PA/AV, Skills, MNG/NI, SPP, Value, Re-rolls, Sideline Staff, Inducements, and Match Notes.',
    filename: 'tapiola-bb-blank-roster.html', gen: genBlankRoster },
];

const EXTERNAL_RESOURCES = [
  { title: 'NAF Official Tournament Documents', org: 'The NAF (thenaf.net)', tag: 'Official NAF',
    desc: 'Current NAF Regulations for Tournaments, Slann roster, Code of Conduct, and Good Habits Guide.',
    url: 'https://www.thenaf.net/tournaments/nafdocs/' },
  { title: 'NAF BB2025 Recommendations & Clarifications', org: 'The NAF (thenaf.net)', tag: 'Official NAF',
    desc: 'The living NAF FAQ, Errata, and Tournament Rulings PDF for Blood Bowl Third Season (BB2025).',
    url: 'https://www.thenaf.net/naf-recommendations-and-clarifications-for-bb2025/' },
  { title: 'Warhammer Community — Blood Bowl Downloads', org: 'Games Workshop', tag: 'Official GW',
    desc: 'Official Third Season Designer\'s Commentary, Errata, FAQ, Teams of Legend, and Star Players PDFs.',
    url: 'https://www.warhammer-community.com/en-gb/downloads/blood-bowl/' },
  { title: 'Blood Bowl Finland — BB2025 Action Sequences', org: 'bloodbowl.fi', tag: 'Community Guide',
    desc: 'Step-by-step timing breakdowns for Declaring Actions, Move/Dodge sequences, and Block resolution.',
    url: 'https://bloodbowl.fi/guides/bb2025/' },
];

/* ---------- View State (search & filters, kept in memory) ---------- */
const st = { ruleQ: '', ruleGroup: 'all', nafQ: '', nafType: 'all', nafCat: 'all', skQ: '', skCat: 'all' };

function subNav(active) {
  return `<div class="rsub" role="tablist" aria-label="Rules sections">
    <a class="rsub-a" role="tab" aria-selected="${active === 'guide'}" href="#rules">Rules Guide</a>
    <a class="rsub-a" role="tab" aria-selected="${active === 'naf'}" href="#rules-naf">NAF Competitive</a>
    <a class="rsub-a" role="tab" aria-selected="${active === 'skills'}" href="#skills">Skill glossary</a>
    <a class="rsub-a" role="tab" aria-selected="${active === 'downloads'}" href="#rules-downloads">Downloads</a>
  </div>`;
}

function chapterText(ch) {
  let s = `${ch.title} ${ch.summary} ${ch.keywords} `;
  for (const b of ch.blocks) {
    s += (b.h || '') + ' ' + (b.note || '') + ' ';
    if (b.p) s += b.p.join(' ') + ' ';
    if (b.ul) s += b.ul.join(' ') + ' ';
    if (b.table) s += b.table.rows.map(r => r.join(' ')).join(' ') + ' ';
  }
  return norm(s);
}
const CH_INDEX = CHAPTERS.map(ch => ({ ch, txt: chapterText(ch) }));
const CH_BY_ID = Object.fromEntries(CHAPTERS.map(ch => [ch.id, ch]));

function skillSearchHits(words) {
  const out = [];
  for (const [cat, list] of Object.entries(typeof SKILLS !== 'undefined' ? SKILLS : {})) {
    for (const sk of list) {
      const m = skillMeta(sk);
      const hay = norm(`${sk} ${typeof CATN !== 'undefined' ? CATN[cat] : cat} ${m[1]}`);
      if (words.every(w => hay.includes(w))) out.push({ sk, cat, kind: m[0], desc: m[1] });
    }
  }
  return out;
}

function renderRulesGuide() {
  const q = st.ruleQ.trim();
  const words = q ? norm(q).split(/\s+/).filter(Boolean) : [];
  const groups = ['all', 'Basics', 'Core Play', 'Combat & Ball', 'League & Skills'];
  let body = '';

  if (words.length) {
    const chHits = CH_INDEX.filter(x => words.every(w => x.txt.includes(w))).map(x => x.ch);
    const nafHits = NAF_RULINGS.filter(r => words.every(w => norm(`${r.topic} ${r.cat} ${r.text}`).includes(w))).slice(0, 8);
    const skHits = skillSearchHits(words).slice(0, 12);
    const total = chHits.length + nafHits.length + skHits.length;
    body = `<div class="rres">
      <p class="small mute" style="margin:0 0 12px">${total} result${total === 1 ? '' : 's'} for “${esc(q)}” <button type="button" class="btn sm ghost" data-act="rulesClear">Clear</button></p>
      ${chHits.length ? `<h3 style="margin-bottom:8px">Rule chapters</h3><div class="rgrid">${chHits.map(ch => chapterCard(ch)).join('')}</div>` : ''}
      ${skHits.length ? `<h3 style="margin:18px 0 8px">Matching skills</h3><div class="rsklist">${skHits.map(s => `<a class="rskhit" href="${glossOf(s.sk) ? '#skill-' + glossOf(s.sk).k : '#rule-skills-traits'}"><b>${esc(s.sk)}${typeof ELITE !== 'undefined' && ELITE.has(s.sk) ? ' <span class="pill gold">Elite</span>' : ''}</b><span class="pill">${esc((typeof CATN !== 'undefined' ? CATN[s.cat] : s.cat) || '')}</span><p class="tiny mute">${esc(s.desc)}</p></a>`).join('')}</div>` : ''}
      ${nafHits.length ? `<h3 style="margin:18px 0 8px">Matching NAF rulings</h3><div class="rnafmini">${nafHits.map(r => `<a class="rnafhit" href="#rules-naf"><span class="rbadge ${NAF_TYPE_META[r.type].cls}">${esc(NAF_TYPE_META[r.type].label)}</span> <b>${esc(r.topic)}</b> <span class="tiny mute">— ${esc(r.text)}</span></a>`).join('')}</div>` : ''}
      ${!total ? '<div class="empty">No matching rules, skills, or NAF rulings found. Try shorter words like “dodge”, “stalling”, “assist”, or “kick-off”.</div>' : ''}
    </div>`;
  } else {
    const list = st.ruleGroup === 'all' ? CHAPTERS : CHAPTERS.filter(c => c.group === st.ruleGroup);
    body = `<div class="rfbar" role="group" aria-label="Filter rule chapters">
        ${groups.map(g => `<button type="button" class="btn sm" data-act="rulesGrp" data-g="${esc(g)}" aria-pressed="${st.ruleGroup === g}">${g === 'all' ? 'All chapters (' + CHAPTERS.length + ')' : esc(g)}</button>`).join('')}
      </div>
      <div class="rgrid">${list.map(chapterCard).join('')}</div>
      <div class="card sec rquick">
        <div class="row between"><h3>Jump straight to key visual diagrams</h3><a class="btn sm" href="#rules-downloads">Printable cheat sheets →</a></div>
        <div class="rchips">
          <a class="rchip" href="#rule-pitch-setup">Pitch &amp; Set-Up</a>
          <a class="rchip" href="#rule-tackle-zones">Tackle Zones</a>
          <a class="rchip" href="#rule-kickoff-weather">Bounce / Scatter / Deviate</a>
          <a class="rchip" href="#rule-moving-dodging">Dodging &amp; Jumping</a>
          <a class="rchip" href="#rule-ball-handling">Secure the Ball (2-sq)</a>
          <a class="rchip" href="#rule-blocking">Block Assists, Dice &amp; Pushbacks</a>
          <a class="rchip" href="#rule-passing">Passing Ranges &amp; Interceptions</a>
        </div>
        <p class="small" style="margin:12px 0 0">Want to try them out? On the <a class="rlink" href="#training">Training ground</a> you can drag players around a practice pitch and see tackle zones, dodge rolls, block dice and passes worked out.</p>
      </div>`;
  }

  return `<div class="rhead">
    <div><h1>Blood Bowl Rules</h1><p class="mute small" style="margin:4px 0 0">Complete Blood Bowl Third Season (BB2025) rules reference with visual pitch examples, NAF competitive rulings, and printable downloads.</p></div>
    ${subNav('guide')}
  </div>
  <div class="rsearch card">
    <label class="f full"><span class="sr">Search all rules, skills, tables, and NAF rulings</span>
      <input id="rulesSearch" type="search" value="${esc(st.ruleQ)}" placeholder="Search any rule, table, skill, or term (e.g. stalling, assists, secure the ball, kick-off, frenzy)…" autocomplete="off">
    </label>
  </div>
  ${body}`;
}

function chapterCard(ch) {
  const hasDiag = !!(ch.diagram || ch.extraDiagram);
  return `<a class="rcard" href="#rule-${esc(ch.id)}">
    <div class="rcard-top"><span class="rnum">${ch.num}</span><span class="pill">${esc(ch.group)}</span>${hasDiag ? '<span class="pill grn">Visual diagram</span>' : ''}</div>
    <h3>${esc(ch.title)}</h3>
    <p class="small mute">${esc(ch.summary)}</p>
  </a>`;
}

function renderSkillDirectory() {
  const cats = Object.entries(typeof CATN !== 'undefined' ? CATN : { G: 'General', A: 'Agility', S: 'Strength', P: 'Passing', M: 'Mutation', D: 'Devious' });
  const q = norm(st.skQ).trim();
  const words = q ? q.split(/\s+/).filter(Boolean) : [];
  const rows = [];
  for (const [ck, cn] of cats) {
    if (st.skCat !== 'all' && st.skCat !== ck) continue;
    for (const sk of (typeof SKILLS !== 'undefined' && SKILLS[ck]) || []) {
      const m = skillMeta(sk);
      const mand = !SKILL_META[sk] && !!SKILL_META[sk + '*'];
      const hay = norm(`${sk} ${cn} ${m[0]} ${m[1]} ${typeof ELITE !== 'undefined' && ELITE.has(sk) ? 'elite' : ''}`);
      if (words.length && !words.every(w => hay.includes(w))) continue;
      rows.push({ sk: mand ? sk + '*' : sk, raw: sk, cat: cn, kind: m[0], desc: m[1], elite: typeof ELITE !== 'undefined' && ELITE.has(sk) });
    }
  }
  return `<div class="sec">
    <h3>All 72 Third Season Skills</h3>
    <p class="small mute" style="margin:4px 0 0">Tap a skill for its entry in the <a class="rlink" href="#skills">skill glossary</a>, with the teams and positions that start with it.</p>
    <div class="row" style="margin:10px 0">
      <input id="skDirSearch" type="search" value="${esc(st.skQ)}" placeholder="Filter skills (e.g. block, foul, reroll, elite)…" style="flex:1 1 220px;min-height:38px;padding:6px 10px;border:1px solid var(--line);border-radius:8px;background:var(--card);color:var(--ink);font:inherit">
      <div class="rfbar" style="margin:0" role="group" aria-label="Filter skill category">
        <button type="button" class="btn sm" data-act="skCat" data-c="all" aria-pressed="${st.skCat === 'all'}">All</button>
        ${cats.map(([k, n]) => `<button type="button" class="btn sm" data-act="skCat" data-c="${k}" aria-pressed="${st.skCat === k}">${esc(n)}</button>`).join('')}
      </div>
    </div>
    ${rows.length ? `<div class="scroll"><table><thead><tr><th>Skill</th><th>Category</th><th>Type</th><th>Effect (Third Season)</th></tr></thead><tbody>
      ${rows.map(r => `<tr><td style="white-space:nowrap"><b>${skLink(r.raw, esc(r.sk))}</b>${r.elite ? ' <span class="pill gold">Elite</span>' : ''}</td><td><span class="pill">${esc(r.cat)}</span></td><td class="tiny mute">${esc(r.kind)}</td><td class="small">${esc(r.desc)}</td></tr>`).join('')}
    </tbody></table></div>` : '<div class="empty">No skills match that filter.</div>'}
    <h3 style="margin-top:22px">Key Player Traits</h3>
    <div class="scroll" style="margin-top:8px"><table><thead><tr><th>Trait</th><th>Summary</th></tr></thead><tbody>
      ${CORE_TRAITS.map(([t, d]) => `<tr><td style="white-space:nowrap"><b>${traitLinks(t)}</b></td><td class="small">${esc(d)}</td></tr>`).join('')}
    </tbody></table></div>
  </div>`;
}

function renderRuleChapter(slug, backHtml) {
  const ch = CH_BY_ID[slug];
  if (!ch) return `${backHtml}<div class="empty">That rule chapter couldn't be found. <a href="#rules">Back to Rules Guide</a></div>`;
  const idx = CHAPTERS.indexOf(ch);
  const prev = idx > 0 ? CHAPTERS[idx - 1] : null;
  const next = idx < CHAPTERS.length - 1 ? CHAPTERS[idx + 1] : null;
  const nafMatches = NAF_RULINGS.filter(r => r.rule === ch.id);

  const renderBlock = b => `<section class="rsec">
    ${b.h ? `<h3>${esc(b.h)}</h3>` : ''}
    ${b.note ? `<div class="note small" style="margin:8px 0">${rich(b.note)}</div>` : ''}
    ${(b.p || []).map(p => `<p>${rich(p)}</p>`).join('')}
    ${b.ul ? `<ul class="rlist">${b.ul.map(li => `<li>${rich(li)}</li>`).join('')}</ul>` : ''}
    ${b.table ? `<div class="scroll"><table class="rtab"><thead><tr>${b.table.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${b.table.rows.map(r => `<tr>${r.map((cell, ci) => `<td${ci === 0 ? ' class="rkey"' : ''}>${rich(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : ''}
  </section>`;

  const trMap = { 'tackle-zones': ['tz', 'Tackle zones'], 'moving-dodging': ['dodge', 'Dodging'], 'blocking': ['block', 'Blocking & assists'], 'passing': ['pass', 'Passing & interceptions'] };
  const trHit = trMap[ch.id];
  const trBar = trHit ? `<div class="note small row between" style="margin:12px 0 14px;gap:10px"><span><b>Try it on the pitch:</b> Drag players around and test ${esc(trHit[1].toLowerCase())} live on the interactive Training ground.</span><div class="row" style="gap:8px"><button type="button" class="btn sm pri" data-act="trOpen" data-id="${trHit[0]}">Practice ${esc(trHit[1])} →</button>${ch.id === 'passing' ? '<button type="button" class="btn sm" data-act="passChart">Open Passing Chart</button>' : ''}</div></div>` : '';

  return `${backHtml}
  <div class="rhead">
    <div>
      <div class="row" style="gap:8px;margin-bottom:6px"><span class="rnum">${ch.num}</span><span class="pill">${esc(ch.group)}</span><span class="tiny mute">Blood Bowl Third Season (BB2025)</span></div>
      <h1>${esc(ch.title)}</h1>
      <p class="mute small" style="margin:4px 0 0">${esc(ch.summary)}</p>
    </div>
    ${subNav('guide')}
  </div>
  <article class="card rarticle">
    ${ch.diagram && DIAGRAMS[ch.diagram] ? DIAGRAMS[ch.diagram]() : ''}
    ${trBar}
    ${ch.blocks.slice(0, 2).map(renderBlock).join('')}
    ${ch.extraDiagram && DIAGRAMS[ch.extraDiagram] ? DIAGRAMS[ch.extraDiagram]() : ''}
    ${ch.blocks.slice(2).map(renderBlock).join('')}
    ${ch.thirdDiagram && DIAGRAMS[ch.thirdDiagram] ? DIAGRAMS[ch.thirdDiagram]() : ''}
    ${ch.isSkillDir ? renderSkillDirectory() : ''}
  </article>
  ${nafMatches.length ? `<div class="card sec">
    <div class="row between"><h3>Related NAF Competitive Rulings (${nafMatches.length})</h3><a class="btn sm" href="#rules-naf">All NAF rulings →</a></div>
    <div class="rnaflist" style="margin-top:10px">${nafMatches.map(r => `<div class="rnafrow"><span class="rbadge ${NAF_TYPE_META[r.type].cls}">${esc(NAF_TYPE_META[r.type].label)}</span><div><b>${esc(r.topic)}</b> <span class="tiny mute">(p.${esc(r.pg)})</span><div class="small">${esc(r.text)}</div></div></div>`).join('')}</div>
  </div>` : ''}
  <div class="card sec">
    <h3 style="margin-bottom:8px">Related Chapters</h3>
    <div class="rchips">${(ch.related || []).map(id => CH_BY_ID[id]).filter(Boolean).map(c => `<a class="rchip" href="#rule-${esc(c.id)}">${c.num}. ${esc(c.title)}</a>`).join('')}<a class="rchip" href="#rules-naf">NAF Competitive Rules</a><a class="rchip" href="#rules-downloads">Printable Downloads</a></div>
  </div>
  <div class="row between sec">
    ${prev ? `<a class="btn" href="#rule-${esc(prev.id)}">← ${prev.num}. ${esc(prev.title)}</a>` : '<span></span>'}
    ${next ? `<a class="btn pri" href="#rule-${esc(next.id)}">${next.num}. ${esc(next.title)} →</a>` : '<a class="btn pri" href="#rules-naf">Next: NAF Competitive →</a>'}
  </div>`;
}

function renderNaf() {
  const q = norm(st.nafQ).trim();
  const words = q ? q.split(/\s+/).filter(Boolean) : [];
  const cats = ['all', 'General & Actions', 'Kick-Off & Inducements', 'Skills & Traits', 'Star Players'];
  const types = ['all', 'ruling', 'errata', 'change', 'faq'];
  const list = NAF_RULINGS.filter(r => {
    if (st.nafType !== 'all' && r.type !== st.nafType) return false;
    if (st.nafCat !== 'all' && r.cat !== st.nafCat) return false;
    if (words.length && !words.every(w => norm(`${r.topic} ${r.cat} ${r.text} p.${r.pg}`).includes(w))) return false;
    return true;
  });

  return `<div class="rhead">
    <div><h1>NAF Competitive Rules</h1><p class="mute small" style="margin:4px 0 0">How NAF tournaments differ from league play, plus the NAF Recommendations &amp; Clarifications for Blood Bowl Third Season (BB2025) with GW May 2026 FAQ notes.</p></div>
    ${subNav('naf')}
  </div>

  <div class="note small" style="margin-bottom:18px">
    <b>Building a tournament roster?</b> Use Tapiola's built-in <a class="rlink" href="#lists">Team lists</a> builder for <b>EuroBowl 2026</b> and <b>World Cup 2027</b> tiers, budgets, Skill Gold, and Star Player checks—or grab the <a class="rlink" href="#rules-downloads">printable NAF summary sheet</a>.
  </div>

  <section class="sec" style="margin-top:8px">
    <h2>League Play vs NAF Tournament Play</h2>
    <div class="grid g2">
      ${NAF_DIFFS.map(d => `<div class="card ndiff">
        <div class="row between" style="margin-bottom:8px"><h3>${esc(d.title)}</h3><span class="pill gold">${esc(d.badge)}</span></div>
        <div class="ndiff-row"><span class="ndiff-k">League</span><p class="small">${esc(d.league)}</p></div>
        <div class="ndiff-row naf"><span class="ndiff-k">NAF Tournament</span><p class="small">${esc(d.naf)}</p></div>
      </div>`).join('')}
    </div>
  </section>

  <section class="sec">
    <div class="row between" style="margin-bottom:8px">
      <h2>NAF BB2025 Rulings &amp; Clarifications (${list.length})</h2>
      <button type="button" class="btn sm" data-act="rulesPrint" data-id="naf-summary">Print NAF sheet</button>
    </div>
    <p class="small mute" style="margin:0 0 12px">Adoption is set by each Tournament Organiser (TO). Where Games Workshop's May 2026 Designer's Commentary &amp; FAQ confirmed or diverged from the NAF December 2025 document, it is noted right in the ruling.</p>

    <div class="card" style="margin-bottom:14px">
      <div class="row" style="gap:10px;margin-bottom:10px">
        <input id="nafSearch" type="search" value="${esc(st.nafQ)}" placeholder="Search NAF rulings (e.g. stalling, strip ball, multiple block, bribe, grim)…" style="flex:1 1 240px;min-height:40px;padding:6px 12px;border:1px solid var(--line);border-radius:8px;background:var(--bg);color:var(--ink);font:inherit" autocomplete="off">
        ${(st.nafQ || st.nafType !== 'all' || st.nafCat !== 'all') ? '<button type="button" class="btn sm" data-act="nafReset">Reset filters</button>' : ''}
      </div>
      <div class="rfbar" role="group" aria-label="Filter by ruling type">
        ${types.map(t => `<button type="button" class="btn sm" data-act="nafType" data-t="${t}" aria-pressed="${st.nafType === t}">${t === 'all' ? 'All types' : esc(NAF_TYPE_META[t].label)}</button>`).join('')}
      </div>
      <div class="rfbar" style="margin-top:6px" role="group" aria-label="Filter by category">
        ${cats.map(c => `<button type="button" class="btn sm" data-act="nafCat" data-c="${esc(c)}" aria-pressed="${st.nafCat === c}">${c === 'all' ? 'All categories' : esc(c)}</button>`).join('')}
      </div>
    </div>

    ${list.length ? `<div class="card rnaftable"><div class="rnaflist">
      ${list.map(r => {
        const ch = CH_BY_ID[r.rule];
        return `<div class="rnafrow">
          <span class="rbadge ${NAF_TYPE_META[r.type].cls}" title="${esc(NAF_TYPE_META[r.type].desc)}">${esc(NAF_TYPE_META[r.type].label)}</span>
          <div class="rnafbody">
            <div class="row between" style="gap:8px">
              <b>${esc(r.topic)} <span class="tiny mute" style="font-weight:500">· ${esc(r.cat)} · p.${esc(r.pg)}</span></b>
              ${ch ? `<a class="rlink tiny" href="#rule-${esc(ch.id)}">See ${esc(ch.title.split(',')[0])} →</a>` : ''}
            </div>
            <p class="small" style="margin:4px 0 0">${esc(r.text)}</p>
          </div>
        </div>`;
      }).join('')}
    </div></div>` : '<div class="empty">No NAF rulings match your search or filter.</div>'}
  </section>

  <section class="sec">
    <div class="card">
      <h3>Official GW May 2026 Mega-Stars (Tournament Watchlist)</h3>
      <p class="small mute" style="margin:6px 0 10px">Games Workshop's May 2026 tournament update designates these 5 Star Players as Mega-Stars (many NAF events like EuroBowl also ban or tax a broader list—check your tournament pack or our <a class="rlink" href="#lists">Team lists</a> validator).</p>
      <div class="rchips">
        ${['Griff Oberwald', 'Hakflem Skuttlespike', "H'Thark the Unstoppable", 'Ivan Deathshroud', "Morg 'n' Thorg"].map(s => `<span class="pill red">${esc(s)}</span>`).join('')}
      </div>
    </div>
  </section>`;
}

function renderDownloads() {
  return `<div class="rhead">
    <div><h1>Downloads &amp; Printable Templates</h1><p class="mute small" style="margin:4px 0 0">Print-ready A4 cheat sheets, 1:1 millimetre-scale 34 mm throw &amp; pitch templates, NAF competitive reference, and official links.</p></div>
    ${subNav('downloads')}
  </div>

  <section class="sec" style="margin-top:8px">
    <h2>Printable Tabletop Pack (Ready Now)</h2>
    <p class="small mute" style="margin:-6px 0 14px">Every sheet opens cleanly in your browser for printing (choose <b>A4</b> and <b>100% / Actual Size</b> for the range ruler!) or saves as a standalone offline file you can print or convert to PDF anytime.</p>
    <div class="grid g2">
      ${DOWNLOAD_PACKS.map(d => `<div class="card dcard">
        <div class="dcard-top"><h3>${esc(d.title)}</h3><span class="pill grn">${esc(d.tag)}</span></div>
        <p class="small mute" style="margin:0 0 14px;flex:1">${esc(d.desc)}</p>
        <div class="row">
          <button type="button" class="btn sm pri" data-act="rulesPrint" data-id="${esc(d.id)}">Open &amp; Print</button>
          <button type="button" class="btn sm" data-act="rulesDl" data-id="${esc(d.id)}">Download file</button>
          ${d.id === 'templates' ? '<button type="button" class="btn sm" data-act="passChart">Open quick popup</button>' : ''}
        </div>
      </div>`).join('')}
    </div>
  </section>

  ${CUSTOM_DOWNLOADS.length ? `<section class="sec">
    <h2>League Files</h2>
    <div class="grid g2">
      ${CUSTOM_DOWNLOADS.map(f => `<div class="card dcard">
        <div class="dcard-top"><h3>${esc(f.title)}</h3>${f.tag ? `<span class="pill gold">${esc(f.tag)}</span>` : ''}</div>
        <p class="small mute" style="margin:0 0 14px;flex:1">${esc(f.desc || '')}</p>
        <div class="row"><a class="btn sm pri" href="${esc(f.file)}" download>Download</a><a class="btn sm" href="${esc(f.file)}" target="_blank" rel="noopener">Open</a></div>
      </div>`).join('')}
    </div>
  </section>` : ''}

  <section class="sec">
    <h2>Official NAF &amp; Community Resources</h2>
    <div class="grid g2">
      ${EXTERNAL_RESOURCES.map(r => `<a class="card dlink" href="${esc(r.url)}" target="_blank" rel="noopener">
        <div class="dcard-top"><h3>${esc(r.title)}</h3><span class="pill">${esc(r.tag)}</span></div>
        <div class="tiny mute" style="margin-bottom:6px">${esc(r.org)}</div>
        <p class="small mute" style="margin:0">${esc(r.desc)}</p>
      </a>`).join('')}
    </div>
  </section>

  <div class="note small sec">
    <b>Want to host your own PDFs here?</b> Drop any PDF (house rules, custom cheat sheets, local tournament packs) into the <code>assets/downloads/</code> folder in GitHub and list it in <code>CUSTOM_DOWNLOADS</code> at the top of <code>src/rules.js</code>—it will show up right on this page automatically.
  </div>`;
}

function searchAll(v) {
  const words = norm(v).trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const out = [];
  for (const x of CH_INDEX) {
    if (words.every(w => x.txt.includes(w))) out.push({ href: '#rule-' + x.ch.id, title: `${x.ch.num}. ${x.ch.title}`, sub: 'Rule · ' + x.ch.group });
  }
  for (const r of NAF_RULINGS) {
    if (words.every(w => norm(`${r.topic} ${r.cat} ${r.text}`).includes(w))) out.push({ href: '#rules-naf', title: r.topic, sub: 'NAF · ' + NAF_TYPE_META[r.type].label });
  }
  return out.slice(0, 6);
}

async function openOrDownload(id, mode, dlApi, toastFn) {
  const pack = DOWNLOAD_PACKS.find(p => p.id === id);
  if (!pack) return;
  const html = pack.gen();
  if (mode === 'print') {
    const w = window.open('', '_blank');
    if (w) {
      w.document.open();
      w.document.write(html);
      w.document.close();
      return;
    }
  }
  if (dlApi && dlApi.save) {
    try {
      await dlApi.save({ filename: pack.filename, data: html, mimeType: 'text/html' });
      if (toastFn) toastFn('Saved ' + pack.filename + '. Open it to print or save as PDF.');
      return;
    } catch (e) {
      if (e && e.code === 'declined') return;
    }
  }
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = pack.filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  if (toastFn) toastFn('Downloaded ' + pack.filename + '.');
}

return {
  CHAPTERS, NAF_RULINGS, NAF_DIFFS, DOWNLOAD_PACKS, CUSTOM_DOWNLOADS, st,
  ruleTitle: slug => CH_BY_ID[slug]?.title || '',
  renderGuide: renderRulesGuide,
  renderChapter: renderRuleChapter,
  renderNaf,
  renderDownloads,
  subNav,
  searchAll,
  openOrDownload,
};
})();
