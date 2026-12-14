/* ---------- Clean minimal tabletop icons for every Blood Bowl positional (32×32 viewBox).
   Original flat vector artwork for Tapiola Blood Bowl: simplified geometric silhouettes,
   crisp negative-space cutouts, limited palettes, and unmistakable focus on each position's
   most prominent visual feature. ---------- */
const _PI_PARTS = (() => {
  const D = '#0f131b'; // crisp cutout / visor shadow tone
  const CUT = `stroke="${D}" stroke-width="1.2" stroke-linejoin="round" stroke-linecap="round"`;

  // Minimal geometric eyes (clean negative-space slits or glowing pinpoints)
  const eye = (y=14.8, dx=2.6, c=D) =>
    `<rect x="${15-dx}" y="${y-.75}" width="2" height="1.5" rx=".5" fill="${c}"/><rect x="${15+dx}" y="${y-.75}" width="2" height="1.5" rx=".5" fill="${c}"/>`;
  const eyeAng = (y=14.6, dx=2.8, c=D) =>
    `<path d="M${13.8-dx} ${y-1}l3.2.8-.4 1.4-2.8-.7zM${18.2+dx} ${y-1}l-3.2.8.4 1.4 2.8-.7z" fill="${c}"/>`;
  const eyeGlow = (y=14.6, dx=2.8, g='#facc15') =>
    `<path d="M${13.7-dx} ${y-1}l3.3.8-.4 1.5-2.9-.7zM${18.3+dx} ${y-1}l-3.3.8.4 1.5 2.9-.7z" fill="${D}"/><circle cx="${15.4-dx}" cy="${y}" r=".9" fill="${g}"/><circle cx="${16.6+dx}" cy="${y}" r=".9" fill="${g}"/>`;

  // Simplified solid shoulder plinths (1-2 clean shapes, zero noisy inner details)
  const BODY = {
    std: (j,a) =>
      `<path d="M6.4 30c.8-5 3.8-7.4 9.6-7.4s8.8 2.4 9.6 7.4z" fill="${j}"/>` +
      `<path d="M12.6 22.8 16 26.8l3.4-4" fill="none" stroke="${a}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
    arm: (j,a) =>
      `<path d="M4.6 30c.8-5.8 4.4-8 11.4-8s10.6 2.2 11.4 8z" fill="${j}"/>` +
      `<path d="M3.2 26c.4-3 2.4-4.6 5.6-4.6l1.2 4.6zM28.8 26c-.4-3-2.4-4.6-5.6-4.6L22 26z" fill="${a}"/>`,
    light: (j,a) =>
      `<path d="M8.4 30c.6-4.6 3-6.8 7.6-6.8s7 2.2 7.6 6.8z" fill="${j}"/>` +
      `<path d="M11.6 23.4c2.4 1.4 6.4 1.4 8.8 0l-1 2.2c-2.2.8-4.6.8-6.8 0z" fill="${a}"/>`,
    robe: (j,a) =>
      `<path d="M6 30c1-5.4 4-7.6 10-7.6s9 2.2 10 7.6z" fill="${j}"/>` +
      `<path d="M12.8 22.6 16 29.4l3.2-6.8" fill="${a}"/>`,
    fur: (j,a) =>
      `<path d="M5.6 30c.8-5.2 4-7.6 10.4-7.6s9.6 2.4 10.4 7.6z" fill="${j}"/>` +
      `<path d="M7.6 23.8l2.8-2.4L16 24l5.6-2.6 2.8 2.4-2.8 1.8H10.4z" fill="${a}"/>`,
    royal: (j,a) =>
      `<path d="M4.6 30 7.8 22.2h16.4L27.4 30z" fill="${a}"/>` +
      `<path d="M8.8 30c.6-4.8 3-7 7.2-7s6.6 2.2 7.2 7z" fill="${j}"/>`,
    bare: (j,a,sk) =>
      `<path d="M5.6 30c.8-5.2 4-7.6 10.4-7.6s9.6 2.4 10.4 7.6z" fill="${sk||j}"/>`,
    big: (j,a) =>
      `<path d="M2.8 30c.8-6.4 5-8.8 13.2-8.8s12.4 2.4 13.2 8.8z" fill="${j}"/>` +
      `<path d="M3.2 25.4c.8-3.2 3-4.8 6.4-4.8l1 5.2zM28.8 25.4c-.8-3.2-3-4.8-6.4-4.8l-1 5.2z" fill="${a}"/>`,
    none: () => ''
  };

  // Clean simplified race head silhouettes (bolder, fewer shapes, instant species read)
  const HEAD = {
    human: (sk,hr,ex) =>
      `<path d="M9.4 14.4c0-4.6 2.8-7 6.6-7s6.6 2.4 6.6 7c0 3.4-1.8 6.2-4.4 7.4h-4.4c-2.6-1.2-4.4-4-4.4-7.4z" fill="${sk}"/>` +
      `${ex==='f'?eyeAng(14.8,2.6):eye(14.8,2.5)}`,
    elf: (sk,hr,ex) =>
      `<path d="M10 13.6 3 10.2l6.2 5.6zM22 13.6l7-3.4-6.2 5.6z" fill="${sk}"/>` +
      `<path d="M10 14c0-4.4 2.6-6.8 6-6.8s6 2.4 6 6.8c0 3.6-2.2 6.6-6 7.8-3.8-1.2-6-4.2-6-7.8z" fill="${sk}"/>` +
      `${ex==='f'?eyeAng(14.8,2.5):eye(14.8,2.4)}`,
    darkelf: (sk) =>
      `<path d="M9.8 13.4 2.4 9.6l6.6 5.8zM22.2 13.4l7.4-3.8-6.6 5.8z" fill="${sk}"/>` +
      `<path d="M10 14c0-4.4 2.6-6.8 6-6.8s6 2.4 6 6.8c0 3.6-2.2 6.6-6 7.8-3.8-1.2-6-4.2-6-7.8z" fill="${sk}"/>` +
      `${eyeAng(14.8,2.6,'#3b0764')}`,
    dwarf: (sk,hr) =>
      `<path d="M9 13.6c0-4 3-6.4 7-6.4s7 2.4 7 6.4v2.8H9z" fill="${sk}"/>` +
      `${eyeAng(13.2,2.8,D)}` +
      `<path d="M8.4 15.6h15.2l-1.4 8.4L16 27.4 9.8 24z" fill="${hr}"/>` +
      `<path d="M12.6 18.4v6.4M16 19v7.6M19.4 18.4v6.4" stroke="${D}" stroke-width="1.2" stroke-linecap="round"/>`,
    cdwarf: (sk,hr) =>
      `<path d="M9.2 14.4c0-3.6 3-5.6 6.8-5.6s6.8 2 6.8 5.6v2.6H9.2z" fill="${sk}"/>` +
      `${eyeGlow(14,2.6,'#ff6b2b')}` +
      `<path d="M8.6 16.4h14.8l-1.4 8L16 27.4l-6-3z" fill="${hr}"/>` +
      `<path d="M12.6 18.8v6M16 19.2v7.2M19.4 18.8v6" stroke="#eab308" stroke-width="1.4" stroke-linecap="round"/>` +
      `<path d="M11.6 18l1.2-2.4 1.2 2.4M18 18l1.2-2.4 1.2 2.4" fill="#f8f4e6"/>`,
    orc: (sk) =>
      `<path d="M8.8 13 2.6 10.2l5.4 5.2zM23.2 13l6.2-2.8-5.4 5.2z" fill="${sk}"/>` +
      `<path d="M8 14c0-4.4 3.4-7 8-7s8 2.6 8 7l-1.2 7-6.8 1.6-6.8-1.6z" fill="${sk}"/>` +
      `${eyeAng(13.6,3,'#dc2626')}` +
      `<path d="M11 19.4h10" stroke="${D}" stroke-width="1.45" stroke-linecap="round"/>` +
      `<path d="M11.2 19.6 9.8 15.6l3 3.4zM20.8 19.6l1.4-4-3 3.4z" fill="#f8f4e6"/>`,
    goblin: (sk) =>
      `<path d="M9.2 13.8 1.2 10.2l7.2 6.6zM22.8 13.8l8-3.6-7.2 6.6z" fill="${sk}"/>` +
      `<path d="M9.2 14.6c0-4 3-6.6 6.8-6.6s6.8 2.6 6.8 6.6c0 3.2-2.6 6.4-6.8 6.8-4.2-.4-6.8-3.6-6.8-6.8z" fill="${sk}"/>` +
      `${eyeAng(13.8,2.8,'#ef4444')}` +
      `<path d="M16 14.4l1.5 2.8-2 .4" fill="none" stroke="${D}" stroke-width="1.25" stroke-linecap="round"/>`,
    ngoblin: (sk,hr) =>
      `<path d="M9.8 16 2.6 13.4l6.4 5zM22.2 16l7.2-2.6-6.4 5z" fill="${sk}"/>` +
      `<path d="M16 2.4c-5.8 3.8-8.8 9.6-8.8 16.6 0 1.8 1.2 3.2 3 3.6h11.6c1.8-.4 3-1.8 3-3.6 0-7-3-12.8-8.8-16.6z" fill="${hr}"/>` +
      `<path d="M10.4 18.6c.6-4.2 2.6-6.2 5.6-6.2s5 2 5.6 6.2c-1.8 2-9.4 2-11.2 0z" fill="${D}"/>` +
      `<path d="M12.2 15.2l2.4 1M19.8 15.2l-2.4 1" stroke="#facc15" stroke-width="1.7" stroke-linecap="round"/>`,
    snot: (sk) =>
      `<path d="M9.8 14.8 1.8 11.4l7.2 6zM22.2 14.8l8-3.4-7.2 6z" fill="${sk}"/>` +
      `<path d="M9.6 15.4c0-3.6 2.8-6 6.4-6s6.4 2.4 6.4 6c0 3.2-2.6 5.6-6.4 6-3.8-.4-6.4-2.8-6.4-6z" fill="${sk}"/>` +
      `${eyeAng(14.4,2.6,'#ef4444')}<path d="M12 18.4c2 1.8 6 1.8 8 0z" fill="#fff"/>`,
    gnoblar: (sk) =>
      `<path d="M9 15 .8 12.6l7.4 5.4zM23 15l8.2-2.4-7.4 5.4z" fill="${sk}"/>` +
      `<path d="M9.2 15.4c0-3.6 3-6 6.8-6s6.8 2.4 6.8 6c0 3.2-2.8 5.8-6.8 6.2-4-.4-6.8-3-6.8-6.2z" fill="${sk}"/>` +
      `${eye(13.6,2.8)}<ellipse cx="16" cy="17.4" rx="2.4" ry="2.7" fill="#94ad7a"/>`,
    halfling: (sk) =>
      `<path d="M8.8 14.8c0-4 3-6.6 7.2-6.6s7.2 2.6 7.2 6.6c0 3.6-2.4 6.4-7.2 7-4.8-.6-7.2-3.4-7.2-7z" fill="${sk}"/>` +
      `${eye(14.4,2.7)}<path d="M13.6 18.6c1.4 1 3.4 1 4.8 0" fill="none" stroke="${D}" stroke-width="1.3" stroke-linecap="round"/>`,
    gnome: (sk) =>
      `<path d="M9 14.4c0-3.8 3-6 7-6s7 2.2 7 6c0 3.4-2.4 5.8-7 6.4-4.6-.6-7-3-7-6.4z" fill="${sk}"/>` +
      `<path d="M9.4 16.4c.4 5 3 8 6.6 8s6.2-3 6.6-8c-2 1-4.2 1.2-6.6 1.2s-4.6-.2-6.6-1.2z" fill="#f2efe8"/>` +
      `<ellipse cx="16" cy="16" rx="2.1" ry="1.45" fill="#e5937e"/>${eye(13.8,2.8)}`,
    skaven: (sk) =>
      `<circle cx="8.2" cy="9.2" r="3.4" fill="${sk}"/><circle cx="23.8" cy="9.2" r="3.4" fill="${sk}"/>` +
      `<path d="M8.6 13.4c0-4 3.2-6.2 7.4-6.2s7.4 2.2 7.4 6.2L16 23.4z" fill="${sk}"/>` +
      `${eyeGlow(13.4,2.8,'#ef4444')}` +
      `<path d="M14.6 20.6v2.8M17.4 20.6v2.8" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>`,
    skink: (sk,hr) =>
      `<path d="M10.2 9.4 7.4 4.2l4.6 2.8L16 3l4 4 4.6-2.8-2.8 5.2z" fill="${hr}"/>` +
      `<path d="M8.6 15c0-4.2 3-6.6 7.4-6.6s7.4 2.4 7.4 6.6c0 3.4-3 6.4-7.4 6.8-4.4-.4-7.4-3.4-7.4-6.8z" fill="${sk}"/>` +
      `<circle cx="12.8" cy="14.2" r="1.8" fill="#facc15"/><circle cx="19.2" cy="14.2" r="1.8" fill="#facc15"/>` +
      `<path d="M12.8 12.8v2.8M19.2 12.8v2.8" stroke="${D}" stroke-width="1" stroke-linecap="round"/>`,
    saurus: (sk,hr) =>
      `<path d="M9.2 9.6 6.2 4.6l4.8 2.6L16 3.2l5 4 4.8-2.6-3 5z" fill="${hr}"/>` +
      `<path d="M7.8 14.4c0-4.4 3.4-7.2 8.2-7.2s8.2 2.8 8.2 7.2l-1.4 7-6.8 1.6-6.8-1.6z" fill="${sk}"/>` +
      `${eyeAng(13.4,3.1,'#facc15')}` +
      `<path d="M10.4 18.8h11.2" stroke="${D}" stroke-width="1.45"/>` +
      `<path d="M11.6 18.8l1 2.6 1-2.6M18.4 18.8l1 2.6 1-2.6" fill="#fff"/>`,
    beast: (sk,hr) =>
      `<path d="M9.6 11C4.8 10 2.8 6.4 4 2.6c1.6 2.8 3.6 4.2 6.4 4.2zM22.4 11c4.8-1 6.8-4.6 5.6-8.4-1.6 2.8-3.6 4.2-6.4 4.2z" fill="#ebe0c7"/>` +
      `<path d="M8.8 14.2c0-4.4 3.2-7 7.2-7s7.2 2.6 7.2 7l-1.6 7-5.6 1.6-5.6-1.6z" fill="${sk}"/>` +
      `${eyeAng(13.4,2.8,'#ef4444')}` +
      `<ellipse cx="16" cy="18.8" rx="4.2" ry="2.6" fill="${hr}"/>`,
    khornegor: (sk,hr) =>
      `<path d="M9.4 10.6C4 9.6 2.4 5.8 3.8 1.8c1.8 3 3.8 4.4 6.6 4.6zM22.6 10.6c5.4-1 7-4.8 5.6-8.8-1.8 3-3.8 4.4-6.6 4.6z" fill="#ebe0c7"/>` +
      `<path d="M8.8 14.2c0-4.4 3.2-7 7.2-7s7.2 2.6 7.2 7l-1.6 7-5.6 1.6-5.6-1.6z" fill="${sk}"/>` +
      `${eyeGlow(13.4,2.8,'#facc15')}` +
      `<ellipse cx="16" cy="18.8" rx="4.2" ry="2.5" fill="${hr}"/>` +
      `<circle cx="16" cy="21" r="2.1" fill="none" stroke="#eab308" stroke-width="1.6"/>`,
    pestigor: (sk,hr) =>
      `<path d="M10 10C5.6 8.8 4.2 5.6 5.4 2c1.4 2.8 3.4 4 5.8 4.2zM22 10c2.6-.8 3.8-2.6 3.6-4.4l-4 1.4z" fill="#cfc39f"/>` +
      `<path d="M8.8 14.2c0-4.4 3.2-7 7.2-7s7.2 2.6 7.2 7l-1.6 7-5.6 1.6-5.6-1.6z" fill="${sk}"/>` +
      `${eyeGlow(13.6,2.8,'#a3e635')}<ellipse cx="16" cy="19" rx="3.8" ry="2.4" fill="${hr}"/>`,
    skel: (sk,hr) =>
      `<path d="M9.2 13.8c0-4.8 3-7.4 6.8-7.4s6.8 2.6 6.8 7.4c0 2.4-1.2 4.2-2.6 5.2v3.2h-8.4V19c-1.4-1-2.6-2.8-2.6-5.2z" fill="${sk}"/>` +
      `${eyeGlow(13.8,2.8,hr||'#fde047')}<path d="M16 16l-1 1.8h2z" fill="${D}"/>` +
      `<path d="M13.4 19.6v2.8M16 19.6v2.8M18.6 19.6v2.8" stroke="${D}" stroke-width="1.2"/>`,
    zombie: (sk) =>
      `<path d="M8.8 14.4c0-4.4 3.2-7.2 7.2-7.2s7.2 2.8 7.2 7.2l-1.4 6.6-5.8 1.4-5.8-1.4z" fill="${sk}"/>` +
      `<path d="M10.6 9.6l4.6 2" stroke="${D}" stroke-width="1.3" stroke-linecap="round"/>` +
      `<circle cx="12.8" cy="14.4" r="1.9" fill="#f7f5e8"/><circle cx="12.8" cy="14.6" r=".85" fill="${D}"/>` +
      `<path d="M17.8 13.4l2.8 2.2M20.6 13.4l-2.8 2.2" stroke="${D}" stroke-width="1.45" stroke-linecap="round"/>` +
      `<path d="M12.6 19.2h6.8" stroke="${D}" stroke-width="1.4" stroke-linecap="round"/>`,
    ghoul: (sk) =>
      `<path d="M9 13.2 3.8 11l4.6 4.8zM23 13.2l5.2-2.2-4.6 4.8z" fill="${sk}"/>` +
      `<path d="M9 14.6c0-4 3-6.8 7-6.8s7 2.8 7 6.8l-1.6 6.4-5.4 1.4-5.4-1.4z" fill="${sk}"/>` +
      `${eyeGlow(13.8,2.9,'#e2f564')}<path d="M12 18.8h8" stroke="${D}" stroke-width="1.35"/>` +
      `<path d="M12.8 18.8l.9 2.4.9-2.4M17.4 18.8l.9 2.4.9-2.4" fill="#fff"/>`,
    vamp: (sk,hr) =>
      `<path d="M9.4 13 4.6 10.8l4.4 4.4zM22.6 13l4.8-2.2-4.4 4.4z" fill="${sk}"/>` +
      `<path d="M9.4 14c0-4.4 3-7.2 6.6-7.2s6.6 2.8 6.6 7.2c0 3.6-2.4 6.8-6.6 7.8-4.2-1-6.6-4.2-6.6-7.8z" fill="${sk}"/>` +
      `<path d="M9.4 12.6c.4-4.2 3.4-6 6.6-6s6.2 1.8 6.6 6c-1.8-1.8-3.8-2.2-6.6-.2-2.8-2-4.8-1.6-6.6.2z" fill="${hr}"/>` +
      `${eyeGlow(14.4,2.7,'#ef4444')}` +
      `<path d="M13.4 18.6l.9 2.4.9-2.4M16.8 18.6l.9 2.4.9-2.4" fill="#fff"/>`,
    thrall: (sk,hr) =>
      `<path d="M9.4 14.4c0-4.4 2.8-7 6.6-7s6.6 2.6 6.6 7c0 3.4-1.8 6.2-4.4 7.4h-4.4c-2.6-1.2-4.4-4-4.4-7.4z" fill="${sk}"/>` +
      `<path d="M9.6 12.2c.8-3.4 3.2-5 6.4-5s5.6 1.6 6.4 5c-2.4-1.2-10.4-1.2-12.8 0z" fill="${hr}"/>` +
      `${eye(14.8,2.5,'#4c1d95')}<circle cx="18.6" cy="21" r="1.05" fill="#dc2626"/><circle cx="20.4" cy="22.4" r=".95" fill="#dc2626"/>`
  };

  // Bold, iconic Headgear & Masks — immediately defining each positional role
  const HAT = {
    none: () => '',
    // Classic clean Blood Bowl domed helmet (for Humans / Orcs / Skaven / Renegades)
    cap: (c,a) =>
      `<path d="M8.8 13.4c.4-5 3.4-7.6 7.2-7.6s6.8 2.6 7.2 7.6c-2.4-1.4-4.8-1.8-7.2-1.8s-4.8.4-7.2 1.8z" fill="${c}"/>` +
      `<path d="M16 5.8v5.8" stroke="${a}" stroke-width="1.8"/>`,
    // Full-cage Football Helmet (Human / Orc / Dwarf) — much sleeker than a bare face!
    fbhelm: (c,a) =>
      `<path d="M8.4 15.8c0-6.2 3.4-9.8 7.6-9.8s7.6 3.6 7.6 9.8l-1.4 3.2h-2.4l.4-4.4c-2.2-1.2-6.2-1.2-8.4 0l.4 4.4H9.8z" fill="${c}"/>` +
      `<path d="M14.6 6h2.8v6.8h-2.8z" fill="${a}"/>` +
      `<path d="M11 18.6h10M16 17.2v3.6" stroke="#cbd5e1" stroke-width="1.35" stroke-linecap="round"/>`,
    // Heavy Blitzer spiked Football Helmet with brow-guard
    bhelm: (c,a) =>
      `<path d="M8.4 14.4c0-5.4 3.4-8.4 7.6-8.4s7.6 3 7.6 8.4c-2-1.6-4.6-2.2-7.6-2.2s-5.6.6-7.6 2.2z" fill="${c}"/>` +
      `<path d="M10 8.6 5.8 3.6l6 2.8zM22 8.6l4.2-5-6 2.8z" fill="${a}"/>` +
      `<path d="M14.6 6h2.8v6h-2.8z" fill="${a}"/>`,
    helm: (c,a) =>
      `<path d="M8.4 14.4c0-5.4 3.4-8.4 7.6-8.4s7.6 3 7.6 8.4c-2-1.6-4.6-2.2-7.6-2.2s-5.6.6-7.6 2.2z" fill="${c}"/>` +
      `<path d="M14.6 6h2.8v6h-2.8z" fill="${a}"/>`,
    whelm: (c,a) =>
      `<path d="M8.8 13.4c.4-4.8 3.4-7.2 7.2-7.2s6.8 2.4 7.2 7.2c-2.2-1.4-4.6-1.8-7.2-1.8s-5 .4-7.2 1.8z" fill="${c}"/>` +
      `<path d="M9.4 10.6 3.2 4l6.6 2.4zM22.6 10.6L28.8 4l-6.6 2.4z" fill="${a}"/>`,
    pot: () =>
      `<path d="M8.2 12.2c.2-5 3.4-7 7.8-7s7.6 2 7.8 7z" fill="#64748b"/>` +
      `<path d="M6.4 12.2h19.2" stroke="#cbd5e1" stroke-width="1.9" stroke-linecap="round"/>` +
      `<path d="M13.6 5.2c0-1.6 4.8-1.6 4.8 0" fill="none" stroke="#cbd5e1" stroke-width="1.4"/>`,
    band: (c,a) =>
      `<path d="M9 11.4c2.4-1 11.6-1 14 0v2.6c-2.4-1-11.6-1-14 0z" fill="${c}"/>` +
      `<path d="M22.8 12l4.2 2.8-2.4 1.2-2-2.2" fill="${a}"/>`,
    // Iconic Bretonnian Flat-Top Great Helm
    knight: (c,a) =>
      `<path d="M16 1.6c3.2 0 5.2 1.8 5.6 5H10.4c.4-3.2 2.4-5 5.6-5z" fill="${a}"/>` +
      `<path d="M9 6.6h14v12L16 22l-7-3.4z" fill="${c}"/>` +
      `<path d="M10.8 12.6h10.4v2.2H10.8z" fill="${D}"/><path d="M16 8.2v12.2" stroke="${a}" stroke-width="1.7"/>`,
    grail: (c) =>
      `<path d="M11.6 1.8h8.8l-2.2 4.8h-4.4z" fill="#eab308"/>` +
      `<path d="M9 6.6h14v12L16 22l-7-3.4z" fill="${c}"/>` +
      `<path d="M10.8 12.6h10.4v2.2H10.8z" fill="${D}"/><path d="M11 8.8h10" stroke="#eab308" stroke-width="1.7"/>`,
    // Flamboyant Imperial feathered Cavalier Hat
    cavalier: (c,a) =>
      `<path d="M19.8 6.8c3.8-3.4 7.6-3.6 8.8-.2-1.8 2.4-4.6 3-7.6 2.6z" fill="${a}"/>` +
      `<path d="M4.4 11.6c4.2-1.6 19-1.6 23.2 0l-2.2-1.2-1.6-5H8.2L6.6 10.4z" fill="${c}"/>`,
    // Full-face Chaos Warrior Horned Iron Great-Helm!
    chaoshelm: (c,a) =>
      `<path d="M8.8 10.6 3.6 2.6l6.8 4.4zM23.2 10.6l5.2-8-6.8 4.4z" fill="#ebe0c7"/>` +
      `<path d="M8.8 7.6h14.4v10.8L16 22.2l-7.2-3.8z" fill="${c}"/>` +
      `<path d="M10.6 12.8h10.8v2.2H10.6zM15.1 14.4h1.8v5.4h-1.8z" fill="${D}"/>` +
      `<circle cx="13.2" cy="13.9" r=".95" fill="#facc15"/><circle cx="18.8" cy="13.9" r=".95" fill="#facc15"/>` +
      `<path d="M10.4 9.6h11.2" stroke="${a}" stroke-width="1.6"/>`,
    // Full-face Khorne Berzerker Tall Winged "Bunny-Ear" Helm!
    khorne: (c,a) =>
      `<path d="M9.4 12.4 4.6 1.4l5.2 1.6L12.6 8h6.8l2.8-5 5.2-1.6-4.8 11z" fill="${c}"/>` +
      `<path d="M6.8 3.2l3.8 6.6M25.2 3.2l-3.8 6.6" stroke="${a}" stroke-width="1.5" stroke-linecap="round"/>` +
      `<path d="M9.2 9.4h13.6v9.2L16 22l-6.8-3.4z" fill="${c}"/>` +
      `<path d="M10.8 13.4h10.4v2.2H10.8z" fill="${D}"/>` +
      `<circle cx="13.2" cy="14.5" r=".95" fill="#facc15"/><circle cx="18.8" cy="14.5" r=".95" fill="#facc15"/>` +
      `<path d="M12.8 9.4h6.4l-1.2 3.2h-4z" fill="${a}"/>`,
    // Heavy Imperial Bodyguard Full Visored Steel Great-Helm!
    guardhelm: (c,a) =>
      `<path d="M16 1.8c3.6.6 5.8 2.8 6.2 5.4H9.8c.4-2.6 2.6-4.8 6.2-5.4z" fill="${c}"/>` +
      `<path d="M9 7.2h14v11.2L16 22l-7-3.6z" fill="${a}"/>` +
      `<path d="M10.8 13h10.4v2.2H10.8z" fill="${D}"/><path d="M16 8.2v12" stroke="${c}" stroke-width="1.5"/>`,
    witch: (c,a) =>
      `<path d="M7 19.2c-1.2-7.8 2.6-13.2 9-13.2s10.2 5.4 9 13.2l-1.8-6c-2-1.6-12.4-1.6-14.4 0z" fill="${c}"/>` +
      `<path d="M11 10.2 13.6 6 16 9l2.4-3L21 10.2z" fill="${a}"/>`,
    assassin: (c,a) =>
      `<path d="M8.8 13.6c.2-5 3.2-7.8 7.2-7.8s7 2.8 7.2 7.8c-2.2-1.2-4.8-1.4-7.2-1.4s-5 .2-7.2 1.4z" fill="${c}"/>` +
      `<path d="M9.6 16.8c2.2 1.2 10.6 1.2 12.8 0-.6 3.4-3 5-6.4 5s-5.8-1.6-6.4-5z" fill="${c}"/>` +
      `<path d="M11 11.2h10" stroke="${a}" stroke-width="1.4"/>`,
    gnomecap: (c,a) =>
      `<path d="M8.2 12.6c.6-5.4 3.8-9.4 9.6-10-1.6 2.6-1 5.6 6.8 10-4.4-1.2-12-1.2-16.4 0z" fill="${c}"/>` +
      `<circle cx="18.4" cy="3" r="1.6" fill="${a}"/>`,
    wizhat: (c,a) =>
      `<path d="M4.8 12.2c5.4-1.6 17-1.6 22.4 0l-4.4-1.4L17 2l-6.8 8.8z" fill="${c}"/>` +
      `<path d="M16 6.6l.8 1.6 1.6.6-1.6.6-.8 1.6-.8-1.6-1.6-.6 1.6-.6z" fill="${a}"/>`,
    cdhat: (c,a) =>
      `<path d="M8.8 12.2 10.6 2h10.8l1.8 10.2z" fill="${c}"/>` +
      `<path d="M10 5.4h12M9.4 8.8h13.2" stroke="${a}" stroke-width="1.5"/>` +
      `<path d="M9.4 10.8c-2.8-.2-4.6-2.2-4.4-4.8 1 1.8 2.4 2.6 4.6 2.8zM22.6 10.8c2.8-.2 4.6-2.2 4.4-4.8-1 1.8-2.4 2.6-4.6 2.8z" fill="${a}"/>`,
    cdflame: (c,a) =>
      `<path d="M16 .8c2.4 1.8 3.2 4 2.2 5.8 1-.6 1.8-1.4 2.2-2.6 1.4 1.6 1.4 4.2-.6 5.6h-7.6c-2-1.4-2-4-.6-5.6.4 1.2 1.2 2 2.2 2.6-1-1.8-.2-4 2.2-5.8z" fill="#f97316"/>` +
      `<path d="M9.2 12.4 10.8 7.2h10.4l1.6 5.2z" fill="${c}"/><path d="M10 9.8h12" stroke="${a}" stroke-width="1.45"/>`,
    viking: (c,a) =>
      `<path d="M8.8 11C5.2 10.2 3.6 7.4 4.2 3.6c1.2 2.6 3 3.8 5.2 4zM23.2 11c3.6-.8 5.2-3.6 4.6-7.4-1.2 2.6-3 3.8-5.2 4z" fill="#f1ead8"/>` +
      `<path d="M8.6 13.4c.4-4.8 3.4-7.2 7.4-7.2s7 2.4 7.4 7.2c-2.4-1.2-5-1.6-7.4-1.6s-5 .4-7.4 1.6z" fill="${c}"/>` +
      `<path d="M16 6.2v6.2" stroke="${a}" stroke-width="1.6"/>`,
    valkyrie: (c,a) =>
      `<path d="M9 11.2 2.4 3.6l7.4 3zM23 11.2l6.6-7.6-7.4 3z" fill="#f8fafc"/>` +
      `<path d="M8.8 13.2c.4-4.6 3.4-7 7.2-7s6.8 2.4 7.2 7c-2.4-1.2-4.8-1.6-7.2-1.6s-4.8.4-7.2 1.6z" fill="${c}"/>` +
      `<path d="M14.7 6.4h2.6v5.2h-2.6z" fill="${a}"/>`,
    eagle: (c,a) =>
      `<path d="M7.8 12.2 4.2 4.6l5 3.8 3.2-6 3.6 4.8 3.6-4.8 3.2 6 5-3.8-3.6 7.6c-2.6-1.2-13.8-1.2-16.4 0z" fill="${a}"/>` +
      `<path d="M9 11.4h14v2H9z" fill="${c}"/>`,
    python: (c,a) =>
      `<path d="M8.2 13.2c.4-5.2 3.6-8 7.8-8s7.4 2.8 7.8 8c-2.4-1.4-4.8-2-7.8-2s-5.4.6-7.8 2z" fill="${c}"/>` +
      `<path d="M16 3.4l2.8 4L16 9.8l-2.8-2.4z" fill="${a}"/>`,
    piranha: (c,a) =>
      `<path d="M16 1.8c3.4 2 5 5.2 4.4 9.6-1.4-.6-2.8-.8-4.4-.8s-3 .2-4.4.8C11 7 12.6 3.8 16 1.8z" fill="${a}"/>` +
      `<path d="M9 11.4h14v2H9z" fill="${c}"/>`,
    jaguar: (c,a) =>
      `<path d="M8.4 11.8 6.8 5.6l4.4 2.6h9.6l4.4-2.6-1.6 6.2c-2.6-1.2-12.6-1.2-15.2 0z" fill="${c}"/>` +
      `<circle cx="12.4" cy="9.4" r="1.1" fill="${a}"/><circle cx="16" cy="8.6" r="1.2" fill="${a}"/><circle cx="19.6" cy="9.4" r="1.1" fill="${a}"/>`,
    // High Elf Tall Conical Ulthuan Helm
    hehelm: (c,a) =>
      `<path d="M9.4 13.4 16 2l6.6 11.4c-2.2-1.2-11-1.2-13.2 0z" fill="${c}"/>` +
      `<path d="M16 3.6v8.2" stroke="${a}" stroke-width="1.8"/>`,
    phoenix: (c,a) =>
      `<path d="M16 1 21 8.6l4-4.2-1.2 8.4c-2.2-1.2-13.4-1.2-15.6 0L7 4.4l4 4.2z" fill="${c}"/>` +
      `<path d="M16 3.6v7" stroke="${a}" stroke-width="1.6"/>`,
    dragon: (c,a) =>
      `<path d="M8.8 12.4 3.8 3.8 10.2 8 16 1.8 21.8 8l6.4-4.2-5 8.6c-2.2-1.2-12.2-1.2-14.4 0z" fill="${c}"/>` +
      `<path d="M14.5 6.4h3v4.8h-3z" fill="${a}"/>`,
    lion: () =>
      `<path d="M7 15.2c-.8-5.6 3-9.6 9-9.6s9.8 4 9 9.6l-1.8-3.4c-2-1.4-12.4-1.4-14.4 0z" fill="#e7dfd0"/>` +
      `<circle cx="11" cy="7" r="2" fill="#e7dfd0"/><circle cx="21" cy="7" r="2" fill="#e7dfd0"/>` +
      `<circle cx="11" cy="7" r=".95" fill="#94a3b8"/><circle cx="21" cy="7" r=".95" fill="#94a3b8"/>` +
      `<path d="M6.4 22l3 5.2 3.2-2.2L16 27.6l3.4-2.6 3.2 2.2 3-5.2" fill="none" stroke="#e7dfd0" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`,
    crown: (c) =>
      `<path d="M9.4 10.8 8 4.4l4.2 3.2L16 3l3.8 4.6L24 4.4l-1.4 6.4z" fill="${c}"/>`,
    nemes: (c,a) =>
      `<path d="M5.8 21.6 8 7.2c2.4-2.2 13.6-2.2 16 0l2.2 14.4-3.8-.6-.8-8.8H10.4l-.8 8.8z" fill="${c}"/>` +
      `<path d="M8.8 9.2h14.4M8.2 12.8h15.6" stroke="${a}" stroke-width="1.5"/>`,
    collar: (c) =>
      `<path d="M7.4 24.4 3.8 13.2l5.4 3.4zM24.6 24.4l3.6-11.2-5.4 3.4z" fill="${c}"/>`
  };

  // Crisp single-silhouette Role Props
  const PROP = {
    none: () => '',
    ball: () =>
      `<g transform="translate(23.6 24.2) rotate(-32)"><ellipse cx="0" cy="0" rx="5.2" ry="3.2" fill="#b45309" ${CUT}/><path d="M-2.2 0h4.4M-1-1.1v2.2M1-1.1v2.2" stroke="#fff" stroke-width="1.1" stroke-linecap="round"/></g>`,
    wing: (a) =>
      `<path d="M19.8 24.8c2.8-3.2 6.8-4 9.8-3-1.2 1.8-2.6 2.8-4.4 3.2 1.6.4 2.8 1.2 3.2 2.4-2.8 1-6.4.4-8.6-1.6z" fill="${a||'#facc15'}" ${CUT}/>`,
    spike: (a) =>
      `<path d="M20.8 21.8 29.8 19l-4.2 6 4.2 2.8-8-.6z" fill="${a||'#cbd5e1'}" ${CUT}/>`,
    shield: (a) =>
      `<path d="M21 19.2h8.2v5.2c0 3-2 5-4.1 5.8-2.1-.8-4.1-2.8-4.1-5.8z" fill="${a||'#94a3b8'}" ${CUT}/><path d="M25.1 21v7" stroke="${D}" stroke-width="1.3"/>`,
    dagger: () =>
      `<path d="M30.2 14.6c-4.8 1.4-7.4 4.6-8.2 8.6l2.8 1.4c.8-3 2.8-6.4 5.4-10z" fill="#e2e8f0" ${CUT}/>`,
    daggers: () =>
      `<path d="M30 14.8c-4.4 1.6-7 4.6-7.8 8.4l2.6 1.2c.8-2.8 2.8-6.2 5.2-9.6zM2 14.8c4.4 1.6 7 4.6 7.8 8.4l-2.6 1.2c-.8-2.8-2.8-6.2-5.2-9.6z" fill="#e2e8f0" ${CUT}/>`,
    star: () =>
      `<path d="M25.2 16.8l1.3 3.1 3.1 1.3-3.1 1.3-1.3 3.1-1.3-3.1-3.1-1.3 3.1-1.3z" fill="#facc15" ${CUT}/>`,
    crook: () =>
      `<path d="M25.4 29.6V17.4c0-2.2 1.6-3.4 3.2-2.8 1.2.4 1.6 1.8 1 2.8" fill="none" stroke="#d97706" stroke-width="2.2" stroke-linecap="round"/>`,
    flame: () =>
      `<path d="M25.8 15.6c2.8 3.2 4.4 6.4 2.4 9.8-1 1.8-2.8 2.4-4.4 1.8-2-.6-2.8-3-2.2-5.4.6 1.2 1.4 1.6 2 1.4-.6-2.4.4-5.4 2.2-7.6z" fill="#f97316" ${CUT}/>`,
    claw: () =>
      `<path d="M21 19.8 29.8 16.8M21.4 23.2l8-2M21.8 26.4l6.8-1" stroke="#f43f5e" stroke-width="1.95" stroke-linecap="round"/>`
  };

  /* ---------- 48 Simplified Full-Canvas Iconic Sculpts (prominent feature first!) ---------- */
  const SCULPT = {
    // FANATIC: clean cyclone whirlwind swooshes + taut steel chain + HUGE spiked wrecking ball!
    'Fanatic': () =>
      `<path d="M2 23.2C5.2 29 17.4 30.2 28.6 24.8" fill="none" stroke="#60a5fa" stroke-width="2.3" stroke-linecap="round"/>` +
      `<path d="M3.6 9.4C8.4 4.2 19.4 3.4 27 7.6" fill="none" stroke="#93c5fd" stroke-width="2" stroke-linecap="round"/>` +
      `<g transform="rotate(-11 10.4 16)">` +
      `<path d="M10.4 4.6C6.2 8 4.2 14.4 4.8 22.2l6.6 2 5.4-2.2c.2-6.4-1.4-12.8-6.4-17.4z" fill="#4f46e5"/>` +
      `<path d="M6.6 15c1.4-2.4 5.4-2.4 6.8 0-1.6 1.8-5.2 1.8-6.8 0z" fill="${D}"/>` +
      `<circle cx="8.8" cy="14.7" r="1" fill="#facc15"/><circle cx="11.4" cy="14.7" r="1" fill="#facc15"/>` +
      `</g>` +
      `<path d="M14 18.2 21.8 14.4" stroke="#e2e8f0" stroke-width="2.2" stroke-dasharray="2.6 1.6" stroke-linecap="round"/>` +
      `<path d="M24 6v3.2M24 19.6v3.2M16.6 14.4h3.2M28.2 14.4h3.2M18.6 9l2.4 2.4M27 17.4l2.4 2.4M29.4 9 27 11.4M21 17.4 18.6 19.8" stroke="#cbd5e1" stroke-width="2" stroke-linecap="round"/>` +
      `<circle cx="24" cy="14.4" r="5.4" fill="#475569"/>` +
      `<circle cx="22.4" cy="12.6" r="1.4" fill="#e2e8f0"/>`,

    // LOONEY: unmistakable roaring chainsaw + crimson engine + minimal goggled goblin!
    'Looney': () =>
      `<path d="M5 10.6 1.2 8.4l3.6 4.4zM15.8 10.6l3.8-2.2-3.6 4.4z" fill="#6ea336"/>` +
      `<circle cx="10.4" cy="11.4" r="5.1" fill="#6ea336"/>` +
      `<circle cx="8.4" cy="10.8" r="1.85" fill="#38bdf8"/><circle cx="12.4" cy="10.8" r="1.85" fill="#38bdf8"/>` +
      `<rect x="4.4" y="19.2" width="10" height="8" rx="1.8" fill="#dc2626"/>` +
      `<path d="M6.6 22.4h5.6" stroke="#facc15" stroke-width="1.6" stroke-linecap="round"/>` +
      `<path d="M13.6 20.6 28.4 9.2c1.6-1 3 .7 1.8 2.5L15 26.4z" fill="#e2e8f0" ${CUT}/>` +
      `<path d="M17 17.6l.8-2.2M20.8 14.8l.8-2.2M24.6 12l.8-2.2" stroke="#94a3b8" stroke-width="1.5" stroke-linecap="round"/>` +
      `<path d="M27.4 5l1.3 2.5 2.5-1-1.4 2.3 2.2 1.4-2.6.4" fill="none" stroke="#facc15" stroke-width="1.7" stroke-linecap="round"/>`,

    // BOMMA: giant round iron bomb with sparkling fuse + peeking goblin!
    'Bomma': () =>
      `<circle cx="15.8" cy="10.6" r="7.5" fill="#334155"/>` +
      `<path d="M11.6 7.8a4.6 4.6 0 0 1 5-1.8" fill="none" stroke="#94a3b8" stroke-width="1.8" stroke-linecap="round"/>` +
      `<rect x="14" y="1.6" width="3.6" height="2.4" rx=".6" fill="#64748b"/>` +
      `<path d="M17.6 2.6c3.2-1 5.6 0 7.4 2.2" fill="none" stroke="#d4a373" stroke-width="1.8" stroke-linecap="round"/>` +
      `<path d="M25.6 5.4 27 1.8l.7 3.2 3-.2-2.2 2 1.8 2.4-3-1-1.4 2.4-.2-3z" fill="#f97316"/><circle cx="26" cy="5.6" r="1.6" fill="#fef08a"/>` +
      `<path d="M9.6 23.2 4 20.6l5 5zM22 23.2l5.6-2.6-5 5z" fill="#6ea336"/>` +
      `<ellipse cx="15.8" cy="24.4" rx="5.8" ry="5" fill="#6ea336" ${CUT}/>` +
      `${eyeAng(23.8,2.4,'#ef4444')}`,

    // DOOM DIVER: sweeping bat-wing leather glider + aviator goggles!
    'Doom Diver': () =>
      `<path d="M1 10.6C6.4 6 11.2 7.8 16 12c4.8-4.2 9.6-6 15-1.4l-4 14c-3.2-2.2-6.8-2.6-11 0-4.2-2.6-7.8-2.2-11 0z" fill="#b45309"/>` +
      `<path d="M16 12 6.2 22.8M16 12l9.8 10.8M16 12v12" stroke="${D}" stroke-width="1.4"/>` +
      `<circle cx="16" cy="14.2" r="5.4" fill="#6ea336" ${CUT}/>` +
      `<path d="M10.8 11.8c.6-3 2.6-4.4 5.2-4.4s4.6 1.4 5.2 4.4z" fill="#78350f"/>` +
      `<circle cx="13.4" cy="13.4" r="2.2" fill="#38bdf8"/><circle cx="18.6" cy="13.4" r="2.2" fill="#38bdf8"/>`,

    // POGOER: clean coiled pogo stick + helmeted goblin!
    'Pogoer': () =>
      `<path d="M16 12.6v17M9.8 16.8h12.4" stroke="#eab308" stroke-width="2.5" stroke-linecap="round"/>` +
      `<path d="M12.8 22.4l6.4 1.5-6.4 1.6 6.4 1.5" fill="none" stroke="#f8fafc" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M10 9.4 4 6.8l5.2 5.2zM22 9.4l6-2.6-5.2 5.2z" fill="#6ea336"/>` +
      `<circle cx="16" cy="10.2" r="5.6" fill="#6ea336" ${CUT}/>` +
      `<path d="M10.4 8.6c.6-3.4 2.8-5.2 5.6-5.2s5 1.8 5.6 5.2c-2-.9-9.2-.9-11.2 0z" fill="#ca8a04"/>` +
      `${eyeAng(10.2,2.3,'#ef4444')}`,

    // 'OOLIGAN: mohawk punk goblin + blasting brass megaphone!
    "'Ooligan": () =>
      `<path d="M13.6 1.8 15.6 8 18.4 2.6l-1 6h-4.2z" fill="#ef4444"/>` +
      `<path d="M8.6 12.8 2.4 10.2l5.4 5.4zM21.8 12.8l5.2-2.2-4.4 5z" fill="#6ea336"/>` +
      `<circle cx="15.2" cy="13.4" r="5.8" fill="#6ea336"/>` +
      `${eyeAng(13,2.4,'#ef4444')}` +
      `<path d="M7.6 30c.6-5.8 3.2-8.4 7.6-8.4s7 2.6 7.6 8.4z" fill="#991b1b"/>` +
      `<path d="M17.2 20.6 28.6 13.8v12l-11.4-2.8z" fill="#eab308" ${CUT}/>` +
      `<path d="M29.6 16l1.8-1M29.8 19.8h2M29.6 23.6l1.8 1" stroke="#facc15" stroke-width="1.7" stroke-linecap="round"/>`,

    // CAVE SQUIG: giant bouncing red toothy jaw-ball!
    'Cave Squig': () =>
      `<path d="M10.4 24.4l-2 5h4l1.2-3.8M21.6 24.4l2 5h-4l-1.2-3.8" fill="#991b1b"/>` +
      `<path d="M12 5.2 13.8 2l2.2 2.8L18.2 2 20 5.2" fill="#facc15"/>` +
      `<circle cx="16" cy="14.8" r="10.4" fill="#dc2626"/>` +
      `${eyeAng(9.6,3.4,'#facc15')}` +
      `<path d="M7.4 14.4c5.2 1.8 12 1.8 17.2 0-.4 6-3.8 9.4-8.6 9.4s-8.2-3.4-8.6-9.4z" fill="${D}"/>` +
      `<path d="M9.4 15l1.6 3.6 1.6-3.2M14.4 15.6l1.6 3.8 1.6-3.8M19.4 15.2l1.6 3.2 1.6-3.6M11.6 23.2l1.3-2.6 1.3 2.6M17.8 23.2l1.3-2.6 1.3 2.6" fill="#fff"/>`,

    // SQUIG HOPPER: bounding red Cave Squig + pointed Night Goblin hood on top!
    'Squig Hopper': () =>
      `<path d="M10 26.8l-2 3.2h3.6M22 26.8l2 3.2h-3.6" fill="#991b1b"/>` +
      `<circle cx="16" cy="19.8" r="8.2" fill="#dc2626"/>` +
      `<path d="M9.4 20c4 1.4 9.2 1.4 13.2 0-.4 4.2-3 6.6-6.6 6.6s-6.2-2.4-6.6-6.6z" fill="${D}"/>` +
      `<path d="M11 20.4l1.3 2.6 1.3-2.4M14.7 20.8l1.3 2.8 1.3-2.8M18.4 20.6l1.3 2.4 1.3-2.6" fill="#fff"/>` +
      `<circle cx="13" cy="16.6" r="1.2" fill="#facc15"/><circle cx="19" cy="16.6" r="1.2" fill="#facc15"/>` +
      `<path d="M16 1.4 9.6 13h12.8z" fill="#4338ca" ${CUT}/>` +
      `<path d="M12.4 11.4c1.2-1.8 6-1.8 7.2 0-1.6 1.2-5.6 1.2-7.2 0z" fill="${D}"/>` +
      `<circle cx="14.4" cy="10.4" r=".95" fill="#facc15"/><circle cx="17.6" cy="10.4" r=".95" fill="#facc15"/>`,

    // SQUIG HERDER: Night Goblin hood + tall 3-pronged gold squig-prodder!
    'Squig Herder': () =>
      `<path d="M4.8 30c1-6.2 3.8-8.8 8.6-8.8s7.6 2.6 8.6 8.8z" fill="#312e81"/>` +
      `<path d="M13.4 2.8c-5 3.4-7.8 8.6-7.8 15 0 1.8 1 3.4 2.8 3.8h10c1.8-.4 2.8-2 2.8-3.8 0-6.4-2.8-11.6-7.8-15z" fill="#3b4368"/>` +
      `<path d="M8.4 17.6c.5-3.6 2.4-5.4 5-5.4s4.5 1.8 5 5.4c-1.6 1.8-8.4 1.8-10 0z" fill="${D}"/>` +
      `<path d="M10.2 14.8l2.2.9M16.6 14.8l-2.2.9" stroke="#facc15" stroke-width="1.6" stroke-linecap="round"/>` +
      `<path d="M23.6 29.8 26.8 6.4M23.4 11.6l.8-5.4M29.4 11.8l-.4-5.4M23.2 11.6h6.4" fill="none" stroke="#eab308" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,

    // SQUIG WRANGLER: Night Goblin hood + heavy chain & glowing orange snare loop!
    'Squig Wrangler': () =>
      `<path d="M4.8 30c1-6.2 3.8-8.8 8.6-8.8s7.6 2.6 8.6 8.8z" fill="#312e81"/>` +
      `<path d="M13.4 2.8c-5 3.4-7.8 8.6-7.8 15 0 1.8 1 3.4 2.8 3.8h10c1.8-.4 2.8-2 2.8-3.8 0-6.4-2.8-11.6-7.8-15z" fill="#4338ca"/>` +
      `<path d="M8.4 17.6c.5-3.6 2.4-5.4 5-5.4s4.5 1.8 5 5.4c-1.6 1.8-8.4 1.8-10 0z" fill="${D}"/>` +
      `<path d="M10.2 14.8l2.2.9M16.6 14.8l-2.2.9" stroke="#f97316" stroke-width="1.6" stroke-linecap="round"/>` +
      `<path d="M19.8 23.2c4.8-1.4 8.6-5.2 8.8-10.2" fill="none" stroke="#cbd5e1" stroke-width="2" stroke-dasharray="2.4 1.4" stroke-linecap="round"/>` +
      `<circle cx="26.2" cy="9.6" r="3.6" fill="none" stroke="#f97316" stroke-width="2"/>`,

    // FUN HOPPA: tiny wide-eared Snotling bouncing on a bright spring!
    'Fun Hoppa': () =>
      `<path d="M16 14v15.6M10.8 17.2h10.4" stroke="#facc15" stroke-width="2.3" stroke-linecap="round"/>` +
      `<path d="M13 22.8l6 1.5-6 1.6 6 1.5" fill="none" stroke="#f8fafc" stroke-width="1.6" stroke-linecap="round"/>` +
      `<path d="M10.4 9.4 4.4 6.6l5.2 5zM21.6 9.4l6-2.8-5.2 5z" fill="#82b83a"/>` +
      `<circle cx="16" cy="10.2" r="5.4" fill="#82b83a"/>` +
      `${eyeAng(9.6,2.2,'#ef4444')}<path d="M13 12.6c1.6 1.4 4.4 1.4 6 0z" fill="#fff"/>`,

    // STILTY RUNNA: tiny Snotling towering on two long wooden stilts!
    'Stilty Runna': () =>
      `<path d="M11.6 16 8.8 30.2M20.4 16 23.2 30.2M8.4 22.6h4.8M18.8 22.6h4.8" stroke="#b45309" stroke-width="2.3" stroke-linecap="round"/>` +
      `<path d="M11 18.6h10l-.8-5.4h-8.4z" fill="#b45309"/>` +
      `<path d="M10.8 8.6 4.8 6l5.2 5zM21.2 8.6l6-2.6-5.2 5z" fill="#82b83a"/>` +
      `<circle cx="16" cy="9.4" r="5.2" fill="#82b83a"/>` +
      `${eyeAng(8.8,2.1,'#ef4444')}<path d="M13.2 11.6c1.6 1.2 4 1.2 5.6 0z" fill="#fff"/>`,

    // FUNGUS FLINGA: giant spotted red toadstool mushroom held aloft over tiny Snotling!
    'Fungus Flinga': () =>
      `<path d="M6.4 11.8C7.2 4.2 12.2 1.6 17.6 2c5.4.4 8.8 3.6 9.4 9.4z" fill="#dc2626"/>` +
      `<circle cx="12.6" cy="6.8" r="1.65" fill="#fff"/><circle cx="18.2" cy="5" r="1.45" fill="#fff"/><circle cx="22.4" cy="7.8" r="1.65" fill="#fff"/>` +
      `<rect x="14.4" y="11.4" width="5.4" height="6.2" rx="1.4" fill="#f5efe2"/>` +
      `<path d="M9.8 23.2 4 20.6l5 5zM20.2 23.2l5.8-2.6-5 5z" fill="#82b83a"/>` +
      `<circle cx="15" cy="24.2" r="5.2" fill="#82b83a" ${CUT}/>` +
      `${eyeAng(23.6,2.2,'#ef4444')}`,

    // PUMP WAGON: clean geometric battle-cart with iron spikes, big wheels & tiny driver!
    'Pump Wagon': () =>
      `<path d="M5.4 11h21.2l-2 10.6H7.4z" fill="#92400e"/>` +
      `<path d="M10.8 11v10.6M16 11v10.6M21.2 11v10.6M5 15.6h22" stroke="${D}" stroke-width="1.35"/>` +
      `<path d="M1.8 14.2 5.8 12.2v5L1.8 16zM30.2 14.2 26.2 12.2v5l4-1.2z" fill="#e2e8f0"/>` +
      `<path d="M11.6 7.8 7.6 5.8l3.4 3.6zM20.4 7.8 24.4 5.8l-3.4 3.6z" fill="#82b83a"/>` +
      `<circle cx="16" cy="7.8" r="4.2" fill="#82b83a"/>` +
      `<circle cx="14.5" cy="7.4" r=".9" fill="#ef4444"/><circle cx="17.5" cy="7.4" r=".9" fill="#ef4444"/>` +
      `<circle cx="8.8" cy="24.6" r="5" fill="#64748b" ${CUT}/><circle cx="23.2" cy="24.6" r="5" fill="#64748b" ${CUT}/>` +
      `<circle cx="8.8" cy="24.6" r="1.8" fill="#eab308"/><circle cx="23.2" cy="24.6" r="1.8" fill="#eab308"/>`,

    // DEATHROLLER: clean heavy Dwarven steamroller + puffing stack + spiked roller drum!
    'Deathroller': () =>
      `<circle cx="25.2" cy="2.6" r="2.2" fill="#cbd5e1" opacity=".8"/><circle cx="28" cy="4.2" r="1.4" fill="#94a3b8" opacity=".6"/>` +
      `<rect x="21.2" y="4.2" width="3.8" height="7.4" rx=".8" fill="#64748b"/>` +
      `<rect x="6" y="10.4" width="19.6" height="9" rx="2" fill="#c25e0c"/>` +
      `<circle cx="14.2" cy="9.4" r="3.8" fill="#efc29b"/><path d="M10.4 8.6c.6-2.4 2-3.4 3.8-3.4s3.2 1 3.8 3.4z" fill="#2563eb"/>` +
      `<path d="M10.8 11.4c1 2.8 5.8 2.8 6.8 0z" fill="#7c2d12"/>` +
      `<rect x="3" y="19.6" width="26" height="9.2" rx="4.2" fill="#94a3b8" ${CUT}/>` +
      `<path d="M7.6 19.8v8.8M12.4 19.8v8.8M17.2 19.8v8.8M22 19.8v8.8" stroke="${D}" stroke-width="1.4"/>` +
      `<path d="M27.6 21.4 31 24.2 27.6 27zM4.4 21.4 1 24.2 4.4 27z" fill="#e2e8f0"/>`,

    // BULL CENTAUR: bold larger silhouette — armored charging bull body + tall-hatted Chaos Dwarf!
    'Bull Centaur': () =>
      `<path d="M3.2 21c1.4-3.2 5.4-4.4 13-4.4h6c3.8 0 6.6 2 7.2 5.4L28 25.8H5.4z" fill="#6b2e1e"/>` +
      `<path d="M5.6 25 3.4 30.4H7l1.6-4.6M12 25l-1 5.4h3.4l.8-4.8M20.6 25l1.6 5.4h3.4l-1.4-5M25.4 24.6l2.4 5.8h3l-2.2-5.8" fill="#451c13"/>` +
      `<path d="M11 17.8h11.6v5H11z" fill="#991b1b"/><path d="M12.6 20.4h8.4" stroke="#eab308" stroke-width="1.6"/>` +
      `<path d="M5.2 8.2C1.4 7.2.4 4.4 1.8 1.6c1.2 2.2 3 3 5.2 3.2zM17.2 8.2c3.8-1 4.8-3.8 3.4-6.6-1.2 2.2-3 3-5.2 3.2z" fill="#f1ead8"/>` +
      `<path d="M6.4 11.8c0-3.4 2.2-5.2 4.8-5.2s4.8 1.8 4.8 5.2v2.8H6.4z" fill="#c99778"/>` +
      `<path d="M6.6 9 7.8 2.8h6.8L15.8 9z" fill="#991b1b"/><path d="M7.2 6h8" stroke="#eab308" stroke-width="1.4"/>` +
      `<path d="M6.4 13.6c.2 4.4 2.2 7.2 4.8 7.2s4.6-2.8 4.8-7.2z" fill="#1e1b1b"/>` +
      `<path d="M9.4 15.6v3.8M11.2 15.8v4.2M13 15.6v3.8" stroke="#eab308" stroke-width="1.25" stroke-linecap="round"/>` +
      `<circle cx="9.4" cy="11.4" r=".95" fill="#ff6b2b"/><circle cx="13" cy="11.4" r=".95" fill="#ff6b2b"/>`,

    // BLACK ORC: iconic full dark-iron horned skull-plate & jaw-guard (matches approved Black Orc emblem!)
    'Black Orc': () =>
      `<path d="M2.8 30c.8-6.4 5-8.8 13.2-8.8s12.4 2.4 13.2 8.8z" fill="#30343d"/>` +
      `<path d="M3.2 25.4c.8-3.2 3-4.8 6.4-4.8l1 5.2zM28.8 25.4c-.8-3.2-3-4.8-6.4-4.8l-1 5.2z" fill="#94a3b8"/>` +
      `<path d="M8.8 11.8 2.6 7.8l5.6 6.2zM23.2 11.8l6.2-4-5.6 6.2z" fill="#46782c"/>` +
      `<path d="M8.6 10.6 5 3.6l6.4 4.2zM23.4 10.6 27 3.6l-6.4 4.2z" fill="#cbd5e1"/>` +
      `<path d="M7.6 13.2c0-4.6 3.6-7.2 8.4-7.2s8.4 2.6 8.4 7.2l-1.4 7.8-7 2-7-2z" fill="#46782c"/>` +
      `<path d="M7.8 12.6c.4-4.4 3.6-6.8 8.2-6.8s7.8 2.4 8.2 6.8c-2.4-1.2-14-1.2-16.4 0z" fill="#475569"/>` +
      `${eyeGlow(13.6,3,'#ff5938')}` +
      `<path d="M9.4 17.6h13.2l-1.4 4.8H10.8z" fill="#94a3b8"/>` +
      `<path d="M10.8 18.2 9.2 13.8l3.2 3.6zM21.2 18.2l1.6-4.4-3.2 3.6z" fill="#f8f4e6"/>`,

    // OGRE: clean massive jaw + tusks + bold iron belly gutplate!
    'Ogre': () =>
      `<path d="M2.2 30.2c.8-8.4 5.4-11.8 13.8-11.8s13 3.4 13.8 11.8z" fill="#6b4a35"/>` +
      `<circle cx="16" cy="26.4" r="5" fill="#94a3b8"/>` +
      `<path d="M7.4 12.8c0-4.8 3.8-7.4 8.6-7.4s8.6 2.6 8.6 7.4l-1.2 7-7.4 1.6-7.4-1.6z" fill="#d9a679"/>` +
      `${eyeAng(12,3.2,D)}` +
      `<path d="M10.8 16.8h10.4" stroke="${D}" stroke-width="1.5" stroke-linecap="round"/>` +
      `<path d="M11.6 17l1.2-3 1.2 3M18 17l1.2-3 1.2 3" fill="#f8f4e6"/>`,

    // OGRE BLOCKER: iron-helmed Ogre + gold belly gutplate!
    'Ogre Blocker': () =>
      `<path d="M2.2 30.2c.8-8.4 5.4-11.8 13.8-11.8s13 3.4 13.8 11.8z" fill="#8a4f24"/>` +
      `<circle cx="16" cy="26.4" r="5" fill="#eab308"/>` +
      `<path d="M7.4 12.8c0-4.8 3.8-7.4 8.6-7.4s8.6 2.6 8.6 7.4l-1.2 7-7.4 1.6-7.4-1.6z" fill="#d9a679"/>` +
      `<path d="M7.4 11.2c.4-4.4 3.6-6.8 8.6-6.8s8.2 2.4 8.6 6.8c-2.2-1.4-15-1.4-17.2 0z" fill="#475569"/>` +
      `<path d="M16 2.4v7" stroke="#eab308" stroke-width="1.9"/>` +
      `${eyeAng(12.6,3.2,D)}` +
      `<path d="M10.8 17.2h10.4" stroke="${D}" stroke-width="1.5" stroke-linecap="round"/>` +
      `<path d="M11.6 17.4l1.2-2.8 1.2 2.8M18 17.4l1.2-2.8 1.2 2.8" fill="#f8f4e6"/>`,

    // OGRE RUNT PUNTER: UNMISTAKABLE giant spiked steel boot punting a wide-eared flying Gnoblar!
    'Ogre Runt Punter': () =>
      // Sturdy Ogre shin + chunky laced iron-toed punting boot swinging up-right!
      `<path d="M2.8 13.6 9.8 11.4l3.6 9.2-7 2.4z" fill="#8a4f24"/>` +
      `<path d="M5.4 20.6l7.8-2.6 5.6-2c2.2-.8 4.4.6 4.4 3 0 1.8-1.1 3.2-3 3.9L9.4 26.8c-1.8.6-3.4-.3-4-2z" fill="#64748b"/>` +
      `<path d="M17.2 16.4l1.6-.6c2.2-.8 4.4.6 4.4 3 0 1.8-1.1 3.2-3 3.9l-1.4.5z" fill="#cbd5e1"/>` +
      `<path d="M22.8 17.6 26.2 16l-1.4 3.4M12.4 25.8l.8 2.4 1.6-3.2M17 24.2l.8 2.4 1.6-3.2" fill="#cbd5e1"/>` +
      // Crisp kick arc + terrified airborne wide-eared Gnoblar!
      `<path d="M19.2 14.2c1.4-2.8 2.8-4.8 4.6-6.2" fill="none" stroke="#facc15" stroke-width="2" stroke-dasharray="2.6 1.7" stroke-linecap="round"/>` +
      `<path d="M21 6.4 16.4 4.2l4.2 4.2zM28.6 6.4l3-2.2-2.8 4.2z" fill="#7e9668"/>` +
      `<circle cx="24.8" cy="7.2" r="4.2" fill="#7e9668"/>` +
      `<circle cx="23.4" cy="6.4" r="1.05" fill="#fff"/><circle cx="26.2" cy="6.4" r="1.05" fill="#fff"/>` +
      `<circle cx="24.8" cy="9.2" r="1.2" fill="${D}"/>`,

    // TROLL: huge hunched warty teal-green monster with oversized bulbous nose & fangs!
    'Troll': () =>
      `<path d="M2 30.2c1-8.6 5.8-12.2 14-12.2s13 3.6 14 12.2z" fill="#3f6657"/>` +
      `<path d="M8 12.2 2 10.6l5.6 4.8zM24 12.2l6-1.6-5.6 4.8z" fill="#5a9481"/>` +
      `<path d="M7.6 13.6c0-4.8 3.6-7.8 8.4-7.8s8.4 3 8.4 7.8l-1.4 7.4-7 1.8-7-1.8z" fill="#5a9481"/>` +
      `${eyeGlow(12,3.1,'#facc15')}` +
      `<path d="M14 12.4c-1.5 2.8-1 5 2 5.2 3-.2 3.5-2.4 2-5.2z" fill="#78b8a2"/>` +
      `<path d="M10.4 19h11.2" stroke="${D}" stroke-width="1.5"/>` +
      `<path d="M11.6 19l1-2.6 1.4 2.6M18 19l1.4-2.6 1 2.6" fill="#f8f4e6"/>`,

    // TRAINED TROLL: Troll wearing heavy bolted iron brow-band & training collar!
    'Trained Troll': () =>
      `<path d="M2 30.2c1-8.6 5.8-12.2 14-12.2s13 3.6 14 12.2z" fill="#3b4d3e"/>` +
      `<rect x="8.6" y="21.8" width="14.8" height="3.6" rx="1" fill="#64748b"/>` +
      `<circle cx="11.4" cy="23.6" r=".95" fill="#f8fafc"/><circle cx="16" cy="23.6" r=".95" fill="#f8fafc"/><circle cx="20.6" cy="23.6" r=".95" fill="#f8fafc"/>` +
      `<path d="M8 12.2 2 10.6l5.6 4.8zM24 12.2l6-1.6-5.6 4.8z" fill="#5f9482"/>` +
      `<path d="M7.6 13.6c0-4.8 3.6-7.8 8.4-7.8s8.4 3 8.4 7.8l-1.4 7.4-7 1.8-7-1.8z" fill="#5f9482"/>` +
      `<rect x="8.4" y="9.4" width="15.2" height="2.4" rx=".8" fill="#475569"/>` +
      `${eyeGlow(12.8,3.1,'#facc15')}` +
      `<path d="M14 13.2c-1.5 2.6-1 4.6 2 4.8 3-.2 3.5-2.2 2-4.8z" fill="#7cb39f"/>` +
      `<path d="M10.4 19.2h11.2" stroke="${D}" stroke-width="1.5"/>` +
      `<path d="M11.6 19.2l1-2.4 1.4 2.4M18 19.2l1.4-2.4 1 2.4" fill="#f8f4e6"/>`,

    // MINOTAUR: sweeping massive bull horns + furious bull snout + bold gold nose-ring!
    'Minotaur': () =>
      `<path d="M2 30.2c1-8.6 5.6-12 14-12s13 3.4 14 12z" fill="#8c2020"/>` +
      `<path d="M8.4 10.4C2.6 9.4.8 5.4 2.4 1.2c1.8 3.2 4.6 4.8 7.4 5zM23.6 10.4c5.8-1 7.6-5 6-9.2-1.8 3.2-4.6 4.8-7.4 5z" fill="#f1ead8"/>` +
      `<path d="M7.8 13.6c0-4.6 3.6-7.2 8.2-7.2s8.2 2.6 8.2 7.2l-1.6 7.4-6.6 1.8-6.6-1.8z" fill="#78472b"/>` +
      `${eyeGlow(12.2,3.2,'#ef4444')}` +
      `<ellipse cx="16" cy="18.4" rx="4.8" ry="3" fill="#a87351"/>` +
      `<circle cx="16" cy="21.4" r="2.7" fill="none" stroke="#facc15" stroke-width="2"/>`,

    // KROXIGOR: clean crocodile-jawed Aztec titan with interlocking fangs & gold temple crest!
    'Kroxigor': () =>
      `<path d="M2.2 30.2c1-8.4 5.6-11.8 13.8-11.8s12.8 3.4 13.8 11.8z" fill="#115e59"/>` +
      `<path d="M6.6 22.4h18.8l-2 4H8.6z" fill="#eab308"/>` +
      `<path d="M9.4 8.8 6 3l5.4 3L16 1.6 20.6 6 26 3l-3.4 5.8z" fill="#f59e0b"/>` +
      `<path d="M7.2 12.8c0-4.4 3.8-6.8 8.8-6.8s8.8 2.4 8.8 6.8l-2 9.4-6.8 2.4-6.8-2.4z" fill="#187a6b"/>` +
      `${eyeAng(11.4,3.4,'#facc15')}` +
      `<path d="M8.6 17.8c4.6 1.2 10.2 1.2 14.8 0" stroke="${D}" stroke-width="1.6"/>` +
      `<path d="M10 18l1.2 2.8 1.2-2.6M14.8 18.4l1.2 3 1.2-3M19.6 18.2l1.2 2.6 1.2-2.8" fill="#f8f5e8"/>`,

    // ALTERN FOREST TREEMAN: crisp geometric oak canopy + carved bark face + amber eyes!
    'Altern Forest Treeman': () =>
      `<path d="M2.6 30.2 5.8 18.4l4.2-1.8h12l4.2 1.8 3.2 11.8z" fill="#5c3c22"/>` +
      `<path d="M4.2 11.2C4.2 5.4 9 2 16 2s11.8 3.4 11.8 9.2c-3.2-1.4-7-1.8-11.8-1.8s-8.6.4-11.8 1.8z" fill="#65a30d"/>` +
      `<path d="M16 2c4.4 0 8.2 1.6 10.2 4.6-2.4 1-5 1.4-7.8 1.4C15.6 8 15 4.8 16 2z" fill="#ca8a04"/>` +
      `<path d="M8.2 10.6h15.6v9.8L16 23.8l-7.8-3.4z" fill="#7c5434"/>` +
      `${eyeGlow(14.6,3.1,'#facc15')}` +
      `<path d="M11.6 19.2c2.8-1 6-1 8.8 0" fill="none" stroke="${D}" stroke-width="1.6" stroke-linecap="round"/>` +
      `<path d="M11.6 22.4l2 4.2 2.4-2.6 2.4 2.6 2-4.2" fill="#65a30d"/>`,

    // LOREN FOREST TREEMAN: crisp emerald woodland canopy + carved bark face + emerald eyes!
    'Loren Forest Treeman': () =>
      `<path d="M2.6 30.2 5.8 18.4l4.2-1.8h12l4.2 1.8 3.2 11.8z" fill="#4d321d"/>` +
      `<path d="M4.2 11.2C4.2 5.4 9 2 16 2s11.8 3.4 11.8 9.2c-3.2-1.4-7-1.8-11.8-1.8s-8.6.4-11.8 1.8z" fill="#16a34a"/>` +
      `<path d="M16 2c4.4 0 8.2 1.6 10.2 4.6-2.4 1-5 1.4-7.8 1.4C15.6 8 15 4.8 16 2z" fill="#22c55e"/>` +
      `<path d="M8.2 10.6h15.6v9.8L16 23.8l-7.8-3.4z" fill="#66452b"/>` +
      `${eyeGlow(14.6,3.1,'#86efac')}` +
      `<path d="M11.6 19.2c2.8-1 6-1 8.8 0" fill="none" stroke="${D}" stroke-width="1.6" stroke-linecap="round"/>` +
      `<path d="M11.6 22.4l2 4.2 2.4-2.6 2.4 2.6 2-4.2" fill="#22c55e"/>`,

    // CHAMELEON SKINK: big swiveling eyes + bold curling pink sticky tongue!
    'Chameleon Skink': () =>
      `<path d="M6.4 30.2c.8-6.4 3.8-9.2 9.6-9.2s8.8 2.8 9.6 9.2z" fill="#166534"/>` +
      `<path d="M10.4 8.8 14 2.4l2.4 3.6L20 3.6l.6 5.2z" fill="#f97316"/>` +
      `<ellipse cx="15" cy="14.2" rx="7.6" ry="6.4" fill="#4ade80"/>` +
      `<circle cx="11.4" cy="12.6" r="2.7" fill="#facc15"/><circle cx="10.8" cy="12.2" r="1.2" fill="${D}"/>` +
      `<circle cx="18.6" cy="12.6" r="2.7" fill="#facc15"/><circle cx="19.3" cy="13" r="1.2" fill="${D}"/>` +
      `<path d="M17.4 17.8c4.6.4 8-.2 10-2.2 1.2-1.2.4-2.8-1-2.2-1 .4-.8 1.6.2 1.6" fill="none" stroke="#f43f5e" stroke-width="2.1" stroke-linecap="round"/>`,

    // WRAITH: clean floating spectral hood + glowing cyan eyes + towering curved scythe!
    'Wraith': () =>
      `<path d="M26.8 29.8 25.2 6.4" stroke="#94a3b8" stroke-width="2.1" stroke-linecap="round"/>` +
      `<path d="M25.6 5.4c-4.4-2.8-9-2.4-12.6 0 3.6.6 7 1.6 9.8 4.4z" fill="#99f6e4"/>` +
      `<path d="M13.4 5.4C7.6 8 4.8 13 4.8 20c0 3.2 1.6 5.8 3.6 7.4l2.2-2.8 2.8 3.6 2.8-3.6 2.2 2.8c2-1.6 3.6-4.2 3.6-7.4 0-7-2.8-12-8.6-14.6z" fill="#2c7078"/>` +
      `<path d="M8.4 16.8c.6-4 2.2-5.8 5-5.8s4.4 1.8 5 5.8c-1.6 2.4-8.4 2.4-10 0z" fill="${D}"/>` +
      `<circle cx="11.4" cy="15.2" r="1.15" fill="#5ef2e6"/><circle cx="15.4" cy="15.2" r="1.15" fill="#5ef2e6"/>`,

    // FLESH GOLEM: flat-top square stitched head + big gleaming steel neck bolts!
    'Flesh Golem': () =>
      `<path d="M2.8 30.2c.8-7.6 5-10.6 13.2-10.6s12.4 3 13.2 10.6z" fill="#463b59"/>` +
      `<rect x="3.4" y="16.8" width="5" height="3.4" rx=".9" fill="#cbd5e1"/><rect x="23.6" y="16.8" width="5" height="3.4" rx=".9" fill="#cbd5e1"/>` +
      `<rect x="8.2" y="5.6" width="15.6" height="15" rx="2" fill="#7c9a7c"/>` +
      `<path d="M9.8 9.8h12.4M13 8.4v2.8M19 8.4v2.8" stroke="${D}" stroke-width="1.3"/>` +
      `${eyeGlow(13.8,3,'#e2f564')}<path d="M12 18.2h8" stroke="${D}" stroke-width="1.5" stroke-linecap="round"/>`,

    // WEREWOLF: clean snarling wolf predator + glowing amber eyes + crisp claw slashes!
    'Werewolf': () =>
      `<path d="M4.2 30.2c.8-7.2 4.4-10.2 11.8-10.2s11 3 11.8 10.2z" fill="#4a3c5e"/>` +
      `<path d="M9.6 10.6 6.2 2.2l6.6 5.2zM22.4 10.6l3.4-8.4-6.6 5.2z" fill="#6b7280"/>` +
      `<path d="M8.4 13.8c0-4.4 3.4-7 7.6-7s7.6 2.6 7.6 7l-1.8 6.8-5.8 1.6-5.8-1.6z" fill="#6b7280"/>` +
      `${eyeGlow(12.2,2.9,'#facc15')}` +
      `<ellipse cx="16" cy="17.2" rx="4.2" ry="2.8" fill="#cbd5e1"/><path d="M14.6 15.8h2.8L16 17.6z" fill="${D}"/>` +
      `<path d="M13 18.8l1 2.2 1-2.2M17 18.8l1 2.2 1-2.2" fill="#fff"/>` +
      `<path d="M21 20.6 29.6 17.6M21.4 23.8l7.8-2M21.8 26.8l6.6-1" stroke="#cbd5e1" stroke-width="1.9" stroke-linecap="round"/>`,

    // ULFWERENER: frost-furred Norse wolf-beast with icy blue eyes & frost claws!
    'Ulfwerener': () =>
      `<path d="M3.4 30.2c.8-7.4 4.8-10.4 12.6-10.4s11.8 3 12.6 10.4z" fill="#2c5c8f"/>` +
      `<path d="M9.4 10.6 6 2.2l6.6 5.2zM22.6 10.6l3.4-8.4-6.6 5.2z" fill="#cbd5e1"/>` +
      `<path d="M8.2 13.8c0-4.4 3.6-7 7.8-7s7.8 2.6 7.8 7l-1.8 6.8-6 1.6-6-1.6z" fill="#cbd5e1"/>` +
      `${eyeGlow(12.2,3,'#38bdf8')}` +
      `<ellipse cx="16" cy="17.2" rx="4.2" ry="2.8" fill="#f8fafc"/><path d="M14.6 15.8h2.8L16 17.6z" fill="${D}"/>` +
      `<path d="M13 18.8l1 2.2 1-2.2M17 18.8l1 2.2 1-2.2" fill="#fff"/>` +
      `<path d="M21 21 29.4 18.2M21.4 24.2l7.4-1.6" stroke="#38bdf8" stroke-width="1.9" stroke-linecap="round"/>`,

    // YHETEE: shaggy snow-white frost beast with cyan ice horns & frost claws!
    'Yhetee': () =>
      `<path d="M2.6 30.2c1-7.8 5.2-11 13.4-11s12.4 3.2 13.4 11z" fill="#bae6fd"/>` +
      `<path d="M9 9.6C5.6 8.4 4.2 5.6 5.4 2.2c1.4 2.4 3.4 3.6 5.4 3.8zM23 9.6c3.4-1.2 4.8-4 3.6-7.4-1.4 2.4-3.4 3.6-5.4 3.8z" fill="#38bdf8"/>` +
      `<path d="M7.2 13.8c0-4.6 3.8-7.6 8.8-7.6s8.8 3 8.8 7.6c0 4.4-3 7.6-8.8 7.6s-8.8-3.2-8.8-7.6z" fill="#e2f1f8"/>` +
      `<ellipse cx="16" cy="14.4" rx="5.8" ry="4.6" fill="#93c5fd"/>${eyeGlow(13.2,2.6,'#ffffff')}` +
      `<path d="M13.2 17.6l.9-2.2.9 2.2M17 17.6l.9-2.2.9 2.2" fill="#fff"/>` +
      `<path d="M21.4 21.8 29.6 19M21.8 25l7.2-1.6" stroke="#38bdf8" stroke-width="1.9" stroke-linecap="round"/>`,

    // BEER BOAR: tusky wild boar + clean foaming amber beer tankard!
    'Beer Boar': () =>
      `<ellipse cx="7.4" cy="10.4" rx="2.6" ry="3.2" transform="rotate(-24 7.4 10.4)" fill="#8d5a36"/>` +
      `<ellipse cx="19.8" cy="10.4" rx="2.6" ry="3.2" transform="rotate(24 19.8 10.4)" fill="#8d5a36"/>` +
      `<ellipse cx="13.6" cy="16.8" rx="8.6" ry="7.6" fill="#9a643d"/>` +
      `${eyeAng(14.2,2.8,D)}<ellipse cx="13.6" cy="19.2" rx="4.2" ry="2.8" fill="#e0a97d"/>` +
      `<circle cx="12.2" cy="19.2" r=".9" fill="${D}"/><circle cx="15" cy="19.2" r=".9" fill="${D}"/>` +
      `<path d="M9 20.2l-2-3.2 3 1.4zM18.2 20.2l2-3.2-3 1.4z" fill="#f8f4e6"/>` +
      `<rect x="20.4" y="17.8" width="7.4" height="9.8" rx="1.2" fill="#d97706" ${CUT}/>` +
      `<path d="M27.8 19.8h2v4.8h-2" fill="none" stroke="#d97706" stroke-width="1.7"/>` +
      `<path d="M19.8 17.8c.8-2.4 3-3 4.4-1.6 1.4-1.2 3.4-.6 4.2 1.6z" fill="#fff"/>`,

    // WOODLAND FOX: clean geometric orange fox + fluffy white-tipped tail!
    'Woodland Fox': () =>
      `<path d="M20.6 26.2c4.8-.4 8.8-3.6 8.8-8.8 0-2.8-1.4-4.4-3.2-4.8-1 2.8-2.8 4.6-5.6 5.6z" fill="#ea732e"/>` +
      `<path d="M26.2 12.6c1.8.4 3.2 2 3.2 4.8-1.4-.4-2.6-1.2-3.6-2.4z" fill="#f8f5ee"/>` +
      `<path d="M8.4 11.2 5.2 3l6.6 5.2zM20.2 11.2l3.2-8.2-6.6 5.2z" fill="#ea732e"/>` +
      `<path d="M8.4 10.2 6.8 5.6l3.6 3zM20.2 10.2l1.6-4.6-3.6 3z" fill="#f8f5ee"/>` +
      `<path d="M6.8 15.2c0-4.4 3.4-6.8 7.5-6.8s7.5 2.4 7.5 6.8c0 3.8-3.4 7.8-7.5 8.2-4.1-.4-7.5-4.4-7.5-8.2z" fill="#ea732e"/>` +
      `<path d="M7.4 16.6c2.2-.4 4.6.6 6.9 2.8 2.3-2.2 4.7-3.2 6.9-2.8-.8 3.2-3.6 6.4-6.9 6.8-3.3-.4-6.1-3.6-6.9-6.8z" fill="#f8f5ee"/>` +
      `${eye(14.4,2.8,D)}<circle cx="14.3" cy="20" r="1.45" fill="${D}"/>`,

    // BLOATER: horned Nurgle iron dome helm with 3 glowing green trefoil holes + bloated belly!
    'Bloater': () =>
      `<path d="M2.2 30.2c1-8.4 5.6-11.8 13.8-11.8s12.8 3.4 13.8 11.8z" fill="#465924"/>` +
      `<ellipse cx="16" cy="25.6" rx="7.6" ry="4.4" fill="#6d8734"/>` +
      `<circle cx="13" cy="25.4" r="1.5" fill="#bef264"/><circle cx="18.6" cy="24.6" r="1.7" fill="#bef264"/>` +
      `<path d="M10.4 7.8 6.8 2.2l5.6 3.2z" fill="#d4c7a1"/>` +
      `<path d="M8.8 12.8c0-4.6 3.2-7.2 7.2-7.2s7.2 2.6 7.2 7.2l-1.2 6.4h-12z" fill="#5b6470"/>` +
      `<circle cx="16" cy="10.4" r="1.65" fill="#a3e635"/><circle cx="13.2" cy="14" r="1.65" fill="#a3e635"/><circle cx="18.8" cy="14" r="1.65" fill="#a3e635"/>`,

    // ROTSPAWN: writhing tentacled Nurgle beast with huge cyclops eye & toothed maw!
    'Rotspawn': () =>
      `<path d="M4.6 18.8c-2.8-1.6-3-5-.6-6.8M27.4 18.8c2.8-1.6 3-5 .6-6.8M7.6 8.4c-2.2-2.4-1.2-5.2 1.4-6.2M24.4 8.4c2.2-2.4 1.2-5.2-1.4-6.2M6 27c-2.4.6-3.6 2-2.4 3.2M26 27c2.4.6 3.6 2 2.4 3.2" fill="none" stroke="#6c8736" stroke-width="3.1" stroke-linecap="round"/>` +
      `<ellipse cx="16" cy="16.2" rx="9.4" ry="8.8" fill="#75943a"/>` +
      `<circle cx="16" cy="12.6" r="3.9" fill="#fef08a"/><circle cx="16" cy="12.6" r="1.7" fill="${D}"/>` +
      `<path d="M10.2 19.2c3.6 2.2 8 2.2 11.6 0-.6 3.4-2.8 5-5.8 5s-5.2-1.6-5.8-5z" fill="${D}"/>` +
      `<path d="M12 19.8l1.1 2.4 1.1-2.2M14.9 20.2l1.1 2.6 1.1-2.6M17.8 20l1.1 2.2 1.1-2.4" fill="#fff"/>`,

    // BLOODSPAWN: horned crimson Khorne daemon + big bold crab-pincer claw!
    'Bloodspawn': () =>
      `<path d="M2.6 30.2c1-7.8 5.2-11 13.4-11s12.4 3.2 13.4 11z" fill="#5c0d0d"/>` +
      `<path d="M9.4 9.8 3.2 1.4l8.4 5.4zM22.6 9.8l6.2-8.4-8.4 5.4z" fill="#eab308"/>` +
      `<path d="M7.8 13.6c0-4.6 3.6-7.4 8.2-7.4s8.2 2.8 8.2 7.4l-1.8 7-6.4 1.8-6.4-1.8z" fill="#b91c1c"/>` +
      `${eyeGlow(12.2,3.1,'#fde047')}` +
      `<path d="M11.6 17.8l1.3 2.8 1.3-2.8M17.8 17.8l1.3 2.8 1.3-2.8" fill="#fff"/>` +
      `<path d="M18.6 25.4c3.8-4.2 8-6.2 11.8-5.2-1.6 2-3.4 3.2-5.6 3.4 2 .8 3.8 2.2 4.8 4.8-4 .8-8 0-11-3z" fill="#ef4444" ${CUT}/>`,

    // VARGHEIST: wide crimson bat-wings + fanged vampire bat-fiend!
    'Vargheist': () =>
      `<path d="M1 11.6c3.6-2.8 7.2-2.4 10.8.8L8.4 24.6c-2.4-2.2-5-2.4-7.4-.8zM31 11.6c-3.6-2.8-7.2-2.4-10.8.8l3.4 12.2c2.4-2.2 5-2.4 7.4-.8z" fill="#6b122b"/>` +
      `<path d="M9.6 11 5 2.6l7.2 5.4zM22.4 11l4.6-8.4-7.2 5.4z" fill="#8f7a85"/>` +
      `<path d="M8.8 14.6c0-4.2 3.2-6.8 7.2-6.8s7.2 2.6 7.2 6.8l-1.6 6.8-5.6 1.6-5.6-1.6z" fill="#8f7a85"/>` +
      `${eyeGlow(13.2,2.8,'#ef4444')}` +
      `<path d="M12.6 18.2l1.2 3 1.2-3M17 18.2l1.2 3 1.2-3" fill="#fff"/>`,

    // RAT OGRE: snarling mutant Skaven brute + glowing green warpstone shoulder crystals!
    'Rat Ogre': () =>
      `<path d="M2.2 30.2c1-8 5.4-11.2 13.8-11.2s12.8 3.2 13.8 11.2z" fill="#5b21b6"/>` +
      `<path d="M5.4 21 1.4 11.8l6 4.6zM26.6 21l4-9.2-6 4.6z" fill="#a3e635"/>` +
      `<path d="M9.6 10 5.4 3.4l6.6 4.2zM22.4 10l4.2-6.6-6.6 4.2z" fill="#8a6f5d"/>` +
      `<path d="M7.8 13c0-4.2 3.6-6.6 8.2-6.6s8.2 2.4 8.2 6.6L16 23z" fill="#8a6f5d"/>` +
      `${eyeGlow(12,3.1,'#a3e635')}` +
      `<path d="M12.2 19l1.3 3 1.3-3M17.2 19l1.3 3 1.3-3" fill="#fff"/>`,

    // GUTTER RUNNER: hooded shadow ninja Skaven + glowing red eyes + green warp-blade!
    'Gutter Runner': () =>
      `<path d="M4.6 30.2c1-7 4.6-9.8 11.4-9.8s10.4 2.8 11.4 9.8z" fill="#4c1d95"/>` +
      `<circle cx="8.4" cy="8.8" r="3" fill="#7c6350"/><circle cx="23.6" cy="8.8" r="3" fill="#7c6350"/>` +
      `<path d="M8.6 13.2c0-4.4 3.2-7 7.4-7s7.4 2.6 7.4 7L16 22.4z" fill="#4c1d95"/>` +
      `<rect x="10.2" y="12.4" width="11.6" height="3" rx="1" fill="${D}"/>` +
      `<circle cx="13.2" cy="13.9" r="1.1" fill="#ef4444"/><circle cx="18.8" cy="13.9" r="1.1" fill="#ef4444"/>` +
      `<path d="M30.2 14.6c-4.8 1.4-7.4 4.6-8.2 8.6l2.8 1.4c.8-3 2.8-6.4 5.4-10z" fill="#a3e635" ${CUT}/>`,

    // TROLL SLAYER: iconic towering orange mohawk + braided orange beard + bold steel battle-axe!
    'Troll Slayer': () =>
      `<path d="M4.4 30.2c1-7 4.8-9.8 11.6-9.8s10.6 2.8 11.6 9.8z" fill="#efc29b"/>` +
      `<path d="M16 .6c4.6 2 6.2 6.2 5.4 11-1.8-.9-3.6-1.2-5.4-1.2s-3.6.3-5.4 1.2C9.8 6.8 11.4 2.6 16 .6z" fill="#ea580c"/>` +
      `<path d="M16 2.6v6.8" stroke="#facc15" stroke-width="1.6" stroke-linecap="round"/>` +
      `<path d="M9.4 12.2c0-3.2 2.8-5 6.6-5s6.6 1.8 6.6 5v2.8H9.4z" fill="#efc29b"/>` +
      `<path d="M8.6 14.2h14.8l-1.4 8-6 3.2-6-3.2z" fill="#ea580c"/>` +
      `<path d="M12.6 16.8v6M16 17.4v7.2M19.4 16.8v6" stroke="${D}" stroke-width="1.2" stroke-linecap="round"/>` +
      `${eyeAng(11.8,2.6,D)}` +
      `<path d="M22.2 29.8 26.8 12.2" stroke="#92400e" stroke-width="2.2" stroke-linecap="round"/>` +
      `<path d="M23.8 13.8c2.8.2 5.4-.8 7.4-2.6l-1.6 8.4c-2.2-.8-4.6-.6-7.2.2z" fill="#e2e8f0" ${CUT}/>`,

    // WARDANCER: iconic tall crimson mohawk + emerald tunic + twin sweeping silver blades!
    'Wardancer': () =>
      `<path d="M5.4 30.2c1-6.8 4.2-9.6 10.6-9.6s9.6 2.8 10.6 9.6z" fill="#166534"/>` +
      `<path d="M10.4 21 16 27l5.6-6" fill="none" stroke="#facc15" stroke-width="1.8"/>` +
      `<path d="M10.4 12.2 3.4 9l6.2 5.4zM21.6 12.2l7-3.2-6.2 5.4z" fill="#f3ccb0"/>` +
      `<path d="M16 1c3.8 2 5.2 6.2 4.4 10.4-1.4-.6-2.8-.8-4.4-.8s-3 .2-4.4.8C10.8 7.2 12.2 3 16 1z" fill="#dc2626"/>` +
      `<path d="M16 2.8v6.8" stroke="#facc15" stroke-width="1.5"/>` +
      `<path d="M10.4 12.6c0-3.6 2.4-5.6 5.6-5.6s5.6 2 5.6 5.6c0 3.4-2 6.2-5.6 7.4-3.6-1.2-5.6-4-5.6-7.4z" fill="#f3ccb0"/>` +
      `${eyeAng(13,2.4,D)}` +
      `<path d="M30 15.8c-4.4 1.4-7 4.4-7.8 8.4l2.8 1.2c.8-3 2.8-6.2 5-9.6zM2 15.8c4.4 1.4 7 4.4 7.8 8.4l-2.8 1.2c-.8-3-2.8-6.2-5-9.6z" fill="#e2e8f0" ${CUT}/>`,

    // MUMMY: crisp bandaged colossus with clean cutout bandage stripes + cyan eyes + gold shield!
    'Mummy': () =>
      `<path d="M2.6 30.2c.8-8 5.2-11.2 13.4-11.2s12.6 3.2 13.4 11.2z" fill="#d6c8a8"/>` +
      `<path d="M6.4 23.8h19.2M5.2 27.4h21.6" stroke="${D}" stroke-width="1.35" opacity=".48"/>` +
      `<path d="M9.4 19.8 16 25l6.6-5.2" fill="none" stroke="#eab308" stroke-width="2.2" stroke-linejoin="round"/>` +
      `<path d="M8.8 13c0-4.6 3.2-7.2 7.2-7.2s7.2 2.6 7.2 7.2l-1.2 6.8-6 1.4-6-1.4z" fill="#ede4ce"/>` +
      `<path d="M9.2 9.4h13.6M9 16.6h14" stroke="${D}" stroke-width="1.35" opacity=".48"/>` +
      `${eyeGlow(13.2,2.7,'#38e8d6')}` +
      `<path d="M21 19.4h8.2v5c0 2.8-2 4.8-4.1 5.6-2.1-.8-4.1-2.8-4.1-5.6z" fill="#eab308" ${CUT}/>`,

    // TOMB GUARDIAN: Pharaoh gilded Nemes + bandaged colossus + turquoise shield!
    'Tomb Guardian': () =>
      `<path d="M2.4 30.2c.8-8.2 5.4-11.4 13.6-11.4s12.8 3.2 13.6 11.4z" fill="#9a6f15"/>` +
      `<path d="M5.6 20 7.8 5.8c2.4-2.2 14-2.2 16.4 0L26.4 20l-3.6-.6-.8-8.6H10l-.8 8.6z" fill="#eab308"/>` +
      `<path d="M8.4 7.8h15.2M7.8 11.2h16.4" stroke="#38e8d6" stroke-width="1.5"/>` +
      `<path d="M9.6 13.2c0-3.6 2.8-5.6 6.4-5.6s6.4 2 6.4 5.6l-1.2 6.4-5.2 1.4-5.2-1.4z" fill="#e8dbc0"/>` +
      `<path d="M9.8 16.8h12.4" stroke="${D}" stroke-width="1.25" opacity=".45"/>` +
      `${eyeGlow(13.2,2.6,'#38e8d6')}` +
      `<path d="M21.2 19h8v5.4c0 2.8-2 4.6-4 5.4-2-.8-4-2.6-4-5.4z" fill="#38e8d6" ${CUT}/><path d="M25.2 20.6v7.4" stroke="#9a6f15" stroke-width="1.5"/>`,

    // HALFLING HEFTY: cooking-pot helm + bright steel frying pan!
    'Halfling Hefty': () =>
      `<path d="M5.4 30.2c.8-7 4.2-9.8 10.6-9.8s9.8 2.8 10.6 9.8z" fill="#c25e0c"/>` +
      `<path d="M9 14.4c0-3.6 3-5.8 7-5.8s7 2.2 7 5.8c0 3.2-2.2 5.8-7 6.4-4.8-.6-7-3.2-7-6.4z" fill="#f3c7a2"/>` +
      `${eye(13.8,2.6)}<path d="M13.6 17.6c1.4.8 3.4.8 4.8 0" fill="none" stroke="${D}" stroke-width="1.25" stroke-linecap="round"/>` +
      `<path d="M8 11.6c.2-4.8 3.4-6.8 8-6.8s7.8 2 8 6.8z" fill="#64748b"/>` +
      `<path d="M6.2 11.6h19.6" stroke="#cbd5e1" stroke-width="1.9" stroke-linecap="round"/>` +
      `<path d="M13.6 4.8c0-1.6 4.8-1.6 4.8 0" fill="none" stroke="#cbd5e1" stroke-width="1.4"/>` +
      `<circle cx="24.6" cy="23" r="4.9" fill="#cbd5e1" ${CUT}/><circle cx="24.6" cy="23" r="2.7" fill="#475569"/>` +
      `<path d="M24.6 28v3" stroke="#cbd5e1" stroke-width="2.1" stroke-linecap="round"/>`,

    // SLANN: sleek clean geometric Aztec frog-warriors!
    'Slann Lineman': () =>
      `<path d="M5.6 30.2c1-6.8 4.2-9.6 10.4-9.6s9.4 2.8 10.4 9.6z" fill="#0f766e"/>` +
      `<path d="M10.4 21 16 25.8l5.6-4.8" fill="none" stroke="#eab308" stroke-width="1.8"/>` +
      `<circle cx="11.2" cy="8.6" r="3.2" fill="#22a89f"/><circle cx="20.8" cy="8.6" r="3.2" fill="#22a89f"/>` +
      `<path d="M9.8 8.6h2.8M19.4 8.6h2.8" stroke="#facc15" stroke-width="1.7" stroke-linecap="round"/>` +
      `<path d="M7.6 15c0-3.4 3.4-5.4 8.4-5.4s8.4 2 8.4 5.4c0 3.2-3 5.4-8.4 5.4S7.6 18.2 7.6 15z" fill="#22a89f"/>` +
      `<path d="M10.4 17c3 1.4 8.2 1.4 11.2 0" fill="none" stroke="${D}" stroke-width="1.45" stroke-linecap="round"/>`,

    'Slann Catcher': () =>
      `<path d="M5.6 30.2c1-6.8 4.2-9.6 10.4-9.6s9.4 2.8 10.4 9.6z" fill="#0369a1"/>` +
      `<path d="M10.4 21 16 25.8l5.6-4.8" fill="none" stroke="#facc15" stroke-width="1.8"/>` +
      `<circle cx="11.2" cy="8.6" r="3.2" fill="#38bdf8"/><circle cx="20.8" cy="8.6" r="3.2" fill="#38bdf8"/>` +
      `<path d="M9.8 8.6h2.8M19.4 8.6h2.8" stroke="#fef08a" stroke-width="1.7" stroke-linecap="round"/>` +
      `<path d="M7.6 15c0-3.4 3.4-5.4 8.4-5.4s8.4 2 8.4 5.4c0 3.2-3 5.4-8.4 5.4S7.6 18.2 7.6 15z" fill="#38bdf8"/>` +
      `<path d="M10.4 17c3 1.4 8.2 1.4 11.2 0" fill="none" stroke="${D}" stroke-width="1.45" stroke-linecap="round"/>` +
      `<path d="M19.8 24.8c2.8-3.2 6.8-4 9.8-3-1.2 1.8-2.6 2.8-4.4 3.2 1.6.4 2.8 1.2 3.2 2.4-2.8 1-6.4.4-8.6-1.6z" fill="#facc15" ${CUT}/>`,

    'Slann Blitzer': () =>
      `<path d="M3.8 30.2c1-7.6 4.8-10.4 12.2-10.4s11.2 2.8 12.2 10.4z" fill="#14532d"/>` +
      `<path d="M3 25.4c.4-3.4 2.6-5.2 6-5.2l1.4 5.4H3.8zM29 25.4c-.4-3.4-2.6-5.2-6-5.2l-1.4 5.4h6.6z" fill="#eab308"/>` +
      `<path d="M10.8 6.8 16 1.4l5.2 5.4z" fill="#eab308"/>` +
      `<circle cx="11.2" cy="8.8" r="3.2" fill="#16a34a"/><circle cx="20.8" cy="8.8" r="3.2" fill="#16a34a"/>` +
      `<path d="M9.8 8.4l2.8.8M22.2 8.4l-2.8.8" stroke="#facc15" stroke-width="1.7" stroke-linecap="round"/>` +
      `<path d="M7.6 15.2c0-3.4 3.4-5.4 8.4-5.4s8.4 2 8.4 5.4c0 3.2-3 5.4-8.4 5.4S7.6 18.4 7.6 15.2z" fill="#16a34a"/>` +
      `<path d="M10.4 17.2c3 1.2 8.2 1.2 11.2 0" fill="none" stroke="${D}" stroke-width="1.45" stroke-linecap="round"/>` +
      `<path d="M20.8 21.8 29.8 19l-4.2 6 4.2 2.8-8-.6z" fill="#eab308" ${CUT}/>`
  };

  return { BODY, HEAD, HAT, PROP, SCULPT };
})();

/* Explicit simplified geometric art definition for all 132 Blood Bowl positionals:
   [body, head, skin, hair/detail, jersey, accent, hat, prop]
   (Positionals present in _PI_PARTS.SCULPT render their bespoke full-canvas sculpt directly.) */
const POS_CHIBI = {
  // Amazon
  'Eagle Warrior':        ['fur',  'human',     '#d89b72','#2d1e17','#17806f','#eab308','eagle',    'none'],
  'Python Warrior':       ['light','human',     '#d89b72','#2d1e17','#17806f','#22c55e','python',   'ball'],
  'Piranha Warrior':      ['fur',  'human',     '#d89b72','#2d1e17','#0f766e','#38bdf8','piranha',  'spike'],
  'Jaguar Warrior':       ['arm',  'human',     '#d89b72','#2d1e17','#115e59','#f59e0b','jaguar',   'shield'],
  // Black Orc
  'Goblin Bruiser':       ['arm',  'goblin',    '#6b9b34','#3f6212','#363b45','#94a3b8','helm',     'spike'],
  'Black Orc':            ['none', 'orc',       '#46782c','#1e3a12','#30343d','#94a3b8','none',     'none'],
  'Trained Troll':        ['none', 'orc',       '#5f9482','#84a98c','#3f4a3c','#a3b18a','none',     'none'],
  // Bretonnian
  'Bretonnian Squire':    ['std',  'human',     '#f0c39a','#6b4423','#2a4f9e','#eab308','cap',      'none'],
  'Knight Catcher':       ['royal','human',     '#f0c39a','#6b4423','#2a4f9e','#f8fafc','knight',   'wing'],
  'Knight Thrower':       ['royal','human',     '#f0c39a','#6b4423','#2a4f9e','#eab308','knight',   'ball'],
  'Grail Knight':         ['arm',  'human',     '#f0c39a','#6b4423','#1d3f8a','#eab308','grail',    'shield'],
  // Chaos Chosen
  'Beastman Lineman':     ['fur',  'beast',     '#855a3d','#ad8256','#8c2020','#d4a03a','none',     'none'],
  'Chaos Chosen':         ['arm',  'human',     '#d4b59e','#27272a','#8c2020','#eab308','chaoshelm','spike'],
  'Minotaur':             ['none', 'beast',     '#78472b','#a87351','#8c2020','#eab308','none',     'none'],
  'Ogre':                 ['none', 'human',     '#d9a679','#4a3525','#6b4a35','#cbd5e1','none',     'none'],
  'Troll':                ['none', 'orc',       '#5a9481','#7da896','#3f6657','#9ca3af','none',     'none'],
  // Chaos Dwarf
  'Hobgoblin Lineman':    ['std',  'goblin',    '#c47a44','#7c2d12','#8a3515','#d97706','cap',      'none'],
  'Sneaky Stabba':        ['robe', 'goblin',    '#c47a44','#7c2d12','#4d2222','#d97706','assassin', 'dagger'],
  'Chaos Dwarf Blocker':  ['arm',  'cdwarf',    '#d8a98a','#262323','#8c2020','#eab308','cdhat',    'shield'],
  'Flamesmith':           ['arm',  'cdwarf',    '#d8a98a','#262323','#a83a14','#f97316','cdflame',  'flame'],
  'Bull Centaur':         ['none', 'cdwarf',    '#c99778','#1e1b1b','#991b1b','#eab308','none',     'none'],
  // Chaos Renegade
  'Renegade Human':       ['std',  'human',     '#e5b894','#27272a','#5b21b6','#c084fc','fbhelm',   'none'],
  'Renegade Goblin':      ['std',  'goblin',    '#659432','#365314','#5b21b6','#c084fc','band',     'none'],
  'Renegade Orc':         ['arm',  'orc',       '#4d7c2b','#2a4716','#5b21b6','#c084fc','none',     'spike'],
  'Renegade Skaven':      ['light','skaven',    '#7c6350','#3f3228','#5b21b6','#c084fc','band',     'none'],
  'Renegade Dark Elf':    ['light','darkelf',   '#dfd3e3','#1e1b2e','#5b21b6','#c084fc','band',     'dagger'],
  'Renegade Human Thrower':['std', 'human',     '#e5b894','#27272a','#5b21b6','#c084fc','fbhelm',   'ball'],
  'Rat Ogre':             ['none', 'skaven',    '#8a6f5d','#4a3b31','#5b21b6','#a3e635','none',     'none'],
  // Dark Elf
  'Dark Elf Lineman':     ['std',  'darkelf',   '#e2d8e8','#1c1726','#4a3080','#c084fc','helm',     'none'],
  'Dark Elf Runner':      ['light','darkelf',   '#e2d8e8','#1c1726','#4a3080','#e879f9','band',     'ball'],
  'Dark Elf Assassin':    ['robe', 'darkelf',   '#e2d8e8','#1c1726','#4c2d80','#d8b4fe','assassin', 'daggers'],
  'Dark Elf Blitzer':     ['arm',  'darkelf',   '#e2d8e8','#1c1726','#4a3080','#d8b4fe','bhelm',    'spike'],
  'Witch Elf':            ['light','darkelf',   '#e8dfee','#4c1d95','#991b1b','#e879f9','witch',    'claw'],
  // Dwarf
  'Dwarf Lineman':        ['arm',  'dwarf',     '#efc29b','#8c5526','#1e40af','#eab308','helm',     'none'],
  'Dwarf Runner':         ['std',  'dwarf',     '#efc29b','#a86529','#1e40af','#eab308','whelm',    'ball'],
  'Dwarf Blitzer':        ['arm',  'dwarf',     '#efc29b','#614025','#1e40af','#eab308','bhelm',    'spike'],
  'Troll Slayer':         ['none', 'dwarf',     '#efc29b','#ea580c','#efc29b','#2563eb','none',     'none'],
  'Deathroller':          ['none', 'dwarf',     '#c25e0c','#94a3b8','#c25e0c','#eab308','none',     'none'],
  // Elven Union
  'Elf Lineman':          ['std',  'elf',       '#f3ccb0','#e6c25e','#1d74c4','#f8fafc','cap',      'none'],
  'Elf Thrower':          ['light','elf',       '#f3ccb0','#e6c25e','#1d74c4','#38bdf8','band',     'ball'],
  'Elf Catcher':          ['light','elf',       '#f3ccb0','#e6c25e','#1d74c4','#facc15','whelm',    'wing'],
  'Elf Blitzer':          ['arm',  'elf',       '#f3ccb0','#e6c25e','#1d74c4','#f8fafc','bhelm',    'spike'],
  // Gnome
  'Gnome Lineman':        ['std',  'gnome',     '#f2c5a0','#f2efe8','#448527','#dc2626','gnomecap', 'none'],
  'Woodland Fox':         ['none', 'gnome',     '#ea732e','#f8f5ee','#448527','#eab308','none',     'none'],
  'Gnome Illusionist':    ['robe', 'gnome',     '#f2c5a0','#f2efe8','#3b82f6','#facc15','wizhat',   'star'],
  'Gnome Beastmaster':    ['fur',  'gnome',     '#f2c5a0','#f2efe8','#65a30d','#d97706','gnomecap', 'crook'],
  'Altern Forest Treeman':['none', 'gnome',     '#7c5434','#65a30d','#5c3c22','#65a30d','none',     'none'],
  // Goblin
  'Goblin Lineman':       ['std',  'goblin',    '#6ea336','#3f6212','#65a30d','#eab308','cap',      'none'],
  'Looney':               ['none', 'goblin',    '#6ea336','#3f6212','#dc2626','#facc15','none',     'none'],
  'Bomma':                ['none', 'goblin',    '#6ea336','#3f6212','#334155','#f97316','none',     'none'],
  "'Ooligan":             ['none', 'goblin',    '#6ea336','#3f6212','#991b1b','#eab308','none',     'none'],
  'Doom Diver':           ['none', 'goblin',    '#6ea336','#3f6212','#b45309','#facc15','none',     'none'],
  'Fanatic':              ['none', 'goblin',    '#6ea336','#3f6212','#4f46e5','#facc15','none',     'none'],
  'Pogoer':               ['none', 'goblin',    '#6ea336','#3f6212','#ca8a04','#fef08a','none',     'none'],
  // Halfling
  'Halfling Hopeful':     ['std',  'halfling',  '#f3c7a2','#8b5a2b','#c25e0c','#facc15','pot',      'none'],
  'Halfling Hefty':       ['none', 'halfling',  '#f3c7a2','#6b4423','#c25e0c','#cbd5e1','none',     'none'],
  'Halfling Catcher':     ['light','halfling',  '#f3c7a2','#9a6324','#15803d','#facc15','whelm',    'wing'],
  // High Elf
  'High Elf Lineman':     ['royal','elf',       '#f5d5bc','#f4d06f','#1d4ed8','#eab308','hehelm',   'none'],
  'Phoenix Warrior':      ['royal','elf',       '#f5d5bc','#f4d06f','#c25e0c','#facc15','phoenix',  'ball'],
  'Dragon Prince':        ['arm',  'elf',       '#f5d5bc','#f4d06f','#1e3a8a','#eab308','dragon',   'wing'],
  'White Lion':           ['fur',  'elf',       '#f5d5bc','#f4d06f','#1d4ed8','#f8fafc','lion',     'spike'],
  // Human (true Blood Bowl football helmets!)
  'Human Lineman':        ['std',  'human',     '#efc29b','#5c3d2e','#2563eb','#f8fafc','fbhelm',   'none'],
  'Human Catcher':        ['light','human',     '#efc29b','#5c3d2e','#2563eb','#facc15','whelm',    'wing'],
  'Human Thrower':        ['std',  'human',     '#efc29b','#5c3d2e','#2563eb','#f8fafc','fbhelm',   'ball'],
  'Human Blitzer':        ['arm',  'human',     '#efc29b','#5c3d2e','#2563eb','#facc15','bhelm',    'spike'],
  // Imperial Nobility
  'Imperial Retainer':    ['std',  'human',     '#f0c4a0','#4b3621','#7c2258','#eab308','cap',      'none'],
  'Imperial Thrower':     ['royal','human',     '#f0c4a0','#4b3621','#7c2258','#facc15','cavalier', 'ball'],
  'Bodyguard':            ['arm',  'human',     '#f0c4a0','#4b3621','#7c2258','#cbd5e1','guardhelm','shield'],
  'Noble Blitzer':        ['royal','human',     '#f0c4a0','#4b3621','#7c2258','#f8fafc','cavalier', 'spike'],
  // Khorne
  'Bloodborn Marauder':   ['fur',  'human',     '#e2ad87','#3b1d14','#a81d1d','#eab308','band',     'none'],
  'Khorngor':             ['fur',  'khornegor', '#993226','#6b221b','#a81d1d','#eab308','none',     'spike'],
  'Bloodseeker':          ['arm',  'human',     '#d49c78','#291410','#a81d1d','#eab308','khorne',   'shield'],
  'Bloodspawn':           ['none', 'khornegor', '#b91c1c','#eab308','#5c0d0d','#eab308','none',     'none'],
  // Lizardmen
  'Skink Lineman':        ['light','skink',     '#22b59e','#eab308','#0f766e','#facc15','none',     'none'],
  'Chameleon Skink':      ['none', 'skink',     '#4ade80','#f97316','#166534','#a3e635','none',     'none'],
  'Saurus Blocker':       ['arm',  'saurus',    '#1c8c85','#eab308','#115e59','#f59e0b','none',     'shield'],
  'Kroxigor':             ['none', 'saurus',    '#187a6b','#f59e0b','#115e59','#facc15','none',     'none'],
  // Necromantic Horror
  'Zombie Lineman':       ['std',  'zombie',    '#8ba888','#4a5d48','#4a4c56','#94a3b8','none',     'none'],
  'Ghoul Runner':         ['light','ghoul',     '#94a694','#4b5563','#524269','#a78bfa','none',     'wing'],
  'Wraith':               ['none', 'skel',      '#2c7078','#5ef2e6','#1e3a42','#5ef2e6','none',     'none'],
  'Flesh Golem':          ['none', 'zombie',    '#7c9a7c','#3f4f3f','#463b59','#94a3b8','none',     'none'],
  'Werewolf':             ['none', 'human',     '#6b7280','#cbd5e1','#4a3c5e','#facc15','none',     'none'],
  // Night Goblins
  'Night Goblin Lineman': ['robe', 'ngoblin',   '#6a9938','#3b4368','#3b4368','#eab308','none',     'none'],
  'Squig Herder':         ['none', 'ngoblin',   '#6a9938','#3b4368','#3b4368','#eab308','none',     'none'],
  'Squig Wrangler':       ['none', 'ngoblin',   '#6a9938','#4338ca','#4338ca','#f97316','none',     'none'],
  'Squig Hopper':         ['none', 'ngoblin',   '#dc2626','#facc15','#4338ca','#eab308','none',     'none'],
  'Cave Squig':           ['none', 'ngoblin',   '#dc2626','#facc15','#991b1b','#facc15','none',     'none'],
  // Norse
  'Norse Raider':         ['fur',  'human',     '#f1c49d','#d4a03a','#3269a3','#e2e8f0','viking',   'none'],
  'Beer Boar':            ['none', 'human',     '#9a643d','#e0a97d','#3269a3','#d97706','none',     'none'],
  'Norse Berserker':      ['bare', 'dwarf',     '#f1c49d','#c2410c','#f1c49d','#3269a3','viking',   'spike'],
  'Valkyrie':             ['royal','human',     '#f3c8a4','#eab308','#3269a3','#f8fafc','valkyrie', 'ball'],
  'Ulfwerener':           ['none', 'human',     '#cbd5e1','#f8fafc','#2c5c8f','#7dd3fc','none',     'none'],
  'Yhetee':               ['none', 'human',     '#e2f1f8','#93c5fd','#1e40af','#bae6fd','none',     'none'],
  // Nurgle
  'Rotter Lineman':       ['std',  'zombie',    '#899e58','#4d5d2b','#53662e','#a3e635','none',     'none'],
  'Pestigor':             ['fur',  'pestigor',  '#788c46','#a3b370','#53662e','#c2d94e','none',     'spike'],
  'Bloater':              ['none', 'zombie',    '#6d8734','#a3e635','#465924','#a3e635','none',     'none'],
  'Rotspawn':             ['none', 'zombie',    '#75943a','#fef08a','#465924','#a3e635','none',     'none'],
  // Ogre
  'Gnoblar Lineman':      ['std',  'gnoblar',   '#7e9668','#4a5c3d','#8a4f24','#d4a373','none',     'none'],
  'Ogre Blocker':         ['none', 'human',     '#d9a679','#4a3525','#8a4f24','#eab308','none',     'none'],
  'Ogre Runt Punter':     ['none', 'human',     '#d9a679','#4a3525','#8a4f24','#f97316','none',     'none'],
  // Orc
  'Orc Lineman':          ['std',  'orc',       '#519435','#2b541a','#357a28','#eab308','cap',      'none'],
  'Orc Thrower':          ['std',  'orc',       '#519435','#2b541a','#357a28','#facc15','helm',     'ball'],
  'Orc Blitzer':          ['arm',  'orc',       '#519435','#2b541a','#357a28','#eab308','bhelm',    'spike'],
  'Big Un Blocker':       ['big',  'orc',       '#428228','#1e4212','#23591c','#cbd5e1','bhelm',    'shield'],
  // Shambling Undead
  'Skeleton Lineman':     ['std',  'skel',      '#ede6d6','#fde047','#526173','#cbd5e1','cap',      'none'],
  'Wight Blitzer':        ['arm',  'skel',      '#e2e8f0','#38bdf8','#3f4f63','#eab308','crown',    'spike'],
  'Mummy':                ['none', 'skel',      '#ede4ce','#a89878','#57534e','#eab308','none',     'none'],
  // Skaven
  'Skaven Clanrat':       ['std',  'skaven',    '#947459','#4a3728','#8a3515','#eab308','cap',      'none'],
  'Skaven Thrower':       ['light','skaven',    '#947459','#4a3728','#8a3515','#facc15','band',     'ball'],
  'Gutter Runner':        ['none', 'skaven',    '#7c6350','#2e231a','#4c1d95','#a3e635','none',     'none'],
  'Skaven Blitzer':       ['arm',  'skaven',    '#85664c','#3d2d20','#8a3515','#eab308','bhelm',    'spike'],
  // Slann
  'Slann Lineman':        ['none', 'skink',     '#22a89f','#a7f3d0','#0f766e','#eab308','none',     'none'],
  'Slann Catcher':        ['none', 'skink',     '#38bdf8','#bae6fd','#0369a1','#facc15','none',     'none'],
  'Slann Blitzer':        ['none', 'skink',     '#16a34a','#bbf7d0','#14532d','#eab308','none',     'none'],
  // Snotling
  'Snotling Lineman':     ['std',  'snot',      '#82b83a','#4d7c0f','#b45309','#eab308','none',     'none'],
  'Fun Hoppa':            ['none', 'snot',      '#82b83a','#4d7c0f','#b45309','#facc15','none',     'none'],
  'Stilty Runna':         ['none', 'snot',      '#82b83a','#4d7c0f','#b45309','#d4a373','none',     'none'],
  'Fungus Flinga':        ['none', 'snot',      '#82b83a','#4d7c0f','#8a3515','#ef4444','none',     'none'],
  'Pump Wagon':           ['none', 'snot',      '#92400e','#64748b','#b45309','#eab308','none',     'none'],
  // Tomb Kings
  'Tomb Kings Thrower':   ['royal','skel',      '#ede4ce','#38e8d6','#b8851a','#38e8d6','nemes',    'ball'],
  'Tomb Kings Blitzer':   ['arm',  'skel',      '#ede4ce','#facc15','#b8851a','#eab308','nemes',    'spike'],
  'Tomb Guardian':        ['none', 'skel',      '#e8dbc0','#9a8254','#9a6f15','#38e8d6','none',     'none'],
  // Vampire
  'Thrall Lineman':       ['std',  'thrall',    '#e8cfc2','#3f3f46','#5c1226','#94a3b8','none',     'none'],
  'Vampire Runner':       ['royal','vamp',      '#f1e8eb','#1e1b20','#7d142e','#f43f5e','collar',   'wing'],
  'Vampire Thrower':      ['royal','vamp',      '#f1e8eb','#1e1b20','#7d142e','#eab308','collar',   'ball'],
  'Vampire Blitzer':      ['arm',  'vamp',      '#f1e8eb','#1e1b20','#7d142e','#f43f5e','collar',   'spike'],
  'Vargheist':            ['none', 'vamp',      '#8f7a85','#2e1065','#6b122b','#ef4444','none',     'none'],
  // Wood Elf
  'Wood Elf Lineman':     ['light','elf',       '#f3ccb0','#854d0e','#30782c','#a3e635','cap',      'none'],
  'Wood Elf Thrower':     ['light','elf',       '#f3ccb0','#854d0e','#30782c','#facc15','band',     'ball'],
  'Wood Elf Catcher':     ['light','elf',       '#f3ccb0','#854d0e','#30782c','#86efac','whelm',    'wing'],
  'Wardancer':            ['none', 'elf',       '#f3ccb0','#dc2626','#166534','#facc15','none',     'none'],
  'Loren Forest Treeman': ['none', 'elf',       '#66452b','#16a34a','#4d321d','#22c55e','none',     'none']
};

/* Render a crisp 32×32 clean minimal tabletop SVG icon for any Blood Bowl positional. */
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
      if (lc.includes('throw')) spec = ['std','human','#efc29b','#5c3d2e','#3b4252','#eab308','fbhelm','ball'];
      else if (lc.includes('catch') || lc.includes('run')) spec = ['light','human','#efc29b','#5c3d2e','#3b4252','#facc15','whelm','wing'];
      else if (lc.includes('blitz')) spec = ['arm','human','#efc29b','#5c3d2e','#3b4252','#eab308','bhelm','spike'];
      else if (lc.includes('block') || lc.includes('guard')) spec = ['arm','human','#efc29b','#5c3d2e','#3b4252','#cbd5e1','helm','shield'];
      else spec = ['std','human','#efc29b','#5c3d2e','#3b4252','#94a3b8','cap','none'];
    }
  }
  const { BODY, HEAD, HAT, PROP, SCULPT } = _PI_PARTS;
  let svg;
  if (SCULPT[resolvedKey]) {
    svg = SCULPT[resolvedKey]();
  } else {
    const [bd, hd, sk, hr, j, a, hat, prop] = spec;
    const jersey = (resolvedKey === 'Skeleton Lineman' && raceKey === 'tomb-kings') ? '#b8851a' : j;
    const hatKey = (resolvedKey === 'Skeleton Lineman' && raceKey === 'tomb-kings') ? 'nemes' : hat;
    svg = (BODY[bd] ? BODY[bd](jersey, a, sk) : '') +
          (HEAD[hd] ? HEAD[hd](sk, hr, (hat === 'bhelm' || prop === 'spike') ? 'f' : '') : '') +
          (HAT[hatKey] ? HAT[hatKey](jersey, a) : '') +
          (PROP[prop] ? PROP[prop](a) : '');
  }
  const title = key.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
  return `<svg class="pchi" width="${sz}" height="${sz}" viewBox="0 0 32 32" aria-hidden="true" title="${title}">${svg}</svg>`;
}
