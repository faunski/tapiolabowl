/* ---------- Small chibi-style SVG icons for every Blood Bowl positional (32×32 viewBox).
   Original vector artwork drawn for Tapiola Blood Bowl: oversized expressive heads,
   crisp ink outlines (#151210), race anatomy, and distinct role headgear/props. ---------- */
const _PI_PARTS = (() => {
  const K = '#151210'; // crisp ink outline
  const S = `stroke="${K}" stroke-width="1.35" stroke-linejoin="round" stroke-linecap="round"`;
  const ST = `stroke="${K}" stroke-width="1.05" stroke-linejoin="round" stroke-linecap="round"`;

  // Eyes helpers
  const eyeCute = (y=15.4, dx=3.1, c='#151210') =>
    `<circle cx="${16-dx}" cy="${y}" r="1.45" fill="${c}"/><circle cx="${16+dx}" cy="${y}" r="1.45" fill="${c}"/><circle cx="${15.55-dx}" cy="${y-.45}" r=".5" fill="#fff"/><circle cx="${15.55+dx}" cy="${y-.45}" r=".5" fill="#fff"/>`;
  const eyeFierce = (y=15.4, dx=3.2, c='#151210', brow=K) =>
    `${eyeCute(y,dx,c)}<path d="M${13.8-dx} ${y-2.2}l${3.1} 1.2M${18.2+dx} ${y-2.2}l${-3.1} 1.2" stroke="${brow}" stroke-width="1.2" stroke-linecap="round"/>`;
  const eyeGlow = (y=15.4, dx=3.1, g='#ffe854') =>
    `<ellipse cx="${16-dx}" cy="${y}" rx="1.65" ry="1.35" fill="${K}"/><ellipse cx="${16+dx}" cy="${y}" rx="1.65" ry="1.35" fill="${K}"/><circle cx="${16-dx}" cy="${y}" r=".85" fill="${g}"/><circle cx="${16+dx}" cy="${y}" r=".85" fill="${g}"/>`;
  const eyeSlit = (y=15.2, dx=3.3, bg='#f7d94c') =>
    `<circle cx="${16-dx}" cy="${y}" r="1.7" fill="${bg}" stroke="${K}" stroke-width=".8"/><circle cx="${16+dx}" cy="${y}" r="1.7" fill="${bg}" stroke="${K}" stroke-width=".8"/><path d="M${16-dx} ${y-1.1}v2.2M${16+dx} ${y-1.1}v2.2" stroke="${K}" stroke-width=".95" stroke-linecap="round"/>`;

  // Bodies (drawn behind head, y=20..30)
  const BODY = {
    std: (j,a) => `<path d="M8.5 29.8c.5-4.4 3.2-6.6 7.5-6.6s7 2.2 7.5 6.6z" fill="${j}" ${S}/><path d="M12.6 23.4 16 26.8l3.4-3.4" fill="none" stroke="${a}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`,
    arm: (j,a) => `<path d="M6.6 29.8c.5-5 3.6-7.2 9.4-7.2s8.9 2.2 9.4 7.2z" fill="${j}" ${S}/><path d="M5.6 25.4c0-2 1.8-3.4 4.2-3.4l1.2 4.6H6.2zM26.4 25.4c0-2-1.8-3.4-4.2-3.4L21 26.6h4.8z" fill="${a}" ${ST}/><path d="M13 24.4h6v4.8h-6z" fill="${a}" opacity=".35"/>`,
    light: (j,a) => `<path d="M9.6 29.8c.4-4 2.7-6.2 6.4-6.2s6 2.2 6.4 6.2z" fill="${j}" ${S}/><path d="M11 23.8c1.5 1.4 8.5 1.4 10 0l-1 2.2c-2.5 1-5.5 1-8 0z" fill="${a}" ${ST}/>`,
    robe: (j,a) => `<path d="M7.6 29.8c.8-4.8 3.5-7 8.4-7s7.6 2.2 8.4 7z" fill="${j}" ${S}/><path d="M13 23.4 16 29.4l3-6" fill="${a}" ${ST}/>`,
    fur: (j,a) => `<path d="M7.8 29.8c.6-4.5 3.3-6.8 8.2-6.8s7.6 2.3 8.2 6.8z" fill="${j}" ${S}/><path d="M8.4 24.8l2-2.4 2 1.8 1.8-2 1.8 2 1.8-2 2 1.8 2-2.4 1.8 2.6-2.4 1.4H10.8z" fill="${a}" ${ST}/>`,
    royal: (j,a) => `<path d="M6.4 29.8 8.6 22.8h14.8l2.2 7z" fill="${a}" ${S}/><path d="M9.8 29.8c.4-4.2 2.6-6.2 6.2-6.2s5.8 2 6.2 6.2z" fill="${j}" ${S}/><path d="M16 23.6v6" stroke="${a}" stroke-width="1.3"/>`,
    big: (j,a) => `<path d="M4.8 29.8c.5-5.8 4.4-8.4 11.2-8.4s10.7 2.6 11.2 8.4z" fill="${j}" ${S}/><path d="M5.4 25.8c.6-2.8 2.6-4.2 5.4-4.2l.8 4.6zM26.6 25.8c-.6-2.8-2.6-4.2-5.4-4.2l-.8 4.6z" fill="${a}" ${ST}/>`,
    none: () => ''
  };

  // Species Heads (drawn around cx=16, cy=14.5)
  const HEAD = {
    human: (sk,hr,ex) => `<circle cx="7.4" cy="15.2" r="1.9" fill="${sk}" ${ST}/><circle cx="24.6" cy="15.2" r="1.9" fill="${sk}" ${ST}/><ellipse cx="16" cy="14.8" rx="8.4" ry="8.1" fill="${sk}" ${S}/>${ex==='f'?eyeFierce(15.2,3.1):eyeCute(15.2,3.1)}<path d="M14.3 18.8c1 .7 2.4.7 3.4 0" fill="none" stroke="${K}" stroke-width="1.15" stroke-linecap="round"/>`,
    elf: (sk,hr,ex) => `<path d="M8.4 13.6 3 11.2l4.8 5.2zM23.6 13.6 29 11.2l-4.8 5.2z" fill="${sk}" ${S}/><ellipse cx="16" cy="14.9" rx="7.6" ry="7.9" fill="${sk}" ${S}/>${ex==='f'?eyeFierce(15.1,3):eyeCute(15.1,3)}<path d="M14.5 18.8c1 .6 2 .6 3 0" fill="none" stroke="${K}" stroke-width="1.1" stroke-linecap="round"/>`,
    darkelf: (sk,hr,ex) => `<path d="M8.4 13.4 2.8 10.6l4.9 5.5zM23.6 13.4 29.2 10.6l-4.9 5.5z" fill="${sk}" ${S}/><ellipse cx="16" cy="14.9" rx="7.5" ry="7.9" fill="${sk}" ${S}/>${eyeFierce(15.1,3,'#241135')}<path d="M14.2 18.9c1.2.5 2.4.5 3.6 0" fill="none" stroke="${K}" stroke-width="1.1" stroke-linecap="round"/>`,
    dwarf: (sk,hr) => `<ellipse cx="16" cy="14.2" rx="8.4" ry="7.6" fill="${sk}" ${S}/><path d="M7.6 15.8c0 5.8 3.6 10.2 8.4 10.2s8.4-4.4 8.4-10.2c-2.2 1.2-5 1.7-8.4 1.7s-6.2-.5-8.4-1.7z" fill="${hr}" ${S}/><path d="M10.4 17.6c1.8-1.4 4-1.4 5.6 0 1.6-1.4 3.8-1.4 5.6 0-.8 1.5-2.6 2-5.6 1-3 1-4.8.5-5.6-1z" fill="${hr}" ${ST}/>${eyeFierce(13.6,3.1,K,hr)}<circle cx="16" cy="15.8" r="1.5" fill="${sk}" ${ST}/>`,
    cdwarf: (sk,hr) => `<ellipse cx="16" cy="15.2" rx="8.2" ry="7.2" fill="${sk}" ${S}/><path d="M8.2 17c.2 5.4 3.2 9.4 7.8 9.4s7.6-4 7.8-9.4c-2.4 1-5 1.4-7.8 1.4S10.6 18 8.2 17z" fill="${hr}" ${S}/><path d="M12.2 19.6v5.2M16 20v5.8M19.8 19.6v5.2" stroke="#d4a03a" stroke-width="1.2" stroke-linecap="round"/>${eyeGlow(14.6,3,'#ff7832')}<path d="M12.8 18.2l1.2-1.8 1.2 1.8M16.8 18.2l1.2-1.8 1.2 1.8" fill="#f7f2e4" ${ST}/>`,
    orc: (sk,hr) => `<path d="M8.2 13.4 3.4 11.4l4.4 4.8zM23.8 13.4 28.6 11.4l-4.4 4.8z" fill="${sk}" ${S}/><path d="M7.6 14.2c0-4.6 3.5-7.6 8.4-7.6s8.4 3 8.4 7.6c0 4.8-2.6 8.6-8.4 8.6s-8.4-3.8-8.4-8.6z" fill="${sk}" ${S}/>${eyeFierce(14.2,3.3,'#b91c1c')}<path d="M11.4 19.2h9.2" stroke="${K}" stroke-width="1.3" stroke-linecap="round"/><path d="M11.6 19.4l-.8-2.8 2.2 2.4zM20.4 19.4l.8-2.8-2.2 2.4z" fill="#f6f1e0" ${ST}/>`,
    blkorc: (sk,hr) => `<path d="M7.4 13.2 2.6 11l4.4 5zM24.6 13.2 29.4 11l-4.4 5z" fill="${sk}" ${S}/><path d="M6.8 14c0-5 3.8-7.8 9.2-7.8s9.2 2.8 9.2 7.8c0 5-2.8 9-9.2 9s-9.2-4-9.2-9z" fill="${sk}" ${S}/>${eyeGlow(13.8,3.4,'#ff5938')}<path d="M9.6 18.6h12.8l-1.2 4H10.8z" fill="#4e5660" ${ST}/><path d="M10.8 19l-1.1-3.4 2.6 2.8zM21.2 19l1.1-3.4-2.6 2.8z" fill="#f7f2e3" ${ST}/>`,
    goblin: (sk,hr) => `<path d="M8.6 14 1.8 11.4 7.6 17.6zM23.4 14l6.8-2.6-5.8 6.2z" fill="${sk}" ${S}/><ellipse cx="16" cy="15.2" rx="7.6" ry="7" fill="${sk}" ${S}/>${eyeFierce(14.5,3,'#e63946')}<path d="M16 15.2c1.2 1.2 1.2 2.6-.3 3" fill="none" stroke="${K}" stroke-width="1.15" stroke-linecap="round"/><path d="M12.2 19.2c2.2 1.4 5.4 1.4 7.6 0" fill="none" stroke="${K}" stroke-width="1.2" stroke-linecap="round"/>`,
    ngoblin: (sk,hr) => `<path d="M9.2 15.6 2.8 13.8 8 18.4zM22.8 15.6l6.4-1.8-5.2 4.6z" fill="${sk}" ${S}/><path d="M16 3.2c-5.4 3.6-8.6 9-8.6 15.6 0 2 1.2 3.8 3.2 4.2h10.8c2-.4 3.2-2.2 3.2-4.2 0-6.6-3.2-12-8.6-15.6z" fill="${hr}" ${S}/><path d="M9.8 18.8c.6-4.2 2.8-6.4 6.2-6.4s5.6 2.2 6.2 6.4c-1.8 2.2-10.6 2.2-12.4 0z" fill="#121318" ${ST}/>${eyeGlow(16.2,2.7,'#f2f542')}<path d="M13 19.8c1.8.9 4.2.9 6 0" stroke="#7ab344" stroke-width="1.1" fill="none" stroke-linecap="round"/>`,
    snot: (sk,hr) => `<path d="M9.2 15 2.4 12.6 8.4 18.2zM22.8 15l6.8-2.4-6 5.6z" fill="${sk}" ${S}/><circle cx="16" cy="16" r="6.8" fill="${sk}" ${S}/>${eyeCute(15.2,2.8)}<path d="M12.4 18.8c1.8 1.8 5.4 1.8 7.2 0z" fill="#fff" ${ST}/>`,
    gnoblar: (sk,hr) => `<path d="M8.8 14.8 1.6 13.4 8.2 18.2zM23.2 14.8l7.2-1.4-6.6 4.8z" fill="${sk}" ${S}/><ellipse cx="16" cy="15.8" rx="7.2" ry="6.6" fill="${sk}" ${S}/>${eyeCute(14.6,2.9)}<ellipse cx="16" cy="17.2" rx="2.1" ry="1.6" fill="${sk}" ${ST}/><path d="M13.2 19.8c1.6.9 4 .9 5.6 0" fill="none" stroke="${K}" stroke-width="1.15" stroke-linecap="round"/>`,
    halfling: (sk,hr) => `<path d="M8.4 11.4c.6-4.2 3.8-6.4 7.6-6.4s7 2.2 7.6 6.4c-1.8-1-3.6-1.4-7.6-1.4s-5.8.4-7.6 1.4z" fill="${hr}" ${S}/><ellipse cx="16" cy="15.4" rx="8.4" ry="7.6" fill="${sk}" ${S}/><circle cx="10.4" cy="17.2" r="1.5" fill="#f08c8c" opacity=".6"/><circle cx="21.6" cy="17.2" r="1.5" fill="#f08c8c" opacity=".6"/>${eyeCute(14.8,3)}<path d="M13.6 18.6c1.3 1.2 3.5 1.2 4.8 0" fill="none" stroke="${K}" stroke-width="1.2" stroke-linecap="round"/>`,
    gnome: (sk,hr) => `<ellipse cx="16" cy="15.6" rx="7.8" ry="7" fill="${sk}" ${S}/><path d="M9.4 17.8c.4 4.2 3.2 6.8 6.6 6.8s6.2-2.6 6.6-6.8c-2 .9-4.4 1.2-6.6 1.2s-4.6-.3-6.6-1.2z" fill="#f2efe8" ${S}/><circle cx="16" cy="16.8" r="1.6" fill="#f3a892" ${ST}/>${eyeCute(14.8,2.9)}`,
    skaven: (sk,hr) => `<circle cx="8.2" cy="9.6" r="3.4" fill="${sk}" ${S}/><circle cx="8.2" cy="9.6" r="1.8" fill="#e5989b"/><circle cx="23.8" cy="9.6" r="3.4" fill="${sk}" ${S}/><circle cx="23.8" cy="9.6" r="1.8" fill="#e5989b"/><path d="M8.2 14.2c0-4.4 3.4-6.8 7.8-6.8s7.8 2.4 7.8 6.8c0 3.6-3.8 8.4-7.8 8.8-4-.4-7.8-5.2-7.8-8.8z" fill="${sk}" ${S}/>${eyeFierce(14.2,3,'#dc2626')}<ellipse cx="16" cy="19" rx="1.6" ry="1.2" fill="#d97b84" ${ST}/><path d="M15 20.6v1.8M17 20.6v1.8" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/><path d="M6.4 17.4l3.2.5M6.8 19.6l3-.4M25.6 17.4l-3.2.5M25.2 19.6l-3-.4" stroke="${K}" stroke-width=".9" stroke-linecap="round"/>`,
    skink: (sk,hr) => `<path d="M10.4 9.6 8.2 5.4l4 2.4L16 4.4l3.8 3.4 4-2.4-2.2 4.2z" fill="${hr}" ${S}/><ellipse cx="16" cy="15.4" rx="8.2" ry="7.2" fill="${sk}" ${S}/>${eyeSlit(14.6,3.4,'#fde047')}<path d="M12.4 19.2c2.2 1.1 5 1.1 7.2 0" fill="none" stroke="${K}" stroke-width="1.2" stroke-linecap="round"/>`,
    saurus: (sk,hr) => `<path d="M9.6 9.8 7.2 6l4.2 2L16 4.8l4.6 3.2 4.2-2-2.4 3.8z" fill="${hr}" ${S}/><path d="M7.4 14.6c0-4.6 3.6-7.4 8.6-7.4s8.6 2.8 8.6 7.4c0 4.4-2.4 8-8.6 8s-8.6-3.6-8.6-8z" fill="${sk}" ${S}/>${eyeSlit(14.2,3.4,'#f59e0b')}<path d="M10.4 19.2h11.2" stroke="${K}" stroke-width="1.3"/><path d="M11.8 19.2l.8 1.8.8-1.8M18.6 19.2l.8 1.8.8-1.8" fill="#fff" ${ST}/>`,
    krox: (sk,hr) => `<path d="M8.8 9.2 6.8 5.2l4.2 2.2L16 4l5 3.4 4.2-2.2-2 4z" fill="${hr}" ${S}/><path d="M6.2 14.4c0-5 4.2-7.8 9.8-7.8s9.8 2.8 9.8 7.8c0 4.8-3 8.8-9.8 8.8s-9.8-4-9.8-8.8z" fill="${sk}" ${S}/>${eyeSlit(13.2,3.8,'#facc15')}<path d="M9.2 18.8h13.6" stroke="${K}" stroke-width="1.4"/><path d="M10.6 18.8l1 2.2 1-2.2M14.8 18.8l1.2 2.4 1.2-2.4M19.4 18.8l1 2.2 1-2.2" fill="#f8f5e8" ${ST}/>`,
    slann: (sk,hr) => `<circle cx="11.2" cy="10.2" r="3.4" fill="${sk}" ${S}/><circle cx="20.8" cy="10.2" r="3.4" fill="${sk}" ${S}/><circle cx="11.2" cy="10.2" r="1.8" fill="#facc15"/><circle cx="20.8" cy="10.2" r="1.8" fill="#facc15"/><circle cx="11.2" cy="10.2" r=".95" fill="${K}"/><circle cx="20.8" cy="10.2" r=".95" fill="${K}"/><ellipse cx="16" cy="16.6" rx="9" ry="6.2" fill="${sk}" ${S}/><ellipse cx="16" cy="19.2" rx="6.6" ry="2.8" fill="${hr}" opacity=".85"/><path d="M10.4 17.6c3.2 1.8 8 1.8 11.2 0" fill="none" stroke="${K}" stroke-width="1.25" stroke-linecap="round"/>`,
    beast: (sk,hr) => `<path d="M9.6 11.4C5.4 10.6 3.6 7.8 4.4 4.2c1.6 2.4 3.4 3.4 6 3.4zM22.4 11.4c4.2-.8 6-3.6 5.2-7.2-1.6 2.4-3.4 3.4-6 3.4z" fill="#e3d6be" ${S}/><ellipse cx="16" cy="15.2" rx="8" ry="7.6" fill="${sk}" ${S}/>${eyeFierce(14.2,3,'#b91c1c')}<ellipse cx="16" cy="19.2" rx="4.2" ry="2.8" fill="${hr}" ${ST}/><circle cx="14.5" cy="18.8" r=".7" fill="${K}"/><circle cx="17.5" cy="18.8" r=".7" fill="${K}"/>`,
    khornegor: (sk,hr) => `<path d="M9.4 11.2C4.8 10.2 3.2 6.8 4.4 3c1.6 2.8 3.6 4 6 4zM22.6 11.2c4.6-1 6.2-4.4 5-8.2-1.6 2.8-3.6 4-6 4z" fill="#e6d6b5" ${S}/><ellipse cx="16" cy="15.2" rx="8" ry="7.6" fill="${sk}" ${S}/>${eyeGlow(14.2,3.1,'#facc15')}<ellipse cx="16" cy="19.2" rx="4.1" ry="2.7" fill="${hr}" ${ST}/><path d="M14.2 20.2h3.6" stroke="#d4a03a" stroke-width="1.3" stroke-linecap="round"/>`,
    pestigor: (sk,hr) => `<path d="M10.2 10.4C6.4 9.2 5 6.4 6.2 3.4c1.4 2.2 3 3.4 5 3.6zM21.8 10.4c2.4-.8 3.6-2.4 3.4-4.4l-3.8 1.6z" fill="#c7b992" ${S}/><ellipse cx="16" cy="15.2" rx="8.1" ry="7.6" fill="${sk}" ${S}/>${eyeGlow(14.4,3,'#a3e635')}<circle cx="11.4" cy="18" r="1.3" fill="#c2d94e" ${ST}/><ellipse cx="16" cy="19.4" rx="3.8" ry="2.5" fill="${hr}" ${ST}/>`,
    skel: (sk,hr) => `<path d="M8.6 14.4c0-4.8 3.3-7.8 7.4-7.8s7.4 3 7.4 7.8c0 2.6-1.2 4.6-2.8 5.6v2.6h-9.2V20c-1.6-1-2.8-3-2.8-5.6z" fill="${sk}" ${S}/>${eyeGlow(14.6,2.9,hr||'#fde047')}<path d="M16 16.8l-1 1.6h2z" fill="${K}"/><path d="M13.4 20.4v2.2M16 20.4v2.2M18.6 20.4v2.2" stroke="${K}" stroke-width="1"/>`,
    zombie: (sk,hr) => `<ellipse cx="16" cy="15.2" rx="8.2" ry="7.8" fill="${sk}" ${S}/><path d="M10.6 9.8l4.4 2.2M12.2 9.4l-1 2.2M14.2 10.4l-1 2.2" stroke="${K}" stroke-width=".95" stroke-linecap="round"/><circle cx="12.8" cy="15" r="1.9" fill="#f7f5e8" stroke="${K}" stroke-width="1"/><circle cx="12.8" cy="15.2" r=".75" fill="${K}"/><circle cx="19.2" cy="15.6" r="1.3" fill="${K}"/><path d="M12.8 19.6h6.4" stroke="${K}" stroke-width="1.2" stroke-linecap="round"/><path d="M17 19.6v2c0 .8 1.6.8 1.6 0v-2z" fill="#d96b78" ${ST}/>`,
    ghoul: (sk,hr) => `<path d="M8.4 13.8 4.4 12.2l3.8 4.2zM23.6 13.8l4-1.6-3.8 4.2z" fill="${sk}" ${S}/><ellipse cx="16" cy="15.4" rx="7.9" ry="7.4" fill="${sk}" ${S}/>${eyeGlow(14.6,3,'#e2f564')}<path d="M12.2 19.4h7.6" stroke="${K}" stroke-width="1.2"/><path d="M13.2 19.4l.7 1.7.7-1.7M17.4 19.4l.7 1.7.7-1.7" fill="#fff" ${ST}/>`,
    mummy: (sk,hr) => `<path d="M7.8 14.8c0-5 3.6-8.2 8.2-8.2s8.2 3.2 8.2 8.2c0 4.8-3 8.2-8.2 8.2s-8.2-3.4-8.2-8.2z" fill="${sk}" ${S}/><path d="M8.4 12.2h15.2M8.2 18.2h15.6M10.4 21h11.2" stroke="${hr}" stroke-width="1.15" opacity=".7"/>${eyeGlow(15,3,'#38e8d6')}`,
    wraith: (sk,hr) => `<path d="M16 4.4c-5.8 2.8-8.8 7.8-8.8 14.8 0 3.2 1.8 5.2 4.4 5.2l2-1.8 2.4 2 2.4-2 2 1.8c2.6 0 4.4-2 4.4-5.2 0-7-3-12-8.8-14.8z" fill="${sk}" ${S}/><path d="M10.4 16.4c.6-4.2 2.6-6.2 5.6-6.2s5 2 5.6 6.2c-1.8 2.6-9.4 2.6-11.2 0z" fill="#101a20" ${ST}/>${eyeGlow(15.2,2.6,'#5ef2e6')}`,
    golem: (sk,hr) => `<rect x="5.4" y="18.2" width="3" height="2.4" rx=".6" fill="#9ca3af" ${ST}/><rect x="23.6" y="18.2" width="3" height="2.4" rx=".6" fill="#9ca3af" ${ST}/><rect x="8.2" y="7.6" width="15.6" height="14.8" rx="3.2" fill="${sk}" ${S}/><path d="M9.6 11.4h12.8M13 10.2v2.4M16 10.2v2.4M19 10.2v2.4" stroke="${K}" stroke-width="1"/>${eyeFierce(15.4,3.1,'#e2f564')}<path d="M12.6 19.6h6.8" stroke="${K}" stroke-width="1.3" stroke-linecap="round"/>`,
    wolf: (sk,hr) => `<path d="M9.4 11.2 6.8 4.4l5.8 4.4zM22.6 11.2l2.6-6.8-5.8 4.4z" fill="${sk}" ${S}/><ellipse cx="16" cy="15.4" rx="8.2" ry="7.4" fill="${sk}" ${S}/>${eyeGlow(14.2,3.1,'#facc15')}<ellipse cx="16" cy="18.8" rx="4.2" ry="2.9" fill="${hr}" ${ST}/><path d="M14.6 17.6h2.8L16 19z" fill="${K}"/><path d="M13.2 20.4l.8 1.6.8-1.6M17.2 20.4l.8 1.6.8-1.6" fill="#fff" ${ST}/>`,
    vamp: (sk,hr) => `<path d="M8.4 13.6 4.4 11.8l3.8 4.2zM23.6 13.6l4-1.8-3.8 4.2z" fill="${sk}" ${S}/><ellipse cx="16" cy="15" rx="7.8" ry="7.8" fill="${sk}" ${S}/><path d="M8.4 13.4c.4-4.6 3.6-6.8 7.6-6.8s7.2 2.2 7.6 6.8c-2-1.8-4.4-2.2-7.6-.4-3.2-1.8-5.6-1.4-7.6.4z" fill="${hr}" ${S}/>${eyeFierce(15.4,3,'#b91c1c')}<path d="M13.2 19.2h5.6" stroke="${K}" stroke-width="1.15"/><path d="M14 19.2l.6 1.7.6-1.7M16.8 19.2l.6 1.7.6-1.7" fill="#fff" ${ST}/>`,
    varg: (sk,hr) => `<path d="M8.8 12.2 3.2 4.6l8 4.8zM23.2 12.2l5.6-7.6-8 4.8z" fill="${sk}" ${S}/><ellipse cx="16" cy="15.6" rx="8.4" ry="7.6" fill="${sk}" ${S}/>${eyeGlow(14.6,3.2,'#ef4444')}<path d="M11.2 19.2h9.6" stroke="${K}" stroke-width="1.3"/><path d="M12.2 19.2l1 2.4 1-2.4M17.8 19.2l1 2.4 1-2.4" fill="#fff" ${ST}/>`,
    ogre: (sk,hr) => `<circle cx="6.8" cy="15.4" r="2.1" fill="${sk}" ${ST}/><circle cx="25.2" cy="15.4" r="2.1" fill="${sk}" ${ST}/><ellipse cx="16" cy="14.8" rx="9.4" ry="8.4" fill="${sk}" ${S}/>${eyeFierce(14,3.4)}<path d="M11.6 19.2c2.8 1.2 6 1.2 8.8 0" fill="none" stroke="${K}" stroke-width="1.35" stroke-linecap="round"/><path d="M13 19.4l.7-1.8.8 1.9M17.5 19.5l.8-1.9.7 1.8" fill="#f7f2e3" ${ST}/>`,
    troll: (sk,hr) => `<path d="M7.6 14 2.8 13l4.6 4.2zM24.4 14l4.8-1-4.6 4.2z" fill="${sk}" ${S}/><ellipse cx="16" cy="14.8" rx="9" ry="8.2" fill="${sk}" ${S}/><circle cx="11.2" cy="10.4" r="1.2" fill="${hr}" opacity=".8"/><circle cx="21.4" cy="11.2" r="1" fill="${hr}" opacity=".8"/>${eyeCute(13.8,3.2,'#facc15')}<ellipse cx="16" cy="16.2" rx="2.3" ry="1.8" fill="${sk}" ${ST}/><path d="M11 19.6c3 1.4 7 1.4 10 0" fill="none" stroke="${K}" stroke-width="1.3"/><path d="M12.2 19.6l.6-2 1.2 2M18 19.6l1.2-2 .6 2" fill="#f6f1e0" ${ST}/>`,
    mino: (sk,hr) => `<path d="M8.4 11.4C3.6 10.6 2 7 3.2 3.2c1.8 2.8 4 4.2 6.6 4.4zM23.6 11.4c4.8-.8 6.4-4.4 5.2-8.2-1.8 2.8-4 4.2-6.6 4.4z" fill="#e6d6b5" ${S}/><ellipse cx="16" cy="15.2" rx="8.6" ry="7.8" fill="${sk}" ${S}/>${eyeGlow(13.8,3.4,'#ef4444')}<ellipse cx="16" cy="19.6" rx="4.6" ry="3" fill="${hr}" ${ST}/><circle cx="16" cy="21.4" r="2" fill="none" stroke="#eab308" stroke-width="1.4"/>`,
    ratogre: (sk,hr) => `<circle cx="7.6" cy="9.4" r="3.2" fill="${sk}" ${S}/><circle cx="24.4" cy="9.4" r="3.2" fill="${sk}" ${S}/><path d="M6.8 14.4c0-4.8 4-7.4 9.2-7.4s9.2 2.6 9.2 7.4c0 4.4-4.2 8.8-9.2 9-5-.2-9.2-4.6-9.2-9z" fill="${sk}" ${S}/>${eyeGlow(13.8,3.4,'#84cc16')}<ellipse cx="16" cy="19" rx="2" ry="1.4" fill="#d97b84" ${ST}/><path d="M13 20.8l.9 2 .9-2M17.2 20.8l.9 2 .9-2" fill="#f8f5e8" ${ST}/>`,
    tree: (sk,hr) => `<path d="M6.8 11.6C6.4 6.2 10.4 3.4 16 3.4s9.6 2.8 9.2 8.2c-2.4-1.2-5.4-1.6-9.2-1.6s-6.8.4-9.2 1.6z" fill="${hr}" ${S}/><path d="M7.6 12.2c0-1.6 3.6-2.4 8.4-2.4s8.4.8 8.4 2.4v8.2c0 2.4-3.6 3.6-8.4 3.6s-8.4-1.2-8.4-3.6z" fill="${sk}" ${S}/>${eyeGlow(15.2,3.2,'#facc15')}<path d="M12.2 19.6c2.2-1 5.4-1 7.6 0" fill="none" stroke="${K}" stroke-width="1.3" stroke-linecap="round"/><path d="M10.4 11.6v2.2M21.6 11.6v2.2" stroke="${K}" stroke-width=".9" opacity=".6"/>`,
    squig: (sk,hr) => `<circle cx="16" cy="16.2" r="9.4" fill="${sk}" ${S}/>${eyeFierce(11.6,3.1,'#facc15')}<path d="M8.8 16.4c4.4 1.6 10 1.6 14.4 0-.4 4.8-3.4 7.4-7.2 7.4s-6.8-2.6-7.2-7.4z" fill="#450a0a" ${ST}/><path d="M10.4 16.8l1.2 2.4 1.2-2.2M14.8 17.4l1.2 2.6 1.2-2.6M19.2 17l1.2 2.2 1.2-2.4M12.6 22.8l1-2 1 2M17.4 22.8l1-2 1 2" fill="#fff" ${ST}/>`,
    boar: (sk,hr) => `<ellipse cx="9" cy="10.4" rx="2.6" ry="3.2" transform="rotate(-24 9 10.4)" fill="${sk}" ${S}/><ellipse cx="23" cy="10.4" rx="2.6" ry="3.2" transform="rotate(24 23 10.4)" fill="${sk}" ${S}/><ellipse cx="16" cy="16" rx="8.6" ry="7.6" fill="${sk}" ${S}/>${eyeCute(14.2,3.2)}<ellipse cx="16" cy="18.6" rx="4.2" ry="2.8" fill="${hr}" ${S}/><circle cx="14.6" cy="18.6" r=".8" fill="${K}"/><circle cx="17.4" cy="18.6" r=".8" fill="${K}"/><path d="M11.6 19.6l-1.4-2.2 2.4 1.2zM20.4 19.6l1.4-2.2-2.4 1.2z" fill="#f8f4e6" ${ST}/>`,
    fox: (sk,hr) => `<path d="M9.4 11.4 6.4 4.2l6.2 4.6zM22.6 11.4l3-7.2-6.2 4.6z" fill="${sk}" ${S}/><path d="M9.4 10.6 7.8 6.4l3.6 2.8zM22.6 10.6l1.6-4.2-3.6 2.8z" fill="#f8f5ee"/><path d="M7.8 15.2c0-4.4 3.6-6.8 8.2-6.8s8.2 2.4 8.2 6.8c0 3.6-3.8 7.6-8.2 7.8-4.4-.2-8.2-4.2-8.2-7.8z" fill="${sk}" ${S}/><path d="M8.4 16.4c2.4-.4 5 .6 7.6 2.8 2.6-2.2 5.2-3.2 7.6-2.8-.8 3.2-4 6.2-7.6 6.4-3.6-.2-6.8-3.2-7.6-6.4z" fill="#f8f5ee"/>${eyeCute(14.6,3.2)}<circle cx="16" cy="19.6" r="1.4" fill="${K}"/>`,
    yhetee: (sk,hr) => `<path d="M9.2 10.6C6.4 9.6 5.2 7.2 6.2 4.4c1.2 2 2.8 3 4.6 3.2zM22.8 10.6c2.8-1 4-3.4 3-6.2-1.2 2-2.8 3-4.6 3.2z" fill="#7dd3fc" ${S}/><path d="M7 15.2c0-4.8 3.8-8 9-8s9 3.2 9 8c0 4.6-3.2 8.2-9 8.2s-9-3.6-9-8.2z" fill="${sk}" ${S}/><ellipse cx="16" cy="15.8" rx="6.2" ry="5" fill="${hr}" ${ST}/>${eyeGlow(14.8,2.8,'#38bdf8')}<path d="M12.8 18.8h6.4" stroke="${K}" stroke-width="1.25"/><path d="M13.6 18.8l.7-1.6.7 1.6M17 18.8l.7-1.6.7 1.6" fill="#fff" ${ST}/>`,
    bloater: (sk,hr) => `<path d="M16 5.2c-5.4 0-9 3.8-9 9.2 0 4.8 3.4 8.6 9 8.6s9-3.8 9-8.6c0-5.4-3.6-9.2-9-9.2z" fill="${sk}" ${S}/><path d="M11 8.4 8.6 4.4l4.4 2.4z" fill="#c7b992" ${ST}/><circle cx="16" cy="12.6" r="1.35" fill="${hr}" ${ST}/><circle cx="13.8" cy="15.6" r="1.35" fill="${hr}" ${ST}/><circle cx="18.2" cy="15.6" r="1.35" fill="${hr}" ${ST}/><path d="M11.6 19.6c2.8 1.2 6 1.2 8.8 0" fill="none" stroke="${K}" stroke-width="1.3"/>`,
    rotspawn: (sk,hr) => `<path d="M5.4 18.4c-2-1.4-2.2-4-.4-5.4M26.6 18.4c2-1.4 2.2-4 .4-5.4M8.2 9.4c-1.8-2-1.2-4.4 1-5.2M23.8 9.4c1.8-2 1.2-4.4-1-5.2" fill="none" stroke="${sk}" stroke-width="2.6" stroke-linecap="round"/><path d="M5.4 18.4c-2-1.4-2.2-4-.4-5.4M26.6 18.4c2-1.4 2.2-4 .4-5.4" fill="none" stroke="${K}" stroke-width="1.1" stroke-linecap="round"/><ellipse cx="16" cy="16.2" rx="9" ry="8.4" fill="${sk}" ${S}/><circle cx="16" cy="13.6" r="3.4" fill="#fef08a" ${S}/><circle cx="16" cy="13.6" r="1.4" fill="${K}"/><path d="M11.2 19.6c3 1.8 6.6 1.8 9.6 0z" fill="#450a0a" ${ST}/>`,
    bloodspawn: (sk,hr) => `<path d="M9.6 10.6 5.2 3.8l7.2 4.4zM22.4 10.6l4.4-6.8-7.2 4.4zM16 7.4 14.4 3l1.6 1.6L17.6 3z" fill="${hr}" ${S}/><path d="M7.2 15.2c0-4.8 3.6-8 8.8-8s8.8 3.2 8.8 8c0 4.6-3.2 8.2-8.8 8.2s-8.8-3.6-8.8-8.2z" fill="${sk}" ${S}/>${eyeGlow(14.4,3.2,'#fde047')}<path d="M10.8 19.2h10.4" stroke="${K}" stroke-width="1.4"/><path d="M12 19.2l1 2.2 1-2.2M15 19.2l1 2.4 1-2.4M18 19.2l1 2.2 1-2.2" fill="#fff" ${ST}/>`,
    roller: (sk,hr) => `<rect x="20.6" y="4.6" width="3.4" height="7" rx=".8" fill="#4b5563" ${S}/><circle cx="22.4" cy="3.2" r="1.6" fill="#9ca3af" opacity=".7"/><rect x="7" y="10.4" width="18" height="9.2" rx="2" fill="${sk}" ${S}/><circle cx="15" cy="11.2" r="3.6" fill="#f0c39a" ${ST}/><path d="M12 12.6c1 2.2 5 2.2 6 0z" fill="#b45309" ${ST}/>${eyeCute(10.8,1.5)}<rect x="4.6" y="19.6" width="22.8" height="7.4" rx="3.4" fill="${hr}" ${S}/><path d="M8.6 19.6v7.4M13.6 19.6v7.4M18.6 19.6v7.4M23.6 19.6v7.4" stroke="${K}" stroke-width="1.2"/>`,
    wagon: (sk,hr) => `<path d="M6.4 12.2h19.2l-1.8 9.2H8.2z" fill="${sk}" ${S}/><path d="M11 12.2v9.2M16 12.2v9.2M21 12.2v9.2" stroke="${K}" stroke-width="1"/><circle cx="16" cy="9.6" r="3.6" fill="#7cb342" ${ST}/>${eyeCute(9.4,1.5)}<circle cx="9.6" cy="23.4" r="4.2" fill="${hr}" ${S}/><circle cx="22.4" cy="23.4" r="4.2" fill="${hr}" ${S}/><circle cx="9.6" cy="23.4" r="1.4" fill="${K}"/><circle cx="22.4" cy="23.4" r="1.4" fill="${K}"/>`
  };

  // Headgear & Hair overlays (drawn over head)
  const HAT = {
    none: () => '',
    cap: (c,a) => `<path d="M7.6 13.6c.4-5.2 3.8-7.8 8.4-7.8s8 2.6 8.4 7.8c-2.6-1.4-5.4-1.8-8.4-1.8s-5.8.4-8.4 1.8z" fill="${c}" ${S}/><path d="M16 5.8v6" stroke="${a}" stroke-width="1.4"/>`,
    helm: (c,a) => `<path d="M7.2 14.4C7.2 8.8 11 5.6 16 5.6s8.8 3.2 8.8 8.8c-2-1.8-5-2.6-8.8-2.6s-6.8.8-8.8 2.6z" fill="${c}" ${S}/><path d="M14.4 5.8h3.2v6h-3.2z" fill="${a}" ${ST}/>`,
    bhelm: (c,a) => `<path d="M7.2 14.4C7.2 8.8 11 5.6 16 5.6s8.8 3.2 8.8 8.8c-2-1.8-5-2.6-8.8-2.6s-6.8.8-8.8 2.6z" fill="${c}" ${S}/><path d="M9.6 8.6 6.2 4.6l5.4 2.2zM22.4 8.6l3.4-4-5.4 2.2z" fill="${a}" ${ST}/><path d="M14.6 5.6h2.8v6.2h-2.8z" fill="${a}" ${ST}/>`,
    whelm: (c,a) => `<path d="M7.8 13.6C8.2 8.8 11.4 6 16 6s7.8 2.8 8.2 7.6c-2.4-1.4-5.2-1.8-8.2-1.8s-5.8.4-8.2 1.8z" fill="${c}" ${S}/><path d="M8.6 11.2 4 6.2l5.6 1.8zM23.4 11.2l4.6-5-5.6 1.8z" fill="${a}" ${ST}/>`,
    band: (c,a) => `<path d="M7.8 12.2c2.6-1.4 13.8-1.4 16.4 0v2.4c-2.6-1.2-13.8-1.2-16.4 0z" fill="${c}" ${ST}/><path d="M23.8 12.8l3.2 2.4-2.2 1.2-1.6-2" fill="${a}" ${ST}/>`,
    knight: (c,a) => `<path d="M16 2.6c2.6 0 4.4 1.6 4.8 4.4h-9.6c.4-2.8 2.2-4.4 4.8-4.4z" fill="${a}" ${ST}/><rect x="8.2" y="6.8" width="15.6" height="14.6" rx="3.4" fill="${c}" ${S}/><path d="M10.4 13.4h11.2v2.2H10.4z" fill="${K}"/><path d="M16 8.8v10.8" stroke="${a}" stroke-width="1.3"/>`,
    grail: (c,a) => `<path d="M13 3.4h6l-1.4 3.4h-3.2z" fill="#eab308" ${ST}/><rect x="8.2" y="6.8" width="15.6" height="14.6" rx="3.4" fill="${c}" ${S}/><path d="M10.4 13.4h11.2v2.2H10.4z" fill="${K}"/><path d="M11 8.8h10" stroke="#eab308" stroke-width="1.4"/>`,
    cavalier: (c,a) => `<path d="M20.6 7.4c2.6-2.4 5.4-2.6 6.4-.4-1.2 1.8-3.4 2.4-5.8 2.2z" fill="${a}" ${ST}/><path d="M5.4 11.8c3.6-1.8 17.6-1.8 21.2 0l-2-1.2-1.6-4.8H9L7.4 10.6z" fill="${c}" ${S}/>`,
    slayer: (c,a) => `<path d="M16 1.8c3.2 1.6 4.6 5.2 4.2 9.4-1.4-.8-2.8-1.1-4.2-1.1s-2.8.3-4.2 1.1C11.4 7 12.8 3.4 16 1.8z" fill="#ea580c" ${S}/><path d="M16 3.6v6.2" stroke="#facc15" stroke-width="1.2" stroke-linecap="round"/>`,
    wardancer: (c,a) => `<path d="M16 2c2.8 1.6 3.8 5 3.4 8.8-1.2-.6-2.2-.8-3.4-.8s-2.2.2-3.4.8C12.2 7 13.2 3.6 16 2z" fill="${c}" ${S}/><path d="M10.6 16.4l2.2.8M21.4 16.4l-2.2.8" stroke="${a}" stroke-width="1.15" stroke-linecap="round"/>`,
    witch: (c,a) => `<path d="M7.6 16.8c-.8-6.4 2.6-11.2 8.4-11.2s9.2 4.8 8.4 11.2l-1.4-4.2c-2.2-1.6-11.8-1.6-14 0z" fill="${c}" ${S}/><path d="M11.6 10.6 13.8 7.8 16 10l2.2-2.2 2.2 2.8z" fill="${a}" ${ST}/>`,
    assassin: (c,a) => `<path d="M7.8 14.2c.2-5.4 3.6-8.4 8.2-8.4s8 3 8.2 8.4c-2.6-1.2-5.2-1.6-8.2-1.6s-5.6.4-8.2 1.6z" fill="${c}" ${S}/><path d="M8.4 17.4c2.4 1.2 12.8 1.2 15.2 0-.6 3.6-3.4 5.6-7.6 5.6s-7-2-7.6-5.6z" fill="${c}" ${ST}/><path d="M10.4 11.8h11.2" stroke="${a}" stroke-width="1.2"/>`,
    gnomecap: (c,a) => `<path d="M7.4 13.4c.6-5.4 3.8-9.6 9.6-10.2-1.6 2.6-1.2 5.4 7.6 10.2-4.6-1.2-12.6-1.2-17.2 0z" fill="${c}" ${S}/><circle cx="17.8" cy="3.6" r="1.5" fill="${a}" ${ST}/>`,
    wizhat: (c,a) => `<path d="M5.6 12.4c4.8-1.6 16-1.6 20.8 0l-4.2-1.4-5.4-8.4-6.4 8.4z" fill="${c}" ${S}/><path d="M15.8 7.2l.6 1.2 1.2.4-1.2.5-.6 1.2-.5-1.2-1.2-.5 1.2-.4z" fill="${a}"/>`,
    cdhat: (c,a) => `<path d="M8.8 12.6 10.4 3h11.2l1.6 9.6z" fill="${c}" ${S}/><path d="M9.6 6.4h12.8M9.2 9.4h13.6" stroke="${a}" stroke-width="1.25"/><path d="M9.4 11.4c-2.6-.2-4-2-3.8-4.4 1 1.6 2.2 2.4 4 2.6zM22.6 11.4c2.6-.2 4-2 3.8-4.4-1 1.6-2.2 2.4-4 2.6z" fill="${a}" ${ST}/>`,
    cdflame: (c,a) => `<path d="M16 1.4c1.6 1.6 2.4 3.4 1.6 5 .8-.6 1.6-1.4 1.8-2.6 1.4 1.6 1.4 3.8-.4 5.2h-6c-1.8-1.4-1.8-3.6-.4-5.2.2 1.2 1 2 1.8 2.6-.8-1.6 0-3.4 1.6-5z" fill="#f97316" ${ST}/><path d="M9.2 12.8 10.6 7.4h10.8l1.4 5.4z" fill="${c}" ${S}/><path d="M9.8 10h12.4" stroke="${a}" stroke-width="1.25"/>`,
    khorne: (c,a) => `<path d="M9.2 13.6 7.2 3.6l5.4 5.4h6.8l5.4-5.4-2 10c-2.4-1.4-11.2-1.4-13.6 0z" fill="${c}" ${S}/><path d="M13 8.8h6l-1.2 3.4h-3.6z" fill="${a}" ${ST}/>`,
    viking: (c,a) => `<path d="M8.2 11.4C5.2 10.6 3.8 8 4.4 4.8c1.2 2.2 2.8 3.4 4.8 3.6zM23.8 11.4c3-.8 4.4-3.4 3.8-6.6-1.2 2.2-2.8 3.4-4.8 3.6z" fill="#f1ead8" ${S}/><path d="M7.6 13.6c.4-5 3.6-7.6 8.4-7.6s8 2.6 8.4 7.6c-2.8-1.2-5.4-1.6-8.4-1.6s-5.6.4-8.4 1.6z" fill="${c}" ${S}/><path d="M16 6v6" stroke="${a}" stroke-width="1.3"/>`,
    valkyrie: (c,a) => `<path d="M8.2 11.2 3.6 5.2l5.8 2.2zM23.8 11.2l4.6-6-5.8 2.2z" fill="#f8fafc" ${S}/><path d="M7.8 13.4c.4-4.8 3.6-7.2 8.2-7.2s7.8 2.4 8.2 7.2c-2.6-1.2-5.2-1.6-8.2-1.6s-5.6.4-8.2 1.6z" fill="${c}" ${S}/><path d="M14.8 6.4h2.4v5.2h-2.4z" fill="${a}"/>`,
    eagle: (c,a) => `<path d="M7.6 12.4 5.4 6.2l4.4 3.4L12.6 4l3.4 4.2L19.4 4l2.8 5.6 4.4-3.4-2.2 6.2c-2.6-1.4-14.2-1.4-16.8 0z" fill="${a}" ${S}/><path d="M8.8 11.6h14.4v1.8H8.8z" fill="${c}" ${ST}/>`,
    python: (c,a) => `<path d="M7.8 13.4c.4-5.2 3.8-8.2 8.2-8.2s7.8 3 8.2 8.2c-2.4-1.6-5-2.2-8.2-2.2s-5.8.6-8.2 2.2z" fill="${c}" ${S}/><path d="M16 4.2l2.2 3.6-2.2 2-2.2-2z" fill="${a}" ${ST}/>`,
    piranha: (c,a) => `<path d="M16 2.8c2.8 1.6 4.4 4.6 4 8.6-1.4-.6-2.6-.8-4-.8s-2.6.2-4 .8c-.4-4 1.2-7 4-8.6z" fill="${a}" ${S}/><path d="M8.4 11.8h15.2v2H8.4z" fill="${c}" ${ST}/>`,
    jaguar: (c,a) => `<path d="M8.4 11.6 7.4 6.6l4 2.2h9.2l4-2.2-1 5c-2.4-1.4-12.8-1.4-15.2 0z" fill="${c}" ${S}/><circle cx="12.4" cy="9.4" r=".95" fill="${a}"/><circle cx="16" cy="8.6" r="1.05" fill="${a}"/><circle cx="19.6" cy="9.4" r=".95" fill="${a}"/>`,
    phoenix: (c,a) => `<path d="M16 2.2 20.6 9l2.4-3-.8 6.8c-2-1.2-10.4-1.2-12.4 0L9 6l2.4 3z" fill="${c}" ${S}/><path d="M16 4.4v6.2" stroke="${a}" stroke-width="1.35"/>`,
    dragon: (c,a) => `<path d="M8.4 12.6 5.2 5.4l5.4 3.4L16 3l5.4 5.8 5.4-3.4-3.2 7.2c-2.4-1.2-12.8-1.2-15.2 0z" fill="${c}" ${S}/><path d="M14.4 6.8h3.2v4.6h-3.2z" fill="${a}"/>`,
    lion: (c,a) => `<path d="M7.2 14.4c-.6-5.2 2.8-8.8 8.8-8.8s9.4 3.6 8.8 8.8l-1.4-2.6c-2.2-1.4-12.6-1.4-14.8 0z" fill="#f5efe2" ${S}/><circle cx="11.4" cy="7.4" r="1.8" fill="#f5efe2" ${ST}/><circle cx="20.6" cy="7.4" r="1.8" fill="#f5efe2" ${ST}/>`,
    crown: (c,a) => `<path d="M9.6 11.4 8.6 6.2l3.8 2.6L16 5l3.6 3.8 3.8-2.6-1 5.2z" fill="${c}" ${S}/>`,
    nemes: (c,a) => `<path d="M6.4 20.2 8.2 7.8c2-2 13.6-2 15.6 0l1.8 12.4-3.2-.6-.8-8.2H10.4l-.8 8.2z" fill="${c}" ${S}/><path d="M8.8 9.8h14.4M8.2 13.2h15.6" stroke="${a}" stroke-width="1.2"/>`,
    goggles: (c,a) => `<path d="M8.4 11.6h15.2v2.4H8.4z" fill="${c}" ${ST}/><circle cx="12.8" cy="12.8" r="2.2" fill="#7dd3fc" ${ST}/><circle cx="19.2" cy="12.8" r="2.2" fill="#7dd3fc" ${ST}/>`,
    chaoshelm: (c,a) => `<path d="M8.2 11.4 4.8 5.2l5.6 3.4zM23.8 11.4l3.4-6.2-5.6 3.4z" fill="#e5dcc8" ${S}/><path d="M7.6 14.4c0-5.2 3.6-8.4 8.4-8.4s8.4 3.2 8.4 8.4c-2-1.6-5-2.2-8.4-2.2s-6.4.6-8.4 2.2z" fill="${c}" ${S}/><path d="M15 6h2v6.6h-2z" fill="${a}"/>`,
    collar: (c,a) => `<path d="M7.4 23.4 4.8 15l4.4 2.4zM24.6 23.4l2.6-8.4-4.4 2.4z" fill="${c}" ${S}/>`,
    squigrider: (c,a) => `<path d="M16 1.4 11.6 7.8h8.8z" fill="${c}" ${S}/><circle cx="14.7" cy="6.2" r=".7" fill="#facc15"/><circle cx="17.3" cy="6.2" r=".7" fill="#facc15"/>`,
    bullcd: (c,a) => `<path d="M8.6 10.6C3.8 9.6 2.2 6.2 3.4 2.6c1.6 2.6 3.6 3.8 6.2 4zM23.4 10.6c4.8-1 6.4-4.4 5.2-8-1.6 2.6-3.6 3.8-6.2 4z" fill="#e6d6b5" ${S}/><path d="M9.6 12.2 10.8 5.4h10.4l1.2 6.8z" fill="${c}" ${S}/><path d="M10.2 8.8h11.6" stroke="${a}" stroke-width="1.35"/>`
  };

  // Signature Role / Weapon Props (drawn crisp in corner or side)
  const PROP = {
    none: () => '',
    ball: () => `<g transform="translate(22.6 22.8) rotate(-32)"><ellipse cx="0" cy="0" rx="4.4" ry="2.8" fill="#8b4513" ${ST}/><path d="M-1.8 0h3.6M-.9-.9v1.8M.9-.9v1.8" stroke="#f8f5ee" stroke-width=".85" stroke-linecap="round"/></g>`,
    wing: (a) => `<path d="M21.4 24.4c2.4-2.6 5.6-3.2 7.8-2.4-1 1.4-2 2.2-3.6 2.6 1.4.4 2.2 1 2.6 2-2.2.8-5 .4-6.8-1.4z" fill="${a||'#facc15'}" ${ST}/>`,
    spike: (a) => `<path d="M22.2 21.8 28.4 20l-3.4 4.8 3.6 2.4-6.2-.6z" fill="${a||'#cbd5e1'}" ${ST}/>`,
    shield: (a) => `<path d="M21.6 19.6h7v4.4c0 2.6-1.8 4.4-3.5 5.2-1.7-.8-3.5-2.6-3.5-5.2z" fill="${a||'#94a3b8'}" ${ST}/><path d="M25.1 21v6.2" stroke="${K}" stroke-width="1"/>`,
    dagger: () => `<path d="M28.6 17.4c-3.4 1.2-5.4 3.4-6 6.4l2.4 1.2c.6-2.4 2-4.8 3.6-7.6z" fill="#e2e8f0" ${ST}/><path d="M22 23.6l3.4 1.8M23.4 24.6l-1.4 2.8" stroke="${K}" stroke-width="1.3" stroke-linecap="round"/>`,
    saw: () => `<rect x="20.4" y="21.4" width="4.4" height="3.8" rx=".8" fill="#dc2626" ${ST}/><path d="M24.2 21.8 29.8 18l-1.2 4.8-4.4 2z" fill="#cbd5e1" ${ST}/><path d="M25.6 20.6l1.4-.9M27.4 19.4l1.2-.8" stroke="${K}" stroke-width=".9"/>`,
    bomb: () => `<circle cx="24.6" cy="24.8" r="3.6" fill="#1e293b" ${ST}/><path d="M26 21.4c.6-1.4 1.6-2 2.6-1.8" fill="none" stroke="#d4a373" stroke-width="1.1"/><circle cx="28.8" cy="19.6" r="1.5" fill="#f97316"/><circle cx="28.8" cy="19.6" r=".7" fill="#fef08a"/>`,
    chain: () => `<path d="M21 25.4l3.6-1.4" stroke="${K}" stroke-width="1.4" stroke-dasharray="1.8 1.2"/><circle cx="25.8" cy="23.4" r="3.4" fill="#334155" ${ST}/><path d="M25.8 18.8v1.2M25.8 26.8v1.2M29.2 23.4h1.2M28.2 20.8l1-1" stroke="${K}" stroke-width="1.1" stroke-linecap="round"/>`,
    pogo: () => `<path d="M25.4 18.4v10.4M23.4 18.4h4M23.6 24.4l3.6 1-3.6 1.2 3.6 1" fill="none" stroke="#eab308" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>`,
    glider: () => `<path d="M2.2 20.4 8.6 17l-1.2 6.8zM29.8 20.4 23.4 17l1.2 6.8z" fill="#d4a373" ${ST}/>`,
    mega: () => `<path d="M21.8 23.4 28.4 19.6v6.8l-6.6-1.8z" fill="#eab308" ${ST}/>`,
    shroom: () => `<path d="M21.4 24.4c.4-3 2.4-4.4 4.6-4.2 2.2.2 3.6 1.8 3.6 4.2z" fill="#dc2626" ${ST}/><rect x="24.4" y="24.4" width="2.4" height="3.8" rx=".8" fill="#f5efe2" ${ST}/><circle cx="24" cy="22.4" r=".7" fill="#fff"/><circle cx="27" cy="22.6" r=".7" fill="#fff"/>`,
    stilts: () => `<path d="M9.6 25.4v5.2M22.4 25.4v5.2M8.4 27h2.4M21.2 27h2.4" stroke="#a16207" stroke-width="1.5" stroke-linecap="round"/>`,
    prod: () => `<path d="M24.2 28.8 27.6 16.4M26.2 18.8l2.6-.6M26.8 16.8l2 .8" stroke="#d4a373" stroke-width="1.35" stroke-linecap="round"/>`,
    mug: () => `<rect x="22" y="21.4" width="5.2" height="6.2" rx=".8" fill="#b45309" ${ST}/><path d="M27.2 22.8h1.4v3h-1.4" fill="none" stroke="${K}" stroke-width="1.1"/><path d="M21.6 21.4c.6-1.4 2.2-1.8 3.2-1.2 1-.8 2.4-.4 2.8 1.2z" fill="#fff" ${ST}/>`,
    star: () => `<path d="M25.6 18.6l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1z" fill="#facc15" ${ST}/>`,
    crook: () => `<path d="M25.4 28.8V19.6c0-1.6 1.2-2.6 2.4-2.2 1 .3 1.4 1.4.8 2.2" fill="none" stroke="#a16207" stroke-width="1.5" stroke-linecap="round"/>`,
    flame: () => `<path d="M25.8 18.4c2 2.2 3.2 4.6 2 7.2-.8 1.4-2.2 2-3.4 1.6-1.6-.4-2.4-2.2-1.8-4.2.4 1 1 1.4 1.6 1.2-.6-2 .2-4.2 1.6-5.8z" fill="#f97316" ${ST}/>`,
    boot: () => `<path d="M21.8 20.6h3.2v4h3.6v3.2h-6.8z" fill="#78350f" ${ST}/>`,
    claw: () => `<path d="M22.2 21.2 27.8 19M22.6 23.6l5.8-1.4M22.8 26l5-.6" stroke="#f8fafc" stroke-width="1.4" stroke-linecap="round"/>`
  };

  return { BODY, HEAD, HAT, PROP };
})();

/* Explicit chibi definition for every single Blood Bowl positional:
   [body, head, skin, hair/detail, jersey, accent, hat, prop] */
const POS_CHIBI = {
  // Amazon
  'Eagle Warrior':        ['fur',  'human',     '#d89b72','#2d1e17','#17806f','#eab308','eagle',    'none'],
  'Python Warrior':       ['light','human',     '#d89b72','#2d1e17','#17806f','#22c55e','python',   'ball'],
  'Piranha Warrior':      ['fur',  'human',     '#d89b72','#2d1e17','#0f766e','#38bdf8','piranha',  'spike'],
  'Jaguar Warrior':       ['arm',  'human',     '#d89b72','#2d1e17','#115e59','#f59e0b','jaguar',   'shield'],
  // Black Orc
  'Goblin Bruiser':       ['arm',  'goblin',    '#6b9b34','#3f6212','#2c2f36','#94a3b8','cap',      'spike'],
  'Black Orc':            ['big',  'blkorc',    '#3a6324','#1e3a12','#26282e','#cbd5e1','none',     'shield'],
  'Trained Troll':        ['big',  'troll',     '#5a8a78','#84a98c','#3f4a3c','#a3b18a','none',     'none'],
  // Bretonnian
  'Bretonnian Squire':    ['std',  'human',     '#f0c39a','#6b4423','#2a4f9e','#eab308','cap',      'none'],
  'Knight Catcher':       ['royal','human',     '#f0c39a','#6b4423','#2a4f9e','#f8fafc','knight',   'wing'],
  'Knight Thrower':       ['royal','human',     '#f0c39a','#6b4423','#2a4f9e','#eab308','knight',   'ball'],
  'Grail Knight':         ['arm',  'human',     '#f0c39a','#6b4423','#1d3f8a','#eab308','grail',    'shield'],
  // Chaos Chosen
  'Beastman Lineman':     ['fur',  'beast',     '#7c5338','#a67c52','#7f1d1d','#d4a03a','none',     'none'],
  'Chaos Chosen':         ['arm',  'human',     '#d4b59e','#27272a','#7f1d1d','#d4a03a','chaoshelm','spike'],
  'Minotaur':             ['big',  'mino',      '#6e4228','#9c6a4a','#7f1d1d','#eab308','none',     'none'],
  'Ogre':                 ['big',  'ogre',      '#d9a679','#4a3525','#5c4033','#cbd5e1','none',     'none'],
  'Troll':                ['big',  'troll',     '#518574','#7da896','#3b4d3e','#9ca3af','none',     'none'],
  // Chaos Dwarf
  'Hobgoblin Lineman':    ['std',  'goblin',    '#c47a44','#7c2d12','#7c2d12','#d97706','cap',      'none'],
  'Sneaky Stabba':        ['robe', 'goblin',    '#c47a44','#7c2d12','#3f1d1d','#d97706','assassin', 'dagger'],
  'Chaos Dwarf Blocker':  ['arm',  'cdwarf',    '#d8a98a','#1f1d1d','#7f1d1d','#eab308','cdhat',    'shield'],
  'Flamesmith':           ['arm',  'cdwarf',    '#d8a98a','#1f1d1d','#9a3412','#f97316','cdflame',  'flame'],
  'Bull Centaur':         ['big',  'cdwarf',    '#c99778','#1a1717','#7f1d1d','#eab308','bullcd',   'spike'],
  // Chaos Renegade
  'Renegade Human':       ['std',  'human',     '#e5b894','#27272a','#4c1d95','#c084fc','cap',      'none'],
  'Renegade Goblin':      ['std',  'goblin',    '#659432','#365314','#4c1d95','#c084fc','band',     'none'],
  'Renegade Orc':         ['arm',  'orc',       '#4d7c2b','#2a4716','#4c1d95','#c084fc','none',     'spike'],
  'Renegade Skaven':      ['light','skaven',    '#7c6350','#3f3228','#4c1d95','#c084fc','band',     'none'],
  'Renegade Dark Elf':    ['light','darkelf',   '#dfd3e3','#1e1b2e','#4c1d95','#c084fc','band',     'dagger'],
  'Renegade Human Thrower':['std', 'human',     '#e5b894','#27272a','#4c1d95','#c084fc','helm',     'ball'],
  'Rat Ogre':             ['big',  'ratogre',   '#7a6252','#4a3b31','#4c1d95','#84cc16','none',     'claw'],
  // Dark Elf
  'Dark Elf Lineman':     ['std',  'darkelf',   '#e2d8e8','#1c1726','#3b2766','#c084fc','helm',     'none'],
  'Dark Elf Runner':      ['light','darkelf',   '#e2d8e8','#1c1726','#3b2766','#e879f9','band',     'ball'],
  'Dark Elf Assassin':    ['robe', 'darkelf',   '#e2d8e8','#1c1726','#3c2866','#d8b4fe','assassin', 'dagger'],
  'Dark Elf Blitzer':     ['arm',  'darkelf',   '#e2d8e8','#1c1726','#3b2766','#d8b4fe','bhelm',    'spike'],
  'Witch Elf':            ['light','darkelf',   '#e8dfee','#4c1d95','#7f1d1d','#e879f9','witch',    'claw'],
  // Dwarf
  'Dwarf Lineman':        ['arm',  'dwarf',     '#efc29b','#7c4a21','#1e40af','#eab308','helm',     'none'],
  'Dwarf Runner':         ['std',  'dwarf',     '#efc29b','#9a5b25','#1e40af','#eab308','whelm',    'ball'],
  'Dwarf Blitzer':        ['arm',  'dwarf',     '#efc29b','#523620','#1e40af','#eab308','bhelm',    'spike'],
  'Troll Slayer':         ['fur',  'dwarf',     '#efc29b','#ea580c','#7f1d1d','#f97316','slayer',   'spike'],
  'Deathroller':          ['none', 'roller',    '#b45309','#64748b','#b45309','#eab308','none',     'none'],
  // Elven Union
  'Elf Lineman':          ['std',  'elf',       '#f3ccb0','#e6c25e','#1c6cb5','#f8fafc','cap',      'none'],
  'Elf Thrower':          ['light','elf',       '#f3ccb0','#e6c25e','#1c6cb5','#38bdf8','band',     'ball'],
  'Elf Catcher':          ['light','elf',       '#f3ccb0','#e6c25e','#1c6cb5','#facc15','whelm',    'wing'],
  'Elf Blitzer':          ['arm',  'elf',       '#f3ccb0','#e6c25e','#1c6cb5','#f8fafc','bhelm',    'spike'],
  // Gnome
  'Gnome Lineman':        ['std',  'gnome',     '#f2c5a0','#f2efe8','#3f7a24','#dc2626','gnomecap', 'none'],
  'Woodland Fox':         ['none', 'fox',       '#e06d2b','#f8f5ee','#3f7a24','#eab308','none',     'wing'],
  'Gnome Illusionist':    ['robe', 'gnome',     '#f2c5a0','#f2efe8','#3b82f6','#facc15','wizhat',   'star'],
  'Gnome Beastmaster':    ['fur',  'gnome',     '#f2c5a0','#f2efe8','#65a30d','#b45309','gnomecap', 'crook'],
  'Altern Forest Treeman':['big',  'tree',      '#6e4b2e','#3f7d20','#4d331d','#65a30d','none',     'none'],
  // Goblin
  'Goblin Lineman':       ['std',  'goblin',    '#6ea336','#3f6212','#65a30d','#eab308','cap',      'none'],
  'Looney':               ['std',  'goblin',    '#6ea336','#3f6212','#b91c1c','#facc15','goggles',  'saw'],
  'Bomma':                ['std',  'goblin',    '#6ea336','#3f6212','#334155','#f97316','cap',      'bomb'],
  "'Ooligan":             ['fur',  'goblin',    '#6ea336','#3f6212','#7f1d1d','#eab308','band',     'mega'],
  'Doom Diver':           ['light','goblin',    '#6ea336','#3f6212','#92400e','#facc15','goggles',  'glider'],
  'Fanatic':              ['robe', 'goblin',    '#6ea336','#3f6212','#4338ca','#facc15','band',     'chain'],
  'Pogoer':               ['light','goblin',    '#6ea336','#3f6212','#ca8a04','#fef08a','helm',     'pogo'],
  // Halfling
  'Halfling Hopeful':     ['std',  'halfling',  '#f3c7a2','#8b5a2b','#b45309','#facc15','none',     'none'],
  'Halfling Hefty':       ['arm',  'halfling',  '#f3c7a2','#6b4423','#b45309','#cbd5e1','helm',     'shield'],
  'Halfling Catcher':     ['light','halfling',  '#f3c7a2','#9a6324','#15803d','#facc15','cap',      'wing'],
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
  'Bloodspawn':           ['big',  'bloodspawn','#991b1b','#d4a03a','#450a0a','#eab308','none',     'claw'],
  // Lizardmen
  'Skink Lineman':        ['light','skink',     '#20a894','#eab308','#0f766e','#facc15','none',     'none'],
  'Chameleon Skink':      ['light','skink',     '#4ade80','#f97316','#166534','#a3e635','band',     'ball'],
  'Saurus Blocker':       ['arm',  'saurus',    '#1b7f79','#eab308','#115e59','#f59e0b','none',     'shield'],
  'Kroxigor':             ['big',  'krox',      '#15695c','#d97706','#0f4c45','#facc15','none',     'none'],
  // Necromantic Horror
  'Zombie Lineman':       ['std',  'zombie',    '#8ba888','#4a5d48','#3f3f46','#94a3b8','none',     'none'],
  'Ghoul Runner':         ['light','ghoul',     '#94a694','#4b5563','#4a3c5e','#a78bfa','none',     'wing'],
  'Wraith':               ['none', 'wraith',    '#4b8c94','#5ef2e6','#264d56','#5ef2e6','none',     'none'],
  'Flesh Golem':          ['big',  'golem',     '#789278','#3f4f3f','#3f364f','#94a3b8','none',     'shield'],
  'Werewolf':             ['fur',  'wolf',      '#6b7280','#cbd5e1','#4a3c5e','#facc15','none',     'claw'],
  // Night Goblins
  'Night Goblin Lineman': ['robe', 'ngoblin',   '#6a9938','#343c5e','#343c5e','#eab308','none',     'none'],
  'Squig Herder':         ['robe', 'ngoblin',   '#6a9938','#3b4368','#3b4368','#d4a373','none',     'prod'],
  'Squig Wrangler':       ['robe', 'ngoblin',   '#6a9938','#3b4368','#4338ca','#f97316','none',     'chain'],
  'Squig Hopper':         ['none', 'squig',     '#dc2626','#facc15','#343c5e','#eab308','squigrider','pogo'],
  'Cave Squig':           ['none', 'squig',     '#c81e2b','#facc15','#7f1d1d','#facc15','none',     'none'],
  // Norse
  'Norse Raider':         ['fur',  'human',     '#f1c49d','#d4a03a','#2c5c8f','#e2e8f0','viking',   'none'],
  'Beer Boar':            ['none', 'boar',      '#8d5a36','#d69e72','#2c5c8f','#eab308','none',     'mug'],
  'Norse Berserker':      ['fur',  'dwarf',     '#f1c49d','#c2410c','#2c5c8f','#facc15','viking',   'spike'],
  'Valkyrie':             ['royal','human',     '#f3c8a4','#eab308','#2c5c8f','#f8fafc','valkyrie', 'ball'],
  'Ulfwerener':           ['big',  'wolf',      '#cbd5e1','#f8fafc','#2c5c8f','#7dd3fc','none',     'claw'],
  'Yhetee':               ['big',  'yhetee',    '#e2f1f8','#93c5fd','#1e40af','#bae6fd','none',     'claw'],
  // Nurgle
  'Rotter Lineman':       ['std',  'zombie',    '#849956','#4d5d2b','#4d5d2b','#a3e635','none',     'none'],
  'Pestigor':             ['fur',  'pestigor',  '#708242','#99a868','#4d5d2b','#c2d94e','none',     'spike'],
  'Bloater':              ['big',  'bloater',   '#5d7032','#a3e635','#3f4f20','#a3e635','none',     'shield'],
  'Rotspawn':             ['none', 'rotspawn',  '#6c8236','#fef08a','#3f4f20','#a3e635','none',     'none'],
  // Ogre
  'Gnoblar Lineman':      ['std',  'gnoblar',   '#7e9668','#4a5c3d','#784421','#d4a373','none',     'none'],
  'Ogre Blocker':         ['big',  'ogre',      '#d9a679','#4a3525','#784421','#eab308','helm',     'shield'],
  'Ogre Runt Punter':     ['big',  'ogre',      '#d9a679','#4a3525','#784421','#f97316','bhelm',    'boot'],
  // Orc
  'Orc Lineman':          ['std',  'orc',       '#4d8c32','#2b541a','#2f6e24','#eab308','cap',      'none'],
  'Orc Thrower':          ['std',  'orc',       '#4d8c32','#2b541a','#2f6e24','#facc15','helm',     'ball'],
  'Orc Blitzer':          ['arm',  'orc',       '#4d8c32','#2b541a','#2f6e24','#eab308','bhelm',    'spike'],
  'Big Un Blocker':       ['big',  'orc',       '#3f7a26','#1e4212','#1e4d18','#cbd5e1','bhelm',    'shield'],
  // Shambling Undead
  'Skeleton Lineman':     ['std',  'skel',      '#ede6d6','#fde047','#475569','#cbd5e1','cap',      'none'],
  'Wight Blitzer':        ['arm',  'skel',      '#e2e8f0','#38bdf8','#334155','#eab308','crown',    'spike'],
  'Mummy':                ['big',  'mummy',     '#e8dec6','#a89878','#57534e','#eab308','none',     'shield'],
  // Skaven
  'Skaven Clanrat':       ['std',  'skaven',    '#8a6b52','#4a3728','#7c2d12','#eab308','cap',      'none'],
  'Skaven Thrower':       ['light','skaven',    '#8a6b52','#4a3728','#7c2d12','#facc15','band',     'ball'],
  'Gutter Runner':        ['robe', 'skaven',    '#6b5340','#2e231a','#3c2866','#c084fc','assassin', 'wing'],
  'Skaven Blitzer':       ['arm',  'skaven',    '#7d5e46','#3d2d20','#7c2d12','#eab308','bhelm',    'spike'],
  // Slann
  'Slann Lineman':        ['light','slann',     '#22a89f','#a7f3d0','#0f766e','#eab308','none',     'none'],
  'Slann Catcher':        ['light','slann',     '#38bdf8','#bae6fd','#0369a1','#facc15','band',     'wing'],
  'Slann Blitzer':        ['arm',  'slann',     '#15803d','#bbf7d0','#14532d','#eab308','band',     'spike'],
  // Snotling
  'Snotling Lineman':     ['std',  'snot',      '#82b83a','#4d7c0f','#a14020','#eab308','none',     'none'],
  'Fun Hoppa':            ['light','snot',      '#82b83a','#4d7c0f','#a14020','#facc15','cap',      'pogo'],
  'Stilty Runna':         ['light','snot',      '#82b83a','#4d7c0f','#a14020','#d4a373','band',     'stilts'],
  'Fungus Flinga':        ['std',  'snot',      '#82b83a','#4d7c0f','#7c2d12','#ef4444','none',     'shroom'],
  'Pump Wagon':           ['none', 'wagon',     '#8b5a2b','#57534e','#a14020','#eab308','none',     'none'],
  // Tomb Kings
  'Tomb Kings Thrower':   ['royal','skel',      '#e8dec6','#38e8d6','#a17418','#38e8d6','nemes',    'ball'],
  'Tomb Kings Blitzer':   ['arm',  'skel',      '#e8dec6','#facc15','#a17418','#eab308','nemes',    'spike'],
  'Tomb Guardian':        ['big',  'mummy',     '#dfd1b4','#9a8254','#8a6312','#38e8d6','nemes',    'shield'],
  // Vampire
  'Thrall Lineman':       ['std',  'human',     '#e8cfc2','#3f3f46','#4c0d1f','#94a3b8','none',     'none'],
  'Vampire Runner':       ['royal','vamp',      '#f1e8eb','#18181b','#6b0f26','#f43f5e','collar',   'wing'],
  'Vampire Thrower':      ['royal','vamp',      '#f1e8eb','#18181b','#6b0f26','#eab308','collar',   'ball'],
  'Vampire Blitzer':      ['arm',  'vamp',      '#f1e8eb','#18181b','#6b0f26','#f43f5e','collar',   'spike'],
  'Vargheist':            ['big',  'varg',      '#7f6b75','#2e1065','#4c0d1f','#ef4444','none',     'claw'],
  // Wood Elf
  'Wood Elf Lineman':     ['light','elf',       '#f3ccb0','#854d0e','#2c6b28','#a3e635','cap',      'none'],
  'Wood Elf Thrower':     ['light','elf',       '#f3ccb0','#854d0e','#2c6b28','#facc15','band',     'ball'],
  'Wood Elf Catcher':     ['light','elf',       '#f3ccb0','#854d0e','#2c6b28','#86efac','whelm',    'wing'],
  'Wardancer':            ['fur',  'elf',       '#f3ccb0','#dc2626','#166534','#facc15','wardancer','wing'],
  'Loren Forest Treeman': ['big',  'tree',      '#6e4b2e','#228b22','#3f2a17','#84cc16','none',     'none']
};

/* Render a crisp 32×32 chibi SVG portrait for any positional name (with optional race tint fallback). */
function posIcon(name, sz = 22, raceKey = '') {
  const key = String(name || '').trim();
  if (!key) return '';
  let spec = POS_CHIBI[key];
  if (!spec) {
    // Match legacy/variant positional labels (e.g. "Bloodborn Marauder Lineman" -> "Bloodborn Marauder")
    const lc = key.toLowerCase();
    const strip = lc.replace(/\s+(lineman|linemen|blocker|runner|thrower|catcher|blitzer)$/i, '').trim();
    for (const k in POS_CHIBI) {
      const kl = k.toLowerCase();
      if (kl === lc || kl === strip || lc.startsWith(kl + ' ')) { spec = POS_CHIBI[k]; break; }
    }
    if (!spec) {
      if (lc.includes('throw')) spec = ['std','human','#efc29b','#5c3d2e','#3b4252','#eab308','helm','ball'];
      else if (lc.includes('catch') || lc.includes('run')) spec = ['light','human','#efc29b','#5c3d2e','#3b4252','#facc15','whelm','wing'];
      else if (lc.includes('blitz')) spec = ['arm','human','#efc29b','#5c3d2e','#3b4252','#eab308','bhelm','spike'];
      else if (lc.includes('block') || lc.includes('guard')) spec = ['arm','human','#efc29b','#5c3d2e','#3b4252','#cbd5e1','helm','shield'];
      else spec = ['std','human','#efc29b','#5c3d2e','#3b4252','#94a3b8','cap','none'];
    }
  }
  const [bd, hd, sk, hr, j, a, hat, prop] = spec;
  // Subtle race tint tweak for Tomb Kings Skeleton Lineman
  const jersey = (key === 'Skeleton Lineman' && raceKey === 'tomb-kings') ? '#a17418' : j;
  const hatKey = (key === 'Skeleton Lineman' && raceKey === 'tomb-kings') ? 'nemes' : hat;
  const { BODY, HEAD, HAT, PROP } = _PI_PARTS;
  const svg = (BODY[bd] ? BODY[bd](jersey, a) : '') +
              (HEAD[hd] ? HEAD[hd](sk, hr, (hat === 'bhelm' || prop === 'spike') ? 'f' : '') : '') +
              (HAT[hatKey] ? HAT[hatKey](jersey, a) : '') +
              (PROP[prop] ? PROP[prop](a) : '');
  const title = key.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
  return `<svg class="pchi" width="${sz}" height="${sz}" viewBox="0 0 32 32" aria-hidden="true" title="${title}">${svg}</svg>`;
}
