/* ---------- Stylized tabletop miniature art icons for every Blood Bowl positional (32×32 viewBox).
   Original vector artwork drawn for Tapiola Blood Bowl: heroic miniature bust proportions,
   crisp ink outlines (#141210), authentic race sculpts, and unmistakable full-canvas action silhouettes. ---------- */
const _PI_PARTS = (() => {
  const K = '#141210';
  const S = `stroke="${K}" stroke-width="1.25" stroke-linejoin="round" stroke-linecap="round"`;
  const ST = `stroke="${K}" stroke-width=".95" stroke-linejoin="round" stroke-linecap="round"`;

  // Heroic miniature eyes — sharp, stern, readable at 20px–52px (no cute anime dots)
  const eyeHero = (y=12.6, dx=2.5, c='#141210') =>
    `<path d="M${14.6-dx} ${y-1.4}l2.7.5M${17.4+dx} ${y-1.4}l-2.7.5" stroke="${K}" stroke-width="1.05" stroke-linecap="round"/><rect x="${15.1-dx}" y="${y-.65}" width="1.9" height="1.35" rx=".45" fill="${c}"/><rect x="${15+dx}" y="${y-.65}" width="1.9" height="1.35" rx=".45" fill="${c}"/>`;
  const eyeFierce = (y=12.6, dx=2.6, c='#141210', brow=K) =>
    `<path d="M${14.2-dx} ${y-1.9}l3 1.2M${17.8+dx} ${y-1.9}l-3 1.2" stroke="${brow}" stroke-width="1.2" stroke-linecap="round"/><path d="M${14.8-dx} ${y-.4}h2.1l-.4 1.3h-1.3zM${15.1+dx} ${y-.4}h2.1l-.4 1.3h-1.3z" fill="${c}"/>`;
  const eyeGlow = (y=12.6, dx=2.6, g='#ffe44d') =>
    `<path d="M${14-dx} ${y-1.2}l3.1.8-.4 1.5-2.7-.7zM${18+dx} ${y-1.2}l-3.1.8.4 1.5 2.7-.7z" fill="${K}"/><circle cx="${15.6-dx}" cy="${y}" r=".8" fill="${g}"/><circle cx="${16.4+dx}" cy="${y}" r=".8" fill="${g}"/>`;
  const eyeSlit = (y=12.5, dx=2.8, bg='#facc15') =>
    `<path d="M${14.2-dx} ${y-.7}q1.7-1.1 3.2.2-.8 1.5-3.2.8zM${17.8+dx} ${y-.7}q-1.7-1.1-3.2.2.8 1.5 3.2.8z" fill="${bg}" stroke="${K}" stroke-width=".85"/><path d="M${15.8-dx} ${y-.9}v1.9M${16.2+dx} ${y-.9}v1.9" stroke="${K}" stroke-width=".85" stroke-linecap="round"/>`;

  // Heroic miniature shoulders & chest busts (y=17.5..30.5 — broad Blood Bowl armor/pads)
  const BODY = {
    std: (j,a) =>
      `<path d="M4.6 30.2c.8-7.6 4.4-11.2 11.4-11.2s10.6 3.6 11.4 11.2z" fill="${j}" ${S}/>` +
      `<path d="M5 24.4c1.2-3 3.4-4.6 6-4.8l1.2 4.4-6.4 1.6zM27 24.4c-1.2-3-3.4-4.6-6-4.8l-1.2 4.4 6.4 1.6z" fill="${a}" ${ST}/>` +
      `<path d="M12.4 19.8 16 25.4l3.6-5.6" fill="none" stroke="${a}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
    arm: (j,a) =>
      `<path d="M3.6 30.2c.8-8.4 4.8-11.6 12.4-11.6s11.6 3.2 12.4 11.6z" fill="${j}" ${S}/>` +
      `<path d="M2.2 25.2c.4-4 2.8-6.2 6.6-6.2l1.6 6.4H3zM29.8 25.2c-.4-4-2.8-6.2-6.6-6.2l-1.6 6.4h7.4z" fill="${a}" ${S}/>` +
      `<path d="M11.6 20.6h8.8v8.4h-8.8z" fill="${a}" opacity=".32"/><path d="M16 20.4v9.4" stroke="${K}" stroke-width="1" opacity=".45"/>`,
    light: (j,a) =>
      `<path d="M6.4 30.2c.8-7.2 3.8-10.6 9.6-10.6s8.8 3.4 9.6 10.6z" fill="${j}" ${S}/>` +
      `<path d="M9 20.6c2.4 2.4 11.6 2.4 14 0l-1.6 3.8c-3.4 1.4-7.4 1.4-10.8 0z" fill="${a}" ${ST}/>` +
      `<path d="M12.8 24.4l3.2 4.8 3.2-4.8" fill="none" stroke="${a}" stroke-width="1.35"/>`,
    robe: (j,a) =>
      `<path d="M4.8 30.2c1.2-7.8 4.8-11.2 11.2-11.2s10 3.4 11.2 11.2z" fill="${j}" ${S}/>` +
      `<path d="M11.4 19.6 16 29.4l4.6-9.8" fill="${a}" ${ST}/>`,
    fur: (j,a) =>
      `<path d="M4.2 30.2c1-7.8 4.6-11.2 11.8-11.2s10.8 3.4 11.8 11.2z" fill="${j}" ${S}/>` +
      `<path d="M4.6 23.6l3-4.2 2.4 2.6 2.6-3L16 21.8l3.4-2.8 2.6 3 2.4-2.6 3 4.2-3.4 2.2H8z" fill="${a}" ${ST}/>`,
    royal: (j,a) =>
      `<path d="M3 30.2 6.8 19.4h18.4L29 30.2z" fill="${a}" ${S}/>` +
      `<path d="M7.2 30.2c.6-7.4 3.6-10.6 8.8-10.6s8.2 3.2 8.8 10.6z" fill="${j}" ${S}/>` +
      `<path d="M16 20.2v9.6M11.8 24.6h8.4" stroke="${a}" stroke-width="1.5"/>`,
    bare: (j,a,sk) =>
      `<path d="M4.2 30.2c1-7.8 4.6-11.2 11.8-11.2s10.8 3.4 11.8 11.2z" fill="${sk||j}" ${S}/>` +
      `<path d="M9.4 21.6l3.4 7.4M22.6 21.6l-3.4 7.4M12.4 25.4h7.2" stroke="${a}" stroke-width="1.6" stroke-linecap="round"/>`,
    big: (j,a) =>
      `<path d="M2.2 30.2c.8-8.8 5.4-12.4 13.8-12.4s13 3.6 13.8 12.4z" fill="${j}" ${S}/>` +
      `<path d="M2.4 24.8c1-4.4 3.6-6.6 7.4-6.6l1.2 6.8zM29.6 24.8c-1-4.4-3.6-6.6-7.4-6.6l-1.2 6.8z" fill="${a}" ${S}/>`,
    none: () => ''
  };

  // Sculpted heroic miniature heads (proportionate y=5..19.5, sharper jawlines)
  const HEAD = {
    human: (sk,hr,ex) =>
      `<path d="M10 12.2c0-4.2 2.6-6.4 6-6.4s6 2.2 6 6.4c0 3.2-1.6 6-3.8 7.2h-4.4c-2.2-1.2-3.8-4-3.8-7.2z" fill="${sk}" ${S}/>` +
      `${ex==='f'?eyeFierce(12.6,2.4):eyeHero(12.6,2.4)}<path d="M14.2 16.5h3.6" stroke="${K}" stroke-width="1.15" stroke-linecap="round"/>`,
    elf: (sk,hr,ex) =>
      `<path d="M10.4 11.6 3.8 8.6l5.8 5.2zM21.6 11.6l6.6-3-5.8 5.2z" fill="${sk}" ${S}/>` +
      `<path d="M10.4 11.8c0-4 2.4-6.2 5.6-6.2s5.6 2.2 5.6 6.2c0 3.4-2 6.4-5.6 7.6-3.6-1.2-5.6-4.2-5.6-7.6z" fill="${sk}" ${S}/>` +
      `${ex==='f'?eyeFierce(12.6,2.3):eyeHero(12.6,2.3)}<path d="M14.6 16.4c.9.4 1.9.4 2.8 0" fill="none" stroke="${K}" stroke-width="1.05" stroke-linecap="round"/>`,
    darkelf: (sk) =>
      `<path d="M10.2 11.4 3.2 8l6 5.4zM21.8 11.4l7-3.4-6 5.4z" fill="${sk}" ${S}/>` +
      `<path d="M10.4 11.8c0-4 2.4-6.2 5.6-6.2s5.6 2.2 5.6 6.2c0 3.4-2 6.4-5.6 7.6-3.6-1.2-5.6-4.2-5.6-7.6z" fill="${sk}" ${S}/>` +
      `${eyeFierce(12.6,2.4,'#581c87')}<path d="M14.2 16.5h3.6" stroke="${K}" stroke-width="1.15" stroke-linecap="round"/>`,
    dwarf: (sk,hr) =>
      `<path d="M9.6 11.8c0-3.8 2.8-6 6.4-6s6.4 2.2 6.4 6v3.4H9.6z" fill="${sk}" ${S}/>` +
      `<path d="M8.6 13.8c.2 6.8 3.2 11.6 7.4 11.6s7.2-4.8 7.4-11.6c-2.2 1.2-4.4 1.6-7.4 1.6s-5.2-.4-7.4-1.6z" fill="${hr}" ${S}/>` +
      `<path d="M12.2 17.4v6.2M16 17.8v7M19.8 17.4v6.2" stroke="${K}" stroke-width=".9" opacity=".5"/>` +
      `<path d="M10.4 15.2c1.8-1.3 3.8-1.3 5.6 0 1.8-1.3 3.8-1.3 5.6 0-.9 1.5-2.6 2-5.6.9-3 1.1-4.7.6-5.6-.9z" fill="${hr}" ${ST}/>` +
      `${eyeFierce(11.6,2.5,K,hr)}<ellipse cx="16" cy="13.5" rx="1.5" ry="1.15" fill="${sk}" ${ST}/>`,
    cdwarf: (sk,hr) =>
      `<path d="M9.6 13c0-3.6 2.8-5.6 6.4-5.6s6.4 2 6.4 5.6v3H9.6z" fill="${sk}" ${S}/>` +
      `<path d="M8.8 15c.2 6 3 10.6 7.2 10.6s7-4.6 7.2-10.6c-2.2 1-4.4 1.4-7.2 1.4s-5-.4-7.2-1.4z" fill="${hr}" ${S}/>` +
      `<path d="M12.4 18v5.6M16 18.4v6.4M19.6 18v5.6" stroke="#eab308" stroke-width="1.3" stroke-linecap="round"/>` +
      `${eyeGlow(12.6,2.5,'#ff6b2b')}<path d="M13 16l1-2 1 2M17 16l1-2 1 2" fill="#f7f2e4" ${ST}/>`,
    orc: (sk) =>
      `<path d="M9.4 11.4 3.6 8.8l5 4.8zM22.6 11.4l5.8-2.6-5 4.8z" fill="${sk}" ${S}/>` +
      `<path d="M8.8 12.4c0-4 3-6.4 7.2-6.4s7.2 2.4 7.2 6.4l-1.2 6.8-6 1.6-6-1.6z" fill="${sk}" ${S}/>` +
      `${eyeFierce(12.2,2.7,'#ef4444')}<path d="M11 17h10" stroke="${K}" stroke-width="1.35" stroke-linecap="round"/>` +
      `<path d="M11.4 17.2l-1-3.2 2.4 2.6zM20.6 17.2l1-3.2-2.4 2.6z" fill="#f6f1e0" ${ST}/>`,
    blkorc: (sk) =>
      `<path d="M8.4 11 2.8 8.2l5 5.2zM23.6 11l5.6-2.8-5 5.2z" fill="${sk}" ${S}/>` +
      `<path d="M7.8 12.2c0-4.4 3.4-6.8 8.2-6.8s8.2 2.4 8.2 6.8l-1.2 7.4-7 1.8-7-1.8z" fill="${sk}" ${S}/>` +
      `${eyeGlow(12,2.9,'#ff5938')}<path d="M9.8 16.2h12.4l-1.4 4.6h-9.6z" fill="#4b5563" ${ST}/>` +
      `<path d="M11 16.8l-1.2-3.8 2.8 3.2zM21 16.8l1.2-3.8-2.8 3.2z" fill="#f8f4e6" ${ST}/>`,
    goblin: (sk) =>
      `<path d="M9.8 12.2 2 9l6.6 6.2zM22.2 12.2 30 9l-6.6 6.2z" fill="${sk}" ${S}/>` +
      `<path d="M9.6 13c0-3.8 2.8-6 6.4-6s6.4 2.2 6.4 6c0 3-2.4 6.2-6.4 6.6-4-.4-6.4-3.6-6.4-6.6z" fill="${sk}" ${S}/>` +
      `${eyeFierce(12.2,2.6,'#ef4444')}<path d="M16 12.8l1.4 2.8-2 .4" fill="none" stroke="${K}" stroke-width="1.1" stroke-linecap="round"/>` +
      `<path d="M12.2 16.8c2.2 1.4 5.4 1.4 7.6 0" fill="none" stroke="${K}" stroke-width="1.2" stroke-linecap="round"/>`,
    ngoblin: (sk,hr) =>
      `<path d="M10.2 14.4 3.2 12l6 4.8zM21.8 14.4l7-2.4-6 4.8z" fill="${sk}" ${S}/>` +
      `<path d="M16 2c-5.4 3.6-8.4 9-8.4 15.6 0 1.8 1.2 3.2 3 3.6h10.8c1.8-.4 3-1.8 3-3.6 0-6.6-3-12-8.4-15.6z" fill="${hr}" ${S}/>` +
      `<path d="M10.4 17.2c.6-4 2.6-6 5.6-6s5 2 5.6 6c-1.8 2-9.4 2-11.2 0z" fill="#0f1116" ${ST}/>${eyeGlow(14.4,2.4,'#facc15')}`,
    snot: (sk) =>
      `<path d="M10.2 13.6 2.6 10.6l6.8 5.6zM21.8 13.6l7.6-3-6.8 5.6z" fill="${sk}" ${S}/>` +
      `<path d="M10 14.2c0-3.4 2.6-5.8 6-5.8s6 2.4 6 5.8c0 3-2.4 5.4-6 5.8-3.6-.4-6-2.8-6-5.8z" fill="${sk}" ${S}/>` +
      `${eyeFierce(13.4,2.4,'#ef4444')}<path d="M12.4 17c1.8 1.6 5.4 1.6 7.2 0z" fill="#fff" ${ST}/>`,
    gnoblar: (sk) =>
      `<path d="M9.6 13.6 1.8 11.4l7 5zM22.4 13.6l7.8-2.2-7 5z" fill="${sk}" ${S}/>` +
      `<path d="M9.6 14.2c0-3.4 2.8-5.8 6.4-5.8s6.4 2.4 6.4 5.8c0 3-2.6 5.6-6.4 6-3.8-.4-6.4-3-6.4-6z" fill="${sk}" ${S}/>` +
      `${eyeHero(12.8,2.5)}<path d="M15.2 13.4c-.6 2-.4 3.6.8 3.8 1.4.2 1.8-1.4 1-3.8z" fill="${sk}" ${ST}/>` +
      `<path d="M13 18c1.8.8 4.2.8 6 0" fill="none" stroke="${K}" stroke-width="1.15" stroke-linecap="round"/>`,
    halfling: (sk,hr) =>
      `<path d="M9.6 10.4c.6-3.6 3.2-5.4 6.4-5.4s5.8 1.8 6.4 5.4c-1.8-.8-3.4-1.2-6.4-1.2s-4.6.4-6.4 1.2z" fill="${hr}" ${S}/>` +
      `<path d="M9.2 13.2c0-3.8 2.8-6.2 6.8-6.2s6.8 2.4 6.8 6.2c0 3.4-2.2 6.2-6.8 6.8-4.6-.6-6.8-3.4-6.8-6.8z" fill="${sk}" ${S}/>` +
      `${eyeHero(12.8,2.5)}<path d="M13.6 16.6c1.4.9 3.4.9 4.8 0" fill="none" stroke="${K}" stroke-width="1.15" stroke-linecap="round"/>`,
    gnome: (sk) =>
      `<path d="M9.4 13.2c0-3.6 2.8-5.8 6.6-5.8s6.6 2.2 6.6 5.8c0 3.2-2.2 5.6-6.6 6.2-4.4-.6-6.6-3-6.6-6.2z" fill="${sk}" ${S}/>` +
      `<path d="M9.8 15.2c.4 4.4 2.8 7 6.2 7s5.8-2.6 6.2-7c-1.8.9-4 1.2-6.2 1.2s-4.4-.3-6.2-1.2z" fill="#f2efe8" ${S}/>` +
      `<ellipse cx="16" cy="14.6" rx="1.7" ry="1.25" fill="#e89a84" ${ST}/>${eyeHero(12.6,2.5)}`,
    skaven: (sk) =>
      `<circle cx="9" cy="8.4" r="3" fill="${sk}" ${S}/><circle cx="9" cy="8.4" r="1.4" fill="#d98a92"/>` +
      `<circle cx="23" cy="8.4" r="3" fill="${sk}" ${S}/><circle cx="23" cy="8.4" r="1.4" fill="#d98a92"/>` +
      `<path d="M9.4 12.2c0-3.8 2.8-5.8 6.6-5.8s6.6 2 6.6 5.8c0 3.4-3.4 8-6.6 8.6-3.2-.6-6.6-5.2-6.6-8.6z" fill="${sk}" ${S}/>` +
      `${eyeGlow(12.2,2.6,'#ef4444')}<ellipse cx="16" cy="17.2" rx="1.4" ry="1.05" fill="#c96e7a" ${ST}/>` +
      `<path d="M15 18.6v2M17 18.6v2" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/>` +
      `<path d="M6.8 15.8l3 .4M7.2 17.8l2.8-.4M25.2 15.8l-3 .4M24.8 17.8l-2.8-.4" stroke="${K}" stroke-width=".85" stroke-linecap="round"/>`,
    skink: (sk,hr) =>
      `<path d="M11 8.4 8.2 3.8l4.2 2.6L16 2.8l3.6 3.6 4.2-2.6-2.8 4.6z" fill="${hr}" ${S}/>` +
      `<path d="M9.2 13.4c0-3.8 2.8-6 6.8-6s6.8 2.2 6.8 6c0 3.2-2.8 6-6.8 6.4-4-.4-6.8-3.2-6.8-6.4z" fill="${sk}" ${S}/>` +
      `${eyeSlit(12.6,2.8,'#fde047')}<path d="M12.4 17c2.2 1 5 1 7.2 0" fill="none" stroke="${K}" stroke-width="1.15" stroke-linecap="round"/>`,
    saurus: (sk,hr) =>
      `<path d="M9.8 8.4 7 4l4.4 2.4L16 3l4.6 3.4L25 4l-2.8 4.4z" fill="${hr}" ${S}/>` +
      `<path d="M8.4 12.8c0-4 3.2-6.6 7.6-6.6s7.6 2.6 7.6 6.6l-1.4 6.6-6.2 1.6-6.2-1.6z" fill="${sk}" ${S}/>` +
      `${eyeSlit(12.2,2.9,'#f59e0b')}<path d="M10.6 17.2h10.8" stroke="${K}" stroke-width="1.3"/>` +
      `<path d="M11.8 17.2l.9 2.1.9-2.1M18.4 17.2l.9 2.1.9-2.1" fill="#fff" ${ST}/>`,
    beast: (sk,hr) =>
      `<path d="M10 10C5.6 9.2 3.8 6 4.8 2.6c1.6 2.6 3.4 3.6 5.8 3.6zM22 10c4.4-.8 6.2-4 5.2-7.4-1.6 2.6-3.4 3.6-5.8 3.6z" fill="#e3d6be" ${S}/>` +
      `<path d="M9.2 12.8c0-4 3-6.4 6.8-6.4s6.8 2.4 6.8 6.4l-1.6 6.6-5.2 1.6-5.2-1.6z" fill="${sk}" ${S}/>` +
      `${eyeFierce(12.2,2.6,'#dc2626')}<ellipse cx="16" cy="17.2" rx="3.8" ry="2.4" fill="${hr}" ${ST}/>` +
      `<circle cx="14.6" cy="16.8" r=".7" fill="${K}"/><circle cx="17.4" cy="16.8" r=".7" fill="${K}"/>`,
    khornegor: (sk,hr) =>
      `<path d="M9.8 9.6C4.8 8.6 3.2 5 4.4 1.6c1.8 2.8 3.6 4 6 4zM22.2 9.6c5-1 6.6-4.6 5.4-8-1.8 2.8-3.6 4-6 4z" fill="#e6d6b5" ${S}/>` +
      `<path d="M9.2 12.8c0-4 3-6.4 6.8-6.4s6.8 2.4 6.8 6.4l-1.6 6.6-5.2 1.6-5.2-1.6z" fill="${sk}" ${S}/>` +
      `${eyeGlow(12.2,2.6,'#facc15')}<ellipse cx="16" cy="17.2" rx="3.8" ry="2.4" fill="${hr}" ${ST}/>` +
      `<path d="M14 18.4h4" stroke="#eab308" stroke-width="1.35" stroke-linecap="round"/>`,
    pestigor: (sk,hr) =>
      `<path d="M10.4 9.2C6.4 8 5 5 6.2 2c1.4 2.4 3 3.4 5 3.6zM21.6 9.2c2.4-.8 3.6-2.4 3.4-4.2l-3.8 1.4z" fill="#c7b992" ${S}/>` +
      `<path d="M9.2 12.8c0-4 3-6.4 6.8-6.4s6.8 2.4 6.8 6.4l-1.6 6.6-5.2 1.6-5.2-1.6z" fill="${sk}" ${S}/>` +
      `${eyeGlow(12.4,2.6,'#a3e635')}<circle cx="11.6" cy="16" r="1.3" fill="#c2d94e" ${ST}/>` +
      `<ellipse cx="16" cy="17.4" rx="3.6" ry="2.2" fill="${hr}" ${ST}/>`,
    skel: (sk,hr) =>
      `<path d="M9.8 12.4c0-4.4 2.8-6.8 6.2-6.8s6.2 2.4 6.2 6.8c0 2.4-1 4-2.4 5v2.8h-7.6v-2.8c-1.4-1-2.4-2.6-2.4-5z" fill="${sk}" ${S}/>` +
      `${eyeGlow(12.6,2.5,hr||'#fde047')}<path d="M16 14.8l-.9 1.6h1.8z" fill="${K}"/>` +
      `<path d="M13.6 18v2.2M16 18v2.2M18.4 18v2.2" stroke="${K}" stroke-width="1"/>`,
    zombie: (sk) =>
      `<path d="M9.4 13c0-4.2 3-6.6 6.6-6.6s6.6 2.4 6.6 6.6l-1.4 6.2-5.2 1.4-5.2-1.4z" fill="${sk}" ${S}/>` +
      `<path d="M11 8.4l4.4 2M12.6 8l-.9 2M14.4 9l-.9 2" stroke="${K}" stroke-width=".9" stroke-linecap="round"/>` +
      `<circle cx="13.2" cy="13" r="1.7" fill="#f7f5e8" stroke="${K}" stroke-width=".95"/><circle cx="13.2" cy="13.2" r=".7" fill="${K}"/>` +
      `<path d="M17.6 12.8l2.6 1.5M20.2 12.8l-2.6 1.5" stroke="${K}" stroke-width="1.1" stroke-linecap="round"/>` +
      `<path d="M12.8 17.4h6.4" stroke="${K}" stroke-width="1.2"/><path d="M16.6 17.4v2c0 .7 1.6.7 1.6 0v-2z" fill="#d96b78" ${ST}/>`,
    ghoul: (sk) =>
      `<path d="M9.6 12 4.8 10l4.2 4.4zM22.4 12l4.8-2-4.2 4.4z" fill="${sk}" ${S}/>` +
      `<path d="M9.4 13.2c0-3.8 2.8-6.4 6.6-6.4s6.6 2.6 6.6 6.4l-1.6 6-5 1.4-5-1.4z" fill="${sk}" ${S}/>` +
      `${eyeGlow(12.6,2.6,'#e2f564')}<path d="M12.2 17.2h7.6" stroke="${K}" stroke-width="1.2"/>` +
      `<path d="M13 17.2l.8 1.9.8-1.9M17.4 17.2l.8 1.9.8-1.9" fill="#fff" ${ST}/>`,
    vamp: (sk,hr) =>
      `<path d="M10 11.6 5.4 9.6l4.2 4.2zM22 11.6l4.6-2-4.2 4.2z" fill="${sk}" ${S}/>` +
      `<path d="M10 12.4c0-4.2 2.6-6.6 6-6.6s6 2.4 6 6.6c0 3.4-2.2 6.6-6 7.6-3.8-1-6-4.2-6-7.6z" fill="${sk}" ${S}/>` +
      `<path d="M10 11.2c.4-4 3-5.6 6-5.6s5.6 1.6 6 5.6c-1.6-1.6-3.6-2-6-.2-2.4-1.8-4.4-1.4-6 .2z" fill="${hr}" ${S}/>` +
      `${eyeGlow(13,2.5,'#ef4444')}<path d="M13.2 16.8h5.6" stroke="${K}" stroke-width="1.1"/>` +
      `<path d="M13.9 16.8l.7 1.9.7-1.9M16.7 16.8l.7 1.9.7-1.9" fill="#fff" ${ST}/>`,
    thrall: (sk,hr) =>
      `<path d="M10 12.2c0-4.2 2.6-6.4 6-6.4s6 2.2 6 6.4c0 3.2-1.6 6-3.8 7.2h-4.4c-2.2-1.2-3.8-4-3.8-7.2z" fill="${sk}" ${S}/>` +
      `<path d="M10.2 10.6c.8-3.4 3-5 5.8-5s5 1.6 5.8 5c-2.2-1.2-9.4-1.2-11.6 0z" fill="${hr}" ${S}/>` +
      `${eyeHero(12.6,2.4,'#581c87')}<path d="M14.4 16.4h3.2" stroke="${K}" stroke-width="1.1" stroke-linecap="round"/>` +
      `<circle cx="18.6" cy="19.6" r=".85" fill="#dc2626"/><circle cx="19.8" cy="20.8" r=".75" fill="#dc2626"/>`
  };

  // Sharp, distinctive Headgear & Crests aligned to heroic head (y=2..14)
  const HAT = {
    none: () => '',
    cap: (c,a) =>
      `<path d="M9.4 11.2c.4-4.2 3-6.4 6.6-6.4s6.2 2.2 6.6 6.4c-2.2-1.1-4.4-1.4-6.6-1.4s-4.4.3-6.6 1.4z" fill="${c}" ${S}/>` +
      `<path d="M16 4.8v5" stroke="${a}" stroke-width="1.4"/>`,
    pot: () =>
      `<path d="M8.8 10.8c.2-4.4 3-6.4 7.2-6.4s7 2 7.2 6.4z" fill="#64748b" ${S}/>` +
      `<path d="M7.2 10.8h17.6" stroke="${K}" stroke-width="1.6" stroke-linecap="round"/>` +
      `<path d="M14 4.4c0-1.4 4-1.4 4 0" fill="none" stroke="${K}" stroke-width="1.2"/>` +
      `<path d="M7.6 8.2c-1.4 0-1.6 2 0 2.2M24.4 8.2c1.4 0 1.6 2 0 2.2" fill="none" stroke="${K}" stroke-width="1.15"/>`,
    helm: (c,a) =>
      `<path d="M8.8 12.4c0-4.8 3.2-7.6 7.2-7.6s7.2 2.8 7.2 7.6c-1.8-1.6-4.2-2.2-7.2-2.2s-5.4.6-7.2 2.2z" fill="${c}" ${S}/>` +
      `<path d="M14.6 5h2.8v5.2h-2.8z" fill="${a}" ${ST}/>`,
    bhelm: (c,a) =>
      `<path d="M8.8 12.4c0-4.8 3.2-7.6 7.2-7.6s7.2 2.8 7.2 7.6c-1.8-1.6-4.2-2.2-7.2-2.2s-5.4.6-7.2 2.2z" fill="${c}" ${S}/>` +
      `<path d="M10.4 7.4 6.6 3l5.4 2.4zM21.6 7.4 25.4 3 20 5.4z" fill="${a}" ${ST}/>` +
      `<path d="M14.7 4.8h2.6v5.4h-2.6z" fill="${a}" ${ST}/>`,
    whelm: (c,a) =>
      `<path d="M9.4 11.4c.4-4.2 3-6.4 6.6-6.4s6.2 2.2 6.6 6.4c-2-1.2-4.2-1.6-6.6-1.6s-4.6.4-6.6 1.6z" fill="${c}" ${S}/>` +
      `<path d="M9.8 9.2 4.4 3.6l5.8 2zM22.2 9.2l5.4-5.6-5.8 2z" fill="${a}" ${ST}/>`,
    band: (c,a) =>
      `<path d="M9.4 10c2.2-1 11-1 13.2 0v2.2c-2.2-1-11-1-13.2 0z" fill="${c}" ${ST}/>` +
      `<path d="M22.4 10.6l3.8 2.4-2.2 1.2-1.8-1.8" fill="${a}" ${ST}/>`,
    knight: (c,a) =>
      `<path d="M16 1.2c3 0 4.8 1.6 5.2 4.4H10.8c.4-2.8 2.2-4.4 5.2-4.4z" fill="${a}" ${ST}/>` +
      `<path d="M9.4 5.6h13.2v11l-6.6 3.2-6.6-3.2z" fill="${c}" ${S}/>` +
      `<path d="M11 11.2h10v2H11z" fill="${K}"/><path d="M16 6.8v11.6" stroke="${a}" stroke-width="1.4"/>`,
    grail: (c) =>
      `<path d="M12.2 1.4h7.6l-1.8 4.2h-4z" fill="#eab308" ${ST}/>` +
      `<path d="M9.4 5.6h13.2v11l-6.6 3.2-6.6-3.2z" fill="${c}" ${S}/>` +
      `<path d="M11 11.2h10v2H11z" fill="${K}"/><path d="M11.2 7.6h9.6" stroke="#eab308" stroke-width="1.5"/>`,
    cavalier: (c,a) =>
      `<path d="M19.8 5.8c3.2-3 6.6-3.2 7.8-.2-1.6 2.2-4.2 2.8-6.8 2.4z" fill="${a}" ${ST}/>` +
      `<path d="M5.4 10.2c3.8-1.6 17.4-1.6 21.2 0l-2-1.2-1.4-4.6H8.8L7.4 9z" fill="${c}" ${S}/>`,
    witch: (c,a) =>
      `<path d="M7.6 17.4c-1.2-7.2 2.4-12.4 8.4-12.4s9.6 5.2 8.4 12.4l-1.6-5.4c-2-1.6-11.6-1.6-13.6 0z" fill="${c}" ${S}/>` +
      `<path d="M11.4 9 13.6 5.4 16 8l2.4-2.6L20.6 9z" fill="${a}" ${ST}/>`,
    assassin: (c,a) =>
      `<path d="M9.2 12c.2-4.8 3-7.2 6.8-7.2s6.6 2.4 6.8 7.2c-2-1.2-4.4-1.4-6.8-1.4s-4.8.2-6.8 1.4z" fill="${c}" ${S}/>` +
      `<path d="M9.8 14.8c2.2 1.2 10.2 1.2 12.4 0-.6 3.2-2.8 4.8-6.2 4.8s-5.6-1.6-6.2-4.8z" fill="${c}" ${ST}/>` +
      `<path d="M11.2 9.8h9.6" stroke="${a}" stroke-width="1.2"/>`,
    gnomecap: (c,a) =>
      `<path d="M8.6 11.4c.6-5 3.6-8.8 9-9.4-1.4 2.4-1 5 6.4 9.4-4-1.2-11.4-1.2-15.4 0z" fill="${c}" ${S}/>` +
      `<circle cx="17.8" cy="2.6" r="1.4" fill="${a}" ${ST}/>`,
    wizhat: (c,a) =>
      `<path d="M5.6 10.8c5-1.6 15.8-1.6 20.8 0l-4-1.4-5.4-8-6.4 8z" fill="${c}" ${S}/>` +
      `<path d="M16 5.8l.7 1.3 1.3.5-1.3.5-.7 1.3-.6-1.3-1.3-.5 1.3-.5z" fill="${a}"/>`,
    cdhat: (c,a) =>
      `<path d="M9.2 11 10.8 1.6h10.4L22.8 11z" fill="${c}" ${S}/>` +
      `<path d="M10.2 4.8h11.6M9.6 8h12.8" stroke="${a}" stroke-width="1.35"/>` +
      `<path d="M9.8 9.6c-2.6-.2-4.2-2-4-4.4 1 1.6 2.2 2.4 4.2 2.6zM22.2 9.6c2.6-.2 4.2-2 4-4.4-1 1.6-2.2 2.4-4.2 2.6z" fill="${a}" ${ST}/>`,
    cdflame: (c,a) =>
      `<path d="M16 .8c2 1.6 2.8 3.6 1.8 5.2.9-.6 1.7-1.4 2-2.6 1.4 1.6 1.4 4-.6 5.4h-6.4c-2-1.4-2-3.8-.6-5.4.3 1.2 1.1 2 2 2.6-1-1.6-.2-3.6 1.8-5.2z" fill="#f97316" ${ST}/>` +
      `<path d="M9.4 11.4 11 6.2h10l1.6 5.2z" fill="${c}" ${S}/><path d="M10.2 8.8h11.6" stroke="${a}" stroke-width="1.3"/>`,
    // Iconic tall Khorne Berzerker "bunny-ear" helmet!
    khorne: (c,a) =>
      `<path d="M9.6 12.2 5.4 1.4l4.8 1.4L12.6 8h6.8l2.4-5.2 4.8-1.4-4.2 10.8c-2.2-1.2-10.6-1.2-12.8 0z" fill="${c}" ${S}/>` +
      `<path d="M7.2 3.2 10.6 9M24.8 3.2 21.4 9" stroke="${a}" stroke-width="1.3" stroke-linecap="round"/>` +
      `<path d="M13 7.6h6l-1.2 3.6h-3.6z" fill="${a}" ${ST}/>`,
    viking: (c,a) =>
      `<path d="M9.2 9.8C6 9 4.4 6.4 5 3c1.2 2.4 2.8 3.4 4.8 3.6zM22.8 9.8c3.2-.8 4.8-3.4 4.2-6.8-1.2 2.4-2.8 3.4-4.8 3.6z" fill="#f1ead8" ${S}/>` +
      `<path d="M9 11.8c.4-4.4 3.2-6.8 7-6.8s6.6 2.4 7 6.8c-2.2-1.2-4.6-1.6-7-1.6s-4.8.4-7 1.6z" fill="${c}" ${S}/>` +
      `<path d="M16 5v5.2" stroke="${a}" stroke-width="1.4"/>`,
    valkyrie: (c,a) =>
      `<path d="M9.4 9.6 3.2 2.8l6.8 2.6zM22.6 9.6l6.2-6.8-6.8 2.6z" fill="#f8fafc" ${S}/>` +
      `<path d="M9.2 11.6c.4-4.2 3-6.4 6.8-6.4s6.4 2.2 6.8 6.4c-2.2-1.2-4.4-1.6-6.8-1.6s-4.6.4-6.8 1.6z" fill="${c}" ${S}/>` +
      `<path d="M14.8 5.4h2.4v4.8h-2.4z" fill="${a}"/>`,
    eagle: (c,a) =>
      `<path d="M8.2 10.6 5.2 4l4.6 3.4L12.6 2 16 6.4 19.4 2l2.8 5.4L26.8 4l-3 6.6c-2.4-1.2-13.2-1.2-15.6 0z" fill="${a}" ${S}/>` +
      `<path d="M9.4 9.8h13.2v1.8H9.4z" fill="${c}" ${ST}/>`,
    python: (c,a) =>
      `<path d="M8.8 11.6c.4-4.8 3.4-7.4 7.2-7.4s6.8 2.6 7.2 7.4c-2.2-1.4-4.4-2-7.2-2s-5 .6-7.2 2z" fill="${c}" ${S}/>` +
      `<path d="M16 2.8l2.4 3.6L16 8.4l-2.4-2z" fill="${a}" ${ST}/>`,
    piranha: (c,a) =>
      `<path d="M16 1.4c3 1.8 4.4 4.6 4 8.6-1.4-.6-2.6-.8-4-.8s-2.6.2-4 .8c-.4-4 1-6.8 4-8.6z" fill="${a}" ${S}/>` +
      `<path d="M9.4 10h13.2v1.8H9.4z" fill="${c}" ${ST}/>`,
    jaguar: (c,a) =>
      `<path d="M9 10.2 7.6 4.8l4 2.4h8.8l4-2.4L23 10.2c-2.4-1.2-11.6-1.2-14 0z" fill="${c}" ${S}/>` +
      `<circle cx="12.6" cy="8.2" r=".95" fill="${a}"/><circle cx="16" cy="7.4" r="1.05" fill="${a}"/><circle cx="19.4" cy="8.2" r=".95" fill="${a}"/>`,
    phoenix: (c,a) =>
      `<path d="M16 1 20.6 7.8l3.6-3.8-1 7.6c-2-1.2-12.4-1.2-14.4 0l-1-7.6 3.6 3.8z" fill="${c}" ${S}/>` +
      `<path d="M16 3.2v6.2" stroke="${a}" stroke-width="1.4"/>`,
    dragon: (c,a) =>
      `<path d="M9.2 11 4.6 3.2l6 3.8L16 1.4 21.4 7l6-3.8-4.6 7.8c-2.2-1.2-11.4-1.2-13.6 0z" fill="${c}" ${S}/>` +
      `<path d="M14.5 5.4h3v4.4h-3z" fill="${a}"/>`,
    lion: () =>
      `<path d="M7.6 13.6c-.8-5.2 2.8-9 8.4-9s9.2 3.8 8.4 9l-1.6-3c-2-1.4-11.6-1.4-13.6 0z" fill="#f5efe2" ${S}/>` +
      `<circle cx="11.4" cy="6.2" r="1.8" fill="#f5efe2" ${ST}/><circle cx="20.6" cy="6.2" r="1.8" fill="#f5efe2" ${ST}/>` +
      `<path d="M6.4 19.6 8.8 25l3.2-2.4L16 25.4l4-2.8 3.2 2.4 2.4-5.4" fill="none" stroke="#f5efe2" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
    crown: (c) =>
      `<path d="M10 9.6 8.8 4l3.8 2.8L16 2.8l3.4 4L23.2 4 22 9.6z" fill="${c}" ${S}/>`,
    nemes: (c,a) =>
      `<path d="M6.4 19.6 8.4 6.4c2.2-2 13-2 15.2 0l2 13.2-3.4-.6-.8-8.2H10.6l-.8 8.2z" fill="${c}" ${S}/>` +
      `<path d="M9 8.2h14M8.4 11.4h15.2" stroke="${a}" stroke-width="1.3"/>`,
    chaoshelm: (c,a) =>
      `<path d="M9.2 9.8 5 3l5.8 3.8zM22.8 9.8 27 3l-5.8 3.8z" fill="#e5dcc8" ${S}/>` +
      `<path d="M8.8 12.6c0-4.8 3.2-7.6 7.2-7.6s7.2 2.8 7.2 7.6c-1.8-1.6-4.4-2.2-7.2-2.2s-5.4.6-7.2 2.2z" fill="${c}" ${S}/>` +
      `<path d="M15 5h2v6.2h-2z" fill="${a}"/>`,
    collar: (c) =>
      `<path d="M7.6 22.6 4.4 12.6l5 3zM24.4 22.6l3.2-10-5 3z" fill="${c}" ${S}/>`
  };

  // Prominent, crisp Role Props
  const PROP = {
    none: () => '',
    ball: () =>
      `<g transform="translate(23.2 23.6) rotate(-32)"><ellipse cx="0" cy="0" rx="5.2" ry="3.2" fill="#92400e" ${ST}/><path d="M-2.2 0h4.4M-1.1-1.1v2.2M1.1-1.1v2.2" stroke="#fff" stroke-width=".95" stroke-linecap="round"/></g>`,
    wing: (a) =>
      `<path d="M20.2 24.4c2.8-3 6.6-3.8 9.4-2.8-1.2 1.6-2.4 2.6-4.2 3 1.6.4 2.6 1.2 3 2.4-2.6.9-6 .4-8.2-1.6z" fill="${a||'#facc15'}" ${ST}/>`,
    spike: (a) =>
      `<path d="M21 21.4 29.6 18.8l-4 5.8 4 2.6-7.8-.6z" fill="${a||'#cbd5e1'}" ${ST}/>`,
    shield: (a) =>
      `<path d="M21 19h8.2v5c0 3-2 5-4.1 5.8-2.1-.8-4.1-2.8-4.1-5.8z" fill="${a||'#94a3b8'}" ${ST}/><path d="M25.1 20.6v7.2" stroke="${K}" stroke-width="1.15"/>`,
    dagger: () =>
      `<path d="M29.8 14.8c-4.4 1.4-7 4.4-7.8 8.2l2.8 1.4c.8-3 2.8-6 5-9.6z" fill="#e2e8f0" ${ST}/><path d="M21.4 22.6l4 2.2M23 24l-1.6 3.4" stroke="${K}" stroke-width="1.45" stroke-linecap="round"/>`,
    daggers: () =>
      `<path d="M29.4 14.6c-4 1.6-6.6 4.4-7.4 8l2.6 1.2c.8-2.8 2.6-5.8 4.8-9.2zM2.6 14.6c4 1.6 6.6 4.4 7.4 8l-2.6 1.2c-.8-2.8-2.6-5.8-4.8-9.2z" fill="#e2e8f0" ${ST}/>`,
    star: () =>
      `<path d="M25.2 16.8l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2z" fill="#facc15" ${ST}/><circle cx="28" cy="14.4" r="1.1" fill="#fde047"/>`,
    crook: () =>
      `<path d="M25.2 29.6V17.4c0-2.2 1.6-3.4 3.1-2.8 1.2.4 1.6 1.8 1 2.8" fill="none" stroke="#b45309" stroke-width="1.9" stroke-linecap="round"/>`,
    flame: () =>
      `<path d="M25.8 15.6c2.8 3 4.2 6.2 2.4 9.6-1 1.8-2.8 2.4-4.4 1.8-2-.6-2.8-3-2.2-5.4.6 1.2 1.4 1.6 2 1.4-.6-2.4.4-5.4 2.2-7.4z" fill="#f97316" ${ST}/><path d="M25.8 20.6c1 1.4 1.4 3 .4 4.2-.8.8-1.8.4-1.8-.8.6.4 1-.4 1.4-3.4z" fill="#fef08a"/>`,
    claw: () =>
      `<path d="M21 20 29.2 17.2M21.4 23l7.6-1.8M21.8 26l6.4-.8" stroke="#f8fafc" stroke-width="1.65" stroke-linecap="round"/>`
  };

  /* ---------- Full-canvas bespoke sculpt illustrations for 38 iconic Blood Bowl characters ---------- */
  const SCULPT = {
    // FANATIC: UNMISTAKABLE WHIRLWIND OF DEATH spinning with a massive spiked iron ball & chain!
    'Fanatic': () =>
      // Cyclone whirlwind rings behind & around the spinning goblin
      `<path d="M2.2 23.4C4.4 28.4 15.6 30 26.8 25.4" fill="none" stroke="#93c5fd" stroke-width="2" stroke-linecap="round"/>` +
      `<path d="M3 16.4C5.4 22.6 18 24.4 29 19.2" fill="none" stroke="#e0e7ff" stroke-width="1.9" stroke-linecap="round" stroke-dasharray="6 2.8"/>` +
      `<path d="M4.2 9.4C8.4 4.6 18.8 3.6 26.4 7.4" fill="none" stroke="#93c5fd" stroke-width="1.8" stroke-linecap="round"/>` +
      `<path d="M6.4 27.6c4.2 2.2 11.4 2.4 16.4.4" fill="none" stroke="#60a5fa" stroke-width="1.4" stroke-linecap="round"/>` +
      // Spinning Night Goblin in the eye of the vortex (tilted dynamically)
      `<g transform="rotate(-11 11 16)">` +
      `<path d="M11 4.8C6.6 8.2 4.6 14.4 5.2 22.2l6.8 2.2 5.6-2.4c.2-6.4-1.4-12.8-6.6-17.2z" fill="#4338ca" ${S}/>` +
      `<path d="M7 15c1.4-2.4 5.6-2.4 7 0-1.6 1.8-5.4 1.8-7 0z" fill="#0f1116"/>` +
      `<circle cx="9.2" cy="14.7" r=".95" fill="#facc15"/><circle cx="11.8" cy="14.7" r=".95" fill="#facc15"/>` +
      `</g>` +
      // Heavy taut steel chain whipping outward
      `<path d="M14.6 18.4 21.8 14.4" stroke="${K}" stroke-width="3.2" stroke-linecap="round"/>` +
      `<path d="M14.6 18.4 21.8 14.4" stroke="#e2e8f0" stroke-width="1.8" stroke-dasharray="2.2 1.8" stroke-linecap="round"/>` +
      // MASSIVE spiked iron wrecking ball smashing right with speed streaks
      `<path d="M24 6.2 24.8 9.2M24 19.6 24.8 22.6M17.2 13.8l2.8.6M28.6 13.8l2.8.6M18.8 8.8l2.2 2.2M27.4 17.4l2.2 2.2M29.4 8.8l-2.2 2.2M20.8 17.4l-2.2 2.2" stroke="#cbd5e1" stroke-width="1.6" stroke-linecap="round"/>` +
      `<circle cx="24.2" cy="14.2" r="5.3" fill="#334155" ${S}/>` +
      `<path d="M21.4 11.8a3.4 3.4 0 0 1 4.4-.6" fill="none" stroke="#94a3b8" stroke-width="1.4" stroke-linecap="round"/>` +
      `<circle cx="22.4" cy="12.6" r="1.2" fill="#e2e8f0"/>`,

    // LOONEY: crazed goggle-eyed goblin bracing a HUGE revving chainsaw with teeth & sparks!
    'Looney': () =>
      `<path d="M5 10.2 1.2 8l3.6 4.4zM16.2 10.2 20 8l-3.6 4.4z" fill="#6ea336" ${S}/>` +
      `<path d="M5.4 11.4c0-3.4 2.4-5.4 5.2-5.4s5.2 2 5.2 5.4c0 2.8-2 5-5.2 5.4-3.2-.4-5.2-2.6-5.2-5.4z" fill="#6ea336" ${S}/>` +
      `<circle cx="8.6" cy="10.8" r="1.9" fill="#7dd3fc" ${ST}/><circle cx="12.6" cy="10.8" r="1.9" fill="#7dd3fc" ${ST}/>` +
      `<path d="M8.4 14.2c1.4 1 3 1 4.4 0" fill="none" stroke="${K}" stroke-width="1.15" stroke-linecap="round"/>` +
      `<path d="M3.6 29.8c.6-6.2 2.8-9.2 6.8-9.2s6.2 3 6.8 9.2z" fill="#7f1d1d" ${S}/>` +
      // Exhaust puff + chunky crimson engine body
      `<circle cx="5.2" cy="17.2" r="1.8" fill="#cbd5e1" opacity=".75"/>` +
      `<rect x="4.8" y="19.6" width="9.6" height="7.6" rx="1.6" fill="#dc2626" ${S}/>` +
      `<path d="M6.6 21.8h6M6.6 24.4h6" stroke="#facc15" stroke-width="1.1"/>` +
      // Huge diagonal steel chainsaw bar + jagged teeth + bright yellow sparks
      `<path d="M13.8 20.6 28.4 9.6c1.6-1 3 .6 1.8 2.4L15 26.2z" fill="#e2e8f0" ${S}/>` +
      `<path d="M16.4 18l1-2.4M19.8 15.4l1-2.4M23.2 12.8l1-2.4M26.6 10.2l1-2.4M19.2 23.2l2.2.8M22.8 20.4l2.2.8M26.4 17.4l2.2.8" stroke="${K}" stroke-width="1.25" stroke-linecap="round"/>` +
      `<path d="M27.6 5.2l1.2 2.4 2.4-1-1.4 2.2 2.2 1.4-2.6.4" fill="none" stroke="#facc15" stroke-width="1.5" stroke-linecap="round"/>`,

    // BOMMA: crazed goblin hefting a giant round sizzling iron bomb overhead!
    'Bomma': () =>
      // Giant round bomb held high overhead
      `<circle cx="16" cy="10.2" r="7.4" fill="#1e293b" ${S}/>` +
      `<path d="M11.6 7.4a4.8 4.8 0 0 1 5.2-1.8" fill="none" stroke="#64748b" stroke-width="1.6" stroke-linecap="round"/>` +
      `<rect x="14.2" y="1.4" width="3.6" height="2.4" rx=".6" fill="#475569" ${ST}/>` +
      `<path d="M17.8 2.4c3.2-1 5.6 0 7.4 2.2" fill="none" stroke="#d4a373" stroke-width="1.6" stroke-linecap="round"/>` +
      `<path d="M25.6 5.2 27.2 1.6l.6 3.2 3-.2-2.2 2 1.8 2.4-3-1-1.4 2.4-.2-3z" fill="#f97316"/><circle cx="26" cy="5.4" r="1.4" fill="#fef08a"/>` +
      // Goblin head & raised arms below gripping the bomb
      `<path d="M7.6 24.4 5.4 16.2l3.8 2.2M24.4 24.4l2.2-8.2-3.8 2.2" fill="none" stroke="#6ea336" stroke-width="2.6" stroke-linecap="round"/>` +
      `<path d="M10.4 22.8 5.2 20.8l4.4 4.4zM21.6 22.8l5.2-2-4.4 4.4z" fill="#6ea336" ${S}/>` +
      `<ellipse cx="16" cy="24.2" rx="5.6" ry="5" fill="#6ea336" ${S}/>` +
      `${eyeFierce(23.4,2.2,'#ef4444')}<path d="M13.2 26.8c1.6 1.2 4 1.2 5.6 0z" fill="#fff" ${ST}/>`,

    // DOOM DIVER: aviator goblin soaring head-first with giant bat-glider wings!
    'Doom Diver': () =>
      `<path d="M1.4 10.4C6.6 6.2 11.2 7.8 16 12c4.8-4.2 9.4-5.8 14.6-1.6l-3.8 13.4c-3.2-2-6.6-2.4-10.8 0-4.2-2.4-7.6-2-10.8 0z" fill="#a16207" ${S}/>` +
      `<path d="M16 12 6 22.4M16 12l10 10.4M16 12v11.6" stroke="${K}" stroke-width="1.15"/>` +
      `<ellipse cx="16" cy="14" rx="5.6" ry="5.2" fill="#6ea336" ${S}/>` +
      `<path d="M10.4 11.4c.6-3.2 2.8-4.8 5.6-4.8s5 1.6 5.6 4.8z" fill="#78350f" ${ST}/>` +
      `<circle cx="13.4" cy="13.2" r="2.2" fill="#7dd3fc" ${ST}/><circle cx="18.6" cy="13.2" r="2.2" fill="#7dd3fc" ${ST}/>` +
      `<path d="M13.6 17.4c1.6 1 3.2 1 4.8 0" fill="none" stroke="${K}" stroke-width="1.2" stroke-linecap="round"/>`,

    // POGOER: bouncing goblin riding a giant coiled steel pogo stick!
    'Pogoer': () =>
      `<path d="M16 12v17.4M10 16.2h12" stroke="#eab308" stroke-width="2.3" stroke-linecap="round"/>` +
      `<path d="M13 22.4l6 1.5-6 1.6 6 1.5" fill="none" stroke="#f8fafc" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M10.4 29.6c3.4 1.2 7.8 1.2 11.2 0" fill="none" stroke="#94a3b8" stroke-width="1.2" stroke-linecap="round"/>` +
      `<path d="M10 9 4.6 6.8l4.8 4.8zM22 9l5.4-2.2-4.8 4.8z" fill="#6ea336" ${S}/>` +
      `<ellipse cx="16" cy="10" rx="6" ry="5.4" fill="#6ea336" ${S}/>` +
      `<path d="M10.2 8.4c.6-3.6 2.8-5.6 5.8-5.6s5.2 2 5.8 5.6c-2-.9-9.6-.9-11.6 0z" fill="#ca8a04" ${S}/>` +
      `${eyeFierce(9.8,2.2,'#ef4444')}<path d="M13.2 13c1.8 1.2 3.8 1.2 5.6 0" fill="none" stroke="${K}" stroke-width="1.15" stroke-linecap="round"/>`,

    // 'OOLIGAN: punk-mohawk hooligan goblin roaring through a brass megaphone!
    "'Ooligan": () =>
      `<path d="M14.4 2 16 7.8 18.6 3l-1 5.6h-4.4l-.8-5z" fill="#ef4444" ${ST}/>` +
      `<path d="M8.6 12.6 2.8 10.2l5 5.2zM22.2 12.6l5-2.2-4.4 5z" fill="#6ea336" ${S}/>` +
      `<ellipse cx="15.4" cy="13.4" rx="6.2" ry="5.6" fill="#6ea336" ${S}/>` +
      `${eyeFierce(12.8,2.4,'#ef4444')}` +
      `<path d="M7.6 30c.6-6.2 3.2-9.2 7.8-9.2s7.2 3 7.8 9.2z" fill="#7f1d1d" ${S}/>` +
      `<path d="M10 21.4h10.8v2.8H10z" fill="#facc15" ${ST}/><path d="M12.6 21.4v2.8M15.4 21.4v2.8M18.2 21.4v2.8" stroke="#991b1b" stroke-width="1.2"/>` +
      `<path d="M17.8 20.6 28.6 14.2v11.2l-10.8-2.8z" fill="#eab308" ${S}/>` +
      `<path d="M29.4 16l1.8-1M29.6 19.8h2M29.4 23.6l1.8 1" stroke="#facc15" stroke-width="1.5" stroke-linecap="round"/>`,

    // CAVE SQUIG: huge bouncing red jaw-ball monster with razor fangs & clawed feet!
    'Cave Squig': () =>
      `<path d="M10.6 24.6l-2 4.8h4l1.2-3.6M21.4 24.6l2 4.8h-4l-1.2-3.6" fill="#991b1b" ${S}/>` +
      `<path d="M11.8 5.4 13.6 2 16 4.8 18.4 2l1.8 3.4" fill="#facc15" ${ST}/>` +
      `<circle cx="16" cy="14.6" r="10.4" fill="#dc2626" ${S}/>` +
      `${eyeFierce(9.6,3.4,'#facc15')}` +
      `<path d="M7.4 14.2c5.2 1.8 12 1.8 17.2 0-.4 6-3.8 9.4-8.6 9.4s-8.2-3.4-8.6-9.4z" fill="#450a0a" ${ST}/>` +
      `<path d="M9.2 14.8l1.5 3.4 1.5-3M14.4 15.4l1.6 3.6 1.6-3.6M19.8 15l1.5 3 1.5-3.4M11.6 22.8l1.2-2.6 1.2 2.6M18 22.8l1.2-2.6 1.2 2.6" fill="#fff" ${ST}/>`,

    // SQUIG HOPPER: hooded Night Goblin perched astride a bounding red Cave Squig!
    'Squig Hopper': () =>
      `<path d="M10 26.8l-2 3.2h3.6M22 26.8l2 3.2h-3.6" stroke="${K}" stroke-width="1.7" stroke-linecap="round"/>` +
      `<circle cx="16" cy="19.8" r="8.2" fill="#dc2626" ${S}/>` +
      `<path d="M9.4 20c4 1.4 9.2 1.4 13.2 0-.4 4.2-3 6.6-6.6 6.6s-6.2-2.4-6.6-6.6z" fill="#450a0a" ${ST}/>` +
      `<path d="M11 20.4l1.2 2.4 1.2-2.2M14.8 20.8l1.2 2.6 1.2-2.6M18.6 20.6l1.2 2.2 1.2-2.4" fill="#fff" ${ST}/>` +
      `<circle cx="13" cy="16.4" r="1.15" fill="#facc15"/><circle cx="19" cy="16.4" r="1.15" fill="#facc15"/>` +
      // Hooded rider perched on top with lance/prodder
      `<path d="M21 12.6 28.4 4.2" stroke="#eab308" stroke-width="1.6" stroke-linecap="round"/>` +
      `<path d="M16 1.8 10.2 12.6h11.6z" fill="#343c5e" ${S}/>` +
      `<path d="M12.2 11.4c1.2-1.8 6.4-1.8 7.6 0-1.6 1.2-6 1.2-7.6 0z" fill="#0f1116"/>` +
      `<circle cx="14.4" cy="10.4" r=".9" fill="#facc15"/><circle cx="17.6" cy="10.4" r=".9" fill="#facc15"/>`,

    // SQUIG HERDER: Night Goblin jabbing a gleaming 3-pronged squig-prodder trident!
    'Squig Herder': () =>
      `<path d="M5 30c1-6.4 3.8-9.2 8.6-9.2s7.6 2.8 8.6 9.2z" fill="#343c5e" ${S}/>` +
      `<path d="M13.6 2.6c-5 3.4-7.8 8.6-7.8 15 0 1.8 1 3.4 2.8 3.8h10c1.8-.4 2.8-2 2.8-3.8 0-6.4-2.8-11.6-7.8-15z" fill="#3b4368" ${S}/>` +
      `<path d="M8.4 17.4c.5-3.6 2.4-5.4 5.2-5.4s4.7 1.8 5.2 5.4c-1.6 1.8-8.8 1.8-10.4 0z" fill="#0f1116"/>` +
      `<circle cx="11.6" cy="15" r="1" fill="#facc15"/><circle cx="15.6" cy="15" r="1" fill="#facc15"/>` +
      `<path d="M23.4 30 26.8 6.2M23.4 11.4l.8-5.4M29.4 11.6l-.4-5.4M23.2 11.4h6.4" fill="none" stroke="#eab308" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>`,

    // SQUIG WRANGLER: Night Goblin whirling a heavy iron chain & capture-ring!
    'Squig Wrangler': () =>
      `<path d="M4.8 30c1-6.4 3.8-9.2 8.6-9.2s7.6 2.8 8.6 9.2z" fill="#312e81" ${S}/>` +
      `<path d="M13.4 2.6c-5 3.4-7.8 8.6-7.8 15 0 1.8 1 3.4 2.8 3.8h10c1.8-.4 2.8-2 2.8-3.8 0-6.4-2.8-11.6-7.8-15z" fill="#4338ca" ${S}/>` +
      `<path d="M8.2 17.4c.5-3.6 2.4-5.4 5.2-5.4s4.7 1.8 5.2 5.4c-1.6 1.8-8.8 1.8-10.4 0z" fill="#0f1116"/>` +
      `<circle cx="11.4" cy="15" r="1" fill="#f97316"/><circle cx="15.4" cy="15" r="1" fill="#f97316"/>` +
      `<path d="M19.8 23.2c4.8-1.4 8.6-5.2 8.8-10.2" fill="none" stroke="#e2e8f0" stroke-width="2" stroke-dasharray="2.4 1.4" stroke-linecap="round"/>` +
      `<circle cx="26.2" cy="9.6" r="3.6" fill="none" stroke="#f97316" stroke-width="1.8"/>`,

    // FUN HOPPA: tiny crazy-grinning Snotling bouncing on a coiled spring!
    'Fun Hoppa': () =>
      `<path d="M16 13.6v16M11 17h10" stroke="#facc15" stroke-width="2.1" stroke-linecap="round"/>` +
      `<path d="M13.4 23l5.2 1.3-5.2 1.5 5.2 1.3" fill="none" stroke="#f8fafc" stroke-width="1.45" stroke-linecap="round"/>` +
      `<path d="M10.4 9.2 4.8 6.8l4.8 4.6zM21.6 9.2l5.6-2.4-4.8 4.6z" fill="#82b83a" ${S}/>` +
      `<circle cx="16" cy="10.2" r="5.4" fill="#82b83a" ${S}/>` +
      `${eyeFierce(9.6,2.1,'#ef4444')}<path d="M13.2 12.6c1.6 1.4 4 1.4 5.6 0z" fill="#fff" ${ST}/>`,

    // STILTY RUNNA: tiny Snotling towering high on two long wooden stilts!
    'Stilty Runna': () =>
      `<path d="M11.6 15.8 8.8 30.2M20.4 15.8 23.2 30.2M8.4 22.4h4.8M18.8 22.4h4.8" stroke="#b45309" stroke-width="2.1" stroke-linecap="round"/>` +
      `<path d="M11 18.6h10l-.8-5.4h-8.4z" fill="#a14020" ${S}/>` +
      `<path d="M10.8 8.4 5.2 6.2l4.8 4.6zM21.2 8.4l5.6-2.2-4.8 4.6z" fill="#82b83a" ${S}/>` +
      `<circle cx="16" cy="9.4" r="5.2" fill="#82b83a" ${S}/>` +
      `${eyeFierce(8.8,2,'#ef4444')}<path d="M13.4 11.6c1.6 1.2 3.6 1.2 5.2 0z" fill="#fff" ${ST}/>`,

    // FUNGUS FLINGA: cheeky Snotling hurling a giant spotted magic mushroom with spore puff!
    'Fungus Flinga': () =>
      `<circle cx="6.2" cy="9.4" r="2.2" fill="#a3e635" opacity=".6"/><circle cx="27.6" cy="14.6" r="1.8" fill="#a3e635" opacity=".55"/>` +
      `<path d="M7.6 11.4C8.4 4.2 12.8 1.6 18 2c5.2.4 8.4 3.6 9 9z" fill="#dc2626" ${S}/>` +
      `<circle cx="13.2" cy="6.6" r="1.5" fill="#fff"/><circle cx="18.6" cy="4.8" r="1.35" fill="#fff"/><circle cx="22.6" cy="7.6" r="1.5" fill="#fff"/>` +
      `<rect x="15" y="11" width="5" height="6.4" rx="1.4" fill="#f5efe2" ${S}/>` +
      `<path d="M8.6 25.4 6.6 17.6M20.6 25.4l2.4-7.4" stroke="#82b83a" stroke-width="2.4" stroke-linecap="round"/>` +
      `<path d="M9.8 22.8 4.6 20.6l4.4 4.4zM20.2 22.8l5-2.2-4.2 4.4z" fill="#82b83a" ${S}/>` +
      `<circle cx="15" cy="24" r="5.2" fill="#82b83a" ${S}/>` +
      `${eyeFierce(23.2,2.1,'#ef4444')}<path d="M12.4 26.2c1.6 1.2 3.6 1.2 5.2 0z" fill="#fff" ${ST}/>`,

    // PUMP WAGON: rickety wooden battle-cart with spiked ram, big wheels & tiny Snotling crew!
    'Pump Wagon': () =>
      `<path d="M5.4 10.6h21.2l-2 10.6H7.4z" fill="#92400e" ${S}/>` +
      `<path d="M10.4 10.6v10.6M16 10.6v10.6M21.6 10.6v10.6M4.4 15h23.2" stroke="${K}" stroke-width="1.15"/>` +
      `<path d="M2.2 13.8 5.8 12.2v4.8L2.2 15.6zM29.8 13.8 26.2 12.2v4.8l3.6-1.4z" fill="#e2e8f0" ${ST}/>` +
      `<path d="M11.6 7.4 8 5.8l3 3.2zM20.4 7.4 24 5.8l-3 3.2z" fill="#82b83a" ${ST}/>` +
      `<circle cx="16" cy="7.6" r="4.2" fill="#82b83a" ${S}/><circle cx="14.5" cy="7.2" r=".85" fill="#ef4444"/><circle cx="17.5" cy="7.2" r=".85" fill="#ef4444"/>` +
      `<circle cx="8.8" cy="24.4" r="5" fill="#57534e" ${S}/><circle cx="23.2" cy="24.4" r="5" fill="#57534e" ${S}/>` +
      `<circle cx="8.8" cy="24.4" r="1.6" fill="#eab308"/><circle cx="23.2" cy="24.4" r="1.6" fill="#eab308"/>`,

    // DEATHROLLER: massive spiked dwarven steamroller + puffing smokestack + bearded driver!
    'Deathroller': () =>
      `<circle cx="24.6" cy="2.2" r="2" fill="#cbd5e1" opacity=".8"/><circle cx="27.2" cy="3.6" r="1.4" fill="#94a3b8" opacity=".65"/>` +
      `<rect x="21.2" y="3.8" width="3.8" height="7.6" rx=".7" fill="#475569" ${S}/>` +
      `<rect x="6" y="10.2" width="19.6" height="9.2" rx="1.8" fill="#b45309" ${S}/>` +
      `<circle cx="14.4" cy="10.2" r="3.8" fill="#efc29b" ${ST}/><path d="M11 11.8c1 2.8 5.8 2.8 6.8 0z" fill="#92400e" ${ST}/>` +
      `<path d="M10.4 9c.6-2.4 2-3.4 4-3.4s3.4 1 4 3.4z" fill="#1e40af" ${ST}/>` +
      `<rect x="3" y="19.4" width="26" height="9" rx="4" fill="#64748b" ${S}/>` +
      `<path d="M7.4 19.4v9M12.2 19.4v9M17 19.4v9M21.8 19.4v9M26.6 21l2.8 2.8-2.8 2.8M5.4 21l-2.8 2.8 2.8 2.8" stroke="${K}" stroke-width="1.35"/>`,

    // BULL CENTAUR: unmistakable charging armored BULL body + horned Chaos Dwarf torso!
    'Bull Centaur': () =>
      // Muscular charging bull barrel-body & front/rear legs with hooves!
      `<path d="M4.2 21.8c1.4-2.8 5-4 11.8-4h5.4c3.6 0 6.2 1.8 6.8 5l-1.4 3.6H6.2z" fill="#5c2b1e" ${S}/>` +
      `<path d="M6.2 25.4 4.2 30.2h3.4l1.4-4.2M12.2 25.4l-1 4.8h3.2l.8-4.4M20.4 25.4l1.4 4.8H25l-1.2-4.6M25 25l2.2 5.2h2.8l-2-5.4" fill="#3a1c14" ${ST}/>` +
      `<path d="M11 18.8h10.8v4.8H11z" fill="#7f1d1d" ${ST}/><path d="M12.4 21.2h8" stroke="#eab308" stroke-width="1.3"/>` +
      // Horned Chaos Dwarf upper bust rising from the bull's front shoulders (left-center)
      `<path d="M5.6 8.2C2.2 7.2 1.2 4.6 2.4 2c1.2 2 2.8 2.8 4.8 3zM16.4 8.2c3.4-1 4.4-3.6 3.2-6.2-1.2 2-2.8 2.8-4.8 3z" fill="#f1ead8" ${S}/>` +
      `<path d="M6.4 11.6c0-3.2 2.2-5 4.8-5s4.8 1.8 4.8 5v3H6.4z" fill="#c99778" ${S}/>` +
      `<path d="M6.8 9.2 7.8 3.2h6.8l1 6z" fill="#7f1d1d" ${S}/><path d="M7.4 6.4h7.6" stroke="#eab308" stroke-width="1.25"/>` +
      `<path d="M6.4 13.4c.2 4.4 2.2 7.2 4.8 7.2s4.6-2.8 4.8-7.2c-1.4.8-3.2 1-4.8 1s-3.4-.2-4.8-1z" fill="#1a1717" ${S}/>` +
      `<path d="M9.4 15.6v3.6M11.2 15.8v4M13 15.6v3.6" stroke="#eab308" stroke-width="1.15" stroke-linecap="round"/>` +
      `<circle cx="9.4" cy="11.4" r=".85" fill="#ff6b2b"/><circle cx="13" cy="11.4" r=".85" fill="#ff6b2b"/>`,

    // OGRE: hulking gut-plated brute with jutting underbite tusks!
    'Ogre': () =>
      `<path d="M2.2 30.2c.8-8.6 5.4-12.2 13.8-12.2s13 3.6 13.8 12.2z" fill="#5c4033" ${S}/>` +
      // Iconic Blood Bowl Ogre circular iron gutplate!
      `<circle cx="16" cy="26.4" r="5.2" fill="#94a3b8" ${S}/><circle cx="16" cy="26.4" r="2.2" fill="#cbd5e1" ${ST}/>` +
      `<path d="M7.4 12.2c0-4.8 3.8-7.4 8.6-7.4s8.6 2.6 8.6 7.4l-1.2 7-7.4 1.6-7.4-1.6z" fill="#d9a679" ${S}/>` +
      `${eyeFierce(11.6,3.2)}<path d="M10.8 16.4h10.4" stroke="${K}" stroke-width="1.45" stroke-linecap="round"/>` +
      `<path d="M11.8 16.6l1.1-2.8 1.2 2.8M17.9 16.6l1.2-2.8 1.1 2.8" fill="#f7f2e3" ${ST}/>`,

    // OGRE BLOCKER: iron-helmed gut-plated Ogre juggernaut!
    'Ogre Blocker': () =>
      `<path d="M2.2 30.2c.8-8.6 5.4-12.2 13.8-12.2s13 3.6 13.8 12.2z" fill="#784421" ${S}/>` +
      `<circle cx="16" cy="26.4" r="5.2" fill="#eab308" ${S}/><circle cx="16" cy="26.4" r="2.2" fill="#fef08a" ${ST}/>` +
      `<path d="M7.4 12.2c0-4.8 3.8-7.4 8.6-7.4s8.6 2.6 8.6 7.4l-1.2 7-7.4 1.6-7.4-1.6z" fill="#d9a679" ${S}/>` +
      `<path d="M7.6 10.6c.4-4.2 3.6-6.6 8.4-6.6s8 2.4 8.4 6.6c-2.2-1.4-14.6-1.4-16.8 0z" fill="#475569" ${S}/>` +
      `<path d="M16 2.4v6.6" stroke="#eab308" stroke-width="1.6"/>` +
      `${eyeFierce(12.2,3.2)}<path d="M10.8 16.8h10.4" stroke="${K}" stroke-width="1.45" stroke-linecap="round"/>` +
      `<path d="M11.8 17l1.1-2.6 1.2 2.6M17.9 17l1.2-2.6 1.1 2.6" fill="#f7f2e3" ${ST}/>`,

    // OGRE RUNT PUNTER: Ogre swinging a HUGE spiked iron boot kicking a terrified flying Gnoblar!
    'Ogre Runt Punter': () =>
      // Ogre leaning back on left
      `<path d="M2 30.2c.6-7.4 3.4-10.6 8.4-10.6s7.8 3.2 8.4 10.6z" fill="#784421" ${S}/>` +
      `<circle cx="10.4" cy="26.2" r="3.4" fill="#94a3b8" ${ST}/>` +
      `<path d="M4.2 12c0-4.2 3-6.6 6.6-6.6s6.6 2.4 6.6 6.6l-1 6.2-5.6 1.4-5.6-1.4z" fill="#d9a679" ${S}/>` +
      `<path d="M4.4 10.2c.4-3.6 2.8-5.6 6.4-5.6s6 2 6.4 5.6c-2-1.2-10.8-1.2-12.8 0z" fill="#784421" ${S}/>` +
      `<path d="M7.2 11.4l2.4.8M14.4 11.4l-2.4.8" stroke="${K}" stroke-width="1.15"/><circle cx="8.6" cy="12.4" r=".95" fill="${K}"/><circle cx="13" cy="12.4" r=".95" fill="${K}"/>` +
      // Huge spiked steel punting boot kicking upward-right!
      `<path d="M13.6 25.4l5.8-2.2 2.4 2.4 3.4-1.8 1.6 3.2-9.6 3.2z" fill="#64748b" ${S}/>` +
      `<path d="M24.2 23.6l2.4-1.2-.8 2.4M22.2 28.4l1.4 1.6.4-2" fill="#e2e8f0" ${ST}/>` +
      // Punt launch trajectory arc + terrified airborne Gnoblar!
      `<path d="M21.2 21.8c1.4-3.4 2.4-6.4 3.6-8.8" fill="none" stroke="#facc15" stroke-width="1.7" stroke-dasharray="2.4 1.6" stroke-linecap="round"/>` +
      `<path d="M22.2 8.4 18.8 6.8l3.2 3.2zM29 8.4l2.6-1.8-2.4 3.2z" fill="#7e9668" ${ST}/>` +
      `<circle cx="25.6" cy="8.8" r="3.6" fill="#7e9668" ${S}/>` +
      `<circle cx="24.4" cy="8.2" r=".85" fill="#fff"/><circle cx="26.8" cy="8.2" r=".85" fill="#fff"/>` +
      `<circle cx="25.6" cy="10.4" r="1" fill="${K}"/>`,

    // TROLL: hunched warty green monster with big bulbous hooked nose & fang grin!
    'Troll': () =>
      `<path d="M2 30.2c1-8.8 5.8-12.8 14-12.8s13 4 14 12.8z" fill="#3f6657" ${S}/>` +
      `<path d="M8 12.2 2.2 10.6l5.4 4.8zM24 12.2l5.8-1.6-5.4 4.8z" fill="#518574" ${S}/>` +
      `<path d="M7.6 13.4c0-4.8 3.6-7.8 8.4-7.8s8.4 3 8.4 7.8l-1.4 7.4-7 1.8-7-1.8z" fill="#518574" ${S}/>` +
      `<circle cx="11.2" cy="8.8" r="1.2" fill="#84a98c"/><circle cx="21" cy="9.4" r="1.1" fill="#84a98c"/>` +
      `${eyeGlow(12,3,'#facc15')}` +
      `<path d="M14.4 12.4c-1.2 2.4-1 4.6 1.6 4.8 2.6-.2 2.8-2.4 1.6-4.8z" fill="#6aa08e" ${ST}/>` +
      `<path d="M10.4 18.8h11.2" stroke="${K}" stroke-width="1.4"/>` +
      `<path d="M11.6 18.8l.9-2.4 1.4 2.4M18.1 18.8l1.4-2.4.9 2.4" fill="#f6f1e0" ${ST}/>`,

    // TRAINED TROLL: Troll wearing a heavy bolted iron training collar & brow-plate!
    'Trained Troll': () =>
      `<path d="M2 30.2c1-8.8 5.8-12.8 14-12.8s13 4 14 12.8z" fill="#3b4d3e" ${S}/>` +
      `<path d="M8.8 21.6h14.4v3.4H8.8z" fill="#64748b" ${S}/><circle cx="11.4" cy="23.3" r=".8" fill="#e2e8f0"/><circle cx="16" cy="23.3" r=".8" fill="#e2e8f0"/><circle cx="20.6" cy="23.3" r=".8" fill="#e2e8f0"/>` +
      `<path d="M8 12.2 2.2 10.6l5.4 4.8zM24 12.2l5.8-1.6-5.4 4.8z" fill="#5a8a78" ${S}/>` +
      `<path d="M7.6 13.4c0-4.8 3.6-7.8 8.4-7.8s8.4 3 8.4 7.8l-1.4 7.4-7 1.8-7-1.8z" fill="#5a8a78" ${S}/>` +
      `<path d="M8.6 9.8h14.8v2.2H8.6z" fill="#475569" ${ST}/>` +
      `${eyeGlow(12.6,3,'#facc15')}` +
      `<path d="M14.4 13c-1.2 2.4-1 4.4 1.6 4.6 2.6-.2 2.8-2.2 1.6-4.6z" fill="#74a895" ${ST}/>` +
      `<path d="M10.4 19h11.2" stroke="${K}" stroke-width="1.4"/>` +
      `<path d="M11.6 19l.9-2.2 1.4 2.2M18.1 19l1.4-2.2.9 2.2" fill="#f6f1e0" ${ST}/>`,

    // MINOTAUR: massive furious bull-beast with sweeping horns & gleaming gold nose-ring!
    'Minotaur': () =>
      `<path d="M2 30.2c1-8.8 5.6-12.4 14-12.4s13 3.6 14 12.4z" fill="#7f1d1d" ${S}/>` +
      `<path d="M5.4 22.8h21.2l-2 4.6H7.4z" fill="#b45309" ${ST}/>` +
      `<path d="M8.4 10.2C3 9.2 1.2 5.4 2.8 1.4c1.8 3.2 4.2 4.6 7 4.8zM23.6 10.2c5.4-1 7.2-4.8 5.6-8.8-1.8 3.2-4.2 4.6-7 4.8z" fill="#f1ead8" ${S}/>` +
      `<path d="M7.8 13.4c0-4.6 3.6-7.2 8.2-7.2s8.2 2.6 8.2 7.2l-1.6 7.4-6.6 1.8-6.6-1.8z" fill="#6e4228" ${S}/>` +
      `${eyeGlow(12.2,3.2,'#ef4444')}` +
      `<ellipse cx="16" cy="18.2" rx="4.8" ry="3" fill="#9c6a4a" ${ST}/>` +
      `<circle cx="14.2" cy="17.8" r=".8" fill="${K}"/><circle cx="17.8" cy="17.8" r=".8" fill="${K}"/>` +
      `<circle cx="16" cy="21" r="2.5" fill="none" stroke="#facc15" stroke-width="1.7"/>`,

    // KROXIGOR: massive crocodile-jawed Aztec titan with interlocking teeth & golden temple-crest!
    'Kroxigor': () =>
      `<path d="M2.2 30.2c1-8.6 5.6-12.2 13.8-12.2s12.8 3.6 13.8 12.2z" fill="#0f4c45" ${S}/>` +
      `<path d="M6.4 21.8h19.2l-2 4.2H8.4z" fill="#eab308" ${ST}/>` +
      `<path d="M9.6 8.6 6.4 3.2l5 2.8L16 1.8 20.6 6l5-2.8-3.2 5.4z" fill="#f59e0b" ${S}/>` +
      // Long crocodile-snouted reptilian head
      `<path d="M7.2 12.6c0-4.4 3.8-6.8 8.8-6.8s8.8 2.4 8.8 6.8l-2 9.4-6.8 2.4-6.8-2.4z" fill="#15695c" ${S}/>` +
      `${eyeSlit(11.4,3.4,'#facc15')}` +
      `<path d="M8.6 17.6c4.6 1.2 10.2 1.2 14.8 0" stroke="${K}" stroke-width="1.5"/>` +
      `<path d="M10 17.8l1.2 2.8 1.2-2.6M14.8 18.2l1.2 3 1.2-3M19.6 18l1.2 2.6 1.2-2.8" fill="#f8f5e8" ${ST}/>`,

    // ALTERN FOREST TREEMAN: ancient gnarled oak titan with autumn/moss canopy & glowing amber eyes!
    'Altern Forest Treeman': () =>
      // Spiky wooden root shoulders & gnarled bark trunk
      `<path d="M2.4 30.2 5.6 18l4.4-1.8h12L26.4 18l3.2 12.2z" fill="#5c3c22" ${S}/>` +
      `<path d="M7.4 19.6l-1.4 9M12.4 20.6v8.6M19.6 20.6v8.6M24.6 19.6l1.4 9" stroke="#2c1c0f" stroke-width="1.2" opacity=".75"/>` +
      // Spreading branch antlers & lush mossy-oak leafy canopy crown
      `<path d="M5.4 10.6 2 4.8l5 2.4L9.4 2.4l3.6 4.4L16 1.6l3 5.2 3.6-4.4L25 7.2l5-2.4-3.4 5.8z" fill="#4d7c0f" ${S}/>` +
      `<circle cx="9.2" cy="7.4" r="3" fill="#65a30d" ${ST}/><circle cx="16" cy="5.8" r="3.4" fill="#4d7c0f" ${ST}/><circle cx="22.8" cy="7.4" r="3" fill="#ca8a04" ${ST}/>` +
      // Carved bark face + glowing amber eyes + mossy root beard
      `<path d="M8.2 10.6h15.6v9.6l-7.8 3.2-7.8-3.2z" fill="#6e4b2e" ${S}/>` +
      `${eyeGlow(14.2,3.1,'#facc15')}` +
      `<path d="M11.6 18.8c2.8-1 6-1 8.8 0" fill="none" stroke="${K}" stroke-width="1.5" stroke-linecap="round"/>` +
      `<path d="M11.4 21.8l2 4.4 2.6-2.8 2.6 2.8 2-4.4" fill="#65a30d" ${ST}/>`,

    // LOREN FOREST TREEMAN: ancient emerald woodland spirit treeman with glowing green runes!
    'Loren Forest Treeman': () =>
      `<path d="M2.4 30.2 5.6 18l4.4-1.8h12L26.4 18l3.2 12.2z" fill="#47301c" ${S}/>` +
      `<path d="M7.4 19.6l-1.4 9M12.4 20.6v8.6M19.6 20.6v8.6M24.6 19.6l1.4 9" stroke="#26170c" stroke-width="1.2" opacity=".75"/>` +
      `<path d="M5.4 10.6 2 4.8l5 2.4L9.4 2.4l3.6 4.4L16 1.6l3 5.2 3.6-4.4L25 7.2l5-2.4-3.4 5.8z" fill="#15803d" ${S}/>` +
      `<circle cx="9.2" cy="7.4" r="3" fill="#22c55e" ${ST}/><circle cx="16" cy="5.8" r="3.4" fill="#16a34a" ${ST}/><circle cx="22.8" cy="7.4" r="3" fill="#22c55e" ${ST}/>` +
      `<path d="M8.2 10.6h15.6v9.6l-7.8 3.2-7.8-3.2z" fill="#5c3e26" ${S}/>` +
      `${eyeGlow(14.2,3.1,'#86efac')}` +
      `<path d="M11.6 18.8c2.8-1 6-1 8.8 0" fill="none" stroke="${K}" stroke-width="1.5" stroke-linecap="round"/>` +
      `<path d="M11.4 21.8l2 4.4 2.6-2.8 2.6 2.8 2-4.4" fill="#22c55e" ${ST}/>`,

    // CHAMELEON SKINK: swiveling big eyes + shooting pink sticky tongue!
    'Chameleon Skink': () =>
      `<path d="M6.4 30.2c.8-6.8 3.8-10 9.6-10s8.8 3.2 9.6 10z" fill="#166534" ${S}/>` +
      `<path d="M10.4 8.6 14 2.2l2.4 3.6L20 3.4l.6 5.2z" fill="#f97316" ${S}/>` +
      `<ellipse cx="15" cy="14" rx="7.6" ry="6.4" fill="#4ade80" ${S}/>` +
      `<circle cx="11.6" cy="12.6" r="2.6" fill="#facc15" ${S}/><circle cx="11" cy="12.2" r="1.05" fill="${K}"/>` +
      `<circle cx="18.6" cy="12.6" r="2.6" fill="#facc15" ${S}/><circle cx="19.3" cy="13" r="1.05" fill="${K}"/>` +
      `<path d="M17.4 17.6c4.6.4 8-.2 10-2.2 1.2-1.2.4-2.8-1-2.2-1 .4-.8 1.6.2 1.6" fill="none" stroke="#f43f5e" stroke-width="1.9" stroke-linecap="round"/>`,

    // WRAITH: floating spectral grim hood + glowing cyan eyes + ethereal curved scythe!
    'Wraith': () =>
      `<path d="M26.6 29.6 25 6.4" stroke="#94a3b8" stroke-width="1.9" stroke-linecap="round"/>` +
      `<path d="M25.4 5.4c-4.2-2.6-8.6-2.4-12.2 0 3.4.6 6.8 1.6 9.6 4.4z" fill="#99f6e4" ${S}/>` +
      `<path d="M13.6 5.2C7.8 7.8 5 12.8 5 20c0 3.2 1.6 5.8 3.6 7.4l2.2-2.8 2.8 3.6 2.8-3.6 2.2 2.8c2-1.6 3.6-4.2 3.6-7.4 0-7.2-2.8-12.2-8.6-14.8z" fill="#2c636b" ${S}/>` +
      `<path d="M8.4 16.8c.6-4 2.2-5.8 5.2-5.8s4.6 1.8 5.2 5.8c-1.6 2.4-8.8 2.4-10.4 0z" fill="#0d171c" ${ST}/>` +
      `<path d="M9.6 14.2l2.8.7-.4 1.4-2.4-.6zM17.6 14.2l-2.8.7.4 1.4 2.4-.6z" fill="${K}"/><circle cx="11.2" cy="15.2" r=".85" fill="#5ef2e6"/><circle cx="16" cy="15.2" r=".85" fill="#5ef2e6"/>`,

    // FLESH GOLEM: hulking stitched Frankenstein colossus with gleaming iron neck bolts!
    'Flesh Golem': () =>
      `<path d="M2.6 30.2c.8-8 5-11.2 13.4-11.2s12.6 3.2 13.4 11.2z" fill="#3f364f" ${S}/>` +
      `<rect x="4" y="16.8" width="4.2" height="3" rx=".7" fill="#cbd5e1" ${ST}/><rect x="23.8" y="16.8" width="4.2" height="3" rx=".7" fill="#cbd5e1" ${ST}/>` +
      `<rect x="8.2" y="5.4" width="15.6" height="15.2" rx="2.4" fill="#789278" ${S}/>` +
      `<path d="M9.6 9.6h12.8M12.6 8.2v2.8M16 8.2v2.8M19.4 8.2v2.8" stroke="${K}" stroke-width="1.15"/>` +
      `${eyeGlow(13.6,3,'#e2f564')}<path d="M12 18.2h8" stroke="${K}" stroke-width="1.45" stroke-linecap="round"/>`,

    // WEREWOLF: snarling feral wolf predator with huge jaws & slashing claws!
    'Werewolf': () =>
      `<path d="M4.2 30.2c.8-7.6 4.4-10.8 11.8-10.8s11 3.2 11.8 10.8z" fill="#4a3c5e" ${S}/>` +
      `<path d="M9.6 10.4 6.4 2.2l6.4 5zM22.4 10.4l3.2-8.2-6.4 5z" fill="#6b7280" ${S}/>` +
      `<path d="M8.4 13.6c0-4.4 3.4-7 7.6-7s7.6 2.6 7.6 7l-1.8 6.8-5.8 1.6-5.8-1.6z" fill="#6b7280" ${S}/>` +
      `${eyeGlow(12.2,2.9,'#facc15')}` +
      `<ellipse cx="16" cy="17.2" rx="4.2" ry="2.8" fill="#cbd5e1" ${ST}/><path d="M14.6 15.8h2.8L16 17.4z" fill="${K}"/>` +
      `<path d="M13 18.8l1 2.2 1-2.2M17 18.8l1 2.2 1-2.2" fill="#fff" ${ST}/>` +
      `<path d="M21 20.6 29.4 17.8M21.4 23.6l7.8-2M21.8 26.6l6.6-1" stroke="#f8fafc" stroke-width="1.7" stroke-linecap="round"/>`,

    // ULFWERENER: hulking frost-furred Norse wolf-beast!
    'Ulfwerener': () =>
      `<path d="M3.4 30.2c.8-7.8 4.8-11 12.6-11s11.8 3.2 12.6 11z" fill="#2c5c8f" ${S}/>` +
      `<path d="M9.4 10.4 6.2 2.2l6.4 5zM22.6 10.4l3.2-8.2-6.4 5z" fill="#e2e8f0" ${S}/>` +
      `<path d="M8.2 13.6c0-4.4 3.6-7 7.8-7s7.8 2.6 7.8 7l-1.8 6.8-6 1.6-6-1.6z" fill="#cbd5e1" ${S}/>` +
      `${eyeGlow(12.2,3,'#38bdf8')}` +
      `<ellipse cx="16" cy="17.2" rx="4.2" ry="2.8" fill="#f8fafc" ${ST}/><path d="M14.6 15.8h2.8L16 17.4z" fill="${K}"/>` +
      `<path d="M13 18.8l1 2.2 1-2.2M17 18.8l1 2.2 1-2.2" fill="#fff" ${ST}/>` +
      `<path d="M21 21 29.2 18.4M21.4 24l7.4-1.6" stroke="#7dd3fc" stroke-width="1.65" stroke-linecap="round"/>`,

    // YHETEE: shaggy ice-white snow beast with crystalline frozen horns & frost-claws!
    'Yhetee': () =>
      `<path d="M2.6 30.2c1-8.2 5.2-11.6 13.4-11.6s12.4 3.4 13.4 11.6z" fill="#bae6fd" ${S}/>` +
      `<path d="M9 9.4C5.8 8.2 4.4 5.6 5.6 2.2c1.4 2.4 3.2 3.6 5.2 3.8zM23 9.4c3.2-1.2 4.6-3.8 3.4-7.2-1.4 2.4-3.2 3.6-5.2 3.8z" fill="#38bdf8" ${S}/>` +
      `<path d="M7.2 13.6c0-4.6 3.8-7.6 8.8-7.6s8.8 3 8.8 7.6c0 4.4-3 7.6-8.8 7.6s-8.8-3.2-8.8-7.6z" fill="#e2f1f8" ${S}/>` +
      `<ellipse cx="16" cy="14.2" rx="5.8" ry="4.6" fill="#93c5fd" ${ST}/>${eyeGlow(13,2.6,'#ffffff')}` +
      `<path d="M12.4 17.4h7.2" stroke="${K}" stroke-width="1.35"/><path d="M13.4 17.4l.8-2 .8 2M17 17.4l.8-2 .8 2" fill="#fff" ${ST}/>` +
      `<path d="M21.4 21.8 29.4 19.2M21.8 24.8l7.2-1.6" stroke="#38bdf8" stroke-width="1.7" stroke-linecap="round"/>`,

    // BEER BOAR: tusky wild boar holding up a foaming wooden ale mug!
    'Beer Boar': () =>
      `<ellipse cx="7.4" cy="10.2" rx="2.5" ry="3.1" transform="rotate(-24 7.4 10.2)" fill="#8d5a36" ${S}/>` +
      `<ellipse cx="19.8" cy="10.2" rx="2.5" ry="3.1" transform="rotate(24 19.8 10.2)" fill="#8d5a36" ${S}/>` +
      `<ellipse cx="13.6" cy="16.6" rx="8.6" ry="7.6" fill="#8d5a36" ${S}/>` +
      `${eyeFierce(14,2.8)}<ellipse cx="13.6" cy="19" rx="4.2" ry="2.8" fill="#d69e72" ${S}/>` +
      `<circle cx="12.2" cy="19" r=".85" fill="${K}"/><circle cx="15" cy="19" r=".85" fill="${K}"/>` +
      `<path d="M9.2 20l-2-3 3 1.4zM18 20l2-3-3 1.4z" fill="#f8f4e6" ${ST}/>` +
      // Foaming beer tankard on right
      `<rect x="20.6" y="17.8" width="7.2" height="9.6" rx="1" fill="#b45309" ${S}/><path d="M27.8 19.8h2v4.8h-2" fill="none" stroke="${K}" stroke-width="1.4"/>` +
      `<path d="M19.8 17.8c.8-2.4 3-3 4.4-1.6 1.4-1.2 3.4-.6 4.2 1.6z" fill="#fff" ${ST}/>`,

    // WOODLAND FOX: nimble russet fox with fluffy white-tipped tail!
    'Woodland Fox': () =>
      `<path d="M20.6 26.2c4.8-.4 8.6-3.6 8.6-8.6 0-2.8-1.4-4.4-3.2-4.8-1 2.8-2.8 4.6-5.4 5.6z" fill="#e06d2b" ${S}/>` +
      `<path d="M26 12.8c1.8.4 3.2 2 3.2 4.8-1.4-.4-2.6-1.2-3.6-2.4z" fill="#f8f5ee"/>` +
      `<path d="M8.6 11 5.4 3l6.4 5zM20.2 11l3.2-8-6.4 5z" fill="#e06d2b" ${S}/>` +
      `<path d="M8.6 10 7 5.4l3.6 3zM20.2 10l1.6-4.6-3.6 3z" fill="#f8f5ee"/>` +
      `<path d="M7 15.2c0-4.4 3.4-6.8 7.4-6.8s7.4 2.4 7.4 6.8c0 3.8-3.4 7.8-7.4 8.2-4-.4-7.4-4.4-7.4-8.2z" fill="#e06d2b" ${S}/>` +
      `<path d="M7.6 16.4c2.2-.4 4.6.6 6.8 2.8 2.2-2.2 4.6-3.2 6.8-2.8-.8 3.2-3.6 6.4-6.8 6.8-3.2-.4-6-3.6-6.8-6.8z" fill="#f8f5ee"/>` +
      `${eyeHero(14.2,2.8)}<circle cx="14.4" cy="19.8" r="1.4" fill="${K}"/>`,

    // BLOATER: hulking rusted plague-armored Nurgle juggernaut with boil belly & single horn!
    'Bloater': () =>
      `<path d="M2.2 30.2c1-8.8 5.6-12.4 13.8-12.4s12.8 3.6 13.8 12.4z" fill="#3f4f20" ${S}/>` +
      // Distended pus-boil belly + rusted spiked pauldron
      `<ellipse cx="16" cy="25.6" rx="7.6" ry="4.4" fill="#6d8236" ${ST}/>` +
      `<circle cx="13" cy="25.4" r="1.4" fill="#bef264"/><circle cx="18.6" cy="24.6" r="1.6" fill="#bef264"/><circle cx="16.2" cy="27.4" r="1.1" fill="#a3e635"/>` +
      // Rusted horned Nurgle iron helm with trefoil visor
      `<path d="M10.4 7.6 7 2.2l5.4 3.2z" fill="#c7b992" ${S}/>` +
      `<path d="M8.8 12.6c0-4.6 3.2-7.2 7.2-7.2s7.2 2.6 7.2 7.2l-1.2 6.4h-12z" fill="#52525b" ${S}/>` +
      `<circle cx="16" cy="10.4" r="1.5" fill="#a3e635" ${ST}/><circle cx="13.4" cy="13.8" r="1.5" fill="#a3e635" ${ST}/><circle cx="18.6" cy="13.8" r="1.5" fill="#a3e635" ${ST}/>` +
      `<path d="M11.6 17.4h8.8" stroke="#a3e635" stroke-width="1.3" stroke-dasharray="2 1.2"/>`,

    // ROTSPAWN: writhing tentacled Nurgle spawn with huge staring eye & toothed maw!
    'Rotspawn': () =>
      `<path d="M4.6 18.8c-2.8-1.6-3-5-.6-6.8M27.4 18.8c2.8-1.6 3-5 .6-6.8M7.6 8.4c-2.2-2.4-1.2-5.2 1.4-6.2M24.4 8.4c2.2-2.4 1.2-5.2-1.4-6.2M6 27c-2.4.6-3.6 2-2.4 3.2M26 27c2.4.6 3.6 2 2.4 3.2" fill="none" stroke="#6c8236" stroke-width="3" stroke-linecap="round"/>` +
      `<ellipse cx="16" cy="16.2" rx="9.4" ry="8.8" fill="#6c8236" ${S}/>` +
      `<circle cx="16" cy="12.8" r="3.8" fill="#fef08a" ${S}/><circle cx="16" cy="12.8" r="1.6" fill="${K}"/>` +
      `<path d="M10.2 19.2c3.6 2.2 8 2.2 11.6 0-.6 3.4-2.8 5-5.8 5s-5.2-1.6-5.8-5z" fill="#450a0a" ${ST}/>` +
      `<path d="M12 19.8l1 2.2 1-2M15 20.2l1 2.4 1-2.4M18 20l1 2 1-2.2" fill="#fff" ${ST}/>`,

    // BLOODSPAWN: monstrous horned crimson Khorne daemon-beast with huge mutated pincer-claw!
    'Bloodspawn': () =>
      `<path d="M2.6 30.2c1-8 5.2-11.4 13.4-11.4s12.4 3.4 13.4 11.4z" fill="#450a0a" ${S}/>` +
      `<path d="M9.6 9.6 3.8 1.6l8 5zM22.4 9.6l5.8-8-8 5zM16 6.2 14 1.4l2 1.8 2-1.8z" fill="#d4a03a" ${S}/>` +
      `<path d="M7.8 13.4c0-4.6 3.6-7.4 8.2-7.4s8.2 2.8 8.2 7.4l-1.8 7-6.4 1.8-6.4-1.8z" fill="#991b1b" ${S}/>` +
      `${eyeGlow(12.2,3.1,'#fde047')}<path d="M10.4 17.6h11.2" stroke="${K}" stroke-width="1.4"/>` +
      `<path d="M11.6 17.6l1.1 2.8 1.1-2.8M14.9 17.6l1.1 3 1.1-3M18.2 17.6l1.1 2.8 1.1-2.8" fill="#fff" ${ST}/>` +
      // Huge mutated daemon crab-pincer claw slashing right!
      `<path d="M19.2 25.4c3.6-3.8 7.4-5.8 11-5-1.6 2-3.4 3.2-5.2 3.4 2 .8 3.6 2.2 4.6 4.4-3.8.8-7.6 0-10.4-2.8z" fill="#ef4444" ${S}/>` +
      `<path d="M22.2 23.6c2-1.2 4.2-2 6.2-1.8" fill="none" stroke="#fca5a5" stroke-width="1" stroke-linecap="round"/>`,

    // VARGHEIST: monstrous winged vampire bat-fiend!
    'Vargheist': () =>
      `<path d="M1.2 11.6c3.4-2.8 7-2.4 10.6.8L8.4 24.4c-2.4-2.2-4.8-2.4-7.2-.8zM30.8 11.6c-3.4-2.8-7-2.4-10.6.8l3.4 12c2.4-2.2 4.8-2.4 7.2-.8z" fill="#4c0d1f" ${S}/>` +
      `<path d="M9.6 10.8 5.2 2.6l7 5.4zM22.4 10.8l4.4-8.2-7 5.4z" fill="#7f6b75" ${S}/>` +
      `<path d="M8.8 14.4c0-4.2 3.2-6.8 7.2-6.8s7.2 2.6 7.2 6.8l-1.6 6.8-5.6 1.6-5.6-1.6z" fill="#7f6b75" ${S}/>` +
      `${eyeGlow(13.2,2.8,'#ef4444')}<path d="M11.6 18.2h8.8" stroke="${K}" stroke-width="1.35"/>` +
      `<path d="M12.6 18.2l1.1 2.8 1.1-2.8M17.2 18.2l1.1 2.8 1.1-2.8" fill="#fff" ${ST}/>`,

    // RAT OGRE: ferocious hunched warpstone-spiked Skaven mutant brute!
    'Rat Ogre': () =>
      `<path d="M2.2 30.2c1-8.4 5.4-11.8 13.8-11.8s12.8 3.4 13.8 11.8z" fill="#4c1d95" ${S}/>` +
      // Glowing green warpstone shards erupting from hunched shoulders!
      `<path d="M5.4 20.6 1.8 12.2l5.6 4.2zM26.6 20.6l3.6-8.4-5.6 4.2zM8 17.8 6.4 11.8l3.6 3.6z" fill="#84cc16" ${S}/>` +
      // Angular torn rat ears & snarling pointed beast snout (not a teddy bear!)
      `<path d="M9.6 9.8 5.8 3.6l6.2 3.8zM22.4 9.8l3.8-6.2-6.2 3.8z" fill="#7a6252" ${S}/>` +
      `<path d="M7.8 12.8c0-4.2 3.6-6.6 8.2-6.6s8.2 2.4 8.2 6.6c0 4.4-4 8.8-8.2 9.4-4.2-.6-8.2-5-8.2-9.4z" fill="#7a6252" ${S}/>` +
      `${eyeGlow(12,3.1,'#a3e635')}` +
      `<path d="M14.4 16.4h3.2L16 18.2z" fill="#d97b84" ${ST}/>` +
      `<path d="M11.6 18.8h8.8" stroke="${K}" stroke-width="1.35"/>` +
      `<path d="M12.4 18.8l1.2 2.8 1.2-2.8M17.2 18.8l1.2 2.8 1.2-2.8" fill="#f8f5e8" ${ST}/>`,

    // GUTTER RUNNER: crouched masked Skaven shadow ninja with glowing red eyes & warpstone blade!
    'Gutter Runner': () =>
      `<path d="M4.6 30.2c1-7.4 4.6-10.4 11.4-10.4s10.4 3 11.4 10.4z" fill="#3c2866" ${S}/>` +
      `<circle cx="8.6" cy="8.6" r="2.8" fill="#6b5340" ${S}/><circle cx="23.4" cy="8.6" r="2.8" fill="#6b5340" ${S}/>` +
      `<path d="M8.6 13c0-4.4 3.2-7 7.4-7s7.4 2.6 7.4 7c0 3.8-3.4 7.8-7.4 8.4-4-.6-7.4-4.6-7.4-8.4z" fill="#3c2866" ${S}/>` +
      `<path d="M10.4 12.6h11.2v2.8H10.4z" fill="#141210"/>` +
      `<circle cx="13.2" cy="14" r="1.05" fill="#ef4444"/><circle cx="18.8" cy="14" r="1.05" fill="#ef4444"/>` +
      `<path d="M29.8 14.8c-4.4 1.4-7 4.4-7.8 8.2l2.8 1.4c.8-3 2.8-6 5-9.6z" fill="#a3e635" ${ST}/>`,

    // TROLL SLAYER: towering flaming-orange mohawk, braided beard, tattooed torso & double slayer axe!
    'Troll Slayer': () =>
      `<path d="M3.8 30.2c1-7.8 4.8-11 12.2-11s11.2 3.2 12.2 11z" fill="#efc29b" ${S}/>` +
      `<path d="M8.6 22.8c2 1.8 2 4.6 0 6.4M23.4 22.8c-2 1.8-2 4.6 0 6.4" fill="none" stroke="#2563eb" stroke-width="1.6" stroke-linecap="round"/>` +
      `<path d="M16 .6c4.2 1.8 5.8 5.8 5 10.6-1.6-.9-3.4-1.2-5-1.2s-3.4.3-5 1.2C10.2 6.4 11.8 2.4 16 .6z" fill="#ea580c" ${S}/>` +
      `<path d="M16 2.2v7M13.6 4.8l.8 4.4M18.4 4.8l-.8 4.4" stroke="#facc15" stroke-width="1.2" stroke-linecap="round"/>` +
      `<path d="M9.6 12c0-3.2 2.8-5.2 6.4-5.2s6.4 2 6.4 5.2v3H9.6z" fill="#efc29b" ${S}/>` +
      `<path d="M8.6 14c.2 6.4 3.2 11.2 7.4 11.2s7.2-4.8 7.4-11.2c-2.2 1.2-4.4 1.6-7.4 1.6s-5.2-.4-7.4-1.6z" fill="#ea580c" ${S}/>` +
      `${eyeFierce(11.6,2.5,K,'#9a3412')}` +
      // Angled Dwarven Slayer battle-axe raised on right!
      `<path d="M22.2 29.8 26.8 12.2" stroke="#78350f" stroke-width="2" stroke-linecap="round"/>` +
      `<path d="M24.2 13.8c2.6.2 5-.8 6.8-2.6l-1.4 8.2c-2.2-.8-4.4-.6-6.8.2z" fill="#cbd5e1" ${S}/>` +
      `<path d="M29.8 12.2l-1.2 6.4" stroke="#f8fafc" stroke-width="1" stroke-linecap="round"/>`,

    // WARDANCER: dramatic leaping emerald-mohawk elf with warpaint & twin silver blades!
    'Wardancer': () =>
      `<path d="M5.4 30.2c1-7.4 4.2-10.6 10.6-10.6s9.6 3.2 10.6 10.6z" fill="#166534" ${S}/>` +
      `<path d="M10.4 20.6 16 26.8l5.6-6.2" fill="none" stroke="#facc15" stroke-width="1.6"/>` +
      `<path d="M10.4 11.6 3.8 8.6l5.8 5.2zM21.6 11.6l6.6-3-5.8 5.2z" fill="#f3ccb0" ${S}/>` +
      `<path d="M16 .8c3.6 2 5 6 4.2 10.2-1.4-.6-2.8-.8-4.2-.8s-2.8.2-4.2.8C11 6.8 12.4 2.8 16 .8z" fill="#dc2626" ${S}/>` +
      `<path d="M16 2.6v6.8" stroke="#facc15" stroke-width="1.25"/>` +
      `<path d="M10.4 12.2c0-3.6 2.4-5.6 5.6-5.6s5.6 2 5.6 5.6c0 3.4-2 6.2-5.6 7.4-3.6-1.2-5.6-4-5.6-7.4z" fill="#f3ccb0" ${S}/>` +
      `${eyeFierce(12.6,2.3)}<path d="M10.6 15l2.4.8M21.4 15l-2.4.8" stroke="#16a34a" stroke-width="1.35" stroke-linecap="round"/>` +
      `<path d="M29.6 15.8c-4.2 1.4-6.8 4.4-7.6 8.2l2.8 1.2c.8-3 2.6-6 4.8-9.4zM2.4 15.8c4.2 1.4 6.8 4.4 7.6 8.2l-2.8 1.2c-.8-3-2.6-6-4.8-9.4z" fill="#e2e8f0" ${ST}/>`,

    // MUMMY: imposing ancient bandaged colossus with gilded collar & piercing glowing eyes!
    'Mummy': () =>
      `<path d="M2.6 30.2c.8-8.4 5.2-11.8 13.4-11.8s12.6 3.4 13.4 11.8z" fill="#d6c8a8" ${S}/>` +
      `<path d="M6.4 23.4h19.2M5.2 27.2h21.6" stroke="#9a8868" stroke-width="1.3"/>` +
      `<path d="M9.4 19.6 16 25l6.6-5.4" fill="none" stroke="#eab308" stroke-width="2.2" stroke-linejoin="round"/>` +
      `<path d="M8.8 12.8c0-4.6 3.2-7.2 7.2-7.2s7.2 2.6 7.2 7.2l-1.2 6.8-6 1.4-6-1.4z" fill="#e8dec6" ${S}/>` +
      `<path d="M9.2 9.4h13.6M9 16.4h14M10.6 19.2h10.8" stroke="#a89878" stroke-width="1.3"/>` +
      `${eyeGlow(13,2.7,'#38e8d6')}` +
      `<path d="M21.2 19.4h8v4.8c0 2.8-1.9 4.8-4 5.6-2.1-.8-4-2.8-4-5.6z" fill="#eab308" ${ST}/>`,

    // TOMB GUARDIAN: towering Pharaoh-nemes gilded Mummy titan with turquoise & gold tower shield!
    'Tomb Guardian': () =>
      `<path d="M2.4 30.2c.8-8.6 5.4-12 13.6-12s12.8 3.4 13.6 12z" fill="#8a6312" ${S}/>` +
      `<path d="M8.4 20.6 16 26.2l7.6-5.6" fill="none" stroke="#38e8d6" stroke-width="2" stroke-linejoin="round"/>` +
      `<path d="M5.6 19.8 7.8 5.6c2.4-2.2 14-2.2 16.4 0l2.2 14.2-3.6-.6-.8-8.6H10l-.8 8.6z" fill="#ca8a04" ${S}/>` +
      `<path d="M8.4 7.6h15.2M7.8 11h16.4" stroke="#38e8d6" stroke-width="1.4"/>` +
      `<path d="M9.6 13c0-3.6 2.8-5.6 6.4-5.6s6.4 2 6.4 5.6l-1.2 6.4-5.2 1.4-5.2-1.4z" fill="#dfd1b4" ${S}/>` +
      `<path d="M9.8 16.4h12.4M10.8 18.8h10.4" stroke="#9a8254" stroke-width="1.2"/>` +
      `${eyeGlow(13,2.6,'#38e8d6')}` +
      `<path d="M21.4 19h7.8v5.4c0 2.8-1.9 4.6-3.9 5.4-2-.8-3.9-2.6-3.9-5.4z" fill="#38e8d6" ${ST}/><path d="M25.3 20.4v7.6" stroke="#ca8a04" stroke-width="1.4"/>`,

    // HALFLING HEFTY: unmistakable stew-pot helmet with handles + cast-iron frying pan!
    'Halfling Hefty': () =>
      `<path d="M5 30.2c.8-7.4 4.2-10.6 11-10.6s10.2 3.2 11 10.6z" fill="#b45309" ${S}/>` +
      `<path d="M9.2 13.6c0-3.6 2.8-5.8 6.8-5.8s6.8 2.2 6.8 5.8c0 3.2-2.2 5.8-6.8 6.4-4.6-.6-6.8-3.2-6.8-6.4z" fill="#f3c7a2" ${S}/>` +
      `${eyeHero(13.2,2.5)}<path d="M13.6 16.8c1.4.8 3.4.8 4.8 0" fill="none" stroke="${K}" stroke-width="1.15" stroke-linecap="round"/>` +
      // Giant cast-iron stew pot helmet with loop handles!
      `<path d="M8.2 11c.2-4.6 3.2-6.6 7.8-6.6s7.6 2 7.8 6.6z" fill="#64748b" ${S}/>` +
      `<path d="M6.6 11h18.8" stroke="${K}" stroke-width="1.7" stroke-linecap="round"/>` +
      `<path d="M13.6 4.4c0-1.6 4.8-1.6 4.8 0" fill="none" stroke="${K}" stroke-width="1.3"/>` +
      `<path d="M7.2 8.2c-1.8 0-1.8 2.4 0 2.4M24.8 8.2c1.8 0 1.8 2.4 0 2.4" fill="none" stroke="${K}" stroke-width="1.25"/>` +
      // Cast-iron frying pan shield!
      `<circle cx="24.8" cy="23.4" r="4.6" fill="#475569" ${S}/><circle cx="24.8" cy="23.4" r="2.6" fill="#334155"/>` +
      `<path d="M24.8 28v3" stroke="${K}" stroke-width="1.8" stroke-linecap="round"/>`,

    // SLANN LINEMAN / CATCHER / BLITZER: sleek Mesoamerican Aztec frog-warriors (not cutesy emojis!)
    'Slann Lineman': () =>
      `<path d="M5.6 30.2c1-7.4 4.2-10.4 10.4-10.4s9.4 3 10.4 10.4z" fill="#0f766e" ${S}/>` +
      `<path d="M10.4 20.6 16 25.4l5.6-4.8" fill="none" stroke="#eab308" stroke-width="1.7"/>` +
      `<circle cx="11.4" cy="8.2" r="3" fill="#22a89f" ${S}/><circle cx="20.6" cy="8.2" r="3" fill="#22a89f" ${S}/>` +
      `<path d="M10 8.2h2.8M19.2 8.2H22" stroke="#facc15" stroke-width="1.5" stroke-linecap="round"/>` +
      `<path d="M8 14.4c0-3.4 3.4-5.4 8-5.4s8 2 8 5.4c0 3.2-3 5.4-8 5.4s-8-2.2-8-5.4z" fill="#22a89f" ${S}/>` +
      `<path d="M10.4 16.4c3 1.4 8.2 1.4 11.2 0" fill="none" stroke="${K}" stroke-width="1.35" stroke-linecap="round"/>` +
      `<circle cx="7.4" cy="14.2" r="1.4" fill="#eab308" ${ST}/><circle cx="24.6" cy="14.2" r="1.4" fill="#eab308" ${ST}/>`,

    'Slann Catcher': () =>
      `<path d="M5.6 30.2c1-7.4 4.2-10.4 10.4-10.4s9.4 3 10.4 10.4z" fill="#0369a1" ${S}/>` +
      `<path d="M10.4 20.6 16 25.4l5.6-4.8" fill="none" stroke="#facc15" stroke-width="1.7"/>` +
      `<circle cx="11.4" cy="8.2" r="3" fill="#38bdf8" ${S}/><circle cx="20.6" cy="8.2" r="3" fill="#38bdf8" ${S}/>` +
      `<path d="M10 8.2h2.8M19.2 8.2H22" stroke="#fef08a" stroke-width="1.5" stroke-linecap="round"/>` +
      `<path d="M8 14.4c0-3.4 3.4-5.4 8-5.4s8 2 8 5.4c0 3.2-3 5.4-8 5.4s-8-2.2-8-5.4z" fill="#38bdf8" ${S}/>` +
      `<path d="M10.4 16.4c3 1.4 8.2 1.4 11.2 0" fill="none" stroke="${K}" stroke-width="1.35" stroke-linecap="round"/>` +
      `<path d="M20.2 24.4c2.8-3 6.6-3.8 9.4-2.8-1.2 1.6-2.4 2.6-4.2 3 1.6.4 2.6 1.2 3 2.4-2.6.9-6 .4-8.2-1.6z" fill="#facc15" ${ST}/>`,

    'Slann Blitzer': () =>
      `<path d="M3.8 30.2c1-8.2 4.8-11.2 12.2-11.2s11.2 3 12.2 11.2z" fill="#14532d" ${S}/>` +
      `<path d="M3 24.8c.4-3.8 2.6-5.8 6-5.8l1.4 6H3.8zM29 24.8c-.4-3.8-2.6-5.8-6-5.8l-1.4 6h6.6z" fill="#eab308" ${ST}/>` +
      `<path d="M11 6.4 16 1.4l5 5z" fill="#eab308" ${ST}/>` +
      `<circle cx="11.2" cy="8.6" r="3" fill="#15803d" ${S}/><circle cx="20.8" cy="8.6" r="3" fill="#15803d" ${S}/>` +
      `<path d="M9.8 8.2l2.8.8M22.2 8.2l-2.8.8" stroke="#facc15" stroke-width="1.5" stroke-linecap="round"/>` +
      `<path d="M8 14.6c0-3.4 3.4-5.4 8-5.4s8 2 8 5.4c0 3.2-3 5.4-8 5.4s-8-2.2-8-5.4z" fill="#15803d" ${S}/>` +
      `<path d="M10.4 16.6c3 1.2 8.2 1.2 11.2 0" fill="none" stroke="${K}" stroke-width="1.4" stroke-linecap="round"/>` +
      `<path d="M21 21.4 29.6 18.8l-4 5.8 4 2.6-7.8-.6z" fill="#eab308" ${ST}/>`
  };

  return { BODY, HEAD, HAT, PROP, SCULPT };
})();

/* Explicit tabletop art definition for all 132 Blood Bowl positionals:
   [body, head, skin, hair/detail, jersey, accent, hat, prop]
   (Positionals present in _PI_PARTS.SCULPT render their bespoke full-canvas sculpt directly.) */
const POS_CHIBI = {
  // Amazon
  'Eagle Warrior':        ['fur',  'human',     '#d89b72','#2d1e17','#17806f','#eab308','eagle',    'none'],
  'Python Warrior':       ['light','human',     '#d89b72','#2d1e17','#17806f','#22c55e','python',   'ball'],
  'Piranha Warrior':      ['fur',  'human',     '#d89b72','#2d1e17','#0f766e','#38bdf8','piranha',  'spike'],
  'Jaguar Warrior':       ['arm',  'human',     '#d89b72','#2d1e17','#115e59','#f59e0b','jaguar',   'shield'],
  // Black Orc
  'Goblin Bruiser':       ['arm',  'goblin',    '#6b9b34','#3f6212','#2c2f36','#94a3b8','helm',     'spike'],
  'Black Orc':            ['big',  'blkorc',    '#3a6324','#1e3a12','#26282e','#cbd5e1','bhelm',    'shield'],
  'Trained Troll':        ['none', 'orc',       '#5a8a78','#84a98c','#3f4a3c','#a3b18a','none',     'none'],
  // Bretonnian
  'Bretonnian Squire':    ['std',  'human',     '#f0c39a','#6b4423','#2a4f9e','#eab308','cap',      'none'],
  'Knight Catcher':       ['royal','human',     '#f0c39a','#6b4423','#2a4f9e','#f8fafc','knight',   'wing'],
  'Knight Thrower':       ['royal','human',     '#f0c39a','#6b4423','#2a4f9e','#eab308','knight',   'ball'],
  'Grail Knight':         ['arm',  'human',     '#f0c39a','#6b4423','#1d3f8a','#eab308','grail',    'shield'],
  // Chaos Chosen
  'Beastman Lineman':     ['fur',  'beast',     '#7c5338','#a67c52','#7f1d1d','#d4a03a','none',     'none'],
  'Chaos Chosen':         ['arm',  'human',     '#d4b59e','#27272a','#7f1d1d','#d4a03a','chaoshelm','spike'],
  'Minotaur':             ['none', 'beast',     '#6e4228','#9c6a4a','#7f1d1d','#eab308','none',     'none'],
  'Ogre':                 ['none', 'human',     '#d9a679','#4a3525','#5c4033','#cbd5e1','none',     'none'],
  'Troll':                ['none', 'orc',       '#518574','#7da896','#3b4d3e','#9ca3af','none',     'none'],
  // Chaos Dwarf
  'Hobgoblin Lineman':    ['std',  'goblin',    '#c47a44','#7c2d12','#7c2d12','#d97706','cap',      'none'],
  'Sneaky Stabba':        ['robe', 'goblin',    '#c47a44','#7c2d12','#3f1d1d','#d97706','assassin', 'dagger'],
  'Chaos Dwarf Blocker':  ['arm',  'cdwarf',    '#d8a98a','#1f1d1d','#7f1d1d','#eab308','cdhat',    'shield'],
  'Flamesmith':           ['arm',  'cdwarf',    '#d8a98a','#1f1d1d','#9a3412','#f97316','cdflame',  'flame'],
  'Bull Centaur':         ['none', 'cdwarf',    '#c99778','#1a1717','#7f1d1d','#eab308','none',     'none'],
  // Chaos Renegade
  'Renegade Human':       ['std',  'human',     '#e5b894','#27272a','#4c1d95','#c084fc','cap',      'none'],
  'Renegade Goblin':      ['std',  'goblin',    '#659432','#365314','#4c1d95','#c084fc','band',     'none'],
  'Renegade Orc':         ['arm',  'orc',       '#4d7c2b','#2a4716','#4c1d95','#c084fc','none',     'spike'],
  'Renegade Skaven':      ['light','skaven',    '#7c6350','#3f3228','#4c1d95','#c084fc','band',     'none'],
  'Renegade Dark Elf':    ['light','darkelf',   '#dfd3e3','#1e1b2e','#4c1d95','#c084fc','band',     'dagger'],
  'Renegade Human Thrower':['std', 'human',     '#e5b894','#27272a','#4c1d95','#c084fc','helm',     'ball'],
  'Rat Ogre':             ['none', 'skaven',    '#7a6252','#4a3b31','#4c1d95','#84cc16','none',     'none'],
  // Dark Elf
  'Dark Elf Lineman':     ['std',  'darkelf',   '#e2d8e8','#1c1726','#3b2766','#c084fc','helm',     'none'],
  'Dark Elf Runner':      ['light','darkelf',   '#e2d8e8','#1c1726','#3b2766','#e879f9','band',     'ball'],
  'Dark Elf Assassin':    ['robe', 'darkelf',   '#e2d8e8','#1c1726','#3c2866','#d8b4fe','assassin', 'daggers'],
  'Dark Elf Blitzer':     ['arm',  'darkelf',   '#e2d8e8','#1c1726','#3b2766','#d8b4fe','bhelm',    'spike'],
  'Witch Elf':            ['light','darkelf',   '#e8dfee','#4c1d95','#7f1d1d','#e879f9','witch',    'claw'],
  // Dwarf
  'Dwarf Lineman':        ['arm',  'dwarf',     '#efc29b','#7c4a21','#1e40af','#eab308','helm',     'none'],
  'Dwarf Runner':         ['std',  'dwarf',     '#efc29b','#9a5b25','#1e40af','#eab308','whelm',    'ball'],
  'Dwarf Blitzer':        ['arm',  'dwarf',     '#efc29b','#523620','#1e40af','#eab308','bhelm',    'spike'],
  'Troll Slayer':         ['none', 'dwarf',     '#efc29b','#ea580c','#efc29b','#1d4ed8','none',     'none'],
  'Deathroller':          ['none', 'dwarf',     '#b45309','#64748b','#b45309','#eab308','none',     'none'],
  // Elven Union
  'Elf Lineman':          ['std',  'elf',       '#f3ccb0','#e6c25e','#1c6cb5','#f8fafc','cap',      'none'],
  'Elf Thrower':          ['light','elf',       '#f3ccb0','#e6c25e','#1c6cb5','#38bdf8','band',     'ball'],
  'Elf Catcher':          ['light','elf',       '#f3ccb0','#e6c25e','#1c6cb5','#facc15','whelm',    'wing'],
  'Elf Blitzer':          ['arm',  'elf',       '#f3ccb0','#e6c25e','#1c6cb5','#f8fafc','bhelm',    'spike'],
  // Gnome
  'Gnome Lineman':        ['std',  'gnome',     '#f2c5a0','#f2efe8','#3f7a24','#dc2626','gnomecap', 'none'],
  'Woodland Fox':         ['none', 'gnome',     '#e06d2b','#f8f5ee','#3f7a24','#eab308','none',     'none'],
  'Gnome Illusionist':    ['robe', 'gnome',     '#f2c5a0','#f2efe8','#3b82f6','#facc15','wizhat',   'star'],
  'Gnome Beastmaster':    ['fur',  'gnome',     '#f2c5a0','#f2efe8','#65a30d','#b45309','gnomecap', 'crook'],
  'Altern Forest Treeman':['none', 'gnome',     '#6e4b2e','#3f7d20','#4d331d','#65a30d','none',     'none'],
  // Goblin
  'Goblin Lineman':       ['std',  'goblin',    '#6ea336','#3f6212','#65a30d','#eab308','cap',      'none'],
  'Looney':               ['none', 'goblin',    '#6ea336','#3f6212','#b91c1c','#facc15','none',     'none'],
  'Bomma':                ['none', 'goblin',    '#6ea336','#3f6212','#334155','#f97316','none',     'none'],
  "'Ooligan":             ['none', 'goblin',    '#6ea336','#3f6212','#7f1d1d','#eab308','none',     'none'],
  'Doom Diver':           ['none', 'goblin',    '#6ea336','#3f6212','#92400e','#facc15','none',     'none'],
  'Fanatic':              ['none', 'goblin',    '#6ea336','#3f6212','#4338ca','#facc15','none',     'none'],
  'Pogoer':               ['none', 'goblin',    '#6ea336','#3f6212','#ca8a04','#fef08a','none',     'none'],
  // Halfling
  'Halfling Hopeful':     ['std',  'halfling',  '#f3c7a2','#8b5a2b','#b45309','#facc15','pot',      'none'],
  'Halfling Hefty':       ['none', 'halfling',  '#f3c7a2','#6b4423','#b45309','#cbd5e1','none',     'none'],
  'Halfling Catcher':     ['light','halfling',  '#f3c7a2','#9a6324','#15803d','#facc15','whelm',    'wing'],
  // High Elf
  'High Elf Lineman':     ['royal','elf',       '#f5d5bc','#f4d06f','#1d4ed8','#eab308','helm',     'none'],
  'Phoenix Warrior':      ['royal','elf',       '#f5d5bc','#f4d06f','#b45309','#facc15','phoenix',  'ball'],
  'Dragon Prince':        ['arm',  'elf',       '#f5d5bc','#f4d06f','#1e3a8a','#eab308','dragon',   'wing'],
  'White Lion':           ['fur',  'elf',       '#f5d5bc','#f4d06f','#1d4ed8','#f8fafc','lion',     'spike'],
  // Human
  'Human Lineman':        ['std',  'human',     '#efc29b','#5c3d2e','#2563eb','#f8fafc','cap',      'none'],
  'Human Catcher':        ['light','human',     '#efc29b','#5c3d2e','#2563eb','#facc15','whelm',    'wing'],
  'Human Thrower':        ['std',  'human',     '#efc29b','#5c3d2e','#2563eb','#f8fafc','helm',     'ball'],
  'Human Blitzer':        ['arm',  'human',     '#efc29b','#5c3d2e','#2563eb','#facc15','bhelm',    'spike'],
  // Imperial Nobility
  'Imperial Retainer':    ['std',  'human',     '#f0c4a0','#4b3621','#6b1b4c','#eab308','cap',      'none'],
  'Imperial Thrower':     ['royal','human',     '#f0c4a0','#4b3621','#6b1b4c','#facc15','cavalier', 'ball'],
  'Bodyguard':            ['arm',  'human',     '#f0c4a0','#4b3621','#6b1b4c','#cbd5e1','bhelm',    'shield'],
  'Noble Blitzer':        ['royal','human',     '#f0c4a0','#4b3621','#6b1b4c','#f8fafc','cavalier', 'spike'],
  // Khorne
  'Bloodborn Marauder':   ['fur',  'human',     '#e2ad87','#3b1d14','#991b1b','#d4a03a','band',     'none'],
  'Khorngor':             ['fur',  'khornegor', '#8c2d23','#5c1d18','#991b1b','#eab308','none',     'spike'],
  'Bloodseeker':          ['arm',  'human',     '#d49c78','#291410','#991b1b','#eab308','khorne',   'shield'],
  'Bloodspawn':           ['none', 'khornegor', '#991b1b','#d4a03a','#450a0a','#eab308','none',     'none'],
  // Lizardmen
  'Skink Lineman':        ['light','skink',     '#20a894','#eab308','#0f766e','#facc15','none',     'none'],
  'Chameleon Skink':      ['none', 'skink',     '#4ade80','#f97316','#166534','#a3e635','none',     'none'],
  'Saurus Blocker':       ['arm',  'saurus',    '#1b7f79','#eab308','#115e59','#f59e0b','none',     'shield'],
  'Kroxigor':             ['none', 'saurus',    '#15695c','#d97706','#0f4c45','#facc15','none',     'none'],
  // Necromantic Horror
  'Zombie Lineman':       ['std',  'zombie',    '#8ba888','#4a5d48','#3f3f46','#94a3b8','none',     'none'],
  'Ghoul Runner':         ['light','ghoul',     '#94a694','#4b5563','#4a3c5e','#a78bfa','none',     'wing'],
  'Wraith':               ['none', 'skel',      '#3a7b85','#5ef2e6','#1e3a42','#5ef2e6','none',     'none'],
  'Flesh Golem':          ['none', 'zombie',    '#789278','#3f4f3f','#3f364f','#94a3b8','none',     'none'],
  'Werewolf':             ['none', 'human',     '#6b7280','#cbd5e1','#4a3c5e','#facc15','none',     'none'],
  // Night Goblins
  'Night Goblin Lineman': ['robe', 'ngoblin',   '#6a9938','#343c5e','#343c5e','#eab308','none',     'none'],
  'Squig Herder':         ['none', 'ngoblin',   '#6a9938','#3b4368','#3b4368','#d4a373','none',     'none'],
  'Squig Wrangler':       ['none', 'ngoblin',   '#6a9938','#3b4368','#4338ca','#f97316','none',     'none'],
  'Squig Hopper':         ['none', 'ngoblin',   '#dc2626','#facc15','#343c5e','#eab308','none',     'none'],
  'Cave Squig':           ['none', 'ngoblin',   '#dc2626','#facc15','#7f1d1d','#facc15','none',     'none'],
  // Norse
  'Norse Raider':         ['fur',  'human',     '#f1c49d','#d4a03a','#2c5c8f','#e2e8f0','viking',   'none'],
  'Beer Boar':            ['none', 'human',     '#8d5a36','#d69e72','#2c5c8f','#eab308','none',     'none'],
  'Norse Berserker':      ['bare', 'dwarf',     '#f1c49d','#c2410c','#f1c49d','#2c5c8f','viking',   'spike'],
  'Valkyrie':             ['royal','human',     '#f3c8a4','#eab308','#2c5c8f','#f8fafc','valkyrie', 'ball'],
  'Ulfwerener':           ['none', 'human',     '#cbd5e1','#f8fafc','#2c5c8f','#7dd3fc','none',     'none'],
  'Yhetee':               ['none', 'human',     '#e2f1f8','#93c5fd','#1e40af','#bae6fd','none',     'none'],
  // Nurgle
  'Rotter Lineman':       ['std',  'zombie',    '#849956','#4d5d2b','#4d5d2b','#a3e635','none',     'none'],
  'Pestigor':             ['fur',  'pestigor',  '#708242','#99a868','#4d5d2b','#c2d94e','none',     'spike'],
  'Bloater':              ['none', 'zombie',    '#5d7032','#a3e635','#3f4f20','#a3e635','none',     'none'],
  'Rotspawn':             ['none', 'zombie',    '#6c8236','#fef08a','#3f4f20','#a3e635','none',     'none'],
  // Ogre
  'Gnoblar Lineman':      ['std',  'gnoblar',   '#7e9668','#4a5c3d','#784421','#d4a373','none',     'none'],
  'Ogre Blocker':         ['none', 'human',     '#d9a679','#4a3525','#784421','#eab308','none',     'none'],
  'Ogre Runt Punter':     ['none', 'human',     '#d9a679','#4a3525','#784421','#f97316','none',     'none'],
  // Orc
  'Orc Lineman':          ['std',  'orc',       '#4d8c32','#2b541a','#2f6e24','#eab308','cap',      'none'],
  'Orc Thrower':          ['std',  'orc',       '#4d8c32','#2b541a','#2f6e24','#facc15','helm',     'ball'],
  'Orc Blitzer':          ['arm',  'orc',       '#4d8c32','#2b541a','#2f6e24','#eab308','bhelm',    'spike'],
  'Big Un Blocker':       ['big',  'orc',       '#3f7a26','#1e4212','#1e4d18','#cbd5e1','bhelm',    'shield'],
  // Shambling Undead
  'Skeleton Lineman':     ['std',  'skel',      '#ede6d6','#fde047','#475569','#cbd5e1','cap',      'none'],
  'Wight Blitzer':        ['arm',  'skel',      '#e2e8f0','#38bdf8','#334155','#eab308','crown',    'spike'],
  'Mummy':                ['none', 'skel',      '#e8dec6','#a89878','#57534e','#eab308','none',     'none'],
  // Skaven
  'Skaven Clanrat':       ['std',  'skaven',    '#8a6b52','#4a3728','#7c2d12','#eab308','cap',      'none'],
  'Skaven Thrower':       ['light','skaven',    '#8a6b52','#4a3728','#7c2d12','#facc15','band',     'ball'],
  'Gutter Runner':        ['none', 'skaven',    '#6b5340','#2e231a','#3c2866','#c084fc','none',     'none'],
  'Skaven Blitzer':       ['arm',  'skaven',    '#7d5e46','#3d2d20','#7c2d12','#eab308','bhelm',    'spike'],
  // Slann
  'Slann Lineman':        ['none', 'skink',     '#22a89f','#a7f3d0','#0f766e','#eab308','none',     'none'],
  'Slann Catcher':        ['none', 'skink',     '#38bdf8','#bae6fd','#0369a1','#facc15','none',     'none'],
  'Slann Blitzer':        ['none', 'skink',     '#15803d','#bbf7d0','#14532d','#eab308','none',     'none'],
  // Snotling
  'Snotling Lineman':     ['std',  'snot',      '#82b83a','#4d7c0f','#a14020','#eab308','none',     'none'],
  'Fun Hoppa':            ['none', 'snot',      '#82b83a','#4d7c0f','#a14020','#facc15','none',     'none'],
  'Stilty Runna':         ['none', 'snot',      '#82b83a','#4d7c0f','#a14020','#d4a373','none',     'none'],
  'Fungus Flinga':        ['none', 'snot',      '#82b83a','#4d7c0f','#7c2d12','#ef4444','none',     'none'],
  'Pump Wagon':           ['none', 'snot',      '#8b5a2b','#57534e','#a14020','#eab308','none',     'none'],
  // Tomb Kings
  'Tomb Kings Thrower':   ['royal','skel',      '#e8dec6','#38e8d6','#a17418','#38e8d6','nemes',    'ball'],
  'Tomb Kings Blitzer':   ['arm',  'skel',      '#e8dec6','#facc15','#a17418','#eab308','nemes',    'spike'],
  'Tomb Guardian':        ['none', 'skel',      '#dfd1b4','#9a8254','#8a6312','#38e8d6','none',     'none'],
  // Vampire
  'Thrall Lineman':       ['std',  'thrall',    '#e8cfc2','#3f3f46','#4c0d1f','#94a3b8','none',     'none'],
  'Vampire Runner':       ['royal','vamp',      '#f1e8eb','#18181b','#6b0f26','#f43f5e','collar',   'wing'],
  'Vampire Thrower':      ['royal','vamp',      '#f1e8eb','#18181b','#6b0f26','#eab308','collar',   'ball'],
  'Vampire Blitzer':      ['arm',  'vamp',      '#f1e8eb','#18181b','#6b0f26','#f43f5e','collar',   'spike'],
  'Vargheist':            ['none', 'vamp',      '#7f6b75','#2e1065','#4c0d1f','#ef4444','none',     'none'],
  // Wood Elf
  'Wood Elf Lineman':     ['light','elf',       '#f3ccb0','#854d0e','#2c6b28','#a3e635','cap',      'none'],
  'Wood Elf Thrower':     ['light','elf',       '#f3ccb0','#854d0e','#2c6b28','#facc15','band',     'ball'],
  'Wood Elf Catcher':     ['light','elf',       '#f3ccb0','#854d0e','#2c6b28','#86efac','whelm',    'wing'],
  'Wardancer':            ['none', 'elf',       '#f3ccb0','#dc2626','#166534','#facc15','none',     'none'],
  'Loren Forest Treeman': ['none', 'elf',       '#6e4b2e','#228b22','#3f2a17','#84cc16','none',     'none']
};

/* Render a crisp 32×32 stylized tabletop SVG portrait/sculpt for any Blood Bowl positional. */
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
      if (lc.includes('throw')) spec = ['std','human','#efc29b','#5c3d2e','#3b4252','#eab308','helm','ball'];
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
    const jersey = (resolvedKey === 'Skeleton Lineman' && raceKey === 'tomb-kings') ? '#a17418' : j;
    const hatKey = (resolvedKey === 'Skeleton Lineman' && raceKey === 'tomb-kings') ? 'nemes' : hat;
    svg = (BODY[bd] ? BODY[bd](jersey, a, sk) : '') +
          (HEAD[hd] ? HEAD[hd](sk, hr, (hat === 'bhelm' || prop === 'spike') ? 'f' : '') : '') +
          (HAT[hatKey] ? HAT[hatKey](jersey, a) : '') +
          (PROP[prop] ? PROP[prop](a) : '');
  }
  const title = key.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
  return `<svg class="pchi" width="${sz}" height="${sz}" viewBox="0 0 32 32" aria-hidden="true" title="${title}">${svg}</svg>`;
}
