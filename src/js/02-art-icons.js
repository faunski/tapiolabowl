/* ---------- artwork: original SVG drawn for this site ---------- */
const WXT=[{k:'heat',n:'Sweltering Heat',lo:2,hi:2},{k:'sunny',n:'Very Sunny',lo:3,hi:3},{k:'perfect',n:'Perfect Conditions',lo:4,hi:10},{k:'rain',n:'Pouring Rain',lo:11,hi:11},{k:'blizzard',n:'Blizzard',lo:12,hi:12}];
const KICKOFF={2:'Get the Ref',3:'Time-out',4:'Solid Defence',5:'High Kick',6:'Cheering Fans',7:'Brilliant Coaching',8:'Changing Weather',9:'Quick Snap',10:'Charge!',11:'Dodgy Snack',12:'Pitch Invasion'};
const STADIUMS=[
  {lo:2,hi:2,n:'Squig-Infested Pitch',d:'Wild Squigs nip at ankles: players attempting a Rush suffer −1 to the roll; natural 1s trigger an immediate armour roll.'},
  {lo:3,hi:3,n:'Vampire-Haunted Pitch',d:'Eerie dread hangs over the turf: −1 to Brilliant Coaching and Cheering Fans kick-off rolls.'},
  {lo:4,hi:4,n:'Astrogranite',d:'+1 to Armour rolls when a player is Knocked Down or Falls Over; −1 to Rush rolls on the hard surface.'},
  {lo:5,hi:5,n:'Bumpy Pitch',d:'When the ball bounces, roll D6: on a 1 it bounces a second time before settling.'},
  {lo:6,hi:6,n:'Frozen Pitch',d:'Icy footing: players suffer −1 to Rush rolls; pushed players may slide an extra square on a 1.'},
  {lo:7,hi:7,n:'Lush Turf',d:'Soft well-kept grass: −1 to Injury rolls when a player Falls Over on a failed Rush or Dodge.'},
  {lo:8,hi:8,n:'Biergarten',d:'Rowdy sideline refreshments: both teams gain +1 to KO recovery rolls at the start of each drive.'},
  {lo:9,hi:9,n:'Soggy Pitch',d:'Muddy turf: −1 to Rush rolls and +1 to the bounce scatter distance on failed pickups.'},
  {lo:10,hi:10,n:'Riotous Crowd',d:'Rowdy fans pack the stands: +1 to Injury rolls for players pushed into the crowd (Crowd Surfs).'},
  {lo:11,hi:11,n:'Subterranean Pitch',d:'Underground arena: weather is always Perfect Conditions regardless of Kick-Off weather changes.'},
  {lo:12,hi:12,n:'Uncovered Pitch',d:'Exposed to the elements: weather effects apply with extra bite—re-roll Changing Weather only on extreme rolls.'},
];
const stFromRoll=v=>(STADIUMS.find(x=>v>=x.lo&&v<=x.hi)||STADIUMS[5]);
const stInfo=n=>STADIUMS.find(x=>normSk(x.n)===normSk(n))||null;
const stBadge=n=>{if(!n)return '';const info=stInfo(n);return `<span class="st-badge" title="${esc(info?info.d:n)}"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12 5v14M3 9.5h3v5H3M21 9.5h-3v5h3"/><circle cx="12" cy="12" r="2.2"/></svg>${esc(n)}</span>`};
const PRAYERS=[
  [1,'Treacherous Trapdoor','Trapdoors open on the pitch—players stepping onto a trapdoor square risk falling through (D6: 1 = removed as Crowd Surf).'],
  [2,'Friends with the Ref','Your team gains +1 to Arguing the Call rolls for the rest of the match.'],
  [3,'Stiletto','One random player on your team gains the Stab trait for this match.'],
  [4,'Iron Man','One random player on your team improves their Armour Value by +1 (to a maximum of 11+) for this match.'],
  [5,'Knuckle Dusters','One random player on your team gains the Mighty Blow (+1) skill for this match.'],
  [6,'Bad Habits','D3 random opposing players gain the Loner (2+) trait for this match.'],
  [7,'Greasy Cleats','One random opposing player suffers −1 MA for this match.'],
  [8,'Blessed Statue of Nuffle','One random player on your team gains the Pro skill for this match.'],
  [9,'Moles under the Pitch','Opposing players suffer −1 to Rush rolls for the rest of the match.'],
  [10,'Perfect Passing','For the rest of the match, your team scores +1 extra SPP for each Completed Pass.'],
  [11,'Fan Interaction','For the rest of the match, your players earn +2 SPP for causing a Casualty by pushing an opponent into the crowd.'],
  [12,'Necessary Violence','For the rest of the match, your players earn +1 extra SPP for causing a Casualty with a Block action.'],
  [13,'Fouling Frenzy','For the rest of the match, your players earn +2 SPP for causing a Casualty with a Foul action.'],
  [14,'Throw a Rock','The fans hurl a rock at a random opposing player—make an immediate Injury roll against them.'],
  [15,'Under Scrutiny','For the rest of the match, opposing players are automatically Sent Off on any armour or injury roll double during a Foul (even if Armour is not broken).'],
  [16,'Intensive Training','Choose one player on your team to gain a Primary skill of your choice for the rest of this match.'],
];
const SECRET_OBJS=[
  [1,'Crowd Pleaser','Push at least 2 opposing players into the crowd (Crowd Surfs).'],
  [2,'Foul Play','Commit at least 3 Fouls without having a player Sent Off.'],
  [3,'Showboat','Score a Touchdown with a player who started the turn in your own half.'],
  [4,'Take Them Out','Inflict at least 3 Casualties during the match.'],
  [5,'Underdog Spirit','Score a Touchdown with your lowest-value active player on the pitch.'],
  [6,'Blitzkrieg','Score a Touchdown within the first 3 turns of either half.'],
  [7,'Brick Wall','Prevent the opponent from scoring any Touchdowns in at least one full half.'],
  [8,'Long Bomb','Complete a Long Pass or Long Bomb (or 2+ Completed Passes in the match).'],
  [9,'Giant Slayer','Knock Down or injure the opponent’s highest-Strength (or Big Guy) player.'],
  [10,'Clean Sheet','Finish the match without conceding a single Touchdown.'],
  [11,'No Mercy','Cause a Casualty or KO against the opponent’s ball carrier.'],
  [12,'Steal the Show','Score a Touchdown on the opponent’s receiving drive (defensive TD).'],
  [13,'Last-Second Hero','Score a Touchdown on Turn 8 of either half.'],
  [14,'Hold the Line','Finish the match with zero of your own players suffering a Casualty.'],
  [15,'Dirty Tricks','Successfully use a Foul to break Armour and cause a KO or Casualty.'],
  [16,'Dominate the Pitch','End the match ahead in both Touchdowns AND Casualties caused.'],
];
const wxFromRoll=v=>(WXT.find(w=>v>=w.lo&&v<=w.hi)||WXT[2]).n;
const wxKey=n=>(WXT.find(w=>normSk(w.n)===normSk(n))||{k:n?'other':''}).k;
function wxIcon(name,sz=28){
  const k=wxKey(name),sun=(cx,cy,r,c)=>`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}"/>${Array.from({length:8},(_,i)=>{const a=i*Math.PI/4,x1=cx+Math.cos(a)*(r+3),y1=cy+Math.sin(a)*(r+3),x2=cx+Math.cos(a)*(r+7),y2=cy+Math.sin(a)*(r+7);return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/>`}).join('')}`;
  const cloud=(x,y,s,c)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M8 26h28a8 8 0 0 0 0-16 11 11 0 0 0-21-2A9 9 0 0 0 8 26z" fill="${c}"/></g>`;
  const body=k==='sunny'?sun(24,24,9,'#f2b705'):
    k==='heat'?sun(24,19,8,'#f06a1d')+`<path d="M10 38q4-4 8 0t8 0t8 0t8 0" fill="none" stroke="#e0451b" stroke-width="2.6" stroke-linecap="round"/><path d="M14 44q3-3 6 0t6 0t6 0t6 0" fill="none" stroke="#e0451b" stroke-width="2" stroke-linecap="round" opacity=".7"/>`:
    k==='perfect'?sun(19,18,7.5,'#f2b705')+cloud(10,14,.85,'#e6edf2'):
    k==='rain'?cloud(4,4,.95,'#9fb0bf')+[14,22,30,38].map((x,i)=>`<line x1="${x}" y1="${32+(i%2)*2}" x2="${x-4}" y2="${42+(i%2)*2}" stroke="#3b8fd9" stroke-width="2.6" stroke-linecap="round"/>`).join(''):
    k==='blizzard'?cloud(4,2,.95,'#c9d6e0')+[[13,36],[24,40],[35,35],[18,45],[31,45]].map(([x,y])=>`<g stroke="#7fb4e0" stroke-width="1.8" stroke-linecap="round"><line x1="${x-3}" y1="${y}" x2="${x+3}" y2="${y}"/><line x1="${x}" y1="${y-3}" x2="${x}" y2="${y+3}"/><line x1="${x-2.2}" y1="${y-2.2}" x2="${x+2.2}" y2="${y+2.2}"/><line x1="${x-2.2}" y1="${y+2.2}" x2="${x+2.2}" y2="${y-2.2}"/></g>`).join(''):
    k==='other'?cloud(4,8,.95,'#b7c3cc'):cloud(4,8,.95,'#d5dde3');
  return `<svg class="wxi" width="${sz}" height="${sz}" viewBox="0 0 48 48" aria-hidden="true">${body}</svg>`;
}
const wxBadge=n=>n?`<span class="wx">${wxIcon(n,26)}<span>${esc(n)}</span></span>`:'<span class="wx mute">'+wxIcon('',26)+'<span>Weather not set</span></span>';
/* team crest: a shield in the team's colours */
function crest(t,sz=40){
  if(t&&t.logo&&LOGO_RE.test(t.logo))return logoImg(t,sz);
  if(t&&t.crestDesign)return logoSVG(t,t.crestDesign,sz);
  const c1=col(t?.c1,'#556b5d'),c2=col(t?.c2,'#f2f6f0'),nm=String(t?.name||'?');
  const ini=nm.split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase()||'?';
  let h=0;for(const ch of String(t?.id||nm))h=(h*31+ch.charCodeAt(0))>>>0;
  const lum=x=>{const n=parseInt(x.slice(1),16);return ((n>>16)*299+((n>>8)&255)*587+(n&255)*114)/1000};
  const pat=['<path d="M24 0H48V55H24z" fill="C2"/>','<path d="M4 20 24 33 44 20v6L24 39 4 26z" fill="C2"/>','<path d="M4 9 44 9 44 17 4 17z" fill="C2"/>','<path d="M0 24h48v4H0zM22 0h4v55h-4z" fill="C2"/>'][h%4].replace(/C2/g,c2);
  const ink=lum(c1)>150?'#16201a':'#ffffff';
  const id='cl'+(h%100000);
  return `<svg class="crest" width="${sz}" height="${Math.round(sz*1.15)}" viewBox="0 0 48 55" aria-hidden="true"><defs><clipPath id="${id}"><path d="M4 9 24 4l20 5v16c0 15-9 24-20 28C13 49 4 40 4 25z"/></clipPath><linearGradient id="${id}g" x1="0" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".24"/></linearGradient></defs>
  <g clip-path="url(#${id})"><rect width="48" height="55" fill="${c1}"/>${pat}<rect x="24" y="0" width="24" height="55" fill="#000" fill-opacity=".06"/><rect width="48" height="55" fill="url(#${id}g)"/><path d="M4 9 24 4l20 5v16c0 15-9 24-20 28C13 49 4 40 4 25z" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="2.6"/></g>
  <path d="M4 9 24 4l20 5v16c0 15-9 24-20 28C13 49 4 40 4 25z" fill="none" stroke="#0d1310" stroke-opacity=".72" stroke-width="2" stroke-linejoin="round"/>
  <text x="24" y="33" text-anchor="middle" font-family="Saira Condensed,Barlow,sans-serif" font-weight="800" font-size="${ini.length>1?15:18}" fill="${ink}" stroke="${ink==='#ffffff'?'#000':'#fff'}" stroke-opacity=".4" stroke-width="1" paint-order="stroke">${esc(ini)}</text></svg>`;
}
/* ---------- team logos: reworked heraldry designer + uploads ---------- */
const LOGO_SHAPES={
  heater:{n:'Heater',cy:53,s:.62,d:'M10 13Q50 5 90 13V49C90 79 71 99 50 109C29 99 10 79 10 49Z'},
  kite:{n:'Kite',cy:48,s:.57,d:'M12 18Q50 5 88 18C88 57 73 87 50 110C27 87 12 57 12 18Z'},
  ward:{n:'Norman',cy:54,s:.61,d:'M11 10H89V63C89 85 70 101 50 109C30 101 11 85 11 63Z'},
  ornate:{n:'Crest',cy:54,s:.58,d:'M14 15Q28 20 37 11L50 6L63 11Q72 20 86 15V50C86 78 70 97 50 109C30 97 14 78 14 50Z'},
  round:{n:'Round',cy:57,s:.62,d:'M50 11A46 46 0 1 1 50 103A46 46 0 1 1 50 11Z'},
  banner:{n:'Banner',cy:47,s:.57,d:'M12 8H88V106L50 86L12 106Z'},
  hex:{n:'Hexagon',cy:57,s:.58,d:'M50 8L91 31V83L50 106L9 83V31Z'},
  diamond:{n:'Diamond',cy:57,s:.50,d:'M50 6L94 57L50 108L6 57Z'},
};
const _checky=(()=>{let p='';for(let r=0;r<6;r++)for(let c=0;c<5;c++)if((r+c)%2)p+=`M${c*20} ${r*20}h20v20h-20z`;return p})();
const _rays=(()=>{let p='';for(let i=0;i<8;i++){const a1=(i*45-11)*Math.PI/180,a2=(i*45+11)*Math.PI/180;p+=`M50 54L${(50+92*Math.cos(a1)).toFixed(1)} ${(54+92*Math.sin(a1)).toFixed(1)}L${(50+92*Math.cos(a2)).toFixed(1)} ${(54+92*Math.sin(a2)).toFixed(1)}Z`}return p})();
const LOGO_FIELDS={
  plain:{n:'Plain',d:''},
  pale:{n:'Split',d:'M50 0h50v115H50z'},
  fess:{n:'Halves',d:'M0 57h100v58H0z'},
  quarterly:{n:'Quarters',d:'M50 0h50v57H50zM0 57h50v58H0z'},
  bend:{n:'Sash',d:'M0 0h22l78 88v27H78L0 27z'},
  chevron:{n:'Chevron',d:'M0 68L50 38l50 30v20L50 58 0 88z'},
  chief:{n:'Top band',d:'M0 0h100v34H0z'},
  cross:{n:'Cross',d:'M0 44h100v18H0zM41 0h18v115H41z'},
  saltire:{n:'Saltire',d:'M-6 0h15L106 108v12H91L-6 12zM91 0h15v12L9 120H-6v-12z'},
  paly:{n:'Stripes',d:'M17 0h14v115H17zM43 0h14v115H43zM69 0h14v115H69z'},
  hoops:{n:'Hoops',d:'M0 24h100v14H0zM0 52h100v14H0zM0 80h100v14H0z'},
  pile:{n:'Wedge',d:'M14 0h72L50 108z'},
  checky:{n:'Checkered',d:_checky},
  rays:{n:'Sunburst',d:_rays},
  bordure:{n:'Border',d:'B'},
};
const _star=(cx,cy,R,r,n=5)=>{let p='';for(let i=0;i<n*2;i++){const a=-Math.PI/2+i*Math.PI/n,rr=i%2?r:R;p+=(i?'L':'M')+(cx+rr*Math.cos(a)).toFixed(1)+' '+(cy+rr*Math.sin(a)).toFixed(1)}return p+'z'};
const _axe='<path d="M46.5 10h7v78h-7z"/><path d="M43 84h14v7a3 3 0 0 1-3 3H46a3 3 0 0 1-3-3z"/><path d="M53.5 16C72 12 85 22 88 39c-11-5-22-4-34.5 2zM46.5 16C28 12 15 22 12 39c11-5 22-4 34.5 2z"/>';
const _chaos=(()=>{let p='';for(let i=0;i<8;i++){const a=i*Math.PI/4,c=Math.cos(a),s=Math.sin(a),px=-s,py=c,L=i%2?42:47,W=i%2?2.8:3.4,H=i%2?11:13,HW=i%2?7.5:9;const x0=50+12*c,y0=50+12*s,xb=50+(L-H)*c,yb=50+(L-H)*s,xt=50+L*c,yt=50+L*s;p+=`M${(x0+W*px).toFixed(1)} ${(y0+W*py).toFixed(1)}L${(xb+W*px).toFixed(1)} ${(yb+W*py).toFixed(1)}L${(xb+HW*px).toFixed(1)} ${(yb+HW*py).toFixed(1)}L${xt.toFixed(1)} ${yt.toFixed(1)}L${(xb-HW*px).toFixed(1)} ${(yb-HW*py).toFixed(1)}L${(xb-W*px).toFixed(1)} ${(yb-W*py).toFixed(1)}L${(x0-W*px).toFixed(1)} ${(y0-W*py).toFixed(1)}Z`}return p})();
// Icons on a 100x100 grid centered at (50,50): f = main silhouette, l = crisp cut-out details, f2 = secondary top highlights.
const LOGO_ICONS={
  none:{n:'None'},
  initials:{n:'Initials'},
  skull:{n:'Skull',f:'<path d="M50 7C26 7 12 22 12 43c0 12 5 21 13 26l4 13a7 7 0 0 0 7 6h28a7 7 0 0 0 7-6l4-13c8-5 13-14 13-26C88 22 74 7 50 7z"/>',l:'<path d="M23 43c0-7 6-11 13-10l6 4c2 2 2 6 0 9-4 5-19 5-19-3zM77 43c0-7-6-11-13-10l-6 4c-2 2-2 6 0 9 4 5 19 5 19-3zM50 53l-6 13h4l2-4 2 4h4zM36 74h4v14h-4zM44.5 74h4v14h-4zM52.5 74h4v14h-4zM60 74h4v14h-4z"/>'},
  ball:{n:'Spiked ball',f:'<path d="M16 84C11 49 36 12 84 16c4 35-21 72-68 68z"/><path d="M14 86L4 96l3-15zM86 14L96 4 81 7zM26 24L13 15l17 3zM74 76l13 9-17-3zM24 52L9 46l13-4zM76 48l15 6-13 4z"/>',l:'<g fill="none" stroke-width="4.2" stroke-linecap="round"><path d="M31 69 69 31"/><path d="M38 51l11 11M45 44l11 11M52 37l11 11M33 58l9 9"/><path d="M24 58c8 4 14 10 18 18M58 24c4 8 10 14 18 18" stroke-width="3.2"/></g>'},
  axes:{n:'Crossed axes',f:`<g transform="rotate(40 50 52)">${_axe}</g><g transform="rotate(-40 50 52)">${_axe}</g>`},
  hammer:{n:'War hammer',f:'<path d="M45 8l5-6 5 6v8h-10zM16 18l8-6h52l8 6v24l-8 6H24l-8-6zM44 48h12v36H44zM39 84h22v10H39z"/>',l:'<path d="M24 20v20h4V20zM72 20v20h4V20zM38 28h24v4H38zM44 58h12v3H44zM44 68h12v3H44z"/>'},
  sword:{n:'Sword',f:'<path d="M50 4l9 14-2 48H43l-2-48zM20 62l8-3h44l8 3-4 9H24zM45 71h10v14H45zM50 83l9 7-9 7-9-7z"/>',l:'<path d="M48.5 14h3v48h-3z"/>'},
  crown:{n:'Crown',f:'<path d="M12 72L6 24l20 19 11-27 13 24 13-24 11 27 20-19-6 48zM14 76h72v14H14z"/>',l:'<circle cx="28" cy="83" r="4"/><circle cx="50" cy="83" r="4.5"/><circle cx="72" cy="83" r="4"/><path d="M18 66h64v3H18z"/>'},
  helm:{n:'Horned helm',f:'<path d="M24 56c0-20 11-31 26-31s26 11 26 31v26l-14 6H38l-14-6z"/><path d="M26 52C10 50 2 35 6 12c6 15 14 22 24 24zM74 52c16-2 24-17 20-40-6 15-14 22-24 24z"/>',l:'<path d="M30 53h40v8H54v22h-8V61H30zM48 25h4v22h-4z"/>'},
  star:{n:'Star',f:`<path d="${_star(50,52,45,18,5)}"/>`},
  bolt:{n:'Lightning',f:'<path d="M60 4L16 56h26L33 96l51-56H57z"/>'},
  flame:{n:'Flame',f:'<path d="M50 4c9 20 32 30 32 54 0 22-14 38-32 38S18 80 18 58c0-13 6-24 15-31 0 11 4 18 11 21-6-18 0-32 6-44z"/>',l:'<path d="M50 88c-9 0-15-7-15-16 0-8 5-14 10-20 1 7 5 10 9 10 0-6 2-11 6-16 4 7 6 14 6 23 0 11-7 19-16 19z"/>'},
  tower:{n:'Tower',f:'<path d="M22 94l4-52h-7V14h13v10h11V14h14v10h11V14h13v28h-7l4 52z"/>',l:'<path d="M40 94V72a10 10 0 0 1 20 0v22zM45 45h10v14H45zM26 36h48v3H26z"/>'},
  moon:{n:'Moon',f:'<path d="M63 8A43 43 0 1 0 91 71A34 34 0 0 1 63 8z"/>'},
  eye:{n:'Eye',f:'<path d="M4 50C19 25 35 16 50 16s31 9 46 34C81 75 65 84 50 84S19 75 4 50z"/>',l:'<circle cx="50" cy="50" r="20"/>',f2:'<path d="M50 32c5 6 5 30 0 36-5-6-5-30 0-36z"/>'},
  anvil:{n:'Anvil',f:'<path d="M5 32h22v-6h48v10c10 0 18 3 21 8-8 6-15 8-22 10l-4 12 10 10v10H20V76l10-10-4-12C15 51 8 44 5 32z"/>',l:'<path d="M27 32h46v4H27z"/>'},
  tree:{n:'Tree',f:'<path d="M50 5L22 38h13L15 62h15L12 80h31v15h14V80h31L70 62h15L65 38h13z"/>'},
  mushroom:{n:'Mushroom',f:'<path d="M8 55C8 28 27 10 50 10s42 18 42 45zM37 55h26l4 27c1 7-6 12-17 12s-18-5-17-12z"/>',l:'<circle cx="29" cy="39" r="6.5"/><circle cx="51" cy="25" r="5.5"/><circle cx="71" cy="40" r="7"/><path d="M22 52h56v3H22z"/>'},
  fang:{n:'Claws',f:'<path d="M12 10c18 22 26 50 20 84-4-28-14-50-30-66 6-4 10-10 10-18zM40 4c18 24 26 54 19 92-4-32-14-56-29-74 6-4 10-10 10-18zM68 10c18 22 25 48 18 82-4-28-13-48-28-64 6-4 10-10 10-18z"/>'},
  cross:{n:'Iron cross',f:'<path d="M35 6h30l-7 36 36-7v30l-36-7 7 36H35l7-36-36 7V35l36 7z"/>'},
  wings:{n:'Wings',f:'<path d="M46 52C37 32 21 19 2 17c7 8 15 12 24 14L4 34c8 6 16 9 26 10L9 50c9 5 17 7 25 7L18 65c11 5 21 5 28-1zM54 52c9-20 25-33 44-35-7 8-15 12-24 14l22 3c-8 6-16 9-26 10l21 6c-9 5-17 7-25 7l16 8c-11 5-21 5-28-1z"/><path d="M50 38l7 14-7 15-7-15z"/>'},
  rat:{n:'Rat',f:'<path d="M16 74c2-18 11-31 24-37L34 14c10 1 18 7 22 16 8 0 15 3 21 9l17 8-22 14 10 7-19 3c-7 9-18 15-31 15l-16-4zM50 28c6-10 14-14 21-13-1 9-5 16-12 20z"/>',l:'<path d="M62 44l10 3-4 6-8-4zM71 58l4 8-7-4z"/>'},
  fist:{n:'Iron fist',f:'<path d="M22 46V24a6 6 0 0 1 12 0v14h3V18a6 6 0 0 1 12 0v20h3V20a6 6 0 0 1 12 0v18h3V26a6 6 0 0 1 11 0v32c0 16-9 25-24 27v9H34v-9c-10-4-15-13-15-24V46z"/>',l:'<path d="M33 38v12h3V38zM48 38v12h3V38zM63 38v12h3V38zM24 53h38c5 0 8 4 8 8v3H42v-4H24zM34 80h32v4H34z"/>'},
  anchor:{n:'Anchor',f:'<path d="M46 25h8v56h-8zM30 34h40v8H30zM50 6a12 12 0 1 0 0 24a12 12 0 1 0 0-24zM10 58l14-9 2 12c5 11 13 17 24 17s19-6 24-17l2-12 14 9-5 20C78 90 65 95 50 95S22 90 15 78z"/>',l:'<circle cx="50" cy="18" r="5.5"/>'},
  paw:{n:'Beast paw',f:'<path d="M50 49c-17 0-27 11-27 25 0 10 7 16 17 16 5 0 8-2 10-2s5 2 10 2c10 0 17-6 17-16 0-14-10-25-27-25z"/><path d="M16 40c-5-8-2-18 4-23l2-7 5 6c6 4 9 13 6 21-3 7-12 9-17 3zM36 28c-4-9-1-19 5-23l4-4 4 6c6 5 8 14 4 21-4 7-13 8-17 0zM64 28c4-9 1-19-5-23l-4-4-4 6c-6 5-8 14-4 21 4 7 13 8 17 0zM84 40c5-8 2-18-4-23l-2-7-5 6c-6 4-9 13-6 21 3 7 12 9 17 3z"/>'},
  trident:{n:'Trident',f:'<path d="M50 4l7 16-3 1v73h-8V21l-3-1zM16 18l9-12 6 16-4 2v16c0 9 7 15 16 15h14c9 0 16-6 16-15V24l-4-2 6-16 9 12-4 3v20c0 15-11 25-27 25H47c-16 0-27-10-27-25V21z"/>'},
  chaos:{n:'Chaos star',f:`<path d="${_chaos}"/><circle cx="50" cy="50" r="14"/>`,l:'<circle cx="50" cy="50" r="7.5"/>'},
  chalice:{n:'Chalice',f:'<path d="M18 10h64v16c0 19-12 31-26 35v10l6 5-6 4v6h18v8H26v-8h18v-6l-6-4 6-5V61C30 57 18 45 18 26z"/>',l:'<path d="M26 19h48v4H26z"/>'},
  boar:{n:'War boar',f:'<path d="M22 20l14 9 14-11 14 11 14-9 5 26c0 19-14 36-33 38C31 82 17 65 17 46zM18 66C5 61 2 48 8 34c2 11 7 17 16 19zM82 66c13-5 16-18 10-32-2 11-7 17-16 19z"/>',l:'<path d="M30 43l12 5-3 6-10-4zM70 43l-12 5 3 6 10-4zM38 62c0-5 5-8 12-8s12 3 12 8v7c0 6-5 10-12 10s-12-4-12-10z"/>',f2:'<circle cx="45" cy="64" r="2.6"/><circle cx="55" cy="64" r="2.6"/>'},
  dragon:{n:'Dragon',f:'<path d="M12 84c4-22 13-37 28-46l-10-14 18 5L54 8l10 14 18-8-10 18c10 4 19 12 24 22l-22-2 14 14-26-2c-7 9-16 16-28 20l10 10H22l6-10c-7 2-12 2-16 0z"/>',l:'<path d="M54 38l12 3-5 7-9-4zM68 54l16 3-14 5z"/>'},
};
const LOGO_DEF={shape:'heater',field:'pale',icon:'skull',text:''};
const _lum=x=>{const n=parseInt(String(x).slice(1),16);return ((n>>16)*299+((n>>8)&255)*587+(n&255)*114)/1000};
let _logoSeq=0;
function logoNorm(t,d){
  d=d||{};const c1=col(d.c1||t?.c1,'#556b5d'),c2=col(d.c2||t?.c2,'#f2f6f0');
  const ic=col(d.ic,'')||(_lum(c1)>150?'#16201a':'#ffffff');
  return {shape:LOGO_SHAPES[d.shape]?d.shape:LOGO_DEF.shape,field:LOGO_FIELDS[d.field]?d.field:LOGO_DEF.field,icon:LOGO_ICONS[d.icon]?d.icon:LOGO_DEF.icon,c1,c2,ic,text:String(d.text||'').slice(0,3).toUpperCase()};
}
function logoIconSVG(k,fg='#f4ecd8',sz=28){
  const I=LOGO_ICONS[k];
  if(k==='none')return `<svg width="${sz}" height="${sz}" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="32" fill="none" stroke="${fg}" stroke-opacity=".45" stroke-width="6" stroke-dasharray="10 8"/><path d="M28 72L72 28" stroke="${fg}" stroke-opacity=".6" stroke-width="6" stroke-linecap="round"/></svg>`;
  if(k==='initials')return `<svg width="${sz}" height="${sz}" viewBox="0 0 100 100" aria-hidden="true"><text x="50" y="67" text-anchor="middle" font-family="Saira Condensed,Barlow,sans-serif" font-weight="800" font-size="48" fill="${fg}">AB</text></svg>`;
  const ln=_lum(fg)>150?'#141916':'#f5f0e2';
  return `<svg width="${sz}" height="${sz}" viewBox="0 0 100 100" aria-hidden="true"><g fill="${fg}">${I.f||''}</g>${I.l?`<g fill="${ln}" stroke="${ln}">${I.l}</g>`:''}${I.f2?`<g fill="${fg}">${I.f2}</g>`:''}</svg>`;
}
function logoSVG(t,d,sz=40,opts={}){
  const D=logoNorm(t,d),id='lg'+(++_logoSeq),S=LOGO_SHAPES[D.shape],F=LOGO_FIELDS[D.field],I=LOGO_ICONS[D.icon];
  const line=_lum(D.ic)>150?'#141916':'#f5f0e2';
  const ini=D.text||String(t?.name||'?').split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase()||'?';
  const field=F.d==='B'?`<path d="${S.d}" fill="none" stroke="${D.c2}" stroke-width="15"/>`:F.d?`<path d="${F.d}" fill="${D.c2}"/>`:'';
  const sc=S.s||.60,tx=(50-50*sc).toFixed(1),ty=((S.cy||54)-50*sc).toFixed(1);
  const icon=D.icon==='none'?'':D.icon==='initials'
    ?`<text x="50" y="${(S.cy||54)+13}" text-anchor="middle" font-family="Saira Condensed,Barlow,sans-serif" font-weight="800" font-size="${ini.length>2?30:ini.length>1?38:46}" fill="#000" fill-opacity=".28" transform="translate(0 2.5)">${esc(ini)}</text><text x="50" y="${(S.cy||54)+13}" text-anchor="middle" font-family="Saira Condensed,Barlow,sans-serif" font-weight="800" font-size="${ini.length>2?30:ini.length>1?38:46}" fill="${D.ic}" stroke="${line}" stroke-opacity=".42" stroke-width="2" paint-order="stroke">${esc(ini)}</text>`
    :`<g transform="translate(${tx} ${(Number(ty)+2.4).toFixed(1)}) scale(${sc})" fill="#000" fill-opacity=".26" stroke="none">${I.f||''}</g><g transform="translate(${tx} ${ty}) scale(${sc})" style="color:${D.ic}"><g fill="${D.ic}" stroke="${line}" stroke-opacity=".42" stroke-width="2.6" stroke-linejoin="round" paint-order="stroke">${I.f||''}</g>${I.l?`<g fill="${line}" stroke="${line}">${I.l}</g>`:''}${I.f2?`<g fill="${D.ic}">${I.f2}</g>`:''}</g>`;
  return `<svg class="crest${opts.cls?' '+opts.cls:''}" width="${sz}" height="${Math.round(sz*1.15)}" viewBox="0 0 100 115" aria-hidden="true"><defs><clipPath id="${id}"><path d="${S.d}"/></clipPath><linearGradient id="${id}g" x1="0" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".48" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".24"/></linearGradient></defs>
  <g clip-path="url(#${id})"><rect width="100" height="115" fill="${D.c1}"/>${field}<rect x="50" y="0" width="50" height="115" fill="#000" fill-opacity=".06"/>${icon}<rect width="100" height="115" fill="url(#${id}g)"/><path d="${S.d}" fill="none" stroke="#fff" stroke-opacity=".32" stroke-width="5.5"/></g><path d="${S.d}" fill="none" stroke="#0d1310" stroke-opacity=".75" stroke-width="3.6" stroke-linejoin="round"/></svg>`;
}
try{window.BBLogo={svg:logoSVG,icons:LOGO_ICONS,fields:LOGO_FIELDS,shapes:LOGO_SHAPES}}catch{}
const LOGO_RE=/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;
function logoImg(t,sz){return `<img class="crest crestimg" src="${esc(t.logo)}" width="${sz}" height="${Math.round(sz*1.15)}" alt="" loading="lazy">`}
function shrinkImage(file,max=256){
  return new Promise((res,rej)=>{
    if(!file||!/^image\//.test(file.type))return rej(new Error('Choose an image file (PNG, JPG, WebP or GIF).'));
    if(file.size>15e6)return rej(new Error('That picture is over 15 MB. Pick a smaller one.'));
    const url=URL.createObjectURL(file),img=new Image();
    img.onload=()=>{URL.revokeObjectURL(url);
      const k=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight)),w=Math.max(1,Math.round(img.naturalWidth*k)),h=Math.max(1,Math.round(img.naturalHeight*k));
      const cv=document.createElement('canvas');cv.width=w;cv.height=h;const cx=cv.getContext('2d');cx.imageSmoothingQuality='high';cx.drawImage(img,0,0,w,h);
      let out=cv.toDataURL('image/webp',.86);if(!/^data:image\/webp/.test(out))out=cv.toDataURL('image/png');
      if(out.length>140000)out=cv.toDataURL('image/webp',.7);
      if(out.length>140000||!LOGO_RE.test(out))return rej(new Error("That picture couldn't be made small enough. Try a simpler one."));
      res(out)};
    img.onerror=()=>{URL.revokeObjectURL(url);rej(new Error("That file couldn't be read as a picture."))};
    img.src=url;
  });
}
const LOGO_PALS=[['#8c1419','#f4ecd8','#e8b93c'],['#1b5a35','#f2efe6','#e2b342'],['#1c3b6e','#e6c24a','#ffffff'],['#22262b','#a81c22','#f4f1e8'],['#4a236b','#e8b93c','#ffffff'],['#7c3f14','#f4e6c8','#1e1710'],['#174a54','#d99c38','#f7f4ec'],['#2d4a22','#c4312b','#f5f2e8'],['#3d1c2e','#c9a23b','#f7f1e3'],['#10241a','#3ca36b','#f2f6f0']];
function logoForm(tid){
  const t=T(tid);if(!t)return;
  let D=logoNorm(t,t.crestDesign||{c1:t.c1,c2:t.c2}),up=t.logo&&LOGO_RE.test(t.logo)?t.logo:'',mode=up?'upload':'design';
  const opt=(name,key,label,inner)=>`<label class="lopt" title="${esc(label)}"><input type="radio" name="${name}" value="${key}"${D[name]===key?' checked':''}><span>${inner}<i>${esc(label)}</i></span></label>`;
  const mini=over=>logoSVG(t,{...D,...over},38);
  openDlg('Team logo',`<div class="logoed"><div class="lprev"><div class="lgstage"><div id="lgPrev"></div><div class="lgmini"><span id="lgMini"></span><span>Scoreboard size</span></div></div><div class="seg" role="group" aria-label="Logo type"><button type="button" class="btn sm" data-lm="design" aria-pressed="${mode==='design'}">Design</button><button type="button" class="btn sm" data-lm="upload" aria-pressed="${mode==='upload'}">Upload</button></div><div class="row" style="gap:6px;justify-content:center" id="lgTools"${mode==='design'?'':' hidden'}><button type="button" class="btn sm" id="lgRand">${ICO.dice}Randomize</button><button type="button" class="btn sm" id="lgSwap" title="Swap main and second colours">⇄ Swap</button></div></div>
  <div class="lctl"><div id="lgDesign"${mode==='design'?'':' hidden'}>
   <h4>Shape</h4><div class="lgrid">${Object.entries(LOGO_SHAPES).map(([k,v])=>opt('shape',k,v.n,mini({shape:k,icon:'none'}))).join('')}</div>
   <h4>Pattern</h4><div class="lgrid">${Object.entries(LOGO_FIELDS).map(([k,v])=>opt('field',k,v.n,mini({field:k,icon:'none'}))).join('')}</div>
   <h4>Icon</h4><div class="lgrid" id="lgIcons">${Object.entries(LOGO_ICONS).map(([k,v])=>opt('icon',k,v.n,`<div class="lic-tile">${logoIconSVG(k,'#f4ecd8',28)}</div>`)).join('')}</div>
   <h4>Colours &amp; palettes</h4>
   <div class="fields">${fld('Main colour','c1',D.c1,'type="color"')}${fld('Second colour','c2',D.c2,'type="color"')}${fld('Icon colour','ic',D.ic,'type="color"')}${fld('Letters (for “Initials”)','text',D.text,'maxlength="3" placeholder="Auto" autocapitalize="characters"')}</div>
   <div class="lpals" aria-label="Quick colour palettes">${LOGO_PALS.map(([a,b,c],i)=>`<button type="button" class="lpal" data-pal="${i}" title="Apply palette"><i style="background:${a}"></i><i style="background:${b}"></i><b style="background:${c}"></b></button>`).join('')}</div>
  </div>
  <div id="lgUpload"${mode==='upload'?'':' hidden'}><p class="small">Use your own picture. It's shrunk to a small square-ish image, so a simple logo on a plain or see-through background works best.</p>
   <div class="fields"><label class="f full">Picture<input type="file" name="file" accept="image/png,image/jpeg,image/webp,image/gif"></label></div>
   ${up?'<p class="tiny mute" id="lgHave">Your uploaded picture is in use. Switch to Design and save to go back to a designed logo.</p>':''}</div></div></div>`,{wide:true,submit:'Save logo',handler:async()=>{
    if(mode==='upload'&&!up)bad('Choose a picture first, or switch to Design.');
    await saveTeam(T(tid),mode==='upload'?{logo:up,crestDesign:D}:{logo:null,crestDesign:D});toast('Logo saved.')}});
  const prev=()=>{$('#lgPrev').innerHTML=mode==='upload'&&up?logoImg({logo:up},130):logoSVG(t,D,130);
    $('#lgMini').innerHTML=mode==='upload'&&up?logoImg({logo:up},28):logoSVG(t,D,28);
    for(const el of dform.querySelectorAll('.lopt input')){if(el.name==='icon')continue;el.nextElementSibling.firstElementChild.outerHTML=logoSVG(t,{...D,[el.name]:el.value,icon:'none'},38)}};
  const read=()=>{const g=n=>dform.querySelector(`[name="${n}"]:checked`)?.value;D=logoNorm(t,{shape:g('shape'),field:g('field'),icon:g('icon'),c1:dform.c1.value,c2:dform.c2.value,ic:dform.ic.value,text:dform.text.value.trim()});prev()};
  dform.querySelector('#lgDesign').addEventListener('input',read);dform.querySelector('#lgDesign').addEventListener('change',read);
  $('#lgRand')?.addEventListener('click',()=>{const pick=a=>a[Math.floor(Math.random()*a.length)];
    const sh=pick(Object.keys(LOGO_SHAPES)),fi=pick(Object.keys(LOGO_FIELDS)),ic=pick(Object.keys(LOGO_ICONS).filter(k=>k!=='none')),[c1,c2,icCol]=pick(LOGO_PALS);
    for(const [n,v] of [['shape',sh],['field',fi],['icon',ic]]){const r=dform.querySelector(`[name="${n}"][value="${v}"]`);if(r)r.checked=true}
    dform.c1.value=c1;dform.c2.value=c2;dform.ic.value=icCol;read()});
  $('#lgSwap')?.addEventListener('click',()=>{const a=dform.c1.value;dform.c1.value=dform.c2.value;dform.c2.value=a;read()});
  for(const b of dform.querySelectorAll('[data-pal]'))b.onclick=()=>{const [a,c2,icCol]=LOGO_PALS[int0(b.dataset.pal)];dform.c1.value=a;dform.c2.value=c2;dform.ic.value=icCol;read()};
  for(const b of dform.querySelectorAll('[data-lm]'))b.onclick=()=>{mode=b.dataset.lm;for(const x of dform.querySelectorAll('[data-lm]'))x.setAttribute('aria-pressed',x===b);$('#lgDesign').hidden=mode!=='design';$('#lgUpload').hidden=mode!=='upload';const tl=$('#lgTools');if(tl)tl.hidden=mode!=='design';dmsg('');prev()};
  dform.file.addEventListener('change',async()=>{const f=dform.file.files[0];if(!f)return;dmsg('<p class="small">Preparing the picture…</p>');
    try{up=await shrinkImage(f);dmsg('');prev()}catch(e){dmsg(`<p class="err">${esc(e.message)}</p>`)}});
  prev();
}

/* seeded random so the crowd looks the same every time */
function rng(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return((s>>>0)%10000)/10000}}
/* ---------- fantasy Blood Bowl icon set ---------- */
const ico=(p,w=18)=>`<svg class="ico" viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const ICO={
  cards:ico('<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>'),
  rows:ico('<path d="M4 6h16M4 12h16M4 18h16"/>'),
  ball:ico('<ellipse cx="12" cy="12" rx="9" ry="5.6" transform="rotate(-32 12 12)"/><path d="m9.4 13.6 5.2-3.2M10.1 10.6l1.8 2.9M12.2 9.3l1.8 2.9M5.2 15.8l-1.5 1.1M18.8 8.2l1.5-1.1"/>'),
  skull:ico('<path d="M5.5 11a6.5 6.5 0 0 1 13 0c0 2.1-1 3.4-2.3 4.2V19H7.8v-3.8C6.5 14.4 5.5 13.1 5.5 11z"/><circle cx="9.6" cy="11.2" r="1.4" fill="currentColor" stroke="none"/><circle cx="14.4" cy="11.2" r="1.4" fill="currentColor" stroke="none"/><path d="M10.5 19v-2M13.5 19v-2"/>'),
  star:ico('<path d="m12 2.8 2.6 5.4 6 .8-4.3 4.2 1 6-5.3-2.9-5.3 2.9 1-6L3.4 9l6-.8z"/>'),
  trophy:ico('<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4v2a4 4 0 0 0 4 4M17 6h3v2a4 4 0 0 1-4 4"/><path d="M12 14v5M8 20h8"/>'),
  swords:ico('<path d="M7.1 15.1 17.2 5l3-1.1-1.1 3L9 17M5.5 13.5l4.8 4.8M4.8 19.2l3-3"/><circle cx="3.8" cy="20.2" r="1.25" fill="currentColor" stroke="none"/><path d="M13.8 12l3.1 3.1M15.1 16.9 12 13.8M10.2 12 4.9 6.7l-1.1-3 3 1.1 5.2 5.2M18.5 13.5l-4.8 4.8M19.2 19.2l-3-3"/><circle cx="20.2" cy="20.2" r="1.25" fill="currentColor" stroke="none"/>'),
  shield:ico('<path d="M12 3 4.5 5.8v5.5c0 4.6 3.2 7.8 7.5 9.7 4.3-1.9 7.5-5.1 7.5-9.7V5.8z"/><path d="M12 7v9M8.5 10.5h7"/>'),
  helmet:ico('<path d="M7.2 11.4a4.8 4.8 0 0 1 9.6 0v6l-4.8 2.5-4.8-2.5z"/><path d="M7.2 11.2C4.2 10.8 2.6 8.2 3.5 4.8c1 2.1 2.4 3.2 4.1 3.4M16.8 11.2c3-.4 4.6-3 3.7-6.4-1 2.1-2.4 3.2-4.1 3.4"/><path d="M9.2 12.8h5.6M12 12.8v5.2"/>'),
  scroll:ico('<rect x="5" y="3.5" width="14" height="3.5" rx="1.75"/><rect x="5" y="17" width="14" height="3.5" rx="1.75"/><path d="M7 7v10M17 7v10M9.8 10.2h4.4M9.8 12.6h4.4M9.8 15h3"/>'),
  whistle:ico('<path d="M8.8 10.5a5.2 5.2 0 1 0 5 6.4l1.3-2.6h4.7a1.3 1.3 0 0 0 1.3-1.3v-1.2a1.3 1.3 0 0 0-1.3-1.3H8.8z"/><circle cx="8.8" cy="15.5" r="1.7"/><path d="M13 6.8V4.2M16.8 7.6 18.5 5.8M9.4 7.6 7.7 5.8"/>'),
  book:ico('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v16.5H6.5A2.5 2.5 0 0 0 4 21zM20 5.5A2.5 2.5 0 0 0 17.5 3H12v16.5h5.5A2.5 2.5 0 0 1 20 21z"/>'),
  dl:ico('<path d="M12 4v11m0 0-4-4m4 4 4-4M4.5 18.5h15"/>'),
  copy:ico('<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M5.5 15.5H5a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 5 3.5h9A1.5 1.5 0 0 1 15.5 5v.5"/>'),
  edit:ico('<path d="M16.5 4.5 19.5 7.5 8.5 18.5l-4 1 1-4z"/><path d="m14 7 3 3"/>'),
  palette:ico('<path d="M12 3.5a8.5 8.5 0 1 0 0 17h1.2a2.3 2.3 0 0 0 1.6-3.9 1.6 1.6 0 0 1 1.1-2.7h1.6A3.5 3.5 0 0 0 21 10.4C21 6.5 16.9 3.5 12 3.5z"/><circle cx="8.5" cy="10" r="1" fill="currentColor" stroke="none"/><circle cx="12" cy="8" r="1" fill="currentColor" stroke="none"/><circle cx="15.5" cy="10" r="1" fill="currentColor" stroke="none"/>'),
  table:ico('<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M9.5 9.5v10"/>'),
  trash:ico('<path d="M4.5 6.5h15M9.5 6.5V4.5h5v2M7 6.5l1 13h8l1-13M10.5 10.5v5.5M13.5 10.5v5.5"/>'),
  potion:ico('<path d="M9.5 6.5 8 3.5h8l-1.5 3M8 8.5c-2.5 2-3.5 5-3.2 8.2.2 2.2 2 3.8 4.4 3.8h5.6c2.4 0 4.2-1.6 4.4-3.8.3-3.2-.7-6.2-3.2-8.2z"/><path d="M8.5 7.5h7"/><circle cx="12" cy="14" r="2.4"/>'),
  clock:ico('<path d="M6.5 3.5h11M6.5 20.5h11M8 3.5c0 4 4 5.5 4 8.5s-4 4.5-4 8.5M16 3.5c0 4-4 5.5-4 8.5s4 4.5 4 8.5"/>'),
  check:ico('<path d="M12 3 4.5 5.8v5.5c0 4.6 3.2 7.8 7.5 9.7 4.3-1.9 7.5-5.1 7.5-9.7V5.8z"/><path d="m8.8 12.2 2.2 2.3 4.5-4.8"/>'),
  spark:ico('<path d="M10.5 3c.7 4.3 2.2 5.8 6.5 6.5-4.3.7-5.8 2.2-6.5 6.5-.7-4.3-2.2-5.8-6.5-6.5 4.3-.7 5.8-2.2 6.5-6.5z"/><path d="M18 14.5c.3 1.8 1 2.5 2.8 2.8-1.8.3-2.5 1-2.8 2.8-.3-1.8-1-2.5-2.8-2.8 1.8-.3 2.5-1 2.8-2.8z"/>'),   // sparkle: SPP earned, skills
  int:ico('<path d="M3 12h10.5"/><path d="M10 8l4 4-4 4"/><path d="M18.5 4.5v15"/>'),   // interception
  cal:ico('<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M8 3v4M16 3v4M3.5 10h17"/>'),
  dice:ico('<rect x="3.5" y="3.5" width="17" height="17" rx="3.2"/><circle cx="8.5" cy="8.5" r="1.25" fill="currentColor" stroke="none"/><circle cx="15.5" cy="8.5" r="1.25" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.25" fill="currentColor" stroke="none"/><circle cx="8.5" cy="15.5" r="1.25" fill="currentColor" stroke="none"/><circle cx="15.5" cy="15.5" r="1.25" fill="currentColor" stroke="none"/>'),
  scales:ico('<path d="M12 4v16M8 20h8M4 7.5h16M5 7.5l-2.2 6h4.4zM19 7.5l-2.2 6h4.4z"/><path d="M2.5 13.5a2.5 2.5 0 0 0 5 0M16.5 13.5a2.5 2.5 0 0 0 5 0"/>'),
  tag:ico('<path d="M3.5 12.4V4.8a1.3 1.3 0 0 1 1.3-1.3h7.6l8.2 8.2a1.5 1.5 0 0 1 0 2.1l-6.8 6.8a1.5 1.5 0 0 1-2.1 0z"/><circle cx="8.3" cy="8.3" r="1.6"/>'),
  staff:ico('<rect x="4.5" y="4.5" width="15" height="16.5" rx="2"/><path d="M9 4.5V3h6v1.5M8 9.4l2.4 2.4m0-2.4L8 11.8"/><circle cx="15.4" cy="10.6" r="1.4"/><path d="M8.2 17.2c1.6-2.4 4.2-3 7.4-2.2m0 0-1.9-1.6m1.9 1.6-1.9 1.6"/>'),
  crowd:ico('<circle cx="12" cy="8" r="2.8"/><path d="M7.5 19.5v-1.2a4.5 4.5 0 0 1 9 0v1.2"/><circle cx="5.8" cy="10" r="2"/><path d="M2.5 19.5v-1a3.2 3.2 0 0 1 3.8-3.1"/><circle cx="18.2" cy="10" r="2"/><path d="M21.5 19.5v-1a3.2 3.2 0 0 0-3.8-3.1"/>'),
  reroll:ico('<path d="M20 11a8 8 0 0 0-14.3-4.8L4 8m0-4v4h4M4 13a8 8 0 0 0 14.3 4.8L20 16m0 4v-4h-4"/>'),
  undo:ico('<path d="M9 14 4 9l5-5"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/>'),
  printer:ico('<path d="M6.5 9V4h11v5M6.5 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-1.5"/><rect x="6.5" y="14" width="11" height="6" rx="1"/>'),
  userPlus:ico('<circle cx="9.5" cy="8" r="3.2"/><path d="M3.5 19.5v-1.3a5.5 5.5 0 0 1 11 0v1.3M18.5 8v6M15.5 11h6"/>'),
  award:ico('<circle cx="12" cy="9" r="5.5"/><path d="M8.8 13.8 7.5 21l4.5-2.3L16.5 21l-1.3-7.2"/>'),
  bandage:ico('<rect x="2.8" y="8.2" width="18.4" height="7.6" rx="3.8" transform="rotate(-45 12 12)"/><rect x="9.5" y="9.5" width="5" height="5" rx=".8" transform="rotate(-45 12 12)"/>'),
  pass:ico('<ellipse cx="6.2" cy="17.8" rx="3.4" ry="2.1" transform="rotate(-38 6.2 17.8)"/><path d="M8.2 13.5C10.5 8.5 14.5 6.5 20 8"/><path d="M17.2 5l3.2 3-3 3.3"/>'),
  camera:ico('<path d="M4 8.5A2 2 0 0 1 6 6.5h2.2l1.4-2h4.8l1.4 2H18a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><circle cx="12" cy="12.8" r="3.2"/>'),
  pin:ico('<path d="M12 21s-6-5.6-6-10.5a6 6 0 1 1 12 0C18 15.4 12 21 12 21z"/><circle cx="12" cy="10.5" r="2.1"/>'),
  flag:ico('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12 5v14M3 9.5h3v5H3M21 9.5h-3v5h3"/><circle cx="12" cy="12" r="2.2"/>'),
  lock:ico('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>',14),
  pray:ico('<path d="M12 3v3M5.6 5.6l2.1 2.1M18.4 5.6l-2.1 2.1M12 8.5l2.8 5.2-2.8 6.8-2.8-6.8z"/>',14),
  wax:'<svg class="wax" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3c2.4 0 3.7 2.2 5.9 2.9 2.2.7 4.7-.4 6.4 1.3 1.7 1.7.7 4.2 1.4 6.4.7 2.2 2.9 3.5 2.9 5.9s-2.2 3.7-2.9 5.9c-.7 2.2.4 4.7-1.3 6.4-1.7 1.7-4.2.7-6.4 1.4-2.2.7-3.5 2.9-5.9 2.9s-3.7-2.2-5.9-2.9c-2.2-.7-4.7.4-6.4-1.3-1.7-1.7-.7-4.2-1.4-6.4-.7-2.2-2.9-3.5-2.9-5.9s2.2-3.7 2.9-5.9c.7-2.2-.4-4.7 1.3-6.4 1.7-1.7 4.2-.7 6.4-1.4C16.3 5.2 17.6 3 20 3z" fill="#8f141a"/><circle cx="20" cy="20" r="11.5" fill="#a81b22" stroke="#660b10" stroke-width="1.2"/><ellipse cx="20" cy="20" rx="6.2" ry="3.7" transform="rotate(-32 20 20)" fill="none" stroke="#f0c975" stroke-width="1.4"/><path d="m17.8 21.3 4.4-2.6M18.8 19l1.2 2M20.4 18.1l1.2 2" stroke="#f0c975" stroke-width="1.2" stroke-linecap="round"/></svg>',
};
const hico=(k,txt,cls='')=>`<span class="hico${cls?' '+cls:''}" data-ico="${k}">${ICO[k]||''}<span>${txt}</span></span>`;
const tileHtml=(val,lbl,iconKey,cls='')=>`<div class="tile${cls?' '+cls:''}">${iconKey&&ICO[iconKey]?`<span class="tico" data-ico="${iconKey}">${ICO[iconKey]}</span>`:''}<div class="v">${val}</div><div class="k">${lbl}</div></div>`;
/* ---------- small renderers ---------- */
const dot=t=>`<span class="dot" style="--pri:${col(t?.c1,'#777777')};--sec:${col(t?.c2,'#ffffff')}"></span>`;
const tl=(id,sz=22,opts=null)=>{const t=T(id);return t?`<a class="tlink" href="#team-${esc(id)}"${opts?` title="${esc(t.name)}"`:''}>${crest(t,sz)}<span>${opts?tDisp(t.name,opts):esc(t.name)}</span></a>`:'<span class="mute">Deleted team</span>'};
const plink=id=>{const p=P(id);return p?`<a class="plink" href="#player-${esc(id)}">${esc(p.name||'Unnamed')}</a>`:'<span class="mute">Removed player</span>'};
const rankCell=(i,medal)=>medal&&i<3?`<span class="rk-m rk${i+1}">${trophySvg(TROPHY[i],14)}${i+1}</span>`:`${i+1}`;
const tgt=v=>v==null?'–':v+'+';
const formChips=f=>`<span class="form" aria-label="Last results">${f.slice(-5).map(r=>`<b class="f${r}">${r}</b>`).join('')}</span>`;
function streakOf(f){   // the run of equal results at the end of f (['W','W','L',…], oldest first), and how many games without a defeat
  if(!f.length)return null;const r=f[f.length-1];let n=0,u=0;for(let i=f.length-1;i>=0&&f[i]===r;i--)n++;for(let i=f.length-1;i>=0&&f[i]!=='L';i--)u++;return {r,n,u}}
const streakText=s=>!s?'':s.r==='W'?(s.n>1?`${s.n} wins in a row`:'Won the last game'):s.r==='L'?(s.n>1?`${s.n} defeats in a row`:'Lost the last game'):(s.n>1?`${s.n} draws in a row`:'Drew the last game')+(s.u>s.n&&s.u>=3?` · unbeaten in ${s.u}`:'');
const streakTag=f=>{const s=streakOf(f);return s?`<span class="strk s${s.r}" title="${esc(streakText(s))}">${s.r}${s.n}</span>`:''};
function raceFormTag(id){
  const r=raceOf(id),x=derive().ts[id];
  const rec=x?`${x.w}-${x.d}-${x.l}`:'';
  const st=x&&x.form.length?streakOf(x.form):null;
  if(!r&&!rec)return '';
  const stat=rec?`<span class="tr-stat"><span class="tr-rec" title="League standing (W-D-L): ${esc(rec)}">${esc(rec)}</span>${st?`<span class="tr-frm s${st.r}" title="${esc(streakText(st))}">${st.n}${st.r}</span>`:''}</span>`:'';
  return `<span class="trace fx-meta">${r?`<span class="tr-r">(${esc(r)})</span>`:''}${stat}</span>`;
}
function mLabel(m){if(m.archived)return esc(m.archived)+' · '+mLabel({...m,archived:''});const k=kindOf(m);if(k==='league')return m.round?'Round '+esc(m.round):'League';if(k==='playoff')return 'Playoff'+(m.roundLabel?' · '+esc(m.roundLabel):'');return 'Friendly'}
/* the match type written small at the bottom left of match banners and rows (League – Round 3, Friendly, Playoff – Final, Team-list friendly); it replaces the type in the middle line */
const mkText=m=>{if(m.kind==='lists')return 'Team-list friendly';const k=kindOf(m);if(k==='league')return 'League'+(m.round?' – Round '+m.round:'');if(k==='playoff')return 'Playoff'+(m.roundLabel?' – '+m.roundLabel:'');return 'Friendly'};
const mkTag=m=>`<span class="mktag">${esc(mkText(m))}</span>`;
const roundMk=ms=>{const ks=new Set(ms.map(m=>m.kind==='lists'?'lists':kindOf(m)));return ks.size===1?` data-mk="${[...ks][0]}"`:''};
const _fxi=b=>`<svg class="fx-ico" viewBox="0 0 16 16" aria-hidden="true">${b}</svg>`;
const FX_ICO={
  td:_fxi('<g transform="rotate(-32 8 8)"><ellipse cx="8" cy="8" rx="6.6" ry="4.2" fill="#c87332" stroke="#5e2d0c" stroke-width="1"/><path d="M3.6 5.1v5.8M12.4 5.1v5.8" stroke="#fff2d6" stroke-width="1.25"/><path d="M5.6 8h4.8M6.6 6.8v2.4M8 6.6v2.8M9.4 6.8v2.4" stroke="#fff7e6" stroke-width="1.05" stroke-linecap="round"/></g>'),
  cas:_fxi('<path d="M8 1.8c-3.1 0-5.4 2.1-5.4 4.9 0 1.8.9 3.1 2.1 3.9v1.8c0 .6.4 1 1 1h4.6c.6 0 1-.4 1-1v-1.8c1.2-.8 2.1-2.1 2.1-3.9 0-2.8-2.3-4.9-5.4-4.9z" fill="#efe7d4" stroke="#473c2e" stroke-width="1"/><circle cx="6" cy="7.2" r="1.35" fill="#1c1612"/><circle cx="10" cy="7.2" r="1.35" fill="#1c1612"/><path d="M8 8.7l-.7 1.3h1.4z" fill="#1c1612"/><path d="M6.4 11.4v2M8 11.4v2M9.6 11.4v2" stroke="#473c2e" stroke-width="1"/>'),
  mvp:_fxi('<path d="M4.2 2.4h7.6v3.7c0 2.3-1.7 4-3.8 4s-3.8-1.7-3.8-4z" fill="#f5c445" stroke="#7d530e" stroke-width="1"/><path d="M4.2 3.5H2.4c0 2 .9 3.2 2.2 3.5M11.8 3.5h1.8c0 2-.9 3.2-2.2 3.5" fill="none" stroke="#f5c445" stroke-width="1.25" stroke-linecap="round"/><path d="M8 10.1v2.6M5.4 13.6h5.2" stroke="#f5c445" stroke-width="1.5" stroke-linecap="round"/><path d="M6.2 3.8v2.2" stroke="#fff4bf" stroke-width="1.1" stroke-linecap="round"/>'),
  dead:_fxi('<path d="M2.2 13.2l11.6-10.4M13.8 13.2L2.2 2.8" stroke="#d84348" stroke-width="1.5" stroke-linecap="round" opacity=".75"/><path d="M8 2.1c-2.8 0-4.9 1.9-4.9 4.4 0 1.6.8 2.8 1.9 3.5v1.6c0 .5.4.9.9.9h4.2c.5 0 .9-.4.9-.9V10c1.1-.7 1.9-1.9 1.9-3.5 0-2.5-2.1-4.4-4.9-4.4z" fill="#ff666b" stroke="#5e1115" stroke-width="1"/><circle cx="6.2" cy="6.8" r="1.25" fill="#1a090a"/><circle cx="9.8" cy="6.8" r="1.25" fill="#1a090a"/><path d="M6.7 10.7v1.8M8 10.7v1.8M9.3 10.7v1.8" stroke="#5e1115" stroke-width=".95"/>'),
  inj:_fxi('<rect x="1.8" y="1.8" width="12.4" height="12.4" rx="3" fill="#fff2f2" stroke="#9e1e24" stroke-width="1"/><path d="M8 4.2v7.6M4.2 8h7.6" stroke="#df353b" stroke-width="2.6" stroke-linecap="round"/>'),
  gold:_fxi('<circle cx="8" cy="8" r="6.2" fill="#f5c542" stroke="#855a0e" stroke-width="1.1"/><circle cx="8" cy="8" r="4.1" fill="none" stroke="#c88d18" stroke-width="1"/><path d="M6 5.4a3.4 3.4 0 0 1 3.7-.3" fill="none" stroke="#fff6c4" stroke-width="1.2" stroke-linecap="round"/>'),
  em:_fxi('<circle cx="8" cy="8" r="6.2" fill="#e06745" stroke="#631b10" stroke-width="1.1"/><path d="M9.4 2.3L7 7.6l2.4.8L6.6 13.7" fill="none" stroke="#240b07" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>'),
  fanUp:_fxi('<path d="M3.4 2.2v12" stroke="#d8cbb0" stroke-width="1.5" stroke-linecap="round"/><path d="M4.2 2.8l9.2 3.1-9.2 3.3z" fill="#52d188" stroke="#185934" stroke-width=".9" stroke-linejoin="round"/>'),
  fanDn:_fxi('<path d="M3.4 2.2v12" stroke="#d8cbb0" stroke-width="1.5" stroke-linecap="round"/><path d="M4.2 2.8l9.2 3.1-9.2 3.3z" fill="#ef6f6c" stroke="#6b1a1c" stroke-width=".9" stroke-linejoin="round"/>'),
  tier:_fxi('<path d="M2 12.2L3.2 4.8l3.1 2.8L8 3.2l1.7 4.4 3.1-2.8L14 12.2z" fill="#f0c755" stroke="#734f0d" stroke-width="1" stroke-linejoin="round"/><rect x="2.2" y="12" width="11.6" height="1.8" rx=".7" fill="#d9a62e" stroke="#734f0d" stroke-width=".8"/>'),
  rule:_fxi('<rect x="3" y="2.2" width="10" height="11.6" rx="1.6" fill="#f0e4c6" stroke="#6e5c3d" stroke-width="1"/><path d="M5.4 5.5h5.2M5.4 8h5.2M5.4 10.5h3.5" stroke="#6e5c3d" stroke-width="1.15" stroke-linecap="round"/>')
};
const fxAw=(ico,txt,cls='',tip='')=>`<span class="fx-aw${cls?' '+cls:''}"${tip?` title="${esc(tip)}"`:''}>${FX_ICO[ico]||''}<span>${esc(txt)}</span></span>`;
const fxTv=(lbl,val,tip)=>`<span class="fx-tv" title="${esc(tip)}"><span class="fx-tv-k">${esc(lbl)}</span><span>${esc(val)}</span></span>`;
const INJ_SHORT={sh:'MNG',si:'NI+MNG','li-av':'−AV','li-ma':'−MA','li-pa':'−PA','li-ag':'−AG','li-st':'−ST',dead:'Dead'};
const INJ_PRIO={dead:0,'li-st':1,'li-ag':2,'li-ma':3,'li-av':4,'li-pa':5,si:6,sh:7};
function fxWings(m){
  const played=m.status==='played',lv=!played&&m.live&&m.live.on;
  if(lv)return {h:'',a:''};
  const side=s=>{
    const tid=s==='h'?m.home:m.away,t=T(tid),out=[];
    if(!played){
      if(!t)return '';
      const ctv=fmtK(teamMoney(t).ctv);
      out.push(fxTv('CTV',ctv,`Current Team Value: ${ctv}`));
      if(t.motto&&String(t.motto).trim()){const mt=String(t.motto).trim(),fk=mottoFontKey(t.mottoFont);loadMottoFonts([fk]);out.push(`<span class="fxmotto${fk!=='script'?' mf-'+fk:''}" title="${esc(mt)}">“${esc(mt)}”</span>`)}
      return `<span class="fx-wing w${s}">${out.join('')}</span>`;
    }
    const nums=[],who=[];
    const cas=s==='h'?int0(m.hcas):int0(m.acas);
    if(cas>0)nums.push(fxAw('cas',`${cas} CAS`,'',`Casualties caused: ${cas}`));
    const win=s==='h'?num(m.winH):num(m.winA);
    if(win>0)nums.push(fxAw('gold',`+${fmtK(win)}`,'gold',`Treasury winnings: +${fmtK(win)}`));
    const emLoss=num(m.post?.em?.[s]?.loss);
    if(emLoss>0)nums.push(fxAw('em',`−${fmtK(emLoss)}`,'inj',`Expensive mistakes: −${fmtK(emLoss)}`));
    const fanD=Math.trunc(num(m.post?.fans?.[s]));
    if(fanD)nums.push(fxAw(fanD>0?'fanUp':'fanDn',`${sign(fanD)} Fan`,fanD>0?'td':'inj',`Dedicated fans: ${sign(fanD)}`));
    const tds=[],mvps=[];
    for(const [pid,st] of Object.entries(m.stats||{})){
      const p=P(pid);if(!p||p.teamId!==tid)continue;
      if(int0(st.td)>0)tds.push({n:p.name||'Player',v:int0(st.td)});
      if(int0(st.mvp)>0)mvps.push(p.name||'Player');
    }
    tds.sort((a,b)=>b.v-a.v||a.n.localeCompare(b.n));
    if(tds.length){
      const shown=tds.slice(0,2).map(x=>x.v>1?`${x.n} ×${x.v}`:x.n);
      if(tds.length>2)shown.push(`+${tds.length-2}`);
      const full=tds.map(x=>x.v>1?`${x.n} ×${x.v}`:x.n).join(', ');
      who.push(fxAw('td',shown.join(', '),'td',`Touchdowns: ${full}`));
    }
    if(mvps.length)who.push(fxAw('mvp',mvps.join(', '),'mvp',`MVP: ${mvps.join(', ')}`));
    const injs=(m.injuries||[]).filter(j=>j&&j.kind&&j.kind!=='bh'&&INJ_SHORT[j.kind]&&P(j.pid)?.teamId===tid)
      .sort((a,b)=>(INJ_PRIO[a.kind]??9)-(INJ_PRIO[b.kind]??9));
    if(injs.length){
      const hasDead=injs.some(j=>j.kind==='dead');
      const shown=injs.slice(0,1).map(j=>`${P(j.pid)?.name||'Player'} (${INJ_SHORT[j.kind]})`);
      if(injs.length>1)shown.push(`+${injs.length-1}`);
      const full=injs.map(j=>`${P(j.pid)?.name||'Player'} (${INJ_SHORT[j.kind]})`).join(', ');
      who.push(fxAw(hasDead?'dead':'inj',shown.join(', '),'inj',`Injuries: ${full}`));
    }
    const rows=[];
    if(nums.length)rows.push(`<span class="fx-wrow">${nums.join('')}</span>`);
    if(who.length)rows.push(`<span class="fx-wrow">${who.join('')}</span>`);
    return rows.length?`<span class="fx-wing w${s}">${rows.join('')}</span>`:'';
  };
  return {h:side('h'),a:side('a')};
}
function fxRow(m){   // each team's race, e.g. '(Norse)', on a line of its own under the name
  // the whole row opens the match (a link stretched over it); the team names are links of their own on top of it, to the team pages
  const rt=raceFormTag,played=m.status==='played',lv=!played&&m.live&&m.live.on,mk=kindOf(m);
  const hs=played?int0(m.hs):lv?int0(m.live.hs):null,as=played?int0(m.as):lv?int0(m.live.as):null;
  const hw=played&&((hs>as)||(hs===as&&mWinner(m)===m.home)),aw=played&&((as>hs)||(hs===as&&mWinner(m)===m.away));
  const num=(v,win,lose)=>v===null?'<span class="fxs none" aria-hidden="true"></span>':`<span class="fxs${lv?' lv':win?' w':lose?' l':''}">${v}</span>`;
  const team=(id,home)=>T(id)?`<a class="fxt" href="#team-${esc(id)}" title="${esc(T(id).name)}">${home?'':crest(T(id),32)}<span class="fxn">${tDisp(T(id).name,{max:24,tight:14})}${rt(id)}</span>${home?crest(T(id),32):''}</a>`:'<span class="mute">Deleted team</span>';
  const w=played&&m.conc?` · ${esc(tname(m.conc==='home'?m.home:m.away))} conceded`:played&&hs===as&&mk==='playoff'&&mWinner(m)?` · ${esc(tname(mWinner(m)))} advance`:'';
  const stTag=lv?'<span class="sb-st live" style="text-transform:none">Live now</span>':played?'<span class="sb-st final">Final</span>':'<span class="sb-st up">Upcoming</span>';
  const hc=col(T(m.home)?.c1,'#c99a2e'),ac=col(T(m.away)?.c1,'#c99a2e');
  const wg=fxWings(m);
  const what=`${tname(m.home)} v ${tname(m.away)}${hs===null?'':`, ${hs} – ${as}${lv?' (live)':''}`}`;
  const when=[m.archived?esc(m.archived):'',m.date?esc(fmtDate(m.date)):'',!played&&m.time?esc(m.time):'',!played&&m.venue?esc(m.venue):''].filter(Boolean).join(' · ');
  return `<div class="fx" data-mk="${mk}" style="--hc:${hc};--ac:${ac}"><a class="fxm" href="#${lv?'live':'match'}-${esc(m.id)}"><span class="sr">${esc(what)}</span></a>${num(hs,hw,aw)}<span class="h">${wg.h}${team(m.home,true)}</span><span class="score tbd">vs</span><span class="a">${team(m.away,false)}${wg.a}</span>${num(as,aw,hw)}<span class="meta">${mkTag(m)}${stTag}<span>${when}${w&&!when?w.slice(3):w}</span></span></div>`;
}
function scoringText(c){
  const b=[];if(c.bTd)b.push(`+${c.bTd} for scoring ${c.bTdN}+ touchdowns`);if(c.bCas)b.push(`+${c.bCas} for causing ${c.bCasN}+ casualties`);if(c.bClose)b.push(`+${c.bClose} for losing by one touchdown`);
  const tb=(Array.isArray(c.tb)?c.tb:DEF.tb).filter(k=>TBK[k]).map(k=>TBK[k].n.toLowerCase());
  return `Win ${c.ptsW} · Draw ${c.ptsD} · Loss ${c.ptsL} · Conceded game ${c.ptsConc} points.${b.length?' Bonus points: '+b.join(', ')+'.':''} Ties on points are broken by ${tb.length?tb.join(', then '):'team name'}${tb.length?', then team name':''}.`;
}
function groupedStandings(d,compact){
  if(d.groups.length===1)return standingsTable(d.groups[0].rows,compact);
  return d.groups.map(g=>`<h3 style="margin:${compact?'12px':'18px'} 0 8px">${esc(g.name)}</h3>${standingsTable(g.rows,compact)}`).join('');
}
let standFull=false;
function standingsTable(rows,compact){
  if(!rows.length)return `<div class="empty">No teams yet.${writer()?' Add the first one on the Teams tab.':''}</div>`;
  const leg=compact?'P Played · W-D-L Win-Draw-Loss · TD± Touchdown diff · CAS± Casualty diff · Pts Points':'P Played · W-D-L Win-Draw-Loss · TD+/− Touchdowns for/against · CAS+/− Casualties for/against · Pts Points';
  return `<div class="scroll"><table class="stand-tbl${standFull?' stand-full':''}"><thead><tr><th class="n">#</th><th>Team</th><th class="n">P</th><th class="n">W</th><th class="n">D</th><th class="n">L</th>${compact?'':'<th class="n st-ex">TD+</th><th class="n st-ex">TD−</th>'}<th class="n">TD±</th>${compact?'':'<th class="n st-ex">CAS+</th><th class="n st-ex">CAS−</th>'}<th class="n st-ex">CAS±</th><th class="n st-pts">Pts</th>${compact?'':'<th class="st-ex">Form</th>'}</tr></thead><tbody>${rows.map((x,i)=>{const mine=S.me.id&&T(x.id)?.ownerId===S.me.id;return `<tr${mine?' class="mine"':''}><td class="n">${rankCell(i,x.p>0)}</td><td>${tl(x.id,22,{max:compact?22:28,tight:14})}${compact?'':`<div class="tiny mute">${esc(T(x.id)?.race||'')}${T(x.id)?.coach?' · '+esc(T(x.id).coach):''}</div>`}</td><td class="n">${x.p}</td><td class="n">${x.w}</td><td class="n">${x.d}</td><td class="n">${x.l}</td>${compact?'':`<td class="n st-ex">${x.tf}</td><td class="n st-ex">${x.ta}</td>`}<td class="n">${sign(x.tf-x.ta)}</td>${compact?'':`<td class="n st-ex">${x.cf}</td><td class="n st-ex">${x.ca}</td>`}<td class="n st-ex">${sign(x.cf-x.ca)}</td><td class="n st-pts"><b>${x.pts}</b>${!compact&&x.bonus?`<div class="tiny mute">incl. ${sign(x.bonus)} bonus</div>`:''}</td>${compact?'':`<td class="st-ex"><span class="fcell">${formChips(x.form)}${streakTag(x.form)}</span></td>`}</tr>`}).join('')}</tbody></table></div><p class="legend">${leg}</p>`;
}
function leaders(key,n){
  const d=derive();
  return Object.entries(d.ps).filter(([id,x])=>P(id)&&x[key]>0).map(([id,x])=>({id,v:x[key]})).sort((a,b)=>b.v-a.v||String(P(a.id).name).localeCompare(String(P(b.id).name))).slice(0,n);
}
const LMETA={spp:['star','gold-top',''],td:['ball','pitch-top','pitch-i'],cas:['skull','blood','blood-i'],cp:['pass','','pitch-i'],int:['int','',''],mvp:['star','gold-top',''],gp:['whistle','','']};
function leaderList(key,title,n){
  const L=leaders(key,n),[ik,cc,ic]=LMETA[key]||['star','',''];
  return `<div class="card lcol${cc?' '+cc:''}"><h3 style="margin-bottom:8px">${hico(ik,esc(title),ic)}</h3>${L.length?`<table><tbody>${L.map((x,i)=>{const p=P(x.id);return `<tr><td class="n" style="width:42px">${rankCell(i,true)}</td><td>${plink(x.id)}${pDead(p)?' <span class="pill red">Dead</span>':''}<div class="tiny mute">${T(p.teamId)?`<a class="tl2 ltm" href="#team-${esc(p.teamId)}">${crest(T(p.teamId),16)}${esc(tname(p.teamId))}</a>`:`<span class="tl2">${esc(tname(p.teamId))}</span>`}</div></td><td class="n"><b>${x.v}</b></td></tr>`}).join('')}</tbody></table>`:'<p class="mute small">No stats yet.</p>'}</div>`;
}

/* ---------- home page layout: every coach can put the home blocks in their own order and hide the ones they don't want.
   Saved on their coach profile (members/<uid>.homeOrder / homeHide, so it follows them to other devices) and in this browser. ---------- */
const HOME_BLOCKS=[['todo','Available actions & info',1],['mine','Your upcoming matches',1],['latest','Latest result'],['news','League news'],['notice','Notice board'],['round','Round summary'],['stats','League numbers'],['standings','Standings',1],['fixtures','Coming up & latest results',1],['cal','Match calendar',1],['leaders','Leaders'],['changes','Recent changes']];
function getTheme(){try{const v=localStorage.getItem('tbb-theme')||'';return v==='light'||v==='auto'?v:'dark'}catch{return 'dark'}}   // dark unless this browser chose light or the device's setting
function applyTheme(v){const r=document.documentElement;if(v==='light'||v==='dark')r.dataset.theme=v;else delete r.dataset.theme;
  const lt=v==='light'||(v==='auto'&&!matchMedia('(prefers-color-scheme: dark)').matches);document.getElementById('themeColor')?.setAttribute('content',lt?'#f4f6f2':'#0c1310')}
function setTheme(v){const t=v==='light'||v==='dark'?v:'auto';try{if(t==='dark')localStorage.removeItem('tbb-theme');else localStorage.setItem('tbb-theme',t)}catch{}applyTheme(t);toast(t==='auto'?'Appearance: match device.':`Appearance: ${t} mode.`)}
applyTheme(getTheme());
const HB=Object.fromEntries(HOME_BLOCKS.map(([k,n,h])=>[k,{n,half:!!h}])),HDEF=HOME_BLOCKS.map(b=>b[0]);
let homeEdit=false,homeLocal=null,homeDraft=null,homeDrag=null,homeSaveT=null;
function homeOrderOf(saved){   // the saved order, with blocks added to the site later slotted in after their default neighbour
  const out=(Array.isArray(saved)?saved:[]).filter((k,i,a)=>typeof k==='string'&&HB[k]&&a.indexOf(k)===i);
  HDEF.forEach((k,i)=>{if(out.includes(k))return;const prev=HDEF.slice(0,i).reverse().find(x=>out.includes(x));out.splice(prev?out.indexOf(prev)+1:0,0,k)});
  return out;
}
const homeSizeOf=x=>{const o={};(Array.isArray(x.homeHalf)?x.homeHalf:[]).forEach(k=>o[k]='half');(Array.isArray(x.homeFull)?x.homeFull:[]).forEach(k=>o[k]='full');return o};   // saved as two lists (made half width, made full width), which a save replaces whole
const homeSizeSave=size=>({homeHalf:HDEF.filter(k=>size[k]==='half'),homeFull:HDEF.filter(k=>size[k]==='full')});
const homeSizeClean=sz=>{const out={};if(sz&&typeof sz==='object')for(const k of HDEF)if(sz[k]==='half'||sz[k]==='full')out[k]=sz[k];return out};
function homeBasePrefs(){
  const b=S.data.league.get('main')?.homeBase;
  if(b&&Array.isArray(b.homeOrder))return {order:homeOrderOf(b.homeOrder),hide:(Array.isArray(b.homeHide)?b.homeHide:[]).filter(k=>HB[k]),size:homeSizeClean(homeSizeOf(b)),hasBase:true};
  return {order:HDEF.slice(),hide:[],size:{},hasBase:false};
}
function homePersonalRaw(){
  const m=memberOf(S.me.id);
  if(m&&live())return Array.isArray(m.homeOrder)?{order:m.homeOrder,hide:m.homeHide,size:homeSizeOf(m)}:null;
  try{const x=JSON.parse(localStorage.getItem('tbb-home')||'null');
    if(x&&Array.isArray(x.homeOrder)&&(!x.uid||x.uid===(S.me.id||'')))return {order:x.homeOrder,hide:x.homeHide,size:homeSizeOf(x)}}catch{}
  return null;
}
const homeHasPersonal=()=>!!(homeLocal||homePersonalRaw());
const homeSame=(a,b)=>a.order.join(',')===b.order.join(',')&&a.hide.slice().sort().join(',')===b.hide.slice().sort().join(',')&&JSON.stringify(homeSizeSave(a.size))===JSON.stringify(homeSizeSave(b.size));
function homePrefs(){
  if(homeEdit&&adminUI()&&homeDraft)return homeDraft;
  const o=homeLocal||homePersonalRaw();
  if(o)return {order:homeOrderOf(o.order),hide:(Array.isArray(o.hide)?o.hide:[]).filter(k=>HB[k]),size:homeSizeClean(o.size)};
  return homeBasePrefs();
}
const homeWide=(k,size)=>(size[k]||(HB[k].half?'half':'full'))==='full';
async function homeClearPersonal(){
  clearTimeout(homeSaveT);homeLocal=null;
  try{localStorage.removeItem('tbb-home')}catch{}
  const m=memberOf(S.me.id),had=m&&(Array.isArray(m.homeOrder)||(Array.isArray(m.homeHide)&&m.homeHide.length)||(Array.isArray(m.homeHalf)&&m.homeHalf.length)||(Array.isArray(m.homeFull)&&m.homeFull.length));
  if(had&&live()){
    const clr={homeOrder:null,homeHide:[],homeHalf:[],homeFull:[]};
    S.data.members.set(S.me.id,{...m,...clr});ver++;schedule();
    try{await patch('members',S.me.id,clr)}catch(e){console.warn('home layout not cleared on profile',e)}
  }else schedule();
}
function homeSave(order,hide,size=homePrefs().size){
  if(homeEdit&&adminUI()){homeDraft={order,hide,size};schedule();return}
  homeLocal={order,hide,size};
  const data={homeOrder:order,homeHide:hide,...homeSizeSave(size)};
  try{localStorage.setItem('tbb-home',JSON.stringify({uid:S.me.id||'',...data}))}catch{}
  schedule();
  clearTimeout(homeSaveT);
  homeSaveT=setTimeout(async()=>{const m=memberOf(S.me.id);if(!m||!live())return;   // signed-out visitors keep it in this browser only
    S.data.members.set(S.me.id,{...m,...data});ver++;
    try{await patch('members',S.me.id,data)}catch(e){console.warn('home layout not saved to the profile',e)}},700);
}
function homeShown(blk){const {order,hide,size}=homePrefs();return {order,hide,size,items:order.map(k=>[k,blk[k]?blk[k]():'']).filter(([,h])=>h)}}
const GRIP='<svg viewBox="0 0 12 18" width="12" height="18" aria-hidden="true"><g fill="currentColor"><circle cx="3" cy="3" r="1.6"/><circle cx="9" cy="3" r="1.6"/><circle cx="3" cy="9" r="1.6"/><circle cx="9" cy="9" r="1.6"/><circle cx="3" cy="15" r="1.6"/><circle cx="9" cy="15" r="1.6"/></g></svg>';
function homeBlocks(blk){
  const {hide,size,items}=homeShown(blk);homeBlocks.last=items.map(x=>x[0]);
  if(homeEdit){
    const adm=adminUI(),hasPers=homeHasPersonal(),hasBase=homeBasePrefs().hasBase;
    const one=([k,h])=>{const off=hide.includes(k),n=esc(HB[k].n),w=homeWide(k,size);
      return `<div class="hblk ed${w?' w2':''}${off?' off':''}" data-k="${k}">
        <div class="htag"><button type="button" class="hgrip" id="hg-${k}" data-hk="${k}" title="Drag to move" aria-label="Move ${n} (arrow keys move it earlier or later)">${GRIP}</button><b>${n}</b>${off?'<span class="pill">Hidden</span>':''}</div>
        <div class="htools"><span class="hseg" role="group" aria-label="Width of ${n}"><button type="button" class="btn sm" id="hw-${k}-1" data-act="homeWide" data-id="${k}" data-w="half" aria-pressed="${!w}" title="Half width: two fit side by side">Half</button><button type="button" class="btn sm" id="hw-${k}-2" data-act="homeWide" data-id="${k}" data-w="full" aria-pressed="${w}" title="Full width">Full</button></span><button type="button" class="btn sm" id="hh-${k}" data-act="homeHide" data-id="${k}">${off?'Show':'Hide'}</button></div>
        ${off?'<div class="hoff">Hidden from your home page</div>':`<div class="hprev" inert>${h}</div>`}
        <span class="hsz l" data-hk="${k}" title="Drag to make it wider or narrower" aria-hidden="true"></span><span class="hsz r" data-hk="${k}" title="Drag to make it wider or narrower" aria-hidden="true"></span></div>`};
    const bar=adm?`<div class="harr adm"><div><div class="harr-t"><b>Arrange home page</b><span class="pill${!hasPers&&hasBase?' grn':''}">${hasPers?'Personal layout':hasBase?'League baseline':'Default layout'}</span></div><div class="small mute">Drag blocks to move them, resize with Half / Full, or hide them. Save for everyone as the league baseline, or save for yourself only.</div></div><div class="row">${hasPers?`<button type="button" class="btn sm ghost" data-act="homeUseBase" title="Clear your personal layout and follow the league baseline">Use baseline</button>`:''}<button type="button" class="btn sm" data-act="homeReset" title="Reset this draft to the league baseline or site default">Reset</button><button type="button" class="btn sm ghost" data-act="homeDone">Cancel</button><button type="button" class="btn sm" data-act="homeSaveMe">Save for myself</button><button type="button" class="btn sm pri" data-act="homeSaveBase">Save for everyone</button></div></div>`
      :`<div class="harr"><div><b>Arrange your home page</b><div class="small mute">Drag a block to move it. Drag its side edge (or press Half / Full) to change its width: two half-width blocks sit side by side. Only you see this layout.</div></div><div class="row"><button type="button" class="btn sm" data-act="homeReset">Reset</button><button type="button" class="btn sm pri" data-act="homeDone">Done</button></div></div>`;
    return `${bar}
    <div class="hlist edit" id="hList">${items.map(one).join('')}</div>`;
  }
  const vis=items.filter(([k])=>!hide.includes(k)&&!(calWideMQ.matches&&(k==='cal'||k==='todo'||k==='mine')));let col=0;   // wide screens: todo sits left below My team, calendar & upcoming matches sit right
  const out=vis.map(([k,h],i)=>{let w=homeWide(k,size);
    if(!w&&col===0&&!(vis[i+1]&&!homeWide(vis[i+1][0],size)))w=true;   // a half-width block with nothing beside it fills its row
    col=w?0:1-col;return `<div class="hblk${w?' w2':''}" data-k="${k}">${h}</div>`}).join('');
  return `<div class="hlist">${out}</div><p class="harrbtn"><button type="button" class="btn sm ghost" data-act="homeArrange"><svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M6 3v14M6 3 3 6M6 3l3 3M14 17V3m0 14-3-3m3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>Arrange this page</button></p>`;
}
function homeSetShown(keys){   // keys: the blocks on screen in their new order; blocks not on screen right now keep their places
  const {order,hide}=homePrefs(),on=new Set(keys),full=order.slice(),slots=full.map((k,i)=>on.has(k)?i:-1).filter(i=>i>=0);
  slots.forEach((s,j)=>full[s]=keys[j]);homeSave(full,hide);
}
function homeMove(k,d){const a=(homeBlocks.last||[]).slice(),i=a.indexOf(k),j=i+d;if(i<0||j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];homeSetShown(a)}
function homeSetWide(k,full){const {order,hide,size}=homePrefs();if(homeWide(k,size)===full)return;homeSave(order,hide,{...size,[k]:full?'full':'half'})}
const afterRender=f=>requestAnimationFrame(()=>requestAnimationFrame(f));   // runs once the redraw that schedule() queued is on screen
const CAL_ACT={bkLater(){try{localStorage.setItem('tbb-backup-later',String(Date.now()+3*864e5))}catch{}toast('OK, a reminder again in a few days.');schedule()},
  
  async installGo(){if(!installEv)return;const e=installEv;installEv=null;try{await e.prompt();const r=await e.userChoice;if(r&&r.outcome==='accepted')toast('Installed. Look for Tapiola BB on your home screen.')}catch{}schedule()},
  installOff(){try{localStorage.setItem('tbb-install-off','1')}catch{}schedule()},
  
  calDay(d){if(!isDate(d))return;calSt.day=d;calSt.month=d.slice(0,7);schedule();const w=$('#calSide')&&!$('#calSide').hidden?'edge':'blk';afterRender(()=>$(`#cd-${w}-${d}`)?.focus({preventScroll:true}))},
  calJump(d){CAL_ACT.calDay(d)},
  calMove(n,el){const [y,m]=calSt.month.split('-').map(Number),d=new Date(y,m-1+Number(n),1);calSt.month=ymd(d).slice(0,7);schedule();const id=el.id;afterRender(()=>document.getElementById(id)?.focus({preventScroll:true}))},
  calToday(){calSt.day=today();calSt.month=calSt.day.slice(0,7);schedule()},
  async roundCopy(){const txt=roundText();try{await navigator.clipboard.writeText(txt);toast('Round summary copied. Paste it into your group chat.')}catch{openDlg('Round summary',`<p class="small">Copy this text:</p><textarea readonly style="min-height:240px">${esc(txt)}</textarea>`,{submit:''})}},
  calAdd:id=>calAdd(id),calFile:id=>calFile(id),
  async calCopy(){const i=$('#calUrl');if(!i)return;try{await navigator.clipboard.writeText(i.value);toast('Address copied.')}catch{i.select();toast('Press Ctrl+C (or long-press) to copy.')}}};
const HOME_ACT={
  homeArrange(){homeEdit=true;if(adminUI()){const cur=homePrefs();homeDraft={order:cur.order.slice(),hide:cur.hide.slice(),size:{...cur.size}}}schedule();afterRender(()=>{const l=$('#hList'),a=$('.harr'),h=$('header.top');if(!l)return;window.scrollTo({top:Math.max(0,window.scrollY+l.getBoundingClientRect().top-(h?.offsetHeight||60)-(a?.offsetHeight||0)-24),behavior:'smooth'})})},   // first block just under the menu and the arrange bar
  homeDone(){homeEdit=false;homeDraft=null;schedule()},
  async homeReset(){
    if(homeEdit&&adminUI()){
      const base=homeBasePrefs(),cur=homeDraft||homePrefs();
      if(base.hasBase&&!homeSame(cur,base)){homeDraft={order:base.order.slice(),hide:base.hide.slice(),size:{...base.size}};toast('Draft reset to the league baseline.')}
      else{homeDraft={order:HDEF.slice(),hide:[],size:{}};toast('Draft reset to the site default.')}
      schedule();return;
    }
    await homeClearPersonal();
    toast(homeBasePrefs().hasBase?'Home page back to the league baseline.':'Home page back to the standard layout.');
  },
  async homeUseBase(){await homeClearPersonal();homeDraft=null;homeEdit=false;schedule();toast('Now following the league baseline layout.')},
  async homeSaveMe(){
    const d=homeDraft||homePrefs(),data={homeOrder:d.order.slice(),homeHide:d.hide.slice(),...homeSizeSave(d.size)};
    clearTimeout(homeSaveT);homeLocal={order:data.homeOrder.slice(),hide:data.homeHide.slice(),size:{...d.size}};
    try{localStorage.setItem('tbb-home',JSON.stringify({uid:S.me.id||'',...data}))}catch{}
    const m=memberOf(S.me.id);
    if(m&&live()){S.data.members.set(S.me.id,{...m,...data});ver++;try{await patch('members',S.me.id,data)}catch(e){console.warn('home layout not saved to the profile',e)}}
    homeDraft=null;homeEdit=false;schedule();
    toast('Personal home layout saved (only you see this).');
  },
  homeSaveBase(){
    const d0=homeDraft||homePrefs(),d={order:d0.order.slice(),hide:d0.hide.slice(),size:{...d0.size}},hasPers=homeHasPersonal();
    openDlg('Save baseline layout for everyone?',`<p class="small">Everyone who hasn’t arranged their own home page—including signed-out visitors—will see this layout as the default front page.</p>${hasPers?`<div style="margin-top:8px">${chk('Also switch my own home page to this baseline (clears my personal layout)','clearMe',true)}</div>`:''}`,{submit:'Save for everyone',handler:async(g,fd)=>{
      const homeBase={homeOrder:d.order,homeHide:d.hide,...homeSizeSave(d.size),updatedAt:Date.now(),by:S.me.id||''};
      const nextLg={...strip(lg()),homeBase,updatedAt:Date.now()};
      await put('league','main',nextLg);S.data.league.set('main',{...nextLg,id:'main'});ver++;
      if(!hasPers||fd.has('clearMe'))await homeClearPersonal();
      homeDraft=null;homeEdit=false;schedule();
      logEv('Updated the default home page layout','#home');
      toast('Baseline home layout saved for everyone.');
    }});
  },
  homeWide(k,el){const w=el.dataset.w;homeSetWide(k,w==='full');afterRender(()=>$(`#hw-${k}-${w==='full'?2:1}`)?.focus({preventScroll:true}))},
  homeHide(k){const {order,hide}=homePrefs();homeSave(order,hide.includes(k)?hide.filter(x=>x!==k):[...hide,k]);afterRender(()=>$(`#hList [data-act=homeHide][data-id="${k}"]`)?.focus({preventScroll:true}))},
};
/* moving a block: with a mouse it can be picked up anywhere on the block, on a touch screen by its handle (so the page still scrolls).
   It follows the pointer smoothly over a glowing landing slot; neighboring blocks glide cleanly out of the way without jitter. */
const homeCols=l=>getComputedStyle(l).gridTemplateColumns.split(' ').length;
function homeFlip(list,change){   // change the layout, then let every block glide from its old place to its new one
  const kids=[...list.children].filter(k=>k.classList.contains('hblk')),calm=calmMotion(),first=calm?null:kids.map(k=>layRect(k));change();if(calm)return;
  kids.forEach(k=>flipAnims.get(k)?.cancel());
  kids.forEach((k,i)=>{const b=k.getBoundingClientRect(),dx=first[i].left-b.left,dy=first[i].top-b.top;if(Math.abs(dx)<1&&Math.abs(dy)<1)return;
    flipAnims.set(k,k.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:'none'}],{duration:260,easing:'cubic-bezier(.22,1,.36,1)'}))});
}
function homeSlotPlace(D,instant){
  if(!D?.slot||!D.list||!D.el)return;
  const lr=D.list.getBoundingClientRect(),er=layRect(D.el);
  if(instant)D.slot.style.transition='none';
  D.slot.style.width=Math.round(er.width)+'px';
  D.slot.style.height=Math.round(er.height)+'px';
  D.slot.style.transform=`translate(${Math.round(er.left-lr.left)}px,${Math.round(er.top-lr.top)}px)`;
  if(instant){void D.slot.offsetWidth;D.slot.style.transition=''}
}
function homeAutoScrollStep(){
  const D=homeDrag;
  if(!D||D.mode==='size'||!D.moved){if(D)D.raf=0;return}
  const topZone=Math.max(96,(parseInt(getComputedStyle(document.documentElement).getPropertyValue('--toph'))||60)+56);
  const botZone=window.innerHeight-84;
  let dy=0;
  if(D.ey<topZone&&window.scrollY>0)dy=-Math.round(3+11*Math.min(1,(topZone-D.ey)/topZone));
  else if(D.ey>botZone&&window.scrollY+window.innerHeight<document.documentElement.scrollHeight-2)dy=Math.round(3+11*Math.min(1,(D.ey-botZone)/84));
  if(dy){window.scrollBy(0,dy);dragFollow(D);homeSlotPlace(D,false)}
  D.raf=requestAnimationFrame(homeAutoScrollStep);
}
document.addEventListener('pointerdown',e=>{
  if(e.button>0||dragSettling||homeDrag)return;const t=e.target;if(!t.closest)return;
  const list=$('#hList');if(!list||!list.contains(t))return;
  const sz=t.closest('.hsz');
  if(sz){const el=sz.closest('.hblk');e.preventDefault();sz.setPointerCapture?.(e.pointerId);
    homeDrag={mode:'size',el,list,k:el.dataset.k,left:sz.classList.contains('l'),pid:e.pointerId,moved:false};el.classList.add('sizing');return}
  const g=t.closest('.hgrip'),el=t.closest('.hblk.ed');if(!el)return;
  if(!g&&(e.pointerType!=='mouse'||t.closest('button,.htools')))return;
  e.preventDefault();(g||el).setPointerCapture?.(e.pointerId);
  const slot=document.createElement('div');slot.className='hslot';slot.setAttribute('aria-hidden','true');slot.innerHTML='<span>Drop here</span>';
  list.appendChild(slot);
  homeDrag={el,list,slot,it:el,par:list,grid:true,flipMs:290,pid:e.pointerId,x:e.clientX,y:e.clientY,moved:false,lastEl:null,lastAt:0,lastX:0,lastY:0,raf:0,
    onShift(){homeSlotPlace(homeDrag,false)}};
  dragGrab(homeDrag,e);homeSlotPlace(homeDrag,true);
  list.classList.add('is-dragging');el.classList.add('dragging');
});
document.addEventListener('pointermove',e=>{
  const D=homeDrag;if(!D||e.pointerId!==D.pid)return;e.preventDefault();
  if(D.mode==='size'){   // snaps between half and full width as the edge is pulled past about two thirds of the page
    const L=D.list.getBoundingClientRect(),b=D.el.getBoundingClientRect(),span=Math.abs(e.clientX-(D.left?b.right:b.left)),wide=D.el.classList.contains('w2');
    if(homeCols(D.list)<2)return;
    if(wide?span<L.width*.62:span>L.width*.72){D.moved=true;homeFlip(D.list,()=>D.el.classList.toggle('w2'))}
    return;
  }
  if(!D.moved&&Math.abs(e.clientY-D.y)+Math.abs(e.clientX-D.x)>4){
    D.moved=true;D.slot?.classList.add('on');
    if(!D.raf)D.raf=requestAnimationFrame(homeAutoScrollStep);
  }
  const x=e.clientX,y=e.clientY,inside=r=>x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;
  dragFollow(D,e);
  if(D.moved){
    if(inside(layRect(D.el))){D.lastAt=0}
    else if(!D.lastAt||Math.hypot(x-D.lastX,y-D.lastY)>=22){   // spatial deadband: after any swap, keep the grid calm until the pointer intentionally moves away
      const kids=[...D.list.children].filter(r=>r!==D.el&&r.classList.contains('hblk'));let best=null,bd=1e9;
      for(const k of kids){const r=layRect(k),dx=Math.max(r.left-x,0,x-r.right),dy=Math.max(r.top-y,0,y-r.bottom),d=dx*dx+dy*dy;if(d<bd){bd=d;best=k}}
      // Require pointer inside or close (<= 34px) to a target block so moving into an empty gap doesn't yank blocks prematurely
      if(best&&bd<=34*34){
        const r=layRect(best),side=homeCols(D.list)>1&&!best.classList.contains('w2'),before=side?x<r.left+r.width/2:y<r.top+r.height/2;
        const targetRef=(before?best:best.nextElementSibling)||D.slot;
        if(targetRef!==D.el&&D.el.nextElementSibling!==targetRef){
          D.lastAt=Date.now();D.lastX=x;D.lastY=y;
          dragShift(D,targetRef);
        }
      }
    }
  }
  dragFollow(D);
},{passive:false});
const homeDragEnd=e=>{
  const D=homeDrag;if(!D||(e&&e.pointerId!==D.pid))return;homeDrag=null;
  if(D.raf){cancelAnimationFrame(D.raf);D.raf=0}
  if(D.moved)dragEndedAt=Date.now();
  if(D.mode==='size'){D.el.classList.remove('sizing');if(D.moved)homeSetWide(D.k,D.el.classList.contains('w2'));else schedule();return}
  D.slot?.classList.remove('on');
  const keys=[...D.list.children].filter(x=>x.classList.contains('hblk')).map(x=>x.dataset.k);
  dragLand(D,()=>{D.slot?.remove();D.list?.classList.remove('is-dragging');if(D.moved&&keys.join()!==(homeBlocks.last||[]).join())homeSetShown(keys);else schedule()});
};
try{new ResizeObserver(([e])=>document.documentElement.style.setProperty('--toph',Math.round(e.target.getBoundingClientRect().height)+'px')).observe(document.querySelector('header.top'))}catch{}   // keeps the arrange bar just under the menu
document.addEventListener('click',e=>{const a=e.target.closest?.('a[data-goto]');if(a)render.goto=a.dataset.goto},true);   // a link that should land on a box further down the page
document.addEventListener('pointerup',homeDragEnd);document.addEventListener('pointercancel',homeDragEnd);
document.addEventListener('keydown',e=>{
  const g=e.target.closest?.('.hgrip');if(!g||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();
  const k=g.dataset.hk;homeMove(k,e.key==='ArrowUp'||e.key==='ArrowLeft'?-1:1);afterRender(()=>$(`.hgrip[data-hk="${k}"]`)?.focus({preventScroll:true}));
});

