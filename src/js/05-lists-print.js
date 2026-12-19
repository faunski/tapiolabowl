/* ---------- one-off team lists (EuroBowl 2026 / World Cup 2027) ---------- */
const drafts={},dirty={},saving={},saveTimers={};
const flushAllLists=()=>{for(const id of Object.keys(dirty))if(dirty[id])flushList(id)};   // leaving a list, or the page: save now instead of in a second
const listCols=L=>[col(L.c1,RACE_EMBLEM[L.race]?.[0]||'#1b5a35'),col(L.c2,'#f2f6f0')];   // a team list's colours: the ones chosen for it (older lists: the race's colour and off-white), on its card and in its colour pickers alike
function draftOf(id){const doc=S.data.lists.get(id);if(!doc){if(dirty[id]||saving[id])return drafts[id]||null;delete drafts[id];return null}if(!drafts[id]||(!dirty[id]&&!saving[id]))drafts[id]=JSON.parse(JSON.stringify(strip(doc)));return drafts[id]}
const listBudget=L=>L.budget==null||L.budget===''?CUSTOM.dflt:Math.min(5000,Math.max(0,int0(L.budget)));   // custom ruleset: the treasury the coach set, in k
/* variants: lists for the same team share a group id (an old list's group is its own id); each variant is its own list */
const lgrp=L=>L.group||L.id;
const vName=L=>String(L.vname||'').trim();
const vLabel=L=>{const n=vName(L);if(n)return n;const vs=variantsOf(L),i=vs.findIndex(x=>x.id===L.id);return i<=0?'Original':'Variant '+(i+1)};   // L needs its id; a list without variants has no label
const VAR_HELP='Variants are other versions of this same team: for example one roster for EuroBowl and another for the World Cup, or a custom treasury. Each variant has its own players, skills, staff and ruleset; the team name and coach are shared. Pick one in this menu to switch; the site remembers the one you used last.';
/* the variant you were last on: remembered on this device (localStorage) and, for your own lists, on the list itself (pickedAt) so other devices follow */
const varMem=()=>{try{return JSON.parse(localStorage.getItem('tbb-variant')||'{}')||{}}catch{return {}}};
function varRemember(L){const g=lgrp(L),m=varMem();if(m[g]?.id===L.id)return;m[g]={id:L.id,at:Date.now()};try{localStorage.setItem('tbb-variant',JSON.stringify(m))}catch{}}
function leadOf(G){
  const m=varMem()[lgrp(G[0])],loc=m&&G.find(x=>x.id===m.id),d=G.reduce((b,x)=>num(x.pickedAt)>num(b?.pickedAt)?x:b,null),dp=num(d?.pickedAt);
  if(loc&&(!dp||num(m.at)>=dp))return loc;if(dp)return d;
  return G.slice().sort((a,b)=>num(b.updatedAt)-num(a.updatedAt))[0];
}
function variantsOf(L){const g=lgrp(L),cur=L.id&&drafts[L.id]?{...drafts[L.id],id:L.id}:L;
  return [...S.data.lists.values()].filter(x=>lgrp(x)===g).map(x=>x.id===cur.id?cur:x).sort((a,b)=>num(a.createdAt)-num(b.createdAt)||String(a.id).localeCompare(String(b.id)))}
function listGroups(ls){   // one entry per team: the variant you were last on first, then the others (oldest first); teams by their latest change
  const m=new Map();for(const L of ls){const g=lgrp(L);if(!m.has(g))m.set(g,[]);m.get(g).push(L)}
  const last=G=>Math.max(...G.map(x=>Math.max(num(x.updatedAt),num(x.pickedAt))));
  return [...m.values()].map(G=>{G.sort((a,b)=>num(a.createdAt)-num(b.createdAt));const l=leadOf(G);return [l,...G.filter(x=>x!==l)]}).sort((a,b)=>last(b)-last(a));
}
function ebTier(k){const n=EB.tierOf[k];return n?{n,...EB.tiers[n]}:null}
const wcStarTax=c=>c<=200?18:c<=300?24:32;
function listLabel(p,i){return p.name?p.name:`#${p.num||i+1} ${p.pos}`}
function listCaptainIdx(L){
  if(!L||!hasCaptainRule(L.race))return -1;
  const t=TEAMS[L.race];if(!t)return -1;
  return (L.players||[]).findIndex(p=>p&&p.captain&&!t.p.find(x=>x.n===p.pos)?.bg);
}
function checkList(L){
  const t=TEAMS[L.race],R=RULESETS[L.rules],o={err:[],note:[],rows:[],gold:0,skill:0,budget:0,skillBudget:0,plGold:0,rrGold:0,sidelineGold:0,staff:0,ind:0,starGold:0,starSlots:0,ff:0,ffUsed:0,unit:L.rules==='wc27'?'SPP':'k',t,R};
  if(!t||!R){o.err.push('This list has an unknown team or ruleset.');return o}
  const isEB=R===EB,isCU=R===CUSTOM,tier=isEB?ebTier(L.race):null,wc=isEB||isCU?null:WC.teams[L.race];
  if(isEB&&!tier){o.err.push(`${t.n} teams aren't in the EuroBowl 2026 tier list.`);return o}
  if(!isEB&&!isCU&&!wc){o.err.push(`${t.n} teams aren't in the World Cup 2027 tier table.`);return o}
  const stars=(L.stars||[]).filter(s=>s&&(s.name||num(s.cost)));
  if(isEB){o.budget=tier.tb;o.skillBudget=tier.sg;o.ff=tier.ff;o.tierText=`Tier ${tier.n}: team budget ${tier.tb}k, Skill Gold ${tier.sg}k, Flowing Funds ${tier.ff}k`}
  else if(isCU){const v=cfg().val;o.budget=listBudget(L);o.skillBudget=0;o.tierText=`Treasury ${o.budget}k, set by you; extra skills are paid from it (primary ${v.p}k, secondary ${v.s}k; elite ${v.pe}k / ${v.se}k)`}
  else{o.budget=wc[0];o.skillBudget=wc[1];o.stacks=(wc[1]>=60?2:1);o.starsOk=wc[1]>=60;o.tierText=`${wc[0]}k gold and ${wc[1]} SPP; ${o.stacks===2?'two skills on up to two players':'two skills on one player'}; Star Players ${o.starsOk?'allowed':'not allowed'}`}
  const P=L.players||[],counts={},capIdx=listCaptainIdx(L);let bgc=0,insig=0,secN=0,stackN=0;
  P.forEach((pl,i)=>{
    const pos=t.p.find(x=>x.n===pl.pos),row={gold:0,sc:0,kinds:[],label:listLabel(pl,i)};o.rows.push(row);
    if(!pos){o.err.push(`${row.label}: ${pl.pos} isn't a ${t.n} position.`);return}
    row.pos=pos;row.gold=pos.cost;o.plGold+=pos.cost;counts[pos.n]=(counts[pos.n]||0)+1;if(pos.bg)bgc++;if(/Insignificant/.test(pos.sk))insig++;
    const base=new Set(pos.sk.split(', ').map(normSk)),sks=(pl.skills||[]).filter(Boolean),seen=new Set(),curHave=pos.sk.split(', ').filter(Boolean);
    if(i===capIdx&&!base.has('pro')){base.add('pro');curHave.push('Pro')}
    for(const sk of sks){const kd=skAccess(pos,sk);row.kinds.push(kd);
      if(!kd)o.err.push(`${row.label}: ${sk} isn't in this player's primary or secondary skills.`);
      const isBase=base.has(normSk(sk)),isDup=seen.has(normSk(sk));
      if(isBase)o.err.push(`${row.label} already has ${sk}.`);
      if(isDup)o.err.push(`${row.label} has ${sk} twice.`);
      if(!isBase&&!isDup){const leg=skLegalFor(curHave,sk);if(!leg.ok)o.err.push(`${row.label}: ${leg.why}`)}
      seen.add(normSk(sk));curHave.push(sk)}
    if(sks.length>2)o.err.push(`${row.label}: at most two skills per player.`);
    if(isEB){
      if(sks.length===1){const e=ELITE.has(sks[0]);row.sc=row.kinds[0]==='S'?(e?50:40):(e?30:20);if(row.kinds[0]==='S')secN++}
      else if(sks.length===2){if(row.kinds.some(k=>k!=='P')){o.err.push(`${row.label}: a stack must be two primary skills.`);if(row.kinds.includes('S'))secN++}row.sc=50+10*sks.filter(x=>ELITE.has(x)).length;stackN++}
    } else if(isCU){const v=cfg().val;   // custom budget: each skill costs its league value, out of the treasury
      sks.slice(0,2).forEach((sk,j)=>{const e=ELITE.has(sk);row.sc+=num(row.kinds[j]==='S'?(e?v.se:v.s):(e?v.pe:v.p))});
    } else {
      sks.slice(0,2).forEach((sk,j)=>{row.sc+=(row.kinds[j]==='S'?(j?12:10):(j?8:6))+(ELITE.has(sk)?2:0)});
      if(sks.length===2)stackN++;if(sks.some((_,j)=>row.kinds[j]==='S'))secN++;
    }
    o.gold+=row.gold+(isCU?row.sc:0);o.skill+=row.sc;
  });
  for(const [nm,cn] of Object.entries(counts)){const d=t.p.find(x=>x.n===nm);if(cn>d.max)o.err.push(`Too many ${nm}s: ${cn} (maximum ${d.max}).`)}
  if(t.bg&&bgc>t.bg)o.err.push(`${t.n} teams may include ${t.bg} Big Guy${t.bg===1?'':'s'} in total; this list has ${bgc}.`);
  if(insig>P.length-insig)o.err.push('More players with the Insignificant trait than without it.');
  // staff
  const rr=int0(L.rr),ac=int0(L.ac),ch=int0(L.ch),fans=int0(L.fans),fanMax=R.fanMax||3,fanCost=R.fanCost||5;
  if(rr>8)o.err.push('At most 8 team re-rolls.');if(ac>6)o.err.push('At most 6 assistant coaches.');if(ch>6)o.err.push('At most 6 cheerleaders.');if(fans>fanMax)o.err.push(`At most ${fanMax} extra dedicated fans.`);
  if(L.apo&&!t.apo)o.err.push(`${t.n} teams can't hire an apothecary.`);
  o.rrGold=rr*t.rr;o.sidelineGold=(L.apo&&t.apo?50:0)+ac*10+ch*10+fans*fanCost;o.staff=o.rrGold+o.sidelineGold;o.gold+=o.staff;
  // inducements
  o.ind=0;
  for(const [k,v] of Object.entries(L.ind||{})){const n=int0(v);if(!n)continue;const d=IND[k];
    if(!d||!R.ind.includes(k)){o.err.push(`${d?d.n:k} isn't allowed in ${R.short}.`);continue}
    if(d.ok&&!d.ok(t))o.err.push(`${d.n}: ${d.why}.`);if(n>indMax(d,t))o.err.push(`${d.n}: at most ${indMax(d,t)}.`);
    o.ind+=n*d.c(t)}
  o.gold+=o.ind;
  // stars
  const starCost=stars.reduce((a,s)=>a+Math.max(0,num(s.cost)),0),starSlotsUsed=stars.reduce((a,s)=>a+starSlots(s),0);
  o.starGold=starCost;o.gold+=starCost;o.starSkill=0;o.starSlots=starSlotsUsed;
  if(P.length+starSlotsUsed>16)o.err.push(`${P.length+starSlotsUsed} players${starSlotsUsed?' including Star Players':''}: the maximum is 16.`);
  if(stars.length){
    if(stars.some(s=>!s.name||!(num(s.cost)>0)))o.err.push('Give every Star Player a name and a cost.');
    if(starSlotsUsed>2)o.err.push(`At most 2 Star Players may be hired (${starSlotsUsed} slots used).`);
    const seenStars=new Set(),favNeeds=new Set(),tLgs=(t.leagues||'').split(', ').filter(Boolean);
    let lgOk=tLgs.slice(),hasSWStar=false;
    for(const s of stars){
      const sp=starInfo(s.name),k=starKey(s.name);
      if(k){if(seenStars.has(k))o.err.push(`${s.name} can only be hired once.`);seenStars.add(k)}
      if(sp){
        const pf=starPlaysFor(sp,t);
        if(!pf.ok)o.err.push(`${sp.n} doesn't play for ${t.n} teams.`);
        else{
          if(pf.needFav)favNeeds.add(pf.needFav);
          if(tLgs.length>1)lgOk=lgOk.filter(l=>starTeamLeagues(sp,t).includes(l));
        }
        if(starHasSW(sp))hasSWStar=true;
      }
    }
    if(favNeeds.size>1)o.err.push(`Can't combine ${[...favNeeds].join(' and ')} Star Players on the same team.`);
    if(tLgs.length>1&&seenStars.size>1&&!lgOk.length)o.err.push(`Can't combine Star Players from different leagues on a ${t.n} team (choose one of ${tLgs.join(' or ')}).`);
    if(isEB){
      if(tier.n<5)o.err.push(`Tier ${tier.n} teams can't take Star Players in EuroBowl 2026.`);
      else{const kindOfStar=s=>{const k=starEbKind(s.name);return k==='leg'||k==='vet'?k:(s.kind==='leg'?'leg':'vet')};
        const v=stars.filter(s=>kindOfStar(s)!=='leg').length,l=stars.filter(s=>kindOfStar(s)==='leg').length;
        if(l>1)o.err.push('Only one Legend may be taken.');if(l&&v)o.err.push("A Legend can't be taken alongside a Veteran.");if(v>2)o.err.push('At most two Veterans.');
        o.starSkill=v*tier.vet+l*tier.leg}
      for(const s of stars){const kd=starEbKind(s.name);
        if(kd==='banned')o.err.push(`${s.name} is banned at EuroBowl 2026.`);
        else if(s.name&&!kd)o.note.push(`${s.name} isn't on the EuroBowl Veterans or Legends list; check the name.`)}
      if(secN||stackN)o.err.push("Teams with a Star Player can't take Secondary or Stack advancements.");
      if(P.length+starSlotsUsed<11)o.err.push(`${P.length+starSlotsUsed} players including Star Players: the minimum is 11.`);
    } else if(isCU){
      if(P.length+starSlotsUsed<11)o.err.push(`${P.length+starSlotsUsed} players including Star Players: the minimum is 11.`);
    } else {
      if(!o.starsOk)o.err.push(`${t.n} teams can't take Star Players at the World Cup.`);
      for(const s of stars)if(starWcBanned(s.name))o.err.push(`${s.name} is banned at World Cup 2027.`);
      o.starSkill=wcStarTax(starCost);
      if(hasSWStar&&int0((L.ind||{}).bribes)>2)o.err.push('Taking a Star Player with Secret Weapon limits Bribes to 2 at the World Cup.');
      if(P.length<11)o.err.push(`Hire 11 regular players before any Star Players (${P.length} so far).`);
      o.stacks=Math.max(0,o.stacks-starSlotsUsed);
    }
  } else if(P.length<11)o.err.push(`${P.length} player${P.length===1?'':'s'}: the minimum is 11.`);
  o.skill+=o.starSkill;
  if(isEB){if(secN>3)o.err.push(`${secN} players have a Secondary advancement: the maximum is 3.`);if(stackN>3)o.err.push(`${stackN} players have a Stack: the maximum is 3.`)}
  else if(!isCU&&stackN>o.stacks)o.err.push(`${stackN} players have two skills: this team may stack on ${o.stacks} player${o.stacks===1?'':'s'}${stars.length?' (each Star Player uses one)':''}.`);
  if(isEB){   // Flowing Funds: one shared pool that covers going over the team budget, the Skill Gold, or both
    o.ffGold=Math.max(0,o.gold-o.budget);o.ffSkill=Math.max(0,o.skill-o.skillBudget);o.ffUsed=o.ffGold+o.ffSkill;
    const over=[o.ffGold?`${o.ffGold}k over the team budget`:'',o.ffSkill?`${o.ffSkill}k over the Skill Gold`:''].filter(Boolean).join(' and ');
    if(o.ffUsed>o.ff)o.err.push(`Over budget: ${over}, ${o.ffUsed}k in all, but Flowing Funds only cover ${o.ff}k.`);
    else if(o.ffUsed)o.note.push(`${o.ffUsed}k of the ${o.ff}k Flowing Funds used (${over}).`);
    if(o.gold<o.budget)o.note.push(`${o.budget-o.gold}k of the team budget is unspent and will be lost.`);
    if(o.skill<o.skillBudget)o.note.push(`${o.skillBudget-o.skill}k Skill Gold unspent and will be lost.`);
    if(o.ffUsed<o.ff&&(o.gold<o.budget||o.skill<o.skillBudget))o.note.push(`${o.ff-o.ffUsed}k Flowing Funds unused (they only cover going over a budget).`);
  } else if(isCU){
    if(o.gold>o.budget)o.err.push(`Over the treasury: ${o.gold}k spent of ${o.budget}k.`);
    else if(o.gold<o.budget)o.note.push(`${o.budget-o.gold}k of the treasury is left.`);
  } else {
    if(o.gold>o.budget)o.err.push(`Over budget: ${o.gold}k spent of ${o.budget}k.`);
    if(o.skill>o.skillBudget)o.err.push(`Over the skill budget: ${o.skill} SPP of ${o.skillBudget} SPP.`);
    if(o.gold<o.budget)o.note.push(`${o.budget-o.gold}k of the team budget is unspent and will be lost.`);
    if(o.skill<o.skillBudget)o.note.push(`${o.skillBudget-o.skill} SPP unspent and will be lost.`);
  }
  o.secN=secN;o.stackN=stackN;o.ok=!o.err.length;return o;
}
function skillOptions(pos,cur,slot,rules,first,extraHave){
  const have=[...pos.sk.split(', ').filter(Boolean),...(extraHave||[]),...(slot===1&&first?[first]:[])];
  const cats=(l,kind)=>[...l].filter(c=>SKILLS[c]).map(c=>{
    const opts=SKILLS[c].filter(s=>s===cur||skLegalFor(have,s).ok);
    return opts.length?`<optgroup label="${kind==='P'?'Primary':'Secondary'}: ${CATN[c]}">${opts.map(s=>`<option value="${esc(s)}"${s===cur?' selected':''} title="${esc(skPlain(s))}">${esc(s)}${ELITE.has(s)?' (elite)':''}</option>`).join('')}</optgroup>`:'';
  }).join('');
  const secOk=!(rules==='eb26'&&slot===1);
  return `<option value="">${slot?'Second skill (stack)':'No extra skill'}</option>${cats(pos.pri||'','P')}${secOk?cats(pos.sec||'','S'):''}`;
}
const listOpenRace={};
const RCHEV='<svg class="lrace-chev" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>';
function vLists(){
  const ls=[...S.data.lists.values()].sort((a,b)=>num(b.updatedAt)-num(a.updatedAt));
  const card=G=>{
    const L=G[0],r=checkList(L),t=TEAMS[L.race],allVs=variantsOf(L);
    const vInfo=G.length>1
      ?`<div class="tiny mute" style="margin-top:8px">${G.length} variants: <b>${esc(vLabel(L))}</b>${G.slice(1).map(x=>' · '+esc(vLabel(x))).join('')}</div>`
      :allVs.length>1?`<div class="tiny mute" style="margin-top:8px">Variant: <b>${esc(vLabel(L))}</b></div>`:'';
    return `<a class="tcard" href="#list-${esc(L.id)}" style="--pri:${listCols(L)[0]};--sec:${listCols(L)[1]}">${raceWatermark(L.race)}<div class="band"></div><div class="in"><div class="row" style="flex-wrap:nowrap;gap:12px;align-items:flex-start">${raceEmblem(L.race,40)}<div><h3>${esc(L.name||'Untitled list')}</h3><div class="mute small tmeta"><span>${esc(t?t.n:'?')} · ${esc(RULESETS[L.rules]?.short||'')}</span><span class="tcoach">${L.coach?'Coach '+esc(L.coach):'No coach set'}</span></div></div></div>${vInfo}<div class="row small tpills"><span class="pill">${(L.players||[]).length} players</span><span class="pill">${r.gold}k / ${r.budget}k</span>${r.ok?'<span class="pill grn">Legal</span>':`<span class="pill red">${r.err.length} problem${r.err.length===1?'':'s'}</span>`}</div></div></a>`;
  };
  const cnt=n=>`${n} team${n===1?'':'s'}`,rcnt=n=>`${n} race${n===1?'':'s'}`;
  const raceBlock=(bkey,btitle,items)=>{
    const byR=new Map();
    for(const L of items){const rk=L.race||'unknown';if(!byR.has(rk))byR.set(rk,[]);byR.get(rk).push(L)}
    const races=[...byR.keys()].sort((a,b)=>(TEAMS[a]?.n||a).localeCompare(TEAMS[b]?.n||b));
    const openRk=listOpenRace[bkey]&&byR.has(listOpenRace[bkey])?listOpenRace[bkey]:'';
    if(!openRk&&listOpenRace[bkey])delete listOpenRace[bkey];
    const btns=races.map(rk=>{
      const gs=listGroups(byR.get(rk)),nm=TEAMS[rk]?.n||rk,rc=RACE_EMBLEM[rk]?.[0]||'#6b7280',on=rk===openRk;
      return `<button type="button" class="lrace-btn${on?' on':''}" data-act="lRace" data-bucket="${esc(bkey)}" data-race="${esc(rk)}" aria-expanded="${on}" style="--rc:${esc(rc)}">${raceEmblem(rk,30)}<span class="lrace-m"><b>${esc(nm)}</b><span class="tiny mute">${cnt(gs.length)}</span></span>${RCHEV}</button>`;
    }).join('');
    let pan='';
    if(openRk){
      const gs=listGroups(byR.get(openRk)),nm=TEAMS[openRk]?.n||openRk;
      pan=`<div class="lrace-panel" data-bucket="${esc(bkey)}" data-race="${esc(openRk)}"><div class="lrace-ph"><span class="row" style="gap:8px">${raceEmblem(openRk,24)}<h4>${esc(nm)}</h4><span class="tiny mute">${esc(btitle)} · ${cnt(gs.length)}</span></span><button type="button" class="btn xs ghost" data-act="lRace" data-bucket="${esc(bkey)}" data-race="${esc(openRk)}" aria-label="Close ${esc(nm)}">✕</button></div><div class="grid lcat-grid">${gs.map(card).join('')}</div></div>`;
    }
    const teamsN=listGroups(items).length;
    return {html:`<div class="lrace-grid">${btns}</div>${pan}`,racesN:races.length,teamsN};
  };
  const secs=[];
  for(const [rk,title] of [['eb26',EB.short],['wc27',WC.short]]){
    const items=ls.filter(L=>L.rules===rk);
    if(items.length){const blk=raceBlock(rk,title,items);secs.push(`<section class="lcat" data-cat="${rk}"><div class="lcat-h"><h3>${esc(title)}</h3><span class="tiny mute">${rcnt(blk.racesN)} · ${cnt(blk.teamsN)}</span></div>${blk.html}</section>`)}
  }
  const cus=ls.filter(L=>L.rules==='custom');
  if(cus.length){
    const byB=new Map();
    for(const L of cus){const b=listBudget(L);if(!byB.has(b))byB.set(b,[]);byB.get(b).push(L)}
    const buds=[...byB.keys()].sort((a,b)=>a-b);
    const teamsN=new Set(cus.map(lgrp)).size;
    secs.push(`<section class="lcat" data-cat="custom"><div class="lcat-h"><h3>${esc(CUSTOM.short)}</h3><span class="tiny mute">${cnt(teamsN)}${buds.length>1?` · ${buds.length} budgets`:''}</span></div>${buds.map(b=>{const blk=raceBlock('custom:'+b,`${b}k ${CUSTOM.short}`,byB.get(b));return `<div class="lcat-sub" data-budget="${b}"><div class="lcat-sh"><span class="lcat-bud">${b}k</span><span class="tiny mute">${rcnt(blk.racesN)} · ${cnt(blk.teamsN)}</span></div>${blk.html}</div>`}).join('')}</section>`);
  }
  const oth=ls.filter(L=>!['eb26','wc27','custom'].includes(L.rules));
  if(oth.length){const blk=raceBlock('other','Other',oth);secs.push(`<section class="lcat" data-cat="other"><div class="lcat-h"><h3>Other</h3><span class="tiny mute">${rcnt(blk.racesN)} · ${cnt(blk.teamsN)}</span></div>${blk.html}</section>`)}
  return `<div class="row between"><h2>Team lists for one-off games</h2>${writer()?'<button class="btn pri" data-act="newList">New team list</button>':''}</div>
  <p class="mute small" style="max-width:70ch">Build tournament or one-off rosters for EuroBowl 2026, World Cup 2027, or custom budgets — separate from your league teams. Pick a race under any category to see its team lists.</p>
  ${secs.length?secs.join(''):`<div class="empty sec">No team lists yet.${writer()?' Press “New team list” to build one.':''}</div>`}`;
}
const lpCost=(n,c)=>n>0?`${n} × ${c}k = ${n*c}k`:`${c}k`;   // a pick row's price, and what the ones bought cost together
const listStaffMax=(R,k)=>k==='fans'?(R?.fanMax||3):({rr:8,ac:6,ch:6}[k]||0);
const listStaffCost=(t,R,k)=>k==='rr'?t.rr:k==='fans'?(R?.fanCost||5):10;
const listAvailGold=(L,r=checkList(L))=>Math.max(0,r.budget-r.gold)+(L.rules==='eb26'?Math.max(0,num(r.ff)-num(r.ffUsed)):0);
function vList(id){
  const L=draftOf(id);if(!L)return `<div class="empty">This team list doesn't exist (it may have been deleted). <a class="btn sm" href="#lists">Back to team lists</a></div>`;
  const r=checkList(L),t=r.t,isEB=L.rules==='eb26',isCU=L.rules==='custom',tier=isEB?ebTier(L.race):null,ro=!canList(L),dis=ro?' disabled':'';
  const vs=variantsOf({...L,id});
  const st=saving[id]?'Saving…':dirty[id]?'Unsaved changes':'All changes saved';
  // over the limit: red; over but covered by Flowing Funds (cov): gold
  const meter=(used,max,unit,label,cov)=>{const c=used<=max?'':cov?'var(--gold)':'var(--red)';return `<div class="tile"><div class="v"${c?` style="color:${c}"`:''}>${used}<span class="mute" style="font-size:.55em">/${max}${unit}</span></div><div class="k">${label}</div><div class="bar"><i style="width:${Math.min(100,max?used/max*100:0)}%;${c?'background:'+c:''}"></i></div></div>`};
  const ffOk=isEB&&tier&&r.ffUsed<=r.ff;
  if(!t||!r.R)return `<p><a href="#lists" class="btn sm back">← Team lists</a></p><div class="empty">${esc(r.err[0]||'This list can’t be shown.')}</div>`;
  const P=L.players||[],stars=L.stars||[],starSlotsUsed=r.starSlots||0;
  const lsInfo=legalStars(L.race,L.rules);
  const ebHasLeg=isEB&&stars.some(s=>(starEbKind(s.name)||s.kind)==='leg');
  const starCapReached=starSlotsUsed>=2||ebHasLeg;
  const starHint=isCU?'Star Players: up to 2 per team, paid from the treasury.':isEB?(!tier?`${t.n} teams aren’t in EuroBowl 2026.`:tier.n<5?'Tiers 1–4 can’t take Star Players.':`Tier ${tier.n} Star Players: 1–2 Veterans (+${tier.vet}k Skill Gold each) or 1 Legend (+${tier.leg}k). Teams with a Star Player can’t take Secondary or Stack advancements.`):(r.starsOk?'World Cup Star Players: hire 11 regular players first; cumulative SPP tax 18 (≤200k), 24 (201–300k), or 32 (301k+) across hired Stars; each Star uses one skill stack.':lsInfo.reason||'This team can’t take Star Players at the World Cup.');
  const starBtn=!ro&&lsInfo.allowed?`<button class="btn posb starb" data-act="lStar" data-id="${esc(id)}"${starCapReached?' disabled':''}><span class="posb-l"><span class="posb-n">★ Add Star Player</span><span class="posb-m">${starCapReached?(ebHasLeg?'1/1 Legend hired':'2/2 hired'):`${starSlotsUsed}/2 hired · ${lsInfo.legal.length} legal`}</span></span><span class="posb-c">★</span></button>`:'';
  const starRows=stars.map((s,i)=>{
    const sp=starInfo(s.name),kd=isEB?(starEbKind(s.name)||s.kind||'vet'):'';
    const roleTag=isEB?(kd==='leg'?'Legend':kd==='banned'?'Banned':'Veteran'):(sp?.pair?'Pair · 2 players':'Star Player');
    const pf=sp?starPlaysFor(sp,t):null;
    const scTxt=isEB?(tier?(kd==='leg'?`${tier.leg}k`:kd==='vet'?`${tier.vet}k`:''):''):(!isCU?(i===0?`${r.starSkill} SPP`:'<span class="tiny mute">incl.</span>'):'');
    const delBtn=ro?'':`<button class="btn sm" data-act="lStarDel" data-id="${esc(id)}" data-i="${i}" aria-label="Remove Star Player">✕</button>`;
    if(sp&&sp.pair){
      return sp.pair.map((mp,pi)=>`<tr class="star-row${pi?' star-sub':''}">${ro?'':'<td class="gripc"></td>'}<td class="n star-mark">★</td><td><b>${esc(mp.n)}</b>${pi===0&&pf?.needFav?`<div class="tiny mute">${esc(pf.needFav)}</div>`:''}</td><td style="white-space:nowrap">Star Player<div class="tiny mute">${esc(roleTag)}${pi?' · part 2':' · part 1'}</div></td><td class="n">${mp.ma}</td><td class="n">${mp.st}</td><td class="n">${tgt(mp.ag)}</td><td class="n">${tgt(mp.pa)}</td><td class="n">${mp.av}+</td><td class="skills tiny">${esc(mp.sk||'—')}</td><td class="tiny">${pi===0?srSpan(sp.sr):'<span class="mute">Included with pair</span>'}</td><td class="n ltab-sc">${pi===0?scTxt:''}</td><td class="n ltab-cost">${pi===0?num(s.cost)+'k':'<span class="tiny mute">pair</span>'}</td><td>${pi===0?delBtn:''}</td></tr>`).join('');
    }
    return `<tr class="star-row">${ro?'':'<td class="gripc"></td>'}<td class="n star-mark">★</td><td><b>${esc(sp?sp.n:(s.name||'Star Player'))}</b>${pf?.needFav?`<div class="tiny mute">${esc(pf.needFav)}</div>`:''}</td><td style="white-space:nowrap">Star Player<div class="tiny mute">${esc(sp?roleTag:'Custom')}</div></td><td class="n">${sp?sp.ma:'—'}</td><td class="n">${sp?sp.st:'—'}</td><td class="n">${sp?tgt(sp.ag):'—'}</td><td class="n">${sp?tgt(sp.pa):'—'}</td><td class="n">${sp?sp.av+'+':'—'}</td><td class="skills tiny">${esc(sp?sp.sk:'Custom Star Player')}</td><td class="tiny">${sp?srSpan(sp.sr):'<span class="mute">—</span>'}</td><td class="n ltab-sc">${scTxt}</td><td class="n ltab-cost">${num(s.cost)}k</td><td>${delBtn}</td></tr>`;
  }).join('');
  const notesCard=`<div class="card pnote lstar-compact lnotes"><label class="f">Notes (printed on the roster)<textarea id="l-notes" data-lf="notes" maxlength="2000"${dis}>${esc(L.notes||'')}</textarea></label></div>`;
  // what's left to spend, shown just above the staff and inducements so you don't have to scroll up to the meters
  const availGold=listAvailGold(L,r);
  const left=(lbl,used,max,unit,cov,floor)=>{const raw=max-used,v=floor?Math.max(0,raw):raw;return `<span class="lleft${raw>=0?'':cov?' cov':' neg'}"><span>${lbl}</span><b data-mnum="ll-${esc(lbl)}">${v}${unit}</b></span>`};
  const leftBar=`<div class="lleftbar lsticky sec" aria-label="Left to spend"><span class="lleft-h">Left to spend</span>${isCU?left('Treasury',r.gold,r.budget,'k',false,true):left('Team budget',r.gold,r.budget,'k',ffOk,true)}${isEB&&tier?left('Flowing Funds',r.ffUsed,r.ff,'k'):''}</div>`;
  const staffRows=[['rr','Team re-rolls',t.rr,8],['ac','Assistant coaches',10,6],['ch','Cheerleaders',10,6],['fans','Extra dedicated fans',listStaffCost(t,r.R,'fans'),listStaffMax(r.R,'fans')]].map(([k,lbl,cost,mx])=>{const val=int0(L[k]);return `<div class="lpick${val>0?' has':''}"><div class="lpick-lbl"><span>${lbl}<span class="lpick-sr"> (${cost}k)</span></span><span class="lpick-sub" aria-hidden="true">0–${mx}</span></div><span class="lpick-cost" aria-hidden="true">${lpCost(val,cost)}</span><div class="lpick-ctl"><button type="button" class="btn sm" data-act="lStaff" data-id="${esc(id)}" data-k="${k}" data-d="-1" aria-label="Fewer ${lbl}"${ro||val<=0?' disabled':''}>−</button><span class="lpick-val" id="l-${k}">${val}</span><button type="button" class="btn sm" data-act="lStaff" data-id="${esc(id)}" data-k="${k}" data-d="1" aria-label="More ${lbl}"${ro||val>=mx||availGold<cost?' disabled':''}>+</button></div></div>`}).join('');
  const apoRow=`<div class="lpick lpick-apo${L.apo?' has':''}${t.apo?'':' off'}"><label class="lpick-lbl" for="l-apo"><span>Apothecary<span class="lpick-sr"> (50k)</span></span><span class="lpick-sub">${t.apo?'Optional · 0–1':'Not available to this team'}</span></label><span class="lpick-cost" aria-hidden="true">50k</span><span class="lpick-chk"><input id="l-apo" type="checkbox" role="switch" class="lswitch" data-lf="apo"${L.apo?' checked':''}${dis||!t.apo||(!L.apo&&availGold<50)?' disabled':''}><span class="lpick-yn" aria-hidden="true">${L.apo?'Yes':'No'}</span></span></div>`;
  const indRows=r.R.ind.map(k=>{const d=IND[k],okT=!d.ok||d.ok(t),mx=indMax(d,t),cost=d.c(t),val=int0((L.ind||{})[k]);return `<div class="lpick${val>0?' has':''}${okT?'':' off'}"><div class="lpick-lbl"><span>${esc(d.n)}<span class="lpick-sr"> (${cost}k, 0-${mx})</span></span><span class="lpick-sub">${okT?`0–${mx}`:esc(d.why)}</span></div><span class="lpick-cost" aria-hidden="true">${lpCost(val,cost)}</span><div class="lpick-ctl"><button type="button" class="btn sm" data-act="lInd" data-id="${esc(id)}" data-k="${k}" data-d="-1" aria-label="Fewer ${esc(d.n)}"${ro||val<=0?' disabled':''}>−</button><span class="lpick-val" id="l-ind-${k}">${val}</span><button type="button" class="btn sm" data-act="lInd" data-id="${esc(id)}" data-k="${k}" data-d="1" aria-label="More ${esc(d.n)}"${ro||!okT||val>=mx||availGold<cost?' disabled':''}>+</button></div></div>`}).join('');
  const ownerOpts=()=>{const o=[['','Nobody (admins only)'],...[...S.data.members.entries()].filter(([mid])=>roleOf(mid)==='coach'||roleOf(mid)==='admin').sort((a,b)=>String(a[1].name||'').localeCompare(String(b[1].name||''))).map(([mid,m])=>[mid,m.name||'Unnamed'])];if(L.ownerId&&!o.some(([mid])=>mid===L.ownerId))o.push([L.ownerId,mName(L.ownerId)]);return o};
  const ltvOpen=tvBreakOpen.has('list:'+id);
  const meterBtn=(used,max,unit,label,cov)=>{const c=used<=max?'':cov?'var(--gold)':'var(--red)';return `<button type="button" class="tile tv-btn${ltvOpen?' open':''}" data-act="tvToggle" data-id="list:${esc(id)}" aria-expanded="${ltvOpen}" aria-controls="tvbd-l-${esc(id)}"><div class="v"${c?` style="color:${c}"`:''}>${used}<span class="mute" style="font-size:.55em">/${max}${unit}</span></div><div class="k">${esc(label)}</div></button>`};
  const ltvRows=[
    ['Players',r.plGold+'k'],
    ['Stars',r.starGold+'k'],
    ['Inducements',r.ind+'k'],
    ['Re-rolls'+(int0(L.rr)?` (×${int0(L.rr)})`:''),r.rrGold+'k'],
    ['Staff',r.sidelineGold+'k'],
    ...(isCU&&r.skill?[['Extra skills',r.skill+'k']]:[]),
    [isCU?'Total treasury spent':'Total team budget',r.gold+'k','tot'],
  ];
  const ltvBreak=ltvOpen?`<div class="tvbd card" id="tvbd-l-${esc(id)}" role="region" aria-label="Team budget breakdown"><div class="tvbd-grid">${ltvRows.map(([k,v,cls])=>`<span class="tvbd-k${cls?' '+cls:''}">${esc(k)}</span><span class="tvbd-v${cls?' '+cls:''}">${esc(v)}</span>`).join('')}</div></div>`:'';
  const capIdx=listCaptainIdx(L),capElig=hasCaptainRule(L.race)?P.map((p,i)=>({p,i,pos:t.p.find(x=>x.n===p.pos)})).filter(x=>x.pos&&!x.pos.bg):[];
  const lCapBar=hasCaptainRule(L.race)?(ro?(capIdx>=0?`<div class="capbar" role="region" aria-label="Team Captain"><span class="capbar-lbl"><span class="pill gold cap-pill">★ Team Captain</span><b>#${esc(P[capIdx].num||capIdx+1)} ${esc(P[capIdx].name||P[capIdx].pos)}</b><span class="tiny mute">(free <a class="skl" href="#skill-pro">Pro</a>)</span></span></div>`:'')
    :`<div class="capbar" role="region" aria-label="Team Captain"><span class="capbar-lbl"><span class="pill gold cap-pill">★ Team Captain</span><span class="tiny mute">Free <a class="skl" href="#skill-pro">Pro</a> · excludes Big Guys</span></span>${capElig.length?`<select class="capbar-sel" data-lcap="${esc(id)}" aria-label="Choose Team Captain"><option value="-1">None (pick captain)</option>${capElig.map(x=>`<option value="${x.i}"${x.i===capIdx?' selected':''}>#${esc(x.p.num||x.i+1)} ${esc(x.p.name||x.pos.n)} — ${esc(x.pos.n)}</option>`).join('')}</select>`:'<span class="tiny mute">Add a non-Big Guy player to appoint a captain.</span>'}</div>`):'';
  return `<p><a href="#lists" class="btn sm back">← Team lists</a></p>
  <div class="lhead has-kit" style="--pri:${listCols(L)[0]};--sec:${listCols(L)[1]}">${raceWatermark(L.race)}${raceEmblem(L.race,52,t.n)}<div><h2>${esc(L.name||'Untitled list')}</h2><div class="mute small">${esc(t.n)}${L.coach?' · Coach '+esc(L.coach):''}</div></div>
    <div class="ltop">${vs.length>1?`<label class="f vpick" title="${esc(VAR_HELP)}"><span>Variant <span class="tiny mute">· ${vs.length} in total</span> <button type="button" class="vhelp" data-act="varHelp" aria-label="What are variants?">i</button></span><select id="l-variant" aria-label="Variant of this team">${vs.map(x=>`<option value="${esc(x.id)}"${x.id===id?' selected':''}>${esc(vLabel(x))} · ${esc(RULESETS[x.rules]?.short||'')}${x.rules==='custom'?' '+listBudget(x)+'k':''}</option>`).join('')}${ro?'':'<option value="__new">＋ New variant…</option>'}</select></label>`
      :ro?'':`<div class="vpick vnew"><button type="button" class="btn sm" data-act="lVariant" data-id="${esc(id)}" title="${esc(VAR_HELP)}">＋ New variant</button><button type="button" class="vhelp" data-act="varHelp" aria-label="What are variants?">i</button></div>`}<div class="lacts"><a class="btn pri" href="#block-${esc(id)}">${ICO.table}Stat block</a><button class="btn" data-act="lPrint" data-id="${esc(id)}">${ICO.printer}Printable roster (PDF)</button></div></div></div>
  <div class="row between" style="align-items:flex-end;margin-top:12px"><div style="flex:1 1 260px"><label class="f">Team name<input id="l-name" data-lf="name" value="${esc(L.name||'')}" maxlength="80"${dis}></label></div>
  ${adminUI()?`<div style="flex:1 1 200px"><label class="f">Coach (owner)<select id="l-owner" data-lf="ownerId"${dis}>${ownerOpts().map(([v,lbl])=>`<option value="${esc(v)}"${v===(L.ownerId||'')?' selected':''}>${esc(lbl)}</option>`).join('')}</select></label></div>`
    :`<div style="flex:1 1 180px"><label class="f">Coach<input id="l-coach" data-lf="coach" value="${esc(L.coach||'')}" maxlength="60"${dis}></label></div>`}
  <div style="flex:1 1 220px"><label class="f">Ruleset<select id="l-rules" data-lf="rules"${dis}>${Object.values(RULESETS).map(x=>`<option value="${x.id}"${x.id===L.rules?' selected':''}>${esc(x.name)}</option>`).join('')}</select></label></div>
  ${isCU?`<div style="flex:0 1 140px"><label class="f">Treasury (k)<input id="l-budget" type="number" min="0" max="5000" step="10" data-lf="budget" value="${r.budget}"${dis}></label></div>`:''}
  <div style="flex:0 0 92px"><label class="f">Primary<input id="l-c1" type="color" data-lf="c1" value="${esc(listCols(L)[0])}"${dis} aria-label="Primary colour"></label></div>
  <div style="flex:0 0 92px"><label class="f">Secondary<input id="l-c2" type="color" data-lf="c2" value="${esc(listCols(L)[1])}"${dis} aria-label="Secondary colour"></label></div>
  ${vs.length>1?`<div style="flex:1 1 180px"><label class="f">Variant name<input id="l-vname" data-lf="vname" value="${esc(L.vname||'')}" maxlength="40" placeholder="${esc(vLabel({...L,id}))}"${dis}></label></div>`:''}</div>
  <p class="small" style="margin-top:10px"><b>${esc(t.n)}</b>${r.tierText?' · '+esc(r.tierText):''}${t.rules?' · '+esc(t.rules):''} <span class="mute savest">· ${st}</span></p>
  <div class="hero ticker sec" style="margin-top:12px">${isCU?`${meterBtn(r.gold,r.budget,'k','Treasury spent')}<div class="tile"><div class="v">${r.skill}k</div><div class="k">Of it on extra skills</div></div>`:`${meterBtn(r.gold,r.budget,'k',isEB&&r.ffGold?`Team budget · +${r.ffGold}k from Flowing Funds`:'Team budget',ffOk)}${meter(r.skill,r.skillBudget,r.unit==='k'?'k':' SPP',isEB?(r.ffSkill?`Skill Gold · +${r.ffSkill}k from Flowing Funds`:'Skill Gold'):'SPP for skills',ffOk)}`}${isEB&&tier?meter(r.ffUsed,r.ff,'k','Flowing Funds used'):''}<div class="tile"><div class="v">${P.length}${starSlotsUsed?`<span class="mute" style="font-size:.55em"> +${starSlotsUsed}★</span>`:''}</div><div class="k">Players (11–16)</div></div><div class="tile"><div class="v" style="color:${r.ok?'var(--win)':'var(--red)'}">${r.ok?'Legal':r.err.length+' to fix'}</div><div class="k">${isEB?`Secondary ${r.secN||0}/3 · Stacks ${r.stackN||0}/3`:isCU?'Custom budget':`Stacks ${r.stackN||0}/${r.stacks||0}`}</div></div></div>${ltvBreak}
  ${isEB&&tier?`<p class="tiny mute" style="margin:6px 0 0">Flowing Funds (${r.ff}k) cover overspend on team budget or Skill Gold automatically.</p>`:''}
  ${r.err.length?`<div class="note warn bulletin sec small"><b>To fix</b><ul style="margin:6px 0 0">${r.err.map(e=>`<li>${esc(e)}</li>`).join('')}</ul></div>`:''}
  ${r.note.length?`<div class="note bulletin small" style="margin-top:10px">${r.note.map(esc).join('<br>')}</div>`:''}
  <section class="sec"><h3 style="margin-bottom:10px">Add players</h3><div class="posgrid">${t.p.map((pos,i)=>{const n=P.filter(p=>p.pos===pos.n).length;return `<button class="btn posb" data-act="lAdd" data-id="${esc(id)}" data-i="${i}"${ro||n>=pos.max?' disabled':''}><span class="posb-l"><span class="posb-n">${esc(pos.n)}</span><span class="posb-m">${n}/${pos.max}${pos.bg?' · Big Guy':''}</span></span><span class="posb-c">${pos.cost}k</span></button>`}).join('')}${starBtn}</div><p class="tiny mute lstar-hint">${esc(starHint)}</p></section>
  <section class="card sheet lroster sec"><div class="row" style="justify-content:space-between;align-items:center;margin-bottom:10px"><h3>Roster <a class="small" href="#skills" style="font-family:Barlow,sans-serif;font-weight:600;text-transform:none;letter-spacing:0;margin-left:8px">Skill glossary →</a></h3>${!ro&&P.length?`<div class="row" style="gap:6px">${P.length>1?`<button class="btn sm" data-act="lRenum" data-id="${esc(id)}" title="Give the players numbers 1, 2, 3… in the order shown">Number in this order</button>`:''}<button class="btn sm ico" data-act="lNameAll" data-id="${esc(id)}">${DIE}${P.some(p=>!String(p.name||'').trim())?'Name the unnamed':'Reroll all names'}</button></div>`:''}</div>${lCapBar}${!ro&&P.length>1?'<p class="tiny mute" style="margin:-4px 0 8px">Drag the grip (or use arrow keys) to reorder players for the printable roster.</p>':''}${P.length||stars.length?`<div class="scroll frost"><table class="ltab" data-list="${esc(id)}"><thead><tr>${ro?'':'<th class="gripc"><span class="sr">Move</span></th>'}<th class="n">#</th><th>Name</th><th>Position</th><th class="n">MA</th><th class="n">ST</th><th class="n">AG</th><th class="n">PA</th><th class="n">AV</th><th>Skills &amp; traits</th><th>Extra skills</th><th class="n">${isEB?'Skill Gold':isCU?'Skills':'SPP'}</th><th class="n">Cost</th><th></th></tr></thead><tbody>${P.map((p,i)=>{const pos=t.p.find(x=>x.n===p.pos),row=r.rows[i]||{};if(!pos)return `<tr data-row="${i}">${ro?'':'<td></td>'}<td colspan="13" class="err">${esc(p.pos)} isn't a ${esc(t.n)} position. <button class="btn sm" data-act="lDel" data-id="${esc(id)}" data-i="${i}">Remove</button></td></tr>`;
    const sk=p.skills||[],showSecond=!!sk[0]&&(!isEB||skAccess(pos,sk[0])!=='S'||!!sk[1]),isCap=i===capIdx;
    const baseSk=isCap&&!pos.sk.split(', ').map(normSk).includes('pro')?(pos.sk?pos.sk+', Pro':'Pro'):pos.sk;
    return `<tr data-row="${i}">${ro?'':`<td class="gripc"><button type="button" class="grip" id="l-mv-${i}" data-mv="${i}" title="Drag to move" aria-label="Move ${esc(p.name||pos.n)} (arrow keys move it up or down)"><svg viewBox="0 0 12 20" width="12" height="20" aria-hidden="true"><g fill="currentColor"><circle cx="3" cy="4" r="1.6"/><circle cx="9" cy="4" r="1.6"/><circle cx="3" cy="10" r="1.6"/><circle cx="9" cy="10" r="1.6"/><circle cx="3" cy="16" r="1.6"/><circle cx="9" cy="16" r="1.6"/></g></svg></button></td>`}<td class="n"><input id="l-num-${i}" class="nin" type="number" min="1" max="99" data-pf="num" data-i="${i}" value="${esc(p.num??'')}"${dis} aria-label="Number"></td><td><div class="inrow"><input id="l-pn-${i}" data-pf="name" data-i="${i}" value="${esc(p.name||'')}" placeholder="Name" maxlength="40"${dis} aria-label="Player name">${ro?'':`<button class="btn sm ico" data-act="lName" data-id="${esc(id)}" data-i="${i}" title="Random name" aria-label="Random name for this player">${DIE}</button>`}</div></td><td style="white-space:nowrap">${esc(pos.n)}${isCap?' <span class="pill gold cap-pill" title="Team Captain: gains Pro for free">★ Captain</span>':''}<div class="tiny mute">${esc(pos.pri||'–')} / ${esc(pos.sec||'–')}</div></td><td class="n">${pos.ma}</td><td class="n">${pos.st}</td><td class="n">${tgt(pos.ag)}</td><td class="n">${tgt(pos.pa)}</td><td class="n">${pos.av}+</td><td class="skills tiny">${esc(baseSk||'—')}</td>
    <td><select id="l-s0-${i}" data-sk="0" data-i="${i}"${dis} aria-label="Extra skill">${skillOptions(pos,sk[0],0,L.rules,'',isCap?['Pro']:[])}</select>${showSecond?`<select id="l-s1-${i}" data-sk="1" data-i="${i}"${dis} style="margin-top:4px" aria-label="Second skill">${skillOptions(pos,sk[1],1,L.rules,sk[0],isCap?['Pro']:[])}</select>`:''}</td>
    <td class="n ltab-sc">${row.sc?(isEB||isCU?row.sc+'k':row.sc):''}</td><td class="n ltab-cost">${pos.cost}k</td><td>${ro?'':`<button class="btn sm" data-act="lDel" data-id="${esc(id)}" data-i="${i}" aria-label="Remove player">✕</button>`}</td></tr>`}).join('')}</tbody>${stars.length?`<tbody class="star-tb">${starRows}</tbody>`:''}</table></div>`:'<div class="empty">No players yet. Pick positions above to build your roster.</div>'}</section>
  ${leftBar}<div class="lbuild sec" style="margin-top:12px"><div class="lbuild-col"><section class="card"><div class="row between" style="margin-bottom:6px"><h3>Re-rolls &amp; sideline staff</h3>${r.staff?`<span class="pill ltot">${r.staff}k</span>`:''}</div><div class="lpick-list">${staffRows}${apoRow}</div>
    <p class="tiny mute" style="margin:8px 0 0">Staff, re-rolls and inducements come out of the team budget. Total: ${r.staff+r.ind}k.</p></section>${notesCard}</div>
  <section class="card"><div class="row between" style="margin-bottom:6px"><h3>Inducements</h3>${r.ind?`<span class="pill ltot">${r.ind}k</span>`:''}</div><div class="lpick-list">${indRows}</div></section></div>
  <div class="row sec"><button class="btn" data-act="lCopy" data-id="${esc(id)}">${ICO.copy}Copy as text</button>${ro?'':`<button class="btn" data-act="lDup" data-id="${esc(id)}">Duplicate</button><button class="btn dng" data-act="lDelList" data-id="${esc(id)}">${vs.length>1?'Delete this variant':'Delete list'}</button>`}</div>
  <p class="tiny mute sec">Rules: EuroBowl 2026 (Oct 2026) and NAF World Cup 2027 v3.0 (draft, Oct 2026), Third Season rosters.</p>`;
}
/* ---------- one-off friendlies: games between two team lists ("one-off" rosters).
   Added from "Add match" (type "One-off friendly"). They live in the matches collection with kind 'lists' (home and away are list ids),
   but are sorted out of S.data.matches as they load (into S.lfx), so standings, records, SPP, leaders and treasuries never see them.
   They do show on the Matches page, the home page's coming-up and latest-results lists and the match calendar.
   The game is played on its own page (#lfx-<id>): start it, tap touchdowns and casualties as they happen, end it. No MVP, injuries,
   SPP or winnings: the lists stay as they are. The list names, races and coaches are copied in, so a game still reads right after a
   list is renamed or deleted. ---------- */
const lfxAll=()=>[...S.lfx.values()].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))||num(b.createdAt)-num(a.createdAt));
const lfxSide=(m,k)=>{const L=S.data.lists.get(m[k]),rk=L?.race||m[k+'Race']||'',t=TEAMS[rk];return {id:m[k],L,name:(L?L.name:m[k+'Name'])||(L?'Untitled list':'Deleted list'),race:t?t.n:'',rk,coach:(L?L.coach:m[k+'Coach'])||''}};
const canLfx=m=>!!m&&(isAdm()||(isCoach()&&(m.by===S.me.id||[m.home,m.away].some(id=>S.data.lists.get(id)?.ownerId===S.me.id))));
const lfxLive=m=>m?.status==='live';
const lfxScore=m=>m?.status==='played'||lfxLive(m)?[int0(m.hs),int0(m.as)]:null;
const lfxEvs=m=>Array.isArray(m.ev)?m.ev.filter(e=>e&&(e.t==='td'||e.t==='cas')&&(e.s==='h'||e.s==='a')):[];
function lfxListOpts(){   // your own lists first; with variants, the variant's name
  const mine=L=>L.ownerId===S.me.id?0:1;
  const lists=[...S.data.lists.values()].sort((x,y)=>mine(x)-mine(y)||String(x.name||'').localeCompare(String(y.name||''))||num(x.createdAt)-num(y.createdAt));
  return [['','Choose a team list'],...lists.map(L=>[L.id,`${L.name||'Untitled'}${variantsOf(L).length>1?' · '+vLabel(L):''} — ${TEAMS[L.race]?.n||'?'}, ${RULESETS[L.rules]?.short||''}${L.coach?' ('+L.coach+')':''}`])];
}
function lfxCopyNames(o){for(const k of ['home','away']){const L=S.data.lists.get(o[k]);if(L){o[k+'Name']=L.name||'Untitled';o[k+'Race']=L.race||'';o[k+'Coach']=L.coach||''}}return o}
async function lfxCreate(h,a,date){
  if(!h||!a)bad('Pick both team lists.');if(h===a)bad('A list can\'t play itself.');if(!S.data.lists.has(h)||!S.data.lists.has(a))bad('Pick both team lists.');
  const o=lfxCopyNames({kind:'lists',home:h,away:a,date:date||'',status:'scheduled',hs:0,as:0,hcas:0,acas:0,ev:[],notes:'',by:S.me.id||'',createdAt:Date.now(),updatedAt:Date.now()});
  const id=uid();await put('matches',id,o);logEv(`Scheduled team list one-off ${o.homeName||'?'} v ${o.awayName||'?'}`,'#lfx-'+id);closeDlg();location.hash='#lfx-'+id;toast('Team list one-off added.');
}
const WC_TIER={44:1,52:2,60:3,66:4,72:5};
function listTier(L,rk){
  const r=L?.rules||'';
  if(r==='eb26')return EB.tierOf[rk]?`Tier ${EB.tierOf[rk]}`:'';
  if(r==='wc27'){const w=WC.teams[rk];const t=w&&WC_TIER[w[1]];return t?`Tier ${t}`:''}
  return EB.tierOf[rk]?`Tier ${EB.tierOf[rk]}`:'';
}
function lfxRow(m){
  const sc=lfxScore(m),h=lfxSide(m,'home'),a=lfxSide(m,'away'),lv=lfxLive(m),played=m.status==='played';
  const num=v=>v==null?'<span class="fxs none" aria-hidden="true"></span>':`<span class="fxs">${v}</span>`;
  const side=(x,home)=>{const e=raceEmblem(x.rk,30),inner=(home?'':e)+`<span class="fxn">${tDisp(x.name)}${x.race?`<span class="trace">(${esc(x.race)})</span>`:''}</span>`+(home?e:'');return x.L?`<a class="fxt" href="#list-${esc(x.id)}" title="${esc(x.name)}">${inner}</a>`:`<span class="fxt" title="${esc(x.name)}">${inner}</span>`};
  const hR=h.L&&RULESETS[h.L.rules]?.short||'',aR=a.L&&RULESETS[a.L.rules]?.short||'';
  const sameRule=hR&&hR===aR?hR:'';
  const ev=played?lfxEvs(m):[];
  const wing=(x,s)=>{
    if(lv)return '';
    const meta=[],play=[],rNm=x.L&&RULESETS[x.L.rules]?.short||'';
    const tvVal=x.L?checkList(x.L).gold:0;
    const tr=listTier(x.L,x.rk);
    if(!played){
      const rows=[];
      if(tvVal>0)rows.push(fxTv('TV',fmtK(tvVal),`Team Value: ${fmtK(tvVal)}`));
      if(!sameRule&&rNm)meta.push(fxAw('rule',rNm,'',`Ruleset: ${rNm}`));
      if(tr)meta.push(fxAw('tier',tr,'gold',`Race ${tr}`));
      if(meta.length)rows.push(`<span class="fx-wrow">${meta.join('')}</span>`);
      return rows.length?`<span class="fx-wing w${s}">${rows.join('')}</span>`:'';
    }
    if(!sameRule&&rNm)meta.push(fxAw('rule',rNm,'',`Ruleset: ${rNm}`));
    if(tvVal>0)meta.push(fxAw('',`TV ${fmtK(tvVal)}`,'ctv',`Team Value: ${fmtK(tvVal)}`));
    if(tr)meta.push(fxAw('tier',tr,'gold',`Race ${tr}`));
    const tdMap=new Map();
    for(const e of ev)if(e.t==='td'&&e.s===s&&e.p)tdMap.set(e.p,(tdMap.get(e.p)||0)+1);
    if(tdMap.size){
      const list=[...tdMap.entries()].sort((p,q)=>q[1]-p[1]||p[0].localeCompare(q[0]));
      const shown=list.slice(0,2).map(([nm,c])=>c>1?`${nm} ×${c}`:nm);if(list.length>2)shown.push(`+${list.length-2}`);
      const full=list.map(([nm,c])=>c>1?`${nm} ×${c}`:nm).join(', ');
      play.push(fxAw('td',shown.join(', '),'td',`Touchdowns: ${full}`));
    }
    const cas=s==='h'?int0(m.hcas):int0(m.acas);
    if(cas>0)play.push(fxAw('cas',`${cas} CAS`,'',`Casualties caused: ${cas}`));
    const rows=[];
    if(meta.length)rows.push(`<span class="fx-wrow">${meta.join('')}</span>`);
    if(play.length)rows.push(`<span class="fx-wrow">${play.join('')}</span>`);
    return rows.length?`<span class="fx-wing w${s}">${rows.join('')}</span>`:'';
  };
  const hW=wing(h,'h'),aW=wing(a,'a');
  const what=`${h.name} v ${a.name}${sc?`, ${sc[0]} – ${sc[1]}`:''}`;
  return `<div class="fx lfx" data-mk="lists"><a class="fxm" href="#lfx-${esc(m.id)}"><span class="sr">${esc(what)}</span></a>${num(sc&&sc[0])}<span class="h">${hW}${side(h,true)}</span><span class="score tbd">${lv?'<span class="livepill sm">Live</span>':'vs'}</span><span class="a">${side(a)}${aW}</span>${num(sc&&sc[1])}<span class="meta">${mkTag(m)}<span>${[sameRule?esc(sameRule):'',m.date?esc(fmtDate(m.date)):'',lv?'being played':sc?'':'not played yet'].filter(Boolean).join(' · ')}</span></span></div>`;
}
const LFX_STATKEYS=['td','cas','cp','int','ttm','land'];
function lfxCompileFromEvents(list){
  const stats={h:{},a:{}},injs={h:[],a:[]};
  const add=(s,p,k)=>{if(!p)return;const side=s==='a'?'a':'h';(stats[side][p]=stats[side][p]||{td:0,cas:0,cp:0,int:0,ttm:0,land:0})[k]++};
  for(const e of list){
    const s=e.team==='a'?'a':'h',o=s==='h'?'a':'h';
    if(e.t==='td')add(s,e.pid,'td');
    else if(e.t==='cas'){add(s,e.pid,'cas');if(e.vpid&&e.out)injs[o].push({p:e.vpid,kind:e.out})}
    else if(e.t==='cp')add(s,e.pid,'cp');
    else if(e.t==='int')add(s,e.pid,'int');
    else if(e.t==='ttm'){if(e.land&&e.superb!==false)add(s,e.pid,'ttm');if(e.land)add(s,e.tpid,'land')}
    else if((e.t==='inj'||e.t==='ccas')&&e.vpid&&e.out)injs[s].push({p:e.vpid,kind:e.out});
    else if((e.t==='surf'||e.t==='foul')&&e.vpid&&e.out)injs[o].push({p:e.vpid,kind:e.out});
  }
  return {stats,injs};
}
function lfxStatsFor(m){
  if(EV.mid===m.id&&EV.list.size){const list=evList().filter(e=>e.t!=='lore'&&e.t!=='dice'&&e.t!=='turn');if(list.length)return lfxCompileFromEvents(list)}
  if(m.lfxStats)return {stats:m.lfxStats,injs:m.lfxInjs||{h:[],a:[]}};
  const stats={h:{},a:{}},injs={h:[],a:[]};
  for(const e of lfxEvs(m)){const s=e.s==='a'?'a':'h';if(!e.p)continue;(stats[s][e.p]=stats[s][e.p]||{td:0,cas:0,cp:0,int:0,ttm:0,land:0})[e.t]++}
  return {stats,injs};
}
function vLfx(id){
  const m=S.lfx.get(id);if(!m)return `<div class="empty">This friendly doesn't exist (it may have been deleted). <a class="btn sm" href="#fixtures">Back to matches</a></div>`;
  if(lfxLive(m))return vLive(id);
  const sc=lfxScore(m),played=m.status==='played',h=lfxSide(m,'home'),a=lfxSide(m,'away'),ed=canLfx(m);
  const tn=(x,r)=>{const e=raceEmblem(x.rk,34),inner=(r?'':e)+`<span class="tnn">${esc(x.name)}${x.race?`<span class="trace">(${esc(x.race)})</span>`:''}</span>`+(r?e:'');return x.L?`<a class="tn${r?' r':''}" href="#list-${esc(x.id)}">${inner}</a>`:`<span class="tn${r?' r':''}">${inner}</span>`};
  const compiled=played?lfxStatsFor(m):null,ex=m.extras||{},sm=k=>ICO[k].replace(/width="18" height="18"/,'width="13" height="13"');
  const card=(x,s,label)=>{
    const R=x.L&&RULESETS[x.L.rules],meta=[esc(x.race),x.L&&variantsOf(x.L).length>1?esc(vLabel(x.L)):'',R?esc(R.short||R.name):'',x.coach?'Coach '+esc(x.coach):''].filter(Boolean).join(' · ');
    const teamTitle=`${raceEmblem(x.rk,28)}<span>${esc(x.name)}${x.race?`<span class="trace">(${esc(x.race)})</span>`:''}</span>`;
    if(played){
      const tds=s==='h'?int0(m.hs):int0(m.as),cas=s==='h'?int0(m.hcas):int0(m.acas);
      const chips=[
        int0(ex[s+'foul'])?`<span class="pill">Fouls ${int0(ex[s+'foul'])}</span>`:'',
        int0(ex[s+'sent'])?`<span class="pill red">Sent off ${int0(ex[s+'sent'])}</span>`:'',
        int0(ex[s+'surf'])?`<span class="pill">Crowd surfs ${int0(ex[s+'surf'])}</span>`:'',
        ...(Array.isArray(m.prayers)?m.prayers.filter(p=>p.team===s).map(p=>`<span class="pill gold" title="${esc(p.desc||p.name)}">${ICO.pray} ${esc(p.name)}</span>`):[])
      ].filter(Boolean).join('');
      const stRows=Object.entries((compiled?.stats||{})[s]||{}).filter(([,v])=>LFX_STATKEYS.some(k=>int0(v[k])>0));
      const injs=((compiled?.injs||{})[s]||[]);
      const statTbl=stRows.length?`<div class="scroll"><table><thead><tr><th>Player</th>${LFX_STATKEYS.map(k=>`<th class="n">${STATLBL[k]}</th>`).join('')}</tr></thead><tbody>${stRows.map(([nm,v])=>`<tr><td><b>${esc(nm)}</b></td>${LFX_STATKEYS.map(k=>`<td class="n">${int0(v[k])||''}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="legend">TD Touchdown · CAS Casualty · CP Pass · INT Interception · TTM Team-Mate Throw · Landed Safe Landing</p>`:'<p class="mute small" style="margin:6px 0 0">No individual player actions recorded.</p>';
      const injHtml=injs.length?`<h4 style="margin-top:10px">${hico('bandage','In-game injuries','blood-i')}</h4><ul class="small">${injs.map(j=>`<li><b>${esc(j.p)}</b>: ${esc(INJ[j.kind]||j.kind)}</li>`).join('')}</ul>`:'';
      return `<section class="card glass lfxcard"><div class="row between"><h3>${x.L?`<a class="tlink crh" href="#list-${esc(x.id)}">${teamTitle}</a>`:`<span class="tlink crh">${teamTitle}</span>`}</h3><span class="pill">${label}</span></div>
      ${meta?`<p class="tiny mute" style="margin:4px 0 0">${meta}</p>`:''}${!x.L?'<p class="tiny mute">This list has been deleted.</p>':''}
      <div class="mstats"><div class="mstat"><span>${sm('ball')}Touchdowns</span><b>${tds}</b></div><div class="mstat"><span>${sm('skull')}Casualties</span><b>${cas}</b></div></div>
      ${chips?`<div class="mextras">${chips}</div>`:''}
      ${statTbl}${injHtml}
      ${x.L?`<div class="row" style="margin-top:12px"><a class="btn sm" href="#block-${esc(x.id)}">Stat block</a></div>`:''}</section>`;
    }
    const tv=x.L?checkList(x.L).gold:0,resBits=[tv?`TV ${fmtK(tv)}`:'',x.L?`${int0(x.L.rr)} RR`:'',x.L?.apo?'Apothecary':'',int0(x.L?.ind?.bribes)?`${int0(x.L.ind.bribes)} Bribe${int0(x.L.ind.bribes)===1?'':'s'}`:''].filter(Boolean);
    return `<section class="card lfxcard"><div class="row between"><h3>${x.L?`<a class="tlink crh" href="#list-${esc(x.id)}">${teamTitle}</a>`:`<span class="tlink crh">${teamTitle}</span>`}</h3><span class="pill">${label}</span></div>
    ${meta?`<p class="small" style="margin:4px 0 0">${meta}</p>`:''}${resBits.length?`<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px">${resBits.map(b=>`<span class="pill">${esc(b)}</span>`).join('')}</div>`:''}${!x.L?'<p class="tiny mute">This list has been deleted.</p>':''}
    ${x.L?liveRosterFold(m,s,[],{open:false,attr:'data-lfxro',idPre:'lfxro',title:'Roster'}):''}
    ${x.L?`<div class="row" style="margin-top:12px"><a class="btn sm" href="#block-${esc(x.id)}">Stat block</a><a class="btn sm" href="#list-${esc(x.id)}">Open team list</a></div>`:''}</section>`;
  };
  const stPill=played?'<span class="sb-st final">Final</span>':'<span class="sb-st up">Upcoming</span>';
  const metaBits=[played?'':'Not played yet',m.date?esc(fmtDate(m.date)):'',played?`Casualties ${int0(m.hcas)} – ${int0(m.acas)}`:''].filter(Boolean).join(' · ');
  const mPri=[ed&&!played?`<button class="btn pri" data-act="lfxStart" data-id="${esc(id)}">${ICO.whistle}Start live match</button><button class="btn" data-act="lfxEdit" data-id="${esc(id)}">${ICO.edit}Enter final score</button>`:'',played?`<button class="btn" data-act="lfxCopy" data-id="${esc(id)}">${ICO.copy}Copy result for group chat</button>`:''].filter(Boolean).join('');
  const mSec=[ed?`<button class="btn sm" data-act="lfxEdit" data-id="${esc(id)}">${ICO.edit}${played?'Edit result':'Edit details'}</button><button class="btn sm dng" data-act="lfxDel" data-id="${esc(id)}">${ICO.trash}Delete</button>`:''].filter(Boolean).join('');
  const evFeed=EV.mid===id?evList().filter(e=>e.t!=='lore'):[];
  const legacyFeed=!evFeed.length?lfxEvs(m).slice().reverse():[];
  return `${backBtn('#fixtures','Matches')}
  <div class="big mhead lfxhead" data-mk="lists" style="--hc:${h.L?listCols(h.L)[0]:'var(--ma)'};--ac:${a.L?listCols(a.L)[0]:'var(--ma)'}">${sc?`<span class="dsc">${sc[0]}</span>`:'<span class="dsc none"></span>'}${tn(h,true)}<span class="sc tbd">vs</span>${tn(a,false)}${sc?`<span class="dsc">${sc[1]}</span>`:'<span class="dsc none"></span>'}
  <div class="meta">${mkTag(m)}${stPill}<span>${metaBits}</span>${m.pre?.weather?wxBadge(m.pre.weather):''}</div></div>
  ${mPri||mSec?`<div class="tbar">${mPri?`<div class="tbar-pri">${mPri}</div>`:''}${mSec?`<div class="tbar-sec">${mSec}</div>`:''}</div>`:''}
  <div class="grid g2 sec">${card(h,'h','Home')}${card(a,'a','Away')}</div>
  ${played?matchTimelineCard(m):''}
  ${m.notes?`<section class="card sec"><h3 style="margin-bottom:6px">Match notes</h3><p class="small" style="white-space:pre-wrap">${esc(m.notes)}</p></section>`:''}
  ${played?loreSection(m,'match'):''}
  ${evFeed.length?`<details class="sec card feedarch"><summary><b>Match feed</b> <span class="small mute">(${evFeed.length} entr${evFeed.length===1?'y':'ies'} logged during the game)</span></summary><div class="feed" style="margin-top:8px">${evFeed.slice().reverse().map(e=>`<div class="fe"><span>${evText(e,m)}</span></div>`).join('')}</div></details>`:legacyFeed.length?`<details class="sec card feedarch"><summary><b>Match feed</b> <span class="small mute">(${legacyFeed.length} entr${legacyFeed.length===1?'y':'ies'})</span></summary><div class="feed" style="margin-top:8px">${legacyFeed.map(e=>`<div class="fe"><span>${e.t==='td'?'Touchdown':'Casualty'} · ${esc(e.s==='h'?h.name:a.name)}${e.p?' · '+esc(e.p):''}</span></div>`).join('')}</div></details>`:''}`;
}
function lfxForm(m){   // edit a team list one-off: lists, date, result (the result only when it isn't being played)
  const lv=lfxLive(m),played=m.status==='played',opts=lfxListOpts();
  for(const k of ['home','away'])if(m[k]&&!S.data.lists.has(m[k]))opts.push([m[k],(m[k+'Name']||'Deleted list')+' (deleted)']);
  openDlg('Edit team list one-off',`<div class="fields">
  ${sel('Home team list','home',opts,m.home,'full')}${sel('Away team list','away',opts,m.away,'full')}
  ${fld('Date','date',m.date||'','type="date"')}
  ${lv?'<p class="full tiny mute" style="margin:0">The game is being played: the score is kept on the match page.</p>':`<p class="full tiny mute" style="margin:0">Result: leave the touchdowns empty if the game hasn't been played yet.</p>
  ${fld('Home touchdowns','hs',played?int0(m.hs):'','type="number" min="0" max="20" inputmode="numeric"')}${fld('Away touchdowns','as',played?int0(m.as):'','type="number" min="0" max="20" inputmode="numeric"')}
  ${fld('Home casualties caused','hcas',played?int0(m.hcas):'','type="number" min="0" max="30" inputmode="numeric"')}${fld('Away casualties caused','acas',played?int0(m.acas):'','type="number" min="0" max="30" inputmode="numeric"')}`}
  <label class="f full">Notes<textarea name="notes" maxlength="2000">${esc(m.notes||'')}</textarea></label></div>`,{submit:'Save',handler:async g=>{
    const h=g('home'),a=g('away');if(!h||!a)bad('Pick both team lists.');if(h===a)bad('A list can\'t play itself.');
    const date=g('date');if(date&&!isDate(date))bad('Use a valid date.');
    const o={...strip(m),home:h,away:a,date,notes:String(g('notes')||'').slice(0,2000),updatedAt:Date.now()};
    if(!lv){const hs=String(g('hs')).trim(),as=String(g('as')).trim();if((hs==='')!==(as===''))bad('Fill in both scores, or leave both empty.');
      const pl=hs!=='';Object.assign(o,{status:pl?'played':'scheduled',hs:pl?Math.min(20,int0(hs)):0,as:pl?Math.min(20,int0(as)):0,hcas:pl?Math.min(30,int0(g('hcas'))):0,acas:pl?Math.min(30,int0(g('acas'))):0});
      if(!pl){o.ev=[];delete o.lfxStats;delete o.lfxInjs;delete o.extras;delete o.prayers;delete o.live}}
    lfxCopyNames(o);await put('matches',m.id,o);logEv(`Edited team list one-off ${o.homeName||'?'} v ${o.awayName||'?'}`,'#lfx-'+m.id);closeDlg();toast('Match saved.');
  }});
}
const LFX_ACT={
  lfxEdit(id){const m=S.lfx.get(id);if(m)lfxForm(m)},
  async lfxStart(id){const m=S.lfx.get(id);if(!m||m.status!=='scheduled')return;
    const hr=liveResOf(m,'h').baseRR,ar=liveResOf(m,'a').baseRR,now=Date.now();
    const initL={on:true,startedAt:now,half:1,turnH:0,turnA:0,active:'',rrH:hr,rrMaxH:hr,rrUsedH:0,rrA:ar,rrMaxA:ar,rrUsedA:0,hs:0,as:0,hcas:0,acas:0,turnBuf:[],updatedAt:now};
    initL.turnSnap=snapTurnRes(m,initL);
    try{await patch('matches',id,{status:'live',ev:[],hs:0,as:0,hcas:0,acas:0,date:m.date||today(),startedAt:now,updatedAt:now,pre:{weather:m.pre?.weather||''},live:initL});logEv(`Started team list one-off ${lfxSide(m,'home').name} v ${lfxSide(m,'away').name}`,'#lfx-'+id)}catch(e){fail(e)}},
  async lfxEnd(id){const m=S.lfx.get(id);if(!m||!lfxLive(m))return;const h=lfxSide(m,'home').name,a=lfxSide(m,'away').name;
    const preList=EV.mid===id?evAll(m):[],preTot=preList.length?evTotals(preList):{hs:int0(m.hs),as:int0(m.as),hcas:int0(m.hcas),acas:int0(m.acas),hfoul:0,afoul:0,hsent:0,asent:0,hsurf:0,asurf:0,hpray:0,apray:0};
    if(!await confirmDlg('End the game',`End the game at ${h} ${preTot.hs} – ${preTot.as} ${a}? Match stats, timeline and lore log are kept on the match page (no SPP or roster changes).`,'End the game'))return;closeDlg();
    try{
      const fl=await commitTurn(id,{nextLive:{active:''}});
      const m2=S.lfx.get(id)||m,list=fl.list.length?fl.list:(EV.mid===id?evList():[]),tot=list.length?evTotals(list):preTot;
      const comp=list.length?lfxCompileFromEvents(list.filter(e=>e.t!=='lore'&&e.t!=='dice'&&e.t!=='turn')):{stats:{h:{},a:{}},injs:{h:[],a:[]}};
      const ev=list.length?list.filter(e=>e.t==='td'||e.t==='cas').map(e=>({t:e.t,s:e.team==='a'?'a':'h',p:e.pid||'',at:e.at||Date.now()})):lfxEvs(m2);
      const extras={hfoul:tot.hfoul,afoul:tot.afoul,hsent:tot.hsent,asent:tot.asent,hsurf:tot.hsurf,asurf:tot.asurf,hpray:tot.hpray,apray:tot.apray};
      const prayers=list.filter(e=>e.t==='prayer').map(e=>({team:e.team,name:e.name||'',desc:e.desc||'',text:e.text||''}));
      const now=Date.now();
      delete liveUi[id];await patch('matches',id,{status:'played',hs:tot.hs,as:tot.as,hcas:tot.hcas,acas:tot.acas,ev,extras,prayers,lfxStats:comp.stats,lfxInjs:comp.injs,live:{...(m2.live||{}),on:false,active:'',turnBuf:[],endedAt:now,updatedAt:now,...tot},endedAt:now,updatedAt:now});logEv(`Team list one-off ${h} ${tot.hs} – ${tot.as} ${a}`,'#lfx-'+id);toast('Final score saved.')}catch(e){fail(e)}},
  lfxCopy(id){const m=S.lfx.get(id);if(!m)return;const h=lfxSide(m,'home'),a=lfxSide(m,'away');
    const lines=[`${h.name} ${int0(m.hs)} – ${int0(m.as)} ${a.name}`,`Casualties: ${int0(m.hcas)} – ${int0(m.acas)}${m.date?' · '+fmtDate(m.date):''}`];
    const comp=lfxStatsFor(m);
    for(const [s,side] of [['h',h],['a',a]]){const tds=Object.entries((comp.stats||{})[s]||{}).filter(([,v])=>int0(v.td)>0).map(([nm,v])=>v.td>1?`${nm} ×${v.td}`:nm);if(tds.length)lines.push(`${side.name} TD: ${tds.join(', ')}`)}
    copyText(lines.join('\n'),'Result copied.')},
  async lfxDel(id){const m=S.lfx.get(id);if(!m)return;const h=lfxSide(m,'home').name,a=lfxSide(m,'away').name;
    if(!await confirmDlg('Delete match',`Delete the team list one-off ${h} v ${a}?`,'Delete'))return;closeDlg();
    const restore=[['matches',id,snap(m)]];
    if(EV.mid===id){
      for(const e of loreItems())for(const pid of e.pics||[]){
        const data=picCache.get(pid);
        if(typeof data==='string'&&data.startsWith('data:'))restore.push(['pics',pid,{data,by:e.by||S.me.id||'',mid:id,at:e.at||Date.now()}]);
        del('pics',pid).catch(()=>{});
      }
      if(EV.list.size){
        const evs=evList();
        for(const e of evs)restore.push(['matches/'+id+'/events',e.id,snap(e)]);
        await deleteMany('matches/'+id+'/events',evs.map(e=>e.id),'Deleting').catch(()=>{});
      }
    }
    await del('matches',id);if(location.hash==='#lfx-'+id)location.hash='#fixtures';logEv(`Deleted team list one-off ${h} v ${a}`);undoToast('Match deleted.',restore,'deleting a team list one-off')},
};
const LFX_PERM={lfxEdit:id=>canLfx(S.lfx.get(id)),lfxDel:id=>canLfx(S.lfx.get(id)),lfxStart:id=>canLfx(S.lfx.get(id)),lfxEnd:id=>canLfx(S.lfx.get(id)),lfxCopy:()=>true};
/* ---------- reorder a team's roster: drag the ⠿ grip on a player card or table row (mouse or touch), or focus it and use the arrow keys.
   Saves players.ord (0, 1, 2, ...) on the players whose place changed; shirt numbers are left alone. ---------- */
const rGrip=p=>`<button type="button" class="rgrip" id="rg-${esc(p.id)}" data-pid="${esc(p.id)}" title="Drag to change the order" aria-label="Move ${esc(p.name||'player')} (arrow keys move it earlier or later)"><svg viewBox="0 0 12 18" width="12" height="18" aria-hidden="true"><g fill="currentColor"><circle cx="3" cy="3" r="1.6"/><circle cx="9" cy="3" r="1.6"/><circle cx="3" cy="9" r="1.6"/><circle cx="9" cy="9" r="1.6"/><circle cx="3" cy="15" r="1.6"/><circle cx="9" cy="15" r="1.6"/></g></svg></button>`;
let rosterDrag=null,dragEndedAt=0;
/* ---------- drag animation shared by the three reorder lists (home blocks, roster, team lists): the picked-up item follows the pointer,
   the others glide out of its way, and on letting go it snaps into its new place like a magnet. Nothing is saved or redrawn until it has landed. ---------- */
let dragSettling=null;
const calmMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function layRect(el){   // where the element sits in the layout, leaving out any slide it is in the middle of
  const b=el.getBoundingClientRect(),t=getComputedStyle(el).transform;if(!t||t==='none')return b;
  const m=new DOMMatrixReadOnly(t);return new DOMRect(b.left-m.m41,b.top-m.m42,b.width,b.height);
}
function dragGrab(D,e){const b=layRect(D.it);D.gx=e.clientX-b.left;D.gy=e.clientY-b.top;D.ex=e.clientX;D.ey=e.clientY}
function dragFollow(D,e){   // keep the item under the pointer (up and down only, unless it's a grid of cards), inside its list
  if(e){D.ex=e.clientX;D.ey=e.clientY}
  const it=D.it,s=layRect(it),box=D.par.getBoundingClientRect(),cl=(v,a,b)=>Math.max(a,Math.min(v,Math.max(a,b)));
  const x=D.grid?cl(D.ex-D.gx,box.left,box.right-s.width):s.left,y=cl(D.ey-D.gy,box.top,box.bottom-s.height);
  it.style.transform=`translate(${x-s.left}px,${y-s.top}px)`;
}
const flipAnims=new WeakMap();
function dragShift(D,ref){   // move the item before ref; the other items slide smoothly from where they were to their new places
  if(ref===D.it||D.it.nextElementSibling===ref)return;
  const kids=[...D.par.children].filter(x=>x!==D.it&&!x.classList.contains('hslot')),calm=calmMotion(),first=calm?null:kids.map(k=>k.getBoundingClientRect());
  D.par.insertBefore(D.it,ref);
  if(!calm){
    kids.forEach(k=>flipAnims.get(k)?.cancel());
    const last=kids.map(k=>k.getBoundingClientRect()),ms=D.flipMs||220;
    kids.forEach((k,i)=>{const dx=first[i].left-last[i].left,dy=first[i].top-last[i].top;if(Math.abs(dx)<1&&Math.abs(dy)<1)return;
      flipAnims.set(k,k.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:'none'}],{duration:ms,easing:'cubic-bezier(.22,1,.36,1)'}))});
  }
  D.onShift?.();
  dragFollow(D);
}
function dragLand(D,done){   // let go: glide smoothly from under the pointer into the slot, with a subtle magnetic settle; then save
  const it=D.it,t=it.style.transform;it.style.transform='';
  const fin=()=>{if(dragSettling!==it)return;dragSettling=null;it.classList.remove('dragging');done()};
  dragSettling=it;
  if(calmMotion()||!t||/^translate\(0px, ?0px\)$/.test(t)){fin();return}
  const a=it.animate([{transform:t},{transform:'none'}],{duration:240,easing:'cubic-bezier(.22,1.12,.36,1)'});a.onfinish=a.oncancel=fin;
}
document.addEventListener('click',e=>{if(dragEndedAt&&Date.now()-dragEndedAt<600){dragEndedAt=0;e.preventDefault();e.stopPropagation()}},true);   // the click some browsers send to whatever is under the pointer when a drag ends
document.addEventListener('pointerdown',()=>{dragEndedAt=0},true);   // ...but only that one: a new press is a real click again
async function saveRosterOrder(tid,ids){
  if(!canTeam(tid))return;const ch=[];
  ids.forEach((id,i)=>{const p=P(id);if(p&&p.teamId===tid&&p.ord!==i){p.ord=i;ch.push([id,i])}});   // shown straight away
  // players of this team not in the list (e.g. dead or released) keep their place after the others
  if(!ch.length){schedule();return}
  schedule();
  try{await Promise.all(ch.map(([id,i])=>patch('players',id,{ord:i})))}catch(e){fail(e)}
}
function rosterMove(pid,d){
  const box=document.querySelector(`[data-rorder] [data-pid="${CSS.escape(pid)}"]`)?.closest('[data-rorder]');if(!box)return;
  const ids=[...box.querySelectorAll(':scope > [data-pid], :scope > tbody > tr[data-pid]')].map(e=>e.dataset.pid).filter(P).sort((a,b)=>byRosterOrder(P(a),P(b))),i=ids.indexOf(pid),j=i+d;   // the latest order, even if the screen hasn't redrawn yet
  if(i<0||j<0||j>=ids.length)return;ids.splice(j,0,ids.splice(i,1)[0]);
  saveRosterOrder(box.dataset.rorder,ids);afterRender(()=>$('#rg-'+CSS.escape(pid))?.focus({preventScroll:true}));
}
document.addEventListener('pointerdown',e=>{
  const g=e.target.closest?.('.rgrip');if(!g||e.button>0||dragSettling)return;const box=g.closest('[data-rorder]'),it=g.closest('[data-pid]:not(.rgrip)');if(!box||!it)return;
  e.preventDefault();g.setPointerCapture?.(e.pointerId);
  const par=it.parentElement,before=[...par.children].map(x=>x.dataset.pid).join();
  rosterDrag={box,it,par,before,pid:e.pointerId,x:e.clientX,y:e.clientY,moved:false,grid:it.classList.contains('pcw')};dragGrab(rosterDrag,e);it.classList.add('dragging');
});
document.addEventListener('pointermove',e=>{
  const D=rosterDrag;if(!D||e.pointerId!==D.pid)return;e.preventDefault();
  if(Math.abs(e.clientY-D.y)+Math.abs(e.clientX-D.x)>4)D.moved=true;
  const others=[...D.par.children].filter(r=>r!==D.it);let target=null,after=false;
  if(D.grid){   // cards in a grid: the nearest card; before it if the pointer is on its left half (or above its row)
    const o=layRect(D.it),home=e.clientX>=o.left&&e.clientX<=o.right&&e.clientY>=o.top&&e.clientY<=o.bottom;   // still over its own (new) place: it stays there
    let best=1e9;if(!home)for(const r of others){const b=layRect(r),cx=b.left+b.width/2,cy=b.top+b.height/2,dd=Math.hypot(e.clientX-cx,(e.clientY-cy)*1.5);if(dd<best){best=dd;target=r}}
    if(target){const b=layRect(target);after=e.clientY>b.bottom?true:e.clientY<b.top?false:e.clientX>b.left+b.width/2}
  }else{for(const r of others){const b=layRect(r);if(e.clientY<b.top+b.height/2){target=r;break}}after=false}
  const ref=target?(after?target.nextSibling:target):D.grid?D.it.nextSibling:null;
  dragFollow(D,e);dragShift(D,ref);
  if(e.clientY<90)window.scrollBy(0,-14);else if(e.clientY>window.innerHeight-70)window.scrollBy(0,14);
  dragFollow(D);
},{passive:false});
const rosterDragEnd=e=>{
  const D=rosterDrag;if(!D||(e&&e.pointerId!==D.pid))return;rosterDrag=null;if(D.moved)dragEndedAt=Date.now();
  const ids=[...D.par.children].map(x=>x.dataset.pid).filter(Boolean);
  dragLand(D,()=>{if(D.moved&&ids.join()!==D.before)saveRosterOrder(D.box.dataset.rorder,ids);else schedule()});
};
document.addEventListener('pointerup',rosterDragEnd);document.addEventListener('pointercancel',rosterDragEnd);
document.addEventListener('keydown',e=>{
  const g=e.target.closest?.('.rgrip');if(!g)return;const d={ArrowUp:-1,ArrowLeft:-1,ArrowDown:1,ArrowRight:1}[e.key];if(!d)return;e.preventDefault();rosterMove(g.dataset.pid,d);
});
/* ---------- reorder list players: drag the grip (mouse or touch) or use the arrow keys ---------- */
let listDrag=null;
function moveListPlayer(id,from,to){listEdit(id,L=>{const a=L.players||[];if(from<0||from>=a.length||to<0||to>=a.length||from===to)return;const [x]=a.splice(from,1);a.splice(to,0,x)},true)}
document.addEventListener('pointerdown',e=>{
  const g=e.target.closest('.grip');if(!g||e.button>0||dragSettling)return;const tb=g.closest('table[data-list]'),tr=g.closest('tr');if(!tb||!tr)return;
  e.preventDefault();g.setPointerCapture?.(e.pointerId);
  listDrag={id:tb.dataset.list,from:int0(tr.dataset.row),tr,body:tr.parentElement,it:tr,par:tr.parentElement,g,pid:e.pointerId,y:e.clientY,moved:false};dragGrab(listDrag,e);tr.classList.add('dragging');
});
document.addEventListener('pointermove',e=>{
  const D=listDrag;if(!D||e.pointerId!==D.pid)return;e.preventDefault();
  if(Math.abs(e.clientY-D.y)>3)D.moved=true;
  const rows=[...D.body.children].filter(r=>r!==D.tr);let before=null;
  for(const r of rows){const b=layRect(r);if(e.clientY<b.top+b.height/2){before=r;break}}
  dragFollow(D,e);dragShift(D,before);
  if(e.clientY<70)window.scrollBy(0,-12);else if(e.clientY>window.innerHeight-70)window.scrollBy(0,12);
  dragFollow(D);
},{passive:false});
const endDrag=e=>{
  const D=listDrag;if(!D||(e&&e.pointerId!==D.pid))return;listDrag=null;schedule.later=false;if(D.moved)dragEndedAt=Date.now();
  const to=[...D.body.children].indexOf(D.tr);
  dragLand(D,()=>{if(D.moved&&to!==D.from){moveListPlayer(D.id,D.from,to);setTimeout(()=>$('#l-mv-'+to)?.focus({preventScroll:true}),60)}else schedule()});
};
document.addEventListener('pointerup',endDrag);document.addEventListener('pointercancel',endDrag);
document.addEventListener('keydown',e=>{
  const g=e.target.closest?.('.grip');if(!g||!['ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();
  const tb=g.closest('table[data-list]'),from=int0(g.dataset.mv),n=(draftOf(tb.dataset.list)?.players||[]).length,to=from+(e.key==='ArrowUp'?-1:1);
  if(to<0||to>=n)return;moveListPlayer(tb.dataset.list,from,to);setTimeout(()=>$('#l-mv-'+to)?.focus({preventScroll:true}),60);
});
function listEdit(id,fn,rerender){
  const L=draftOf(id);if(!L||!canList(L))return;fn(L);L.updatedAt=Date.now();dirty[id]=true;
  clearTimeout(saveTimers[id]);saveTimers[id]=setTimeout(()=>flushList(id),900);
  if(rerender)schedule();else{const e=$('#app .savest');if(e)e.textContent='· Unsaved changes'}
}
async function flushList(id){
  clearTimeout(saveTimers[id]);
  if(saving[id]){saveTimers[id]=setTimeout(()=>flushList(id),600);return}
  if(!dirty[id]||!drafts[id])return;
  saving[id]=true;dirty[id]=false;schedule();
  try{const d=drafts[id];await put('lists',id,{...d});
    for(const x of variantsOf({...d,id}))if(x.id!==id&&(x.name!==d.name||x.coach!==d.coach||(isAdm()&&x.ownerId!==d.ownerId)||x.c1!==d.c1||x.c2!==d.c2)&&canList(x)&&!dirty[x.id]){delete drafts[x.id];await put('lists',x.id,{...strip(x),name:d.name,coach:d.coach,...(isAdm()?{ownerId:d.ownerId||''}:{}),...(d.c1?{c1:d.c1}:{}),...(d.c2?{c2:d.c2}:{})})}}
  catch(e){dirty[id]=true;fail(e)}
  finally{saving[id]=false;schedule()}
}
document.addEventListener('input',e=>{const el=e.target,id=route().id;if(route().v!=='list'||!id)return;
  if(['name','coach','notes','vname'].includes(el.dataset.lf))listEdit(id,L=>{L[el.dataset.lf]=el.value},false);
  else if(el.dataset.pf==='name')listEdit(id,L=>{L.players[+el.dataset.i].name=el.value},false);
});
document.addEventListener('change',e=>{const el=e.target,id=route().id;if(route().v!=='list'||!id)return;const i=+el.dataset.i;
  const cl=v=>{let x=int0(v);if(el.max!==''&&el.max!=null&&Number.isFinite(+el.max))x=Math.min(+el.max,x);if(el.min!==''&&el.min!=null&&Number.isFinite(+el.min))x=Math.max(+el.min,x);if(String(x)!==el.value)el.value=x;return x};   // keep numbers inside the box's limits
  if(el.dataset.lf==='ownerId'){if(!isAdm())return;const oid=el.value||'',nm=oid?(memberOf(oid)?.name||''):'';listEdit(id,L=>{L.ownerId=oid;L.coach=nm},true);flushList(id);toast(oid?`Ownership transferred to ${nm||'selected coach'}.`:'List assigned to admins only.')}
  else if(el.dataset.lf==='rules')listEdit(id,L=>{L.rules=el.value;if(L.rules==='wc27')L.ind=Object.fromEntries(Object.entries(L.ind||{}).filter(([k])=>WC.ind.includes(k)))},true);
  else if(el.dataset.lf==='apo'){const L=draftOf(id);if(!L)return;const r=checkList(L);if(el.checked&&(!r.t?.apo||listAvailGold(L,r)<50)){el.checked=false;return}listEdit(id,L=>{L.apo=el.checked},true)}
  else if(el.dataset.lf==='budget'){const v=Math.round(cl(el.value)/5)*5;if(draftOf(id)?.budget!==v)listEdit(id,L=>{L.budget=v},true)}
  else if(el.dataset.lf==='c1'||el.dataset.lf==='c2')listEdit(id,L=>{L[el.dataset.lf]=col(el.value,el.dataset.lf==='c1'?'#1b5a35':'#f2f6f0')},true);
  else if(el.id==='l-variant'){if(el.value==='__new'){el.value=id;variantForm(id)}else if(el.value!==id)switchVariant(el.value)}
  else if(['name','coach','notes','vname'].includes(el.dataset.lf))schedule();
  else if(el.dataset.pf==='num')listEdit(id,L=>{L.players[i].num=Math.min(99,Math.max(1,int0(el.value)||1))},true);
  else if(el.dataset.lcap!==undefined){const ci=parseInt(el.value,10);listEdit(id,L=>{(L.players||[]).forEach((p,idx)=>{if(idx===ci)p.captain=true;else delete p.captain})},true)}
  else if(el.dataset.sk!==undefined)listEdit(id,L=>{const p=L.players[i],s=[...(p.skills||[])];s[+el.dataset.sk]=el.value;p.skills=s[0]?[s[0],s[1]].filter(Boolean):[]},true);
});
function newListForm(){
  const adm=isAdm();
  const ownerOpts=adm?[['','Nobody (admins only)'],...[...S.data.members.entries()].filter(([mid])=>roleOf(mid)==='coach'||roleOf(mid)==='admin').sort((a,b)=>String(a[1].name||'').localeCompare(String(b[1].name||''))).map(([mid,m])=>[mid,m.name||'Unnamed'])]:[];
  openDlg('New team list',`<div class="fields">${fld('Team name','name','','maxlength="80" required','full')}${adm?sel('Coach (owner)','ownerId',ownerOpts,S.me.id||''):fld('Coach','coach',memberOf(S.me.id)?.name||'','maxlength="60"')}
  ${sel('Ruleset','rules',Object.values(RULESETS).map(x=>[x.id,x.name]),'eb26')}${fld('Treasury (k)','budget',CUSTOM.dflt,'type="number" min="0" max="5000" step="10"')}${sel('Team','race',TEAM_KEYS.map(k=>[k,TEAMS[k].n]),'human','full')}${fld('Primary colour','c1','#1b5a35','type="color"')}${fld('Secondary colour','c2','#f2f6f0','type="color"')}</div><p class="tiny mute" id="tierHint"></p>`,{submit:'Create list',handler:async g=>{
    if(!g('name'))bad('Name the team.');const R=RULESETS[g('rules')],k=g('race');if(!R||!TEAMS[k])bad('Pick a ruleset and team.');
    if(R===EB&&!ebTier(k))bad(`${TEAMS[k].n} teams aren't in the EuroBowl 2026 tier list.`);if(R===WC&&!WC.teams[k])bad(`${TEAMS[k].n} teams aren't in the World Cup 2027 tier table.`);
    const targetOwner=adm?g('ownerId'):(S.me.id||'');
    const coachName=adm?(targetOwner?(memberOf(targetOwner)?.name||''):''):g('coach');
    const id=uid(),base={name:g('name'),coach:coachName,rules:R.id,race:k,c1:col(g('c1'),'#1b5a35'),c2:col(g('c2'),'#f2f6f0'),players:[],rr:0,apo:false,ac:0,ch:0,fans:0,ff:0,ind:{},stars:[],notes:'',...(R===CUSTOM?{budget:Math.min(5000,Math.max(0,int0(g('budget'))))}:{}),group:id,vname:'',ownerId:S.me.id||'',createdAt:Date.now(),updatedAt:Date.now()};
    await put('lists',id,base);
    if(adm&&targetOwner!==(S.me.id||''))await put('lists',id,{...base,ownerId:targetOwner,updatedAt:Date.now()});
    location.hash='#list-'+id;
  }});
  const hint=()=>{const R=RULESETS[dform.rules.value],k=dform.race.value;let h='';dform.budget.closest('label').style.display=R===CUSTOM?'':'none';if(R===CUSTOM){const v=cfg().val;h=`Set the treasury yourself (for example 1600k). Players, staff, inducements and Star Players come out of it, and extra skills cost primary ${v.p}k, secondary ${v.s}k (elite ${v.pe}k / ${v.se}k).`}else if(R===EB){const t=ebTier(k);h=t?`EuroBowl tier ${t.n}: ${t.tb}k team budget, ${t.sg}k Skill Gold, ${t.ff}k Flowing Funds.`:'Not in the EuroBowl 2026 tier list.'}else{const w=WC.teams[k];h=w?`World Cup: ${w[0]}k gold, ${w[1]} SPP for skills${w[1]>=60?', Star Players allowed':''}.`:'Not in the World Cup 2027 tier table.'}$('#tierHint').textContent=h};
  dform.rules.addEventListener('change',hint);dform.race.addEventListener('change',hint);hint();
}
function switchVariant(to){
  const L=S.data.lists.get(to);if(!L)return;varRemember(L);
  if(L.ownerId===S.me.id){const at=Date.now();if(drafts[to])drafts[to].pickedAt=at;patch('lists',to,{pickedAt:at}).catch(()=>{})}
  navReplace=true;location.hash='#list-'+to;
}
function variantForm(id){   // another version of the same team (same race), e.g. one for EuroBowl and one for the World Cup
  const L=draftOf(id);if(!L||!canList(L))return;const t=TEAMS[L.race];
  const n=variantsOf({...L,id}).length,first=n===1;
  openDlg('New variant of '+(L.name||'this team'),`<p class="small" style="margin-top:0">A variant is another version of this ${esc(t?.n||'')} team with its own players, staff and ruleset, for example one for EuroBowl and one for the World Cup. The team name and coach stay shared. Switch between them with the Variant menu at the top of the list.</p>
  <div class="fields">${sel('Ruleset','rules',Object.values(RULESETS).map(x=>[x.id,x.name]),L.rules==='eb26'?'wc27':'eb26','full')}${fld('Name of the new variant','vname','','maxlength="40" placeholder="For example: World Cup"','full')}${first?fld('Name of the list you have now (optional)','curname','','maxlength="40" placeholder="Original"','full'):''}${fld('Treasury (k)','budget',listBudget(L),'type="number" min="0" max="5000" step="10"')}
  <div class="full" role="radiogroup" aria-label="Players"><label class="c rad"><input type="radio" name="from" value="copy" checked><span>Start from a copy of ${first?'this list':`“${esc(vLabel({...L,id}))}”`} (players, skills, staff and notes)</span></label><label class="c rad"><input type="radio" name="from" value="empty"><span>Start with an empty roster</span></label></div></div><p class="tiny mute" id="vHint"></p>`,{submit:'Create variant',handler:async g=>{
    const R=RULESETS[g('rules')];if(!R)bad('Pick a ruleset.');
    if(R===EB&&!ebTier(L.race))bad(`${t.n} teams aren't in the EuroBowl 2026 tier list.`);if(R===WC&&!WC.teams[L.race])bad(`${t.n} teams aren't in the World Cup 2027 tier table.`);
    const copy=dform.querySelector('[name=from]:checked')?.value!=='empty',src=JSON.parse(JSON.stringify(strip(L))),nid=uid(),grp=lgrp({...L,id});
    const keepOwner=L.ownerId!==undefined?L.ownerId:(S.me.id||'');
    const o={name:L.name||'',coach:L.coach||'',race:L.race,rules:R.id,...(L.c1?{c1:L.c1}:{}),...(L.c2?{c2:L.c2}:{}),group:grp,vname:String(g('vname')||'').trim(),ownerId:S.me.id||'',createdAt:Date.now(),updatedAt:Date.now(),
      ...(copy?{players:src.players||[],rr:int0(src.rr),apo:!!src.apo,ac:int0(src.ac),ch:int0(src.ch),fans:int0(src.fans),ff:0,ind:Object.fromEntries(Object.entries(src.ind||{}).filter(([k])=>R.ind.includes(k))),stars:src.stars||[],notes:src.notes||''}
        :{players:[],rr:0,apo:false,ac:0,ch:0,fans:0,ff:0,ind:{},stars:[],notes:''}),
      ...(R===CUSTOM?{budget:Math.min(5000,Math.max(0,int0(g('budget'))))}:{})};
    const cur=first?String(g('curname')||'').trim().slice(0,40):'';o.pickedAt=Date.now();
    await flushList(id);if(!L.group||cur)await put('lists',id,{...strip(draftOf(id)),group:grp,...(cur?{vname:cur}:{})});
    await put('lists',nid,o);
    if(isAdm()&&keepOwner!==(S.me.id||''))await put('lists',nid,{...o,ownerId:keepOwner,updatedAt:Date.now()});
    varRemember({...o,ownerId:keepOwner,id:nid});navReplace=true;location.hash='#list-'+nid;toast(`Variant ${n+1} of ${L.name||'this team'} created.`);
  }});
  const hint=()=>{const R=RULESETS[dform.rules.value];dform.budget.closest('label').style.display=R===CUSTOM?'':'none';
    $('#vHint').textContent=R===EB?(ebTier(L.race)?'':`${t.n} teams aren't in the EuroBowl 2026 tier list.`):R===WC?(WC.teams[L.race]?'':`${t.n} teams aren't in the World Cup 2027 tier table.`):'Set the treasury, e.g. 1600 for 1600k.'};
  dform.rules.addEventListener('change',hint);hint();
}
function listText(L){
  const r=checkList(L),t=r.t,isEB=L.rules==='eb26',lines=[],capIdx=listCaptainIdx(L);
  lines.push(`${L.name||'Untitled'} — ${t?t.n:'?'}${L.coach?' — Coach '+L.coach:''}`,`${r.R?r.R.name:''} · ${r.tierText||''}`,`${L.rules==='custom'?`Treasury ${r.gold}k / ${r.budget}k (extra skills ${r.skill}k)`:`Team budget ${r.gold}k / ${r.budget}k · ${isEB?'Skill Gold':'SPP'} ${r.skill}/${r.skillBudget}${isEB?'k':''}`}${isEB?` · Flowing Funds ${r.ffUsed}/${r.ff}k`:''} · ${r.ok?'Legal':'NOT LEGAL: '+r.err.join(' ')}`,'');
  (L.players||[]).forEach((p,i)=>{const pos=t&&t.p.find(x=>x.n===p.pos);if(!pos)return;const isCap=i===capIdx,bSk=isCap&&!pos.sk.split(', ').map(normSk).includes('pro')?(pos.sk?pos.sk+', Pro': 'Pro'):pos.sk;lines.push(`#${p.num||i+1} ${p.name||''}${isCap?' (Captain)':''} — ${pos.n} — MA${pos.ma} ST${pos.st} AG${tgt(pos.ag)} PA${tgt(pos.pa)} AV${pos.av}+ — ${[bSk,...(p.skills||[]).map(s=>s+' (new)')].filter(Boolean).join(', ')||'no skills'} — ${pos.cost}k`)});
  for(const s of L.stars||[]){
    const sp=starInfo(s.name),kd=isEB?(starEbKind(s.name)||s.kind||'vet'):'';
    const tag=isEB?`, ${kd==='leg'?'Legend':'Veteran'}`:'';
    if(sp&&sp.pair){
      sp.pair.forEach((mp,pi)=>lines.push(`★ ${mp.n} — Star Player${tag} — MA${mp.ma} ST${mp.st} AG${tgt(mp.ag)} PA${tgt(mp.pa)} AV${mp.av}+ — ${mp.sk}${pi===0?` — ★ ${sp.sr} — ${num(s.cost)}k (pair)`:' (pair)'}`));
    } else if(sp){
      lines.push(`★ ${sp.n} — Star Player${tag} — MA${sp.ma} ST${sp.st} AG${tgt(sp.ag)} PA${tgt(sp.pa)} AV${sp.av}+ — ${sp.sk} — ★ ${sp.sr} — ${num(s.cost)}k`);
    } else {
      lines.push(`★ ${s.name} — Star Player${tag} — ${num(s.cost)}k`);
    }
  }
  lines.push('',`Re-rolls ${int0(L.rr)} · Apothecary ${L.apo?'yes':'no'} · Assistant coaches ${int0(L.ac)} · Cheerleaders ${int0(L.ch)} · Extra dedicated fans ${int0(L.fans)}`);
  const ind=Object.entries(L.ind||{}).filter(([,v])=>int0(v)).map(([k,v])=>`${int0(v)}× ${IND[k]?.n||k}`);if(ind.length)lines.push('Inducements: '+ind.join(', '));
  if(L.notes)lines.push('',L.notes);
  return lines.join('\n');
}
const safeName=s=>(String(s||'').replace(/[^\p{L}\p{N} ._-]/gu,'').replace(/\s+/g,' ').trim()||'roster').slice(0,80);
/* Skills on rosters and stat blocks: badges are coloured by category; skills gained later are italic and highlighted in blue (primary) or green (secondary). */
const SK_LEGEND_APP='Skills in <i>italics</i> were added after hiring: primary skills are <span class="sk-leg sk-p">highlighted with blue</span>, secondary skills are <span class="sk-leg sk-s">highlighted with green</span>.';
const SK_LEGEND=SK_LEGEND_APP;
function skCell(base,extra){
  const e=esc,b=String(base||'').split(',').map(x=>x.trim()).filter(Boolean).map(x=>e(x));
  const x=extra.map(([s,k])=>`<span class="sk-add${k==='P'?' sk-p':k==='S'?' sk-s':''}">${e(s)}</span>`);
  return [...b,...x].join(', ');
}
function skTokens(base,extra){
  const b=String(base||'').split(',').map(x=>x.trim()).filter(Boolean).map(t=>({t,k:'base'}));
  const x=extra.map(([s,k])=>({t:String(s||'').trim(),k:k==='P'?'P':k==='S'?'S':'base'})).filter(o=>o.t);
  return [...b,...x];
}
function rosterGlossary(pdfRows){
  const seen=new Map();
  for(const r of pdfRows||[]){
    for(const tk of r.skills||[]){
      const raw=String(tk.t||'');
      if(raw.startsWith('[')&&raw.endsWith(']')){
        const sr=typeof starSrInfo==='function'?starSrInfo(raw.slice(1,-1)):null;
        if(sr&&!seen.has('sr:'+sr.k))seen.set('sr:'+sr.k,{name:'★ '+sr.n,cat:'Star Player',type:'Special Rule',desc:sr.d.replace(/\[([^\]]+)\]/g,'$1')});
        continue;
      }
      const v=skInfo(raw);
      if(!v||seen.has(v.k))continue;
      const c=SKCAT[v.k];
      seen.set(v.k,{name:v.n,cat:c&&CATN[c]?CATN[c]:'Trait',type:v.a==='P'?'Passive':'Active',desc:skPlain(v.n)});
    }
  }
  return [...seen.values()].sort((a,b)=>a.name.localeCompare(b.name));
}
const advKind=(p,a)=>/^p/.test(a.vt||'')?'P':/^s/.test(a.vt||'')?'S':skAccess(p,a.skill);
function sheetHTML(o){
  const e=esc,c1=col(o.c1,'#1b5a35'),gl=o.glossary||[];
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${e(o.title)}</title><style>
@page{size:A4 landscape;margin:10mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font:9.5pt/1.35 "Segoe UI",Arial,Helvetica,sans-serif;color:#13201a;margin:0;padding:16px;background:#fff}
.hdr{display:flex;align-items:center;gap:14px;background:#f6f1e4;border:1px solid #1a2b22;border-left:6px solid ${c1};border-radius:4px;padding:10px 14px;margin:0 0 8px;box-shadow:inset 0 0 0 2px #f6f1e4,inset 0 0 0 3px #c49a3a}
.hdr h1{font:700 19pt/1.1 Georgia,"Times New Roman",serif;margin:0 0 2px;color:#13201a}.sub{color:#48564d;margin:0;font-size:9pt}
.status{margin-left:auto;padding:4px 10px;border:1.5px solid ${o.ok?'#196b3c':'#a61c22'};background:${o.ok?'#e8f4ec':'#fbeaea'};color:${o.ok?'#196b3c':'#a61c22'};font-weight:700;font-size:8.5pt;border-radius:3px;text-align:right}
.meta{display:flex;flex-wrap:wrap;gap:0;border:1px solid #cfc5b0;border-top:2px solid #c49a3a;background:#faf7ef;margin:0 0 9px}
.meta span{flex:1 1 90px;padding:5px 7px;border-right:1px solid #e3dccb;text-align:center;font-size:9pt}.meta span:last-child{border-right:0}.meta b{display:block;font-size:7pt;text-transform:uppercase;letter-spacing:.04em;color:#526058;margin-bottom:1px}
table{border-collapse:collapse;width:100%;margin:0 0 8px;border:1px solid #1a2b22}th,td{border:1px solid #d4ccba;padding:4px 6px;text-align:left;vertical-align:middle}
th{background:#1a2b22;color:#f7f3e8;border-bottom:2px solid #c49a3a;font-size:8pt;text-transform:uppercase;letter-spacing:.04em}
tbody tr:nth-child(even) td{background:#f7f4ec}td.n,th.n{text-align:center;white-space:nowrap}td.st{background:#f2eee3;font-weight:700}tbody tr:nth-child(even) td.st{background:#eae3d4}
.sk-add{font-style:italic}.sk-p{color:#1b52a8}.sk-s{color:#197240}td.pos{white-space:nowrap;font-weight:700}
.extra{background:#faf7ef;border:1px solid #cfc5b0;border-left:3px solid #c49a3a;padding:7px 11px;font-size:8.5pt;margin:0 0 8px}.extra p{margin:2px 0}
.gsec{page-break-before:always;break-before:page}.ggrid{column-count:2;column-gap:16px;border:1px solid #1a2b22;border-top:2px solid #c49a3a;padding:8px 12px}
.gitem{break-inside:avoid;padding:4px 0 6px;border-bottom:1px solid #d4ccba}.gitem:last-child{border-bottom:0}.gtop{display:flex;justify-content:space-between;gap:8px;align-items:baseline}.gtop b{font-size:9pt}.gtop span{font-size:7.5pt;color:#526058}.gitem p{margin:2px 0 0;font-size:8.2pt;color:#2a3730}
button{font:600 9.5pt/1 inherit;padding:7px 14px;margin-bottom:12px;background:#1a2b22;color:#f7f3e8;border:1px solid #c49a3a;border-radius:4px;cursor:pointer}@media print{button{display:none}body{padding:0}}
</style></head><body><button onclick="print()">Print (A4 Landscape)</button>
<div class="hdr"><div><h1>${e(o.title)}</h1><p class="sub">${e(o.sub)}</p></div>${o.status?`<div class="status">${e(o.status)}</div>`:''}</div>
<div class="meta">${o.meta.map(([k,v])=>`<span><b>${e(k)}</b>${e(v)}</span>`).join('')}</div>
<table><thead><tr>${o.cols.map(c=>`<th${c.n?' class="n"':''}>${e(c.h)}</th>`).join('')}</tr></thead><tbody>${o.rows.map(r=>`<tr>${r.map((v,i)=>`<td class="${[o.cols[i].n?'n':'',o.cols[i].k==='st'?'st':'',o.cols[i].c||''].filter(Boolean).join(' ')}">${v}</td>`).join('')}</tr>`).join('')}</tbody></table>
${(o.extra.length||o.notes)?`<div class="extra">${o.extra.map(([k,v])=>`<p><b>${e(k)}:</b> ${e(v)}</p>`).join('')}${o.notes?`<p><b>Notes:</b><br>${e(o.notes).replace(/\n/g,'<br>')}</p>`:''}</div>`:''}
${gl.length?`<section class="gsec"><div class="hdr"><div><h1>${e(o.title)} — Skill Glossary</h1><p class="sub">${gl.length} skill${gl.length===1?'':'s'} &amp; trait${gl.length===1?'':'s'} on this roster</p></div></div><div class="ggrid">${gl.map(g=>`<div class="gitem"><div class="gtop"><b>${e(g.name)}</b><span>${e(g.cat)} · ${e(g.type)}</span></div><p>${e(g.desc)}</p></div>`).join('')}</div></section>`:''}
<script>window.addEventListener('load',function(){setTimeout(function(){try{window.print()}catch(e){}},400)})<\/script></body></html>`;
}
function listSheet(L){return sheetHTML(listSheetData(L))}
function listSheetData(L,block){
  const r=checkList(L),t=r.t,isEB=L.rules==='eb26',e=esc,capIdx=listCaptainIdx(L);
  const pdfRows=[];
  const rows=(L.players||[]).map((p,i)=>{const pos=t.p.find(x=>x.n===p.pos)||{};const nw=(p.skills||[]).map(s=>[s,skAccess(pos,s)]);const sc=!block&&r.rows[i]?.sc?`+${r.rows[i].sc}${isEB?'k SG':L.rules==='custom'?'k skills':' SPP'}`:'';
    const isCap=i===capIdx,bSk=isCap&&!String(pos.sk||'').split(', ').map(normSk).includes('pro')?(pos.sk?pos.sk+', Pro':'Pro'):(pos.sk||'');
    const flags=isCap?[{t:'★ Captain',k:'cap'}]:[];
    pdfRows.push({num:String(p.num||i+1),star:false,pos:pos.n||p.pos||'',name:p.name||'',ma:pos.ma??'',st:pos.st??'',ag:tgt(pos.ag),pa:tgt(pos.pa),av:(pos.av||'')+'+',skills:skTokens(bSk,nw),flags,val:(pos.cost||0)+'k',subVal:sc});
    return [e(p.num||i+1),e(pos.n||p.pos)+(isCap?' <span class="pill gold cap-pill">★ Captain</span>':''),e(p.name||''),pos.ma,pos.st,tgt(pos.ag),tgt(pos.pa),(pos.av||'')+'+',skCell(bSk,nw),e((pos.cost||0)+'k')+(sc?`<br><small>${e(sc)}</small>`:'')]});
  for(const s of L.stars||[]){
    const sp=starInfo(s.name),kd=isEB?(starEbKind(s.name)||s.kind||'vet'):'';
    const stPos='Star Player'+(isEB?` (${kd==='leg'?'Legend':'Veteran'})`:'');
    if(sp&&sp.pair){
      sp.pair.forEach((mp,pi)=>{
        const toks=[...skTokens(mp.sk,[]),...(pi===0?[{t:`[${sp.sr}]`,k:'base'}]:[])];
        pdfRows.push({num:'★',star:true,pos:stPos,name:mp.n,ma:mp.ma,st:mp.st,ag:tgt(mp.ag),pa:tgt(mp.pa),av:mp.av+'+',skills:toks,flags:[],val:pi===0?num(s.cost)+'k':'pair',subVal:''});
        rows.push(['★',stPos,e(mp.n),mp.ma,mp.st,tgt(mp.ag),tgt(mp.pa),mp.av+'+',skCell(mp.sk,[])+(pi===0?`<span> · </span>${block?srSpan(sp.sr):`<span class="star-sr">★ ${e(sp.sr)}</span>`}`:''),pi===0?e(num(s.cost)+'k'):'<small class="mute">pair</small>']);
      });
    } else if(sp){
      const toks=[...skTokens(sp.sk,[]),{t:`[${sp.sr}]`,k:'base'}];
      pdfRows.push({num:'★',star:true,pos:stPos,name:sp.n,ma:sp.ma,st:sp.st,ag:tgt(sp.ag),pa:tgt(sp.pa),av:sp.av+'+',skills:toks,flags:[],val:num(s.cost)+'k',subVal:''});
      rows.push(['★',stPos,e(sp.n),sp.ma,sp.st,tgt(sp.ag),tgt(sp.pa),sp.av+'+',skCell(sp.sk,[])+`<span> · </span>${block?srSpan(sp.sr):`<span class="star-sr">★ ${e(sp.sr)}</span>`}`,e(num(s.cost)+'k')]);
    } else {
      pdfRows.push({num:'★',star:true,pos:stPos,name:s.name||'',ma:'',st:'',ag:'',pa:'',av:'',skills:[{t:'See Star Player card',k:'base'}],flags:[],val:num(s.cost)+'k',subVal:''});
      rows.push(['★',stPos,e(s.name||''),'','','','','','See Star Player card',e(num(s.cost)+'k')]);
    }
  }
  const ind=Object.entries(L.ind||{}).filter(([,v])=>int0(v)).map(([k,v])=>`${int0(v)} × ${IND[k]?.n||k}`);
  return ({kind:'list',title:L.name||'Untitled team',sub:`${t.n} · ${String(L.vname||'').trim()?L.vname.trim()+' · ':''}${r.R.name}${L.coach?' · Coach '+L.coach:''}`,ok:r.ok,status:r.ok?'Legal roster':'Not legal: '+r.err.join(' '),
    c1:col(L.c1,RACE_EMBLEM[L.race]?.[0]||'#1b5a35'),c2:col(L.c2,'#e8dec5'),crestSvg:raceEmblem(L.race,120),logoData:'',rerolls:int0(L.rr),playerCount:(L.players||[]).length,starCount:r.starSlots||0,errors:r.err||[],tierShort:`${/^Tier \d+/.test(r.tierText||'')?r.tierText.match(/^Tier \d+/)[0]+' · ':''}${r.R.short||r.R.name}`,
    meta:[...(L.rules==='custom'?[['Treasury',`${r.gold}k of ${r.budget}k`],['Extra skills',`${r.skill}k`]]:[['Team budget',`${r.gold}k of ${r.budget}k`],[isEB?'Skill Gold':'SPP for skills',`${r.skill}${isEB?'k':''} of ${r.skillBudget}${isEB?'k':''}`]]),...(isEB?[['Flowing Funds',`${r.ffUsed}k of ${r.ff}k used`]]:[]),['Re-rolls',`${int0(L.rr)} (${t.rr}k each)`],['Apothecary',L.apo?'Yes':'No'],['Assistant coaches',int0(L.ac)],['Cheerleaders',int0(L.ch)],['Extra dedicated fans',int0(L.fans)]],
    cols:[{h:'#',n:1,k:'num'},{h:'Position',c:'pos',k:'pos'},{h:'Name',k:'name'},{h:'MA',n:1,k:'st'},{h:'ST',n:1,k:'st'},{h:'AG',n:1,k:'st'},{h:'PA',n:1,k:'st'},{h:'AV',n:1,k:'st'},{h:'Skills & traits',k:'sk'},{h:'Cost',n:1,k:'x'}],rows,pdfRows,glossary:rosterGlossary(pdfRows),legend:SK_LEGEND,stars:r.starSlots||0,
    extra:[...(ind.length?[['Inducements',ind.join(', ')]]:[]),['Special rules',t.rules||'None'],['League',t.leagues]],notes:L.notes});
}
let sbHideMng=false;
function teamSheet(tid){return sheetHTML(teamSheetData(tid))}
function teamSheetData(tid){
  const t=T(tid),$m=teamMoney(t),c=cfg(),e=esc,act=roster(tid).filter(pActive);
  const pdfRows=[],rowMeta=[];
  const rows=act.map(p=>{const s=pStats(p),x=pst(p.id),ex=(p.adv||[]).filter(a=>!STAT_VT.has(a.vt)&&a.skill).map(a=>[a.skill.trim(),advKind(p,a)]),cap=isTeamCaptain(p);
    const hasPro=String(p.skills||'').split(',').map(normSk).includes('pro')||ex.some(([sk])=>normSk(sk)==='pro');
    const bSk=cap&&!hasPro?(p.skills?p.skills+', Pro':'Pro'):(p.skills||'');
    const flags=[];if(cap)flags.push({t:'★ Captain',k:'cap'});if(x.mng)flags.push({t:'(misses next game)',k:'mng'});if(x.ni)flags.push({t:`NI ×${x.ni}`,k:'ni'});
    const mods={},tips={};
    [['ma',3,false],['st',4,false],['ag',5,true],['pa',6,true],['av',7,false]].forEach(([k,idx,tgtMode])=>{
      if(s[k]===s.base[k])return;
      mods[idx]=statBetter(s,k)?'up':'dn';
      const b0=k==='pa'&&s.base.pa==null?'–':tgtMode?tgt(s.base[k]):k==='av'?(s.base.av+'+'):s.base[k];
      const cur=k==='pa'&&s.pa==null?'–':tgtMode?tgt(s[k]):k==='av'?(s.av+'+'):s[k];
      tips[idx]=`Base ${b0} → ${cur}`;
    });
    rowMeta.push({mng:!!x.mng,mods,tips});
    pdfRows.push({num:String(p.num??''),star:false,pos:p.pos||'',name:p.name||'',ma:s.ma,st:s.st,ag:tgt(s.ag),pa:tgt(s.pa),av:s.av+'+',skills:skTokens(bSk,ex),flags,spp:String(pSppFree(p)),val:fmtK(pValue(p)),subVal:''});
    return [e(p.num??''),e(p.pos||'')+(cap?' <span class="pill gold cap-pill">★ Captain</span>':''),e(p.name||''),s.ma,s.st,tgt(s.ag),tgt(s.pa),s.av+'+',skCell(bSk,ex)+(x.mng?' <b>(misses next game)</b>':'')+(x.ni?` <small>NI ×${x.ni}</small>`:''),pSppFree(p),e(fmtK(pValue(p)))]});
  const hasUp=!!(t.logo&&LOGO_RE.test(t.logo));
  return ({kind:'team',title:t.name,sub:`${t.race||''}${t.coach?' · Coach '+t.coach:''} · ${c.name} ${c.season||''}`,ok:true,status:'',
    c1:col(t.c1,'#1b5a35'),c2:col(t.c2,'#f2f6f0'),crestSvg:hasUp?'':crest(t,120),logoData:hasUp?t.logo:'',rerolls:int0(t.rerolls),playerCount:act.length,starCount:0,errors:[],seasonLabel:[c.name,c.season].filter(Boolean).join(' · '),
    meta:[['Team value',fmtK($m.tv)],['Current team value',fmtK($m.ctv)],['Treasury',fmtK($m.treasury)],['Re-rolls',`${int0(t.rerolls)} (${fmtK(t.rerollCost)})`],['Apothecary',t.apothecary?'Yes':'No'],['Assistant coaches',int0(t.assistants)],['Cheerleaders',int0(t.cheerleaders)],['Dedicated fans',int0(t.fans)||1]],
    cols:[{h:'#',n:1,k:'num'},{h:'Position',c:'pos',k:'pos'},{h:'Name',k:'name'},{h:'MA',n:1,k:'st'},{h:'ST',n:1,k:'st'},{h:'AG',n:1,k:'st'},{h:'PA',n:1,k:'st'},{h:'AV',n:1,k:'st'},{h:'Skills & traits',k:'sk'},{h:'SPP',n:1,k:'x'},{h:'Value',n:1,k:'x'}],rows,rowMeta,pdfRows,glossary:rosterGlossary(pdfRows),legend:SK_LEGEND,
    extra:[...((t.inducements||[]).length?[['Inducements for the next game',(t.inducements||[]).map(x=>(int0(x.qty)>1?int0(x.qty)+' × ':'')+x.name).join(', ')]]:[]),...(TEAMS[t.raceKey]?[['Special rules',TEAMS[t.raceKey].rules||'None'],['League',TEAMS[t.raceKey].leagues]]:[])],notes:t.notes||''});
}
/* Stat block: the roster with everything needed during a game, readable on a phone or a computer instead of a printout.
   Built from the same data as the printed sheet. On a phone each player is a small card: name and position, the stats in boxes, then the skills. */
function statBlock(o,{back,crestHtml='',acts='',status='',bannerBg='',wmHtml='',pri='',sec='',hideMng=false}){
  const ci=k=>o.cols.findIndex(c=>c.k===k),iN=ci('num'),iP=ci('pos'),iM=ci('name'),iS=ci('sk'),stats=o.cols.map((c,i)=>c.k==='st'?i:-1).filter(i=>i>=0),xs=o.cols.map((c,i)=>c.k==='x'?i:-1).filter(i=>i>=0);
  const vis=o.rows.map((r,ri)=>[r,o.rowMeta?.[ri]]).filter(([,mt])=>!(hideMng&&mt?.mng));
  const row=([r,mt])=>{const nm=String(r[iM]||'').trim(),star=r[iN]==='★',cls=[star?'star':'',mt?.mng?'mng':''].filter(Boolean).join(' ');
    return `<tr${cls?` class="${cls}"`:''}><td class="b-num">${r[iN]}</td><td class="b-who">${nm?`<b>${nm}</b><span>${r[iP]}</span>`:`<b>${r[iP]}</b>`}</td>${stats.map(i=>`<td class="b-st${mt?.mods?.[i]?' '+mt.mods[i]:''}" data-h="${esc(o.cols[i].h)}"${mt?.tips?.[i]?` title="${esc(mt.tips[i])}"`:''}>${r[i]===''?'–':r[i]}</td>`).join('')}<td class="b-sk">${r[iS]||'—'}</td>${xs.map(i=>`<td class="b-x" data-h="${esc(o.cols[i].h)}">${r[i]}</td>`).join('')}</tr>`};
  return `${back}<div class="sblock">
  <div class="sbhead${bannerBg?' has-bpic':''}${pri?' has-kit':''}"${pri?` style="--pri:${pri};--sec:${sec||'#ffffff'}"`:''}>${bannerBg||wmHtml}${crestHtml}<div><h1>${esc(o.title)}</h1><div class="sub">${esc(o.sub)}</div></div><div class="acts">${acts}</div></div>${status}
  <div class="sbmeta">${o.meta.map(([k,v])=>`<div><small>${esc(k)}</small><b>${esc(v)}</b></div>`).join('')}</div>
  ${vis.length?`<div class="scroll frost"><table class="sbt" style="--n:${stats.length+xs.length}"><thead><tr><th class="n">#</th><th>Player</th>${stats.map(i=>`<th class="n">${esc(o.cols[i].h)}</th>`).join('')}<th>Skills &amp; traits</th>${xs.map(i=>`<th class="n">${esc(o.cols[i].h)}</th>`).join('')}</tr></thead><tbody>${vis.map(row).join('')}</tbody></table></div>`:'<div class="empty">No players yet.</div>'}
  ${vis.length&&o.legend?`<p class="tiny mute sbleg" style="margin:8px 0 0">${o.legend} Click a skill or ★ rule to see what it does.</p>`:''}
  <dl class="sbextra">${o.extra.map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}${o.notes?`<dt>Notes</dt><dd>${esc(o.notes).replace(/\n/g,'<br>')}</dd>`:''}</dl></div>`;
}
function vListBlock(id){
  const L=draftOf(id);if(!L)return `<div class="empty">This team list doesn't exist (it may have been deleted). <a class="btn sm" href="#lists">Back to team lists</a></div>`;
  const r=checkList(L);if(!r.t||!r.R)return `${backBtn('#list-'+id,'Team list')}<div class="empty">${esc(r.err[0]||'This list can’t be shown.')}</div>`;
  const o=listSheetData(L,true);
  return statBlock(o,{back:backBtn('#list-'+id,'Team list'),crestHtml:raceEmblem(L.race,56,r.t.n),wmHtml:raceWatermark(L.race),pri:listCols(L)[0],sec:listCols(L)[1],
    acts:`<button type="button" class="btn sm" data-act="passChart">${ICO.ball}Quick ref</button><button type="button" class="btn sm" data-act="oddsCalc">${ICO.dice}Odds</button><a class="btn" href="#list-${esc(id)}">${canList(L)?'Edit list':'Open list'}</a><button class="btn" data-act="lPrint" data-id="${esc(id)}">${ICO.printer}Printable roster (PDF)</button>`,
    status:`<p class="small" style="margin:0">${r.ok?'<span class="pill grn">Legal roster</span>':`<span class="pill red">Not legal</span> <a href="#list-${esc(id)}">${r.err.length} thing${r.err.length===1?'':'s'} to fix</a>`} <span class="mute">· ${(L.players||[]).length} players${o.stars?` + ${o.stars} Star Player${o.stars===1?'':'s'}`:''} · ${esc(r.tierText||'')}</span></p>`});
}
function vTeamBlock(id){
  const t=T(id);if(!t)return `<div class="empty">This team doesn't exist (it may have been deleted). <a class="btn sm" href="#teams">Back to teams</a></div>`;
  const o=teamSheetData(id),mngN=(o.rowMeta||[]).filter(x=>x.mng).length;
  return statBlock(o,{back:backBtn('#roster-'+id,tname(id)),crestHtml:crest(t,56),bannerBg:teamBannerBg(t),wmHtml:teamBannerWm(t),pri:col(t.c1,'#555555'),sec:col(t.c2,'#ffffff'),hideMng:sbHideMng&&mngN>0,
    acts:`${mngN?`<button type="button" class="btn sm${sbHideMng?' pri':''}" data-act="sbMng" aria-pressed="${sbHideMng}">${sbHideMng?`Show MNG (${mngN})`:`Hide MNG (${mngN})`}</button>`:''}<button type="button" class="btn sm" data-act="passChart">${ICO.ball}Quick ref</button><button type="button" class="btn sm" data-act="oddsCalc">${ICO.dice}Odds</button><a class="btn" href="#roster-${esc(id)}">Roster</a><button class="btn" data-act="teamPrint" data-id="${esc(id)}">${ICO.printer}Printable roster (PDF)</button>`,
    status:`<p class="small mute" style="margin:0">${o.playerCount-mngN} fit${mngN?` (${mngN} MNG${sbHideMng?' hidden':''})`:' players'}${(t.inducements||[]).length?' · inducements listed below':''}</p>`});
}
async function offerSheet(name,sheetData,text){
  if(!S.dl){openDlg('Printable roster',`<p class="small">Downloads aren't available in this view, so here's the roster as text to copy.</p><textarea readonly style="min-height:300px">${esc(text)}</textarea>`,{submit:''});return}
  try{
    await loadMod('pdf');
    const pdf=await BBRosterPDF.build(sheetData);
    await S.dl.save({filename:safeName(name)+' roster.pdf',data:pdf,mimeType:'application/pdf'});
    toast('Roster PDF saved (A4 landscape).');
  }catch(err){const c=err&&err.code;if(c==='declined')return;if(c==='rate_limited'){toast('A download is already waiting for you to confirm.');return}
    openDlg('Printable roster',`<p class="small">The download didn't go through here, so here's the roster as text to copy.</p><textarea readonly style="min-height:300px">${esc(text)}</textarea>`,{submit:''})}
}
function teamText(tid){const t=T(tid),$m=teamMoney(t);const lines=[`${t.name} (${t.race||'?'})${t.coach?' — Coach '+t.coach:''}`,`TV ${fmtK($m.tv)} · CTV ${fmtK($m.ctv)} · Treasury ${fmtK($m.treasury)} · Re-rolls ${int0(t.rerolls)} · Fans ${int0(t.fans)||1} · Apothecary ${t.apothecary?'yes':'no'} · Assistants ${int0(t.assistants)} · Cheerleaders ${int0(t.cheerleaders)}`,''];
  for(const p of roster(tid).filter(pActive)){const s=pStats(p);lines.push(`#${p.num??''} ${p.name}${isTeamCaptain(p)?' (Captain)':''} — ${p.pos||''} — MA${s.ma} ST${s.st} AG${tgt(s.ag)} PA${tgt(s.pa)} AV${s.av}+ — ${pSkills(p).join(', ')||'no skills'} — SPP ${pSppFree(p)} — ${fmtK(pValue(p))}${pst(p.id).mng?' — MNG':''}`)}
  return lines.join('\n')}
function starPickerDlg(id){
  const L=draftOf(id);if(!L)return;
  const r=checkList(L),t=r.t;if(!t||!r.R)return;
  const ls=legalStars(L.race,L.rules);
  if(!ls.allowed){toast(ls.reason||'Star Players aren’t allowed for this team.');return}
  const isEB=L.rules==='eb26',isCU=L.rules==='custom',tier=isEB?ebTier(L.race):null;
  const cur=L.stars||[],usedSlots=cur.reduce((a,s)=>a+starSlots(s),0);
  const hiredKeys=new Set(cur.map(s=>starKey(s.name)).filter(Boolean));
  const curVet=isEB&&cur.some(s=>(starEbKind(s.name)||s.kind)!=='leg');
  const curLeg=isEB&&cur.some(s=>(starEbKind(s.name)||s.kind)==='leg');
  const curFavs=new Set(),tLgs=(t.leagues||'').split(', ').filter(Boolean);
  let curLgs=tLgs.slice();
  for(const s of cur){
    const sp=starInfo(s.name),pf=sp&&starPlaysFor(sp,t);
    if(pf&&pf.needFav)curFavs.add(pf.needFav);
    if(sp&&tLgs.length>1)curLgs=curLgs.filter(l=>starTeamLeagues(sp,t).includes(l));
  }
  const remGold=Math.max(0,r.budget-r.gold);
  const summary=isEB
    ? `Tier ${tier.n} · ${ls.legal.length} legal · Veteran +${tier.vet}k SG (up to 2) or Legend +${tier.leg}k SG (1 max) · ${remGold}k gold left${r.ff?` (+${Math.max(0,r.ff-r.ffUsed)}k FF)`:''}.`
    : isCU
      ? `${ls.legal.length} legal Star Players for ${t.n} · up to 2 per team (${usedSlots}/2 hired) · ${remGold}k treasury left.`
      : `${ls.legal.length} legal for ${t.n} · ${remGold}k gold left · Cumulative SPP tax: 18 (≤200k), 24 (201–300k), 32 (301k+) · ${usedSlots}/2 hired.`;
  const blockWhy=sp=>{
    if(hiredKeys.has(starKey(sp.n)))return 'Hired';
    const slots=sp.pair?2:1;
    if(usedSlots+slots>2)return usedSlots>=2?'Max 2 hired':'Needs 2 slots';
    if(isEB){
      if(curLeg)return 'Legend hired';
      if(sp.kind==='leg'&&curVet)return 'Can’t mix w/ Vet';
    }
    if(sp.needFav&&curFavs.size&&!curFavs.has(sp.needFav))return `Conflicts (${[...curFavs][0].replace('Favoured of ','')})`;
    if(tLgs.length>1&&cur.length&&!curLgs.some(l=>starTeamLeagues(sp,t).includes(l)))return 'League conflict';
    return '';
  };
  const card=sp=>{
    const why=blockWhy(sp);
    const ebTag=isEB?(sp.kind==='leg'?`<span class="pill gold">Legend +${tier.leg}k SG</span>`:`<span class="pill">Veteran +${tier.vet}k SG</span>`):'';
    const pairTag=sp.pair?'<span class="pill">Pair · 2 players</span>':'';
    const favTag=sp.needFav?`<span class="pill">${esc(sp.needFav)}</span>`:'';
    const swTag=starHasSW(sp)?'<span class="pill">Secret Weapon</span>':'';
    return `<div class="sp-card${why?' dis':''}" data-sp-kind="${esc(sp.kind||'all')}"><div class="sp-top"><div class="sp-title"><b>${esc(sp.n)}</b>${ebTag}${pairTag}${favTag}${swTag}</div><div class="sp-act"><span class="sp-cost">${sp.c}k</span><button type="button" class="btn sm${why?'':' pri'}" data-sp-add="${esc(sp.n)}"${why?' disabled':''}>${why?esc(why):'Add'}</button></div></div>${starProfsHtml(sp)}</div>`;
  };
  const body=`<p class="tiny mute" style="margin:0 0 10px">${esc(summary)}</p>
  <div class="sp-bar"><input id="spSearch" type="search" autocomplete="off" placeholder="Filter by name, skill or special rule…">${isEB?'<div class="sp-tabs" role="group" aria-label="Filter Star Players"><button type="button" class="sp-tab" data-spf="all" aria-pressed="true">All</button><button type="button" class="sp-tab" data-spf="vet" aria-pressed="false">Veterans</button><button type="button" class="sp-tab" data-spf="leg" aria-pressed="false">Legends</button></div>':''}</div>
  <div class="sp-list" id="spList"></div>
  ${ls.banned.length?`<details class="sp-banned"><summary>Banned in ${esc(r.R.short)} (${ls.banned.length})</summary><div class="sp-banned-list">${ls.banned.map(sp=>`<div class="sp-banned-row"><span><b>${esc(sp.n)}</b>${sp.needFav?` · ${esc(sp.needFav)}`:''}</span><span>${sp.c}k · Banned</span></div>`).join('')}</div></details>`:''}
  ${isCU?`<details class="sp-custom"><summary>Add a custom / house-ruled Star Player…</summary><div class="fields" style="margin-top:8px">${fld('Name','spCustomName','','maxlength="60" placeholder="Custom Star Player"')}${fld('Cost (k)','spCustomCost','150','type="number" min="5" max="1000" step="5"')}</div><div style="margin-top:8px"><button type="button" class="btn sm" id="spCustomAdd">Add custom Star Player</button></div></details>`:''}`;
  openDlg(`Add Star Player — ${t.n}`,body,{submit:'',wide:true,top:true});
  let filt='all';
  const draw=()=>{
    const q=String($('#spSearch')?.value||'').trim().toLowerCase();
    const list=ls.legal.filter(sp=>{
      if(isEB&&filt!=='all'&&sp.kind!==filt)return false;
      if(!q)return true;
      const hay=[sp.n,sp.sr,sp.sk||'',sp.needFav||'',...(sp.pair?sp.pair.flatMap(x=>[x.n,x.sk]):[])].join(' ').toLowerCase();
      return hay.includes(q);
    });
    const box=$('#spList');if(!box)return;
    if(!list.length){box.innerHTML='<p class="mute small" style="margin:8px 0">No matching legal Star Players.</p>';return}
    if(isEB&&filt==='all'){
      const vets=list.filter(x=>x.kind!=='leg'),legs=list.filter(x=>x.kind==='leg');
      box.innerHTML=(vets.length?`<div class="sp-group-h">Veterans (+${tier.vet}k Skill Gold · up to 2)</div>${vets.map(card).join('')}`:'')+(legs.length?`<div class="sp-group-h">Legends (+${tier.leg}k Skill Gold · max 1, no Veterans)</div>${legs.map(card).join('')}`:'');
    } else {
      box.innerHTML=list.map(card).join('');
    }
    if(typeof skillPass==='function')skillPass(box);
  };
  draw();
  $('#spSearch')?.addEventListener('input',draw);
  dform.querySelectorAll('[data-spf]').forEach(b=>b.addEventListener('click',()=>{
    filt=b.dataset.spf;
    dform.querySelectorAll('[data-spf]').forEach(x=>x.setAttribute('aria-pressed',x===b?'true':'false'));
    draw();
  }));
  $('#spList')?.addEventListener('click',e=>{
    const b=e.target.closest('[data-sp-add]');if(!b||b.disabled)return;
    const sp=ls.legal.find(x=>x.n===b.dataset.spAdd);if(!sp)return;
    listEdit(id,d=>{d.stars=[...(d.stars||[]),{name:sp.n,cost:sp.c,kind:sp.kind||'vet'}]},true);
    closeDlg();toast(`Added ${sp.n} (${sp.c}k).`);
  });
  $('#spCustomAdd')?.addEventListener('click',()=>{
    const nm=String(dform.spCustomName?.value||'').trim(),c=Math.min(1000,Math.max(5,Math.round(num(dform.spCustomCost?.value)/5)*5));
    if(!nm){dmsg('<p class="err">Enter a name for the custom Star Player.</p>');return}
    listEdit(id,d=>{d.stars=[...(d.stars||[]),{name:nm,cost:c,kind:'vet'}]},true);
    closeDlg();toast(`Added ${nm} (${c}k).`);
  });
}
const LIST_ACT={
  sbMng(){sbHideMng=!sbHideMng;schedule()},
  lRace(_,el){
    const bk=el.dataset.bucket,rk=el.dataset.race;if(!bk||!rk)return;
    const opening=listOpenRace[bk]!==rk;
    if(opening)listOpenRace[bk]=rk;else delete listOpenRace[bk];
    render();
    if(opening&&window.innerWidth<=600){
      const pan=$(`.lrace-panel[data-bucket="${CSS.escape(bk)}"]`);
      if(pan)pan.scrollIntoView({block:'nearest',behavior:'smooth'});
    }
  },
  lVariant(id){variantForm(id)},
  varHelp(){openDlg('Variants',`<p>${esc(VAR_HELP)}</p>`,{submit:''})},
  newList:()=>newListForm(),
  lAdd(id,el){const L=draftOf(id);const pos=TEAMS[L.race]?.p[int0(el.dataset.i)];if(!pos)return;const used=new Set((L.players||[]).map(p=>int0(p.num)));let n=1;while(used.has(n))n++;
    listEdit(id,L=>{L.players=[...(L.players||[]),{num:n,name:'',pos:pos.n,skills:[]}]},true)},
  lRenum(id){listEdit(id,L=>{(L.players||[]).forEach((p,i)=>{p.num=i+1})},true);toast('Numbered 1 to '+(draftOf(id).players||[]).length+' in the order shown.')},
  lDel(id,el){listEdit(id,L=>{L.players=(L.players||[]).filter((_,j)=>j!==int0(el.dataset.i))},true)},
  lName(id,el){const i=int0(el.dataset.i);listEdit(id,L=>{const pl=L.players[i];if(!pl)return;pl.name=NG(L.race,pl.pos,L.players.filter((_,j)=>j!==i).map(x=>x.name))},true)},
  lNameAll(id){listEdit(id,L=>{const ps=L.players||[],all=!ps.some(p=>!String(p.name||'').trim()),used=all?[]:ps.map(p=>p.name);for(const pl of ps)if(all||!String(pl.name||'').trim()){pl.name=NG(L.race,pl.pos,used);used.push(pl.name)}},true);toast('Names rolled.')},
  lStar(id){starPickerDlg(id)},
  lStarDel(id,el){listEdit(id,L=>{L.stars=(L.stars||[]).filter((_,j)=>j!==int0(el.dataset.i))},true)},
  lStaff(id,el){
    const L=draftOf(id),k=el.dataset.k,d=el.dataset.d==='1'?1:el.dataset.d==='-1'?-1:0;
    if(!L||!d)return;
    const r=checkList(L),t=r.t,mx=listStaffMax(r.R,k);if(!t||!r.R||!mx)return;
    const cur=int0(L[k]),nxt=cur+d;
    if(nxt<0||nxt>mx)return;
    if(d>0&&listAvailGold(L,r)<listStaffCost(t,r.R,k))return;
    listEdit(id,L=>{L[k]=nxt},true);
  },
  lInd(id,el){
    const L=draftOf(id),k=el.dataset.k,d=el.dataset.d==='1'?1:el.dataset.d==='-1'?-1:0;
    if(!L||!d)return;
    const r=checkList(L),t=r.t,ind=IND[k];if(!t||!r.R||!ind||!r.R.ind.includes(k))return;
    const okT=!ind.ok||ind.ok(t),mx=indMax(ind,t),cur=int0((L.ind||{})[k]),nxt=cur+d;
    if(nxt<0||nxt>mx)return;
    if(d>0&&(!okT||listAvailGold(L,r)<ind.c(t)))return;
    listEdit(id,L=>{L.ind={...(L.ind||{}),[k]:nxt}},true);
  },
  lPrint(id){const L=draftOf(id);return offerSheet(L.name||'team',listSheetData(L),listText(L))},
  async lCopy(id){const txt=listText(draftOf(id));try{await navigator.clipboard.writeText(txt);toast('Team list copied.')}catch{openDlg('Team list',`<textarea readonly style="min-height:300px">${esc(txt)}</textarea>`,{submit:''})}},
  async lDup(id){const L=draftOf(id);const nid=uid(),meName=memberOf(S.me.id)?.name||'';try{await put('lists',nid,{...JSON.parse(JSON.stringify(L)),name:(L.name||'Team')+' (copy)',coach:meName||(L.ownerId===S.me.id?L.coach||'':''),group:nid,vname:'',pickedAt:0,ownerId:S.me.id||'',createdAt:Date.now(),updatedAt:Date.now()});location.hash='#list-'+nid;toast('List duplicated.')}catch(e){fail(e)}},
  async lDelList(id){const L=draftOf(id),other=variantsOf({...L,id}).filter(x=>x.id!==id);
    if(!await confirmDlg(other.length?'Delete variant':'Delete team list',other.length?`Delete the “${vLabel({...L,id})}” variant of ${L.name||'this team'}? The other ${other.length===1?'variant stays':other.length+' variants stay'}. This can't be undone.`:'Delete “'+(L.name||'Untitled')+'”? This can\'t be undone.','Delete'))return;
    try{clearTimeout(saveTimers[id]);dirty[id]=false;await del('lists',id);delete drafts[id];closeDlg();if(other.length){navReplace=true;location.hash='#list-'+leadOf(other).id;toast('Variant deleted.')}else{location.hash='#lists';toast('List deleted.')}}catch(e){closeDlg();fail(e)}},
  teamPrint(id){return offerSheet(T(id).name,teamSheetData(id),teamText(id))},
};

