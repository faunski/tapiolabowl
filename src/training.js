/* ---------- Training ground (#training): a small top-down pitch for teaching the rules.
   Drag players around (or select one and use the arrow keys), tick skills on them, and the board shows
   tackle zones, the roll needed to dodge into each square, block dice with assists (and Guard), or a pass:
   its range, the roll to throw and to catch, and who could intercept.
   The rule numbers are all in TR_RULES below. Skill effects follow the BB2025 skill texts on bbtc.pl (checked December 2026).
   Not checked against the Third Season rulebook (marked "unchecked" on the page): the range ruler's band lengths, measured
   here centre to centre, and the interception modifier, which is the Second Season one.
   Everything lives in this file; index.html only routes #training here and adds the tab. The board is kept on this device
   (localStorage 'tbb-training'), never in the league database. ---------- */
const TR_W=15,TR_H=11,TR_C=40;   // board squares (wide x tall) and the drawing size of one square
const TR_RULES={
  intercept:-3,   // to the interceptor's Agility Test against an accurate pass
  // pass ranges: PASS_CHART / passBand() in data.js
  ruler:.5,       // half the range ruler's width, in squares
};
const TR_SK=[   // the skills you can tick, in groups; each is used by the calculations below
  ['Blocking',['Guard','Defensive','Horns']],
  ['Dodging',['Dodge','Tackle','Stunty','Two Heads','Break Tackle','Prehensile Tail']],
  ['Passing and catching',['Pass','Accurate','Nerves of Steel','Cloud Burster','Catch','Diving Catch','Extra Arms','Very Long Legs','Disturbing Presence']],
];
const TR_SIDE={h:{n:'Reds',c:'#c8312b'},a:{n:'Blues',c:'#2457c5'}};
const TR_TINT={h:['#f3bdb6','#ea958b','#df6f63'],a:['#bcd3f7','#93b6f0','#6d99e8']};   // tackle zones: 1, 2, 3+
const TR_MODES=[['tz','Tackle zones'],['dodge','Dodging'],['block','Blocking'],['pass','Passing']];
const trP=(id,team,x,y,o={})=>({id,team,x,y,st:3,ag:3,pa:4,down:false,sk:[],...o});
const TR_SCEN={
  tz:{n:'Tackle zones and marking',mode:'tz',sel:'',pl:[trP('h1','h',4,5),trP('h2','h',6,2),trP('h3','h',7,7),trP('a1','a',5,4),trP('a2','a',10,4),trP('a3','a',8,8,{down:true})]},
  dodge:{n:'Dodging out of a tackle zone',mode:'dodge',sel:'h1',pl:[trP('h1','h',6,5,{sk:['Dodge']}),trP('a1','a',7,5),trP('a2','a',6,4,{sk:['Tackle']}),trP('a3','a',8,6),trP('h2','h',3,7)]},
  block:{n:'Assists and Guard',mode:'block',sel:'h1',tgt:'a1',pl:[trP('h1','h',6,5),trP('a1','a',7,5),trP('h2','h',8,4),trP('h3','h',8,6,{sk:['Guard']}),trP('a2','a',9,6),trP('a3','a',9,3),trP('a4','a',6,6),trP('h4','h',5,7)]},
  pass:{n:'Passing and interceptions',mode:'pass',sel:'h1',sq:[9,5],pl:[trP('h1','h',3,5,{ag:3,pa:3,sk:['Pass']}),trP('h2','h',9,5,{ag:2,sk:['Catch']}),trP('a1','a',6,5),trP('a2','a',7,3,{ag:2}),trP('a3','a',10,6),trP('a4','a',4,6)]},
  empty:{n:'Empty pitch',mode:'tz',sel:'',pl:[]},
};
let trS=null,trDrag=null;
function trLoad(){if(trS)return trS;try{const o=JSON.parse(localStorage.getItem('tbb-training')||'null');if(o&&Array.isArray(o.pl)){trS=o;return trS}}catch{}trSet('tz');return trS}
function trSave(){try{localStorage.setItem('tbb-training',JSON.stringify(trS))}catch{}}
function trSet(k){const s=TR_SCEN[k]||TR_SCEN.tz;trS={scen:k,mode:s.mode,sel:s.sel||'',ed:s.sel||'',tgt:s.tgt||'',sq:s.sq||null,blitz:false,pl:JSON.parse(JSON.stringify(s.pl))};trSave()}
/* ---- board geometry ---- */
const trAt=(x,y)=>trS.pl.find(p=>p.x===x&&p.y===y);
const trIn=(x,y)=>x>=0&&y>=0&&x<TR_W&&y<TR_H;
const trAdj=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y))===1;
const trUp=p=>!p.down;
const trHas=(p,s)=>(p.sk||[]).includes(s);
const trName=p=>`${TR_SIDE[p.team].n.slice(0,-1)} ${p.id.slice(1)}`;
const trOpp=t=>t==='h'?'a':'h';
const trMarkers=(sq,team,except)=>trS.pl.filter(o=>o.team!==team&&trUp(o)&&o!==except&&trAdj(o,sq));   // standing opponents of `team` whose tackle zone covers the square
const trNear3=(p,team,skill)=>trS.pl.filter(o=>o.team!==team&&trHas(o,skill)&&Math.max(Math.abs(o.x-p.x),Math.abs(o.y-p.y))<=3).length;
const trNeed=(target,mods)=>{const n=target-mods;return {n,roll:Math.min(6,Math.max(2,n)),p:Math.min(5,Math.max(1,7-n))/6}};   // a 1 always fails, a 6 always succeeds
const trPct=(p,rr)=>Math.round(100*(rr?1-(1-p)*(1-p):p))+'%';
const trRoll=(t,rr)=>`<b>${t.roll}+</b> <span class="mute">(${trPct(t.p)}${rr?`, ${trPct(t.p,true)} with the re-roll`:''})</span>`;
const trMod=m=>(m>0?'+':m<0?'−':'±')+Math.abs(m);
const trSkLink=s=>{const v=skInfo(s);return v?`<a class="skl" href="#skill-${esc(v.k)}">${esc(s)}</a>`:esc(s)};
function trBand(dx,dy){const c=passBand(dx,dy);return PASS_BANDS[c]?[c,PASS_BANDS[c].n,PASS_BANDS[c].m]:null}   // [letter, name, modifier] or null
function trUnderRuler(a,b,p){   // is any part of square p under the range ruler laid from a to b (a strip TR_RULES.ruler wide on each side of the line)?
  const dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy);if(!L)return false;
  const t=((p.x-a.x)*dx+(p.y-a.y)*dy)/(L*L);if(t<=0||t>=1)return false;
  const dist=Math.abs((p.x-a.x)*dy-(p.y-a.y)*dx)/L,reach=TR_RULES.ruler+.5*(Math.abs(dx)+Math.abs(dy))/L;
  return dist<reach-1e-9;
}
/* ---- the calculations ---- */
function trDodge(p,x,y){   // leaving p's square for (x,y)
  const from=trMarkers(p,p.team,null);if(!from.length)return {free:true};
  const into=trMarkers({x,y},p.team,null),mods=[];
  if(into.length&&!trHas(p,'Stunty'))mods.push([-into.length,`${into.length} opposing tackle zone${into.length===1?'':'s'} on the square you move into`]);
  else if(into.length)mods.push([0,`${trSkLink('Stunty')}: no penalty for the ${into.length} tackle zone${into.length===1?'':'s'} there`]);
  if(trHas(p,'Two Heads'))mods.push([1,trSkLink('Two Heads')]);
  if(trHas(p,'Break Tackle')){const b=p.st>=5?3:p.st===4?2:1;mods.push([b,`${trSkLink('Break Tackle')} (once per turn, ST ${p.st})`])}
  if(from.some(o=>trHas(o,'Prehensile Tail')))mods.push([-1,`${trSkLink('Prehensile Tail')} on a player you're leaving`]);
  const tk=from.filter(o=>trHas(o,'Tackle')),rr=trHas(p,'Dodge')&&!tk.length;
  return {mods,t:trNeed(p.ag,mods.reduce((s,m)=>s+m[0],0)),rr,tackle:trHas(p,'Dodge')&&tk.length?tk:null};
}
function trAssists(att,def){
  const help=(side,vs,main)=>trS.pl.filter(q=>q.team===side.team&&q!==side&&trUp(q)&&trAdj(q,main)).map(q=>{
    const other=trMarkers(q,q.team,main===def?def:att);   // marked by anyone besides the player being blocked / the blocker
    const defen=main===def&&other.some(o=>trHas(o,'Defensive'));   // Defensive (blocker's opponents, during the blocker's turn) switches Guard off
    const guard=trHas(q,'Guard')&&!defen;
    return {q,ok:!other.length||guard,other,guard,defen}});
  return {off:help(att,def,def),def:help(def,att,att)};
}
function trBlock(att,def){
  const A=trAssists(att,def),oa=A.off.filter(x=>x.ok).length,da=A.def.filter(x=>x.ok).length,horns=trS.blitz&&trHas(att,'Horns')?1:0;
  const sa=att.st+horns+oa,sd=def.st+da;
  const dice=sa===sd?1:sa>sd?(sa>2*sd?3:2):(sd>2*sa?3:2),who=sa===sd?'':sa>sd?'att':'def';
  return {A,oa,da,horns,sa,sd,dice,who};
}
const trDist=d=>d[1]?`${d[0]} squares one way, ${d[1]} the other`:`${d[0]} square${d[0]===1?'':'s'} in a straight line`;
function trPass(th,sq){
  const dx=Math.abs(sq[0]-th.x),dy=Math.abs(sq[1]-th.y),d=[Math.max(dx,dy),Math.min(dx,dy)],band=trBand(dx,dy),mods=[];
  if(!band)return {d,band:null};
  mods.push([band[2],band[1]]);
  const mk=trMarkers(th,th.team,null);
  if(mk.length)mods.push(trHas(th,'Nerves of Steel')?[0,`${trSkLink('Nerves of Steel')}: no penalty for being marked`]:[-mk.length,`marked by ${mk.length} opposing player${mk.length===1?'':'s'}`]);
  if(trHas(th,'Accurate')&&band[2]>=-1)mods.push([1,trSkLink('Accurate')]);
  const dp=trNear3(th,th.team,'Disturbing Presence');if(dp)mods.push([-dp,`${dp} opposing ${trSkLink('Disturbing Presence')} within 3 squares`]);
  const t=th.pa?trNeed(th.pa,mods.reduce((s,m)=>s+m[0],0)):null;
  const c=trAt(sq[0],sq[1]);let catcher=null;
  if(c&&c!==th){const cm=[],ck=trMarkers(c,c.team,null);
    if(ck.length)cm.push(trHas(c,'Nerves of Steel')?[0,`${trSkLink('Nerves of Steel')}: no penalty for being marked`]:[-ck.length,`marked by ${ck.length} opposing player${ck.length===1?'':'s'}`]);
    if(trHas(c,'Extra Arms'))cm.push([1,trSkLink('Extra Arms')]);
    if(trHas(c,'Diving Catch'))cm.push([1,`${trSkLink('Diving Catch')} (in the target square)`]);
    const cdp=trNear3(c,c.team,'Disturbing Presence');if(cdp)cm.push([-cdp,`${cdp} opposing ${trSkLink('Disturbing Presence')} within 3 squares`]);
    catcher={p:c,down:!trUp(c),mods:cm,t:trNeed(c.ag,cm.reduce((s,m)=>s+m[0],0)),rr:trHas(c,'Catch')}}
  const cloud=trHas(th,'Cloud Burster');
  const ints=trS.pl.filter(o=>o.team!==th.team&&trUp(o)&&!(o.x===sq[0]&&o.y===sq[1])&&trUnderRuler(th,{x:sq[0],y:sq[1]},o)).map(o=>{
    const im=[[TR_RULES.intercept,'intercepting (unchecked)']],ok=trMarkers(o,o.team,null);
    if(ok.length)im.push([-ok.length,`marked by ${ok.length} player${ok.length===1?'':'s'}`]);
    if(trHas(o,'Extra Arms'))im.push([1,trSkLink('Extra Arms')]);if(trHas(o,'Very Long Legs'))im.push([2,trSkLink('Very Long Legs')]);if(trHas(o,'Stunty'))im.push([-1,trSkLink('Stunty')]);
    const odp=trNear3(o,o.team,'Disturbing Presence');if(odp)im.push([-odp,`${odp} ${trSkLink('Disturbing Presence')} within 3 squares`]);
    return {p:o,mods:im,t:trNeed(o.ag,im.reduce((s,m)=>s+m[0],0)),blocked:cloud&&!trHas(o,'Very Long Legs')}});
  return {d,band,mods,t,rr:trHas(th,'Pass'),catcher,ints};
}
/* ---- drawing ---- */
const trNarrow=()=>matchMedia('(max-width:620px)').matches;   // phones: the board stands upright, so the squares stay big enough to drag
const trXY=(x,y)=>trNarrow()?[y,x]:[x,y];
function trBoard(){
  const nar=trNarrow(),W=(nar?TR_H:TR_W)*TR_C,H=(nar?TR_W:TR_H)*TR_C,C=TR_C,sel=trS.pl.find(p=>p.id===trS.sel),tgt=trS.pl.find(p=>p.id===trS.tgt);
  const cells=[],marks=[],over=[];
  const tz={h:{},a:{}};for(const p of trS.pl)if(trUp(p))for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if((dx||dy)&&trIn(p.x+dx,p.y+dy)){const k=(p.x+dx)+','+(p.y+dy);tz[p.team][k]=(tz[p.team][k]||0)+1}
  let dodge=null;if(trS.mode==='dodge'&&sel&&trUp(sel)){dodge={};for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){const x=sel.x+dx,y=sel.y+dy;if((dx||dy)&&trIn(x,y)&&!trAt(x,y))dodge[x+','+y]=trDodge(sel,x,y)}}
  for(let y=0;y<TR_H;y++)for(let x=0;x<TR_W;x++){const [X,Y]=trXY(x,y),k=x+','+y;let fill='';
    if(trS.mode==='tz'){const h=tz.h[k]||0,a=tz.a[k]||0;if(h&&a)fill=`url(#trBoth)`;else if(h)fill=TR_TINT.h[Math.min(h,3)-1];else if(a)fill=TR_TINT.a[Math.min(a,3)-1]}
    cells.push(`<rect class="trc" data-x="${x}" data-y="${y}" x="${X*C}" y="${Y*C}" width="${C}" height="${C}"${fill?` style="fill:${fill}"`:''}/>`);
    if(trS.mode==='tz'&&(tz.h[k]||tz.a[k])&&!trAt(x,y)){const h=tz.h[k]||0,a=tz.a[k]||0;marks.push(`<text class="trn" x="${X*C+C/2}" y="${Y*C+C/2+5}">${h&&a?`${h}·${a}`:h||a}</text>`)}
    if(dodge&&dodge[k]){const d=dodge[k];marks.push(`<rect class="trdg${d.free?' free':d.t.roll>=5?' hard':d.t.roll>=4?' mid':''}${trS.sq&&trS.sq[0]===x&&trS.sq[1]===y?' on':''}" x="${X*C+3}" y="${Y*C+3}" width="${C-6}" height="${C-6}" rx="6"/><text class="trdn" x="${X*C+C/2}" y="${Y*C+C/2+5}">${d.free?'–':d.t.roll+'+'}</text>`)}}
  if(trS.mode==='pass'&&sel){const [sx,sy]=trXY(sel.x,sel.y);
    for(let y=0;y<TR_H;y++)for(let x=0;x<TR_W;x++){const b=trBand(x-sel.x,y-sel.y);if(!b)continue;const [X,Y]=trXY(x,y);
      over.push(`<rect class="trband ${b[0]}" x="${X*C+1}" y="${Y*C+1}" width="${C-2}" height="${C-2}"><title>${esc(b[1])}</title></rect><text class="trbl" x="${X*C+4}" y="${Y*C+12}">${b[0]}</text>`)}
    if(trS.sq){const [tx,ty]=trXY(trS.sq[0],trS.sq[1]),R=trPass(sel,trS.sq);
      for(const i of R.ints||[]){const [ix,iy]=trXY(i.p.x,i.p.y);over.push(`<rect class="trint" x="${ix*C+2}" y="${iy*C+2}" width="${C-4}" height="${C-4}" rx="8"/>`)}
      over.push(`<line class="trline${R.band?'':' far'}" x1="${sx*C+C/2}" y1="${sy*C+C/2}" x2="${tx*C+C/2}" y2="${ty*C+C/2}"/><rect class="trsq" x="${tx*C+4}" y="${ty*C+4}" width="${C-8}" height="${C-8}" rx="4"/>`)}}
  if(trS.mode==='block'&&sel&&tgt&&trAdj(sel,tgt)&&sel.team!==tgt.team){const R=trBlock(sel,tgt),ln=(a,b,cl)=>{const [ax,ay]=trXY(a.x,a.y),[bx,by]=trXY(b.x,b.y);return `<line class="${cl}" x1="${ax*C+C/2}" y1="${ay*C+C/2}" x2="${bx*C+C/2}" y2="${by*C+C/2}"/>`};
    over.push(ln(sel,tgt,'trblk'));for(const x of R.A.off)over.push(ln(x.q,tgt,x.ok?'trast':'trast no'));for(const x of R.A.def)over.push(ln(x.q,sel,x.ok?'trast d':'trast d no'))}
  const pls=trS.pl.map(p=>{const [X,Y]=trXY(p.x,p.y),cx=X*C+C/2,cy=Y*C+C/2,mk=trUp(p)&&trMarkers(p,p.team,null).length,sk=(p.sk||[]);
    const lab=`${trName(p)}, ST ${p.st}, AG ${p.ag}+, PA ${p.pa?p.pa+'+':'–'}${p.down?', prone (no tackle zone)':''}${mk?', marked':''}${sk.length?', '+sk.join(', '):''}`;
    return `<g class="trpl${p.down?' down':''}${p.id===trS.sel?' sel':p.id===trS.ed?' ed':''}${p.id===trS.tgt&&trS.mode==='block'?' tgt':''}" data-pid="${esc(p.id)}" tabindex="0" role="button" aria-label="${esc(lab)}" transform="translate(${cx} ${cy})"><title>${esc(lab)}</title>
      ${mk?`<circle class="trmk" r="18.5"/>`:''}<circle class="trb" r="15" style="fill:${TR_SIDE[p.team].c}"/><text class="trt" y="5">${esc(p.id.slice(1))}</text>${sk.length?`<circle class="trsk" cx="11" cy="-11" r="5.5"/><text class="trskn" x="11" y="-8">${sk.length}</text>`:''}${p.down?'<path class="trdown" d="M-11 -11L11 11"/>':''}</g>`}).join('');
  return `<svg class="trboard" id="trBoard" viewBox="0 0 ${W} ${H}" role="group" aria-label="Training pitch, ${TR_W} by ${TR_H} squares"><defs><pattern id="trBoth" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#a9c6f4"/><rect width="4" height="8" fill="#eca79e"/></pattern></defs>
    <rect class="trpitch" width="${W}" height="${H}"/>${cells.join('')}${marks.join('')}${over.join('')}${pls}</svg>`;
}
function trExplain(){
  const sel=trS.pl.find(p=>p.id===trS.sel),tgt=trS.pl.find(p=>p.id===trS.tgt),m=trS.mode,li=a=>a.length?`<ul class="trmods">${a.map(([v,t])=>`<li><b>${trMod(v)}</b> ${t}</li>`).join('')}</ul>`:'';
  if(m==='tz'){const mk=trS.pl.filter(p=>trUp(p)&&trMarkers(p,p.team,null).length);
    return `<p>Every <b>standing</b> player has a <b>tackle zone</b>: the 8 squares around them. A player inside an opponent's tackle zone is <b>marked</b> (shown with a yellow ring). A player who is lying down (prone or stunned) has no tackle zone.</p>
    <p>Shaded squares are in a tackle zone, red for the Reds, blue for the Blues, striped for both. The number says how many tackle zones cover the square (“2·1” means 2 Red and 1 Blue). Tackle zones matter for dodging out of a square, for blocking assists, and for passing and catching.</p>
    <p class="small"><b>Marked now:</b> ${mk.length?mk.map(p=>`${esc(trName(p))} (by ${trMarkers(p,p.team,null).map(o=>esc(trName(o))).join(', ')})`).join(' · '):'nobody'}.</p>`}
  if(m==='dodge'){if(!sel)return '<p>Tap a player, and the squares around them show the roll needed to <b>dodge</b> there.</p>';
    if(!trUp(sel))return `<p>${esc(trName(sel))} is lying down and can't dodge. Untick “Prone” to stand them up.</p>`;
    if(!trMarkers(sel,sel.team,null).length)return `<p><b>${esc(trName(sel))} isn't marked</b>, so they can move to any free square without dodging (shown with “–”). Drag an opponent next to them to see dodging.</p>`;
    const sq=trS.sq&&trAdj(sel,{x:trS.sq[0],y:trS.sq[1]})&&!trAt(trS.sq[0],trS.sq[1])?trS.sq:null,d=sq?trDodge(sel,sq[0],sq[1]):null;
    return `<p><b>${esc(trName(sel))} is marked</b>, so leaving this square is a <b>dodge</b>: an Agility test (AG ${sel.ag}+) with <b>−1 for every opposing tackle zone on the square they move into</b>. The tackle zones they leave don't count. Each free square around them shows the roll needed; tap one for the details. (Tap ${esc(trName(sel))} twice to pick someone else.)</p>
    ${d?`<div class="trres"><p>Dodging to the selected square needs ${trRoll(d.t,d.rr)}.</p>${li(d.mods)}${d.rr?`<p class="small">${trSkLink('Dodge')} lets them re-roll a failed dodge once per turn.</p>`:''}${d.tackle?`<p class="small">${trSkLink('Tackle')} on ${d.tackle.map(o=>esc(trName(o))).join(', ')} switches their ${trSkLink('Dodge')} re-roll off.</p>`:''}</div>`:''}
    <p class="small mute">A natural 1 always fails and a natural 6 always succeeds. Failing means falling over in the new square: a turnover.</p>`}
  if(m==='block'){if(!sel)return '<p>Tap the player who blocks, then a standing opponent next to them.</p>';
    if(!tgt||!trAdj(sel,tgt)||tgt.team===sel.team||!trUp(tgt))return `<p>${esc(trName(sel))} blocks. Now tap a <b>standing opponent next to them</b>. (Tap ${esc(trName(sel))} twice to pick another blocker.)</p>`;
    const R=trBlock(sel,tgt),who=R.who==='att'?`${esc(trName(sel))}'s coach chooses the result`:R.who==='def'?`<b>${esc(trName(tgt))}'s coach</b> chooses the result`:'';
    const row=(x)=>`<li class="${x.ok?'':'no'}"><b>${x.ok?'+1':'✗'}</b> ${esc(trName(x.q))}: ${x.ok?(x.other.length?`marked by ${x.other.map(o=>esc(trName(o))).join(', ')}, but has ${trSkLink('Guard')}`:'not marked by anyone else'):(x.defen?`${trSkLink('Guard')} switched off by ${trSkLink('Defensive')} on ${x.other.filter(o=>trHas(o,'Defensive')).map(o=>esc(trName(o))).join(', ')}`:`marked by ${x.other.map(o=>esc(trName(o))).join(', ')}, so can't help`)}</li>`;
    return `<div class="trres"><p class="trbig"><b>${R.dice} block ${R.dice===1?'die':'dice'}</b>${who?`, ${who}`:''}.</p><p>Strength ${R.sa} against ${R.sd}: ${esc(trName(sel))} ST ${sel.st}${R.horns?` +1 ${trSkLink('Horns')} (blitz)`:''}${R.oa?` +${R.oa} assist${R.oa===1?'':'s'}`:''}, ${esc(trName(tgt))} ST ${tgt.st}${R.da?` +${R.da} assist${R.da===1?'':'s'}`:''}.</p></div>
    <p><b>Assists</b> are team-mates next to the opponent (or, for the defender, next to the blocker) who aren't marked by anyone else. ${trSkLink('Guard')} lets a player assist even when they are marked.</p>
    ${R.A.off.length?`<p class="small"><b>Helping ${esc(trName(sel))}:</b></p><ul class="trmods">${R.A.off.map(row).join('')}</ul>`:''}${R.A.def.length?`<p class="small"><b>Helping ${esc(trName(tgt))}:</b></p><ul class="trmods">${R.A.def.map(row).join('')}</ul>`:''}
    <p class="small mute">Equal strength: 1 die. Stronger: 2 dice, more than twice as strong: 3; the stronger side chooses which die counts.</p>`}
  if(m==='pass'){if(!sel)return '<p>Tap the player who throws, then a team-mate or a square to throw to. The shaded squares show the ranges.</p>';
    if(!trS.sq)return `<p>${esc(trName(sel))} throws (tap them twice to pick another thrower). Tap a team-mate or a square to throw to. The shaded squares round them are the ranges: Q quick pass, S short pass, L long pass, B long bomb (the same as the passing range chart).</p>`;
    const R=trPass(sel,trS.sq);if(!R.band)return `<p>That square is ${trDist(R.d)}: <b>out of range</b>. The shaded squares are the ones in range (quick, short, long pass and long bomb).</p>`;
    const c=R.catcher;
    return `<div class="trres"><p class="trbig"><b>${esc(R.band[1])}</b> (${trDist(R.d)})</p>${sel.pa?`<p>To throw it accurately ${esc(trName(sel))} needs ${trRoll(R.t,R.rr)} (PA ${sel.pa}+).</p>${li(R.mods)}`:`<p>${esc(trName(sel))} has no Passing Ability (PA –): they can't pass.</p>`}</div>
    ${c?(c.down?`<p>${esc(trName(c.p))} is lying down and can't catch.</p>`:`<p>${esc(trName(c.p))} ${c.p.team===sel.team?'':'(an opponent!) '}catches an accurate pass on ${trRoll(c.t,c.rr)} (AG ${c.p.ag}+).</p>${li(c.mods)}`):'<p class="small">Nobody is in the target square: the ball would land there and bounce.</p>'}
    ${R.ints.length?`<p><b>Could intercept</b> (opponents under the range ruler, outlined on the pitch):</p><ul class="trmods">${R.ints.map(i=>`<li>${esc(trName(i.p))}: ${i.blocked?`not allowed: ${trSkLink('Cloud Burster')}`:`${trRoll(i.t,false)} (AG ${i.p.ag}+${i.mods.map(m=>`, ${trMod(m[0])} ${m[1]}`).join('')})`}</li>`).join('')}</ul>`:'<p class="small">No opponent is under the range ruler, so nobody can intercept.</p>'}
    <p class="small mute">Missing the roll makes the pass inaccurate (it scatters); a natural 1 is a fumble. With ${trSkLink('Pass')} the thrower may re-roll a failed pass.</p>`}
  return '';
}
function trEditor(){
  const p=trS.pl.find(x=>x.id===(trS.ed||trS.sel))||trS.pl.find(x=>x.id===trS.sel);
  if(!p)return `<p class="small mute">Tap a player to change their strength, agility, passing or skills. Drag players to move them, or tap one and use the arrow keys.</p>`;
  const opt=(a,v,f)=>a.map(x=>`<option value="${x}"${x===v?' selected':''}>${f(x)}</option>`).join('');
  const role=p.id===trS.sel?{dodge:'dodging',block:'blocking',pass:'throwing'}[trS.mode]:p.id===trS.tgt&&trS.mode==='block'?'being blocked':trS.mode==='pass'&&trS.sq&&trS.sq[0]===p.x&&trS.sq[1]===p.y?'catching':'';
  return `<div class="row between"><h3 style="margin:0"><span class="trdot" style="background:${TR_SIDE[p.team].c}"></span>${esc(trName(p))}${role?` <span class="tiny mute" style="font-weight:500">· ${role}</span>`:''}</h3><button type="button" class="btn sm dng" data-act="trDel">Remove</button></div>
  <div class="trstats"><label class="f">ST<select data-tr="st">${opt([1,2,3,4,5,6,7],p.st,x=>x)}</select></label><label class="f">AG<select data-tr="ag">${opt([1,2,3,4,5,6],p.ag,x=>x+'+')}</select></label><label class="f">PA<select data-tr="pa">${opt([0,1,2,3,4,5,6],p.pa||0,x=>x?x+'+':'–')}</select></label></div>
  <label class="c"><input type="checkbox" data-tr="down"${p.down?' checked':''}> Prone (lying down: no tackle zone)</label>
  ${TR_SK.map(([g,l])=>`<fieldset class="trskg"><legend>${esc(g)}</legend>${l.map(s=>{const v=skInfo(s);return `<div class="trskrow"><label class="c"><input type="checkbox" data-trsk="${esc(s)}"${trHas(p,s)?' checked':''}> <span title="${esc(v?skPlain(s):'')}">${esc(s)}</span></label>${v?`<a class="skl trski" href="#skill-${esc(v.k)}" title="What ${esc(s)} does" aria-label="What ${esc(s)} does">?</a>`:''}</div>`}).join('')}</fieldset>`).join('')}`;
}
function vTraining(){
  trLoad();
  const rLink={tz:['#rule-tackle-zones','Tackle Zones & Marking'],dodge:['#rule-moving-dodging','Moving, Dodging & Rushing'],block:['#rule-blocking','Blocking & Blitzes'],pass:['#rule-passing','Passing, Catching & Interceptions']}[trS.mode];
  return `<div class="rhead"><div><h2>${typeof hico==='function'?hico('whistle','Training ground'):'Training ground'}</h2>
  <p class="mute small" style="max-width:70ch;margin:4px 0 0">A practice pitch for learning the rules. Drag players around, tick skills on them (tap <b>?</b> for any skill's rule), and see tackle zones, dodge rolls, block dice and passes worked out. Nothing here is saved to the league.</p></div>
  <label class="f trscen">Practice scenario<select id="trScen">${Object.entries(TR_SCEN).map(([k,s])=>`<option value="${k}"${trS.scen===k?' selected':''}>${esc(s.n)}</option>`).join('')}</select></label></div>
  <div class="trmodes" role="tablist">${TR_MODES.map(([k,n])=>`<button type="button" role="tab" class="btn sm${trS.mode===k?' pri':''}" aria-selected="${trS.mode===k}" data-act="trMode" data-id="${k}">${n}</button>`).join('')}${trS.mode==='block'?`<label class="c trblitz"><input type="checkbox" id="trBlitz"${trS.blitz?' checked':''}> It's a blitz</label>`:''}</div>
  <div class="trwrap"><div class="trleft">${trBoard()}
    <div class="row trtools"><button type="button" class="btn sm" data-act="trAdd" data-id="h"><span class="trdot" style="background:${TR_SIDE.h.c}"></span>Add a Red</button><button type="button" class="btn sm" data-act="trAdd" data-id="a"><span class="trdot" style="background:${TR_SIDE.a.c}"></span>Add a Blue</button><button type="button" class="btn sm" data-act="trReset">Start this practice again</button><button type="button" class="btn sm" data-act="passChart" data-tab="odds">${typeof ICO!=='undefined'?ICO.spark:''}Odds calculator</button>${trS.mode==='pass'?`<button type="button" class="btn sm" data-act="passChart">${typeof ICO!=='undefined'?ICO.ball:''}Open range chart</button>`:''}</div></div>
    <div class="trright"><section class="card glass trexp" aria-live="polite">${trExplain()}${rLink?`<p class="tiny trrule"><a class="rlink" href="${rLink[0]}">Read full ${esc(rLink[1])} rules →</a></p>`:''}</section><section class="card glass treditor">${trEditor()}</section></div></div>
  <p class="tiny mute sec">Rules: Blood Bowl Third Season. Skill effects follow the BB2025 skill texts. Pass ranges follow the league's range chart. Not yet checked against the Third Season rulebook: the ${trMod(TR_RULES.intercept)} interception modifier for an accurate pass. Not covered: rushing, jumping, picking up the ball and the block results themselves.</p>`;
}
/* ---- interaction ---- */
function trTap(p){   // tapping a player always shows their settings. The first one tapped acts (dodges, blocks, throws); then an adjacent opponent
  // becomes the block target, a team-mate the pass target, and anyone else only shows their settings. Tapping the one acting twice lets go of them.
  const sel=trS.pl.find(x=>x.id===trS.sel),again=trS.ed===p.id;trS.ed=p.id;
  if(trS.mode==='tz'||!sel){trS.sel=p.id;trS.tgt='';trS.sq=null}
  else if(p===sel){if(again){trS.sel='';trS.tgt='';trS.sq=null}}
  else if(trS.mode==='block'&&p.team!==sel.team&&trAdj(sel,p)&&trUp(p))trS.tgt=p.id;
  else if(trS.mode==='pass'&&p.team===sel.team)trS.sq=[p.x,p.y];
  trSave();schedule();
}
function trMove(p,x,y){if(!trIn(x,y)||trAt(x,y))return false;p.x=x;p.y=y;if(trS.mode==='dodge')trS.sq=null;trSave();schedule();return true}
function trCell(e){const svg=$('#trBoard');if(!svg)return null;const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const q=pt.matrixTransform(svg.getScreenCTM().inverse());let X=Math.floor(q.x/TR_C),Y=Math.floor(q.y/TR_C);if(trNarrow())[X,Y]=[Y,X];return [X,Y]}
document.addEventListener('pointerdown',e=>{const g=e.target.closest?.('.trpl');if(!g||e.button>0)return;const p=trLoad().pl.find(x=>x.id===g.dataset.pid);if(!p)return;
  e.preventDefault();g.setPointerCapture?.(e.pointerId);trDrag={p,g,pid:e.pointerId,x0:e.clientX,y0:e.clientY,moved:false}});
document.addEventListener('pointermove',e=>{const D=trDrag;if(!D||e.pointerId!==D.pid)return;if(!D.moved&&Math.hypot(e.clientX-D.x0,e.clientY-D.y0)<6)return;D.moved=true;
  const svg=$('#trBoard');if(!svg)return;const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const q=pt.matrixTransform(svg.getScreenCTM().inverse());D.g.setAttribute('transform',`translate(${q.x} ${q.y})`);D.g.classList.add('drag')});
const trEnd=e=>{const D=trDrag;if(!D||e.pointerId!==D.pid)return;trDrag=null;
  if(!D.moved){trTap(D.p);return}
  const c=trCell(e);if(!c||!trMove(D.p,c[0],c[1]))schedule()};
document.addEventListener('pointerup',trEnd);document.addEventListener('pointercancel',e=>{if(trDrag&&e.pointerId===trDrag.pid){trDrag=null;schedule()}});
document.addEventListener('click',e=>{const r=e.target.closest?.('.trc');if(!r||trDrag)return;const x=+r.dataset.x,y=+r.dataset.y,sel=trS?.pl.find(p=>p.id===trS.sel);
  if(trS.mode==='pass'&&sel&&!(sel.x===x&&sel.y===y)){trS.sq=[x,y];trSave();schedule()}
  else if(trS.mode==='dodge'&&sel){trS.sq=[x,y];trSave();schedule()}});
document.addEventListener('keydown',e=>{const g=e.target.closest?.('.trpl');if(!g)return;const p=trLoad().pl.find(x=>x.id===g.dataset.pid);if(!p)return;
  if(e.key==='Enter'||e.key===' '){e.preventDefault();trTap(p);afterRender(()=>$(`.trpl[data-pid="${p.id}"]`)?.focus());return}
  let d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d)return;e.preventDefault();if(trNarrow())d=[d[1],d[0]];
  trMove(p,p.x+d[0],p.y+d[1]);afterRender(()=>$(`.trpl[data-pid="${p.id}"]`)?.focus())});
document.addEventListener('change',e=>{const el=e.target;if(!trS)return;
  if(el.id==='trScen'){trSet(el.value);schedule();return}
  if(el.id==='trBlitz'){trS.blitz=el.checked;trSave();schedule();return}
  const p=trS.pl.find(x=>x.id===(trS.ed||trS.sel))||trS.pl.find(x=>x.id===trS.sel);if(!p)return;
  if(el.dataset.tr==='down'){p.down=el.checked;trSave();schedule()}
  else if(el.dataset.tr){p[el.dataset.tr]=int0(el.value);trSave();schedule()}
  else if(el.dataset.trsk){const s=el.dataset.trsk;p.sk=el.checked?[...new Set([...(p.sk||[]),s])]:(p.sk||[]).filter(x=>x!==s);trSave();schedule()}});
matchMedia('(max-width:620px)').addEventListener?.('change',()=>{if(location.hash==='#training')schedule()});
const TR_ACT={
  trMode(k){trLoad();trS.mode=TR_MODES.some(m=>m[0]===k)?k:'tz';trS.sq=null;trS.tgt='';trSave();schedule()},
  trAdd(team){trLoad();const t=team==='a'?'a':'h',n=1+Math.max(0,...trS.pl.filter(p=>p.team===t).map(p=>int0(p.id.slice(1))));
    const cols=t==='h'?[...Array(TR_W).keys()]:[...Array(TR_W).keys()].reverse(),mid=[5,4,6,3,7,2,8,1,9,0,10];
    for(const x of cols)for(const y of mid)if(!trAt(x,y)){trS.pl.push(trP(t+n,t,x,y));trS.sel=t+n;trS.ed=t+n;trSave();schedule();return}
    toast('The pitch is full.')},
  trDel(){trLoad();const id=trS.ed||trS.sel;trS.pl=trS.pl.filter(p=>p.id!==id);if(trS.sel===id)trS.sel='';if(trS.tgt===id)trS.tgt='';trS.ed='';trSave();schedule()},
  trReset(){trSet(trLoad().scen||'tz');schedule()},
};
const TR_PERM=Object.fromEntries(Object.keys(TR_ACT).map(k=>[k,()=>true]));
const TR_CSS=`
.trmodes{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:14px 0 12px}.trblitz{min-height:0;margin-left:6px}
@media(max-width:500px){.trmodes{display:grid;grid-template-columns:1fr 1fr;gap:6px}.trmodes .btn{justify-content:center}.trblitz{grid-column:1/-1;margin-left:0}}
.trscen{width:min(100%,280px);flex:0 1 280px}
.trwrap{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(280px,1fr);gap:18px;align-items:start}
@media(max-width:900px){.trwrap{grid-template-columns:1fr}}
.trboard{width:100%;height:auto;display:block;border-radius:10px;border:2px solid #1d4a2c;touch-action:manipulation;user-select:none;-webkit-user-select:none;background:#2f7a43}
@media(max-width:620px){.trboard{max-width:440px;margin:0 auto}}
.trpitch{fill:#3a8a4f}.trc{fill:transparent;stroke:rgba(255,255,255,.22);stroke-width:1;cursor:pointer}
.trn{font:700 12px Barlow,sans-serif;fill:#1b2630;text-anchor:middle;pointer-events:none}
.trdg{fill:rgba(255,255,255,.82);stroke:#178a4a;stroke-width:2;pointer-events:none}.trdg.free{fill:rgba(255,255,255,.45);stroke:none}.trdg.mid{stroke:#c58a00}.trdg.hard{stroke:#c0262e;fill:rgba(255,235,235,.9)}.trdg.on{stroke-width:4;stroke:#111}
.trdn{font:800 14px Barlow,sans-serif;fill:#14221a;text-anchor:middle;pointer-events:none}
.trband{pointer-events:none;opacity:.62}.trband.Q{fill:#93c47d}.trband.S{fill:#f4ef3a}.trband.L{fill:#ffa821}.trband.B{fill:#e35252}.trbl{font:700 9px Barlow,sans-serif;fill:rgba(0,0,0,.55);pointer-events:none}
.trline{stroke:#ffd34d;stroke-width:4;stroke-linecap:round;pointer-events:none}.trline.far{stroke:#ff6b6b;stroke-dasharray:6 6}
.trsq{fill:none;stroke:#ffd34d;stroke-width:3;pointer-events:none}.trint{fill:rgba(255,211,77,.35);stroke:#ffd34d;stroke-width:2;stroke-dasharray:4 3;pointer-events:none}
.trblk{stroke:#fff;stroke-width:5;stroke-linecap:round;pointer-events:none}.trast{stroke:#ffd34d;stroke-width:3;stroke-dasharray:6 4;pointer-events:none}.trast.d{stroke:#ffb1b1}.trast.no{stroke:rgba(0,0,0,.45);stroke-dasharray:2 5}
.trpl{cursor:grab;touch-action:none;outline:none}.trpl.drag{cursor:grabbing;pointer-events:none}.trpl.drag .trb{filter:drop-shadow(0 4px 6px rgba(0,0,0,.5))}
.trb{stroke:#fff;stroke-width:2.5}.trt{font:800 15px Barlow,sans-serif;fill:#fff;text-anchor:middle;pointer-events:none}
.trpl.down .trb{opacity:.55;stroke-dasharray:4 3}.trdown{stroke:#fff;stroke-width:2.5;opacity:.8;pointer-events:none}
.trmk{fill:none;stroke:#ffd34d;stroke-width:2.5;stroke-dasharray:4 3}
.trpl.sel .trb{stroke:#ffd34d;stroke-width:5}.trpl.ed .trb{stroke:#fff;stroke-width:4.5;stroke-dasharray:5 3}.trpl.tgt .trb{stroke:#111;stroke-width:5}.trpl:focus-visible .trb{stroke:#fff;stroke-width:6}
.trsk{fill:#ffd34d;stroke:#1d1d1d;stroke-width:1}.trskn{font:800 9px Barlow,sans-serif;fill:#1d1d1d;text-anchor:middle;pointer-events:none}
.trtools{margin-top:10px}.trdot{display:inline-block;width:12px;height:12px;border-radius:50%;margin-right:6px;vertical-align:-1px;border:1.5px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.25)}
.trright{display:grid;gap:14px}.trexp p{margin:0 0 10px}.trexp p:last-child{margin-bottom:0}.trrule{margin:10px 0 0;padding-top:8px;border-top:1px solid var(--line)}
.trres{background:var(--glass-soft,var(--soft));border-radius:10px;padding:10px 12px;margin:0 0 10px}.trbig{font-size:18px}
.trmods{margin:4px 0 10px;padding-left:18px}.trmods li{margin:2px 0}.trmods li.no{color:var(--mute)}
.trstats{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:12px 0 6px}
.trskg{border:1px solid var(--line);border-radius:10px;margin:10px 0 0;padding:4px 12px 6px;display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:2px 10px}
.trskg legend{font-weight:700;font-size:13px;color:var(--mute);padding:0 4px}
.trskrow{display:flex;align-items:center;gap:5px;min-width:0}.trskrow label.c{min-height:34px;font-size:14.5px;flex:1;min-width:0}
a.skl.trski{flex:none;display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;border:1px solid var(--line);color:var(--mute);font:700 11.5px/1 Barlow,sans-serif;text-decoration:none;transition:border-color .12s,color .12s,background .12s}
a.skl.trski:hover,a.skl.trski:focus-visible{border-color:var(--acc);color:var(--acc);background:color-mix(in srgb,var(--acc) 10%,transparent);text-decoration:none}
`;
document.head.insertAdjacentHTML('beforeend',`<style>${TR_CSS}</style>`);
