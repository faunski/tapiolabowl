/* ---------- Training ground (#training): interactive top-down Blood Bowl pitch for learning rules & edge cases.
   Drag players around (or select one and use arrow keys), tick skills on them, and inspect:
   - Tackle zones & marking
   - Dodging (with Tackle, Stunty, Titchy, Two Heads, Break Tackle, Prehensile Tail, Diving Tackle)
   - Jumping & Leaping (straight 3-sq vs diagonal 5-sq over Prone, max(start, landing) TZ, Leap, Pogo, Very Long Legs)
   - Blocking & Assists (Guard, Defensive, Horns on Blitz)
   - Pushbacks, Chain Pushes & Crowd Surfs (Sidestep, Grab vs Blitz, Stand Firm vs Juggernaut, Fend, Frenzy)
   - Passing & Interceptions (with physical-width translucent Range Ruler overlay, Accurate, Cannoneer, Cloud Burster, VLL)
   - Fouling (Offensive/Defensive assists, Put the Boot In, Dirty Player, Sneaky Git, Lone Fouler)
   - Ball Pick-Up & Third Season Secure the Ball (2-square enemy exclusion zone, Sure Hands, Big Hand, Pouring Rain)
   State is kept only on this device (localStorage 'tbb-training'), never in the league database. ---------- */
(function(B){
const {$,esc,int0,skInfo,skPlain,passBand,underPassRuler,PASS_BANDS,schedule,afterRender,toast,hico,ICO,ACT,PERM}=B;
const TR_W=15,TR_H=11,TR_C=40;   // board squares (wide x tall) and SVG square size
const TR_RULES={
  intercept:-3,   // Third Season: -3 to interceptor's AG test against an accurate pass
  ruler:.5,       // half the range ruler's width, in squares (full ruler = 1 square wide)
};
const TR_SK_GROUPS=[
  ['block','Blocking',['Block','Wrestle','Dodge','Tackle','Guard','Defensive','Horns','Brawler','Juggernaut','Dauntless']],
  ['dodge','Dodging',['Dodge','Tackle','Stunty','Titchy','Two Heads','Break Tackle','Prehensile Tail','Diving Tackle']],
  ['jump','Jumping & leaping',['Leap','Pogo','Very Long Legs','Prehensile Tail','Diving Tackle','Stunty']],
  ['push','Pushbacks & crowd surf',['Sidestep','Grab','Stand Firm','Fend','Frenzy','Juggernaut']],
  ['pass','Passing and catching',['Pass','Accurate','Cannoneer','Safe Pass','Nerves of Steel','Cloud Burster','Catch','Diving Catch','Extra Arms','Very Long Legs','Disturbing Presence']],
  ['foul','Fouling',['Dirty Player','Sneaky Git','Put the Boot In','Lone Fouler','Defensive']],
  ['pickup','Ball handling',['Sure Hands','Big Hand','Extra Arms']],
];
const TR_SIDE={h:{n:'Reds',c:'#c8312b',c2:'#8e1b17'},a:{n:'Blues',c:'#265dd1',c2:'#163a8b'}};
const TR_MODES=[
  ['tz','Tackle zones'],
  ['dodge','Dodging'],
  ['jump','Jump & Leap'],
  ['block','Blocking'],
  ['push','Push & Surf'],
  ['pass','Passing'],
  ['foul','Fouling'],
  ['pickup','Pick-up & Secure'],
];
const trP=(id,team,x,y,o={})=>({id,team,x,y,st:3,ag:3,pa:4,av:9,down:false,dist:false,sk:[],...o});
const TR_SCEN={
  tz:{g:'Core rules',n:'Tackle zones and marking',mode:'tz',sel:'',pl:[trP('h1','h',4,5),trP('h2','h',6,2),trP('h3','h',7,7),trP('a1','a',5,4),trP('a2','a',10,4),trP('a3','a',8,8,{down:true})]},
  dodge:{g:'Core rules',n:'Dodging out of a tackle zone',mode:'dodge',sel:'h1',pl:[trP('h1','h',6,5,{sk:['Dodge']}),trP('a1','a',7,5),trP('a2','a',6,4,{sk:['Tackle']}),trP('a3','a',8,6),trP('h2','h',3,7)]},
  block:{g:'Core rules',n:'Assists and Guard',mode:'block',sel:'h1',tgt:'a1',pl:[trP('h1','h',6,5),trP('a1','a',7,5),trP('h2','h',8,4),trP('h3','h',8,6,{sk:['Guard']}),trP('a2','a',9,6),trP('a3','a',9,3),trP('a4','a',6,6),trP('h4','h',5,7)]},
  pass:{g:'Core rules',n:'Passing and interceptions',mode:'pass',sel:'h1',sq:[9,5],pl:[trP('h1','h',3,5,{ag:3,pa:3,sk:['Pass']}),trP('h2','h',9,5,{ag:2,sk:['Catch']}),trP('a1','a',6,5),trP('a2','a',7,3,{ag:2}),trP('a3','a',10,6),trP('a4','a',4,6)]},
  jump:{g:'Jumping & leaping',n:'Jumping over a prone player',mode:'jump',sel:'h1',sq:[7,5],pl:[trP('h1','h',5,5,{ag:3}),trP('a1','a',6,5,{down:true}),trP('a2','a',6,4,{down:true}),trP('a3','a',5,6),trP('a4','a',8,4),trP('a5','a',8,6),trP('h2','h',10,5)]},
  leap:{g:'Jumping & leaping',n:'Leaping into a cage',mode:'jump',sel:'h1',sq:[8,4],pl:[trP('h1','h',6,4,{ag:2,sk:['Leap']}),trP('a1','a',7,4),trP('a2','a',7,6),trP('a3','a',9,4),trP('a4','a',9,6),trP('a5','a',8,5),trP('h2','h',5,7)]},
  dodge_edge:{g:'Edge cases',n:'Diving Tackle, Titchy & Break Tackle',mode:'dodge',sel:'h1',sq:[7,6],pl:[trP('h1','h',6,5,{st:4,ag:3,sk:['Dodge','Break Tackle']}),trP('a1','a',6,4,{sk:['Diving Tackle']}),trP('a2','a',7,5,{sk:['Prehensile Tail']}),trP('a3','a',8,6,{sk:['Titchy']}),trP('h2','h',4,6)]},
  push:{g:'Edge cases',n:'Pushbacks, Sidestep & Crowd Surf',mode:'push',sel:'h1',tgt:'a1',pl:[trP('h1','h',1,5,{sk:['Frenzy']}),trP('a1','a',0,5,{sk:['Sidestep']}),trP('h2','h',0,4),trP('h3','h',1,6),trP('a2','a',3,7,{sk:['Stand Firm']})]},
  chain:{g:'Edge cases',n:'Chain push into the crowd',mode:'push',sel:'h1',tgt:'a1',sq:[0,5],pl:[trP('h1','h',2,5),trP('a1','a',1,5),trP('a2','a',0,4),trP('a3','a',0,5),trP('a4','a',0,6),trP('h2','h',1,3)]},
  foul:{g:'Edge cases',n:'Fouling assists, Dirty Player & Sneaky Git',mode:'foul',sel:'h1',tgt:'a1',pl:[trP('h1','h',6,5,{sk:['Dirty Player','Sneaky Git']}),trP('a1','a',7,5,{av:9,down:true}),trP('h2','h',8,4),trP('h3','h',8,6,{sk:['Put the Boot In']}),trP('a2','a',9,6),trP('a3','a',5,5),trP('h4','h',5,6)]},
  pickup:{g:'Edge cases',n:'Pick-up vs Secure the Ball (3rd Season)',mode:'pickup',sel:'h1',sq:[8,5],pl:[trP('h1','h',5,5,{ag:3,sk:['Sure Hands']}),trP('a1','a',10,4),trP('a2','a',12,6),trP('h2','h',7,3)]},
  distracted:{g:'Edge cases',n:'Distracted cage & Hypnotic Gaze (3rd Season)',mode:'block',sel:'h1',tgt:'a1',pl:[trP('h1','h',6,5,{sk:['Block']}),trP('a1','a',7,5,{sk:['Block','Dodge']}),trP('a2','a',6,4,{dist:true,sk:['Guard','Defensive']}),trP('h2','h',7,4),trP('a3','a',8,6,{dist:true,sk:['Disturbing Presence']}),trP('h3','h',8,4)]},
  empty:{g:'Sandbox',n:'Empty pitch',mode:'tz',sel:'',pl:[]},
};
let trS=null,trDrag=null,trMoveOn=false,trDragEndAt=0,trLastRoll=null;
function trLoad(){
  if(trS)return trS;
  try{const o=JSON.parse(localStorage.getItem('tbb-training')||'null');if(o&&Array.isArray(o.pl)){for(const p of o.pl){if(!p.av)p.av=9;if(p.dist==null)p.dist=false}const mode=TR_MODES.some(m=>m[0]===o.mode)?o.mode:'tz';trS={rain:false,sunny:false,blizz:false,blitz:false,...o,mode};return trS}}catch{}
  trSet('tz');return trS;
}
function trSave(){try{localStorage.setItem('tbb-training',JSON.stringify(trS))}catch{}}
function trSet(k){const s=TR_SCEN[k]||TR_SCEN.tz;trMoveOn=false;trLastRoll=null;trS={scen:k,mode:s.mode,sel:s.sel||'',ed:s.sel||'',tgt:s.tgt||'',sq:s.sq?s.sq.slice():null,blitz:false,rain:false,sunny:false,blizz:false,pl:JSON.parse(JSON.stringify(s.pl))};trSave()}

/* ---- board geometry & helpers ---- */
const trAt=(x,y)=>trS.pl.find(p=>p.x===x&&p.y===y);
const trIn=(x,y)=>x>=0&&y>=0&&x<TR_W&&y<TR_H;
const trAdj=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y))===1;
const trCheb=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y));
const trUp=p=>!p.down;
const trActive=p=>!p.down&&!p.dist;   // standing AND not Distracted (has TZ, can assist & use Active skills)
const trHas=(p,s)=>(p.sk||[]).includes(s);
const trHasAct=(p,s)=>trActive(p)&&trHas(p,s);   // Active skills switch off when Prone or Distracted
const trName=p=>`${TR_SIDE[p.team].n.slice(0,-1)} ${p.id.slice(1)}`;
const trMarkers=(sq,team,except)=>trS.pl.filter(o=>o.team!==team&&trActive(o)&&o!==except&&trAdj(o,sq));
const trNear=(p,team,r,fn)=>trS.pl.filter(o=>o.team!==team&&trActive(o)&&trCheb(o,p)<=r&&(!fn||fn(o)));
const trNear3=(p,team,skill)=>trS.pl.filter(o=>o.team!==team&&trHas(o,skill)&&trCheb(o,p)<=3).length;   // Passive (e.g. Disturbing Presence works while Prone/Distracted!)
const trNeed=(target,mods)=>{const n=target-mods;return {n,roll:Math.min(6,Math.max(2,n)),p:Math.min(5,Math.max(1,7-n))/6}};
const trPct=(p,rr)=>Math.round(100*(rr?1-(1-p)*(1-p):p))+'%';
const trRoll=(t,rr)=>`<b>${t.roll}+</b> <span class="mute">(${trPct(t.p)}${rr?`, ${trPct(t.p,true)} with the re-roll`:''})</span>`;
const tr2D6Prob=need=>{let ok=0;for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)if(a+b>=need)ok++;return ok/36};
const trMod=m=>(m>0?'+':m<0?'−':'±')+Math.abs(m);
const trSkLink=s=>{const v=skInfo(s);return v?`<a class="skl" href="#skill-${esc(v.k)}">${esc(s)}</a>`:esc(s)};
function trBand(dx,dy){const c=passBand(dx,dy);return PASS_BANDS[c]?[c,PASS_BANDS[c].n,PASS_BANDS[c].m]:null}
function trUnderRuler(a,b,p){
  return underPassRuler(b.x-a.x,b.y-a.y,p.x-a.x,p.y-a.y,TR_RULES.ruler);
}
function trPushSquares(from,to){
  const dx=Math.sign(to.x-from.x),dy=Math.sign(to.y-from.y);
  if(!dx&&!dy)return [];
  if(dx===0)return [[to.x-1,to.y+dy],[to.x,to.y+dy],[to.x+1,to.y+dy]];
  if(dy===0)return [[to.x+dx,to.y-1],[to.x+dx,to.y],[to.x+dx,to.y+1]];
  return [[to.x+dx,to.y],[to.x+dx,to.y+dy],[to.x,to.y+dy]];
}
function trSkillLabel(sk){
  if(!sk||!sk.length)return '';
  if(sk.length===1)return sk[0];
  const joined=`${sk[0]} · ${sk[1]}`;
  if(sk.length===2&&joined.length<=16)return joined;
  return `${sk[0]} +${sk.length-1}`;
}

/* ---- rule calculations ---- */
function trDodge(p,x,y){
  const from=trMarkers(p,p.team,null);if(!from.length)return {free:true};
  const intoAll=trMarkers({x,y},p.team,null),into=intoAll.filter(o=>!trHas(o,'Titchy')),titchyOpp=intoAll.length-into.length,mods=[];
  if(into.length&&!trHas(p,'Stunty'))mods.push([-into.length,`${into.length} opposing tackle zone${into.length===1?'':'s'} on the square you move into`]);
  else if(into.length)mods.push([0,`${trSkLink('Stunty')}: no penalty for the ${into.length} tackle zone${into.length===1?'':'s'} there`]);
  if(titchyOpp)mods.push([0,`${trSkLink('Titchy')} opponent${titchyOpp>1?'s':''} there don't apply −1 to dodges`]);
  if(trHas(p,'Two Heads'))mods.push([1,trSkLink('Two Heads')]);
  if(trHas(p,'Titchy'))mods.push([1,trSkLink('Titchy')]);
  if(trHas(p,'Break Tackle')){const b=p.st>=5?3:p.st===4?2:1;mods.push([b,`${trSkLink('Break Tackle')} (once per turn, ST ${p.st})`])}
  if(from.some(o=>trHasAct(o,'Prehensile Tail')))mods.push([-1,`${trSkLink('Prehensile Tail')} on a player you're leaving`]);
  const tk=from.filter(o=>trHasAct(o,'Tackle')),dt=from.filter(o=>trHasAct(o,'Diving Tackle')),rr=trHas(p,'Dodge')&&!tk.length;
  const tot=mods.reduce((s,m)=>s+m[0],0);
  return {mods,t:trNeed(p.ag,tot),tDT:dt.length?trNeed(p.ag,tot-2):null,rr,tackle:trHas(p,'Dodge')&&tk.length?tk:null,dt:dt.length?dt:null};
}

function trJumpTargets(p){   // map of "x,y" -> { x, y, over:[players], ... }
  if(!p||!trActive(p))return {};
  const canAny=trHas(p,'Leap')||trHas(p,'Pogo');
  const prones=trS.pl.filter(q=>q.down&&trAdj(p,q));
  const out={};
  for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++){
    if(Math.max(Math.abs(dx),Math.abs(dy))!==2)continue;
    const x=p.x+dx,y=p.y+dy;
    if(!trIn(x,y)||trAt(x,y))continue;
    if(canAny){
      const mids=[];
      for(let ox=-1;ox<=1;ox++)for(let oy=-1;oy<=1;oy++){
        if(!ox&&!oy)continue;
        const mx=p.x+ox,my=p.y+oy;
        if(trIn(mx,my)&&trAdj({x:mx,y:my},{x,y}))mids.push([mx,my]);
      }
      out[x+','+y]={x,y,mids,over:mids.map(([mx,my])=>trAt(mx,my)).filter(Boolean),...trJumpCalc(p,x,y)};
    }else{
      const over=prones.filter(q=>trAdj(q,{x,y}));
      if(over.length)out[x+','+y]={x,y,mids:over.map(q=>[q.x,q.y]),over,...trJumpCalc(p,x,y)};
    }
  }
  return out;
}

function trJumpCalc(p,x,y){
  const startMk=trMarkers(p,p.team,null),landMk=trMarkers({x,y},p.team,null);
  const sTZ=startMk.length,lTZ=landMk.length,maxTZ=Math.max(sTZ,lTZ);
  const hasPogo=trHas(p,'Pogo'),hasLeap=trHas(p,'Leap')&&!hasPogo;
  const pt=startMk.some(o=>trHasAct(o,'Prehensile Tail'));
  const dt=startMk.filter(o=>trHasAct(o,'Diving Tackle'));
  const mods=[];
  if(hasPogo){
    if(maxTZ)mods.push([0,`${trSkLink('Pogo')}: ignores −${maxTZ} marking penalty (start ${sTZ} vs landing ${lTZ})`]);
    else mods.push([0,`${trSkLink('Pogo')}: can jump over standing players or empty squares`]);
    if(pt)mods.push([0,`${trSkLink('Pogo')}: ignores ${trSkLink('Prehensile Tail')}`]);
  }else{
    if(maxTZ){
      const which=sTZ>lTZ?`starting square (${sTZ} vs ${lTZ} on landing)`:lTZ>sTZ?`landing square (${lTZ} vs ${sTZ} on start)`:`start & landing (${sTZ} each — not added together!)`;
      mods.push([-maxTZ,`higher tackle-zone count: ${which}`]);
    }
    if(pt)mods.push([-1,`${trSkLink('Prehensile Tail')} on a player marking your start`]);
    const neg=-maxTZ-(pt?1:0);
    if(hasLeap&&neg<-1)mods.push([1,`${trSkLink('Leap')}: reduces negative jump modifiers by 1 (minimum −1)`]);
    else if(hasLeap&&neg===-1)mods.push([0,`${trSkLink('Leap')}: can't reduce a −1 modifier any further`]);
  }
  if(trHas(p,'Very Long Legs'))mods.push([1,trSkLink('Very Long Legs')]);
  const tot=mods.reduce((s,m)=>s+m[0],0);
  // If Diving Tackle applies -2, recompute Leap's +1 reduction since total negative mod is now <= -2
  const negDT=-maxTZ-(pt?1:0)-2;
  const dtTot=hasPogo?tot:(negDT+(hasLeap&&negDT<-1?1:0)+(trHas(p,'Very Long Legs')?1:0));
  return {sTZ,lTZ,maxTZ,hasPogo,hasLeap,mods,t:trNeed(p.ag,tot),tDT:dt.length&&!hasPogo?trNeed(p.ag,dtTot):null,dt:dt.length?dt:null};
}

function trAssists(att,def){
  const help=(side,vs,main)=>trS.pl.filter(q=>q.team===side.team&&q!==side&&trActive(q)&&trAdj(q,main)).map(q=>{
    const other=trMarkers(q,q.team,main===def?def:att);
    const defenBy=[];
    if(main===def&&trHas(q,'Guard')){
      if(trHasAct(def,'Defensive'))defenBy.push(def);
      for(const o of other)if(trHasAct(o,'Defensive'))defenBy.push(o);
    }
    const defen=defenBy.length>0;
    const guard=trHas(q,'Guard')&&!defen;
    return {q,ok:!other.length||guard,other,guard,defen,defenBy}});
  return {off:help(att,def,def),def:help(def,att,att)};
}
function trBlockOdds(dice,who,att,def){
  // Face indices (each 1/6): 0=Skull, 1=Both Down, 2=Push, 3=Push, 4=Def Stumbles, 5=Def Down
  const ab=trHasAct(att,'Block'),aw=trHasAct(att,'Wrestle'),at=trHasAct(att,'Tackle'),aj=trS.blitz&&trHasAct(att,'Juggernaut');
  const db=trHasAct(def,'Block'),dw=trHasAct(def,'Wrestle'),dd=trHasAct(def,'Dodge')&&!at;
  // Classify each face from attacker's perspective: kd (defender goes down w/o attacker TO), push (safe push/stand), to (attacker turnover)
  const face=i=>{
    if(i===0)return 'to';                                         // Skull
    if(i===1)return aj?'push':(aw||dw)?'push':ab?(db?'push':'kd'):'to'; // Both Down (Wrestle/Juggernaut avoid TO; Block beats non-Block)
    if(i===2||i===3)return 'push';                                // Push
    if(i===4)return dd?'push':'kd';                               // Def Stumbles
    return 'kd';                                                  // Def Down
  };
  const rank={kd:3,push:2,to:1};
  const faces=[0,1,2,3,4,5].map(face);
  const pKd1=faces.filter(x=>x==='kd').length/6;
  const pSafe1=faces.filter(x=>x!=='to').length/6;
  const pTo1=faces.filter(x=>x==='to').length/6;
  let kd,safe,to;
  if(who==='def'){
    // Defender picks the worst result for attacker
    kd=Math.pow(pKd1,dice);
    safe=Math.pow(pSafe1,dice);
    to=1-safe;
  }else{
    // Attacker picks the best result (1D, 2D, 3D)
    kd=1-Math.pow(1-pKd1,dice);
    to=Math.pow(pTo1,dice);
    safe=1-to;
  }
  const hasBrawler=!trS.blitz&&trHasAct(att,'Brawler')&&who!=='def';
  return {kd,safe,to,kdRR:1-(1-kd)*(1-kd),toRR:to*to,hasBrawler,faces,rank};
}
function trBlock(att,def){
  const A=trAssists(att,def),oa=A.off.filter(x=>x.ok).length,da=A.def.filter(x=>x.ok).length,horns=trS.blitz&&trHasAct(att,'Horns')?1:0;
  const sa=att.st+horns+oa,sd=def.st+da;
  const dice=sa===sd?1:sa>sd?(sa>2*sd?3:2):(sd>2*sa?3:2),who=sa===sd?'':sa>sd?'att':'def';
  const odds=trBlockOdds(dice,who,att,def);
  const dauntRaw=trHasAct(att,'Dauntless')&&att.st<def.st?def.st-att.st+1:0;
  const daunt=dauntRaw?{need:dauntRaw>6?7:Math.max(2,dauntRaw),p:dauntRaw>6?0:(7-Math.max(2,dauntRaw))/6}:null;
  return {A,oa,da,horns,sa,sd,dice,who,odds,daunt};
}

function trPush(att,tgt){
  const jugg=trS.blitz&&trHasAct(att,'Juggernaut');
  const standFirm=trHasAct(tgt,'Stand Firm')&&!jugg;
  const grab=!trS.blitz&&trHasAct(att,'Grab');
  const grabBlocked=trS.blitz&&trHasAct(att,'Grab');
  const sidestepCancelled=trHasAct(tgt,'Sidestep')&&trHasAct(att,'Grab');
  const sidestep=trHasAct(tgt,'Sidestep')&&!trHasAct(att,'Grab');
  const fend=trHasAct(tgt,'Fend')&&!jugg;
  const frenzy=trHasAct(att,'Frenzy');

  const adjEmpty=[];
  for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
    if(!dx&&!dy)continue;
    const x=tgt.x+dx,y=tgt.y+dy;
    if(trIn(x,y)&&!trAt(x,y))adjEmpty.push([x,y]);
  }
  const raw3=trPushSquares(att,tgt);
  const open3=raw3.filter(([x,y])=>trIn(x,y)&&!trAt(x,y));
  const crowd3=raw3.filter(([x,y])=>!trIn(x,y));
  const occ3=raw3.filter(([x,y])=>trIn(x,y)&&trAt(x,y));

  let mode='normal',sqs=[],chooser='att';
  if(grab&&crowd3.length&&!open3.length){
    // Grab is optional: blocker can decline Grab to Crowd Surf, OR use Grab for any empty adjacent square!
    mode='crowd';
    sqs=[...crowd3.map(([x,y])=>({x,y,kind:'crowd'})),...adjEmpty.map(([x,y])=>({x,y,kind:'free'})),...occ3.map(([x,y])=>({x,y,kind:'chain',p:trAt(x,y)}))];
  }else if((grab||sidestep)&&adjEmpty.length){
    mode=grab?'grab':'sidestep';
    chooser=grab?'att':'def';
    sqs=adjEmpty.map(([x,y])=>({x,y,kind:'free'}));
  }else if(open3.length){
    sqs=open3.map(([x,y])=>({x,y,kind:'free'}));
  }else if(crowd3.length){
    mode='crowd';
    sqs=[...crowd3.map(([x,y])=>({x,y,kind:'crowd'})),...occ3.map(([x,y])=>({x,y,kind:'chain',p:trAt(x,y)}))];
  }else{
    mode='chain';
    sqs=occ3.map(([x,y])=>({x,y,kind:'chain',p:trAt(x,y)}));
  }
  let chain=null;
  const explicitChain=trS.sq&&sqs.find(s=>s.kind==='chain'&&s.x===trS.sq[0]&&s.y===trS.sq[1]);
  const chainPick=explicitChain||(mode==='chain'?sqs.find(s=>s.kind==='chain'):null);
  if(chainPick){
    const p2=chainPick.p,ss=trHasAct(p2,'Sidestep');
    const adj2=[];
    if(ss){
      for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
        if(!dx&&!dy)continue;
        const x=p2.x+dx,y=p2.y+dy;
        if(trIn(x,y)&&!trAt(x,y))adj2.push([x,y]);
      }
    }
    const r2=trPushSquares(tgt,p2);
    const o2=ss&&adj2.length?adj2:r2.filter(([x,y])=>trIn(x,y)&&!trAt(x,y));
    const c2=ss&&adj2.length?[]:r2.filter(([x,y])=>!trIn(x,y));
    const k2=ss&&adj2.length?[]:r2.filter(([x,y])=>trIn(x,y)&&trAt(x,y));
    chain={p:p2,sf:trHasAct(p2,'Stand Firm'),ss:ss&&adj2.length>0,open:o2,crowd:c2,occ:k2};
  }
  return {mode,chooser,sqs,standFirm,jugg,grab,grabBlocked,sidestep,sidestepTrapped:sidestep&&!adjEmpty.length,sidestepCancelled,fend,frenzy,chain,hasGrabSurf:grab&&crowd3.length&&!open3.length&&adjEmpty.length>0};
}

const trDist=d=>d[1]?`${d[0]} squares one way, ${d[1]} the other`:`${d[0]} square${d[0]===1?'':'s'} in a straight line`;
function trPass(th,sq){
  const dx=Math.abs(sq[0]-th.x),dy=Math.abs(sq[1]-th.y),d=[Math.max(dx,dy),Math.min(dx,dy)],band=trBand(dx,dy),mods=[];
  if(!band)return {d,band:null};
  const blizzBlocked=trS.blizz&&band[2]<=-2;
  mods.push([band[2],band[1]]);
  const mk=trMarkers(th,th.team,null);
  if(mk.length)mods.push(trHasAct(th,'Nerves of Steel')?[0,`${trSkLink('Nerves of Steel')}: no penalty for being marked`]:[-mk.length,`marked by ${mk.length} opposing player${mk.length===1?'':'s'}`]);
  if(trHasAct(th,'Accurate')&&band[2]>=-1)mods.push([1,trSkLink('Accurate')]);
  if(trHasAct(th,'Cannoneer')&&band[2]<=-2)mods.push([1,`${trSkLink('Cannoneer')} (Long / Long Bomb)`]);
  if(trS.sunny)mods.push([-1,'Very Sunny']);
  const dp=trNear3(th,th.team,'Disturbing Presence');if(dp)mods.push([-dp,`${dp} opposing ${trSkLink('Disturbing Presence')} within 3 squares`]);
  const totMod=mods.reduce((s,m)=>s+m[0],0);
  const t=th.pa?trNeed(th.pa,totMod):null;
  // BB2025 Nov/Dec 2026 Errata 3-way pass split: natural 1 or modified <= 0 = Fumble; natural 6 or modified >= PA = Accurate; else Inaccurate
  let split=null;
  if(th.pa&&!blizzBlocked){
    let acc=0,inacc=0,fum=0;
    for(let r=1;r<=6;r++){
      if(r===1)fum++;
      else if(r===6||r+totMod>=th.pa)acc++;
      else if(r+totMod<=0)fum++;
      else inacc++;
    }
    split={acc:acc/6,inacc:inacc/6,fum:fum/6};
  }
  const c=trAt(sq[0],sq[1]);let catcher=null;
  if(c&&c!==th){const cm=[],ck=trMarkers(c,c.team,null);
    if(ck.length)cm.push(trHasAct(c,'Nerves of Steel')?[0,`${trSkLink('Nerves of Steel')}: no penalty for being marked`]:[-ck.length,`marked by ${ck.length} opposing player${ck.length===1?'':'s'}`]);
    if(trHas(c,'Extra Arms'))cm.push([1,trSkLink('Extra Arms')]);
    if(trHasAct(c,'Diving Catch'))cm.push([1,`${trSkLink('Diving Catch')} (in the target square)`]);
    if(trS.rain)cm.push([-1,'Pouring Rain']);
    const cdp=trNear3(c,c.team,'Disturbing Presence');if(cdp)cm.push([-cdp,`${cdp} opposing ${trSkLink('Disturbing Presence')} within 3 squares`]);
    catcher={p:c,down:!trActive(c),dist:!!c.dist&&!c.down,mods:cm,t:trNeed(c.ag,cm.reduce((s,m)=>s+m[0],0)),rr:trHasAct(c,'Catch')}}
  const cloud=trHasAct(th,'Cloud Burster');
  const ints=trS.pl.filter(o=>o.team!==th.team&&trActive(o)&&!(o.x===sq[0]&&o.y===sq[1])&&trUnderRuler(th,{x:sq[0],y:sq[1]},o)).map(o=>{
    const im=[[TR_RULES.intercept,'intercepting']],ok=trMarkers(o,o.team,null);
    if(ok.length)im.push([-ok.length,`marked by ${ok.length} player${ok.length===1?'':'s'}`]);
    if(trHas(o,'Extra Arms'))im.push([1,trSkLink('Extra Arms')]);
    if(trHas(o,'Very Long Legs'))im.push([2,trSkLink('Very Long Legs')]);
    if(trHas(o,'Stunty'))im.push([-1,trSkLink('Stunty')]);
    if(trS.rain)im.push([-1,'Pouring Rain']);
    const odp=trNear3(o,o.team,'Disturbing Presence');if(odp)im.push([-odp,`${odp} ${trSkLink('Disturbing Presence')} within 3 squares`]);
    return {p:o,mods:im,t:trNeed(o.ag,im.reduce((s,m)=>s+m[0],0)),blocked:cloud&&!trHas(o,'Very Long Legs')}});
  return {d,band,blizzBlocked,mods,totMod,t,split,rr:trHasAct(th,'Pass'),safe:trHasAct(th,'Safe Pass'),catcher,ints};
}

function trFoul(att,tgt){
  const off=trS.pl.filter(q=>q.team===att.team&&q!==att&&trActive(q)&&trAdj(q,tgt)).map(q=>{
    const other=trMarkers(q,q.team,tgt);
    const defenBy=other.filter(o=>trHasAct(o,'Defensive'));
    const defen=defenBy.length>0;
    const hasBoot=trHas(q,'Put the Boot In');
    const boot=hasBoot&&!defen;
    return {q,ok:!other.length||boot,other,boot,defen:hasBoot&&defen,defenBy};
  });
  const def=trS.pl.filter(q=>q.team===tgt.team&&q!==tgt&&trActive(q)&&trAdj(q,att)).map(q=>{
    const other=trMarkers(q,q.team,att);
    return {q,ok:!other.length,other};
  });
  const oa=off.filter(x=>x.ok).length,da=def.filter(x=>x.ok).length;
  const dp=trHasAct(att,'Dirty Player')?1:0;
  const av=tgt.av||9;
  const net=oa-da;
  const needBase=Math.max(2,av-net);
  const needDP=dp?Math.max(2,av-net-1):null;
  const lone=trHasAct(att,'Lone Fouler')&&oa===0&&da===0;
  const sneaky=trHasAct(att,'Sneaky Git');
  return {off,def,oa,da,dp,av,net,needBase,needDP,pBase:tr2D6Prob(needBase),pDP:needDP!=null?tr2D6Prob(needDP):null,lone,sneaky};
}

function trPickup(p,sq){
  const ball={x:sq[0],y:sq[1]};
  const occ=trAt(sq[0],sq[1]);
  const mk=trMarkers(ball,p.team,null);
  const near2=trNear(ball,p.team,2);
  const big=trHas(p,'Big Hand');
  const mods=[];
  if(mk.length)mods.push(big?[0,`${trSkLink('Big Hand')}: ignores ${mk.length} opposing tackle zone${mk.length===1?'':'s'}`]:[-mk.length,`marked by ${mk.length} opposing player${mk.length===1?'':'s'} on the ball`]);
  if(trS.rain)mods.push(big?[0,`${trSkLink('Big Hand')}: ignores Pouring Rain`]:[-1,'Pouring Rain']);
  if(trHas(p,'Extra Arms'))mods.push([1,trSkLink('Extra Arms')]);
  const t=trNeed(p.ag,mods.reduce((s,m)=>s+m[0],0));
  const secOk=near2.length===0&&!(occ&&occ!==p);
  const secRoll=trNeed(2,trS.rain&&!big?-1:0);
  return {occ:occ&&occ!==p?occ:null,mods,t,rr:trHasAct(p,'Sure Hands'),secOk,near2,secRoll,big};
}

/* ---- drawing ---- */
const trNarrow=()=>matchMedia('(max-width:620px)').matches;
const trXY=(x,y)=>trNarrow()?[y,x]:[x,y];

function trRoleLabel(p){
  const m=trS.mode;
  if(p.id===trS.sel){
    return {tz:'ACTIVE',dodge:'DODGER',jump:trHas(p,'Pogo')?'POGO':trHas(p,'Leap')?'LEAPER':'JUMPER',block:'BLOCKER',push:'BLOCKER',pass:'THROWER',foul:'FOULER',pickup:'CARRIER'}[m]||'ACTIVE';
  }
  if(p.id===trS.tgt&&(m==='block'||m==='push'||m==='foul'))return 'TARGET';
  if(m==='pass'&&trS.sq&&trS.sq[0]===p.x&&trS.sq[1]===p.y)return 'CATCHER';
  if(p.id===trS.ed)return 'EDIT';
  return '';
}

function trBoard(){
  const nar=trNarrow(),colsN=nar?TR_H:TR_W,rowsN=nar?TR_W:TR_H,C=TR_C,W=colsN*C,H=rowsN*C;
  const sel=trS.pl.find(p=>p.id===trS.sel),tgt=trS.pl.find(p=>p.id===trS.tgt);
  const bg=[],cells=[],marks=[],over=[],tags=[];

  // Stadium mowed grass stripes + subtle pitch chalk markings
  for(let i=0;i<colsN;i++)bg.push(`<rect x="${i*C}" y="0" width="${C}" height="${H}" fill="${i%2?'#29693a':'#307442'}"/>`);
  if(!nar){
    const losX=(TR_W/2)*C,wzTop=2*C,wzBot=(TR_H-2)*C;
    bg.push(`<g class="trchalk" pointer-events="none"><line x1="${losX}" y1="0" x2="${losX}" y2="${H}"/><line x1="0" y1="${wzTop}" x2="${W}" y2="${wzTop}" stroke-dasharray="6 5"/><line x1="0" y1="${wzBot}" x2="${W}" y2="${wzBot}" stroke-dasharray="6 5"/><circle cx="${losX}" cy="${H/2}" r="${C*1.35}"/><circle cx="${losX}" cy="${H/2}" r="3" fill="rgba(255,255,255,.28)"/></g>`);
  }else{
    const losY=(TR_W/2)*C,wzL=2*C,wzR=(TR_H-2)*C;
    bg.push(`<g class="trchalk" pointer-events="none"><line x1="0" y1="${losY}" x2="${W}" y2="${losY}"/><line x1="${wzL}" y1="0" x2="${wzL}" y2="${H}" stroke-dasharray="6 5"/><line x1="${wzR}" y1="0" x2="${wzR}" y2="${H}" stroke-dasharray="6 5"/><circle cx="${W/2}" cy="${losY}" r="${C*1.35}"/><circle cx="${W/2}" cy="${losY}" r="3" fill="rgba(255,255,255,.28)"/></g>`);
  }

  // Precompute mode overlays
  const tz={h:{},a:{}};
  for(const p of trS.pl)if(trActive(p))for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if((dx||dy)&&trIn(p.x+dx,p.y+dy)){const k=(p.x+dx)+','+(p.y+dy);tz[p.team][k]=(tz[p.team][k]||0)+1}

  let dodge=null;
  if(trS.mode==='dodge'&&sel&&trActive(sel)){
    dodge={};
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
      const x=sel.x+dx,y=sel.y+dy;
      if((dx||dy)&&trIn(x,y)&&!trAt(x,y))dodge[x+','+y]=trDodge(sel,x,y);
    }
  }
  const jumps=trS.mode==='jump'&&sel&&trActive(sel)?trJumpTargets(sel):null;

  // Grid cells + TZ / Dodge / Jump marks
  for(let y=0;y<TR_H;y++)for(let x=0;x<TR_W;x++){
    const [X,Y]=trXY(x,y),k=x+','+y;
    let fill='';
    if(trS.mode==='tz'){
      const h=tz.h[k]||0,a=tz.a[k]||0;
      if(h&&a)fill='url(#trBoth)';
      else if(h)fill=['rgba(220,62,54,.28)','rgba(220,62,54,.48)','rgba(220,62,54,.66)'][Math.min(h,3)-1];
      else if(a)fill=['rgba(52,118,238,.28)','rgba(52,118,238,.48)','rgba(52,118,238,.66)'][Math.min(a,3)-1];
    }
    cells.push(`<rect class="trc" data-x="${x}" data-y="${y}" x="${X*C}" y="${Y*C}" width="${C}" height="${C}"${fill?` style="fill:${fill}"`:''}/>`);
    if(trS.mode==='tz'&&(tz.h[k]||tz.a[k])&&!trAt(x,y)){
      const h=tz.h[k]||0,a=tz.a[k]||0,lbl=h&&a?`${h}·${a}`:String(h||a);
      marks.push(`<rect class="trtzp" x="${X*C+C/2-(lbl.length>1?13:9)}" y="${Y*C+C/2-8.5}" width="${lbl.length>1?26:18}" height="17" rx="8.5"/><text class="trn" x="${X*C+C/2}" y="${Y*C+C/2+4.5}">${lbl}</text>`);
    }
    if(dodge&&dodge[k]){
      const d=dodge[k],isOn=trS.sq&&trS.sq[0]===x&&trS.sq[1]===y;
      marks.push(`<rect class="trdg${d.free?' free':d.t.roll>=5?' hard':d.t.roll>=4?' mid':''}${isOn?' on':''}" x="${X*C+3}" y="${Y*C+3}" width="${C-6}" height="${C-6}" rx="8"/><text class="trdn" x="${X*C+C/2}" y="${Y*C+C/2+5.5}">${d.free?'–':d.t.roll+'+'}</text>`);
    }
    if(jumps&&jumps[k]){
      const j=jumps[k],isOn=trS.sq&&trS.sq[0]===x&&trS.sq[1]===y;
      marks.push(`<rect class="trdg trjmp${j.t.roll>=5?' hard':j.t.roll>=4?' mid':''}${isOn?' on':''}" x="${X*C+3}" y="${Y*C+3}" width="${C-6}" height="${C-6}" rx="8"/><text class="trdn" x="${X*C+C/2}" y="${Y*C+C/2+5.5}">${j.t.roll}+</text>`);
    }
  }

  // Jump arc from jumper to chosen landing square (ends cleanly at landing tile edge so roll number stays clear)
  if(trS.mode==='jump'&&sel&&jumps&&trS.sq){
    const j=jumps[trS.sq[0]+','+trS.sq[1]];
    if(j){
      const [sx,sy]=trXY(sel.x,sel.y),[tx,ty]=trXY(j.x,j.y);
      const x1=sx*C+C/2,y1=sy*C+C/2,x2=tx*C+C/2,y2=ty*C+C/2;
      const dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy)||1;
      const ax=x1+(dx/L)*12,ay=y1+(dy/L)*12,bx=x2-(dx/L)*14,by=y2-(dy/L)*14;
      const mx=(ax+bx)/2,my=(ay+by)/2-22;
      over.push(`<path class="trarc" d="M${ax.toFixed(1)} ${ay.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}" marker-end="url(#trArrG)"/>`);
    }
  }

  // Passing range bands + physical-width translucent Range Ruler!
  if(trS.mode==='pass'&&sel&&trActive(sel)){
    const [sx,sy]=trXY(sel.x,sel.y);
    for(let y=0;y<TR_H;y++)for(let x=0;x<TR_W;x++){
      const b=trBand(x-sel.x,y-sel.y);if(!b)continue;
      const [X,Y]=trXY(x,y);
      over.push(`<rect class="trband ${b[0]}${trS.blizz&&b[2]<=-2?' blizz':''}" x="${X*C+1}" y="${Y*C+1}" width="${C-2}" height="${C-2}" rx="2"><title>${esc(b[1])}</title></rect><text class="trbl" x="${X*C+4}" y="${Y*C+11}">${b[0]}</text>`);
    }
    if(trS.sq){
      const [tx,ty]=trXY(trS.sq[0],trS.sq[1]),R=trPass(sel,trS.sq);
      const x1=sx*C+C/2,y1=sy*C+C/2,x2=tx*C+C/2,y2=ty*C+C/2;
      const len=Math.hypot(x2-x1,y2-y1),ang=Math.atan2(y2-y1,x2-x1)*180/Math.PI;
      const rw=TR_RULES.ruler*2*C; // exact 1-square physical ruler width
      const okPass=!!(R.band&&!R.blizzBlocked&&sel.pa);
      // Highlight interceptable opponents under the ruler
      if(okPass)for(const i of R.ints||[]){
        const [ix,iy]=trXY(i.p.x,i.p.y);
        over.push(`<rect class="trint${i.blocked?' blk':''}" x="${ix*C+2}" y="${iy*C+2}" width="${C-4}" height="${C-4}" rx="8"/>`);
      }
      // Physical translucent Range Ruler strip rotated along throw axis
      if(len>1){
        const ticks=[[3.5,'Q'],[6.5,'S'],[10.5,'L'],[13,'B']].filter(([d])=>d*C<len-8).map(([d,ch])=>
          `<line x1="${(d*C).toFixed(1)}" y1="${(-rw/2).toFixed(1)}" x2="${(d*C).toFixed(1)}" y2="${(rw/2).toFixed(1)}" class="trrtick"/><text class="trrtxt" x="${(d*C-3.5).toFixed(1)}" y="${(rw/2-3).toFixed(1)}">${ch}</text>`
        ).join('');
        over.push(`<g class="trruler${R.band&&!R.blizzBlocked?'':' far'}" transform="translate(${x1} ${y1}) rotate(${ang.toFixed(2)})" pointer-events="none">`+
          `<rect class="trrbody" x="0" y="${(-rw/2).toFixed(1)}" width="${len.toFixed(1)}" height="${rw.toFixed(1)}" rx="5"/>`+
          `<line class="trredge" x1="0" y1="${(-rw/2).toFixed(1)}" x2="${len.toFixed(1)}" y2="${(-rw/2).toFixed(1)}"/>`+
          `<line class="trredge" x1="0" y1="${(rw/2).toFixed(1)}" x2="${len.toFixed(1)}" y2="${(rw/2).toFixed(1)}"/>`+
          `${ticks}`+
          `<line class="trline${R.band&&!R.blizzBlocked?'':' far'}" x1="0" y1="0" x2="${len.toFixed(1)}" y2="0"/>`+
          `</g>`);
      }
      over.push(`<rect class="trsq" x="${tx*C+4}" y="${ty*C+4}" width="${C-8}" height="${C-8}" rx="6"/>`);
    }
  }

  // Blocking assist lines
  if(trS.mode==='block'&&sel&&tgt&&trAdj(sel,tgt)&&sel.team!==tgt.team&&trActive(sel)&&trUp(tgt)){
    const R=trBlock(sel,tgt),ln=(a,b,cl)=>{const [ax,ay]=trXY(a.x,a.y),[bx,by]=trXY(b.x,b.y);return `<line class="${cl}" x1="${ax*C+C/2}" y1="${ay*C+C/2}" x2="${bx*C+C/2}" y2="${by*C+C/2}"/>`};
    over.push(ln(sel,tgt,'trblk'));
    for(const x of R.A.off)over.push(ln(x.q,tgt,x.ok?'trast':'trast no'));
    for(const x of R.A.def)over.push(ln(x.q,sel,x.ok?'trast d':'trast d no'));
  }

  // Pushbacks, Chain Pushes & Crowd Surfs
  if(trS.mode==='push'&&sel&&tgt&&trAdj(sel,tgt)&&sel.team!==tgt.team&&trActive(sel)&&trUp(tgt)){
    const R=trPush(sel,tgt),[ax,ay]=trXY(sel.x,sel.y),[tx,ty]=trXY(tgt.x,tgt.y);
    over.push(`<line class="trblk" x1="${ax*C+C/2}" y1="${ay*C+C/2}" x2="${tx*C+C/2}" y2="${ty*C+C/2}"/>`);
    const arrow=(fx,fy,gx,gy,cl,mk)=>{
      const x1=fx*C+C/2,y1=fy*C+C/2,x2=gx*C+C/2,y2=gy*C+C/2;
      const dx=x2-x1,dy=y2-y1,L=Math.hypot(dx,dy)||1;
      const sx=x1+(dx/L)*15,sy=y1+(dy/L)*15,ex=x2-(dx/L)*9,ey=y2-(dy/L)*9;
      return `<line class="${cl}" x1="${sx.toFixed(1)}" y1="${sy.toFixed(1)}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" marker-end="url(#${mk})"/>`;
    };
    const surfPts=[];
    for(const s of R.sqs){
      const [sx,sy]=trXY(s.x,s.y);
      if(s.kind==='free'){
        over.push(`<rect class="trpush${R.mode==='sidestep'||R.mode==='grab'||R.hasGrabSurf?' spec':''}" x="${sx*C+3}" y="${sy*C+3}" width="${C-6}" height="${C-6}" rx="7"/>`);
        over.push(arrow(tx,ty,sx,sy,'trparr','trArrW'));
      }else if(s.kind==='chain'){
        const isPick=R.chain&&R.chain.p===s.p;
        over.push(`<rect class="trpush chain${isPick?' on':''}" x="${sx*C+3}" y="${sy*C+3}" width="${C-6}" height="${C-6}" rx="7"/>`);
        over.push(arrow(tx,ty,sx,sy,'trparr chain','trArrG'));
      }else if(s.kind==='crowd'){
        const cx=Math.max(6,Math.min(W-6,sx*C+C/2)),cy=Math.max(6,Math.min(H-6,sy*C+C/2));
        over.push(`<line class="trparr surf" x1="${tx*C+C/2}" y1="${ty*C+C/2}" x2="${cx}" y2="${cy}" marker-end="url(#trArrR)"/>`);
        surfPts.push([cx,cy]);
      }
    }
    if(R.chain&&!R.chain.sf){
      const [px,py]=trXY(R.chain.p.x,R.chain.p.y);
      for(const [nx,ny] of R.chain.open){
        const [gx,gy]=trXY(nx,ny);
        over.push(`<rect class="trpush" x="${gx*C+3.5}" y="${gy*C+3.5}" width="${C-7}" height="${C-7}" rx="7"/>`);
        over.push(arrow(px,py,gx,gy,'trparr','trArrW'));
      }
      if(!R.chain.open.length)for(const [nx,ny] of R.chain.crowd){
        const [gx,gy]=trXY(nx,ny);
        const cx=Math.max(6,Math.min(W-6,gx*C+C/2)),cy=Math.max(6,Math.min(H-6,gy*C+C/2));
        over.push(`<line class="trparr surf" x1="${px*C+C/2}" y1="${py*C+C/2}" x2="${cx}" y2="${cy}" marker-end="url(#trArrR)"/>`);
        surfPts.push([cx,cy]);
      }
    }
    if(surfPts.length){
      const sx=surfPts.reduce((a,p)=>a+p[0],0)/surfPts.length,sy=surfPts.reduce((a,p)=>a+p[1],0)/surfPts.length;
      const vert=sx<=10||sx>=W-10;
      if(vert){
        const bx=sx<=10?8:W-8,by=Math.max(38,Math.min(H-38,sy));
        tags.push(`<g class="trtag" transform="translate(${bx} ${by.toFixed(1)}) rotate(${sx<=10?-90:90})"><rect class="trsurf" x="-34" y="-7" width="68" height="14" rx="4"/><text class="trsurft" y="3">CROWD SURF!</text></g>`);
      }else{
        let bx=Math.max(36,Math.min(W-36,sx));
        const by=sy<=10?9:H-9;
        // Shift horizontally if a top/bottom edge player badge sits directly beneath CROWD SURF!
        const edgeRow=sy<=10?0:rowsN-1;
        const clash=trS.pl.find(p=>{const [px,py]=trXY(p.x,p.y);return py===edgeRow&&Math.abs(px*C+C/2-bx)<40});
        if(clash){
          const [px]=trXY(clash.x,clash.y),pcx=px*C+C/2;
          bx=pcx<W/2?Math.min(W-36,pcx+54):Math.max(36,pcx-54);
        }
        tags.push(`<g class="trtag" transform="translate(${bx.toFixed(1)} ${by})"><rect class="trsurf" x="-34" y="-7" width="68" height="14" rx="4"/><text class="trsurft" y="3">CROWD SURF!</text></g>`);
      }
    }
  }

  // Fouling lines
  if(trS.mode==='foul'&&sel&&tgt&&trAdj(sel,tgt)&&sel.team!==tgt.team&&trActive(sel)&&tgt.down){
    const R=trFoul(sel,tgt),ln=(a,b,cl)=>{const [ax,ay]=trXY(a.x,a.y),[bx,by]=trXY(b.x,b.y);return `<line class="${cl}" x1="${ax*C+C/2}" y1="${ay*C+C/2}" x2="${bx*C+C/2}" y2="${by*C+C/2}"/>`};
    over.push(ln(sel,tgt,'trfoul'));
    for(const x of R.off)over.push(ln(x.q,tgt,x.ok?'trast':'trast no'));
    for(const x of R.def)over.push(ln(x.q,sel,x.ok?'trast d':'trast d no'));
  }

  // Pick-up & Secure the Ball 2-square exclusion zone + ball graphic
  if(trS.mode==='pickup'&&trS.sq){
    const [bx,by]=trS.sq,[BX,BY]=trXY(bx,by);
    const R=sel&&trActive(sel)?trPickup(sel,trS.sq):null;
    for(let y=0;y<TR_H;y++)for(let x=0;x<TR_W;x++){
      if(trCheb({x,y},{x:bx,y:by})<=2){
        const [X,Y]=trXY(x,y);
        over.push(`<rect class="trsec${R&&!R.secOk?' bad':''}" x="${X*C+1}" y="${Y*C+1}" width="${C-2}" height="${C-2}" rx="3"/>`);
      }
    }
    if(R)for(const o of R.near2){const [ox,oy]=trXY(o.x,o.y);over.push(`<rect class="trint blk" x="${ox*C+2}" y="${oy*C+2}" width="${C-4}" height="${C-4}" rx="7"/>`)}
    const hasOcc=!!trAt(bx,by);
    const bcx=BX*C+C/2+(hasOcc?11:0),bcy=BY*C+C/2+(hasOcc?11:0);
    const ballSvg=`<g class="trball" transform="translate(${bcx} ${bcy})${hasOcc?' scale(0.82)':''}" pointer-events="none"><ellipse cx="0" cy="4" rx="10" ry="3.8" fill="rgba(0,0,0,.32)"/><ellipse cx="0" cy="0" rx="10" ry="6" transform="rotate(-24)" fill="#8c4a1c" stroke="#f7e7c4" stroke-width="1.3"/><path d="M-4.5 -1.8L4.5 1.8M-2 -3.6L0 1M1 -2L3 2.5" stroke="#f7e7c4" stroke-width="1.15" stroke-linecap="round"/></g>`;
    (hasOcc?tags:over).push(ballSvg);
  }

  // Distinct square highlights for Acting / Target / Editing (clean, non-colliding!)
  for(const p of trS.pl){
    const [X,Y]=trXY(p.x,p.y);
    const isSel=p.id===trS.sel;
    const isTgt=p.id===trS.tgt&&(trS.mode==='block'||trS.mode==='push'||trS.mode==='foul');
    const isCatch=trS.mode==='pass'&&trS.sq&&trS.sq[0]===p.x&&trS.sq[1]===p.y&&!isSel;
    const isEd=p.id===trS.ed&&!isSel&&!isTgt&&!isCatch;
    if(isSel)over.push(`<rect class="trhi sel" x="${X*C+2}" y="${Y*C+2}" width="${C-4}" height="${C-4}" rx="8"/>`);
    else if(isTgt)over.push(`<rect class="trhi tgt" x="${X*C+2}" y="${Y*C+2}" width="${C-4}" height="${C-4}" rx="8"/>`);
    else if(isCatch)over.push(`<rect class="trhi catch" x="${X*C+2}" y="${Y*C+2}" width="${C-4}" height="${C-4}" rx="8"/>`);
    else if(isEd)over.push(`<rect class="trhi ed" x="${X*C+2}" y="${Y*C+2}" width="${C-4}" height="${C-4}" rx="8"/>`);
  }

  // Players layer (cleanly centered tokens; skill tabs & role pills live in top layer so drag hitboxes stay exact!)
  const pls=trS.pl.map(p=>{
    const [X,Y]=trXY(p.x,p.y),cx=X*C+C/2,cy=Y*C+C/2,mk=trUp(p)&&trMarkers(p,p.team,null).length,sk=(p.sk||[]);
    const lab=`${trName(p)}, ST ${p.st}, AG ${p.ag}+, PA ${p.pa?p.pa+'+':'–'}, AV ${p.av||9}+${p.down?', prone (no tackle zone)':p.dist?', distracted (no tackle zone)':''}${mk?', marked':''}${sk.length?', '+sk.join(', '):''}`;
    const isSel=p.id===trS.sel,isTgt=p.id===trS.tgt&&(trS.mode==='block'||trS.mode==='push'||trS.mode==='foul'),isEd=p.id===trS.ed&&!isSel&&!isTgt;
    const role=trRoleLabel(p);

    // Skill name pill tab (placed above player, or below if on top edge row Y === 0)
    if(sk.length){
      const txt=trSkillLabel(sk),tw=Math.max(26,Math.min(88,txt.length*4.4+8));
      const tx=Math.max(tw/2+1,Math.min(W-tw/2-1,cx));
      const ty=Y===0?cy+17.5:cy-17.5;
      tags.push(`<g class="trtag" data-tag-pid="${esc(p.id)}" transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)})"><rect class="trsktab" x="${(-tw/2).toFixed(1)}" y="-5.8" width="${tw.toFixed(1)}" height="11.6" rx="5.8"/><text class="trskt" y="2.8">${esc(txt)}</text></g>`);
    }
    // Crisp role micro-badge tucked opposite the skill tab so they never collide on top or bottom rows
    if(role){
      const rw=Math.max(32,role.length*4.5+8);
      const rx=Math.max(rw/2+2,Math.min(W-rw/2-2,cx));
      const ry=Y===0?(sk.length?cy-15.5:cy+16.5):Y===rowsN-1?(sk.length?cy+16.5:cy-15.5):cy+16.5;
      const rcls=isSel?'sel':isTgt?'tgt':role==='CATCHER'?'catch':'ed';
      tags.push(`<g class="trtag" data-tag-pid="${esc(p.id)}" transform="translate(${rx.toFixed(1)} ${ry.toFixed(1)})"><rect class="trrole ${rcls}" x="${(-rw/2).toFixed(1)}" y="-5" width="${rw.toFixed(1)}" height="10" rx="5"/><text class="trrolet ${rcls}" y="2.6">${esc(role)}</text></g>`);
    }

    // Corner danger brackets for Marked (.trmk) — far outside the disc so zero ring collisions!
    const mkSvg=mk?`<path class="trmk" d="M-17.5 -11v-4.5a2 2 0 0 1 2-2h4.5M11 -17.5h4.5a2 2 0 0 1 2 2v4.5M17.5 11v4.5a2 2 0 0 1-2 2h-4.5M-11 17.5h-4.5a2 2 0 0 1-2-2v-4.5"/>`:'';
    const distSvg=p.dist&&!p.down?`<circle class="trdist-b" cx="11" cy="-10" r="6"/><text class="trdist-t" x="11" y="-7.2">?</text>`:'';
    return `<g class="trpl${p.down?' down':p.dist?' dist':''}${isSel?' sel':isEd?' ed':''}${isTgt?' tgt':''}" data-pid="${esc(p.id)}" tabindex="0" role="button" aria-label="${esc(lab)}" transform="translate(${cx} ${cy})"><title>${esc(lab)}</title>`+
      `<rect class="trhit" x="-20" y="-20" width="40" height="40" fill="transparent" pointer-events="all"/>`+
      `${p.down?'':'<ellipse class="trsh" cx="0" cy="4" rx="13.5" ry="11.5"/>'}${mkSvg}`+
      `<circle class="trb" r="13.5" fill="url(#trG${p.team})"/><circle class="trrim" r="13.5"/>`+
      `<text class="trt" y="5">${esc(p.id.slice(1))}</text>`+
      `${p.down?'<path class="trdown" d="M-9.5 -9.5L9.5 9.5M9.5 -9.5L-9.5 9.5"/>':distSvg}</g>`;
  }).join('');

  return `<svg class="trboard${trMoveOn?' is-move':''}" id="trBoard" viewBox="0 0 ${W} ${H}" role="group" aria-label="Training pitch, ${TR_W} by ${TR_H} squares"><defs>
    <pattern id="trBoth" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="10" fill="rgba(52,118,238,.44)"/><rect width="5" height="10" fill="rgba(220,62,54,.44)"/></pattern>
    <radialGradient id="trGh" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#e34a43"/><stop offset="100%" stop-color="${TR_SIDE.h.c2}"/></radialGradient>
    <radialGradient id="trGa" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#4882f2"/><stop offset="100%" stop-color="${TR_SIDE.a.c2}"/></radialGradient>
    <marker id="trArrW" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 1L10 5L0 9z" fill="#fff"/></marker>
    <marker id="trArrG" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 1L10 5L0 9z" fill="#ffd85a"/></marker>
    <marker id="trArrR" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 1L10 5L0 9z" fill="#ff5a60"/></marker>
  </defs>
  <rect class="trpitch" width="${W}" height="${H}"/>${bg.join('')}${cells.join('')}${marks.join('')}${over.join('')}<rect id="trDrop" class="trdrop" x="0" y="0" width="${C-4}" height="${C-4}" rx="8" style="display:none"/>${pls}<g class="trtags" pointer-events="none">${tags.join('')}</g></svg>`;
}

/* ---- live dice simulator ---- */
const trD6=()=>1+Math.floor(Math.random()*6);
const TR_BFACES=['Skull','Both Down','Push','Push','Def Stumbles','Pow!'];
function trSimRoll(){
  const sel=trS.pl.find(p=>p.id===trS.sel),tgt=trS.pl.find(p=>p.id===trS.tgt),m=trS.mode;
  trLastRoll=null;
  if(!sel||!trActive(sel))return;
  if(m==='dodge'){
    const sq=trS.sq&&trAdj(sel,{x:trS.sq[0],y:trS.sq[1]})&&!trAt(trS.sq[0],trS.sq[1])?trS.sq:null;
    if(!sq||!trMarkers(sel,sel.team,null).length)return;
    const d=trDodge(sel,sq[0],sq[1]);
    const r1=trD6(),ok1=r1!==1&&(r1===6||r1>=d.t.roll);
    if(ok1){trLastRoll={mode:m,cls:'good',res:`Rolled ${r1} — Dodged!`,detail:`Needed ${d.t.roll}+`};return}
    if(d.rr){
      const r2=trD6(),ok2=r2!==1&&(r2===6||r2>=d.t.roll);
      trLastRoll={mode:m,cls:ok2?'good':'bad',res:ok2?`Rolled ${r1} → Dodge RR ${r2} — Dodged!`:`Rolled ${r1} → Dodge RR ${r2} — Turnover!`,detail:`Needed ${d.t.roll}+${ok2?'':' (Fell Over)'}`};
      return;
    }
    trLastRoll={mode:m,cls:'bad',res:`Rolled ${r1} — Turnover!`,detail:`Needed ${d.t.roll}+ (Fell Over)`};
    return;
  }
  if(m==='jump'){
    const jumps=trJumpTargets(sel),pick=trS.sq&&jumps[trS.sq[0]+','+trS.sq[1]];
    if(!pick)return;
    const r=trD6(),ok=r!==1&&(r===6||r>=pick.t.roll);
    trLastRoll={mode:m,cls:ok?'good':'bad',res:ok?`Rolled ${r} — Landed!`:`Rolled ${r} — Turnover!`,detail:ok?`Needed ${pick.t.roll}+`:r===1?'Natural 1 — Fell Over in starting square':`Needed ${pick.t.roll}+ — Fell Over in landing square`};
    return;
  }
  if(m==='block'){
    if(!tgt||!trAdj(sel,tgt)||tgt.team===sel.team||!trUp(tgt))return;
    const R=trBlock(sel,tgt);
    let dNote='',dice=R.dice,who=R.who,odds=R.odds;
    if(R.daunt){
      const dr=trD6(),dok=dr+sel.st>tgt.st;
      dNote=`Dauntless ${dr}+ST${sel.st}${dok?'>':'≤'}ST${tgt.st} (${dok?'ok':'fail'}) · `;
      if(dok){
        const sa2=tgt.st+R.horns+R.oa,sd2=R.sd;
        dice=sa2===sd2?1:sa2>sd2?(sa2>2*sd2?3:2):(sd2>2*sa2?3:2);
        who=sa2===sd2?'':sa2>sd2?'att':'def';
        odds=trBlockOdds(dice,who,sel,tgt);
      }
    }
    const rolled=Array.from({length:dice},()=>Math.floor(Math.random()*6));
    const chosen=rolled.reduce((best,f)=>best==null?f:(who==='def'?(odds.rank[odds.faces[f]]<odds.rank[odds.faces[best]]?f:best):(odds.rank[odds.faces[f]]>odds.rank[odds.faces[best]]?f:best)),null);
    const kind=odds.faces[chosen];
    const lbl=kind==='kd'?'Knockdown!':kind==='push'?'Pushback / Safe':'Turnover!';
    trLastRoll={mode:m,cls:kind==='kd'?'good':kind==='push'?'mid':'bad',res:`${rolled.map(f=>TR_BFACES[f]).join(' · ')} → ${lbl}`,detail:`${dNote}${dice}D (${who==='def'?'defender':'attacker'} picks ${TR_BFACES[chosen]})`};
    return;
  }
  if(m==='pass'){
    if(!trS.sq||!sel.pa)return;
    const R=trPass(sel,trS.sq);
    if(!R.band||R.blizzBlocked)return;
    const evalP=r=>r===1||r+R.totMod<=0?'fum':(r===6||r+R.totMod>=sel.pa?'acc':'inacc');
    const r1=trD6();let res=evalP(r1),txt=`Rolled ${r1}`;
    if(res!=='acc'&&R.rr){const r2=trD6();res=evalP(r2);txt+=` → Pass RR ${r2}`}
    if(res==='fum'){
      trLastRoll={mode:m,cls:R.safe?'mid':'bad',res:R.safe?`${txt} — Fumble saved (Safe Pass)!`:`${txt} — Fumble (Turnover)!`,detail:R.safe?'Thrower keeps the ball, activation ends':'Ball bounces from thrower'};
      return;
    }
    if(res==='inacc'){
      trLastRoll={mode:m,cls:'mid',res:`${txt} — Inaccurate pass`,detail:`Needed ${R.t.roll}+ — scatters 3× D8 from target`};
      return;
    }
    if(R.catcher&&!R.catcher.down){
      const c=R.catcher,cr1=trD6(),cok1=cr1!==1&&(cr1===6||cr1>=c.t.roll);
      let cTxt=`Catch ${cr1}`,cok=cok1;
      if(!cok1&&c.rr){const cr2=trD6();cok=cr2!==1&&(cr2===6||cr2>=c.t.roll);cTxt+=` → RR ${cr2}`}
      trLastRoll={mode:m,cls:cok?'good':'mid',res:`${txt} (Accurate) · ${cTxt} — ${cok?'Caught!':'Dropped!'}`,detail:`Catch needed ${c.t.roll}+`};
      return;
    }
    trLastRoll={mode:m,cls:'good',res:`${txt} — Accurate pass!`,detail:`Needed ${R.t.roll}+`};
    return;
  }
  if(m==='foul'){
    if(!tgt||!trAdj(sel,tgt)||tgt.team===sel.team||!tgt.down)return;
    const R=trFoul(sel,tgt);
    let a=trD6(),b=trD6(),tot=a+b,dbl=a===b,pre='';
    let broke=tot>=R.needBase||(R.dp&&tot>=R.needDP);
    if(!broke&&R.lone&&!dbl){
      const a2=trD6(),b2=trD6();pre=`${a}+${b} → Lone Fouler `;a=a2;b=b2;tot=a+b;dbl=a===b;
      broke=tot>=R.needBase||(R.dp&&tot>=R.needDP);
    }
    const usedDP=R.dp&&tot<R.needBase&&tot>=R.needDP;
    const sentArm=dbl&&!(R.sneaky&&!broke);
    if(!broke){
      trLastRoll={mode:m,cls:sentArm?'bad':'mid',res:`Armour ${pre}${a}+${b}=${tot} — Held${sentArm?' (Sent Off!)':dbl&&R.sneaky?' (Sneaky Git safe!)':''}`,detail:`Needed ${R.needDP||R.needBase}+`};
      return;
    }
    const ia=trD6(),ib=trD6(),itot=ia+ib+(R.dp&&!usedDP?1:0),idbl=ia===ib;
    const inj=itot>=10?'Casualty!':itot>=8?"KO'd!":'Stunned';
    const sent=sentArm||idbl;
    trLastRoll={mode:m,cls:sent?'mid':'good',res:`Armour ${pre}${a}+${b} broke → Inj ${ia}+${ib}${R.dp&&!usedDP?'+1 DP':''}=${itot} (${inj})`,detail:sent?'Natural double — Sent Off (Turnover)!':'No double — stays on pitch'};
    return;
  }
  if(m==='pickup'){
    if(!trS.sq)return;
    const R=trPickup(sel,trS.sq);
    if(R.occ)return;
    const r1=trD6(),ok1=r1!==1&&(r1===6||r1>=R.t.roll);
    let txt=`Rolled ${r1}`,ok=ok1;
    if(!ok1&&R.rr){const r2=trD6();ok=r2!==1&&(r2===6||r2>=R.t.roll);txt+=` → Sure Hands RR ${r2}`}
    const secNote=R.secOk?` · Secure (${R.secRoll.roll}+): ${r1!==1&&r1>=R.secRoll.roll?'would succeed':'would fail'}`:'';
    trLastRoll={mode:m,cls:ok?'good':'bad',res:`${txt} — ${ok?'Picked up!':'Failed (Turnover)!'}`,detail:`Standard needed ${R.t.roll}+${secNote}`};
  }
}

/* ---- explanations ---- */
function trExplain(){
  const sel=trS.pl.find(p=>p.id===trS.sel),tgt=trS.pl.find(p=>p.id===trS.tgt),m=trS.mode;
  const li=a=>a.length?`<ul class="trmods">${a.map(([v,t])=>`<li><b>${trMod(v)}</b> ${t}</li>`).join('')}</ul>`:'';
  const simBar=(ok,lbl)=>ok?`<div class="trsim-bar"><button type="button" class="btn sm" data-act="trRoll">${typeof ICO!=='undefined'?ICO.dice:''}${esc(lbl||'Roll it!')}</button>${trLastRoll&&trLastRoll.mode===m?`<span class="trsim-out ${trLastRoll.cls}"><b>${esc(trLastRoll.res)}</b> <span class="mute">· ${esc(trLastRoll.detail)}</span></span>`:''}</div>`:'';
  const cantAct=p=>p.down?`<p>${esc(trName(p))} is lying down and can't act. Untick “Prone” to stand them up.</p>`:`<p>${esc(trName(p))} is <b>Distracted</b> (e.g. Bone Head, Really Stupid, or Hypnotic Gaze) and has no tackle zone or actions. Untick “Distracted” to restore them.</p>`;

  if(m==='tz'){
    const mk=trS.pl.filter(p=>trUp(p)&&trMarkers(p,p.team,null).length);
    const dist=trS.pl.filter(p=>p.dist&&!p.down);
    return `<p>Every <b>standing, active</b> player exerts a <b>tackle zone</b> into the 8 squares around them. A player standing in an opposing tackle zone is <b>marked</b> (amber corner brackets). Both <b>Prone</b> (crossed out) and <b>Distracted</b> (violet <b>?</b> badge) players have no tackle zone.</p>
    <p>Shaded squares show tackle zones — red for Reds, blue for Blues, striped for both (“2·1” means 2 Red and 1 Blue). Drag players or toggle “Prone” / “Distracted” to see zones update live.</p>
    <p class="small"><b>Marked now:</b> ${mk.length?mk.map(p=>`${esc(trName(p))} (by ${trMarkers(p,p.team,null).map(o=>esc(trName(o))).join(', ')})`).join(' · '):'nobody'}.${dist.length?` <b>Distracted:</b> ${dist.map(p=>esc(trName(p))).join(', ')} (0 TZ).`:''}</p>`;
  }

  if(m==='dodge'){
    if(!sel)return '<p>Tap a player, and the squares around them show the roll needed to <b>dodge</b> there.</p>';
    if(!trActive(sel))return cantAct(sel);
    if(!trMarkers(sel,sel.team,null).length)return `<p><b>${esc(trName(sel))} isn't marked</b>, so they can move to any free square without dodging (shown with “–”). Drag an opponent next to them to see dodging.</p>`;
    const sq=trS.sq&&trAdj(sel,{x:trS.sq[0],y:trS.sq[1]})&&!trAt(trS.sq[0],trS.sq[1])?trS.sq:null,d=sq?trDodge(sel,sq[0],sq[1]):null;
    return `<p><b>${esc(trName(sel))} is marked</b>, so leaving this square is a <b>dodge</b>: an Agility test (AG ${sel.ag}+) with <b>−1 for every opposing tackle zone on the square they move into</b>. The tackle zones they leave don't count. Tap any numbered square around them for the full breakdown.</p>
    ${d?`<div class="trres"><p class="trbig">Dodging to the selected square needs ${trRoll(d.t,d.rr)}.</p>${li(d.mods)}${d.rr?`<p class="small">${trSkLink('Dodge')} lets them re-roll a failed dodge once per turn.</p>`:''}${d.tackle?`<p class="small">${trSkLink('Tackle')} on ${d.tackle.map(o=>esc(trName(o))).join(', ')} switches their ${trSkLink('Dodge')} re-roll off.</p>`:''}${d.dt?`<p class="small"><b>${trSkLink('Diving Tackle')} warning:</b> ${d.dt.map(o=>esc(trName(o))).join(', ')} can drop Prone into the vacated square after the roll to apply <b>−2</b> (making it ${trRoll(d.tDT,false)}).</p>`:''}${simBar(true,'Roll dodge')}</div>`:''}
    <p class="small mute">Natural 1 always fails, natural 6 always succeeds. Failing means falling over in the new square: a turnover.</p>`;
  }

  if(m==='jump'){
    if(!sel)return '<p>Tap a standing player to see every legal <b>Jump</b> or <b>Leap</b> landing square around them.</p>';
    if(!trActive(sel))return cantAct(sel);
    const jumps=trJumpTargets(sel),keys=Object.keys(jumps);
    const canAny=trHas(sel,'Leap')||trHas(sel,'Pogo');
    const modeTitle=trHas(sel,'Pogo')?`${trSkLink('Pogo')} jump`:trHas(sel,'Leap')?`${trSkLink('Leap')}`:'Standard Jump';
    if(!keys.length)return `<p><b>${esc(trName(sel))}</b> has no legal jump landing squares right now. A normal jump requires an adjacent <b>Prone</b> player (friend or foe) with an empty square beyond them — or tick ${trSkLink('Leap')} / ${trSkLink('Pogo')} to jump over standing players or empty squares.</p>`;
    const pick=trS.sq&&jumps[trS.sq[0]+','+trS.sq[1]]?jumps[trS.sq[0]+','+trS.sq[1]]:null;
    return `<p><b>${esc(trName(sel))}</b> — <b>${modeTitle}</b> (costs <b>2 MA</b>). ${canAny?'Can jump over any single adjacent square (standing, prone, or empty).':'Must jump over an adjacent Prone/Stunned player into an empty square not already adjacent to start (3 squares straight, 5 squares diagonally).'} Tap any highlighted square to inspect the roll.</p>
    ${pick?`<div class="trres"><p class="trbig">Jumping to the chosen square needs ${trRoll(pick.t,false)} (AG ${sel.ag}+).</p>
      <p class="small mute" style="margin:-4px 0 6px">Start square: <b>${pick.sTZ}</b> opposing TZ · Landing square: <b>${pick.lTZ}</b> opposing TZ → apply only the <b>higher</b> one (never added!).</p>
      ${li(pick.mods)}${pick.dt&&!pick.hasPogo?`<p class="small"><b>${trSkLink('Diving Tackle')} warning:</b> ${pick.dt.map(o=>esc(trName(o))).join(', ')} can go Prone into the start square after the roll for <b>−2</b> (making it ${trRoll(pick.tDT,false)}).</p>`:''}
      ${trHas(sel,'Stunty')&&!pick.hasPogo&&pick.maxTZ?`<p class="small mute">Note: ${trSkLink('Stunty')} only ignores marking penalties on Dodges — it does <b>not</b> help on Jumps or Leaps.</p>`:''}
      ${trHas(sel,'Leap')&&trHas(sel,'Pogo')?`<p class="small mute">Note: ${trSkLink('Pogo')} cannot be combined with ${trSkLink('Leap')} (using Pogo here).</p>`:''}${simBar(true,'Roll jump')}</div>`:''}
    <p class="small mute">Fail = Fall Over in the <b>landing square</b> (Turnover). Natural <b>1</b> = Fall Over in the <b>starting square</b> instead. A player may jump more than once per turn if they have the MA.</p>`;
  }

  if(m==='block'){
    if(!sel)return '<p>Tap the player who blocks, then a standing opponent next to them.</p>';
    if(!trActive(sel))return cantAct(sel);
    if(!tgt||!trAdj(sel,tgt)||tgt.team===sel.team||!trUp(tgt))return `<p>${esc(trName(sel))} blocks. Now tap a <b>standing opponent next to them</b>. (Tap ${esc(trName(sel))} twice to pick another blocker.)</p>`;
    const R=trBlock(sel,tgt),who=R.who==='att'?`${esc(trName(sel))}'s coach chooses the result`:R.who==='def'?`<b>${esc(trName(tgt))}'s coach</b> chooses the result`:'';
    const row=x=>`<li class="${x.ok?'':'no'}"><b>${x.ok?'+1':'✗'}</b> ${esc(trName(x.q))}: ${x.ok?(x.other.length?`marked by ${x.other.map(o=>esc(trName(o))).join(', ')}, but has ${trSkLink('Guard')}`:'not marked by anyone else'):(x.defen?`${trSkLink('Guard')} switched off by ${trSkLink('Defensive')} on ${x.defenBy.map(o=>esc(trName(o))).join(', ')}`:`marked by ${x.other.map(o=>esc(trName(o))).join(', ')}, so can't help`)}</li>`;
    const O=R.odds;
    return `<div class="trres"><p class="trbig"><b>${R.dice} block ${R.dice===1?'die':'dice'}</b>${who?`, ${who}`:''}.</p>
      <p>Strength ${R.sa} against ${R.sd}: ${esc(trName(sel))} ST ${sel.st}${R.horns?` +1 ${trSkLink('Horns')} (blitz)`:''}${R.oa?` +${R.oa} assist${R.oa===1?'':'s'}`:''}, ${esc(trName(tgt))} ST ${tgt.st}${R.da?` +${R.da} assist${R.da===1?'':'s'}`:''}${tgt.dist?' (Distracted)':''}.</p>
      <div class="trodds" aria-label="Block outcome probabilities">
        <span class="trodd good"><b>${trPct(O.kd)}</b> Knockdown</span>
        <span class="trodd mid"><b>${trPct(O.safe)}</b> Safe / Push+</span>
        <span class="trodd bad"><b>${trPct(O.to)}</b> Turnover</span>
      </div>
      <p class="tiny mute" style="margin:5px 0 4px">With Team Re-roll: <b>${trPct(O.kdRR)}</b> knockdown · <b>${trPct(O.toRR)}</b> turnover.${O.hasBrawler?` (${trSkLink('Brawler')} also re-rolls a single Both Down on a Block!)`:''}</p>
      ${R.daunt?`<p class="small"><b>${trSkLink('Dauntless')}:</b> ${R.daunt.need>6?`cannot match ST ${tgt.st} (ST gap ≥ 6)`:`roll <b>${R.daunt.need}+</b> on D6 (${trPct(R.daunt.p)}) to match ${esc(trName(tgt))}'s ST ${tgt.st} before assists`}.</p>`:''}
      ${simBar(true,`Roll ${R.dice}D block`)}</div>
    <p><b>Assists</b> are active team-mates next to the opponent (or, for the defender, next to the blocker) who aren't marked by anyone else. ${trSkLink('Guard')} lets a player assist even when marked (unless switched off during the opponent's turn by an adjacent ${trSkLink('Defensive')} marker).</p>
    ${R.A.off.length?`<p class="small"><b>Helping ${esc(trName(sel))}:</b></p><ul class="trmods">${R.A.off.map(row).join('')}</ul>`:''}${R.A.def.length?`<p class="small"><b>Helping ${esc(trName(tgt))}:</b></p><ul class="trmods">${R.A.def.map(row).join('')}</ul>`:''}
    <p class="small mute">Equal strength: 1 die. Stronger: 2 dice, more than twice as strong: 3; the stronger side chooses which die counts. Toggle Block, Wrestle, Dodge, Tackle, or Dauntless to see exact die odds update.</p>`;
  }

  if(m==='push'){
    if(!sel)return '<p>Tap the <b>Blocker</b>, then tap an adjacent standing opponent to inspect Pushbacks, Chain Pushes, and Crowd Surfs.</p>';
    if(!trActive(sel))return cantAct(sel);
    if(!tgt||!trAdj(sel,tgt)||tgt.team===sel.team||!trUp(tgt))return `<p><b>${esc(trName(sel))}</b> is blocking. Tap an <b>adjacent standing opponent</b> to see their legal pushback squares.</p>`;
    const R=trPush(sel,tgt),notes=[];
    if(trHas(sel,'Grab')&&trHas(sel,'Frenzy'))notes.push(`<b>Note:</b> In Blood Bowl, a player cannot take both ${trSkLink('Grab')} and ${trSkLink('Frenzy')}.`);
    if(R.standFirm)notes.push(`<b>${trSkLink('Stand Firm')}:</b> ${esc(trName(tgt))} may choose <b>not to be pushed back at all</b> (prevents Crowd Surfs and Chain Pushes).`);
    else if(trHasAct(tgt,'Stand Firm')&&R.jugg)notes.push(`<b>${trSkLink('Juggernaut')} (Blitz):</b> cancels ${esc(trName(tgt))}'s ${trSkLink('Stand Firm')}!`);
    if(R.hasGrabSurf)notes.push(`<b>${trSkLink('Grab')} (optional):</b> ${esc(trName(sel))}'s coach may decline ${trSkLink('Grab')} to <b>Crowd Surf</b> ${esc(trName(tgt))}, or use ${trSkLink('Grab')} to place them in any cyan empty adjacent square.`);
    else if(R.grab)notes.push(`<b>${trSkLink('Grab')} (Block):</b> ${esc(trName(sel))}'s coach chooses <b>any empty adjacent square</b> around ${esc(trName(tgt))}${R.sidestepCancelled?` and cancels ${trSkLink('Sidestep')}`:''}.`);
    else if(R.grabBlocked)notes.push(`<b>${trSkLink('Grab')} on a Blitz:</b> Can't choose any pushback square during a Blitz (only on a declared Block Action),${R.sidestepCancelled?` but still cancels ${esc(trName(tgt))}'s ${trSkLink('Sidestep')}!`:` though it still cancels ${trSkLink('Sidestep')} on the target.`}`);
    if(R.sidestepTrapped)notes.push(`<b>${trSkLink('Sidestep')} (trapped):</b> No empty adjacent squares around ${esc(trName(tgt))}, so ${trSkLink('Sidestep')} cannot be used — standard pushback / Crowd Surf / Chain Push applies.`);
    else if(R.sidestep)notes.push(`<b>${trSkLink('Sidestep')}:</b> ${esc(trName(tgt))}'s coach chooses <b>any empty adjacent square</b> instead of the blocker.`);
    if(R.fend)notes.push(`<b>${trSkLink('Fend')}:</b> ${esc(trName(sel))} cannot follow up into the vacated square.`);
    else if(trHasAct(tgt,'Fend')&&R.jugg)notes.push(`<b>${trSkLink('Juggernaut')} (Blitz):</b> cancels ${trSkLink('Fend')} so ${esc(trName(sel))} may follow up.`);
    if(R.frenzy&&R.fend)notes.push(`<b>${trSkLink('Frenzy')} vs ${trSkLink('Fend')}:</b> ${trSkLink('Fend')} stops ${esc(trName(sel))} from following up when ${esc(trName(tgt))} is pushed back, preventing the 2nd ${trSkLink('Frenzy')} block${R.standFirm?` (unless ${esc(trName(tgt))} stays adjacent via ${trSkLink('Stand Firm')})`:''}!`);
    else if(R.frenzy)notes.push(`<b>${trSkLink('Frenzy')}:</b> ${esc(trName(sel))} <b>must follow up</b>, and if ${esc(trName(tgt))} stays standing must immediately throw a 2nd block${trS.blitz?' (costs 1 MA on a Blitz — Rush if needed)':''} (great for surfing off the sideline!).`);
    const headline=R.mode==='crowd'?'Crowd Surf available!':R.mode==='chain'?'Chain Push required!':R.mode==='grab'?'Grab: blocker picks any empty square':R.mode==='sidestep'?'Sidestep: target picks any empty square':'Standard Pushback (3 squares away)';
    const chainTxt=R.chain?(R.chain.sf?`<p class="small"><b>Chain target ${esc(trName(R.chain.p))}:</b> has ${trSkLink('Stand Firm')}, so they can refuse to move and block that chain lane!</p>`:
      `<p class="small"><b>Chain pushing ${esc(trName(R.chain.p))}:</b> ${R.chain.ss?`has ${trSkLink('Sidestep')} (not cancelled by ${trSkLink('Grab')} on a chain push!), so their coach picks any of ${R.chain.open.length} empty adjacent square${R.chain.open.length===1?'':'s'}`:R.chain.open.length?`pushed into one of ${R.chain.open.length} empty square${R.chain.open.length===1?'':'s'}`:R.chain.crowd.length?'<b>pushed off the pitch into the CROWD</b> (immediate Injury roll, skip Armour!)':'all 3 squares behind them are also occupied — the chain continues!'}</p>`):'';
    return `<div class="trres"><p class="trbig"><b>${headline}</b></p>
      <p>${R.mode==='crowd'?`All on-pitch push squares are blocked, so ${esc(trName(tgt))} can be pushed <b>off the pitch into the Crowd</b> (skip Armour, straight to an Injury roll!)${R.sqs.some(s=>s.kind==='chain')?' — or tap an amber occupied square to inspect a Chain Push instead.':'.'}`:R.mode==='chain'?`All 3 squares away from ${esc(trName(sel))} are occupied — tap an amber occupied square to inspect the secondary Chain Push.`:`You must push ${esc(trName(tgt))} into an empty highlighted square if one exists.`}</p>
      ${chainTxt}</div>
      ${notes.length?`<ul class="trmods">${notes.map(n=>`<li>${n}</li>`).join('')}</ul>`:''}
      <p class="small mute">Pushbacks always move 1 square away (3 squares behind for straight or diagonal blocks). Follow-up is free (0 MA).</p>`;
  }

  if(m==='pass'){
    if(!sel)return '<p>Tap the player who throws, then a team-mate or a square to throw to. The shaded squares show the ranges.</p>';
    if(!trActive(sel))return cantAct(sel);
    if(!trS.sq)return `<p>${esc(trName(sel))} throws (tap them twice to pick another thrower). Tap a team-mate or a square to throw to. The translucent <b>Range Ruler</b> shows the exact 1-square-wide interception strip.</p>`;
    const R=trPass(sel,trS.sq);if(!R.band)return `<p>That square is ${trDist(R.d)}: <b>out of range</b>. The shaded squares are the ones in range (quick, short, long pass and long bomb).</p>`;
    const c=R.catcher,okThrow=!!(sel.pa&&!R.blizzBlocked);
    return `<div class="trres"><p class="trbig"><b>${esc(R.band[1])}</b> (${trDist(R.d)})</p>${R.blizzBlocked?`<p class="trbad">Blocked by Blizzard weather: only Quick and Short Passes may be attempted.</p>`:sel.pa?`<p>To throw it accurately ${esc(trName(sel))} needs ${trRoll(R.t,R.rr)} (PA ${sel.pa}+).</p>${li(R.mods)}${R.split?`<div class="trodds" aria-label="Pass outcome breakdown"><span class="trodd good"><b>${trPct(R.split.acc)}</b> Accurate</span><span class="trodd mid"><b>${trPct(R.split.inacc)}</b> Inaccurate</span><span class="trodd bad"><b>${trPct(R.split.fum)}</b> Fumble${R.safe?' (saved)':''}</span></div>`:''}${R.safe?`<p class="small">${trSkLink('Safe Pass')}: on a Fumble, ${esc(trName(sel))} keeps the ball and avoids a Turnover!</p>`:''}${simBar(true,'Roll pass')}`:`<p>${esc(trName(sel))} has no Passing Ability (PA –): they can't pass.</p>`}</div>
    ${okThrow?(c?(c.down?`<p>${esc(trName(c.p))} is ${c.dist?'<b>Distracted</b>':'lying down'} and can't catch.</p>`:`<p>${esc(trName(c.p))} ${c.p.team===sel.team?'':'(an opponent!) '}catches an accurate pass on ${trRoll(c.t,c.rr)} (AG ${c.p.ag}+).</p>${li(c.mods)}`):'<p class="small">Nobody is in the target square: the ball would land there and bounce.</p>'):''}
    ${okThrow?(R.ints.length?`<p><b>Could intercept</b> (active opponents whose square touches the translucent 1-square-wide Range Ruler):</p><ul class="trmods">${R.ints.map(i=>`<li>${esc(trName(i.p))}: ${i.blocked?`not allowed: ${trSkLink('Cloud Burster')}`:`${trRoll(i.t,false)} (AG ${i.p.ag}+${i.mods.map(m=>`, ${trMod(m[0])} ${m[1]}`).join('')})`}</li>`).join('')}</ul>`:'<p class="small">No active opponent is under the translucent Range Ruler, so nobody can intercept.</p>'):''}
    <p class="small mute">Missing the roll makes the pass inaccurate (scatters 3× D8); natural 1 or modified less than 1 (0 or less) is a fumble. With ${trSkLink('Pass')} the thrower may re-roll a failed pass.</p>`;
  }

  if(m==='foul'){
    if(!sel)return '<p>Tap a standing player to <b>Foul</b>, then tap an adjacent <b>Prone</b> opponent.</p>';
    if(!trActive(sel))return cantAct(sel);
    if(!tgt||!trAdj(sel,tgt)||tgt.team===sel.team||!tgt.down)return `<p><b>${esc(trName(sel))}</b> is ready to foul. Tap an <b>adjacent Prone opponent</b> (crossed out) to calculate foul assists and armour break odds.</p>`;
    const R=trFoul(sel,tgt);
    const rowOff=x=>`<li class="${x.ok?'':'no'}"><b>${x.ok?'+1':'✗'}</b> ${esc(trName(x.q))}: ${x.ok?(x.other.length?`marked by ${x.other.map(o=>esc(trName(o))).join(', ')}, but has ${trSkLink('Put the Boot In')}`:'open teammate marking victim'):(x.defen?`${trSkLink('Put the Boot In')} switched off by ${trSkLink('Defensive')} on ${x.defenBy.map(o=>esc(trName(o))).join(', ')}`:`marked by ${x.other.map(o=>esc(trName(o))).join(', ')}, so can't assist`)}</li>`;
    const rowDef=x=>`<li class="${x.ok?'':'no'}"><b>${x.ok?'−1':'✗'}</b> ${esc(trName(x.q))}: ${x.ok?'open opponent marking fouler':`marked by ${x.other.map(o=>esc(trName(o))).join(', ')}, so can't assist`}</li>`;
    const fNeed=n=>n>12?'<b>impossible</b>':`needs <b>${n}+</b>`;
    const cantBreak=R.needBase>12&&(!R.dp||R.needDP>12);
    return `<div class="trres"><p class="trbig">Armour roll vs AV ${R.av}+ ${R.needBase>12?'is ':''}${fNeed(R.needBase)} <span class="mute">(${trPct(R.pBase,R.lone)}${R.lone?' with Lone Fouler re-roll':''})</span>${R.dp?` — or ${R.needDP>12?'<b>impossible</b>':`<b>${R.needDP}+</b>`} (${trPct(R.pDP,R.lone)}) with ${trSkLink('Dirty Player')}`:''}</p>
      <p class="small">Foul assists: <b>+${R.oa}</b> offensive, <b>−${R.da}</b> defensive (net ${trMod(R.net)}). ${R.dp?`${trSkLink('Dirty Player')} adds +1 to Armour OR Injury (chosen after rolling). `:''}${R.lone?`${trSkLink('Lone Fouler')} active (0 assists): may re-roll failed Armour roll.`:''}</p>
      <p class="small"><b>Send-off risk:</b> ${cantBreak?(R.sneaky?`0% — armour cannot break and ${trSkLink('Sneaky Git')} ignores unbroken Armour doubles!`:`17% on Armour natural double (no Injury roll possible).`):`Any natural double on Armour or Injury (17% per roll) sends ${esc(trName(sel))} off (Turnover)${R.sneaky?` — except ${trSkLink('Sneaky Git')} ignores an Armour double if armour isn't broken!`:'.'}`}</p>${simBar(true,'Roll foul')}</div>
      ${R.off.length?`<p class="small"><b>Offensive assists (optional):</b></p><ul class="trmods">${R.off.map(rowOff).join('')}</ul>`:''}
      ${R.def.length?`<p class="small"><b>Defensive assists (always applied):</b></p><ul class="trmods">${R.def.map(rowDef).join('')}</ul>`:''}
      <p class="small mute">1 Foul action per turn. If caught by the ref, you can Argue the Call (6 sends fouler to Reserves, still a Turnover; 1 ejects Head Coach) or spend Bribes (2+ stays on pitch, no Turnover).</p>`;
  }

  if(m==='pickup'){
    if(!sel)return '<p>Tap a standing player, then tap any pitch square to place the loose ball and compare <b>Pick-Up</b> vs <b>Secure the Ball</b>.</p>';
    if(!trActive(sel))return cantAct(sel);
    if(!trS.sq)return `<p>Tap any square on the pitch to place the loose ball and see both <b>Pick-Up</b> and <b>Secure the Ball</b> rules.</p>`;
    const R=trPickup(sel,trS.sq);
    return `<div class="trres"><p class="trbig">Standard Pick-Up: ${trRoll(R.t,R.rr)} <span class="mute">(AG ${sel.ag}+)</span></p>${R.occ?`<p class="small trbad">Square is occupied by ${esc(trName(R.occ))} — move them off the ball square first.</p>`:''}${li(R.mods)}${R.rr?`<p class="small">${trSkLink('Sure Hands')} lets them re-roll a failed standard pick-up.</p>`:''}${simBar(!R.occ,'Roll pick-up')}</div>
    <div class="trres"><p class="trbig">Secure the Ball (3rd Season): ${R.secOk?`<span class="trgood">Legal — ${trRoll(R.secRoll,false)}</span>`:`<span class="trbad">Not allowed</span>`}</p>
      ${R.secOk?`<p class="small">No active opponent is within 2 squares of the ball (green zone). Roll D6: <b>${R.secRoll.roll}+</b>${trS.rain?(R.big?` (${trSkLink('Big Hand')} ignores Pouring Rain −1!)`:' (Pouring Rain −1 applies!)'):''} — ignores AG and TZ, ends activation immediately. (${trSkLink('Sure Hands')} cannot re-roll Secure the Ball; Big Guys &amp; Unsteady can't declare it.)</p>`
      :R.occ?`<p class="small">Ball square is occupied by ${esc(trName(R.occ))}. Drag them off the square or tap an empty square to check Secure the Ball.</p>`
      :`<p class="small">Blocked by ${R.near2.map(o=>esc(trName(o))).join(', ')} standing within <b>2 squares</b> of the ball (highlighted in red). Drag them outside the 2-square zone to make Secure the Ball legal!</p>`}</div>`;
  }
  return '';
}

function trEditor(){
  const p=trS.pl.find(x=>x.id===(trS.ed||trS.sel))||trS.pl.find(x=>x.id===trS.sel);
  if(!p)return `<p class="small mute">Tap any player on the pitch to edit their stats and skills. Drag players to move them, or tap one and use arrow keys.</p>`;
  const opt=(a,v,f)=>a.map(x=>`<option value="${x}"${x===v?' selected':''}>${f(x)}</option>`).join('');
  const role=p.id===trS.sel?{dodge:'dodging',jump:'jumping',block:'blocking',push:'blocking',pass:'throwing',foul:'fouling',pickup:'picking up'}[trS.mode]:p.id===trS.tgt&&(trS.mode==='block'||trS.mode==='push'||trS.mode==='foul')?'target':trS.mode==='pass'&&trS.sq&&trS.sq[0]===p.x&&trS.sq[1]===p.y?'catching':'';
  const showMakeAct=p.id!==trS.sel&&trS.mode!=='tz';
  const showTargetSq=trS.mode==='pass'&&p.id!==trS.sel&&!(trS.sq&&trS.sq[0]===p.x&&trS.sq[1]===p.y);

  // Primary skill group for the active mode stays open at top; remaining unique skills live cleanly in collapsible "Other skills"
  const activeGrp=TR_SK_GROUPS.find(g=>g[0]===trS.mode);
  const shown=new Set(activeGrp?activeGrp[2]:[]);
  const otherGrps=TR_SK_GROUPS.filter(g=>g!==activeGrp).map(([k,n,l])=>[k,n,l.filter(s=>!shown.has(s)&&shown.add(s))]).filter(g=>g[2].length);
  const otherCount=(p.sk||[]).filter(s=>!(activeGrp&&activeGrp[2].includes(s))).length;

  const renderGrp=([,g,l])=>`<fieldset class="trskg"><legend>${esc(g)}</legend>${l.map(s=>{const v=skInfo(s);return `<div class="trskrow"><label class="c"><input type="checkbox" data-trsk="${esc(s)}"${trHas(p,s)?' checked':''}> <span title="${esc(v?skPlain(s):'')}">${esc(s)}</span></label>${v?`<a class="skl trski" href="#skill-${esc(v.k)}" title="What ${esc(s)} does" aria-label="What ${esc(s)} does">?</a>`:''}</div>`}).join('')}</fieldset>`;

  return `<div class="row between" style="gap:8px"><h3 style="margin:0"><span class="trdot" style="background:${TR_SIDE[p.team].c}"></span>${esc(trName(p))}${role?` <span class="trchip">${esc(role)}</span>`:''}</h3>
    <div class="row" style="gap:6px">${showMakeAct?`<button type="button" class="btn sm pri" data-act="trMakeAct" data-id="${esc(p.id)}">Act as ${esc(trName(p))}</button>`:''}${showTargetSq?`<button type="button" class="btn sm" data-act="trTargetSq" data-id="${esc(p.id)}">Target square</button>`:''}<button type="button" class="btn sm dng" data-act="trDel">Remove</button></div></div>
  ${(p.sk||[]).length?`<div class="trskchips">${(p.sk||[]).map(s=>`<span class="trskchip">${esc(s)}</span>`).join('')}</div>`:''}
  <div class="trstats"><label class="f">ST<select data-tr="st">${opt([1,2,3,4,5,6,7],p.st,x=>x)}</select></label><label class="f">AG<select data-tr="ag">${opt([1,2,3,4,5,6],p.ag,x=>x+'+')}</select></label><label class="f">PA<select data-tr="pa">${opt([0,1,2,3,4,5,6],p.pa||0,x=>x?x+'+':'–')}</select></label><label class="f">AV<select data-tr="av">${opt([6,7,8,9,10,11],p.av||9,x=>x+'+')}</select></label></div>
  <div class="trstates">
    <label class="c"><input type="checkbox" data-tr="down"${p.down?' checked':''}> Prone (lying down: no tackle zone)</label>
    <label class="c"><input type="checkbox" data-tr="dist"${p.dist?' checked':''}> Distracted (standing: no tackle zone or active skills)</label>
  </div>
  ${activeGrp?renderGrp(activeGrp):''}
  <details class="trmore"${!activeGrp||otherCount?' open':''}><summary>${activeGrp?`Other skills${otherCount?` (${otherCount} active)`:''}`:'All skills'}</summary>${otherGrps.map(renderGrp).join('')}</details>`;
}

function vTraining(){
  trLoad();
  const rLink={
    tz:['#rule-tackle-zones','Tackle Zones & Marking'],
    dodge:['#rule-moving-dodging','Moving, Dodging & Rushing'],
    jump:['#rule-moving-dodging','Jumping, Leaping & Rushing'],
    block:['#rule-blocking','Blocking & Blitzes'],
    push:['#rule-blocking','Pushbacks, Chain Pushes & Crowd Surfs'],
    pass:['#rule-passing','Passing, Catching & Interceptions'],
    foul:['#rule-fouling','Fouling & Send-Offs'],
    pickup:['#rule-ball-handling','Ball Handling & Secure the Ball'],
  }[trS.mode];

  // Grouped scenario options
  const scenGroups=[];
  for(const [k,s] of Object.entries(TR_SCEN)){
    let g=scenGroups.find(x=>x[0]===s.g);if(!g){g=[s.g,[]];scenGroups.push(g)}
    g[1].push([k,s.n]);
  }

  const activeP=trS.pl.find(p=>p.id===(trS.ed||trS.sel))||trS.pl.find(p=>p.id===trS.sel)||null;
  if(!activeP)trMoveOn=false;
  const touchBar=`<div class="trtouch${trMoveOn?' is-move':''}" aria-label="Player move controls">
    <div class="trtouch-top"><div class="trtouch-who">${activeP?`<span class="trdot" style="background:${TR_SIDE[activeP.team].c}"></span><b>${esc(trName(activeP))}</b>${trMoveOn?'<span class="trtouch-hint">Tap any empty square</span>':''}`:'<span class="mute small">Tap a player to select or move</span>'}</div>${activeP?`<div class="row" style="gap:5px"><button type="button" class="btn sm${activeP.down?' pri':''}" data-act="trProne" aria-pressed="${!!activeP.down}">${activeP.down?'Stand up':'Prone'}</button><button type="button" class="btn sm${activeP.dist?' pri':''}" data-act="trDist" aria-pressed="${!!activeP.dist}">${activeP.dist?'Focused':'Distracted'}</button></div>`:''}</div>
    ${activeP?`<div class="trtouch-acts">
      <button type="button" class="btn sm trtouch-mv${trMoveOn?' pri':''}" data-act="trMoveTog" aria-pressed="${trMoveOn}">${trMoveOn?'Cancel move':'Tap to move'}</button>
      <div class="trpad" role="group" aria-label="Move ${esc(trName(activeP))} one square">
        <button type="button" class="btn sm" data-act="trStep" data-dx="-1" data-dy="0" aria-label="Move left">←</button>
        <button type="button" class="btn sm" data-act="trStep" data-dx="0" data-dy="-1" aria-label="Move up">↑</button>
        <button type="button" class="btn sm" data-act="trStep" data-dx="0" data-dy="1" aria-label="Move down">↓</button>
        <button type="button" class="btn sm" data-act="trStep" data-dx="1" data-dy="0" aria-label="Move right">→</button>
      </div>
    </div>`:''}
  </div>`;

  return `<div class="rhead"><div><h2>${typeof hico==='function'?hico('whistle','Training ground'):'Training ground'}</h2>
  <p class="mute small" style="max-width:72ch;margin:4px 0 0">Interactive practice pitch for Third Season rules &amp; edge cases. Drag players, tap to move, toggle skills (names appear right above each player), and test Tackle Zones, Dodges, Jumps/Leaps, Blocks, Pushbacks, Passing Rulers, Fouls, and Pick-ups.</p></div>
  <label class="f trscen">Practice scenario<select id="trScen">${scenGroups.map(([gn,items])=>`<optgroup label="${esc(gn)}">${items.map(([k,n])=>`<option value="${k}"${trS.scen===k?' selected':''}>${esc(n)}</option>`).join('')}</optgroup>`).join('')}</select></label></div>
  <div class="trmodes-wrap"><div class="trmodes" role="tablist">${TR_MODES.map(([k,n])=>`<button type="button" role="tab" class="btn sm${trS.mode===k?' pri':''}" aria-selected="${trS.mode===k}" data-act="trMode" data-id="${k}">${n}</button>`).join('')}</div>
    ${trS.mode==='block'||trS.mode==='push'?`<label class="c trtog"><input type="checkbox" id="trBlitz"${trS.blitz?' checked':''}> It's a blitz</label>`:''}
    ${trS.mode==='pass'||trS.mode==='pickup'?`<div class="row trtogs"><label class="c trtog"><input type="checkbox" id="trRain"${trS.rain?' checked':''}> Pouring Rain (−1)</label>${trS.mode==='pass'?`<label class="c trtog"><input type="checkbox" id="trSunny"${trS.sunny?' checked':''}> Very Sunny (−1 PA)</label><label class="c trtog"><input type="checkbox" id="trBlizz"${trS.blizz?' checked':''}> Blizzard (Quick/Short)</label>`:''}</div>`:''}</div>
  <div class="trwrap"><div class="trleft">
    <div class="trframe${trMoveOn?' is-move':''}">${trBoard()}</div>
    ${touchBar}
    <div class="trleg" aria-label="Pitch key">
      <span><i class="trl sel"></i>Acting</span>
      <span><i class="trl tgt"></i>Target</span>
      <span><i class="trl ed"></i>Editing</span>
      <span><i class="trl mk"></i>Marked</span>
      <span><i class="trl dist"></i>Distracted</span>
      <span><i class="trl sk"></i>Skill tab</span>
      <span class="mute">· Drag, tap to move, or use arrows</span>
    </div>
    <div class="row trtools"><button type="button" class="btn sm" data-act="trAdd" data-id="h"><span class="trdot" style="background:${TR_SIDE.h.c}"></span>Add a Red</button><button type="button" class="btn sm" data-act="trAdd" data-id="a"><span class="trdot" style="background:${TR_SIDE.a.c}"></span>Add a Blue</button><button type="button" class="btn sm" data-act="trReset">Reset scenario</button><button type="button" class="btn sm" data-act="oddsCalc">${typeof ICO!=='undefined'?ICO.dice:''}Odds calculator</button>${trS.mode==='pass'?`<button type="button" class="btn sm" data-act="passChart">${typeof ICO!=='undefined'?ICO.ball:''}Open range chart</button>`:''}</div></div>
    <div class="trright"><section class="card glass trexp" aria-live="polite">${trExplain()}${rLink?`<p class="tiny trrule"><a class="rlink" href="${rLink[0]}">Read full ${esc(rLink[1])} rules →</a></p>`:''}</section><section class="card glass treditor">${trEditor()}</section></div></div>
  <p class="tiny mute sec">Rules: Blood Bowl Third Season (BB2025). Pass ranges follow the league's range chart; the translucent Range Ruler is drawn to true 1-square physical width so you can see exactly which squares qualify to intercept. Nothing on this pitch is saved to the league.</p>`;
}

/* ---- interaction ---- */
function trTap(p){
  trLastRoll=null;
  const sel=trS.pl.find(x=>x.id===trS.sel),again=trS.ed===p.id;trS.ed=p.id;
  if(trMoveOn){trSave();schedule();return}
  if(trS.mode==='tz'||!sel){trS.sel=p.id;trS.tgt='';trS.sq=null}
  else if(p===sel){if(again){trS.sel='';trS.tgt='';trS.sq=null}}
  else if((trS.mode==='block'||trS.mode==='push')&&p.team!==sel.team&&trAdj(sel,p)&&trUp(p)){trS.tgt=p.id;trS.sq=null}
  else if(trS.mode==='push'&&trS.tgt){
    const tgt=trS.pl.find(x=>x.id===trS.tgt);
    if(tgt&&trAdj(tgt,p))trS.sq=[p.x,p.y];   // clicking an occupied chain-push square selects that chain lane
  }
  else if(trS.mode==='foul'&&p.team!==sel.team&&trAdj(sel,p)&&p.down){trS.tgt=p.id}
  else if(trS.mode==='pass'&&p.team===sel.team)trS.sq=[p.x,p.y];
  trSave();schedule();
}
function trMove(p,x,y){if(!trIn(x,y)||trAt(x,y))return false;trLastRoll=null;p.x=x;p.y=y;if(trS.mode==='dodge'||trS.mode==='jump')trS.sq=null;trSave();schedule();return true}
function trSvgPt(clientX,clientY){const svg=$('#trBoard');if(!svg)return null;const ctm=svg.getScreenCTM();if(!ctm)return null;const pt=svg.createSVGPoint();pt.x=clientX;pt.y=clientY;return pt.matrixTransform(ctm.inverse())}
function trCellFromPt(q){if(!q)return null;let X=Math.floor(q.x/TR_C),Y=Math.floor(q.y/TR_C);if(trNarrow())[X,Y]=[Y,X];return [X,Y]}
function trCell(e,lift=0){const q=trSvgPt(e.clientX,e.clientY);if(!q)return null;return trCellFromPt({x:q.x,y:q.y+lift})}
function trUpdateDrop(q,p){
  const drop=$('#trDrop');if(!drop||!q)return;
  const c=trCellFromPt(q);
  if(!c||!trIn(c[0],c[1])){drop.style.display='none';return}
  const occ=trAt(c[0],c[1]),bad=!!(occ&&occ.id!==p.id);
  const [gx,gy]=trXY(c[0],c[1]);
  drop.setAttribute('x',gx*TR_C+2);drop.setAttribute('y',gy*TR_C+2);
  drop.classList.toggle('bad',bad);drop.style.display='';
}
/* Non-passive touchstart/touchmove listeners stop iOS Safari & Android Chrome from hijacking player drags into page scroll */
document.addEventListener('touchstart',e=>{if(e.touches.length===1&&e.target.closest?.('.trpl'))e.preventDefault()},{passive:false});
document.addEventListener('touchmove',e=>{if(trDrag)e.preventDefault()},{passive:false});
document.addEventListener('pointerdown',e=>{const g=e.target.closest?.('.trpl');if(!g||e.button>0)return;const p=trLoad().pl.find(x=>x.id===g.dataset.pid);if(!p)return;
  e.preventDefault();const svg=$('#trBoard');try{svg?.setPointerCapture?.(e.pointerId)}catch{}
  trDrag={p,g,svg,pid:e.pointerId,x0:e.clientX,y0:e.clientY,moved:false,lift:e.pointerType==='touch'?-24:0}});
document.addEventListener('pointermove',e=>{const D=trDrag;if(!D||e.pointerId!==D.pid)return;if(!D.moved&&Math.hypot(e.clientX-D.x0,e.clientY-D.y0)<6)return;D.moved=true;
  const q=trSvgPt(e.clientX,e.clientY);if(!q)return;
  const vx=q.x,vy=q.y+D.lift;
  D.g.setAttribute('transform',`translate(${vx} ${vy})`);D.g.classList.add('drag');
  trUpdateDrop({x:vx,y:vy},D.p);
  const svg=D.svg||$('#trBoard');
  if(svg)for(const tg of svg.querySelectorAll(`.trtag[data-tag-pid="${D.p.id}"]`))tg.style.opacity='0'});
const trEnd=e=>{const D=trDrag;if(!D||e.pointerId!==D.pid)return;
  try{D.svg?.releasePointerCapture?.(e.pointerId)}catch{}
  trDrag=null;
  const drop=$('#trDrop');if(drop)drop.style.display='none';
  if(!D.moved){trTap(D.p);return}
  trDragEndAt=Date.now();
  const c=trCell(e,D.lift);trS.ed=D.p.id;
  if(!c||!trMove(D.p,c[0],c[1]))schedule()};
document.addEventListener('pointerup',trEnd);document.addEventListener('pointercancel',e=>{if(trDrag&&e.pointerId===trDrag.pid){try{trDrag.svg?.releasePointerCapture?.(e.pointerId)}catch{}const drop=$('#trDrop');if(drop)drop.style.display='none';trDrag=null;schedule()}});
document.addEventListener('click',e=>{const r=e.target.closest?.('.trc');if(!r||trDrag||Date.now()-trDragEndAt<320)return;const x=+r.dataset.x,y=+r.dataset.y;
  if(trMoveOn){
    const mp=trS?.pl.find(p=>p.id===(trS.ed||trS.sel))||trS?.pl.find(p=>p.id===trS.sel);
    if(mp&&trMove(mp,x,y)){trMoveOn=false;return}
    return;
  }
  const sel=trS?.pl.find(p=>p.id===trS.sel);
  if(trS.mode==='pass'&&sel&&!(sel.x===x&&sel.y===y)){trLastRoll=null;trS.sq=[x,y];trSave();schedule()}
  else if((trS.mode==='dodge'||trS.mode==='jump')&&sel){trLastRoll=null;trS.sq=[x,y];trSave();schedule()}
  else if(trS.mode==='pickup'){trLastRoll=null;trS.sq=[x,y];trSave();schedule()}});
document.addEventListener('keydown',e=>{const g=e.target.closest?.('.trpl');if(!g)return;const p=trLoad().pl.find(x=>x.id===g.dataset.pid);if(!p)return;
  if(e.key==='Enter'||e.key===' '){e.preventDefault();trTap(p);afterRender(()=>$(`.trpl[data-pid="${p.id}"]`)?.focus({preventScroll:true}));return}
  let d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d)return;e.preventDefault();if(trNarrow())d=[d[1],d[0]];
  if(trMove(p,p.x+d[0],p.y+d[1]))afterRender(()=>$(`.trpl[data-pid="${p.id}"]`)?.focus({preventScroll:true}))});
document.addEventListener('change',e=>{const el=e.target;if(!trS)return;
  if(el.id==='trScen'){trLastRoll=null;trSet(el.value);schedule();return}
  if(el.id==='trBlitz'){trLastRoll=null;trS.blitz=el.checked;trSave();schedule();return}
  if(el.id==='trRain'){trLastRoll=null;trS.rain=el.checked;trSave();schedule();return}
  if(el.id==='trSunny'){trLastRoll=null;trS.sunny=el.checked;trSave();schedule();return}
  if(el.id==='trBlizz'){trLastRoll=null;trS.blizz=el.checked;trSave();schedule();return}
  const p=trS.pl.find(x=>x.id===(trS.ed||trS.sel))||trS.pl.find(x=>x.id===trS.sel);if(!p)return;
  if(el.dataset.tr==='down'){trLastRoll=null;p.down=el.checked;if(p.down)p.dist=false;trSave();schedule()}
  else if(el.dataset.tr==='dist'){trLastRoll=null;p.dist=el.checked;if(p.dist)p.down=false;trSave();schedule()}
  else if(el.dataset.tr){trLastRoll=null;p[el.dataset.tr]=int0(el.value);trSave();schedule()}
  else if(el.dataset.trsk){trLastRoll=null;const s=el.dataset.trsk;p.sk=el.checked?[...new Set([...(p.sk||[]),s])]:(p.sk||[]).filter(x=>x!==s);trSave();schedule()}});
matchMedia('(max-width:620px)').addEventListener?.('change',()=>{if(location.hash==='#training')schedule()});

function trNearestOpen(cx,cy){
  if(!trAt(cx,cy))return [cx,cy];
  for(let r=1;r<Math.max(TR_W,TR_H);r++)for(let dx=-r;dx<=r;dx++)for(let dy=-r;dy<=r;dy++)
    if(Math.max(Math.abs(dx),Math.abs(dy))===r&&trIn(cx+dx,cy+dy)&&!trAt(cx+dx,cy+dy))return [cx+dx,cy+dy];
  return [cx,cy];
}
const TR_ACT={
  trMode(k){
    trLoad();trMoveOn=false;trLastRoll=null;
    const prev=trS.mode,next=TR_MODES.some(m=>m[0]===k)?k:'tz';
    trS.mode=next;
    trS.sq=next==='pickup'?trNearestOpen(Math.floor(TR_W/2),Math.floor(TR_H/2)):null;
    const keepTgt=(prev==='block'&&next==='push')||(prev==='push'&&next==='block');
    if(!keepTgt)trS.tgt='';
    trSave();schedule();
  },
  trMoveTog(){trLoad();const p=trS.pl.find(x=>x.id===(trS.ed||trS.sel))||trS.pl.find(x=>x.id===trS.sel);if(!p){trMoveOn=false;return toast('Tap a player first.')}trMoveOn=!trMoveOn;schedule()},
  trStep(id,el){trLoad();const p=trS.pl.find(x=>x.id===(trS.ed||trS.sel))||trS.pl.find(x=>x.id===trS.sel);if(!p)return;let dx=Number(el.dataset.dx)||0,dy=Number(el.dataset.dy)||0;if(trNarrow())[dx,dy]=[dy,dx];if(!trMove(p,p.x+dx,p.y+dy))toast('Square blocked or off the pitch.')},
  trProne(){trLoad();const p=trS.pl.find(x=>x.id===(trS.ed||trS.sel))||trS.pl.find(x=>x.id===trS.sel);if(!p)return;trLastRoll=null;p.down=!p.down;if(p.down)p.dist=false;trSave();schedule()},
  trDist(){trLoad();const p=trS.pl.find(x=>x.id===(trS.ed||trS.sel))||trS.pl.find(x=>x.id===trS.sel);if(!p)return;trLastRoll=null;p.dist=!p.dist;if(p.dist)p.down=false;trSave();schedule()},
  trMakeAct(id){trLoad();if(trS.pl.some(p=>p.id===id)){trLastRoll=null;trS.sel=id;trS.ed=id;trS.tgt='';if(trS.mode!=='pickup')trS.sq=null;trSave();schedule()}},
  trTargetSq(id){trLoad();const p=trS.pl.find(x=>x.id===id);if(p&&trS.mode==='pass'&&p.id!==trS.sel){trLastRoll=null;trS.sq=[p.x,p.y];trSave();schedule()}},
  trRoll(){trLoad();trSimRoll();schedule()},
  trAdd(team){trLoad();trLastRoll=null;const t=team==='a'?'a':'h',n=1+Math.max(0,...trS.pl.filter(p=>p.team===t).map(p=>int0(p.id.slice(1))));
    const cols=t==='h'?[...Array(TR_W).keys()]:[...Array(TR_W).keys()].reverse(),mid=[5,4,6,3,7,2,8,1,9,0,10];
    for(const x of cols)for(const y of mid)if(!trAt(x,y)){trS.pl.push(trP(t+n,t,x,y));if(!trS.sel)trS.sel=t+n;trS.ed=t+n;trSave();schedule();return}
    toast('The pitch is full.')},
  trDel(){trLoad();trMoveOn=false;trLastRoll=null;const id=trS.ed||trS.sel;trS.pl=trS.pl.filter(p=>p.id!==id);if(trS.sel===id)trS.sel='';if(trS.tgt===id)trS.tgt='';trS.ed='';trSave();schedule()},
  trReset(){trLastRoll=null;trSet(trLoad().scen||'tz');schedule()},
};
const TR_PERM=Object.fromEntries(Object.keys(TR_ACT).map(k=>[k,()=>true]));

const TR_CSS=`
.trmodes-wrap{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin:12px 0 10px}
.trmodes{display:flex;gap:6px;flex-wrap:wrap;align-items:center;min-width:0}
.trtogs{gap:6px;flex-wrap:wrap}
.trtog{min-height:0;padding:5px 10px;border-radius:99px;background:var(--glass);border:1px solid var(--line);font-size:13.5px}
@media(max-width:620px){
  .trmodes-wrap{display:flex;flex-direction:column;align-items:stretch;gap:6px;margin:10px 0 8px;width:100%;max-width:100%;min-width:0}
  .trmodes{display:flex;flex-wrap:nowrap;width:100%;max-width:100%;min-width:0;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none;padding:2px 0 4px;gap:6px}
  .trmodes::-webkit-scrollbar{display:none}
  .trmodes .btn{flex:none;white-space:nowrap;min-height:38px;padding:0 12px}
  .trtog{align-self:flex-start}
}
.trscen{width:min(100%,300px);flex:0 1 300px}
.trwrap{display:grid;grid-template-columns:minmax(0,1.58fr) minmax(290px,1fr);gap:18px;align-items:start}
@media(max-width:940px){.trwrap{grid-template-columns:1fr}}
.trframe{padding:6px;border-radius:14px;background:linear-gradient(165deg,#192b1f,#0f1a13);border:1.5px solid color-mix(in srgb,var(--brass,#c49a3a) 48%,#223528);box-shadow:0 10px 24px rgba(0,0,0,.22),inset 0 1px 0 rgba(255,244,210,.12);transition:border-color .16s,box-shadow .16s}
.trframe.is-move{border-color:var(--win,#2ea062);box-shadow:0 0 0 2px color-mix(in srgb,var(--win,#2ea062) 32%,transparent),0 10px 24px rgba(0,0,0,.22)}
@media(max-width:620px){.trframe{max-width:440px;margin:0 auto;padding:4px}}
.trboard{width:100%;height:auto;display:block;border-radius:9px;touch-action:pan-y;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;background:#29693a}
.trboard.is-move .trc{fill:rgba(110,240,164,.05);stroke:rgba(160,255,200,.28)}
.trdrop{fill:rgba(92,224,148,.34);stroke:#ffd44c;stroke-width:2.8;stroke-dasharray:6 3;pointer-events:none}
.trdrop.bad{fill:rgba(220,53,69,.32);stroke:#ff6b6b}
.trtouch{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-top:8px;padding:8px 10px;border-radius:11px;background:var(--glass,var(--card));border:1px solid var(--glass-bd,var(--line))}
.trtouch.is-move{border-color:var(--win,#2ea062);background:color-mix(in srgb,var(--win,#2ea062) 10%,var(--glass,var(--card)))}
.trtouch-top{display:flex;align-items:center;justify-content:space-between;gap:8px;flex:1 1 auto;min-width:0}
.trtouch-who{display:inline-flex;align-items:center;gap:6px;min-width:0;font-size:14.5px}
.trtouch-hint{font-size:12.5px;color:var(--win,#2ea062);font-weight:600;margin-left:4px}
.trtouch-acts{display:flex;flex-wrap:nowrap;align-items:center;gap:6px;margin-left:auto}
.trpad{display:inline-flex;align-items:center;gap:4px;flex:none}
.trpad .btn{min-width:38px;min-height:38px;padding:0;justify-content:center;font-size:16px;font-weight:700}
@media(max-width:620px){
  .trtouch{padding:7px 8px;gap:7px}
  .trtouch-top{flex:1 1 100%}
  .trtouch-acts{width:100%;margin-left:0;justify-content:space-between}
  .trtouch-mv{flex:1 1 auto;justify-content:center}
  .trtouch .btn{min-height:42px}
  .trpad .btn{min-width:42px;min-height:42px}
}
.trpitch{fill:#29693a}.trchalk line,.trchalk circle{fill:none;stroke:rgba(255,255,255,.22);stroke-width:1.4}
.trc{fill:transparent;stroke:rgba(255,255,255,.16);stroke-width:1;cursor:pointer;transition:fill .1s}.trc:hover{fill:rgba(255,255,255,.08)}
.trtzp{fill:rgba(16,26,20,.72);pointer-events:none}.trn{font:700 11.5px "Saira Condensed",Barlow,sans-serif;fill:#f7f3e8;text-anchor:middle;pointer-events:none}
.trdg{fill:rgba(248,250,245,.88);stroke:#1b8c4e;stroke-width:2.2;pointer-events:none}.trdg.free{fill:rgba(255,255,255,.35);stroke:none}.trdg.mid{stroke:#d18e00;fill:rgba(255,249,232,.92)}.trdg.hard{stroke:#c6282e;fill:rgba(255,234,234,.93)}.trdg.on{stroke-width:3.5;stroke:#121c16;filter:drop-shadow(0 0 4px rgba(255,216,90,.8))}
.trdg.trjmp{stroke-dasharray:5 2.5}.trdg.trjmp.on{stroke-dasharray:none}
.trdn{font:800 14.5px "Saira Condensed",Barlow,sans-serif;fill:#13201a;text-anchor:middle;pointer-events:none}
.trarc{fill:none;stroke:#ffd85a;stroke-width:3;stroke-dasharray:6 4;stroke-linecap:round;pointer-events:none;filter:drop-shadow(0 1px 2px rgba(0,0,0,.55))}
.trband{pointer-events:none;opacity:.48}.trband.Q{fill:#7cd98e}.trband.S{fill:#f3dd4e}.trband.L{fill:#f59c38}.trband.B{fill:#df4e4e}.trband.blizz{opacity:.18}
.trbl{font:700 8.5px "Saira Condensed",Barlow,sans-serif;fill:rgba(255,255,255,.86);paint-order:stroke;stroke:rgba(12,20,15,.72);stroke-width:2;pointer-events:none}
.trrbody{fill:rgba(255,228,128,.28)}.trredge{stroke:#ffd85a;stroke-width:1.9;stroke-linecap:round}.trrtick{stroke:rgba(255,228,128,.75);stroke-width:1.3;stroke-dasharray:3 2}.trrtxt{font:800 9px "Saira Condensed",Barlow,sans-serif;fill:#fff5cc;text-anchor:end;paint-order:stroke;stroke:rgba(16,24,18,.7);stroke-width:2}
.trruler.far .trrbody{fill:rgba(255,95,95,.24)}.trruler.far .trredge{stroke:#ff6b6b;stroke-dasharray:6 4}
.trline{stroke:rgba(255,240,180,.78);stroke-width:1.6;stroke-dasharray:5 4;stroke-linecap:round;pointer-events:none}.trline.far{stroke:#ff7a7a}
.trsq{fill:rgba(255,216,90,.18);stroke:#ffd85a;stroke-width:2.6;pointer-events:none}
.trint{fill:rgba(255,196,46,.34);stroke:#ffd85a;stroke-width:2.2;stroke-dasharray:5 3;pointer-events:none}.trint.blk{fill:rgba(220,53,69,.26);stroke:#ff6b6b}
.trblk{stroke:#fff;stroke-width:4.2;stroke-linecap:round;pointer-events:none;filter:drop-shadow(0 1px 2px rgba(0,0,0,.45))}
.trfoul{stroke:#ff5a60;stroke-width:4.2;stroke-dasharray:5 3;stroke-linecap:round;pointer-events:none}
.trast{stroke:#ffd85a;stroke-width:2.6;stroke-dasharray:6 4;stroke-linecap:round;pointer-events:none}.trast.d{stroke:#ff9ea3}.trast.no{stroke:rgba(255,255,255,.42);stroke-dasharray:2 5}
.trpush{fill:rgba(92,224,148,.34);stroke:#6ef0a4;stroke-width:2.1;pointer-events:none}.trpush.spec{fill:rgba(96,216,245,.32);stroke:#7ce8ff}
.trpush.chain{fill:rgba(255,196,61,.34);stroke:#ffd85a;stroke-dasharray:5 3}.trpush.chain.on{stroke-dasharray:none;stroke-width:2.8}
.trparr{stroke:#fff;stroke-width:2.4;stroke-linecap:round;pointer-events:none}.trparr.chain{stroke:#ffd85a}.trparr.surf{stroke:#ff5a60;stroke-width:2.8}
.trsurf{fill:#b51c24;stroke:#ffe4e4;stroke-width:1.1;pointer-events:none}.trsurft{font:800 9px "Saira Condensed",Barlow,sans-serif;fill:#fff;text-anchor:middle;letter-spacing:.05em;pointer-events:none}
.trsec{fill:rgba(79,208,138,.22);stroke:rgba(140,240,185,.35);stroke-width:1;pointer-events:none}.trsec.bad{fill:rgba(224,62,68,.20);stroke:rgba(255,130,130,.38)}
.trhi{pointer-events:none}.trhi.sel{fill:rgba(255,212,76,.22);stroke:#ffd44c;stroke-width:2.8}.trhi.tgt{fill:rgba(255,86,92,.22);stroke:#ff5e64;stroke-width:2.6;stroke-dasharray:7 3}.trhi.catch{fill:rgba(82,224,144,.22);stroke:#66ec9e;stroke-width:2.6}.trhi.ed{fill:rgba(124,232,255,.16);stroke:#7ce8ff;stroke-width:2.2;stroke-dasharray:5 3}
.trpl{cursor:grab;touch-action:none;outline:none}.trpl.drag{cursor:grabbing;pointer-events:none}.trpl.drag .trb{filter:drop-shadow(0 5px 8px rgba(0,0,0,.55))}
.trsh{fill:rgba(0,0,0,.32);pointer-events:none}.trb{pointer-events:all}.trrim{fill:none;stroke:rgba(255,255,255,.92);stroke-width:1.9;pointer-events:none}
.trpl.sel .trrim{stroke:#ffd44c;stroke-width:2.6}.trpl.tgt .trrim{stroke:#ffe2e2;stroke-width:2.5}.trpl:focus-visible .trrim{stroke:#fff;stroke-width:3.8}
.trt{font:800 15px "Saira Condensed",Barlow,sans-serif;fill:#fff;text-anchor:middle;pointer-events:none;paint-order:stroke;stroke:rgba(0,0,0,.35);stroke-width:1.3}
.trpl.down .trb,.trpl.down .trrim{opacity:.52}.trpl.down .trrim{stroke-dasharray:4 3}.trdown{stroke:#fff;stroke-width:2.1;opacity:.85;pointer-events:none}
.trpl.dist .trb{opacity:.82}.trpl.dist .trrim{stroke:#c084fc;stroke-width:2.4;stroke-dasharray:4 2.5}
.trdist-b{fill:#6d28d9;stroke:#f5e6ff;stroke-width:1.1;pointer-events:none}.trdist-t{font:800 8.5px "Saira Condensed",Barlow,sans-serif;fill:#fff;text-anchor:middle;pointer-events:none}
.trmk{fill:none;stroke:#ffd24c;stroke-width:2;stroke-linecap:round;pointer-events:none;opacity:.92}
.trsktab{fill:#131f18;stroke:#e2b342;stroke-width:1.15;filter:drop-shadow(0 1.5px 2px rgba(0,0,0,.45))}.trskt{font:700 8px Barlow,sans-serif;fill:#faf4e2;text-anchor:middle}
.trrole{stroke-width:1}.trrole.sel{fill:#ffd44c;stroke:#1a2218}.trrole.tgt{fill:#d93038;stroke:#fff}.trrole.catch{fill:#249e58;stroke:#fff}.trrole.ed{fill:#18303b;stroke:#7ce8ff}
.trrolet{font:800 7.2px "Saira Condensed",Barlow,sans-serif;text-anchor:middle;letter-spacing:.05em}.trrolet.sel{fill:#141d17}.trrolet.tgt,.trrolet.catch{fill:#fff}.trrolet.ed{fill:#bff3ff}
.trleg{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;margin:8px 2px 0;font-size:12.5px;color:var(--mute)}
.trleg span{display:inline-flex;align-items:center;gap:5px}
.trl{display:inline-block;width:13px;height:13px;border-radius:4px;flex:none}
.trl.sel{background:rgba(255,212,76,.28);border:2px solid #e0a81e}.trl.tgt{background:rgba(220,53,69,.24);border:2px dashed #d93038}.trl.ed{background:rgba(124,232,255,.22);border:2px dashed #2e9cb8}.trl.mk{border:2px dotted #d99b10;border-radius:2px;background:none}.trl.dist{background:rgba(192,132,252,.22);border:2px dashed #a855f7}.trl.sk{width:20px;height:11px;border-radius:99px;background:#131f18;border:1.5px solid #e2b342}
.trtools{margin-top:10px}.trdot{display:inline-block;width:12px;height:12px;border-radius:50%;margin-right:6px;vertical-align:-1px;border:1.5px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.25)}
.trright{display:grid;gap:14px}.trexp p{margin:0 0 10px}.trexp p:last-child{margin-bottom:0}.trrule{margin:10px 0 0;padding-top:8px;border-top:1px solid var(--line)}
.trres{background:var(--glass-soft,var(--soft));border-left:3px solid var(--brass,#c49a3a);border-radius:10px;padding:10px 12px;margin:0 0 10px}.trbig{font-size:17.5px}.trgood{color:var(--win,#2ea062);font-weight:700}.trbad{color:var(--red);font-weight:700}
.trodds{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 4px}
.trodd{display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border-radius:99px;font-size:12.5px;border:1px solid var(--line);background:var(--card)}
.trodd.good{border-color:color-mix(in srgb,var(--win,#2ea062) 55%,transparent);color:var(--win,#2ea062)}
.trodd.mid{border-color:color-mix(in srgb,var(--brass,#c49a3a) 55%,transparent);color:var(--ink)}
.trodd.bad{border-color:color-mix(in srgb,var(--red) 55%,transparent);color:var(--red)}
.trsim-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:8px;padding-top:8px;border-top:1px dashed var(--line)}
.trsim-out{font-size:13px;padding:3px 9px;border-radius:8px;background:var(--card);border:1px solid var(--line)}
.trsim-out.good{border-color:color-mix(in srgb,var(--win,#2ea062) 60%,transparent);color:var(--win,#2ea062)}
.trsim-out.mid{border-color:color-mix(in srgb,var(--brass,#c49a3a) 60%,transparent);color:var(--ink)}
.trsim-out.bad{border-color:color-mix(in srgb,var(--red) 60%,transparent);color:var(--red)}
.trstates{display:grid;gap:2px;margin:2px 0}
.trmods{margin:4px 0 10px;padding-left:18px}.trmods li{margin:2px 0}.trmods li.no{color:var(--mute)}
.trchip{font:600 12px/1 Barlow,sans-serif;padding:3px 8px;border-radius:99px;background:var(--soft);color:var(--mute);vertical-align:1px}
.trskchips{display:flex;flex-wrap:wrap;gap:5px;margin:8px 0 0}.trskchip{font:600 12px/1.1 Barlow,sans-serif;padding:3px 8px;border-radius:99px;background:#16241b;color:#f5ebd0;border:1px solid color-mix(in srgb,var(--brass,#c49a3a) 60%,transparent)}
.trstats{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:10px 0 6px}
.trskg{border:1px solid var(--line);border-radius:10px;margin:10px 0 0;padding:4px 10px 6px;display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:2px 8px}
.trskg legend{font-weight:700;font-size:12.5px;color:var(--mute);padding:0 4px}
.trskrow{display:flex;align-items:center;gap:4px;min-width:0}.trskrow label.c{min-height:32px;font-size:14px;flex:1;min-width:0}
.trmore{margin-top:10px}.trmore summary{cursor:pointer;font:600 13.5px/1.3 Barlow,sans-serif;color:var(--mute);padding:4px 2px;user-select:none}.trmore summary:hover{color:var(--ink)}
a.skl.trski{flex:none;display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;border:1px solid var(--line);color:var(--mute);font:700 11.5px/1 Barlow,sans-serif;text-decoration:none;transition:border-color .12s,color .12s,background .12s}
a.skl.trski:hover,a.skl.trski:focus-visible{border-color:var(--acc);color:var(--acc);background:color-mix(in srgb,var(--acc) 10%,transparent);text-decoration:none}
`;
document.head.insertAdjacentHTML('beforeend',`<style>${TR_CSS}</style>`);
Object.assign(ACT,TR_ACT);
Object.assign(PERM,TR_PERM);
window.__TR={vTraining,trSet,isDrag:()=>!!trDrag};
})(window.__BB);
