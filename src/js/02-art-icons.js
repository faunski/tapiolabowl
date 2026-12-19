/* ---------- artwork: original SVG drawn for this site ---------- */
const WXT=[{k:'heat',n:'Sweltering Heat',lo:2,hi:2},{k:'sunny',n:'Very Sunny',lo:3,hi:3},{k:'perfect',n:'Perfect Conditions',lo:4,hi:10},{k:'rain',n:'Pouring Rain',lo:11,hi:11},{k:'blizzard',n:'Blizzard',lo:12,hi:12}];
const wxLbl=w=>`${w.lo===w.hi?w.lo:`${w.lo}–${w.hi}`}: ${w.n}`;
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
  [1,'Treacherous Trapdoor','Any player entering a Trapdoor square rolls D6; on 1, they fall through (Crowd-surf Injury roll; ball bounces from Trapdoor) for the game.'],
  [2,'Friends with the Ref','Whenever you Argue the Call, treat a roll of 5 or 6 as “Well, when you put it like that…” for the game.'],
  [3,'Stiletto','1 random non-Star player on your team playing this game gains Stab for the game.'],
  [4,'Iron Man','Select 1 non-Star player on your team playing this game: +1 AV (max 11+) for the game.'],
  [5,'Knuckle Dusters','Select 1 non-Star player on your team playing this game: gains Mighty Blow for the game.'],
  [6,'Bad Habits','D3 random opposing non-Star players playing this game gain Loner (2+) for the game.'],
  [7,'Greasy Cleats','1 random opposing non-Star player playing this game suffers −1 MA (min 1) for the game.'],
  [8,'Blessing of Nuffle','1 random non-Star player on your team playing this game gains Pro for the game.'],
  [9,'Moles Under the Pitch','Opposition players suffer −1 to Rush rolls for the game.'],
  [10,'Perfect Passing','Completions by your team earn 2 SPP (instead of 1) for the game.'],
  [11,'Dazzling Catching','Catching the ball from a Pass Action earns your catching player 1 SPP for the game.'],
  [12,'Fan Interaction','Casualties caused by pushing an opponent into the Crowd earn 2 SPP for the game.'],
  [13,'Fouling Frenzy','Casualties caused by your Foul Actions earn 2 SPP for the game.'],
  [14,'Throw a Rock','Once per game, at the start of any of your Turns before activating a player, pick 1 random opposing player on the pitch and roll D6: on 4+, they are Knocked Down.'],
  [15,'Under Scrutiny','Any opposing player performing a Foul Action is automatically Sent-off if they break armour (even without doubles) for the game.'],
  [16,'Intensive Training','1 random non-Star player on your team playing this game gains 1 Primary skill of your choice for the game.'],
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
let _crestSeq=0;
function crest(t,sz=40){
  if(t&&t.logo&&LOGO_RE.test(t.logo))return logoImg(t,sz);
  if(t&&t.crestDesign)return logoSVG(t,t.crestDesign,sz);
  const c1=col(t?.c1,'#556b5d'),c2=col(t?.c2,'#f2f6f0'),nm=String(t?.name||'?');
  const ini=nm.split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase()||'?';
  let h=0;for(const ch of String(t?.id||nm))h=(h*31+ch.charCodeAt(0))>>>0;
  const lum=x=>{const n=parseInt(x.slice(1),16);return ((n>>16)*299+((n>>8)&255)*587+(n&255)*114)/1000};
  const pat=['<path d="M24 0H48V55H24z" fill="C2"/>','<path d="M4 20 24 33 44 20v6L24 39 4 26z" fill="C2"/>','<path d="M4 9 44 9 44 17 4 17z" fill="C2"/>','<path d="M0 24h48v4H0zM22 0h4v55h-4z" fill="C2"/>'][h%4].replace(/C2/g,c2);
  const ink=lum(c1)>150?'#16201a':'#ffffff';
  const id='cl'+(++_crestSeq);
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
const _star=(cx,cy,R,r,n=5)=>{let p='';for(let i=0;i<n*2;i++){const a=-Math.PI/2+i*Math.PI/n,rr=i%2?r:R;p+=(i?'L':'M')+(cx+rr*Math.cos(a)).toFixed(1)+' '+(cy+rr*Math.sin(a)).toFixed(1)}return p+'Z'};
const _ball=(()=>{const pt=t=>[50+36*t,50-22.5*Math.pow(1-t*t,.84)],nm=t=>{const a=pt(t-1e-3),b=pt(t+1e-3),dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);return[dy/L,-dx/L]};const sp=(t,sg)=>{const [x,y]=pt(t),[nx,ny]=nm(t);return[x+nx*9,sg<0?100-(y+ny*9):y+ny*9]};const smp=(a,b,n,sg)=>Array.from({length:n+1},(_,i)=>{const [x,y]=pt(a+(b-a)*i/n);return[x,sg<0?100-y:y]});const s1=-.44,s2=.44,hw=.088,pts=[[4,50],...smp(-.94,s1-hw,6,1),sp(s1,1),...smp(s1+hw,s2-hw,10,1),sp(s2,1),...smp(s2+hw,.94,6,1),[96,50],...smp(.94,s2+hw,6,-1),sp(s2,-1),...smp(s2-hw,s1+hw,10,-1),sp(s1,-1),...smp(s1-hw,-.94,6,-1)];return 'M'+pts.map(([x,y])=>`${x.toFixed(1)} ${y.toFixed(1)}`).join('L')+'Z'})();
const _axe='<path d="M46.5 14L50 9L53.5 14V21C62 21 70 17 77 12C82 23 81 37 73 48C65 42 59 38 53.5 39V85L57 88.5V93H43V88.5L46.5 85V34L38 29.5L46.5 25Z"/>';
const _axeL='<path d="M72 19.5C75.5 27 75 35.5 70 42" stroke-width="2.8"/><path d="M47 36h6" stroke-width="2.4"/>';
const _chaos=(()=>{let p='';for(let i=0;i<8;i++){const a=i*Math.PI/4,c=Math.cos(a),s=Math.sin(a),px=-s,py=c,L=i%2?43:47,W=i%2?3.4:4,H=i%2?12.5:14.5,HW=i%2?9:10.4;const x0=50+13*c,y0=50+13*s,xb=50+(L-H)*c,yb=50+(L-H)*s,xt=50+L*c,yt=50+L*s;p+=`M${(x0+W*px).toFixed(1)} ${(y0+W*py).toFixed(1)}L${(xb+W*px).toFixed(1)} ${(yb+W*py).toFixed(1)}L${(xb+HW*px).toFixed(1)} ${(yb+HW*py).toFixed(1)}L${xt.toFixed(1)} ${yt.toFixed(1)}L${(xb-HW*px).toFixed(1)} ${(yb-HW*py).toFixed(1)}L${(xb-W*px).toFixed(1)} ${(yb-W*py).toFixed(1)}L${(x0-W*px).toFixed(1)} ${(y0-W*py).toFixed(1)}Z`}return p})();
// Icons on a 100x100 grid centered at (50,50): f = main silhouette, l = crisp cut-out details, f2 = secondary top highlights.
const LOGO_ICONS={
  none:{n:'None'},
  initials:{n:'Initials'},
  skull:{n:'Skull',f:'<path d="M50 8C25 8 12 22 12 43c0 12 5 20 13 25l3 14c1 5 5 8 10 8h24c5 0 9-3 10-8l3-14c8-5 13-13 13-25C88 22 75 8 50 8Z"/>',l:'<g stroke="none"><path d="M22 40c2-7 10-9 18-5l4 4c1 4-1 9-6 11-7 2-17-1-16-10ZM78 40c-2-7-10-9-18-5l-4 4c-1 4 1 9 6 11 7 2 17-1 16-10ZM50 51l-6.5 14h4.5l2-4.5 2 4.5h4.5ZM36 74h4.2v16H36ZM44.4 74h4.2v16h-4.2ZM51.4 74h4.2v16h-4.2ZM59.8 74H64v16h-4.2Z"/></g>'},
  ball:{n:'Spiked ball',f:`<g transform="rotate(-38 50 50)"><path d="${_ball}"/></g>`,l:'<g transform="rotate(-38 50 50)" fill="none" stroke-linecap="round"><path d="M30.1 37.3Q35.1 50 30.1 62.7M69.9 37.3Q64.9 50 69.9 62.7" stroke-width="3.6"/><path d="M35.5 50H64.5M40.2 43.2v13.6M46.7 42.5v15M53.3 42.5v15M59.8 43.2v13.6" stroke-width="3.8"/></g>'},
  axes:{n:'Crossed axes',f:`<g transform="translate(100 0) scale(-1 1) rotate(40 50 54)">${_axe}</g><g transform="rotate(40 50 54)">${_axe}</g>`,l:`<g fill="none" stroke-linecap="round"><g transform="translate(100 0) scale(-1 1) rotate(40 50 54)">${_axeL}</g><g transform="rotate(40 50 54)">${_axeL}<path d="M45.3 50.6v6.8M54.7 50.6v6.8" stroke-width="2.6"/></g></g>`,f2:'<g transform="rotate(40 50 54)"><path d="M46.5 47.5h7v13h-7Z"/></g>'},
  hammer:{n:'War hammer',f:'<path d="M50 5l6 11h18l12 7v22l-12 7H56.5v32l4.5 3v6H39v-6l4.5-3V52H26l-12-7V23l12-7h18Z"/>',l:'<g stroke="none"><path d="M24 19h4v30h-4ZM72 19h4v30h-4ZM50 24l8 10-8 10-8-10Z"/></g><path d="M44 61l12-3M44 70l12-3M44 79l12-3" fill="none" stroke-width="2.6"/>'},
  sword:{n:'Sword',f:'<path d="M50 5l10 15-2 41h19l6-5v9l-7 6H55v13l7 6-12 6-12-6 7-6V71H24l-7-6v-9l6 5h19l-2-41Z"/>',l:'<g stroke="none"><path d="M48.2 18h3.6v42h-3.6ZM50 61.5l5.5 4.5-5.5 4.5-5.5-4.5Z"/></g><path d="M45.5 75h9M45.5 80h9" fill="none" stroke-width="2.2"/>'},
  crown:{n:'Crown',f:'<path d="M16 74L9 35l19 16L50 18l22 33 19-16-7 39ZM16 78h68v12H16Z"/><circle cx="9" cy="30" r="4.5"/><circle cx="50" cy="12" r="5.2"/><circle cx="91" cy="30" r="4.5"/>',l:'<g stroke="none"><path d="M50 43l6 9-6 9-6-9Z"/><circle cx="30" cy="84" r="3.4"/><circle cx="50" cy="84" r="3.8"/><circle cx="70" cy="84" r="3.4"/></g>'},
  helm:{n:'Horned helm',f:'<path d="M24 44C12 40 5 28 8 10c4 13 11 20 20 22 5-7 13-11 22-11s17 4 22 11c9-2 16-9 20-22 3 18-4 30-16 34v29c0 6-6 13-16 17h-5V69h-10v21h-5c-10-4-16-11-16-17Z"/>',l:'<g stroke="none"><path d="M29 49l17 4v8H29ZM71 49l-17 4v8h17ZM48.2 23h3.6v24h-3.6Z"/></g><path d="M25 32c2 5 2 10 0 14M75 32c-2 5-2 10 0 14" fill="none" stroke-width="2.8" stroke-linecap="round"/>'},
  star:{n:'Star',f:`<path d="${_star(50,53,46,18.2,5)}"/>`},
  bolt:{n:'Lightning',f:'<path d="M58 5L16 55h27L33 95l51-55H56Z"/>'},
  flame:{n:'Flame',f:'<path d="M51 6c4 17 29 27 29 52 0 20-13 35-30 35S20 78 20 58c0-13 6-24 14-32 0 10 4 16 9 19-4-16 1-29 8-39Z"/>',l:'<path d="M50 86c-9 0-15-7-15-16 0-9 5-16 12-23 0 7 3 11 7 12-1-6 1-11 4-15 5 8 7 15 7 24 0 10-6 18-15 18Z" stroke="none"/>'},
  tower:{n:'Tower',f:'<path d="M18 11h14v11h11V11h14v11h11V11h14v25l-7 7 3 38h6v10H16V81h6l3-38-7-7Z"/>',l:'<g stroke="none"><path d="M25 36h50v3.5H25ZM45.5 47h9v14h-9ZM39 91V72a11 11 0 0 1 22 0v19Z"/></g>'},
  moon:{n:'Moon',f:'<path d="M64 10A41 41 0 1 0 88 73A32 32 0 0 1 64 10Z"/>'},
  eye:{n:'Eye',f:'<path d="M5 50C20 24 36 17 50 17s30 7 45 33C80 76 64 83 50 83S20 76 5 50Z"/>',l:'<circle cx="50" cy="50" r="21" stroke="none"/>',f2:'<path d="M50 31c6 8 6 30 0 38-6-8-6-30 0-38Z"/>'},
  anvil:{n:'Anvil',f:'<path d="M4 35C13 28 24 26 36 26V21H95V35C87 38 78 40 72 44C69 52 70 61 77 67L85 71V82H63C61 75 56 72 50 72S39 75 37 82H17V71L25 67C32 61 33 52 30 46C20 44 10 41 4 35Z"/>'},
  tree:{n:'Tree',f:'<path d="M50 6L26 36.5c8-3 16-4.5 24-4.5s16 1.5 24 4.5ZM32.5 41L15 61c11.5-4 23-6 35-6s23.5 2 35 6L67.5 41c-5.8-2-11.5-3-17.5-3s-11.7 1-17.5 3ZM25.5 65L8 84c14-4 28-6 42-6s28 2 42 6L74.5 65c-8-2-16-3-24.5-3s-16.5 1-24.5 3ZM43 82h14l2.5 12h-19Z"/>'},
  mushroom:{n:'Mushroom',f:'<path d="M10 56C10 28 28 11 50 11s40 17 40 45c-6 3-14 4-25 4l3 21c1 6-6 11-18 11s-19-5-18-11l3-21c-11 0-19-1-25-4Z"/>',l:'<g stroke="none"><ellipse cx="28" cy="40" rx="6.5" ry="5.5" transform="rotate(-20 28 40)"/><circle cx="51" cy="24" r="6"/><ellipse cx="72" cy="40" rx="6.5" ry="5.5" transform="rotate(20 72 40)"/><circle cx="48" cy="42" r="4.5"/><path d="M22 53.5c18 2.5 38 2.5 56 0v3.5c-18 2.5-38 2.5-56 0Z"/></g>'},
  fang:{n:'Claws',f:'<path d="M17 8C34 29 42 57 36 92C32 63 21 40 5 24Q13 18 17 8ZM45 8C62 29 70 57 64 92C60 63 49 40 33 24Q41 18 45 8ZM73 8C90 29 98 57 92 92C88 63 77 40 61 24Q69 18 73 8Z"/>'},
  cross:{n:'Iron cross',f:'<path d="M32 8h36C61 24 58 34 58 42c8 0 18-3 34-10v36C76 61 66 58 58 58c0 8 3 18 10 34H32c7-16 10-26 10-34-8 0-18 3-34 10V32c16 7 26 10 34 10 0-8-3-18-10-34Z"/>'},
  wings:{n:'Wings',f:'<path d="M47 62C43 40 30 22 4 17c5 11 14 17 29 20H9c6 10 15 15 27 17H16c6 9 14 13 24 14H25c6 8 14 10 22 8ZM53 62C57 40 70 22 96 17c-5 11-14 17-29 20h24c-6 10-15 15-27 17h20c-6 9-14 13-24 14h15c-6 8-14 10-22 8Z"/>'},
  rat:{n:'Rat',f:'<path d="M50 18c-7 0-13 2-18 6C24 14 10 14 6 25c-3 10 2 21 13 26l-5 6 12 5 16 17h16l16-17 12-5-5-6c11-5 16-16 13-26-4-11-18-11-26-1-5-4-11-6-18-6ZM41.5 82.5H48v11.5l-6.5-4.5ZM52 82.5h6.5v7L52 94Z"/>',l:'<g stroke="none"><path d="M13 28c4-5 11-3 16 6-8 4-16 1-16-6ZM87 28c-4-5-11-3-16 6 8 4 16 1 16-6ZM29 44l17 7-4 7-14-6ZM71 44l-17 7 4 7 14-6ZM43.5 64.5h13l-6.5 8.5Z"/></g>'},
  fist:{n:'Iron fist',f:'<path d="M17.5 29a6.75 6.75 0 0 1 13.5 0v14.5H17.5ZM34.5 22a6.75 6.75 0 0 1 13.5 0v21.5H34.5ZM51.5 23a6.75 6.75 0 0 1 13.5 0v20.5H51.5ZM68.5 28a6.75 6.75 0 0 1 13.5 0v26c0 13-7 21-19 24H33c-10-3-15.5-10-15.5-20v-7h35.5c4 0 7-3 7-7v-.5h8.5ZM17.5 47.5h34.5a6 6 0 0 1 0 12H23.5a6 6 0 0 1-6-6ZM30 82.5h40V93H30Z"/>'},
  anchor:{n:'Anchor',f:'<path d="M50 7a11.5 11.5 0 1 0 0 23a11.5 11.5 0 1 0 0-23ZM45.5 27h9v55h-9ZM26 32h48v7.5H26ZM10 56l14-7 1 11c5 11 13 17 25 17s20-6 25-17l1-11 14 7-5 20C78 88 65 94 50 95 35 94 22 88 15 76Z"/>',l:'<circle cx="50" cy="18.5" r="5.2" stroke="none"/>'},
  paw:{n:'Beast paw',f:'<path d="M50 52C34 52 21 63 21 76c0 9 7 15 16 15 5 0 9-2.5 13-2.5S58 91 63 91c9 0 16-6 16-15 0-13-13-24-29-24ZM7.1 33.3Q4.7 26.2 4.2 19.6Q9.4 23.7 13.9 29.7Q10.5 29.7 7.1 33.3ZM31.6 17.2Q31.4 9.4 33.1 2.7Q36.9 8.4 39.4 15.8Q35.5 14.7 31.6 17.2ZM60.6 15.8Q63.1 8.4 66.9 2.7Q68.6 9.4 68.4 17.2Q64.5 14.7 60.6 15.8ZM86.1 29.7Q90.6 23.7 95.8 19.6Q95.3 26.2 92.9 33.3Q89.5 29.7 86.1 29.7Z"/><ellipse cx="17" cy="46.5" rx="7.6" ry="10.8" transform="rotate(-24 17 46.5)"/><ellipse cx="38" cy="33" rx="8" ry="11.5" transform="rotate(-9 38 33)"/><ellipse cx="62" cy="33" rx="8" ry="11.5" transform="rotate(9 62 33)"/><ellipse cx="83" cy="46.5" rx="7.6" ry="10.8" transform="rotate(24 83 46.5)"/>'},
  trident:{n:'Trident',f:'<path d="M50 5l11 21-6-2v35c9-1 15-7 15-17V29l-6 2 10-19 10 19-6-2v13c0 16-11 27-23 28v17l-5 8-5-8V70c-12-1-23-12-23-28V29l-6 2 10-19 10 19-6-2v13c0 10 6 16 15 17V24l-6 2Z"/>'},
  chaos:{n:'Chaos star',f:`<path d="${_chaos}"/><circle cx="50" cy="50" r="16.5"/>`,l:'<circle cx="50" cy="50" r="8.2" stroke="none"/>'},
  chalice:{n:'Chalice',f:'<path d="M18 10h64c0 24-10 42-26 47v9l7 5-7 5v7h19v9H25v-9h19v-7l-7-5 7-5v-9C28 52 18 34 18 10Z"/>',l:'<g stroke="none"><path d="M25 18h50v4H25ZM50 28l6 9-6 9-6-9Z"/></g>'},
  boar:{n:'War boar',f:'<path d="M50 11l7 8 7-5 3 9c7-4 15-7 22-6-3 10-7 17-12 22l3 14c7-2 12-9 13-20 5 15 1 32-12 40-6 4-13 5-19 4-4 6-9 9-12 9s-8-3-12-9c-6 1-13 0-19-4C6 65 2 48 7 33c1 11 6 18 13 20l3-14c-5-5-9-12-12-22 7-1 15 2 22 6l3-9 7 5Z"/>',l:'<g stroke="none"><path d="M28 43l16 6-3 6-14-5ZM72 43l-16 6 3 6 14-5ZM38 66c0-5 5-8 12-8s12 3 12 8v6c0 5-5 9-12 9s-12-4-12-9Z"/></g><path d="M22 52c4 10 10 17 16 19M78 52c-4 10-10 17-16 19" fill="none" stroke-width="3.4" stroke-linecap="round"/>',f2:'<ellipse cx="45" cy="68" rx="2.6" ry="3.6" transform="rotate(-12 45 68)"/><ellipse cx="55" cy="68" rx="2.6" ry="3.6" transform="rotate(12 55 68)"/>'},
  dragon:{n:'Dragon',f:'<path d="M16 91c1-10 4-19 9-27l-9-4 12-11-9-6 14-8C24 27 16 20 8 18c13-4 27-1 37 8-3-7-8-13-16-17 14-1 26 5 33 16 8-2 17-1 24 4l7-4-2 10c2 2 2 5-1 7l-10 4-4-6-4 6-12-1 2 7 18 4 5 7c-12 5-25 3-34-4-5 8-5 18 1 29l6 6H16ZM63 46l16-2-5 4 7 3-18-1Z"/>',l:'<g stroke="none"><path d="M51 28l14 3-5 7-10-4Z"/></g><path d="M26 83c2-14 7-26 16-35M34 84c1-11 5-21 12-28" fill="none" stroke-width="2.8" stroke-linecap="round"/>'},
  lion:{n:'Lion',f:'<path d="M50 6l9 10 14-5 4 14 14 4-6 14 9 12-11 10 2 15-14 4-8 11-13-7-13 7-8-11-14-4 2-15L6 55l9-12-6-14 14-4 4-14 14 5Z"/>',l:'<g stroke="none"><path d="M31 44l14 4-3 6-12-4ZM69 44l-14 4 3 6 12-4ZM43 56h14l-7 8.5ZM41 72c4 3.5 14 3.5 18 0l-3 7H44Z"/></g><path d="M26 36c3-9 12-14 24-14s21 5 24 14M25 56c1 12 8 22 25 26 17-4 24-14 25-26M50 63v8" fill="none" stroke-width="2.8" stroke-linecap="round"/>'},
  wolf:{n:'Wolf',f:'<path d="M50 22c-6 0-12 2-17 5L22 7l-4 27-11 8 8 11-7 10 15 6 4 11 14 3 9 10 9-10 14-3 4-11 15-6-7-10 8-11-11-8-4-27-11 20c-5-3-11-5-17-5Z"/>',l:'<g stroke="none"><path d="M25 19l8 12-7 3ZM75 19l-8 12 7 3ZM27 45l17 6-3 6-15-5ZM73 45l-17 6 3 6 15-5ZM42 66h16l-8 9Z"/></g><path d="M34 36l16 9 16-9M34 78c5 3 11 4 16 4s11-1 16-4M50 74v8" fill="none" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>'},
  bull:{n:'Bull',f:'<path d="M15 9C5 25 8 42 22 49l-12 2c3 7 9 11 16 10l9 20h30l9-20c7 1 13-3 16-10l-12-2c14-7 17-24 7-40-3 15-10 24-22 25-8-3-18-3-26 0C25 33 18 24 15 9Z"/><path d="M50 72a12.5 12.5 0 1 0 0 25a12.5 12.5 0 1 0 0-25Z"/>',l:'<g stroke="none"><path d="M32 49l13 5-3 6-11-4ZM68 49l-13 5 3 6 11-4ZM41 67a3.2 3.2 0 1 0 0 6.4a3.2 3.2 0 1 0 0-6.4ZM59 67a3.2 3.2 0 1 0 0 6.4a3.2 3.2 0 1 0 0-6.4Z"/><circle cx="50" cy="84.5" r="7"/></g><path d="M39 78c3 2 7 3 11 3s8-1 11-3" fill="none" stroke-width="2.4"/>',f2:'<path d="M40 75h20v5.5H40Z"/>'},
  eagle:{n:'Eagle',f:'<path d="M18 86c4-9 8-18 10-27l-15-2 15-10-13-4 17-10-9-4c14-12 29-14 44-9 7 2 11 6 13 11 11 2 17 10 17 22-4-6-9-9-16-8l-11 1 13 8-4 6c-8 1-16-1-22-5 1 11-1 22-6 31H18Z"/>',l:'<g stroke="none"><path d="M46 31l16 1-4 6-13-2.5Z"/></g><path d="M67 28c-2 6-2 12 0 17" fill="none" stroke-width="3" stroke-linecap="round"/>'},
  stag:{n:'Stag',f:'<path d="M56.7 50.6L62 40.7L72.2 30.7L84 23.3L91.8 14.8L90.2 13.2L82 20.7L69.8 27.3L58 37.3L51.3 47.4ZM48.7 47.4L42 37.3L30.2 27.3L18 20.7L9.8 13.2L8.2 14.8L16 23.3L27.8 30.7L38 40.7L43.3 50.6ZM65.2 35.8L63.5 23.7L58.8 12.7L57.2 13.3L60.5 24.3L60.8 36.2ZM39.2 36.2L39.5 24.3L42.8 13.3L41.2 12.7L36.5 23.7L34.8 35.8ZM75.1 28.2L75.5 17L73.9 7.9L72.1 8.1L72.5 17L70.9 27.8ZM29.1 27.8L27.5 17L27.9 8.1L26.1 7.9L24.5 17L24.9 28.2ZM81.5 24.8L88.8 26.4L95 25.9L95 24.1L89.2 23.6L82.5 21.2ZM17.5 21.2L10.8 23.6L5 24.1L5 25.9L11.2 26.4L18.5 24.8ZM50 46c-5 0-9 2-12 6l-15-4c3 8 9 12 16 12l2 22 9 11 9-11 2-22c7 0 13-4 16-12l-15 4c-3-4-7-6-12-6Z"/>',l:'<g stroke="none"><path d="M40 65l7 2.5-2 4.5-6-2.5ZM60 65l-7 2.5 2 4.5 6-2.5ZM46.5 82h7l-3.5 5.5Z"/></g><path d="M50 54v22" fill="none" stroke-width="2.4" stroke-linecap="round"/>'},
  bat:{n:'Bat',f:'<path d="M50 36l-4-14-5 12c-9-8-22-12-37-7 4 14 9 25 14 34 6-6 13-6 19 0 4-5 8-5 10 1l3 14 3-14c2-6 6-6 10-1 6-6 13-6 19 0 5-9 10-20 14-34-15-5-28-1-37 7l-5-12Z"/>',l:'<g stroke="none"><path d="M44 42l4 2-1 3.5-3-2ZM56 42l-4 2 1 3.5 3-2Z"/></g><path d="M29 33c-3 8-5 16-6 23M71 33c3 8 5 16 6 23" fill="none" stroke-width="2.4" stroke-linecap="round"/>'},
  spider:{n:'Spider',f:'<path d="M44.5 32.9L26.4 20.8L18 6.5L16 7.5L23.6 23.2L41.5 37.1ZM58.5 37.1L76.4 23.2L84 7.5L82 6.5L73.6 20.8L55.5 32.9ZM41.8 38.5L18.5 31.9L6.2 45.2L7.8 46.8L19.5 36.1L40.2 43.5ZM59.8 43.5L80.5 36.1L92.2 46.8L93.8 45.2L81.5 31.9L58.2 38.5ZM40.2 44.5L15.6 53.5L9 73.6L11 74.4L18.4 56.5L41.8 49.5ZM58.2 49.5L81.6 56.5L89 74.4L91 73.6L84.4 53.5L59.8 44.5ZM41.2 51.2L22.3 71.1L19.9 89.8L22.1 90.2L25.7 72.9L44.8 54.8ZM55.2 54.8L74.3 72.9L77.9 90.2L80.1 89.8L77.7 71.1L58.8 51.2ZM50 23l-4-5-2 7c-4 2-7 6-7 12 0 5 2 9 6 11-7 4-11 13-11 23 0 13 8 22 18 22s18-9 18-22c0-10-4-19-11-23 4-2 6-6 6-11 0-6-3-10-7-12l-2-7Z"/>',l:'<path d="M50 56l7 11-7 11-7-11Z" stroke="none"/>'},
  serpent:{n:'Serpent',f:'<path d="M44 13c11-5 25-4 38 6l-7 7-16-2 1 5 15 6-5 7c-9 2-18 1-25-2-6-2-9 1-9 6 0 6 8 9 20 12 16 4 26 10 26 21 0 11-11 16-30 16-16 0-30-4-42-12l13-2c9 4 19 6 31 6 12 0 17-2 17-6 0-5-7-8-19-11-16-4-27-10-27-22 0-11 7-19 18-22-4-4-6-7-7-10h8ZM72 28l16-4-6 4 9 3-19 0Z"/>',l:'<g stroke="none"><path d="M51 16l10 2-3 4-7-2Z"/></g><path d="M32 46c2 5 9 9 21 12M28 80c9 3 21 4 34 3" fill="none" stroke-width="2.6" stroke-linecap="round"/>'},
  fleur:{n:'Fleur-de-lis',f:'<path d="M50 6C39 20 38 38 45 58h10C62 38 61 20 50 6ZM43 58C38 35 16 28 11 44c-3 9 5 18 14 14-6-2-6-11 2-12 6-1 11 4 13 12ZM57 58c5-23 27-30 32-14 3 9-5 18-14 14 6-2 6-11-2-12-6-1-11 4-13 12ZM25 60h50v9H25ZM44 69h12l-6 25ZM38 69c-1 9-5 14-12 17 9 1 16-4 19-12ZM62 69c1 9 5 14 12 17-9 1-16-4-19-12Z"/>'},
  bomb:{n:'Bomb',f:`<path d="M57.3 33.2L61 25.7L66.8 21.4L73.4 21.3L77.9 23.9L80.1 20.1L74.6 16.7L65.2 16.6L57 22.3L52.7 30.8Z"/><path d="M50.7 36.6L55.2 29.6L72.2 45.5L65.6 50.5A28.5 28.5 0 1 1 50.7 36.6Z"/><path d="${_star(81,23,13.5,4.5,6)}"/>`,l:'<path d="M23.5 58a17.5 17.5 0 0 1 14.5-14" fill="none" stroke-width="4.6" stroke-linecap="round"/><path d="M52 35.1L67 49" fill="none" stroke-width="2.6" stroke-linecap="round"/>'},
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
  let D=logoNorm(t,t.crestDesign||{c1:t.c1,c2:t.c2}),up=t.logo&&LOGO_RE.test(t.logo)?t.logo:'',mode=up?'upload':'design',busy=false;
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
    if(busy)bad('Still preparing the picture — wait a moment.');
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
  dform.file.addEventListener('change',async()=>{const f=dform.file.files[0];if(!f)return;busy=true;dmsg('<p class="small">Preparing the picture…</p>');
    try{up=await shrinkImage(f);dmsg('');prev()}catch(e){up='';dmsg(`<p class="err">${esc(e.message)}</p>`);prev()}finally{busy=false}});
  prev();
}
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
const tl=(id,sz=22,fit=false)=>{const t=T(id);return t?`<a class="tlink" href="#team-${esc(id)}"${fit?` title="${esc(t.name)}"`:''}>${crest(t,sz)}<span>${fit?tDisp(t.name):esc(t.name)}</span></a>`:'<span class="mute">Deleted team</span>'};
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
/* the match type written small at the bottom left of match banners and rows (League – Round 3, Friendly, Playoff – Final, Team list one-off); it replaces the type in the middle line */
const mkText=m=>{if(m.kind==='lists')return 'Team list one-off';const k=kindOf(m);if(k==='league')return 'League'+(m.round?' – Round '+m.round:'');if(k==='playoff')return 'Playoff'+(m.roundLabel?' – '+m.roundLabel:'');return 'Friendly'};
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
  const mw=played?mWinner(m):null,hw=mw===m.home,aw=mw===m.away;
  const num=(v,win,lose)=>v===null?'<span class="fxs none" aria-hidden="true"></span>':`<span class="fxs${lv?' lv':win?' w':lose?' l':''}">${v}</span>`;
  const team=(id,home)=>T(id)?`<a class="fxt" href="#team-${esc(id)}" title="${esc(T(id).name)}">${home?'':crest(T(id),32)}<span class="fxn">${tDisp(T(id).name)}${rt(id)}</span>${home?crest(T(id),32):''}</a>`:'<span class="mute">Deleted team</span>';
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
let standFull=false,standView='table';
function playoffCutFor(d){
  const cfgCut=int0(d.c?.playoffCut);
  if(cfgCut>0)return cfgCut;
  const bs=[...S.data.brackets.values()].filter(b=>d.view?b.archived===d.view:!b.archived);
  if(!bs.length)return 0;
  const maxSeeds=Math.max(0,...bs.map(b=>(b.seeds||[]).length));
  if(maxSeeds<2)return 0;
  if(d.groups.length>1)return maxSeeds%d.groups.length===0?maxSeeds/d.groups.length:0;
  return maxSeeds;
}
function groupedStandings(d,compact){
  const cut=compact?0:playoffCutFor(d);
  if(!compact&&standView==='matrix'&&d.table.length>=2){
    if(d.groups.length===1)return standCrossTable(d.groups[0].rows,d,cut);
    return d.groups.map(g=>`<h3 style="margin:18px 0 8px">${esc(g.name)}</h3>${standCrossTable(g.rows,d,cut)}`).join('');
  }
  if(d.groups.length===1)return standingsTable(d.groups[0].rows,compact,cut);
  return d.groups.map(g=>`<h3 style="margin:${compact?'12px':'18px'} 0 8px">${esc(g.name)}</h3>${standingsTable(g.rows,compact,cut)}`).join('');
}
function standingsTable(rows,compact,cut=0){
  if(!rows.length)return `<div class="empty">No teams yet.${writer()?' Add the first one on the Teams tab.':''}</div>`;
  const hasCut=!compact&&cut>0&&cut<rows.length;
  const leg=(compact?'P Played · W-D-L Win-Draw-Loss · TD± Touchdown diff · CAS± Casualty diff · Pts Points':'P Played · W-D-L Win-Draw-Loss · TD+/− Touchdowns for/against · CAS+/− Casualties for/against · Pts Points')+(hasCut?` · Gold line = top ${cut} playoff cut`:'');
  return `<div class="scroll"><table class="stand-tbl${standFull?' stand-full':''}"><thead><tr><th class="n">#</th><th>Team</th><th class="n">P</th><th class="n">W</th><th class="n">D</th><th class="n">L</th>${compact?'':'<th class="n st-ex">TD+</th><th class="n st-ex">TD−</th>'}<th class="n">TD±</th>${compact?'':'<th class="n st-ex">CAS+</th><th class="n st-ex">CAS−</th>'}<th class="n st-ex">CAS±</th><th class="n st-pts">Pts</th>${compact?'':'<th class="st-ex">Form</th>'}</tr></thead><tbody>${rows.map((x,i)=>{const mine=S.me.id&&T(x.id)?.ownerId===S.me.id,cls=[mine?'mine':'',hasCut&&i===cut-1?'po-cut':''].filter(Boolean).join(' ');return `<tr${cls?` class="${cls}"`:''}><td class="n">${rankCell(i,x.p>0)}</td><td>${tl(x.id,22,true)}${compact?'':`<div class="tiny mute">${esc(T(x.id)?.race||'')}${T(x.id)?.coach?' · '+esc(T(x.id).coach):''}</div>`}</td><td class="n">${x.p}</td><td class="n">${x.w}</td><td class="n">${x.d}</td><td class="n">${x.l}</td>${compact?'':`<td class="n st-ex">${x.tf}</td><td class="n st-ex">${x.ta}</td>`}<td class="n">${sign(x.tf-x.ta)}</td>${compact?'':`<td class="n st-ex">${x.cf}</td><td class="n st-ex">${x.ca}</td>`}<td class="n st-ex">${sign(x.cf-x.ca)}</td><td class="n st-pts"><b>${x.pts}</b>${!compact&&x.bonus?`<div class="tiny mute">incl. ${sign(x.bonus)} bonus</div>`:''}</td>${compact?'':`<td class="st-ex"><span class="fcell">${formChips(x.form)}${streakTag(x.form)}</span></td>`}</tr>`}).join('')}</tbody></table></div><p class="legend">${leg}</p>`;
}
function standCrossTable(rows,d,cut=0){
  if(!rows.length)return '<div class="empty">No teams yet.</div>';
  const ids=new Set(rows.map(r=>r.id)),lms=d.ms.filter(m=>kindOf(m)==='league'&&ids.has(m.home)&&ids.has(m.away));
  const hasCut=cut>0&&cut<rows.length;
  const cell=(a,b)=>{
    if(a===b)return '<td class="n h2h-self" aria-hidden="true">—</td>';
    const ms=lms.filter(m=>(m.home===a&&m.away===b)||(m.home===b&&m.away===a)).sort(cmpM);
    if(!ms.length)return '<td class="n h2h-empty mute tiny">·</td>';
    const chips=ms.map(m=>{
      if(m.status!=='played'){
        const lbl=m.round?`R${int0(m.round)}`:m.date?fmtDay(m.date):'vs';
        return `<a class="h2h-c up" href="#match-${esc(m.id)}" title="Scheduled: ${esc(tname(a))} vs ${esc(tname(b))}${m.date?' · '+esc(fmtDate(m.date)):''}">${esc(lbl)}</a>`;
      }
      const isH=m.home===a,my=isH?int0(m.hs):int0(m.as),op=isH?int0(m.as):int0(m.hs),res=mRes(m)[isH?0:1];
      return `<a class="h2h-c r${res}" href="#match-${esc(m.id)}" title="${esc(tname(a))} ${my}–${op} ${esc(tname(b))}${m.date?' · '+esc(fmtDate(m.date)):''}">${my}–${op}</a>`;
    }).join('');
    return `<td class="n h2h-td"><div class="h2h-chips">${chips}</div></td>`;
  };
  return `<div class="scroll"><table class="stand-tbl h2h-mat"><thead><tr><th class="n">#</th><th>Team</th><th class="n">W-D-L</th><th class="n st-pts">Pts</th>${rows.map((r,j)=>`<th class="n h2h-col" title="${j+1}. ${esc(tname(r.id))}">${crest(T(r.id),18)}<span class="tiny">${j+1}</span></th>`).join('')}</tr></thead><tbody>${rows.map((x,i)=>{
    const mine=S.me.id&&T(x.id)?.ownerId===S.me.id,cls=[mine?'mine':'',hasCut&&i===cut-1?'po-cut':''].filter(Boolean).join(' ');
    return `<tr${cls?` class="${cls}"`:''}><td class="n">${rankCell(i,x.p>0)}</td><td>${tl(x.id,20,true)}</td><td class="n tiny" style="white-space:nowrap">${x.w}-${x.d}-${x.l}</td><td class="n st-pts"><b>${x.pts}</b></td>${rows.map(y=>cell(x.id,y.id)).join('')}</tr>`;
  }).join('')}</tbody></table></div><p class="legend">Row team’s score listed first (green = win, gold = draw, red = loss; R# = scheduled round)${hasCut?` · Gold line = top ${cut} playoff cut`:''}.</p>`;
}
function standingsText(){
  const d=derive(),c=d.c,cut=playoffCutFor(d),seasonLbl=d.view||c.season||'';
  const lines=[`${c.name||'Blood Bowl League'}${seasonLbl?' — '+seasonLbl:''} Standings`];
  for(const g of d.groups){
    if(d.groups.length>1)lines.push('',`[${g.name}]`);
    g.rows.forEach((x,i)=>{
      const td=sign(x.tf-x.ta),cas=sign(x.cf-x.ca);
      lines.push(`${i+1}. ${tname(x.id)} — ${x.pts} pts (${x.w}-${x.d}-${x.l}, TD ${td}, CAS ${cas})`);
      if(cut>0&&cut<g.rows.length&&i===cut-1)lines.push(`--- Top ${cut} playoff cut ---`);
    });
  }
  return lines.join('\n');
}
function seasonPs(games,c){
  const out={};
  const get=id=>out[id]||(out[id]={gp:0,td:0,cas:0,cp:0,int:0,ttm:0,land:0,mvp:0,spp:0});
  for(const m of games){
    for(const [pid,s] of Object.entries(m.stats||{})){
      const p=P(pid),brute=!!(p&&T(p.teamId)?.brutes),x=get(pid);x.gp++;
      for(const k of STATKEYS)x[k]+=int0(s[k]);
      x.spp+=int0(s.td)*(brute?c.spp.bruteTd:c.spp.td)+int0(s.cas)*(brute?c.spp.bruteCas:c.spp.cas)+int0(s.cp)*c.spp.cp+int0(s.int)*c.spp.int+int0(s.ttm)*c.spp.ttm+int0(s.land)*c.spp.land+int0(s.mvp)*c.spp.mvp;
    }
  }
  return out;
}
function leaders(key,n,allTime=false){
  const d=derive();
  const src=(!allTime&&(d.view||d.allPlayed.length>d.played.length))?seasonPs(d.played,d.c):d.ps;
  return Object.entries(src).filter(([id,x])=>P(id)&&x[key]>0).map(([id,x])=>({id,v:x[key]})).sort((a,b)=>b.v-a.v||String(P(a.id).name).localeCompare(String(P(b.id).name))).slice(0,n);
}
const LMETA={spp:['star','gold-top',''],td:['ball','pitch-top','pitch-i'],cas:['skull','blood','blood-i'],cp:['pass','','pitch-i'],int:['int','',''],mvp:['star','gold-top',''],gp:['whistle','','']};
function leaderList(key,title,n,allTime=false){
  const L=leaders(key,n,allTime),[ik,cc,ic]=LMETA[key]||['star','',''];
  return `<div class="card lcol${cc?' '+cc:''}"><h3 style="margin-bottom:8px">${hico(ik,esc(title),ic)}</h3>${L.length?`<table><tbody>${L.map((x,i)=>{const p=P(x.id);return `<tr><td class="n" style="width:42px">${rankCell(i,true)}</td><td>${plink(x.id)}${pDead(p)?' <span class="pill red">Dead</span>':''}<div class="tiny mute">${T(p.teamId)?`<a class="tl2 ltm" href="#team-${esc(p.teamId)}">${crest(T(p.teamId),16)}${esc(tname(p.teamId))}</a>`:`<span class="tl2">${esc(tname(p.teamId))}</span>`}</div></td><td class="n"><b>${x.v}</b></td></tr>`}).join('')}</tbody></table>`:'<p class="mute small">No stats yet.</p>'}</div>`;
}

/* ---------- home page layout: every coach can put the home blocks in their own order and hide the ones they don't want.
   Saved on their coach profile (members/<uid>.homeOrder / homeHide, so it follows them to other devices) and in this browser. ---------- */
const HOME_BLOCKS=[['todo','Available actions & info',1],['mine','Your upcoming matches',1],['latest','Latest result'],['news','League news'],['notice','Notice board'],['round','Round summary'],['stats','League numbers'],['standings','Standings',1],['fixtures','Coming up & latest results',1],['cal','Match calendar',1],['leaders','Leaders'],['changes','Recent changes']];
function getTheme(){try{const v=localStorage.getItem('tbb-theme')||'';return v==='light'||v==='auto'?v:'dark'}catch{return 'dark'}}   // dark unless this browser chose light or the device's setting
function applyTheme(v){const r=document.documentElement;if(v==='light'||v==='dark')r.dataset.theme=v;else delete r.dataset.theme;
  const lt=v==='light'||(v==='auto'&&!matchMedia('(prefers-color-scheme: dark)').matches);document.getElementById('themeColor')?.setAttribute('content',lt?'#e6e0d4':'#0e0f12')}
function setTheme(v){const t=v==='light'||v==='dark'?v:'auto';try{if(t==='dark')localStorage.removeItem('tbb-theme');else localStorage.setItem('tbb-theme',t)}catch{}applyTheme(t);toast(t==='auto'?'Appearance: match device.':`Appearance: ${t} mode.`)}
applyTheme(getTheme());
try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(getTheme()==='auto')applyTheme('auto')})}catch{}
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
  standView(_,el){const v=el?.dataset?.v==='matrix'?'matrix':'table';if(standView!==v){standView=v;schedule()}},
  async standCopy(){const txt=standingsText();try{await navigator.clipboard.writeText(txt);toast('Standings copied. Paste into your group chat.')}catch{openDlg('League standings',`<p class="small">Copy this text:</p><textarea readonly style="min-height:240px">${esc(txt)}</textarea>`,{submit:''})}},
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
// During auto-scroll the list moves even when the pointer stays still.
// Compare movement relative to the list, including drags past the first/last card.
function homeDropTarget(D){
  const box=D.list.getBoundingClientRect(),x=D.ex,y=Math.max(box.top,Math.min(box.bottom,D.ey));
  const inside=r=>x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;
  if(inside(layRect(D.el))){D.lastAt=0;return}
  if(D.lastAt&&Math.hypot(x-D.lastX,y-box.top-D.lastY)<22)return;
  const kids=[...D.list.children].filter(r=>r!==D.el&&r.classList.contains('hblk'));
  let best=null,bd=Infinity;
  for(const k of kids){
    const r=layRect(k),dx=Math.max(r.left-x,0,x-r.right),dy=Math.max(r.top-y,0,y-r.bottom),d=dx*dx+dy*dy;
    if(d<bd){bd=d;best=k}
  }
  if(!best||bd>34*34)return;
  const r=layRect(best),side=homeCols(D.list)>1&&!best.classList.contains('w2');
  const before=side?x<r.left+r.width/2:y<r.top+r.height/2;
  const targetRef=(before?best:best.nextElementSibling)||D.slot;
  if(targetRef===D.el||D.el.nextElementSibling===targetRef)return;
  D.lastAt=Date.now();D.lastX=x;D.lastY=y-box.top;
  dragShift(D,targetRef);
}
function homeAutoScrollStep(){
  const D=homeDrag;
  if(!D||D.mode==='size'||!D.moved){if(D)D.raf=0;return}
  const topZone=Math.max(96,(parseInt(getComputedStyle(document.documentElement).getPropertyValue('--toph'))||60)+56);
  const botZone=window.innerHeight-84;
  let dy=0;
  if(D.ey<topZone&&window.scrollY>0)dy=-Math.round(3+11*Math.min(1,(topZone-D.ey)/topZone));
  else if(D.ey>botZone&&window.scrollY+window.innerHeight<document.documentElement.scrollHeight-2)dy=Math.round(3+11*Math.min(1,(D.ey-botZone)/84));
  if(dy){
    const y=window.scrollY;
    window.scrollBy({top:dy,behavior:'instant'});
    if(window.scrollY!==y){homeDropTarget(D);dragFollow(D);homeSlotPlace(D,false)}
  }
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
  dragFollow(D,e);
  if(D.moved)homeDropTarget(D);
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
document.addEventListener('click',e=>{if(e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;const a=e.target.closest?.('a[data-goto]');if(a)render.goto=a.dataset.goto},true);   // a link that should land on a box further down the page
document.addEventListener('pointerup',homeDragEnd);document.addEventListener('pointercancel',homeDragEnd);
document.addEventListener('keydown',e=>{
  const g=e.target.closest?.('.hgrip');if(!g||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();
  const k=g.dataset.hk;homeMove(k,e.key==='ArrowUp'||e.key==='ArrowLeft'?-1:1);afterRender(()=>$(`.hgrip[data-hk="${k}"]`)?.focus({preventScroll:true}));
});

