/* ---------- Horizontal A4 Fantasy Roster PDF Generator (pure JS, PDF 1.4, zero dependencies) ----------
   Generates a crisp, print-ready A4 Landscape (841.89 x 595.28 pt) vector PDF for both League Teams
   and One-Off Team Lists, with embedded team crest / race emblem, accurate Core-14 AFM font metrics,
   WinAnsi Nordic character support (ä ö å Ä Ö Å), colour-coded gained skills, and automatic pagination. */
(function () {
  'use strict';

  // A4 Landscape in PDF points (297mm x 210mm)
  const PW = 841.89, PH = 595.28;
  const MX = 26, MT = 22, CW = PW - MX * 2; // 789.89 pt printable width
  const Y_MAX = PH - 22;

  // Standard Adobe Core-14 glyph widths (1/1000 em) for ASCII 32..126
  const W_HELV = [
    278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,
    556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,
    1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,
    667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,
    333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,
    556,556,333,500,278,556,500,722,500,500,500,334,260,334,584
  ];
  const W_HELV_B = [
    278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,
    556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,
    975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,
    667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,
    333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,
    611,611,389,556,333,611,556,778,556,556,500,389,280,389,584
  ];
  const W_TIMES_B = [
    250,333,555,500,500,1000,833,278,333,333,500,570,250,333,250,278,
    500,500,500,500,500,500,500,500,500,500,333,333,570,570,570,500,
    930,722,667,722,722,667,611,778,778,389,500,778,667,944,722,778,
    611,778,722,556,667,722,722,1000,722,722,667,333,278,333,581,500,
    333,500,556,444,556,444,333,500,556,278,333,556,278,833,556,500,
    556,556,444,389,333,556,500,722,500,500,444,394,220,394,520
  ];

  // Unicode -> WinAnsi (Windows-1252) 0x80..0x9F map
  const WIN1252 = {
    0x20AC: 0x80, 0x201A: 0x82, 0x0192: 0x83, 0x201E: 0x84, 0x2026: 0x85,
    0x2020: 0x86, 0x2021: 0x87, 0x02C6: 0x88, 0x2030: 0x89, 0x0160: 0x8A,
    0x2039: 0x8B, 0x0152: 0x8C, 0x017D: 0x8E, 0x2018: 0x91, 0x2019: 0x92,
    0x201C: 0x93, 0x201D: 0x94, 0x2022: 0x95, 0x2013: 0x96, 0x2014: 0x97,
    0x02DC: 0x98, 0x2122: 0x99, 0x0161: 0x9A, 0x203A: 0x9B, 0x0153: 0x9C,
    0x017E: 0x9E, 0x0178: 0x9F
  };

  function toWinAnsiByte(cp) {
    if (cp >= 0x20 && cp <= 0x7E) return cp;
    if (cp >= 0xA0 && cp <= 0xFF) return cp;
    if (WIN1252[cp]) return WIN1252[cp];
    return 0;
  }

  function sanitizeText(str) {
    let out = '';
    for (const ch of String(str ?? '')) {
      const cp = ch.codePointAt(0);
      if (cp === 0x0A || cp === 0x0D || cp === 0x09) { out += ' '; continue; }
      if (toWinAnsiByte(cp)) { out += ch; continue; }
      if (ch === '→') { out += '->'; continue; }
      if (ch === '←') { out += '<-'; continue; }
      if (ch === '★' || ch === '☆') { out += '*'; continue; }
      if (ch === '✓' || ch === '✔') { out += 'OK'; continue; }
      if (ch === '✕' || ch === '✖') { out += 'x'; continue; }
      if (ch === '−') { out += '-'; continue; }
      // Strip unsupported combining marks (e.g. Czech/Polish letters) down to ASCII base
      const ascii = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      for (const a of ascii) {
        const acp = a.codePointAt(0);
        if (toWinAnsiByte(acp)) out += a;
      }
    }
    return out;
  }

  function pdfStr(str) {
    const s = sanitizeText(str);
    let out = '(';
    for (let i = 0; i < s.length; i++) {
      const b = toWinAnsiByte(s.charCodeAt(i)) || 0x3F;
      if (b === 0x28 || b === 0x29 || b === 0x5C) out += '\\' + String.fromCharCode(b);
      else if (b < 0x20 || b > 0x7E) out += '\\' + b.toString(8).padStart(3, '0');
      else out += String.fromCharCode(b);
    }
    return out + ')';
  }

  function charWidth(font, cp) {
    const tbl = font === 'F2' ? W_HELV_B : font === 'F5' ? W_TIMES_B : W_HELV;
    if (cp >= 32 && cp <= 126) return tbl[cp - 32];
    if (cp === 0xB7 || cp === 0x95 || cp === 0x2022) return 280; // · •
    if (cp === 0xD7) return 584; // ×
    if (cp === 0x96 || cp === 0x2013) return 556; // –
    if (cp === 0x97 || cp === 0x2014) return 1000; // —
    if (cp === 0x91 || cp === 0x92 || cp === 0x2018 || cp === 0x2019) return 222;
    if (cp === 0x93 || cp === 0x94 || cp === 0x201C || cp === 0x201D) return 355;
    if (cp === 0x85 || cp === 0x2026) return 1000;
    // Map accented Latin-1 letters (Ä Ö Å ä ö å é ü etc.) to their base ASCII letter width
    const base = String.fromCharCode(cp).normalize('NFD').charCodeAt(0);
    if (base >= 32 && base <= 126) return tbl[base - 32];
    return 556;
  }

  function textWidth(str, font, size) {
    const s = sanitizeText(str);
    let sum = 0;
    for (let i = 0; i < s.length; i++) sum += charWidth(font, s.charCodeAt(i));
    return (sum * size) / 1000;
  }

  function fitText(str, font, size, maxW) {
    const s = sanitizeText(str);
    if (textWidth(s, font, size) <= maxW) return s;
    const ell = '...';
    const ew = textWidth(ell, font, size);
    let out = '';
    for (let i = 0; i < s.length; i++) {
      if (textWidth(out + s[i], font, size) + ew > maxW) break;
      out += s[i];
    }
    return out.trimEnd() + ell;
  }

  function wrapPlain(str, font, size, maxW) {
    const s = sanitizeText(str).trim();
    if (!s) return [];
    const words = s.split(/\s+/);
    const lines = [];
    let cur = '';
    for (const w of words) {
      const cand = cur ? cur + ' ' + w : w;
      if (textWidth(cand, font, size) <= maxW) {
        cur = cand;
      } else {
        if (cur) lines.push(cur);
        // Break oversized single token if needed
        if (textWidth(w, font, size) > maxW) {
          let part = '';
          for (let i = 0; i < w.length; i++) {
            if (textWidth(part + w[i], font, size) > maxW && part) {
              lines.push(part);
              part = w[i];
            } else part += w[i];
          }
          cur = part;
        } else cur = w;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  // Wrap rich inline runs: [{ t, font, color }] -> array of lines, each line = [{ t, font, color, w }]
  function wrapRich(runs, size, maxW) {
    const atoms = [];
    for (const r of runs) {
      const s = sanitizeText(r.t);
      if (!s) continue;
      const parts = s.match(/\S+\s*|\s+/g) || [s];
      for (const p of parts) {
        atoms.push({ t: p, font: r.font, color: r.color });
      }
    }
    const merge = ln => {
      const out = [];
      for (const s of ln) {
        const prev = out[out.length - 1];
        if (prev && prev.font === s.font && prev.color === s.color) { prev.t += s.t; prev.w += s.w; }
        else out.push({ ...s });
      }
      return out;
    };
    const lines = [];
    let cur = [], curW = 0;
    for (const a of atoms) {
      const isSpace = /^\s+$/.test(a.t);
      if (!cur.length && isSpace) continue;
      const trimmed = a.t.replace(/\s+$/, '');
      const wTrim = textWidth(trimmed, a.font, size);
      const wFull = textWidth(a.t, a.font, size);
      if (cur.length && curW + wTrim > maxW) {
        // Trim trailing whitespace on previous run
        const last = cur[cur.length - 1];
        last.t = last.t.replace(/\s+$/, '');
        last.w = textWidth(last.t, last.font, size);
        lines.push(merge(cur));
        cur = [];
        curW = 0;
        if (isSpace) continue;
      }
      if (!isSpace && wTrim > maxW) {
        let part = '';
        for (let i = 0; i < a.t.length; i++) {
          const ch = a.t[i];
          if (part && textWidth(part + ch, a.font, size) > maxW) {
            const pt = part.replace(/\s+$/, '');
            if (pt) lines.push(merge([{ t: pt, font: a.font, color: a.color, w: textWidth(pt, a.font, size) }]));
            part = /^\s+$/.test(ch) ? '' : ch;
          } else part += ch;
        }
        if (part) {
          const pw = textWidth(part, a.font, size);
          cur.push({ t: part, font: a.font, color: a.color, w: pw });
          curW += pw;
        }
        continue;
      }
      cur.push({ t: a.t, font: a.font, color: a.color, w: wFull });
      curW += wFull;
    }
    if (cur.length) {
      const last = cur[cur.length - 1];
      last.t = last.t.replace(/\s+$/, '');
      last.w = textWidth(last.t, last.font, size);
      lines.push(merge(cur));
    }
    return lines;
  }

  function hexRgb(hex, fb) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
    const h = m ? m[1] : (fb || '1b5a35').replace('#', '');
    return [
      parseInt(h.slice(0, 2), 16) / 255,
      parseInt(h.slice(2, 4), 16) / 255,
      parseInt(h.slice(4, 6), 16) / 255
    ];
  }

  const f2 = n => Number(n).toFixed(2).replace(/\.00$/, '');
  const f3 = n => Number(n).toFixed(3).replace(/0+$/, '').replace(/\.$/, '');
  const colOp = (rgb, op) => `${f3(rgb[0])} ${f3(rgb[1])} ${f3(rgb[2])} ${op}`;

  // Palette (fantasy parchment & forest-slate ink, print-friendly light paper)
  const C = {
    ink:       hexRgb('#13201a'),
    inkSoft:   hexRgb('#2a3730'),
    mute:      hexRgb('#526058'),
    forest:    hexRgb('#1a2b22'),
    gold:      hexRgb('#c49a3a'),
    goldDark:  hexRgb('#8f691b'),
    parch:     hexRgb('#f6f1e4'),
    ivory:     hexRgb('#faf7ef'),
    zebra:     hexRgb('#f7f4ec'),
    white:     hexRgb('#ffffff'),
    statOdd:   hexRgb('#f2eee3'),
    statEven:  hexRgb('#eae3d4'),
    starRow:   hexRgb('#fbf5e2'),
    starStat:  hexRgb('#f3ead0'),
    rule:      hexRgb('#d4ccba'),
    ruleLight: hexRgb('#e3dccb'),
    ruleStat:  hexRgb('#c2b79f'),
    headTxt:   hexRgb('#f7f3e8'),
    pri:       hexRgb('#1b52a8'), // primary gained skill (italic blue)
    sec:       hexRgb('#197240'), // secondary gained skill (italic green)
    okBg:      hexRgb('#e8f4ec'),
    okInk:     hexRgb('#196b3c'),
    badBg:     hexRgb('#fbeaea'),
    badInk:    hexRgb('#a61c22'),
    niInk:     hexRgb('#862b2f'),
    pillBg:    hexRgb('#efe7d3'),
  };

  // PDF PackBits / RunLengthDecode encoder (native PDF 1.4 filter, ~85% smaller alpha masks)
  function rleEncode(src) {
    const out = [];
    let i = 0, n = src.length;
    while (i < n) {
      let run = 1;
      while (i + run < n && run < 128 && src[i + run] === src[i]) run++;
      if (run >= 3) {
        out.push(257 - run, src[i]);
        i += run;
      } else {
        const start = i;
        let lit = 0;
        while (i < n && lit < 128) {
          if (i + 2 < n && src[i] === src[i + 1] && src[i] === src[i + 2]) break;
          i++; lit++;
        }
        out.push(lit - 1);
        for (let k = start; k < start + lit; k++) out.push(src[k]);
      }
    }
    out.push(128); // EOD marker
    return new Uint8Array(out);
  }

  // Rasterize SVG crest/emblem or uploaded logo with crisp JPEG RGB + transparent RLE alpha SMask
  function renderBadgeJPEG(svgStr, dataUrl, bgHex) {
    return new Promise(resolve => {
      if (typeof document === 'undefined' || (!svgStr && !dataUrl)) return resolve(null);
      let src = dataUrl || '';
      let isRound = false;
      if (!src && svgStr) {
        let s = String(svgStr);
        if (!/xmlns=/.test(s)) s = s.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
        isRound = /viewBox="0 0 24 24"/.test(s);
        src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
      }
      const img = new Image();
      let done = false;
      const finish = v => { if (!done) { done = true; resolve(v); } };
      const timer = setTimeout(() => finish(null), 900);
      img.onload = () => {
        clearTimeout(timer);
        try {
          const cw = 144;
          const ch = isRound ? 144 : 166;
          const pad = 4;
          const nw = img.naturalWidth || cw, nh = img.naturalHeight || ch;
          const sc = Math.min((cw - pad * 2) / nw, (ch - pad * 2) / nh);
          const dw = nw * sc, dh = nh * sc;
          const dx = (cw - dw) / 2, dy = (ch - dh) / 2;

          // 1. Transparent pass to capture clean 8-bit alpha mask
          const cvA = document.createElement('canvas');
          cvA.width = cw; cvA.height = ch;
          const cxA = cvA.getContext('2d');
          cxA.imageSmoothingEnabled = true;
          cxA.imageSmoothingQuality = 'high';
          cxA.drawImage(img, dx, dy, dw, dh);
          const rgba = cxA.getImageData(0, 0, cw, ch).data;
          const alpha = new Uint8Array(cw * ch);
          for (let i = 0, j = 3; i < alpha.length; i++, j += 4) alpha[i] = rgba[j];
          const smask = rleEncode(alpha);

          // 2. Matte pass on banner parchment for clean anti-aliased edge RGB
          const cv = document.createElement('canvas');
          cv.width = cw; cv.height = ch;
          const cx = cv.getContext('2d');
          cx.fillStyle = bgHex || '#f6f1e4';
          cx.fillRect(0, 0, cw, ch);
          cx.imageSmoothingEnabled = true;
          cx.imageSmoothingQuality = 'high';
          cx.drawImage(img, dx, dy, dw, dh);
          const jpegUrl = cv.toDataURL('image/jpeg', 0.94);
          const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(jpegUrl);
          if (!m) return finish(null);
          const bin = atob(m[1]);
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          finish({ bytes, smask, w: cw, h: ch, isRound });
        } catch { finish(null); }
      };
      img.onerror = () => { clearTimeout(timer); finish(null); };
      img.src = src;
    });
  }

  // Page drawing context using top-down coordinates (y = 0 at top of landscape A4)
  function makePage() {
    const ops = [];
    const py = y => PH - y;

    return {
      ops,
      rect(x, y, w, h, fill, stroke, lw = 0.6) {
        let s = '';
        if (fill) s += colOp(fill, 'rg') + ' ';
        if (stroke) s += colOp(stroke, 'RG') + ` ${f2(lw)} w `;
        s += `${f2(x)} ${f2(py(y + h))} ${f2(w)} ${f2(h)} re `;
        s += fill && stroke ? 'B' : fill ? 'f' : 'S';
        ops.push(s);
      },
      line(x1, y1, x2, y2, stroke, lw = 0.5) {
        ops.push(`${colOp(stroke, 'RG')} ${f2(lw)} w ${f2(x1)} ${f2(py(y1))} m ${f2(x2)} ${f2(py(y2))} l S`);
      },
      diamond(cx, cy, r, fill) {
        ops.push(
          `${colOp(fill, 'rg')} ${f2(cx)} ${f2(py(cy - r))} m ${f2(cx + r)} ${f2(py(cy))} l ` +
          `${f2(cx)} ${f2(py(cy + r))} l ${f2(cx - r)} ${f2(py(cy))} l f`
        );
      },
      circle(cx, cy, r, fill, stroke, lw = 0.7) {
        const k = r * 0.55228475;
        const cyP = py(cy);
        let s = '';
        if (fill) s += colOp(fill, 'rg') + ' ';
        if (stroke) s += colOp(stroke, 'RG') + ` ${f2(lw)} w `;
        s += `${f2(cx + r)} ${f2(cyP)} m ` +
          `${f2(cx + r)} ${f2(cyP + k)} ${f2(cx + k)} ${f2(cyP + r)} ${f2(cx)} ${f2(cyP + r)} c ` +
          `${f2(cx - k)} ${f2(cyP + r)} ${f2(cx - r)} ${f2(cyP + k)} ${f2(cx - r)} ${f2(cyP)} c ` +
          `${f2(cx - r)} ${f2(cyP - k)} ${f2(cx - k)} ${f2(cyP - r)} ${f2(cx)} ${f2(cyP - r)} c ` +
          `${f2(cx + k)} ${f2(cyP - r)} ${f2(cx + r)} ${f2(cyP - k)} ${f2(cx + r)} ${f2(cyP)} c ` +
          (fill && stroke ? 'B' : fill ? 'f' : 'S');
        ops.push(s);
      },
      star(cx, cy, R, r, fill, stroke) {
        let s = `${colOp(fill, 'rg')} ${colOp(stroke, 'RG')} 0.5 w `;
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + (i * Math.PI) / 5;
          const rad = i % 2 ? r : R;
          const x = cx + rad * Math.cos(a);
          const y = cy + rad * Math.sin(a);
          s += `${f2(x)} ${f2(py(y))} ${i ? 'l' : 'm'} `;
        }
        ops.push(s + 'h B');
      },
      // Fallback native vector shield if canvas emblem rasterization is unavailable
      fallbackShield(x, y, w, h, c1, c2) {
        const xm = x + w / 2, y0 = y + h * 0.10, y1 = y + h * 0.52, yb = y + h;
        ops.push(
          `q ${colOp(c1, 'rg')} ${f2(x)} ${f2(py(y0))} m ${f2(xm)} ${f2(py(y))} l ${f2(x + w)} ${f2(py(y0))} l ` +
          `${f2(x + w)} ${f2(py(y1))} l ${f2(x + w)} ${f2(py(y + h * 0.78))} ${f2(xm + w * 0.25)} ${f2(py(yb - h * 0.08))} ${f2(xm)} ${f2(py(yb))} c ` +
          `${f2(xm - w * 0.25)} ${f2(py(yb - h * 0.08))} ${f2(x)} ${f2(py(y + h * 0.78))} ${f2(x)} ${f2(py(y1))} c h W n ` +
          `${f2(x)} ${f2(py(yb))} ${f2(w)} ${f2(h)} re f ` +
          `${colOp(c2, 'rg')} ${f2(xm)} ${f2(py(yb))} ${f2(w / 2)} ${f2(h)} re f Q ` +
          `${colOp(C.forest, 'RG')} 1.2 w ${f2(x)} ${f2(py(y0))} m ${f2(xm)} ${f2(py(y))} l ${f2(x + w)} ${f2(py(y0))} l ` +
          `${f2(x + w)} ${f2(py(y1))} l ${f2(x + w)} ${f2(py(y + h * 0.78))} ${f2(xm + w * 0.25)} ${f2(py(yb - h * 0.08))} ${f2(xm)} ${f2(py(yb))} c ` +
          `${f2(xm - w * 0.25)} ${f2(py(yb - h * 0.08))} ${f2(x)} ${f2(py(y + h * 0.78))} ${f2(x)} ${f2(py(y1))} c h S`
        );
      },
      image(name, x, y, w, h) {
        ops.push(`q ${f2(w)} 0 0 ${f2(h)} ${f2(x)} ${f2(py(y + h))} cm /${name} Do Q`);
      },
      text(str, x, baselineY, font, size, color, align = 'left') {
        const s = sanitizeText(str);
        if (!s) return;
        let dx = x;
        if (align === 'center') dx = x - textWidth(s, font, size) / 2;
        else if (align === 'right') dx = x - textWidth(s, font, size);
        ops.push(`BT ${colOp(color, 'rg')} /${font} ${f2(size)} Tf 1 0 0 1 ${f2(dx)} ${f2(py(baselineY))} Tm ${pdfStr(s)} Tj ET`);
      },
      richLine(segs, x, baselineY, size) {
        let cx = x;
        for (const seg of segs) {
          if (!seg.t) continue;
          ops.push(`BT ${colOp(seg.color, 'rg')} /${seg.font} ${f2(size)} Tf 1 0 0 1 ${f2(cx)} ${f2(py(baselineY))} Tm ${pdfStr(seg.t)} Tj ET`);
          cx += seg.w;
        }
      }
    };
  }

  // Assemble binary PDF 1.4 Uint8Array with exact byte-offset xref table
  function assemblePDF(pages, imgObj, title) {
    const enc = str => {
      const a = new Uint8Array(str.length);
      for (let i = 0; i < str.length; i++) a[i] = str.charCodeAt(i) & 0xFF;
      return a;
    };

    const objs = [];
    const addObj = body => { objs.push(body); return objs.length; };

    // 1..4: Standard Base-14 WinAnsi fonts
    const fn1 = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    const fn2 = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    const fn3 = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>');
    const fn5 = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold /Encoding /WinAnsiEncoding >>');

    // Optional JPEG Image XObject + transparent RLE alpha SMask
    let imId = 0;
    if (imgObj && imgObj.bytes && imgObj.bytes.length) {
      let smId = 0;
      if (imgObj.smask && imgObj.smask.length) {
        smId = addObj({
          dict: `<< /Type /XObject /Subtype /Image /Width ${imgObj.w} /Height ${imgObj.h} /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /RunLengthDecode /Length ${imgObj.smask.length} >>`,
          bin: imgObj.smask
        });
      }
      imId = addObj({
        dict: `<< /Type /XObject /Subtype /Image /Width ${imgObj.w} /Height ${imgObj.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode${smId ? ` /SMask ${smId} 0 R` : ''} /Length ${imgObj.bytes.length} >>`,
        bin: imgObj.bytes
      });
    }

    const resDict = `<< /Font << /F1 ${fn1} 0 R /F2 ${fn2} 0 R /F3 ${fn3} 0 R /F5 ${fn5} 0 R >>` +
      (imId ? ` /XObject << /Im1 ${imId} 0 R >>` : '') + ' >>';

    // Reserve Pages object id
    const pagesId = addObj('');
    const pageIds = [];
    for (const pg of pages) {
      const streamStr = pg.ops.join('\n') + '\n';
      const streamBytes = enc(streamStr);
      const cid = addObj({ dict: `<< /Length ${streamBytes.length} >>`, bin: streamBytes });
      const pid = addObj(
        `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${f2(PW)} ${f2(PH)}] ` +
        `/Resources ${resDict} /Contents ${cid} 0 R >>`
      );
      pageIds.push(pid);
    }
    objs[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map(id => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;

    const catalogId = addObj(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`);
    const infoId = addObj(
      `<< /Title ${pdfStr(title || 'Blood Bowl Roster')} ` +
      `/Author (Tapiola Blood Bowl) /Creator (Tapiola Blood Bowl Roster Generator) >>`
    );

    const chunks = [];
    let offset = 0;
    const push = bytes => { chunks.push(bytes); offset += bytes.length; };

    push(new Uint8Array([0x25,0x50,0x44,0x46,0x2D,0x31,0x2E,0x34,0x0A,0x25,0xE2,0xE3,0xCF,0xD3,0x0A]));
    const offsets = [0];
    for (let i = 0; i < objs.length; i++) {
      offsets.push(offset);
      const o = objs[i];
      if (typeof o === 'string') {
        push(enc(`${i + 1} 0 obj\n${o}\nendobj\n`));
      } else {
        push(enc(`${i + 1} 0 obj\n${o.dict}\nstream\n`));
        push(o.bin);
        push(enc('\nendstream\nendobj\n'));
      }
    }

    const xrefPos = offset;
    let xref = `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= objs.length; i++) {
      xref += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
    }
    xref += `trailer\n<< /Size ${objs.length + 1} /Root ${catalogId} 0 R /Info ${infoId} 0 R >>\nstartxref\n${xrefPos}\n%%EOF\n`;
    push(enc(xref));

    const out = new Uint8Array(offset);
    let pos = 0;
    for (const c of chunks) { out.set(c, pos); pos += c.length; }
    return out;
  }

  function buildSkillRuns(row) {
    const runs = [];
    const sk = row.skills || [];
    for (let i = 0; i < sk.length; i++) {
      if (i > 0) runs.push({ t: ', ', font: 'F1', color: C.inkSoft });
      const it = sk[i];
      if (it.k === 'P') runs.push({ t: it.t, font: 'F3', color: C.pri });
      else if (it.k === 'S') runs.push({ t: it.t, font: 'F3', color: C.sec });
      else runs.push({ t: it.t, font: 'F1', color: C.inkSoft });
    }
    for (const fl of row.flags || []) {
      if (runs.length) runs.push({ t: '  ', font: 'F1', color: C.inkSoft });
      if (fl.k === 'mng') runs.push({ t: fl.t, font: 'F2', color: C.badInk });
      else if (fl.k === 'cap') runs.push({ t: fl.t, font: 'F2', color: C.goldDark });
      else runs.push({ t: fl.t, font: 'F2', color: C.niInk });
    }
    if (!runs.length) runs.push({ t: '—', font: 'F1', color: C.mute });
    return runs;
  }

  async function buildRosterPDF(o) {
    const isTeam = o.kind === 'team';
    const c1 = hexRgb(o.c1, '#1b5a35');
    const c2 = hexRgb(o.c2, '#e8dec5');
    const badge = await renderBadgeJPEG(o.crestSvg, o.logoData, '#f6f1e4');

    const pages = [];
    let pg = makePage();
    pages.push(pg);

    // Column specs (total = CW = 789.89 pt)
    const cols = isTeam ? [
      { k: 'num',  h: '#',               w: 26,     align: 'center' },
      { k: 'pos',  h: 'Position',        w: 112,    align: 'left' },
      { k: 'name', h: 'Name',            w: 122,    align: 'left' },
      { k: 'ma',   h: 'MA',              w: 28,     align: 'center', stat: true },
      { k: 'st',   h: 'ST',              w: 28,     align: 'center', stat: true },
      { k: 'ag',   h: 'AG',              w: 32,     align: 'center', stat: true },
      { k: 'pa',   h: 'PA',              w: 32,     align: 'center', stat: true },
      { k: 'av',   h: 'AV',              w: 32,     align: 'center', stat: true },
      { k: 'sk',   h: 'Skills & Traits', w: 271.89, align: 'left' },
      { k: 'spp',  h: 'SPP',             w: 42,     align: 'center' },
      { k: 'val',  h: 'Value',           w: 64,     align: 'right' }
    ] : [
      { k: 'num',  h: '#',               w: 26,     align: 'center' },
      { k: 'pos',  h: 'Position',        w: 120,    align: 'left' },
      { k: 'name', h: 'Name',            w: 128,    align: 'left' },
      { k: 'ma',   h: 'MA',              w: 29,     align: 'center', stat: true },
      { k: 'st',   h: 'ST',              w: 29,     align: 'center', stat: true },
      { k: 'ag',   h: 'AG',              w: 33,     align: 'center', stat: true },
      { k: 'pa',   h: 'PA',              w: 33,     align: 'center', stat: true },
      { k: 'av',   h: 'AV',              w: 33,     align: 'center', stat: true },
      { k: 'sk',   h: 'Skills & Traits', w: 294.89, align: 'left' },
      { k: 'val',  h: 'Cost',            w: 64,     align: 'right' }
    ];
    let cxAcc = MX;
    for (const c of cols) { c.x = cxAcc; cxAcc += c.w; }
    const statStart = cols.find(c => c.stat).x;
    const statWidth = cols.filter(c => c.stat).reduce((a, c) => a + c.w, 0);

    // ---------- 1. Header Banner (Page 1) ----------
    const bh = 62;
    let y = MT;
    pg.rect(MX, y, CW, bh, C.parch, C.forest, 0.9);
    pg.rect(MX + 2.5, y + 2.5, CW - 5, bh - 5, null, C.gold, 0.55);
    // Left team-colour heraldic stripe
    pg.rect(MX + 0.5, y + 0.5, 6.5, bh * 0.62, c1);
    pg.rect(MX + 0.5, y + bh * 0.62, 6.5, bh * 0.38 - 0.5, c2);
    pg.line(MX + 7, y + 0.5, MX + 7, y + bh - 0.5, C.forest, 0.5);
    // Subtle corner diamond pips on right edge of inner frame
    pg.diamond(MX + CW - 5.5, y + 5.5, 2.0, C.gold);
    pg.diamond(MX + CW - 5.5, y + bh - 5.5, 2.0, C.gold);

    // Crest / Race Emblem
    const bx = MX + 15;
    if (badge) {
      const iw = badge.isRound ? 44 : 43;
      const ih = badge.isRound ? 44 : 49.5;
      pg.image('Im1', bx, y + (bh - ih) / 2, iw, ih);
    } else {
      pg.fallbackShield(bx + 3, y + 8, 38, 46, c1, c2);
    }

    // Right status / league pill
    const rightX = MX + CW - 16;
    const pillLabel = isTeam ? 'LEAGUE ROSTER' : (o.ok ? 'LEGAL ROSTER' : 'NOT LEGAL');
    const pillBg = isTeam ? C.pillBg : (o.ok ? C.okBg : C.badBg);
    const pillInk = isTeam ? C.forest : (o.ok ? C.okInk : C.badInk);
    const pillBorder = isTeam ? C.gold : (o.ok ? C.okInk : C.badInk);
    const pw = Math.max(92, textWidth(pillLabel, 'F2', 8.2) + 20);
    pg.rect(rightX - pw, y + 11, pw, 18, pillBg, pillBorder, 0.9);
    pg.text(pillLabel, rightX - pw / 2, y + 23, 'F2', 8.2, pillInk, 'center');

    const pCount = (o.playerCount ?? (o.pdfRows || []).length);
    const sCount = o.starCount || 0;
    const countTxt = `${pCount} player${pCount === 1 ? '' : 's'}${sCount ? ` + ${sCount} Star${sCount === 1 ? '' : 's'}` : ''}`;
    pg.text(countTxt, rightX, y + 41.5, 'F2', 8.2, C.inkSoft, 'right');
    const rightSub = isTeam ? (o.seasonLabel || '') : (o.tierShort || '');
    if (rightSub) pg.text(fitText(rightSub, 'F1', 7.8, 195), rightX, y + 52.5, 'F1', 7.8, C.mute, 'right');

    // Title & Subtitle
    const titleX = MX + 70;
    const titleMaxW = rightX - Math.max(pw, 155) - titleX - 14;
    let titleSize = 21;
    while (titleSize > 13 && textWidth(o.title || 'Team Roster', 'F5', titleSize) > titleMaxW) titleSize -= 1;
    pg.text(fitText(o.title || 'Team Roster', 'F5', titleSize, titleMaxW), titleX, y + 30, 'F5', titleSize, C.ink);
    pg.line(titleX, y + 36.5, titleX + Math.min(180, titleMaxW), y + 36.5, C.gold, 0.8);
    pg.text(fitText(o.sub || '', 'F1', 9.2, titleMaxW), titleX, y + 49, 'F1', 9.2, C.mute);
    y += bh + 7;

    // ---------- 2. Summary Metadata Strip ----------
    const meta = o.meta || [];
    if (meta.length) {
      const mh = 33;
      pg.rect(MX, y, CW, mh, C.ivory, C.rule, 0.65);
      pg.rect(MX, y, CW, 1.8, C.gold);
      const cellW = CW / meta.length;
      for (let i = 0; i < meta.length; i++) {
        const [k, v] = meta[i];
        const x0 = MX + i * cellW;
        if (i > 0) pg.line(x0, y + 4, x0, y + mh - 4, C.ruleLight, 0.5);
        const lbl = String(k || '').toUpperCase();
        let ls = 6.4;
        while (ls > 5.2 && textWidth(lbl, 'F2', ls) > cellW - 8) ls -= 0.3;
        pg.text(fitText(lbl, 'F2', ls, cellW - 6), x0 + cellW / 2, y + 12.5, 'F2', ls, C.mute, 'center');
        const valStr = String(v ?? '');
        let vs = 9.8;
        while (vs > 7.4 && textWidth(valStr, 'F2', vs) > cellW - 8) vs -= 0.4;
        pg.text(fitText(valStr, 'F2', vs, cellW - 6), x0 + cellW / 2, y + 25.5, 'F2', vs, C.ink, 'center');
      }
      y += mh + 7;
    }

    // ---------- 3. Roster Table (with clean multi-page support) ----------
    let tableTopY = y;
    const drawTableHeader = () => {
      const hh = 20;
      tableTopY = y;
      pg.rect(MX, y, CW, hh, C.forest);
      pg.rect(MX, y + hh - 1.6, CW, 1.6, C.gold);
      for (const c of cols) {
        const lbl = c.h.toUpperCase();
        if (c.align === 'center') pg.text(lbl, c.x + c.w / 2, y + 12.8, 'F2', 7.8, C.headTxt, 'center');
        else if (c.align === 'right') pg.text(lbl, c.x + c.w - 6, y + 12.8, 'F2', 7.8, C.headTxt, 'right');
        else pg.text(lbl, c.x + 5, y + 12.8, 'F2', 7.8, C.headTxt, 'left');
      }
      y += hh;
    };

    const closeTableFrame = () => {
      pg.rect(MX, tableTopY, CW, y - tableTopY, null, C.forest, 0.85);
    };

    const newPage = (withTableHead) => {
      pg = makePage();
      pages.push(pg);
      y = MT;
      // Compact continuation header
      pg.rect(MX, y, CW, 24, C.parch, C.forest, 0.75);
      pg.rect(MX + 0.5, y + 0.5, 5, 23, c1);
      pg.text(fitText((o.title || 'Team Roster') + ' — Roster (continued)', 'F5', 11.5, CW - 160), MX + 13, y + 15.5, 'F5', 11.5, C.ink);
      pg.text(fitText(o.sub || '', 'F1', 8, 220), MX + CW - 10, y + 15.2, 'F1', 8, C.mute, 'right');
      y += 30;
      if (withTableHead) drawTableHeader();
    };

    drawTableHeader();

    const rows = o.pdfRows || [];
    if (!rows.length) {
      const rh = 28;
      pg.rect(MX, y, CW, rh, C.white, C.rule, 0.45);
      pg.text('No players added to this roster yet.', MX + CW / 2, y + 17.5, 'F3', 9.2, C.mute, 'center');
      y += rh;
    } else {
      const colPos = cols.find(c => c.k === 'pos');
      const colName = cols.find(c => c.k === 'name');
      const colSk = cols.find(c => c.k === 'sk');

      for (let idx = 0; idx < rows.length; idx++) {
        const r = rows[idx];
        const posLines = wrapPlain(r.pos || '', 'F2', 8.6, colPos.w - 10);
        const nameLines = wrapPlain(r.name || '', 'F1', 8.6, colName.w - 10);
        const skLines = wrapRich(buildSkillRuns(r), 8.3, colSk.w - 10);
        const maxLines = Math.max(1, posLines.length, nameLines.length, skLines.length, r.subVal ? 2 : 1);
        const rh = Math.max(18.5, maxLines * 10.2 + 7.2);

        if (y + rh > Y_MAX - 14) {
          closeTableFrame();
          newPage(true);
        }

        const even = idx % 2 === 1;
        const rowBg = r.star ? C.starRow : even ? C.zebra : C.white;
        const statBg = r.star ? C.starStat : even ? C.statEven : C.statOdd;
        pg.rect(MX, y, CW, rh, rowBg);
        pg.rect(statStart, y, statWidth, rh, statBg);

        // Column dividers
        for (let ci = 1; ci < cols.length; ci++) {
          const isStatEdge = cols[ci].stat !== cols[ci - 1].stat;
          pg.line(cols[ci].x, y, cols[ci].x, y + rh, isStatEdge ? C.ruleStat : C.ruleLight, isStatEdge ? 0.55 : 0.35);
        }
        pg.line(MX, y + rh, MX + CW, y + rh, C.rule, 0.45);

        const midBase = y + rh / 2 + 3.1;
        for (const c of cols) {
          if (c.k === 'num') {
            if (r.star) pg.star(c.x + c.w / 2, y + rh / 2, 5.2, 2.2, C.gold, C.goldDark);
            else pg.text(r.num ?? '', c.x + c.w / 2, midBase, 'F2', 8.8, C.mute, 'center');
          } else if (c.k === 'pos') {
            const topB = posLines.length === 1 ? midBase : y + 11.4;
            posLines.forEach((ln, li) => pg.text(ln, c.x + 5, topB + li * 10.2, 'F2', 8.6, r.star ? C.goldDark : C.ink));
          } else if (c.k === 'name') {
            if (nameLines.length) {
              const topB = nameLines.length === 1 ? midBase : y + 11.4;
              nameLines.forEach((ln, li) => pg.text(ln, c.x + 5, topB + li * 10.2, r.star ? 'F2' : 'F1', 8.6, C.ink));
            }
          } else if (c.stat) {
            const v = r[c.k];
            pg.text(v === '' || v == null ? '–' : String(v), c.x + c.w / 2, midBase, 'F2', 9.2, v === '' || v == null ? C.mute : C.ink, 'center');
          } else if (c.k === 'sk') {
            const topB = skLines.length === 1 ? midBase : y + 11.2;
            skLines.forEach((segs, li) => pg.richLine(segs, c.x + 5, topB + li * 10.2, 8.3));
          } else if (c.k === 'spp') {
            pg.text(r.spp ?? '', c.x + c.w / 2, midBase, 'F2', 8.6, C.inkSoft, 'center');
          } else if (c.k === 'val') {
            if (r.subVal) {
              pg.text(r.val || '', c.x + c.w - 6, y + rh / 2 - 1.2, 'F2', 8.6, C.ink, 'right');
              pg.text(r.subVal, c.x + c.w - 6, y + rh / 2 + 8.0, 'F3', 7.2, C.mute, 'right');
            } else {
              pg.text(r.val || '', c.x + c.w - 6, midBase, 'F2', 8.6, C.ink, 'right');
            }
          }
        }
        y += rh;
      }
    }
    closeTableFrame();
    y += 8;

    if (rows.length && o.legend) {
      if (y + 13 > Y_MAX) newPage(false);
      const legRuns = [
        { t: 'Skills: ', font: 'F2', color: C.mute },
        { t: 'Starting', font: 'F1', color: C.inkSoft },
        { t: '  ·  ', font: 'F1', color: C.mute },
        { t: 'Primary gained', font: 'F3', color: C.pri },
        { t: '  ·  ', font: 'F1', color: C.mute },
        { t: 'Secondary gained', font: 'F3', color: C.sec }
      ];
      pg.richLine(wrapRich(legRuns, 7.6, CW)[0] || [], MX + 2, y + 4, 7.6);
      y += 12;
    }

    // ---------- 4. Extra Info / Errors / Notes Box ----------
    const infoBlocks = [];
    if (!isTeam && !o.ok && (o.errors || []).length) {
      infoBlocks.push({ label: 'Problems to fix: ', text: o.errors.join(' '), err: true });
    }
    for (const [k, v] of o.extra || []) {
      if (v) infoBlocks.push({ label: `${k}: `, text: String(v) });
    }
    if (o.notes && String(o.notes).trim()) {
      const paras = String(o.notes).trim().split(/\r?\n/);
      paras.forEach((p, i) => infoBlocks.push({ label: i === 0 ? 'Notes: ' : '', text: p }));
    }

    if (infoBlocks.length) {
      const boxW = CW;
      const innerW = boxW - 20;
      const lineH = 10.8, padY = 11;
      const rendered = [];
      for (const b of infoBlocks) {
        const runs = [];
        if (b.label) runs.push({ t: b.label, font: 'F2', color: b.err ? C.badInk : C.ink });
        runs.push({ t: b.text, font: 'F1', color: b.err ? C.badInk : C.inkSoft });
        const lines = wrapRich(runs, 8.2, innerW);
        for (const ln of lines) rendered.push({ segs: ln, err: !!b.err });
      }
      let idx = 0;
      while (idx < rendered.length) {
        let avail = Math.floor((Y_MAX - y - padY) / lineH);
        if (avail < 2) { newPage(false); avail = Math.floor((Y_MAX - y - padY) / lineH); }
        const slice = rendered.slice(idx, idx + Math.max(1, avail));
        const boxH = slice.length * lineH + padY;
        const hasErr = slice.some(r => r.err);
        pg.rect(MX, y, boxW, boxH, C.ivory, C.rule, 0.6);
        pg.rect(MX, y, 2.8, boxH, hasErr ? C.badInk : C.gold);
        slice.forEach((ln, i) => pg.richLine(ln.segs, MX + 10, y + 12.2 + i * lineH, 8.2));
        y += boxH + 6;
        idx += slice.length;
      }
    }

    // ---------- 5. Team Skill Glossary Page(s) (only skills & traits present on this roster) ----------
    const glossary = Array.isArray(o.glossary) ? o.glossary.filter(g => g && g.name && g.desc) : [];
    if (glossary.length) {
      const colGap = 14;
      const colW = (CW - colGap) / 2;
      const padX = 8;
      const descW = colW - padX * 2;
      const lineH = 10.3;

      const entries = glossary.map(g => {
        const lines = wrapPlain(g.desc, 'F1', 8.2, descW);
        const tag = [g.cat, g.type].filter(Boolean).join(' · ');
        const h = 15.5 + lines.length * lineH + 7;
        return { name: g.name, tag, lines, h };
      });

      const drawGlossaryHeader = (p, cont) => {
        const gh = 42;
        const gy = MT;
        p.rect(MX, gy, CW, gh, C.parch, C.forest, 0.9);
        p.rect(MX + 2.5, gy + 2.5, CW - 5, gh - 5, null, C.gold, 0.55);
        p.rect(MX + 0.5, gy + 0.5, 6, gh * 0.62, c1);
        p.rect(MX + 0.5, gy + gh * 0.62, 6, gh * 0.38 - 0.5, c2);
        p.line(MX + 6.5, gy + 0.5, MX + 6.5, gy + gh - 0.5, C.forest, 0.5);
        p.diamond(MX + CW - 5.5, gy + 5.5, 1.9, C.gold);
        p.diamond(MX + CW - 5.5, gy + gh - 5.5, 1.9, C.gold);

        const badgeLbl = 'SKILL GLOSSARY';
        const bpw = Math.max(92, textWidth(badgeLbl, 'F2', 8.0) + 18);
        const rx = MX + CW - 16;
        p.rect(rx - bpw, gy + 12, bpw, 18, C.pillBg, C.gold, 0.85);
        p.text(badgeLbl, rx - bpw / 2, gy + 23.8, 'F2', 8.0, C.forest, 'center');

        const titleMax = rx - bpw - (MX + 16) - 12;
        const gTitle = `${o.title || 'Team'} — Skill Glossary${cont ? ' (continued)' : ''}`;
        let ts = 15.5;
        while (ts > 11 && textWidth(gTitle, 'F5', ts) > titleMax) ts -= 0.8;
        p.text(fitText(gTitle, 'F5', ts, titleMax), MX + 15, gy + 20.5, 'F5', ts, C.ink);
        const subTxt = `${entries.length} skill${entries.length === 1 ? '' : 's'} & trait${entries.length === 1 ? '' : 's'} on this roster`;
        p.text(fitText(subTxt, 'F1', 8.4, titleMax), MX + 15, gy + 33.5, 'F1', 8.4, C.mute);
        return gy + gh + 8;
      };

      const drawCol = (p, list, x0, y0) => {
        let cy = y0;
        for (let i = 0; i < list.length; i++) {
          const it = list[i];
          if (i % 2 === 1) p.rect(x0, cy, colW, it.h, C.zebra);
          p.diamond(x0 + 5, cy + 9.2, 2.0, C.goldDark);
          const tagW = it.tag ? textWidth(it.tag, 'F1', 7.3) : 0;
          const nameMax = colW - padX * 2 - tagW - (tagW ? 12 : 4);
          p.text(fitText(it.name, 'F2', 9.1, nameMax), x0 + 11, cy + 12.2, 'F2', 9.1, C.ink);
          if (it.tag) p.text(it.tag, x0 + colW - padX, cy + 12.0, 'F1', 7.3, C.mute, 'right');
          for (let li = 0; li < it.lines.length; li++) {
            p.text(it.lines[li], x0 + padX, cy + 23.4 + li * lineH, 'F1', 8.2, C.inkSoft);
          }
          cy += it.h;
          if (i < list.length - 1) p.line(x0, cy, x0 + colW, cy, C.rule, 0.45);
        }
        return cy;
      };

      let idx = 0, gPage = 0;
      while (idx < entries.length) {
        const gp = makePage();
        pages.push(gp);
        const y0 = drawGlossaryHeader(gp, gPage > 0);
        const availH = Y_MAX - y0;

        // Measure if all remaining entries fit on this single page so we can balance both columns evenly
        const remH = entries.slice(idx).reduce((a, e) => a + e.h, 0);
        const left = [], right = [];
        let lh = 0, rh = 0;

        if (remH <= availH * 1.92) {
          // Try balanced split across left & right columns
          const halfTarget = remH / 2;
          let j = idx;
          while (j < entries.length && (lh === 0 || (lh + entries[j].h <= availH && Math.abs((lh + entries[j].h) - halfTarget) <= Math.abs(lh - halfTarget)))) {
            left.push(entries[j]); lh += entries[j].h; j++;
          }
          while (j < entries.length && rh + entries[j].h <= availH) {
            right.push(entries[j]); rh += entries[j].h; j++;
          }
          // If anything spilled because of an unbalanced tail, fall back to greedy packing
          if (j < entries.length) {
            left.length = 0; right.length = 0; lh = 0; rh = 0; j = idx;
            while (j < entries.length && (lh === 0 || lh + entries[j].h <= availH)) {
              left.push(entries[j]); lh += entries[j].h; j++;
            }
            while (j < entries.length && rh + entries[j].h <= availH) {
              right.push(entries[j]); rh += entries[j].h; j++;
            }
          }
          idx = j;
        } else {
          while (idx < entries.length && (lh === 0 || lh + entries[idx].h <= availH)) {
            left.push(entries[idx]); lh += entries[idx].h; idx++;
          }
          while (idx < entries.length && rh + entries[idx].h <= availH) {
            right.push(entries[idx]); rh += entries[idx].h; idx++;
          }
        }

        const frameH = Math.max(lh, rh);
        if (frameH > 0) {
          gp.rect(MX, y0, CW, frameH, C.white);
          drawCol(gp, left, MX, y0);
          if (right.length) {
            const xRight = MX + colW + colGap;
            gp.line(MX + colW + colGap / 2, y0 + 3, MX + colW + colGap / 2, y0 + frameH - 3, C.ruleStat, 0.55);
            drawCol(gp, right, xRight, y0);
          }
          gp.rect(MX, y0, CW, frameH, null, C.forest, 0.8);
          gp.rect(MX, y0, CW, 1.6, C.gold);
        }
        gPage++;
      }
    }

    return assemblePDF(pages, badge, (o.title || 'Team') + ' Roster');
  }

  window.BBRosterPDF = { build: buildRosterPDF, PW, PH };
})();
