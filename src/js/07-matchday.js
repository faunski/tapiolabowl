/* ---------- match day: pre-game, live match, post-game ---------- */
const M=id=>S.data.matches.get(id);
const isLfx=m=>m?.kind==='lists';
const MA=id=>S.data.matches.get(id)||S.lfx.get(id);
const canAnyMatch=m=>isLfx(m)?canLfx(m):canMatch(m);
const isAnyLive=id=>{const m=MA(id);return isLfx(m)?lfxLive(m):mPhase(m)==='live'};
function mSide(m,s){
  if(isLfx(m)){const x=lfxSide(m,s==='h'?'home':'away');return {lfx:true,id:x.id,L:x.L,name:x.name,race:x.race,rk:x.rk,coach:x.coach,href:x.L?'#list-'+x.id:'',col:x.L?listCols(x.L)[0]:(RACE_EMBLEM[x.rk]?.[0]||'#c8962e'),crest:sz=>raceEmblem(x.rk,sz)}}
  const tid=tidOf(m,s),t=T(tid);return {lfx:false,id:tid,t,name:tname(tid),race:t?.race||'',rk:t?.raceKey||'',coach:t?.coach||'',href:'#team-'+tid,col:col(t?.c1,s==='h'?'#1b5a35':'#4a5b52'),crest:sz=>crest(t,sz)};
}
const mSideName=(m,s)=>mSide(m,s).name;
function lfxRosterEntries(m,s){
  const x=lfxSide(m,s==='h'?'home':'away'),L=x.L;if(!L)return [];
  const rt=TEAMS[L.race],capIdx=listCaptainIdx(L),out=[];
  (L.players||[]).forEach((p,i)=>{
    const pos=rt?.p.find(z=>z.n===p.pos)||null,numVal=p.num||i+1,nm=String(p.name||'').trim(),isCap=i===capIdx;
    const pid=`#${numVal} ${nm||p.pos||'Player'}`;
    const rawSk=pos?.sk||'',skBase=isCap&&!rawSk.split(',').map(normSk).includes('pro')?(rawSk?rawSk+', Pro':'Pro'):rawSk;
    out.push({pid,num:numVal,name:nm||p.pos||'Player',pos:p.pos||'',ma:pos?.ma??'–',st:pos?.st??'–',ag:pos?.ag??null,pa:pos?.pa??null,av:pos?.av??'–',skBase,skExtra:(p.skills||[]).filter(Boolean).map(sk=>[String(sk).trim(),pos?skAccess(pos,sk):'P']),star:false,captain:isCap});
  });
  for(const st of (L.stars||[])){
    if(!st||!st.name)continue;
    const sp=starInfo(st.name);
    if(sp&&sp.pair){
      for(const sub of sp.pair)out.push({pid:sub.n,num:'★',name:sub.n,pos:'Star Player',ma:sub.ma,st:sub.st,ag:sub.ag,pa:sub.pa,av:sub.av,skBase:sub.sk||'',skExtra:[],star:true});
    }else if(sp){
      out.push({pid:sp.n,num:'★',name:sp.n,pos:'Star Player',ma:sp.ma,st:sp.st,ag:sp.ag,pa:sp.pa,av:sp.av,skBase:sp.sk||'',skExtra:[],star:true});
    }else{
      out.push({pid:st.name,num:'★',name:st.name,pos:'Star Player',ma:'–',st:'–',ag:null,pa:null,av:'–',skBase:'',skExtra:[],star:true});
    }
  }
  return out;
}
function liveStatPills(st){
  if(!st)return '';
  const bits=[];
  if(st.td)bits.push(`<span class="pill grn">${st.td} TD</span>`);
  if(st.cas)bits.push(`<span class="pill gold">${st.cas} CAS</span>`);
  if(st.cp)bits.push(`<span class="pill">${st.cp} CP</span>`);
  if(st.int)bits.push(`<span class="pill">${st.int} INT</span>`);
  return bits.length?' '+bits.join(' '):'';
}
function lfxPlRow(p,extra=null){
  const dead=!!extra?.dead,out=!dead&&!!extra?.out,sent=!!extra?.sent,off=dead||out||sent;
  const sk=skCell(p.skBase,(p.skExtra||[]).map(x=>Array.isArray(x)?x:[String(x).trim(),'P']));
  return `<div class="plr${off?' off':''}" data-pid="${esc(p.pid)}"><span class="pln">${esc(p.num)}</span><span class="plm"><b>${esc(p.name)}</b><span class="plp">${esc(p.pos)}${p.captain?' <span class="pill gold cap-pill">★ Captain</span>':''}${p.star?' <span class="pill gold">Star</span>':''}${liveStatPills(extra?.st)}${dead?' <span class="pill red">Dead</span>':out?' <span class="pill red">Injured</span>':''}${sent?' <span class="pill red">Sent off</span>':''}</span></span><span class="plst">${[['MA',p.ma],['ST',p.st],['AG',p.ag!=null?tgt(p.ag):'–'],['PA',p.pa!=null?tgt(p.pa):'–'],['AV',p.av!=='–'?p.av+'+':'–']].map(([k,v])=>`<span><i>${k}</i>${v}</span>`).join('')}</span>${sk?`<span class="plsk">${sk}</span>`:''}</div>`;
}
async function patch(colName,id,obj){if(!S.db)throw {code:'unavailable'};await withRetry(()=>S.db.doc(colName+'/'+id).update(obj))}
// The production adapter checks the match on the server before writing.
// Roll slots are independent so the two coaches can roll at the same time.
async function patchMatch(m,delta,events=[]){
  const path='matches/'+m.id;
  if(!S.db.writeChecked){
    for(const ev of events)await put(path+'/events',ev.id,strip(ev));
    return patch('matches',m.id,delta);
  }
  const check=current=>{
    if(!current)bad('This match was deleted.');
    const conflict=()=>bad('Another coach updated the match. Check the latest state before trying again.');
    for(const k of ['home','away','kind','status','phase','archived'])
      if(!sameRecord(current[k],m[k]))conflict();
    if(!!current.post?.done!==!!m.post?.done)conflict();
    if(delta.live&&!sameRecord(current.live,m.live))conflict();
    // A D6 result identifies a player only in the nomination order the coach saw.
    // The other team's nominations and roll are independent.
    for(const side of ['h','a']){
      const key='nom'+side.toUpperCase();
      if(delta.mvpRoll?.[side]||delta.postState?.[key]){
        if(!sameRecord(current.postState?.[key],m.postState?.[key])||
           !sameRecord(current.mvpRoll?.[side],m.mvpRoll?.[side])||
           !sameRecord(current.postState?.conc,m.postState?.conc))conflict();
      }
    }
    for(const group of ['pre','postRolls']){
      for(const field of Object.keys(delta[group]||{})){
        if(group==='pre'&&field==='at')continue;
        if(!sameRecord(current[group]?.[field],m[group]?.[field]))conflict();
      }
    }
  };
  const writes=events.map(ev=>[path+'/events/'+ev.id,strip(ev)]);
  await S.db.writeChecked(path,check,delta,writes,true);
}
const roll=n=>1+Math.floor(Math.random()*n);
const sideOf=(m,tid)=>tid===m.home?'h':'a';
const tidOf=(m,s)=>s==='h'?m.home:m.away;
const other=s=>s==='h'?'a':'h';
/* events of the match being viewed (one subscription at a time) */
const EV={mid:null,unsub:null,list:new Map(),ready:false,failed:false};
/* Match-day phase, shared by everyone looking at the match: 'pre' → 'live' (kick-off pressed) → 'post' (End match pressed) → 'done' (post-game saved).
   Pages follow it, so nobody can keep logging the game after someone has moved on to the post-game. */
const mPhase=m=>!m?'':m.status==='played'?'done':m.phase==='post'?'post':(m.live&&m.live.on)?'live':'pre';
let seenMatchId='',seenMatchPhase='';
const preStartSent=new Set();
function ensurePreStarted(m){
  if(!m||m.status==='played'||m.phase||!canMatch(m)||preStartSent.has(m.id))return;
  preStartSent.add(m.id);
  const h=sideInfo(m,'h'),a=sideInfo(m,'a'),p=m.pre||{};
  patchMatch(m,{phase:'pre',pre:{d3H:int0(p.d3H),d3A:int0(p.d3A),ffH:int0(p.ffH),ffA:int0(p.ffA),weather:p.weather||'',wxRoll:p.wxRoll||'',wxLock:p.wxLock||null,useSt:p.useSt!=null?!!p.useSt:!!(p.stadium||p.stLock),stadium:p.stadium||'',stRoll:p.stRoll||'',stLock:p.stLock||null,useObj:p.useObj!=null?!!p.useObj:!!(p.objH?.name||p.objA?.name||p.objHLock||p.objALock),objH:p.objH||null,objA:p.objA||null,objHLock:p.objHLock||null,objALock:p.objALock||null,d3HLock:p.d3HLock||null,d3ALock:p.d3ALock||null,plH:h?h.avail.map(x=>x.id):[],plA:a?a.avail.map(x=>x.id):[],jmH:h?h.jm:0,jmA:a?a.jm:0,startedAt:p.startedAt||Date.now(),at:Date.now()}}).catch(()=>{preStartSent.delete(m.id)});
}
function phaseRedirect(r){
  if(r.v!=='pre'&&preStartSent.size)preStartSent.clear();
  if(r.v!=='match'){seenMatchId='';seenMatchPhase=''}
  if(!['match','pre','live','post'].includes(r.v))return false;const m=M(r.id);if(!m)return false;const ph=mPhase(m);let to='',msg='';
  if(r.v==='match'&&m.status!=='played'){
    const curPh=m.phase==='post'?'post':(m.live&&m.live.on)?'live':m.phase==='pre'?'pre':'';
    if(seenMatchId!==m.id){seenMatchId=m.id;seenMatchPhase=curPh}
    else if(curPh&&curPh!==seenMatchPhase){
      seenMatchPhase=curPh;
      if(curPh==='pre'){to='#pre-';msg='Pre-game has started.'}
      else if(curPh==='live'){to='#live-';msg='The game has kicked off.'}
      else if(curPh==='post'){to='#post-';msg='The game has ended. On to the post-game sequence.'}
    }else if(!curPh)seenMatchPhase='';
  }
  else if(r.v==='pre'&&ph==='live'){to='#live-';msg='The game has kicked off.'}
  else if(r.v==='pre'&&ph==='post'){to='#post-';msg='The game is over: on to the post-game.'}
  else if(r.v==='live'&&ph==='post'){to='#post-';msg='The game has ended. On to the post-game sequence.'}
  else if(r.v==='post'&&ph==='live'){to='#live-';msg='The game is still being played.'}
  if(!to)return false;delete postDraft[m.id];navReplace=true;location.replace(location.pathname+location.search+to+m.id);if(phaseRedirect.last!==msg+m.id){phaseRedirect.last=msg+m.id;toast(msg)}return true;
}
function syncEvSub(){
  const r=route(),mid=S.db&&['live','post','match','pre','lfx'].includes(r.v)?r.id:null;
  if(EV.mid===mid)return;
  if(EV.unsub){try{EV.unsub()}catch{}}EV.unsub=null;EV.list=new Map();EV.ready=false;EV.failed=false;EV.mid=mid;
  if(!mid)return;
  EV.unsub=S.db.collection('matches/'+mid+'/events').onSnapshot(snap=>{
    if(EV.mid!==mid)return;
    const m=new Map();
    for(const d of snap.docs){const v=d.data();if(v)m.set(d.id,{...v,id:d.id})}
    EV.list=m;EV.ready=true;EV.failed=false;ver++;schedule();
  },err=>{
    if(EV.mid!==mid)return;
    console.error('events',err);EV.ready=false;EV.failed=true;schedule();
  });
}
const evList=()=>[...EV.list.values()].sort((a,b)=>num(a.at)-num(b.at)||String(a.id).localeCompare(String(b.id)));
function evTotals(list){
  const o={hs:0,as:0,hcas:0,acas:0,hfoul:0,afoul:0,hsent:0,asent:0,hsurf:0,asurf:0,hpray:0,apray:0};
  for(const e of list){
    const s=e.team==='a'?'a':'h';
    if(e.t==='td')o[s==='h'?'hs':'as']++;
    else if(e.t==='cas')o[s+'cas']++;
    else if(e.t==='foul'){o[s+'foul']++;if(e.sent)o[s+'sent']++}
    else if(e.t==='sent')o[s+'sent']++;
    else if(e.t==='surf')o[s+'surf']++;
    else if(e.t==='prayer')o[s+'pray']++;
  }
  return o;
}
function nextTurnPatch(L){
  const s=L?.active;if(!s)return null;const o=other(s),k='turn'+o.toUpperCase(),ks='turn'+s.toUpperCase();
  return int0(L[k])<8?{active:o,[k]:int0(L[k])+1}:int0(L[ks])<8?{active:s,[ks]:int0(L[ks])+1}:{active:''};
}
const pAt=x=>num(x.post?.at)||num(x.updatedAt);   // when a match result was recorded
const advMid=p=>derive().allPlayed.filter(x=>!x.archived&&(x.home===p.teamId||x.away===p.teamId)).sort((a,b)=>pAt(a)-pAt(b)).pop()?.id||'';   // the game an advancement comes after
function jmSkills(jp){const sk=String(jp.sk||'');return /loner/i.test(sk)?sk:(sk?sk+', ':'')+'Loner (4+)'}
async function addJourneymen(mid,s){   // free journeymen for one game, to reach 11 available players
  const m=M(mid),X=sideInfo(m,s);if(!X)return;
  if(!teamLocked(X.t))return toast('Journeymen can only be added once the league has started (or this team is locked for friendlies).');
  if(!X.jm)return toast('This team already has 11 players available.');
  const selPos=$(`#pre-jp-${s}`)?.value||'',jp=(selPos&&X.jps?.find(p=>p.n===selPos))||X.jp;
  if(!jp)return toast("This roster has no lineman position to take journeymen from. Add players by hand on the team page.");
  const taken=roster(X.tid).map(p=>p.name),nums=new Set(roster(X.tid).filter(pTakesSlot).map(p=>int0(p.num))),ids=[];
  for(let i=0;i<X.jm;i++){let n=1;while(nums.has(n)&&n<99)n++;nums.add(n);const name=NG(X.t.raceKey||X.t.race||'',jp.n,taken);taken.push(name);const id=uid();ids.push(id);
    await put('players',id,{teamId:X.tid,num:n,name,posKey:jp.n,pos:jp.n,ma:jp.ma,st:jp.st,ag:jp.ag,pa:jp.pa??null,av:jp.av,cost:jp.cost,skills:jmSkills(jp),pri:jp.pri||'',sec:jp.sec||'',status:'active',adv:[],sppAdj:0,paid:0,journeyman:true,jmMatch:mid,notes:'',createdAt:Date.now(),updatedAt:Date.now()})}
  const P=preOf(m),k='pl'+s.toUpperCase();
  await prePatch(mid,{[k]:[...new Set([...(P[k]||[]),...ids])]});
  logEv(`${tname(X.tid)}: ${ids.length} journeym${ids.length===1?'an':'en'} (${jp.n}) for ${tname(m.home)} v ${tname(m.away)}`,'#pre-'+mid);toast(`${ids.length} journeym${ids.length===1?'an':'en'} added for this game.`);
}
function permanentHire(p){
  const cost=pValue(p),def=TEAMS[T(p.teamId)?.raceKey]?.p.find(x=>x.n===p.posKey),at=Date.now();
  const skills=def&&!/loner/i.test(def.sk||'')?String(p.skills||'').split(',').map(x=>x.trim()).filter(x=>x&&!/^loner/i.test(x)).join(', '):p.skills;
  const player={...strip(p),journeyman:false,skills:skills||'',paid:cost,updatedAt:at};
  delete player.jmMatch;
  const payment={teamId:p.teamId,amount:-cost,note:`Hired journeyman ${p.name} permanently`,date:today(),at};
  return {player,payment};
}
function logHire(p){
  logEv(`${tname(p.teamId)}: hired journeyman ${p.name} for ${fmtK(pValue(p))}`,'#player-'+p.id);
}
async function hireJourneyman(pid){
  const p0=P(pid);if(!p0?.journeyman)return;
  if(!teamLocked(T(p0.teamId)))await waitPreFlush(p0.teamId);
  const p=P(pid);if(!p?.journeyman)return;
  const team=T(p.teamId),RT=TEAMS[team?.raceKey],def=RT?.p.find(x=>x.n===p.posKey),money=teamMoney(team),cost=pValue(p);
  const perm=roster(p.teamId).filter(x=>x.id!==pid&&pTakesSlot(x)&&!x.journeyman);
  if(perm.length>=cfg().rosterMax)return toast(`${team?.name||'This team'} already has the maximum ${cfg().rosterMax} players.`);
  if(def&&perm.filter(x=>x.posKey===def.n).length>=def.max)return toast(`${team?.name||'This team'} already has the maximum ${def.max} ${def.n} players.`);
  if(cost>money.treasury)return toast(`Hiring ${p.name} costs ${fmtK(cost)}, more than the treasury has.`);
  if(!teamLocked(team)&&money.tv>teamBuildCap(team))return toast(`During team building a team's value can't go above ${fmtK(teamBuildCap(team))}.`);
  const {player,payment}=permanentHire(p),lid=uid();
  if(S.db.writeChecked){
    await S.db.writeChecked('players/'+pid,current=>{
      if(!sameRecord(strip(p),current))bad('This journeyman has changed. Check the roster before hiring.');
    },player,[['ledger/'+lid,payment]]);
  }else{
    await put('players',pid,player);
    await put('ledger',lid,payment);
  }
  S.data.players.set(pid,{...player,id:pid});
  S.data.ledger.set(lid,{...payment,id:lid});ver++;schedule();
  logHire(p);toast(`${p.name} is now a permanent player.`);
}
function journeyPositions(t){const RT=TEAMS[t?.raceKey];return RT?RT.p.filter(p=>p.max>=11):[]}
function sideInfo(m,s){
  const tid=tidOf(m,s),t=T(tid);if(!t)return null;
  const $m=teamMoney(t),act=roster(tid).filter(pActive),avail=act.filter(p=>!pst(p.id).mng);
  const RT=TEAMS[t.raceKey],lowCost=hasRule(RT,'Low Cost Linemen');
  const jps=journeyPositions(t),jp=jps[0]||null,jm=Math.max(0,11-avail.length),jmCost=lowCost?0:(jp?jp.cost:0);
  return {tid,t,$m,avail,act,jm,jp,jps,lowCost,ctv:$m.ctv+jm*jmCost,df:int0(t.fans)||1};
}
function preState(m){
  const h=sideInfo(m,'h'),a=sideInfo(m,'a');if(!h||!a)return null;
  const ind=(tid,src)=>(T(tid).inducements||[]).filter(x=>x.mid===m.id).reduce((s,x)=>{
    const tot=num(x.cost)*(int0(x.qty)||1);
    if(src==='petty')return s+(x.pettyCost!=null?num(x.pettyCost):(x.src==='petty'?tot:0));
    if(src==='treasury')return s+(x.trCost!=null?num(x.trCost):(x.src==='treasury'?tot:0));
    return s;
  },0);
  let fav=null,dog=null;if(h.ctv>a.ctv){fav='h';dog='a'}else if(a.ctv>h.ctv){fav='a';dog='h'}
  const info={h,a,fav,dog,diff:Math.abs(h.ctv-a.ctv)};
  if(fav){const F=info[fav],Dg=info[dog];info.favSpent=ind(F.tid,'treasury');info.petty=info.diff+info.favSpent;info.pettySpent=ind(Dg.tid,'petty');info.dogTreasury=ind(Dg.tid,'treasury')}
  return info;
}
/* pre-game: live-synced via m.pre in Firestore so all viewers see rolls and rosters immediately */
const preUi={};
function preOf(m){
  const p=m.pre||{},h=sideInfo(m,'h'),a=sideInfo(m,'a'),u=preUi[m.id]||(preUi[m.id]={});
  const useSt=p.useSt!=null?!!p.useSt:!!(p.stadium||p.stLock);
  const useObj=p.useObj!=null?!!p.useObj:!!(p.objH?.name||p.objA?.name||p.objHLock||p.objALock);
  return {d3H:p.d3H||'',d3A:p.d3A||'',weather:p.weather||'',wxRoll:p.wxRoll||'',wxLock:p.wxLock||null,useSt,stadium:p.stadium||'',stRoll:p.stRoll||'',stLock:p.stLock||null,useObj,objH:p.objH||null,objA:p.objA||null,objHLock:p.objHLock||null,objALock:p.objALock||null,d3HLock:p.d3HLock||null,d3ALock:p.d3ALock||null,wxOther:!!u.wxOther,plH:h?h.avail.map(x=>x.id):[],plA:a?a.avail.map(x=>x.id):[]};
}
function prePatch(id,fields){
  const m=M(id);if(!m||!['pre','live'].includes(mPhase(m)))return Promise.resolve();
  const h=sideInfo(m,'h'),a=sideInfo(m,'a'),delta={...fields,at:Date.now()};
  if('d3H' in fields){delta.d3H=int0(fields.d3H);delta.ffH=delta.d3H&&h?delta.d3H+h.df:0}
  if('d3A' in fields){delta.d3A=int0(fields.d3A);delta.ffA=delta.d3A&&a?delta.d3A+a.df:0}
  if(!m.pre?.startedAt)delta.startedAt=Date.now();
  const ph=mPhase(m);
  if(!S.db.writeChecked){
    S.data.matches.set(id,{...m,phase:ph,pre:{...(m.pre||{}),...delta}});ver++;schedule();
  }
  return patchMatch(m,{phase:ph,pre:delta});
}
const whoName=()=>memberOf(S.me.id)?.name||(S.me.owner?'Commissioner':'');
function plRow(p,extra=null){   // one read-only player row in the collapsible pre-game / live roster
  const st=pStats(p),mng=pst(p.id).mng,dead=!!extra?.dead,out=!dead&&!!extra?.out,sent=!!extra?.sent,off=mng||dead||out||sent,cap=isTeamCaptain(p);
  const advSk=(p.adv||[]).filter(a=>!STAT_VT.has(a.vt)&&a.skill).map(a=>[a.skill.trim(),advKind(p,a)]);
  const hasPro=(String(p.skills||'').split(',').map(normSk).includes('pro'))||advSk.some(([sk])=>normSk(sk)==='pro');
  const capBase=cap&&!hasPro?(p.skills?p.skills+', Pro':'Pro'):p.skills;
  const sk=skCell(capBase,advSk);
  return `<div class="plr${off?' off':''}" data-pid="${esc(p.id)}"><span class="pln">${esc(p.num??'')}</span><span class="plm"><b>${esc(p.name||'Unnamed')}</b><span class="plp">${esc(p.pos||'')}${cap?' <span class="pill gold cap-pill">★ Captain</span>':''}${liveStatPills(extra?.st)}${mng?' <span class="pill red">MNG</span>':''}${dead?' <span class="pill red">Dead</span>':out?' <span class="pill red">Injured</span>':''}${sent?' <span class="pill red">Sent off</span>':''}${p.journeyman?' <span class="pill gold">Journeyman</span>':''}</span></span><span class="plst">${[['MA',st.ma],['ST',st.st],['AG',tgt(st.ag)],['PA',tgt(st.pa)],['AV',st.av+'+']].map(([k,v])=>`<span><i>${k}</i>${v}</span>`).join('')}</span>${sk?`<span class="plsk">${sk}</span>`:''}</div>`;
}
function flowBar(m,ph,score,right=''){   // phones & portrait tablets (CSS): replaces the site header on the pre-game, live and post-game pages
  const lfx=isLfx(m),st=['pre','live','post'],i=st.indexOf(ph);
  const nm=s=>{const X=mSide(m,s);return `<span class="fbn">${X.crest(22)}<b>${esc(X.name)}</b></span>`};
  const backHref=lfx?'#fixtures':'#match-'+esc(m.id);
  const steps=lfx?'<li class="on" aria-current="step">Live</li>':['Pre-game','Live','Post-game'].map((l,j)=>`<li class="${j<i?'done':j===i?'on':''}"${j===i?' aria-current="step"':''}>${l}</li>`).join('');
  return `<div class="fbar"><a class="fbk" href="${backHref}" aria-label="${lfx?'Back to matches':'Back to the match page'}"><svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M12.5 4 6.5 10l6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
  <div class="fbm"><ol class="fsteps">${steps}</ol>
  <div class="fbt">${nm('h')}<span class="fsc">${score||'v'}</span>${nm('a')}</div></div>${right?`<div class="fbacts">${right}</div>`:''}</div>`;
}
function vPre(id){
  const m=M(id);if(!m)return `<div class="empty">This match doesn't exist. <a class="btn sm" href="#fixtures">Back to fixtures</a></div>`;
  const I=preState(m);if(!I)return `<div class="empty">Both teams need to exist for the pre-game sequence.</div>`;
  const due=mPhase(m)==='pre'?emDueTeams(m):[];
  if(due.length)return `<p><a href="#match-${esc(id)}" class="btn sm back">← Match</a></p><h2>Pre-game</h2><p class="note warn">Before this game can start, ${due.map(tid=>`<a href="#team-${esc(tid)}">${esc(tname(tid))}</a>`).join(' and ')} must roll Expensive Mistakes for the last game.</p>${due.map(emDueCard).join('')}`;
  ensurePreStarted(m);
  const ed=canMatch(m)&&mPhase(m)==='pre',P=preOf(m),adm=adminUI(),u=preUi[m.id]||(preUi[m.id]={});
  const wxLk=P.wxLock,wxLocked=!!wxLk&&!adm,wxDis=(!ed||wxLocked)?' disabled':'';
  const stLk=P.stLock,stLocked=!!stLk&&!adm,stDis=(!ed||stLocked)?' disabled':'';
  const stTogDis=(!ed||(!!stLk&&!adm))?' disabled':'';
  const objTogDis=(!ed||((!!P.objHLock||!!P.objALock)&&!adm))?' disabled':'';
  const card=s=>{const X=I[s],S_=s.toUpperCase(),d3=int0(P['d3'+S_]),ff=d3?d3+X.df:null;
    const lk=P['d3'+S_+'Lock'],d3Locked=!!lk,d3Dis=(!ed||d3Locked)?' disabled':'';
    const role=I.fav===s?'fav':I.dog===s?'dog':'eq';
    const indL=matchInds(X.t,m.id);
    const mngN=X.act.length-X.avail.length,jmHave=X.avail.filter(p=>p.journeyman).length;
    const jmRow=X.jm?`<div class="plr jm-need"><span class="pln">+${X.jm}</span><span class="plm"><b>${X.jm} Journeym${X.jm===1?'an':'en'} required</b><span class="plp">${X.jp?`${esc(X.jps.map(p=>p.n).join(' / '))} · free for this game · Loner (4+)`:'Add players to reach 11 fit'}</span></span></div>`:'';
    const needCap=hasCaptainRule(X.t.raceKey)&&!teamCaptainId(X.t)&&canTeam(X.tid)&&ed;
    const xLk=teamLocked(X.t);
    const jpSel=ed&&X.jps?.length>1&&xLk?`<select id="pre-jp-${s}" aria-label="Journeyman position" style="width:auto">${X.jps.map(p=>`<option value="${esc(p.n)}">${esc(p.n)}</option>`).join('')}</select>`:'';
    return `<section class="card"><div class="row between"><h3>${tl(X.tid,28)}</h3><span class="pill">${s==='h'?'Home':'Away'}</span></div>
    <div class="hero" style="margin-top:12px;grid-template-columns:repeat(auto-fit,minmax(min(100%,120px),1fr))"><div class="tile"><div class="v">${fmtK(X.ctv)}</div><div class="k">Current team value${X.jm&&!X.lowCost?' incl. journeymen':''}</div></div><div class="tile"><div class="v">${X.avail.length}</div><div class="k">Players available</div></div><div class="tile"><div class="v">${fmtK(X.$m.treasury)}</div><div class="k">${COIN}Treasury</div></div></div>
    ${needCap?`<div style="margin-top:12px">${captainBar(X.t,X.act)}</div>`:''}
    ${X.jm?`<div class="note small row between" style="margin-top:12px"><span>Needs <b>${X.jm} journeym${X.jm===1?'an':'en'}</b> to reach 11 players${X.jp?` (${esc(X.jps.map(p=>p.n).join(' or '))}, free for this game, with Loner (4+))`:''}. ${xLk?(X.lowCost?'Low Cost Linemen add 0k to CTV.':'They count towards current team value.'):'Journeymen can only be added once the league has started (or this team is locked for friendlies).'}</span>${ed&&X.jp&&xLk?`<span class="row" style="gap:6px">${jpSel}<button class="btn sm pri" data-act="addJourney" data-id="${esc(id)}" data-k="${s}">Add ${X.jm} journeym${X.jm===1?'an':'en'}</button></span>`:''}</div>`:''}
    <div class="row between" style="margin:16px 0 6px"><h4 style="margin:0">Fans</h4>${ed&&!d3?'<span class="pill gold">Roll before kick-off</span>':''}</div>
    <div class="row">${ed?`<span class="small">Dedicated fans <b>${X.df}</b> + D3</span><select id="pre-d3${s}" data-pre="d3${S_}" style="width:auto"${d3Dis} aria-label="D3 result"><option value="">D3…</option>${[1,2,3].map(v=>`<option${d3===v?' selected':''}>${v}</option>`).join('')}</select>${!d3Locked?`<button class="btn sm" data-act="preRoll" data-id="${esc(id)}" data-k="d3${S_}">Roll D3</button>`:''}<span class="small">Fan factor: <b>${ff??'—'}</b></span>${adm&&lk?`<button class="btn sm ghost" data-act="preReset" data-id="${esc(id)}" data-k="d3${S_}" title="Admins only: clear this roll">Reset</button>`:''}`:`<span class="small">Dedicated fans <b>${X.df}</b> · D3: <span class="ro-val">${d3||'Waiting…'}</span> · Fan factor: <b>${ff??'—'}</b></span>`}</div>
    <h4 style="margin:16px 0 6px">Inducements</h4>
    <p class="small" style="margin:0 0 8px">${role==='fav'?`Favourite: may spend from the treasury first. Every gold piece spent becomes extra petty cash for ${esc(I[I.dog].t.name)}.`:role==='dog'?`Underdog: gets petty cash to buy inducements. Unspent petty cash is lost after the game.`:'Current team values are equal, so neither team may spend treasury gold on inducements.'}</p>
    ${role==='dog'?(()=>{const left=Math.max(0,I.petty-I.pettySpent),pct=I.petty?Math.round(left/I.petty*100):0,trLeft=Math.max(0,50-I.dogTreasury);
      return `<div class="petty"><div class="pt-top"><div><div class="pt-k">Petty cash left</div><div class="pt-v">${fmtK(left)}</div></div><div class="pt-tot">of <b>${fmtK(I.petty)}</b> total</div></div>
      <div class="pt-bar" role="meter" aria-valuemin="0" aria-valuemax="${I.petty}" aria-valuenow="${left}" aria-label="Petty cash left"><i style="width:${pct}%"></i></div>
      <p class="tiny" style="margin:6px 0 0">${fmtK(I.diff)} value gap + ${fmtK(I.favSpent)} the favourite spent from its treasury · ${fmtK(I.pettySpent)} spent so far</p>
      <p class="tiny mute" style="margin:4px 0 0">May also add up to 50k from its own treasury: <b>${fmtK(trLeft)}</b> of 50k left.</p></div>`})():''}
    ${role==='fav'&&I.favSpent?`<p class="tiny mute" style="margin:0 0 8px">Spent from the treasury so far: <b>${fmtK(I.favSpent)}</b> (added to the underdog's petty cash).</p>`:''}
    ${indL.length?`<table><tbody>${indL.map(x=>`<tr><td>${int0(x.qty)>1?int0(x.qty)+' × ':''}${esc(x.name)}<div class="tiny mute">${x.src==='split'?COIN+esc(indSrcLabel(x)):x.src==='petty'?'Petty cash':x.src==='treasury'?COIN+'Treasury':x.src==='free'?'Agreed, no cost':'Bought earlier'}</div></td><td class="n">${fmtK(num(x.cost)*(int0(x.qty)||1))}</td><td style="width:44px">${adm&&ed?`<button class="btn sm" data-act="delInd" data-id="${esc(X.tid)}" data-i="${esc(x.id)}" data-ref="1" aria-label="Remove">✕</button>`:''}</td></tr>`).join('')}</tbody></table>`:'<p class="mute small">No inducements.</p>'}
    ${ed&&canTeam(X.tid)?`<p style="margin:8px 0 0"><button class="btn sm" data-act="preInd" data-id="${esc(id)}" data-k="${s}">Inducements…</button></p>`:''}
    <details class="plfold" id="plfold-${s}" data-plfold="${s}"${u['plOpen'+S_]?' open':''}><summary><h4>Roster</h4><span class="plfold-sum"><span class="pill${X.jm?' red':''}">${X.avail.length}${X.jm?' / 11':''} fit</span>${mngN?`<span class="pill red">${mngN} MNG</span>`:''}${jmHave?`<span class="pill gold">${jmHave} JM</span>`:''}${X.jm?`<span class="pill gold">Needs ${X.jm} JM</span>`:''}</span></summary>
    ${X.act.length||jmRow?`<div class="plist" role="list" aria-label="Roster for ${esc(X.t.name)}">${X.act.map(p=>plRow(p)).join('')}${jmRow}</div>`:'<p class="mute small" style="padding:10px 12px;margin:0">No players on the roster.</p>'}</details>
    </section>`};
  const stInf=P.stadium?stInfo(P.stadium):null;
  const preUnlk=!started()&&kindOf(m)==='friendly'?[T(m.home),T(m.away)].filter(t=>t&&!teamLocked(t)):[];
  const needFF=!(m.live&&m.live.on)&&(!int0(P.d3H)||!int0(P.d3A));
  const objBox=s=>{const X=I[s],S_=s.toUpperCase(),obj=P['obj'+S_],objLk=P['obj'+S_+'Lock'],objLocked=!!objLk&&!adm,canOwn=canTeam(X.tid);
    const lockTag=objLk?`<span class="tiny mute">${objLk.how==='entered'?'chosen':'locked'}${objLk.name?' by '+esc(objLk.name):''} · hidden from opponent</span>`:'';
    return `<div class="obj-side"><div class="row between"><b class="row" style="gap:6px">${crest(X.t,18)}${esc(X.t.name)}</b><span class="row" style="gap:5px">${canOwn&&ed&&!objLocked?`<button type="button" class="btn sm" data-act="preObjRoll" data-id="${esc(id)}" data-k="${s}">Roll D16</button>`:''}${ed&&adm&&objLk?`<button type="button" class="btn sm ghost" data-act="preReset" data-id="${esc(id)}" data-k="obj${S_}" title="Admins only: clear secret objective">Reset</button>`:''}</span></div>
    ${!canOwn?`<p class="pre-strip-d">${obj?.name?`${ICO.lock} Secret objective drawn · hidden until revealed`:'Not drawn yet.'}</p>`
      :obj?.name&&objLocked?`<div class="obj-got"><b>${ICO.lock} ${esc(obj.name)}</b>${obj.roll?`<span class="pill">D16: ${int0(obj.roll)}</span>`:''}${lockTag}</div>${obj.desc?`<p class="pre-strip-d">${esc(obj.desc)}</p>`:''}`
      :`<select id="pre-obj${s}" data-pre="obj${S_}"${!ed||objLocked?' disabled':''} aria-label="Secret objective for ${esc(X.t.name)}"><option value="">Not drawn…</option>${SECRET_OBJS.map(([n,nm])=>`<option value="${esc(nm)}"${obj?.name===nm?' selected':''}>${n}: ${esc(nm)}</option>`).join('')}</select>${obj?.name&&lockTag?lockTag:''}${obj?.desc?`<p class="pre-strip-d">${esc(obj.desc)}</p>`:''}`}</div>`};
  return `${flowBar(m,'pre')}
  <div class="prehead"><div class="nofl prehl"><div class="row prehl-top"><a href="#match-${esc(id)}" class="btn sm back">← Match</a><h2 class="crh">Pre-game: ${crest(T(m.home),26)}<span>${esc(tname(m.home))}${raceTag(m.home)}</span> v ${crest(T(m.away),26)}<span>${esc(tname(m.away))}${raceTag(m.away)}</span></h2><span class="mute small">${mLabel(m)}${m.date?' · '+esc(fmtDate(m.date)):''}</span></div></div>${ed?`<div class="row preact flowact"><button class="btn pri" data-act="startLive" data-id="${esc(id)}"${needFF||preUnlk.length?` disabled title="${preUnlk.length?'Both teams must be locked before kicking off a pre-season friendly':'Roll the fan factor (D3) for both teams before starting the live match'}"`:''}>${m.live&&m.live.on?'Back to the live match':'Kick off: start live match'}</button><button class="btn" data-act="savePre" data-id="${esc(id)}">Save pre-game</button><a class="btn ghost" href="#match-${esc(id)}">Skip, enter the result later</a>${preOn(m)?`<button class="btn dng" data-act="cancelPre" data-id="${esc(id)}">Cancel pre-game</button>`:''}</div>`:''}</div>
  ${preUnlk.length?`<div class="note warn sec small">Before the league starts, both teams must be locked before kicking off a friendly: ${preUnlk.map(t=>`<a href="#team-${esc(t.id)}">${esc(t.name)}</a>`).join(' and ')}.</div>`:''}
  ${m.status==='played'?'<div class="note sec small">This match already has a result.</div>':''}
  <section class="card sec pre-cond">
    <div class="pre-cond-top"><div><h3>${hico('whistle','Match setup')}</h3><p class="tiny mute" style="margin:2px 0 0">${I.fav?`<b>${esc(I[I.fav].t.name)}</b> are the favourites by ${fmtK(I.diff)}.`:'Both teams have the same current team value.'}</p></div>
    ${ed?`<div class="pre-togs"><label class="pre-tog"><input type="checkbox" data-pre="useSt"${P.useSt?' checked':''}${stTogDis}><span>Stadium rules</span></label><label class="pre-tog"><input type="checkbox" data-pre="useObj"${P.useObj?' checked':''}${objTogDis}><span>Secret objectives</span></label></div>`:(P.useSt||P.useObj?`<div class="pre-togs">${P.useSt?'<span class="pill">Stadium rules</span>':''}${P.useObj?'<span class="pill gold">Secret objectives</span>':''}</div>`:'')}</div>
    <div class="pre-env">
      <div class="pre-strip">${wxIcon(P.weather,34)}<div class="pre-strip-b"><div class="pre-strip-r"><b>Weather</b>${ed?`<select id="pre-wxsel" data-pre="wxSel"${wxDis}><option value="">Not set</option>${WXT.map(w=>`<option value="${esc(w.n)}"${w.n===P.weather?' selected':''}>${esc(wxLbl(w))}</option>`).join('')}<option value="__other"${P.weather&&!WXT.some(w=>w.n===P.weather)||P.wxOther?' selected':''}>Something else…</option></select>${P.weather&&!WXT.some(w=>w.n===P.weather)||P.wxOther?`<input id="pre-weather" data-pre="weather" value="${esc(P.weather)}" placeholder="Type the weather" style="max-width:190px"${wxDis}>`:''}${!wxLocked?`<button class="btn sm" data-act="preWx" data-id="${esc(id)}">Roll 2D6</button>`:''}${adm&&wxLk?`<button class="btn sm ghost" data-act="preReset" data-id="${esc(id)}" data-k="wx" title="Admins only: clear weather so it can be rolled again">Reset</button>`:''}`:`<span class="ro-val">${esc(P.weather||'Not set yet')}</span>`}</div>${P.wxRoll?`<p class="pre-strip-d">Rolled ${esc(P.wxRoll)}${wxLk?.name?' · '+esc(wxLk.name):''}</p>`:wxLk?`<p class="pre-strip-d">${wxLk.how==='entered'?'Entered':'Rolled'}${wxLk.name?' by '+esc(wxLk.name):''}</p>`:''}</div></div>
      ${P.useSt?`<div class="pre-strip"><div class="pre-strip-b"><div class="pre-strip-r"><b>Stadium</b>${ed?`<select id="pre-stadium" data-pre="stadium"${stDis}><option value="">Standard pitch (none)</option>${STADIUMS.map(st=>`<option value="${esc(st.n)}"${st.n===P.stadium?' selected':''}>${st.lo===st.hi?st.lo:`${st.lo}–${st.hi}`}: ${esc(st.n)}</option>`).join('')}</select>${!stLocked?`<button class="btn sm" data-act="preStRoll" data-id="${esc(id)}">Roll 2D6</button>`:''}${adm&&stLk?`<button class="btn sm ghost" data-act="preReset" data-id="${esc(id)}" data-k="st" title="Admins only: clear stadium so it can be rolled again">Reset</button>`:''}`:`<span class="ro-val">${esc(P.stadium||'Standard pitch (none)')}</span>`}</div>${P.stRoll||stLk?`<p class="pre-strip-d">${P.stRoll?'Rolled '+esc(P.stRoll):stLk.how==='entered'?'Entered':'Rolled'}${stLk?.name?' by '+esc(stLk.name):''}</p>`:''}${stInf?`<p class="pre-strip-d">${esc(stInf.d)}</p>`:''}</div></div>`:''}
    </div>
    ${P.useObj?`<div class="pre-obj">${objBox('h')}${objBox('a')}</div>`:''}
  </section>
  <div class="grid g2 sec">${card('h')}${card('a')}</div>
  ${(()=>{const sc=scoutCompareHtml(m);return sc?`<details class="card sec scout-fold"><summary><span>Opponent scouting &amp; threat skills</span><span class="tiny mute">Expand</span></summary>${sc}</details>`:''})()}
  ${ed?'<div class="flowpad" aria-hidden="true"></div>':'<p class="tiny mute sec">You’re watching the pre-game live. Weather, fan rolls and rosters update automatically.</p>'}
  <p class="tiny mute sec">Pre-game steps follow the Third Season league rules: fan factor is D3 plus dedicated fans; the higher current team value spends treasury first and the underdog gets the gap plus that spend as petty cash, and may add up to 50k of its own.</p>`;
}
/* cancelling a pre-game that was started (opened) by mistake or too early: the match goes back to not started,
   the weather, fan factor rolls, line-ups, stadium and Secret Objectives chosen so far are cleared */
const preOn=m=>!!m&&m.status!=='played'&&m.phase==='pre'&&!(m.live&&m.live.on);
async function stripCancelInds(mid){
  const m=M(mid);if(!m)return;
  for(const tid of [m.home,m.away]){
    const t=T(tid);if(!t)continue;
    const cur=t.inducements||[],rm=cur.filter(x=>x.mid===mid),next=cur.filter(x=>x.mid!==mid);
    if(!rm.length)continue;
    const refund=rm.reduce((s,x)=>s+(x.trCost!=null?num(x.trCost):x.src==='treasury'?num(x.cost)*(int0(x.qty)||1):0),0);
    await saveTeam(t,{inducements:next},refund>0?{amount:refund,note:'Inducements refunded (match cancelled)'}:null).catch(()=>{});
  }
}
async function cancelPre(id){
  const m=M(id);if(!preOn(m))return;
  if(!await confirmDlg('Cancel the pre-game?','The match goes back to not started. The weather, fan factor rolls, line-ups, stadium, journeymen, petty-cash inducements and Secret Objectives chosen so far are cleared. You can start the pre-game again any time.','Cancel pre-game'))return;
  closeDlg();const cur=M(id);if(!preOn(cur))return;
  preStartSent.add(id);
  for(const p of jmOf(id)){await del('players',p.id).catch(()=>{});S.data.players.delete(p.id)}
  await stripCancelInds(id);
  const o=strip(cur);delete o.phase;delete o.pre;
  await put('matches',id,o);delete preUi[id];
  S.data.matches.set(id,{...o,id});ver++;
  logEv(`Cancelled the pre-game of ${tname(cur.home)} v ${tname(cur.away)}`,'#match-'+id);
  location.hash='#match-'+id;toast('Pre-game cancelled.');
}
async function savePre(id,start){
  const m=M(id),P=preOf(m),h=sideInfo(m,'h'),a=sideInfo(m,'a');
  const d3H=int0(P.d3H),d3A=int0(P.d3A);
  if(start&&(!d3H||!d3A)){
    const miss=[!d3H?tname(m.home):'',!d3A?tname(m.away):''].filter(Boolean).join(' and ');
    toast(`Roll the fan factor for ${miss} before starting the live match.`);
    return;
  }
  const pre={d3H,d3A,ffH:d3H?d3H+h.df:0,ffA:d3A?d3A+a.df:0,ctvH:h.ctv,ctvA:a.ctv,weather:P.weather||'',wxRoll:P.wxRoll||'',wxLock:P.wxLock||null,useSt:!!P.useSt,stadium:P.useSt?(P.stadium||''):'',stRoll:P.useSt?(P.stRoll||''):'',stLock:P.useSt?(P.stLock||null):null,useObj:!!P.useObj,objH:P.useObj?(P.objH||null):null,objA:P.useObj?(P.objA||null):null,objHLock:P.useObj?(P.objHLock||null):null,objALock:P.useObj?(P.objALock||null):null,d3HLock:P.d3HLock||null,d3ALock:P.d3ALock||null,plH:h?h.avail.map(x=>x.id):[],plA:a?a.avail.map(x=>x.id):[],jmH:h.jm,jmA:a.jm,startedAt:m.pre?.startedAt||Date.now(),at:Date.now()};
  const o={pre,phase:start?'live':'pre'};
  if(start&&mPhase(M(id))!=='pre')throw {message:'This game has already moved on from the pre-game.'};
  if(start)await settleEm(m);
  if(start&&!(m.live&&m.live.on)){const tot=evTotals(evList());const initL={on:true,startedAt:Date.now(),half:1,turnH:0,turnA:0,...tot,turnBuf:[],by:S.me.id||'',updatedAt:Date.now()};initL.turnSnap=snapTurnRes(m,initL);o.live=initL}
  await patchMatch(m,o);delete preUi[id];
  if(start){location.hash='#live-'+id}else toast('Pre-game saved.');
}
document.addEventListener('toggle',e=>{const el=e.target,r=route();if(r.v==='pre'&&el.dataset?.plfold){const u=preUi[r.id]||(preUi[r.id]={});u['plOpen'+el.dataset.plfold.toUpperCase()]=el.open}},true);
document.addEventListener('change',e=>{const el=e.target,r=route();if(r.v!=='pre')return;const m=M(r.id);if(!m||!canMatch(m)||mPhase(m)!=='pre')return;const P=preOf(m),u=preUi[m.id]||(preUi[m.id]={});
  if(el.dataset.pre==='wxSel'){
    if(P.wxLock&&!adminUI())return;
    if(el.value==='__other'){u.wxOther=true;schedule();return}
    u.wxOther=false;
    prePatch(m.id,{weather:el.value,wxRoll:'',wxLock:el.value?{how:'entered',by:S.me.id||'',name:whoName(),at:Date.now()}:null}).catch(fail);
  }
  else if(el.dataset.pre==='weather'){
    if(P.wxLock&&!adminUI())return;
    const v=el.value.trim();u.wxOther=!!v;
    prePatch(m.id,{weather:v,wxRoll:'',wxLock:v?{how:'entered',by:S.me.id||'',name:whoName(),at:Date.now()}:null}).catch(fail);
  }
  else if(el.dataset.pre==='useSt'){
    if(!el.checked&&P.stLock&&!adminUI()){el.checked=true;return}
    prePatch(m.id,el.checked?{useSt:true}:{useSt:false,stadium:'',stRoll:'',stLock:null}).catch(fail);
  }
  else if(el.dataset.pre==='stadium'){
    if(P.stLock&&!adminUI())return;
    prePatch(m.id,{useSt:true,stadium:el.value,stRoll:'',stLock:el.value?{how:'entered',by:S.me.id||'',name:whoName(),at:Date.now()}:null}).catch(fail);
  }
  else if(el.dataset.pre==='useObj'){
    if(!el.checked&&(P.objHLock||P.objALock)&&!adminUI()){el.checked=true;return}
    prePatch(m.id,el.checked?{useObj:true}:{useObj:false,objH:null,objA:null,objHLock:null,objALock:null}).catch(fail);
  }
  else if(el.dataset.pre==='objH'||el.dataset.pre==='objA'){
    const k=el.dataset.pre,s=k==='objH'?'h':'a';if(!canTeam(tidOf(m,s))||(P[k+'Lock']&&!adminUI()))return;
    const nm=el.value,found=SECRET_OBJS.find(x=>x[1]===nm);
    prePatch(m.id,{useObj:true,[k]:nm?{name:nm,desc:found?found[2]:'',hidden:true,done:false}:null,[k+'Lock']:nm?{how:'entered',by:S.me.id||'',name:whoName(),at:Date.now()}:null}).catch(fail);
  }
  else if(el.dataset.pre==='d3H'||el.dataset.pre==='d3A'){
    const lkKey=el.dataset.pre+'Lock';if(P[lkKey])return;
    const v=int0(el.value);
    prePatch(m.id,{[el.dataset.pre]:v,[lkKey]:v?{how:'entered',by:S.me.id||'',name:whoName(),at:Date.now()}:null}).catch(fail);
  }
});
/* live match */
function evText(e,m){
  const lfx=isLfx(m),tn=s=>esc(mSideName(m,s)),pn=id=>lfx?(id?esc(id):''):(id&&P(id)?esc(P(id).name):''),tag=`<span class="mute tiny">H${e.half||1} · T${e.turn||0}</span>`;
  const out=e.out?esc(INJ[e.out]||e.out):'';
  const body=e.t==='td'?`<b>Touchdown</b> ${tn(e.team)}${pn(e.pid)?' – '+pn(e.pid):''}`:
    e.t==='cas'?`<b>Casualty</b> by ${pn(e.pid)||tn(e.team)}${!lfx&&e.pid&&e.spp===false?' (no SPP)':''}${e.vpid?` on ${pn(e.vpid)}`:''}${out?': '+out:''}`:
    e.t==='inj'?`<b>Injury</b> ${pn(e.vpid)||tn(e.team)}${out?': '+out:''}${e.to?' <span class="tiny mute">(turnover)</span>':''}`:
    e.t==='ccas'?`<b class="injtag">Crowd casualty</b> ${pn(e.vpid)||tn(e.team)}${out?': '+out:''}`:
    e.t==='cp'?`<b>Completed pass</b> ${pn(e.pid)||tn(e.team)}`:e.t==='int'?`<b>Interception</b> ${pn(e.pid)||tn(e.team)}${e.to?' <span class="tiny mute">(turnover)</span>':''}`:
    e.t==='to'?`<b class="injtag">Turnover</b> ${tn(e.team)}`:
    e.t==='ttm'?`<b>Throw team-mate</b> ${pn(e.pid)}${e.tpid?' threw '+pn(e.tpid):''}${e.land?' (landed)':' (failed)'}${e.to?' <span class="tiny mute">(turnover)</span>':''}`:
    e.t==='foul'?`<b>Foul</b> ${pn(e.pid)||tn(e.team)}${e.vpid?` on ${pn(e.vpid)}`:''}${out?` · <span class="injtag">Casualty: ${out}</span>`:''}${e.sent?' <span class="injtag">(sent off)</span>':''}${e.sent&&e.to?' <span class="tiny mute">(turnover)</span>':''}${e.text?` · ${esc(e.text)}`:''}`:
    e.t==='sent'?`<b class="injtag">Sent off</b> ${pn(e.pid)||tn(e.team)}${e.reason?` (${esc(e.reason)})`:''}${e.to?' <span class="tiny mute">(turnover)</span>':''}`:
    e.t==='rr'?`<b class="${e.kind==='add'?'rr-add':'injtag'}">Re-roll</b> ${tn(e.team)} ${e.kind==='add'?(int0(e.count)>1?`gained ${int0(e.count)} team re-rolls`:'gained a team re-roll'):(int0(e.count)>1?`used ${int0(e.count)} team re-rolls`:'used a team re-roll')}${e.reason?` · ${esc(e.reason)}`:''} <span class="tiny mute">(${int0(e.left)} left)</span>`:
    e.t==='bribe'?`<b>Bribe</b> ${tn(e.team)} ${int0(e.count)>1?`used ${int0(e.count)} bribes`:'used a bribe'}${e.text?` · ${esc(e.text)}`:''} <span class="tiny mute">(${int0(e.left)} left)</span>`:
    e.t==='apo'?`<b>Apothecary</b> ${tn(e.team)} used the apothecary`:
    e.t==='surf'?`<b>Crowd surf</b> by ${pn(e.pid)||tn(e.team)}${e.vpid?` on ${pn(e.vpid)}`:''}${out?` — <b class="injtag">Casualty:</b> ${out}`:''}`:
    e.t==='prayer'?`<b>Prayer to Nuffle</b> (${tn(e.team)}): ${esc(e.name||'Prayer')}${e.text?` · ${esc(e.text)}`:''}`:
    e.t==='turn'?`<span class="mute">${esc(e.text||'')}</span>`:
    e.t==='kick'?`<b>Kick-off</b> ${tn(e.team)} kick${e.roll?` · ${int0(e.roll)}: ${esc(KICKOFF[int0(e.roll)]||'')}`:''}${e.wx?` · weather now ${esc(e.wx)}`:''}${e.text?` · ${esc(e.text)}`:''}`:
    e.t==='wx'?`<b>Weather</b> changed to ${esc(e.text||'')}`:e.t==='dice'?`<b>Dice</b> ${esc(e.text||'')}`:e.t==='forfeit'?`<b class="injtag">Forfeit</b> ${tn(e.team)} gave up the match`:`<b>Note</b> ${esc(e.text||'')}`;
  return `${tag} ${body}${e.dice&&e.t!=='dice'?` <span class="mute tiny">(${esc(e.dice)})</span>`:''}`;
}
const liveWxKey=w=>{const s=String(w||'').toLowerCase();return s.includes('blizzard')?'blizzard':s.includes('rain')?'rain':s.includes('heat')?'heat':s.includes('sunny')?'sunny':s.includes('perfect')?'perfect':''};
const liveTurnOf=(L,s)=>{const S_=s?s.toUpperCase():'';return (S_&&int0(L?.['turn'+S_]))||(L?.active?int0(L['turn'+L.active.toUpperCase()]):Math.max(int0(L?.turnH),int0(L?.turnA)))};
function liveResOf(m,s){
  const L=m?.live||{},S_=s.toUpperCase(),refBribes=EV.mid===m.id?evList().filter(e=>e.t==='kick'&&int0(e.roll)===2).length:0;
  let baseRR=0,apoMax=0,bribeMax=refBribes,prayMax=0;
  if(isLfx(m)){
    const lx=lfxSide(m,s==='h'?'home':'away').L;
    baseRR=int0(lx?.rr);
    apoMax=(lx?.apo?1:0)+int0(lx?.ind?.wapo)+int0(lx?.ind?.plague);
    bribeMax+=int0(lx?.ind?.bribes);
  }else{
    const t=T(tidOf(m,s)),inds=matchInds(t,m.id);
    const extraRR=inds.filter(x=>x.k==='ett'||/extra team training/i.test(x.name||'')).reduce((a,x)=>a+(int0(x.qty)||1),0);
    baseRR=int0(t?.rerolls)+extraRR;
    apoMax=(t?.apothecary||t?.apo?1:0)+inds.filter(x=>x.k==='wapo'||x.k==='plague'||/apothecar|plague doctor/i.test(x.name||'')).reduce((a,x)=>a+(int0(x.qty)||1),0);
    bribeMax+=inds.filter(x=>x.k==='bribes'||/bribe/i.test(x.name||'')).reduce((a,x)=>a+(int0(x.qty)||1),0);
    prayMax=inds.filter(x=>x.k==='prayers'||/prayer/i.test(x.name||'')).reduce((a,x)=>a+(int0(x.qty)||1),0);
  }
  const hasApo=apoMax>0;
  const rrMax=L['rrMax'+S_]!=null?int0(L['rrMax'+S_]):baseRR;   // the team's re-rolls per half: bonus re-rolls never raise this
  const rr=L['rr'+S_]!=null?int0(L['rr'+S_]):rrMax;               // re-rolls left right now (can pass the per-half number after a bonus re-roll)
  const rrUsed=int0(L['rrUsed'+S_]);
  const apoUsedCount=L['apoN'+S_]!=null?Math.min(apoMax,Math.max(0,int0(L['apoN'+S_]))):(L['apo'+S_]?apoMax:0);
  const apoUsed=hasApo&&apoUsedCount>=apoMax;
  const bribeUsed=Math.min(bribeMax,int0(L['bribe'+S_]));
  const prayUsed=(EV.mid===m.id?evList().filter(e=>e.t==='prayer'&&e.team===s).length:0)+(Array.isArray(L.turnBuf)?L.turnBuf.filter(e=>e.t==='prayer'&&e.team===s).length:0);
  const prayLeft=Math.max(0,prayMax-prayUsed);
  return {baseRR,rrMax,rr,rrUsed,hasApo,apoMax,apoUsedCount,apoUsed,bribeMax,bribeUsed,bribeLeft:bribeMax-bribeUsed,prayMax,prayUsed,prayLeft};
}
function liveApoChip(m,s,ed){
  const R=liveResOf(m,s);if(!R.hasApo)return '';
  const lbl=R.apoMax>1?(R.apoUsed?`Apo used (${R.apoMax}/${R.apoMax})`:`Apo ${R.apoMax-R.apoUsedCount}/${R.apoMax}`):(R.apoUsed?'Apo used':'Apo ready');
  if(!ed)return `<span class="reschip${R.apoUsed?' used':''}" title="Apothecary status">${lbl}</span>`;
  return `<button type="button" class="reschip${R.apoUsed?' used':''}" data-act="apoTog" data-id="${esc(m.id)}" data-s="${s}" title="Toggle Apothecary used">${lbl}</button>`;
}
function liveRrBox(m,s,ed){
  const R=liveResOf(m,s),id=esc(m.id),a=(act,txt,cls='',dis='',title='')=>`<button type="button" class="btn ${cls}" data-act="${act}" data-id="${id}" data-s="${s}"${dis}${title?` title="${esc(title)}"`:''}>${txt}</button>`;
  return `<div class="rrbox"><div class="rrnum${R.rr?'':' zero'}" aria-label="Re-rolls left" title="Re-rolls left"><b>${R.rr}</b><span>RR</span></div><div class="rrmeta"><span>${R.rrMax}/half</span><span>${R.rrUsed} used</span></div>${ed?`<div class="rrbtns">${a('rrUse','Use','sm pri rruse',R.rr>0?'':' disabled','Spend one team re-roll (logged when turn ends)')}${a('rrAdd','+1','sm rradd','','Only if something in the game earned this team an extra re-roll')}</div>`:''}</div>`;
}
function liveResExtra(m,s,ed){
  const R=liveResOf(m,s),showPray=ed&&R.prayMax>0;if(!R.bribeMax&&!showPray)return '';
  const id=esc(m.id),a=(act,txt,cls='',dis='',title='')=>`<button type="button" class="btn ${cls}" data-act="${act}" data-s="${s}" data-id="${id}"${dis}${title?` title="${esc(title)}"`:''}>${txt}</button>`;
  const br=R.bribeMax?`<div class="brbox"><div class="rrnum${R.bribeLeft?'':' zero'}" aria-label="Bribes left"><b>${R.bribeLeft}</b><span>Bribe${R.bribeLeft===1?'':'s'} left</span></div><div class="rrmeta"><span>of ${R.bribeMax}</span><span>${R.bribeUsed} used</span></div>${ed?`<div class="rrbtns">${a('bribeUse','Use bribe','rruse',R.bribeLeft>0?'':' disabled','Spend a Bribe (logged when turn ends)')}</div>`:''}</div>`:'';
  const pr=showPray?`<button type="button" class="btn sm" data-act="ev" data-id="${id}" data-k="prayer"${R.prayLeft?'':' disabled'} data-s="${s}" title="Roll or record a Prayer to Nuffle (${R.prayLeft} of ${R.prayMax} left)">${ICO.pray}<span>Roll prayer (${R.prayLeft})</span></button>`:'';
  return `<div class="resbar lv-res-ex">${br}${pr}</div>`;
}
/* ---------- turn-staged live event buffer & undo ----------
   Events during an active turn (and resource changes like re-rolls/bribes/apo) stay in live.turnBuf
   until the turn ends (End turn, Turnover, auto-turnover, Touchdown, Half-time, or End match).
   At turn end, re-roll/apo/bribe changes are summarized to net deltas (so misclicks that were fixed
   never clutter the timeline) and written together to matches/<id>/events. Rolling back a turn
   discards live.turnBuf and restores live.turnSnap so rolled-back turns log nothing. ---------- */
const turnBufOf=m=>Array.isArray(m?.live?.turnBuf)?m.live.turnBuf:[];
const evAll=m=>[...evList(),...turnBufOf(m)].sort((a,b)=>num(a.at)-num(b.at)||String(a.id).localeCompare(String(b.id)));
function snapTurnRes(m,L){
  const m2={...m,live:L||{}},h=liveResOf(m2,'h'),a=liveResOf(m2,'a'),s=L?.active||'';
  return {
    half:int0(L?.half)||1,side:s,turn:s?int0(L['turn'+s.toUpperCase()]):0,
    rrH:h.rr,rrUsedH:h.rrUsed,apoH:h.apoUsed,...(h.apoMax>1?{apoNH:h.apoUsedCount}:{}),bribeH:h.bribeUsed,
    rrA:a.rr,rrUsedA:a.rrUsed,apoA:a.apoUsed,...(a.apoMax>1?{apoNA:a.apoUsedCount}:{}),bribeA:a.bribeUsed,
  };
}
function ensureTurnSnap(m){
  const L=m?.live||{},h=int0(L.half)||1;
  if(L.turnSnap&&int0(L.turnSnap.half)===h)return L.turnSnap;
  const s=snapTurnRes(m,L);
  // If match was started without turnSnap (legacy), back-calculate baseline before turnBuf
  for(const e of turnBufOf(m)){
    const S_=e.team==='a'?'A':'H';
    if(e.t==='rr'){if(e.kind==='add')s['rr'+S_]=Math.max(0,s['rr'+S_]-1);else{s['rr'+S_]++;s['rrUsed'+S_]=Math.max(0,s['rrUsed'+S_]-1)}}
    else if(e.t==='bribe')s['bribe'+S_]=Math.max(0,s['bribe'+S_]-1);
    else if(e.t==='apo'){if(s['apoN'+S_]!=null)s['apoN'+S_]=Math.max(0,s['apoN'+S_]-1);s['apo'+S_]=false}
  }
  return s;
}
function evShortLabel(e,m){
  if(!e)return '';
  return String(evText(e,m)).replace(/<[^>]+>/g,'').replace(/^H\d+\s*·\s*T\d+\s*/,'').trim().slice(0,90);
}
function lastUndoableEv(m){
  const buf=turnBufOf(m);
  if(buf.length)return {buf:true,ev:buf[buf.length-1]};
  const list=evList();
  for(let i=list.length-1;i>=0;i--){
    const e=list[i];
    if(e.t==='turn'||e.t==='lore')continue;
    if(['dice','kick','wx'].includes(e.t)&&!adminUI())continue;
    return {buf:false,ev:e};
  }
  return null;
}
async function patchLiveWithTotals(id,nextBuf,liveDelta={}){
  if(!EV.ready||EV.mid!==id)bad('Wait for the match log to load before changing the turn.');
  const m=MA(id),list=[...evList(),...nextBuf],tot=evTotals(list);
  const last=list[list.length-1];
  const lastTxt=liveDelta.last!==undefined?liveDelta.last:(last?String(evText(last,m)).replace(/<[^>]+>/g,'').trim().slice(0,120):'');
  const snap=m?.live?.turnSnap&&int0(m.live.turnSnap.half)===(int0(m.live.half)||1)?m.live.turnSnap:ensureTurnSnap(m);
  const live={...tot,...liveDelta,turnBuf:nextBuf,turnSnap:liveDelta.turnSnap||snap,updatedAt:Date.now(),last:lastTxt};
  await patchMatch(m,liveSummary(m,list,tot,live));
}
function liveSummary(m,list,tot,live){
  if(!isLfx(m))return {live};
  const ev=list.filter(e=>e.t==='td'||e.t==='cas').map(e=>({t:e.t,s:e.team==='a'?'a':'h',p:e.pid||'',at:e.at||Date.now()}));
  const {hs,as,hcas,acas,...extras}=tot;
  return {hs,as,hcas,acas,ev,extras,live,updatedAt:Date.now()};
}
async function stageTurnEvent(id,e,liveDelta={}){
  const m=MA(id),ev={...e,id:e.id||uid()};
  const nextBuf=[...turnBufOf(m),ev];
  await patchLiveWithTotals(id,nextBuf,liveDelta);
  return ev;
}
function summarizeTurnEvents(m,buf,extraEvents=[]){
  const L=m?.live||{},snap=ensureTurnSnap(m);
  const half=int0(L.half)||1,tSide=L.active||'',tNum=tSide?int0(L['turn'+tSide.toUpperCase()]):0;
  const turnKey=tSide?`${half}:${tSide}:${tNum}`:'';
  const baseEvs=buf.filter(e=>!['rr','apo','bribe'].includes(e.t));
  const resEvs=[],liveResFix={};
  const now=Date.now();
  for(const s of ['h','a']){
    const S_=s.toUpperCase(),Rnow=liveResOf(m,s);
    const rrBuf=buf.filter(e=>e.t==='rr'&&e.team===s);
    const rrNet=Rnow.rr-int0(snap['rr'+S_]);
    if(rrNet<0){
      const cnt=-rrNet,lastR=rrBuf[rrBuf.length-1];
      resEvs.push({t:'rr',kind:'use',count:cnt,team:s,left:Rnow.rr,half,turn:lastR?.turn??(tNum||liveTurnOf(L,s)),at:lastR?.at||now,by:lastR?.by||(S.me.id||'')});
      liveResFix['rrUsed'+S_]=int0(snap['rrUsed'+S_])+cnt;
    }else if(rrNet>0){
      const cnt=rrNet,adds=rrBuf.filter(e=>e.kind==='add'),lastR=adds[adds.length-1]||rrBuf[rrBuf.length-1];
      const reasons=[...new Set(adds.map(e=>e.reason).filter(Boolean))];
      const rrEv={t:'rr',kind:'add',count:cnt,team:s,left:Rnow.rr,half,turn:lastR?.turn??(tNum||liveTurnOf(L,s)),at:lastR?.at||now,by:lastR?.by||(S.me.id||'')};
      if(reasons.length)rrEv.reason=reasons.join(', ');
      resEvs.push(rrEv);
      liveResFix['rrUsed'+S_]=int0(snap['rrUsed'+S_]);
    }else if(rrBuf.length){
      // Net zero re-roll change (e.g. misclicked +1 and cancelled with Use): log nothing and restore rrUsed
      liveResFix['rrUsed'+S_]=int0(snap['rrUsed'+S_]);
    }
    const snapApo=snap['apoN'+S_]!=null?int0(snap['apoN'+S_]):(snap['apo'+S_]?1:0);
    const apoDelta=Rnow.apoUsedCount-snapApo;
    if(apoDelta>0){
      const lastA=buf.filter(e=>e.t==='apo'&&e.team===s).pop();
      resEvs.push({t:'apo',...(apoDelta>1?{count:apoDelta}:{}),team:s,half,turn:lastA?.turn??(tNum||liveTurnOf(L,s)),at:lastA?.at||now,by:lastA?.by||(S.me.id||'')});
    }
    const brDelta=Rnow.bribeUsed-int0(snap['bribe'+S_]);
    if(brDelta>0){
      const lastB=buf.filter(e=>e.t==='bribe'&&e.team===s).pop();
      resEvs.push({t:'bribe',count:brDelta,team:s,left:Rnow.bribeLeft,half,turn:lastB?.turn??(tNum||liveTurnOf(L,s)),at:lastB?.at||now,by:lastB?.by||(S.me.id||'')});
    }
  }
  const mid=[...baseEvs,...resEvs].sort((a,b)=>num(a.at)-num(b.at));
  const all=[...mid,...extraEvents].map(raw=>{
    const o={...raw};delete o.id;
    if(turnKey&&!o.turnKey)o.turnKey=turnKey;
    return o;
  });
  return {events:all,liveResFix};
}
async function commitTurn(id,{extraEvents=[],nextLive={},last=undefined}={}){
  if(!EV.ready||EV.mid!==id)bad('Wait for the match log to load before ending the turn.');
  const m=MA(id),L=m?.live||{},buf=turnBufOf(m);
  const {events,liveResFix}=summarizeTurnEvents(m,buf,extraEvents);
  const written=events.map(ev=>({...ev,id:uid()}));
  const fullList=[...evList(),...written].sort((a,b)=>num(a.at)-num(b.at)||String(a.id).localeCompare(String(b.id)));
  const tot=evTotals(fullList);
  const mergedNextL={...L,...liveResFix,...tot,...nextLive,turnBuf:[]};
  const nextSnap=snapTurnRes(m,mergedNextL);
  const lastEv=fullList[fullList.length-1];
  const lastTxt=last!==undefined?last:(lastEv?String(evText(lastEv,m)).replace(/<[^>]+>/g,'').trim().slice(0,120):'');
  const livePatch={...liveResFix,...tot,...nextLive,turnBuf:[],turnSnap:nextSnap,updatedAt:Date.now(),last:lastTxt};
  // Publish the event documents and the new scoreboard in the same commit.
  await patchMatch(m,liveSummary(m,fullList,tot,livePatch),written);
  return {committed:written,list:fullList,tot};
}
async function undoPendingEvent(id,bufId=null){
  const m=MA(id),buf=[...turnBufOf(m)];
  const idx=bufId?buf.findIndex(e=>e.id===bufId):buf.length-1;
  if(idx<0)return null;
  const [ev]=buf.splice(idx,1);
  const delta={};
  if(ev.t==='rr'||ev.t==='bribe'||ev.t==='apo'){
    const s=ev.team==='a'?'a':'h',S_=s.toUpperCase(),R=liveResOf(m,s);
    if(ev.t==='apo'){const nxt=Math.max(0,R.apoUsedCount-1);delta['apo'+S_]=false;if(R.apoMax>1)delta['apoN'+S_]=nxt}
    else if(ev.t==='bribe')delta['bribe'+S_]=Math.max(0,R.bribeUsed-1);
    else if(ev.kind==='add')delta['rr'+S_]=Math.max(0,R.rr-1);
    else{delta['rr'+S_]=R.rr+1;delta['rrUsed'+S_]=Math.max(0,R.rrUsed-1)}
  }
  await patchLiveWithTotals(id,buf,delta);
  return ev;
}
async function undoCommittedEvent(id,ev){
  if(!ev)return null;
  if(['dice','kick','wx'].includes(ev.t)&&!adminUI()){toast('Only admins can remove a roll from the feed.');return null}
  const m0=MA(id),L0=m0?.live||{},listBefore=evList();
  const isVeryLast=listBefore.length&&listBefore[listBefore.length-1].id===ev.id&&!turnBufOf(m0).length;
  await del('matches/'+id+'/events',ev.id);
  const m=MA(id)||m0,L=m.live||L0,p={updatedAt:Date.now()};
  let restoredTurn=null;
  if(ev.t==='rr'||ev.t==='bribe'||ev.t==='apo'){
    const s=ev.team==='a'?'a':'h',S_=s.toUpperCase(),R=liveResOf(m,s),sameHalf=(int0(ev.half)||1)===(int0(L.half)||1),cnt=Math.max(1,int0(ev.count)||1);
    const snap={...ensureTurnSnap(m)};
    if(ev.t==='apo'){
      const nxtA=Math.max(0,R.apoUsedCount-cnt),nxtS=Math.max(0,int0(snap['apoN'+S_])-cnt);
      p['apo'+S_]=nxtA>=R.apoMax;if(R.apoMax>1)p['apoN'+S_]=nxtA;
      snap['apo'+S_]=nxtS>=R.apoMax;if(R.apoMax>1)snap['apoN'+S_]=nxtS;
      p.turnSnap=snap;
    }
    else if(ev.t==='bribe'){p['bribe'+S_]=Math.max(0,R.bribeUsed-cnt);snap['bribe'+S_]=Math.max(0,int0(snap['bribe'+S_])-cnt);p.turnSnap=snap}
    else if(sameHalf){
      if(ev.kind==='add'){p['rr'+S_]=Math.max(0,R.rr-cnt);snap['rr'+S_]=Math.max(0,int0(snap['rr'+S_])-cnt)}
      else{p['rr'+S_]=R.rr+cnt;p['rrUsed'+S_]=Math.max(0,R.rrUsed-cnt);snap['rr'+S_]=int0(snap['rr'+S_])+cnt;snap['rrUsed'+S_]=Math.max(0,int0(snap['rrUsed'+S_])-cnt)}
      p.turnSnap=snap;
    }
  }
  if(isVeryLast&&ev.prevTurn&&ev.nextTurn&&int0(L.half)===int0(ev.prevTurn.half)&&String(L.active||'')===String(ev.nextTurn.active||'')&&int0(L.turnH)===int0(ev.nextTurn.turnH)&&int0(L.turnA)===int0(ev.nextTurn.turnA)){
    p.active=ev.prevTurn.active||'';p.turnH=int0(ev.prevTurn.turnH);p.turnA=int0(ev.prevTurn.turnA);
    p.turnSnap=snapTurnRes(m,{...L,...p});
    if(liveUi[id])liveUi[id].toPrompt=null;
    restoredTurn=ev.prevTurn;
  }
  const rem=listBefore.filter(x=>x.id!==ev.id);
  const allRem=[...rem,...turnBufOf(m)],tot=evTotals(allRem),last=allRem[allRem.length-1];
  const lastTxt=last?String(evText(last,m)).replace(/<[^>]+>/g,'').trim().slice(0,120):'';
  const livePatch={...tot,...p,last:lastTxt};
  if(isLfx(m)){
    const evArr=allRem.filter(e=>e.t==='td'||e.t==='cas').map(e=>({t:e.t,s:e.team==='a'?'a':'h',p:e.pid||'',at:e.at||Date.now()}));
    const extras={hfoul:tot.hfoul,afoul:tot.afoul,hsent:tot.hsent,asent:tot.asent,hsurf:tot.hsurf,asurf:tot.asurf,hpray:tot.hpray,apray:tot.apray};
    await patch('matches',id,{hs:tot.hs,as:tot.as,hcas:tot.hcas,acas:tot.acas,ev:evArr,extras,live:livePatch,updatedAt:Date.now()});
  }else{
    await patch('matches',id,{live:livePatch});
  }
  return {ev,restoredTurn};
}
const liveUi={};   // UI state for #live-<id> and live #lfx-<id>: focused mobile side, collapsible roster state, sliding drawer, automatic turnover prompt
const TURN_SEC=240,liveTimer={};   // optional 4:00 Blood Bowl turn clock (client-side only, zero Firestore writes)
let lvTimerIv=null;
function lvClkObj(id){return liveTimer[id]||(liveTimer[id]={rem:TURN_SEC,run:false,at:0,warned:false})}
function lvClkSec(c){if(!c.run)return Math.max(0,c.rem);return Math.max(0,c.rem-Math.floor((Date.now()-c.at)/1000))}
function fmtClock(sec){const s=Math.max(0,int0(sec));return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`}
function lvClkStopIfIdle(){if(!Object.values(liveTimer).some(c=>c.run)&&lvTimerIv){clearInterval(lvTimerIv);lvTimerIv=null}}
function lvClkSyncDom(id){
  const c=lvClkObj(id),sec=lvClkSec(c);
  if(c.run&&sec===0){c.rem=0;c.run=false;if(!c.warned){c.warned=true;toast('Turn timer reached 0:00!')}lvClkStopIfIdle()}
  const txt=fmtClock(sec);
  for(const el of document.querySelectorAll('[data-lvclk]')){
    if(el.dataset.lvclk!==id)continue;
    const tEl=el.querySelector('.lv-clk-t');if(tEl)tEl.textContent=txt;
    el.classList.toggle('run',c.run);
    el.classList.toggle('warn',sec>0&&sec<=60);
    el.classList.toggle('over',sec===0);
    el.setAttribute('aria-pressed',c.run?'true':'false');
  }
}
function lvClkEnsureIv(){if(!lvTimerIv)lvTimerIv=setInterval(()=>{const r=route();if(isLiveRoute(r)&&liveTimer[r.id]?.run)lvClkSyncDom(r.id);else if(!isLiveRoute(r)||!Object.values(liveTimer).some(c=>c.run)){clearInterval(lvTimerIv);lvTimerIv=null}},500)}
function lvClkReset(id){if(!id)return;const c=lvClkObj(id);c.rem=TURN_SEC;c.run=false;c.at=0;c.warned=false;lvClkSyncDom(id);lvClkStopIfIdle()}
function lvClkToggle(id){
  const c=lvClkObj(id);
  if(c.run){c.rem=lvClkSec(c);c.run=false;lvClkStopIfIdle()}
  else{if(c.rem<=0){c.rem=TURN_SEC;c.warned=false}c.at=Date.now();c.run=true;lvClkEnsureIv()}
  lvClkSyncDom(id);
}
function lvClkHtml(id){
  const c=lvClkObj(id),sec=lvClkSec(c);
  if(c.run)lvClkEnsureIv();
  const cls=`btn sm lv-clk${c.run?' run':''}${sec>0&&sec<=60?' warn':''}${sec===0?' over':''}`;
  return `<span class="lv-clk-w" title="Optional 4-minute turn timer (click to start or pause)"><button type="button" class="${cls}" data-lvclk="${esc(id)}" data-act="lvTimer" data-id="${esc(id)}" aria-pressed="${c.run?'true':'false'}">${ICO.clock}<span class="lv-clk-t">${fmtClock(sec)}</span></button><button type="button" class="btn sm ghost lv-clk-r" data-act="lvTimerReset" data-id="${esc(id)}" title="Reset turn timer to 4:00" aria-label="Reset turn timer">↺</button></span>`;
}
let wakeSentinel=null,wakeWant=false,wakeBusy=false,wakePageHidden=false;
const wakeAllowed=()=>wakeWant&&!wakePageHidden&&document.visibilityState==='visible';
function syncWakeLock(want){
  wakeWant=!!want;
  if(!wakeAllowed()){if(wakeSentinel){const s=wakeSentinel;wakeSentinel=null;s.release().catch(()=>{})}return}
  if(wakeSentinel||wakeBusy||!navigator.wakeLock?.request)return;
  wakeBusy=true;
  navigator.wakeLock.request('screen').then(s=>{
    wakeBusy=false;
    if(!wakeAllowed()){s.release().catch(()=>{});return}
    wakeSentinel=s;
    s.addEventListener('release',()=>{if(wakeSentinel===s)wakeSentinel=null});
  }).catch(()=>{wakeBusy=false});
}
document.addEventListener('visibilitychange',()=>syncWakeLock(wakeWant));
window.addEventListener('pagehide',()=>{wakePageHidden=true;syncWakeLock(wakeWant)});
window.addEventListener('pageshow',()=>{wakePageHidden=false;syncWakeLock(wakeWant)});
function liveRosterFold(m,s,list,{open=false,attr='data-lvfold',idPre='lvfold',title='Roster',withCrest=false}={}){
  const deadSet=new Set(),outSet=new Set(),sentSet=new Set(),stMap=new Map();
  const addSt=(pid,k)=>{if(!pid)return;const x=stMap.get(pid)||{td:0,cas:0,cp:0,int:0};x[k]++;stMap.set(pid,x)};
  for(const e of list){
    if((e.t==='cas'||e.t==='inj'||e.t==='ccas'||(e.t==='surf'&&e.out)||(e.t==='foul'&&e.out))&&e.vpid){if(e.out==='dead')deadSet.add(e.vpid);else if(e.out)outSet.add(e.vpid)}
    if((e.t==='sent'||(e.t==='foul'&&e.sent))&&e.pid)sentSet.add(e.pid);
    if(e.pid&&(e.t==='cas'?e.spp!==false:['td','cp','int'].includes(e.t)))addSt(e.pid,e.t);
  }
  if(isLfx(m)){
    const X=mSide(m,s),entries=lfxRosterEntries(m,s);
    if(!X.L&&!entries.length)return '';
    let outN=0,fitN=0;
    for(const p of entries){const dead=deadSet.has(p.pid),out=!dead&&outSet.has(p.pid),sent=sentSet.has(p.pid);if(dead||out||sent)outN++;else fitN++}
    return `<details class="plfold" id="${idPre}-${s}" ${attr}="${s}"${open?' open':''}><summary><h4>${withCrest?X.crest(18):''}${esc(title)}</h4><span class="plfold-sum"><span class="pill">${fitN} fit</span>${outN?`<span class="pill red">${outN} out</span>`:''}</span></summary>
    ${entries.length?`<div class="plist" role="list" aria-label="Roster for ${esc(X.name)}">${entries.map(p=>lfxPlRow(p,{dead:deadSet.has(p.pid),out:outSet.has(p.pid),sent:sentSet.has(p.pid),st:stMap.get(p.pid)})).join('')}</div>`:'<p class="mute small" style="padding:10px 12px;margin:0">No players on this team list.</p>'}</details>`;
  }
  const tid=tidOf(m,s),t=T(tid);if(!t)return '';
  const act=roster(tid).filter(pActive);
  let mngN=0,outN=0,fitN=0,jmN=0;
  for(const p of act){
    const mng=pst(p.id).mng,dead=deadSet.has(p.id),out=!dead&&outSet.has(p.id),sent=sentSet.has(p.id);
    if(mng)mngN++;if(dead||out||sent)outN++;if(!mng&&!dead&&!out&&!sent)fitN++;if(p.journeyman)jmN++;
  }
  return `<details class="plfold" id="${idPre}-${s}" ${attr}="${s}"${open?' open':''}><summary><h4>${withCrest?crest(t,18):''}${esc(title)}</h4><span class="plfold-sum"><span class="pill">${fitN} fit</span>${outN?`<span class="pill red">${outN} out</span>`:''}${mngN?`<span class="pill red">${mngN} MNG</span>`:''}${jmN?`<span class="pill gold">${jmN} JM</span>`:''}</span></summary>
  ${act.length?`<div class="plist" role="list" aria-label="Roster for ${esc(t.name)}">${act.map(p=>plRow(p,{dead:deadSet.has(p.id),out:outSet.has(p.id),sent:sentSet.has(p.id),st:stMap.get(p.id)})).join('')}</div>`:'<p class="mute small" style="padding:10px 12px;margin:0">No players on the roster.</p>'}</details>`;
}
function canTtm(m,s){
  const sks=[];
  if(isLfx(m)){
    for(const p of lfxRosterEntries(m,s))sks.push([p.skBase,...(p.skExtra||[])].filter(Boolean).join(', '));
  }else{
    const tid=tidOf(m,s),t=T(tid);if(!t)return false;
    const pl=(m.pre&&m.pre['pl'+s.toUpperCase()])||null;
    for(const p of roster(tid).filter(p=>pActive(p)&&(!pl||pl.includes(p.id)))){
      if(!pl&&pst(p.id).mng)continue;
      sks.push(pSkills(p).join(', '));
    }
    if(typeof STARS!=='undefined'){
      for(const ind of (t.inducements||[])){
        if(ind.mid&&ind.mid!==m.id)continue;
        const st=STARS.find(x=>x.n===ind.name);
        if(!st)continue;
        if(st.pair)for(const sub of st.pair)sks.push(sub.sk||'');
        else sks.push(st.sk||'');
      }
    }
  }
  let hasThrow=false,hasRight=false;
  for(const s0 of sks){
    if(/\b(throw|kick) team-?mate\b/i.test(s0))hasThrow=true;
    if(/\bright stuff\b/i.test(s0))hasRight=true;
  }
  return hasThrow&&hasRight;
}
const lvFantasyOn=()=>{try{return localStorage.getItem('bb.lvskin')==='fantasy'}catch{return false}};
function loadFantasyFonts(){if(document.getElementById('lvFantasyFonts'))return;const lk=document.createElement('link');lk.id='lvFantasyFonts';lk.rel='stylesheet';lk.href='https://fonts.googleapis.com/css2?family=Cinzel+Decorative:wght@700;900&family=Pirata+One&family=MedievalSharp&family=Crimson+Pro:ital,wght@0,500;0,600;0,700;1,500&display=swap';document.head.appendChild(lk)}
function liveMatchInfoStrip(m){
  const lfx=isLfx(m),pre=m.pre||{},chips=[];
  if(pre.weather){
    const wxRow=(typeof QR_WX!=='undefined'?QR_WX:[]).find(w=>w[1].toLowerCase()===String(pre.weather).toLowerCase());
    if(wxRow)chips.push(`<div class="lv-info-chip">${wxIcon(pre.weather,22)}<span><b>Weather · ${esc(pre.weather)}</b>${esc(wxRow[2])}</span></div>`);
  }
  if(pre.stadium){
    const st=stInfo(pre.stadium);
    chips.push(`<div class="lv-info-chip"><span><b>Stadium · ${esc(pre.stadium)}</b>${esc(st?.d||'Special stadium rule in effect.')}</span></div>`);
  }
  if(!lfx&&(int0(pre.ffH)||int0(pre.ffA))){
    const fh=int0(pre.ffH),fa=int0(pre.ffA);
    chips.push(`<div class="lv-info-chip"><span><b>Attendance · ${fh+fa}</b>${esc(mSideName(m,'h'))} FF ${fh} vs ${esc(mSideName(m,'a'))} FF ${fa}</span></div>`);
  }
  if(!lfx){
    const indBits=['h','a'].map(s=>{
      const t=T(tidOf(m,s)),L=matchInds(t,m.id);
      if(!L.length)return '';
      return `<b>${esc(t.name)}:</b> ${L.map(x=>(int0(x.qty)>1?int0(x.qty)+'× ':'')+esc(x.name)).join(', ')}`;
    }).filter(Boolean);
    if(indBits.length)chips.push(`<div class="lv-info-chip"><span><b>Inducements</b>${indBits.join(' · ')}</span></div>`);
    const objBits=['h','a'].map(s=>{
      const S_=s.toUpperCase(),ob=pre['obj'+S_];if(!ob?.name)return '';
      const show=!ob.hidden||canTeam(tidOf(m,s));
      return `${esc(mSideName(m,s))}: ${show?(ob.done?'✓ ':'')+esc(ob.name):'Secret objective set'}`;
    }).filter(Boolean);
    if(objBits.length)chips.push(`<div class="lv-info-chip"><span><b>Secret objectives</b>${objBits.join(' · ')}</span></div>`);
  }
  const when=[m.date?fmtDate(m.date):'',m.time||'',m.venue||''].filter(Boolean).join(' · ');
  if(when)chips.push(`<div class="lv-info-chip"><span><b>Match details</b>${esc(mLabelText(m))} · ${esc(when)}</span></div>`);
  return chips.length?`<div class="lv-info" aria-label="Match conditions and details">${chips.join('')}</div>`:'';
}
function liveStatsCard(m,list){
  const lfx=isLfx(m),H=mSide(m,'h'),A=mSide(m,'a'),L=m.live||{},c_=cfg();
  if(!lfx&&(!H.t||!A.t))return '';
  const tot=evTotals(list),rH=liveResOf(m,'h'),rA=liveResOf(m,'a');
  const sC={h:{cp:0,int:0,ttm:0,land:0,to:0,spp:0},a:{cp:0,int:0,ttm:0,land:0,to:0,spp:0}};
  const injs={h:[],a:[]},pMap={h:new Map(),a:new Map()};
  const addP=(s,pid,k)=>{if(!pid)return;const pm=pMap[s],x=pm.get(pid)||{td:0,cas:0,cp:0,int:0,ttm:0,land:0};x[k]++;pm.set(pid,x)};
  for(const e of list){
    if(e.t==='lore'||e.t==='dice'||e.t==='turn')continue;
    const s=e.team==='a'?'a':'h',o=other(s);
    if(e.t==='td'){addP(s,e.pid,'td')}
    else if(e.t==='cas'){if(e.pid&&(lfx||e.spp!==false))addP(s,e.pid,'cas');if(e.vpid&&e.out)injs[o].push({pid:e.vpid,kind:e.out})}
    else if(e.t==='inj'||e.t==='ccas'){if(e.vpid&&e.out)injs[s].push({pid:e.vpid,kind:e.out});if(e.to)sC[s].to++}
    else if(e.t==='surf'){if(e.vpid&&e.out)injs[o].push({pid:e.vpid,kind:e.out})}
    else if(e.t==='cp'){sC[s].cp++;addP(s,e.pid,'cp')}
    else if(e.t==='int'){sC[s].int++;addP(s,e.pid,'int');if(e.to)sC[o].to++}
    else if(e.t==='ttm'){sC[s].ttm++;if(e.land&&e.superb!==false)addP(s,e.pid,'ttm');if(e.land){sC[s].land++;addP(s,e.tpid,'land')}if(e.to)sC[s].to++}
    else if(e.t==='to'){sC[s].to++}
    else if(e.t==='foul'){if(e.vpid&&e.out)injs[o].push({pid:e.vpid,kind:e.out});if(e.sent&&e.to)sC[s].to++}
    else if(e.t==='sent'&&e.to){sC[s].to++}
  }
  const sppFor=(s,st)=>{if(lfx)return 0;const br=!!T(tidOf(m,s))?.brutes;return int0(st.td)*(br?c_.spp.bruteTd:c_.spp.td)+int0(st.cas)*(br?c_.spp.bruteCas:c_.spp.cas)+int0(st.cp)*c_.spp.cp+int0(st.int)*c_.spp.int+int0(st.ttm)*c_.spp.ttm+int0(st.land)*c_.spp.land};
  for(const s of ['h','a'])for(const st of pMap[s].values())sC[s].spp+=sppFor(s,st);
  const injHtml=s=>{
    const arr=injs[s];if(!arr.length)return '<span class="mute">None</span>';
    const chips=arr.slice(0,4).map(j=>{const nm=lfx?j.pid:(P(j.pid)?.name||'Unknown');return `<span class="tp-inj${j.kind==='dead'?' dead':''}" title="${esc(nm+' — '+(INJ[j.kind]||j.kind))}">${esc(nm)} <b>${esc(INJ_SHORT[j.kind]||j.kind)}</b></span>`}).join('');
    return `<span class="tp-injs${s==='a'?' r':''}">${chips}${arr.length>4?`<span class="tp-sub">+${arr.length-4}</span>`:''}</span>`;
  };
  const row=(l,hv,av)=>`<div class="tape-row"><span class="tv h">${hv}</span><span class="tl">${l}</span><span class="tv a">${av}</span></div>`;
  const rows=[
    row('Touchdowns',tot.hs,tot.as),
    row('Casualties caused',tot.hcas,tot.acas),
    row('Completed passes',sC.h.cp,sC.a.cp),
    (sC.h.int||sC.a.int)?row('Interceptions',sC.h.int,sC.a.int):'',
    (sC.h.ttm||sC.a.ttm)?row('Throw team-mate',`${sC.h.ttm}${sC.h.land?` (${sC.h.land} landed)`:''}`,`${sC.a.ttm}${sC.a.land?` (${sC.a.land} landed)`:''}`):'',
    row('Turnovers',sC.h.to,sC.a.to),
    row('Re-rolls used',`${rH.rrUsed} <span class="tp-sub">(${rH.rr} left)</span>`,`<span class="tp-sub">(${rA.rr} left)</span> ${rA.rrUsed}`),
    (tot.hfoul||tot.afoul)?row('Fouls',tot.hfoul,tot.afoul):'',
    (tot.hsent||tot.asent)?row('Sent off',tot.hsent,tot.asent):'',
    (tot.hsurf||tot.asurf)?row('Crowd surfs',tot.hsurf,tot.asurf):'',
    (tot.hpray||tot.apray)?row('Prayers to Nuffle',tot.hpray,tot.apray):'',
    row('Injuries suffered',injHtml('h'),injHtml('a')),
    !lfx?row('SPP earned',`${sC.h.spp} SPP`,`${sC.a.spp} SPP`):'',
  ].filter(Boolean).join('');
  const hasK=k=>[...pMap.h.values(),...pMap.a.values()].some(st=>int0(st[k])>0);
  const keys=['td','cas',...['cp','int','ttm','land'].filter(hasK)];
  const colLbl=k=>k==='land'?'Lnd':STATLBL[k];
  const pBox=s=>{
    const X=s==='h'?H:A;
    const entries=[...pMap[s].entries()].map(([pid,st])=>({pid,st,spp:sppFor(s,st)})).sort((x,y)=>y.spp-x.spp||y.st.td-x.st.td||y.st.cas-x.st.cas);
    const body=entries.length
      ?`<div class="scroll"><table><thead><tr><th>Player</th>${keys.map(k=>`<th class="n">${colLbl(k)}</th>`).join('')}${lfx?'':'<th class="n">SPP</th>'}</tr></thead><tbody>${entries.map(({pid,st,spp})=>`<tr><td>${lfx?`<b>${esc(pid)}</b>`:(P(pid)?plink(pid):esc(pid))}</td>${keys.map(k=>`<td class="n">${int0(st[k])||''}</td>`).join('')}${lfx?'':`<td class="n"><b>${spp||''}</b></td>`}</tr>`).join('')}</tbody></table></div>`
      :'<p class="tiny mute" style="margin:4px 0 0">No individual player actions logged yet.</p>';
    return `<div class="lv-pbox"><div class="lv-pbox-h"><span>${X.crest(18)}${esc(X.name)}</span><span class="tiny mute">${entries.length} active</span></div>${body}</div>`;
  };
  const on=isAnyLive(m.id);
  const sub=on?`${int0(L.half)===2?'2nd half':'1st half'} · Turn ${liveTurnOf(L,L.active||'')}/8`:(mPhase(m)==='post'?'Post-game':'Finished');
  return `<section class="card sec tape lv-stats"><div class="row between"><h3>${hico('scales','Live match statistics')}</h3><span class="pill">${esc(sub)}</span></div>
  <div class="tape-head"><span class="tape-side">${H.crest(24)}<span>${esc(H.name)}</span></span><span class="tiny mute">STATS</span><span class="tape-side r"><span>${esc(A.name)}</span>${A.crest(24)}</span></div>
  <div class="tape-rows">${rows}</div>
  <div class="grid g2 lv-pstats">${pBox('h')}${pBox('a')}</div></section>`;
}
function vLive(id){
  const m=MA(id);if(!m)return `<div class="empty">This match doesn't exist. <a class="btn sm" href="#fixtures">Back to fixtures</a></div>`;
  const lfx=isLfx(m),L=m.live||{},on=lfx?lfxLive(m):!!L.on,ed=canAnyMatch(m)&&on,watch=!ed&&on,list=evList(),pendBuf=ed?turnBufOf(m):[],allEv=ed?evAll(m):list,tot=evTotals(allEv),feed=list.filter(e=>e.t!=='lore'),loreN=loreItems().length,fanOn=lvFantasyOn();
  if(!on&&!list.length)return `<p><a href="#${lfx?'fixtures':'match-'+esc(id)}" class="btn sm back">← ${lfx?'Matches':'Match'}</a></p><div class="empty">This match isn't being played live right now.${!lfx&&canMatch(m)&&m.status!=='played'?` <a href="#pre-${esc(id)}">Start the pre-game</a>.`:''}</div>`;
  const u=liveUi[id]||(liveUi[id]={});
  const curAct=L.active||'';
  if(curAct&&curAct!==u.lastActive){
    if(u.lastActive&&u.lastActive!==curAct)u.slideDir=curAct==='a'?'l':'r';
    u.mSide=curAct;u.lastActive=curAct;
  }else if(!curAct&&u.lastActive)u.lastActive='';
  const canSide=s=>lfx?(!!S.me.id&&mSide(m,s).L?.ownerId===S.me.id):canTeam(tidOf(m,s));
  const defSide=curAct||(!canSide('h')&&canSide('a')?'a':'h');
  const actSide=curAct||u.mSide||defSide;
  const oppSide=other(actSide);
  const undoHit=ed?lastUndoableEv(m):null;
  const undoTip=undoHit?`Undo last event: ${evShortLabel(undoHit.ev,m)}`:'Nothing to undo yet';
  const undoBtn=cls=>`<button type="button" class="${cls}" data-act="lvUndo" data-id="${esc(id)}"${undoHit?'':' disabled'} title="${esc(undoTip)}">${ICO.undo}<span>Undo</span></button>`;
  const feedN=feed.length+pendBuf.length+loreN;
  const fRight=`<button type="button" class="btn sm fbact" data-act="lvDrawer" data-id="${esc(id)}" data-tab="roster" data-tog="1" aria-controls="lvDrawer" aria-expanded="${!!u.drawer&&u.dTab==='roster'}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8.5" r="3"/><path d="M3.5 18.5c.4-3 2.6-4.5 5.5-4.5s5.1 1.5 5.5 4.5"/><circle cx="17" cy="9.5" r="2.3"/><path d="M16.5 14c2.1.2 3.8 1.4 4.2 4.5"/></svg><span>Roster</span></button><button type="button" class="btn sm fbact" data-act="lvDrawer" data-id="${esc(id)}" data-tab="menu" data-tog="1" aria-controls="lvDrawer" aria-expanded="${!!u.drawer&&u.dTab!=='roster'}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6.5h16M4 12h16M4 17.5h16"/></svg><span>Menu</span></button>`;
  const poss=n=>/s$/i.test(n)?n+'’':n+'’s';
  const tp=ed&&u.toPrompt?`<div class="to-prompt sec" role="alert" aria-live="assertive"><div class="to-prompt-main">${evIcon('to')}<div class="to-prompt-txt"><b>Turnover! ${u.toPrompt.nextTeam?`Turn advanced to ${esc(u.toPrompt.nextTeam)}`:`End of the ${u.toPrompt.half===2?'match':'half'}`}</b><span>${esc(u.toPrompt.why)} ended ${esc(poss(u.toPrompt.prevTeam))} turn.${u.toPrompt.nextTeam?` Now <b>${esc(u.toPrompt.nextTeam)} · Turn ${int0(u.toPrompt.nextTurn)}/8</b>.`:''}</span></div></div><button type="button" class="btn sm" data-act="toPromptOff" data-id="${esc(id)}">Got it</button></div>`:'';
  const slideDir=u.slideDir||'';if(slideDir)u.slideDir='';
  const sideTitle=s=>{const X=mSide(m,s);if(!lfx)return tl(X.id,28);const inner=`${X.crest(28)}<span>${esc(X.name)}${X.race?` <span class="trace">(${esc(X.race)})</span>`:''}</span>`;return X.href?`<a class="tlink crh" href="${esc(X.href)}">${inner}</a>`:`<span class="tlink crh">${inner}</span>`};
  const mQuick=ed?`<div class="lv-mquick">${isCoach()?`<button type="button" class="btn lv-mq-lore" data-act="loreAdd" data-id="${esc(id)}">${evIcon('lore')}<span>Lore &amp; photo</span></button>`:''}${undoBtn('btn lv-undo')}${lvClkHtml(id)}<button type="button" class="btn" data-act="lvDrawer" data-id="${esc(id)}" data-tab="feed"><span>Feed${feedN?` (${feedN})`:''}</span></button>${lfx?`<button type="button" class="btn pri" data-act="lfxEnd" data-id="${esc(id)}">End game</button>`:''}</div>`:'';
  const watchSide=s=>{const X=mSide(m,s),S_=s.toUpperCase(),prayers=allEv.filter(e=>e.t==='prayer'&&e.team===s);
    return `<section class="card lv lv-watch" data-side="${s}"><div class="row between lv-head"><h3>${sideTitle(s)}</h3><span class="row lv-badges">${liveApoChip(m,s,false)}<span class="pill">${s==='h'?'Home':'Away'}</span></span></div>
    <div class="turn lv-hud${L.active===s?' on':''}"><div class="lv-turn"><span>${L.active===s?'<b class="tnow">Their turn</b><span class="tsep"> · </span>':''}Turn <b data-mnum="lv-turn-${s}">${int0(L['turn'+S_])}</b>/8</span></div>${liveRrBox(m,s,false)}</div>
    ${liveResExtra(m,s,false)}
    ${prayers.length?`<div class="lv-prayers">${prayers.map(p=>`<span class="lv-pray" title="${esc(p.desc||p.name)}${p.text?' · '+esc(p.text):''}">${ICO.pray} ${esc(p.name||'Prayer')}${p.text?` <span class="tiny mute">(${esc(p.text)})</span>`:''}</span>`).join('')}</div>`:''}
    ${(lfx?X.L:X.t)?liveRosterFold(m,s,allEv,{open:!!u['roOpen'+S_],attr:'data-lvfold',idPre:'lvfold',title:'Roster'}):''}</section>`};
  const activeCockpit=()=>{
    const s=actSide,o=oppSide,X=mSide(m,s),O=mSide(m,o),S_=s.toUpperCase(),OS_=o.toUpperCase(),ttmOk=canTtm(m,s);
    const prayers=allEv.filter(e=>e.t==='prayer'&&e.team===s);
    const oppPrayers=allEv.filter(e=>e.t==='prayer'&&e.team===o);
    const rOpp=liveResOf(m,o);
    const sc=slideDir?` lv-slide-${slideDir}`:'';
    const betweenSwitch=!curAct?`<div class="lv-switch" role="tablist" aria-label="Switch team between drives">${['h','a'].map(sd=>{const Z=mSide(m,sd),ZS=sd.toUpperCase();return `<button type="button" class="btn sm" role="tab" data-act="lvTab" data-id="${esc(id)}" data-s="${sd}" aria-pressed="${s===sd}" aria-selected="${s===sd}" title="${esc(Z.name)}">${Z.crest(18)}<span class="lv-mt-nm">${tDisp(Z.name)}</span><span class="lv-sw-t">T${int0(L['turn'+ZS])}/8</span></button>`}).join('')}</div>`:'';
    const oppActs=[
      ['int','Opponent intercepts','Opponent intercepts a pass (awards INT & causes a turnover)'],
      ['cas','Opponent casualty','Opponent causes a casualty (e.g. Skull or Both Down on a block)'],
      ['td','Opponent TD','Opponent scores a touchdown during this turn (e.g. pushed into end zone or bounce)'],
      ['cp','Dump-Off pass','Opponent completes a Dump-Off pass when blocked'],
      ['inj','Opponent injury','Opponent suffers a non-block injury (e.g. Trapdoor, Throw a Rock, Pitch Invasion — no turnover)']
    ];
    return `<section class="card lv lv-active${sc}" data-side="${s}" style="--tc:${col(X.col,'#1b5a35')}">
    ${betweenSwitch}
    <div class="row between lv-head"><h3>${sideTitle(s)}</h3><span class="row lv-badges">${liveApoChip(m,s,ed)}<span class="pill">${s==='h'?'Home':'Away'}</span></span></div>
    <div class="turn lv-hud${curAct===s?' on':''}"><div class="lv-turn"><span>${curAct===s?'<b class="tnow">Their turn</b><span class="tsep"> · </span>':''}Turn <b data-mnum="lv-turn-${s}">${int0(L['turn'+S_])}</b>/8</span>${curAct===s?`<span class="row lv-tbtns"><button class="btn sm" data-act="turnBack" data-id="${esc(id)}" title="Roll back this turn (events from this turn won’t be logged)" aria-label="Previous turn">↶</button><button class="btn sm pri" data-act="endTurn" data-id="${esc(id)}">End turn</button></span>`:''}</div>${liveRrBox(m,s,ed)}</div>
    ${liveResExtra(m,s,ed)}
    ${prayers.length?`<div class="lv-prayers">${prayers.map(p=>`<span class="lv-pray" title="${esc(p.desc||p.name)}${p.text?' · '+esc(p.text):''}">${ICO.pray} ${esc(p.name||'Prayer')}${p.text?` <span class="tiny mute">(${esc(p.text)})</span>`:''}</span>`).join('')}</div>`:''}
    <div class="evb">${[['td','Touchdown'],['cas','Casualty'],['cp','Completed pass'],['ttm','Throw team-mate'],['foul','Foul'],['surf','Crowd surf']].map(([k,l])=>{const dis=k==='ttm'&&!ttmOk;return `<button class="btn" data-act="ev" data-id="${esc(id)}" data-k="${k}" data-s="${s}"${dis?' disabled title="This team needs a player with Throw/Kick Team-mate and a player with Right Stuff"':''}>${evIcon(k)}<span>${l}</span></button>`}).join('')}</div>
    ${curAct===s?`<div class="torow"><button class="btn tobtn" data-act="turnover" data-id="${esc(id)}" data-s="${s}">${evIcon('to')}<span>Turnover</span></button></div>`:''}
    <div class="evb-sub">${[['inj','Own injury'],['sent','Sent off']].map(([k,l])=>`<button class="btn" data-act="ev" data-id="${esc(id)}" data-k="${k}" data-s="${s}">${evIcon(k)}<span>${l}</span></button>`).join('')}</div>
    </section>
    <section class="card lv-opp" data-opp="${o}" style="--oc:${col(O.col,'#4a5b52')}">
      <div class="lv-opp-h">
        <div class="lv-opp-who">${O.crest(20)}<span class="lv-opp-lbl"><span class="lv-opp-k">Opponent</span><b title="${esc(O.name)}">${tDisp(O.name)}</b></span></div>
        <div class="lv-opp-res"><span class="pill" title="${esc(O.name)} turn">T<b data-mnum="lv-turn-${o}">${int0(L['turn'+OS_])}</b>/8</span><span class="pill" title="${esc(O.name)} re-rolls left">${rOpp.rr} RR</span>${rOpp.bribeMax?`<span class="pill" title="${esc(O.name)} bribes left">${rOpp.bribeLeft} Bribe${rOpp.bribeLeft===1?'':'s'}</span>`:''}${liveApoChip(m,o,ed)}${rOpp.prayMax?`<button type="button" class="btn xs" data-act="ev" data-id="${esc(id)}" data-k="prayer"${rOpp.prayLeft?'':' disabled'} data-s="${o}" title="Roll or record a Prayer to Nuffle (${rOpp.prayLeft} of ${rOpp.prayMax} left)">${ICO.pray}<span>Prayer (${rOpp.prayLeft})</span></button>`:''}</div>
      </div>
      ${oppPrayers.length?`<div class="lv-prayers lv-opp-prayers">${oppPrayers.map(p=>`<span class="lv-pray" title="${esc(p.desc||p.name)}${p.text?' · '+esc(p.text):''}">${ICO.pray} ${esc(p.name||'Prayer')}${p.text?` <span class="tiny mute">(${esc(p.text)})</span>`:''}</span>`).join('')}</div>`:''}
      <div class="lv-opp-acts">${oppActs.map(([k,l,tip])=>`<button type="button" class="btn lv-opp-btn" data-act="ev" data-id="${esc(id)}" data-k="${k}" data-s="${o}" title="${esc(tip)}">${evIcon(k)}<span>${l}</span></button>`).join('')}</div>
    </section>
    ${mQuick}`;
  };
  const rostersBar=ed?(()=>{
    const items=['h','a'].map(sd=>{const Z=mSide(m,sd);return (lfx?Z.L:Z.t)?liveRosterFold(m,sd,allEv,{open:!!u['roOpen'+sd.toUpperCase()],attr:'data-lvfold',idPre:'lvfold',title:`${Z.name} roster`,withCrest:true}):''}).filter(Boolean);
    return items.length?`<div class="grid g2 lv-rosters">${items.join('')}</div>`:'';
  })():'';
  const dTab=u.dTab||'menu';
  const pendLbl=L.active?`This turn · H${int0(L.half)||1} T${int0(L['turn'+L.active.toUpperCase()])}`:`Pending · H${int0(L.half)||1}`;
  const pendHtml=pendBuf.length?`<div class="fe-turn"><div class="fe-th"><span>${esc(pendLbl)}</span><span class="tiny mute">Logs to timeline when turn ends</span></div>${pendBuf.slice().reverse().map(e=>`<div class="fe fe-pend"><span>${evText(e,m)}</span><button class="btn sm ghost" data-act="evDel" data-id="${esc(id)}" data-i="${esc(e.id)}" data-buf="1" aria-label="Undo">Undo</button></div>`).join('')}</div>`:'';
  const feedRows=feed.slice().reverse().map(e=>`<div class="fe"><span>${evText(e,m)}</span>${ed&&e.t!=='turn'&&(adminUI()||!['dice','kick','wx'].includes(e.t))?`<button class="btn sm ghost" data-act="evDel" data-id="${esc(id)}" data-i="${esc(e.id)}" data-label="Undo" aria-label="Undo">Undo</button>`:''}</div>`).join('');
  const feedHtml=(pendHtml||feedRows)?`<div class="card feed" style="padding:4px 14px;margin-top:10px">${pendHtml}${feedRows}</div>`:'<div class="empty" style="margin-top:10px">No events logged yet.</div>';
  let drawerHtml='';
  if(u.drawer){
    const rSides=actSide==='a'?['a','h']:['h','a'];
    const body=dTab==='roster'?rSides.map(s=>liveRosterFold(m,s,allEv,{open:u['dRoOpen'+s.toUpperCase()]??(s===actSide),attr:'data-lvdfold',idPre:'lvdfold',title:`${mSideName(m,s)} roster`,withCrest:true})).join(''):
      dTab==='feed'?`${loreSection(m,'live')}<section><div class="row between"><h3>Match feed</h3>${ed?undoBtn('btn sm lv-undo'):''}</div>${feedHtml}</section>`:
      `${ed?`<div class="lvdraw-sec"><h4>Match actions</h4><div class="lvdraw-tools">${isCoach()?`<button type="button" class="btn pri" data-act="loreAdd" data-id="${esc(id)}">${evIcon('lore')}<span>Lore &amp; photo</span></button>`:''}${undoBtn('btn lv-undo')}${!fullTime(m)&&!halfTime(m)?`<button type="button" class="btn" data-act="kickoff" data-id="${esc(id)}">${ICO.ball}<span>Kick-off</span></button>`:''}<button type="button" class="btn" data-act="wxChange" data-id="${esc(id)}">Change weather</button><button type="button" class="btn" data-act="ev" data-id="${esc(id)}" data-k="note" data-s="${actSide}">${evIcon('note')}<span>Add note</span></button>${lfx?`<button type="button" class="btn pri" data-act="lfxEnd" data-id="${esc(id)}">End game</button>`:''}</div></div>`:''}
      <div class="lvdraw-sec"><h4>Reference &amp; theme</h4><div class="lvdraw-tools"><button type="button" class="btn" data-act="passChart">${ICO.ball}Quick reference</button><button type="button" class="btn" data-act="oddsCalc">${ICO.dice}Odds</button><button type="button" class="btn lv-skin-btn${fanOn?' on':''}" data-act="lvSkin" data-id="${esc(id)}" aria-pressed="${fanOn}">⚔ ${fanOn?'Standard look':'Fantasy mode'}</button></div></div>
      ${ed?`<div class="lvdraw-sec"><h4>Dice roller</h4><div class="lvdraw-dice">${['d3','d6','2d6','d8','d16'].map(k=>`<button type="button" class="btn" data-act="dice" data-id="${esc(id)}" data-k="${k}">${k.toUpperCase()}</button>`).join('')}</div><span class="dice">${esc(diceLast[id]||'')}</span></div>
      <div class="lvdraw-danger">${lfx?'':fullTime(m)?'':`<button type="button" class="btn dng" data-act="forfeit" data-id="${esc(id)}">Forfeit…</button>`}<button type="button" class="btn dng" data-act="cancelLive" data-id="${esc(id)}">Cancel live match</button></div>`:''}`;
    drawerHtml=`<div class="lvdraw-back" data-act="lvDrawer" data-id="${esc(id)}" data-tab="close" aria-hidden="true"></div>
    <aside id="lvDrawer" class="lvdraw" role="dialog" aria-modal="true" aria-label="Match roster and menu">
      <div class="lvdraw-h"><div class="lvdraw-tabs" role="tablist"><button type="button" class="btn" role="tab" data-act="lvDrawer" data-id="${esc(id)}" data-tab="roster" aria-selected="${dTab==='roster'}">Roster</button><button type="button" class="btn" role="tab" data-act="lvDrawer" data-id="${esc(id)}" data-tab="menu" aria-selected="${dTab==='menu'}">Menu</button><button type="button" class="btn" role="tab" data-act="lvDrawer" data-id="${esc(id)}" data-tab="feed" aria-selected="${dTab==='feed'}">Feed${feedN?` (${feedN})`:''}</button></div><button type="button" class="btn lvdraw-x" data-act="lvDrawer" data-id="${esc(id)}" data-tab="close" aria-label="Close drawer">✕</button></div>
      <div class="lvdraw-b">${body}</div>
    </aside>`;
  }
  const wxk=liveWxKey(m.pre?.weather);
  const headSide=(s,right)=>{const X=mSide(m,s),e=X.crest(34),tag=lfx?(X.race?`<span class="trace">(${esc(X.race)})</span>`:''):raceFormTag(X.id);
    const inner=(right?'':e)+`<span class="tnn">${tDisp(X.name)}${tag}</span>`+(right?e:'');
    return X.href?`<a class="tn${right?' r':''}" href="${esc(X.href)}" title="${esc(X.name)}">${inner}</a>`:`<span class="tn${right?' r':''}" title="${esc(X.name)}">${inner}</span>`};
  const backBtn=`<a href="#${lfx?'fixtures':'match-'+esc(id)}" class="btn sm back">← ${lfx?'Matches':'Match'}</a>`;
  const skinBtn=`<button type="button" class="btn sm lv-skin-btn${fanOn?' on':''}" data-act="lvSkin" data-id="${esc(id)}" aria-pressed="${fanOn}" title="Toggle medieval Fantasy Tavern theme">⚔ ${fanOn?'Standard':'Fantasy'}</button>`;
  const endBtn=lfx?`<button class="btn pri" data-act="lfxEnd" data-id="${esc(id)}">End game</button>`:fullTime(m)?'':`<button class="btn sm ghost forf" data-act="forfeit" data-id="${esc(id)}" title="A team gives up before the 16 turns are played">Forfeit…</button>`;
  const topBar=ed?`<div class="row nofl lvtop lvtools">${backBtn}${isCoach()?`<button class="btn lv-tool-lore" data-act="loreAdd" data-id="${esc(id)}">${evIcon('lore')}<span>Lore &amp; photo</span></button>`:''}${undoBtn('btn sm lv-undo')}<button class="btn" data-act="ev" data-id="${esc(id)}" data-k="note" data-s="${actSide}">${evIcon('note')}<span>Add note</span></button><button class="btn sm" data-act="passChart" title="Quick reference">${ICO.ball}Quick ref</button><button class="btn sm" data-act="oddsCalc">${ICO.dice}Odds</button>${lvClkHtml(id)}<span class="row dicebar">${['d3','d6','2d6','d8','d16'].map(k=>`<button class="btn sm" data-act="dice" data-id="${esc(id)}" data-k="${k}">${k.toUpperCase()}</button>`).join('')}<span id="diceOut" class="dice">${esc(diceLast[id]||'')}</span></span><span class="row lvtop-end">${skinBtn}${endBtn}</span></div>`:`<div class="row nofl lvtop">${backBtn}<button class="btn sm" data-act="passChart" title="Quick reference">${ICO.ball}Quick ref</button><button class="btn sm" data-act="oddsCalc">${ICO.dice}Odds</button><span class="row lvtop-end">${skinBtn}</span></div>`;
  const watchCtx=watch&&!lfx?(()=>{const tpCard=matchPreviewCard(m),h2=h2hCard(m);return tpCard||h2?`<details class="card sec scout-fold lv-ctx"><summary><span>Matchup, scouting &amp; head-to-head</span><span class="tiny mute">Expand</span></summary><div class="lv-ctx-in">${tpCard}${h2}</div></details>`:''})():'';
  const feedLoreBlock=`<div class="${ed?'':'grid g2 sec '}feedlore${on?' lv-on':''}${watch?' lv-watch':''}"><section><div class="row between"><h3>Match feed</h3>${ed?`<button class="btn sm dng" data-act="cancelLive" data-id="${esc(id)}">Cancel live match</button>`:''}</div>
  ${feedHtml}</section>
  ${loreSection(m,'live')}</div>`;
  return `${flowBar(m,'live',`${tot.hs}–${tot.as}`,fRight)}${topBar}
  <div class="big mhead live night${lfx?' lfxhead':''}" data-mk="${lfx?'lists':kindOf(m)}"${wxk?` data-wx="${wxk}"`:''} style="--hc:${col(mSide(m,'h').col,'#60a5fa')};--ac:${col(mSide(m,'a').col,'#34d399')}"><span class="dsc" data-sc="h">${tot.hs}</span>${headSide('h',true)}<span class="sc tbd">vs</span>${headSide('a',false)}<span class="dsc" data-sc="a">${tot.as}</span>
  <div class="meta row" style="justify-content:center;gap:8px">${mkTag(m)}${on?'<span class="livepill">Live</span>':''}<span>${int0(L.half)===2?'2nd half':'1st half'} · casualties ${tot.hcas}–${tot.acas}${on?'':' · Finished'}</span>${wxBadge(m.pre?.weather)}${stBadge(m.pre?.stadium)}${ed?`<button class="btn sm" data-act="wxChange" data-id="${esc(id)}">Change weather</button>`:''}</div></div>
  ${watch?liveMatchInfoStrip(m):''}
  ${ed?kickPrompt(m,allEv):''}${ed?turnPrompt(m):''}${tp}
  ${ed?`<div class="sec lv-work"><div class="lv-main">${activeCockpit()}${rostersBar}</div><div class="lv-side">${feedLoreBlock}</div></div>`:''}
  ${watch?`<div class="grid g2 sec lvgrid lv-watch">${watchSide('h')}${watchSide('a')}</div>`:''}
  ${watch||(!on&&list.length)?matchTimelineCard(m,{live:true}):''}
  ${watch||(!on&&list.length)?liveStatsCard(m,list):''}
  ${!ed?feedLoreBlock:''}
  ${watchCtx}
  ${!canAnyMatch(m)&&on?'<p class="tiny mute sec">You’re watching. This page updates by itself as the coaches log the game.</p>':''}${drawerHtml}`;
}
const isLiveRoute=r=>r.v==='live'||(r.v==='lfx'&&lfxLive(S.lfx.get(r.id)));
document.addEventListener('toggle',e=>{const el=e.target,r=route();if(!isLiveRoute(r))return;
  if(el.dataset?.lvfold){const u=liveUi[r.id]||(liveUi[r.id]={});u['roOpen'+el.dataset.lvfold.toUpperCase()]=el.open}
  else if(el.dataset?.lvdfold){const u=liveUi[r.id]||(liveUi[r.id]={});u['dRoOpen'+el.dataset.lvdfold.toUpperCase()]=el.open}},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const r=route();if(isLiveRoute(r)&&liveUi[r.id]?.drawer){liveUi[r.id].drawer=false;schedule()}}});
function plOpts(m,s,blank){
  if(isLfx(m))return [['',blank],...lfxRosterEntries(m,s).map(p=>[p.pid,p.pid])];
  const pl=(m.pre&&m.pre['pl'+s.toUpperCase()])||null;const list=roster(tidOf(m,s)).filter(p=>pActive(p)&&(!pl||pl.includes(p.id)));return [['',blank],...list.map(p=>[p.id,`#${p.num??''} ${p.name}`])];
}
function evForm(id,k,s){
  const m=MA(id);if(!m)return;
  const lfx=isLfx(m),o=other(s),L=m.live||{},tn=esc(mSideName(m,s)),onm=esc(mSideName(m,o));
  const turnKey=l=>[int0(l.half)||1,l.active||'',int0(l.turnH),int0(l.turnA)].join(':');
  const openedTurn=turnKey(L);
  const eventError=()=>{
    if(!isAnyLive(id))return 'The match has ended, so nothing more can be logged.';
    const current=MA(id);
    if(turnKey(current.live||{})!==openedTurn)return 'The turn changed. Close this form and check the match feed before logging another event.';
    if(k==='prayer'){
      if(!EV.ready||EV.mid!==id)return 'Wait for the match log to load.';
      if(!liveResOf(current,s).prayLeft)return 'No prayers left for this team.';
    }
    return '';
  };
  const problem=eventError();
  if(problem)return toast(problem);
  if(k==='ttm'&&!canTtm(m,s))return toast('This team needs a player with Throw/Kick Team-mate and a player with Right Stuff.');
  const injL=injOpts(),unk=lfx?'Unknown / not recorded':'Unknown / journeyman';
  const casRollUI=`<div class="full casroll"><button type="button" class="btn sm pri" id="casRollBtn">Roll on the casualty table (D16)</button><p class="small" id="casOut" style="margin:6px 0 0">Or pick the result yourself below.${adminUI()?'':' Once rolled, the result is locked.'}</p></div>`;
  const prayRollUI=`<div class="full casroll"><button type="button" class="btn sm pri" id="prayRollBtn">Roll Prayer to Nuffle (D16)</button><p class="small" id="prayDesc" style="margin:6px 0 0">Roll D16 or pick a prayer from the list below.</p></div>`;
  const defV=s==='a'?'a':'h',isOppInj=k==='inj'&&!!L.active&&L.active!==s;
  const surfCasUI=`<label class="full surf-tog-row"><input type="checkbox" name="surfCas" id="surfCasChk" class="lswitch"><span><b>Passed armour (caused a casualty)</b><small class="tiny mute">Toggle on to roll on the casualty table for the surfed player</small></span></label><div id="surfCasBox" class="full fields surf-cas-box" hidden>${casRollUI}${sel('Casualty result (D16)','out',injL,'bh','full')}</div>`;
  const body=k==='td'?sel('Scorer','pid',plOpts(m,s,unk),'','full'):
    k==='cp'?sel('Thrower','pid',plOpts(m,s,unk),'','full'):
    k==='int'?sel('Player','pid',plOpts(m,s,unk),'','full')+'<p class="full tiny mute">An interception causes a turnover and automatically advances to the opponent’s turn.</p>':
    k==='ttm'?sel('Thrower','pid',plOpts(m,s,'Unknown'),'','full')+sel('Thrown player','tpid',plOpts(m,s,'Unknown'),'','full')+`<div class="full">${chk('Landed safely','land',true)}${chk('Superb throw (thrower earns 1 SPP if landed)','superb',true)}${chk('Caused a turnover if failed landing','ttmTo',true)}</div>`+'<p class="full tiny mute">In Third Season, the thrower earns 1 SPP only on a Superb throw where the thrown player lands safely. Untick “Caused a turnover” if a failed landing did not knock down a team-mate or drop the ball.</p>':
    k==='cas'?sel(`${tn} player who caused it`,'pid',plOpts(m,s,'No player (crowd, foul, other)'),'','full')+(lfx?'':`<div class="full">${chk('Earns Star Player Points','spp',true)}</div>`)+sel(`Injured ${onm} player`,'vpid',plOpts(m,o,unk),'','full')+casRollUI+sel('Casualty result (D16)','out',injL,'bh','full'):
    k==='inj'?sel(`Injured ${tn} player`,'vpid',plOpts(m,s,unk),'','full')+casRollUI+sel('Result (D16)','out',injL,'bh','full')+`<p class="full tiny mute">${isOppInj?'For injuries on the defending team with no opposing player to credit (such as a Trapdoor, Throw a Rock, or Pitch Invasion). Records the injury with no SPP and no turnover.':'For injuries with no opposing player to credit (such as a failed dodge or rush). These don’t count as casualties caused, and cause a turnover advancing to the opponent’s turn.'}</p>`:
    k==='ccas'?sel('Injured team','vteam',[['h',mSideName(m,'h')],['a',mSideName(m,'a')]],defV,'full')+sel('Injured player','vpid',plOpts(m,defV,unk),'','full')+casRollUI+sel('Casualty result (D16)','out',injL,'bh','full')+'<p class="full tiny mute">For casualties caused by the crowd (Crowd Surf, Throw a Rock, Pitch Invasion, Trapdoor). Records the injury with no turnover.</p>':
    k==='foul'?sel(`Fouling ${tn} player`,'pid',plOpts(m,s,unk),'','full')+sel(`Fouled ${onm} player (optional)`,'vpid',plOpts(m,o,'None / unknown'),'','full')+`<div class="full">${chk('Sent off by the ref','sent',false)}${chk('Caused a casualty (no SPP)','fcas',false)}</div><div class="full" id="foulCasBox" hidden><div class="fields">${casRollUI}${sel('Casualty result (D16)','out',injL,'bh','full')}</div></div>`+fld('Note (optional)','text','','maxlength="120" placeholder="e.g. Bribe used, Argued the Call"','full')+'<p class="full tiny mute">Ticking “Sent off by the ref” causes a turnover and automatically advances to the opponent’s turn. Foul casualties record the injury without awarding SPP.</p>':
    k==='sent'?sel(`Sent-off ${tn} player`,'pid',plOpts(m,s,unk),'','full')+sel('Reason','reason',[['Foul','Foul'],['Secret Weapon','Secret Weapon'],['Other','Other']],'Foul','full')+'<p class="full tiny mute">A sent-off during this team’s turn causes a turnover and automatically advances to the opponent’s turn (Secret Weapon send-offs happen at the end of the drive and do not cause a turnover).</p>':
    k==='surf'?sel(`${tn} player who pushed them out`,'pid',plOpts(m,s,unk),'','full')+sel(`Surfed ${onm} player`,'vpid',plOpts(m,o,unk),'','full')+surfCasUI+'<p class="full tiny mute">Crowd casualties record the injury with no SPP and no turnover. If Fan Interaction applies, log a Casualty instead to award SPP.</p>':
    k==='prayer'?prayRollUI+sel('Prayer to Nuffle (D16)','prayer',[['','Choose a prayer…'],...PRAYERS.map(([n,nm])=>[nm,`${n}: ${nm}`]),['__other','Other / custom']],'','full')+fld('Affected player or note (optional)','text','','maxlength="120" placeholder="e.g. #4 Blitzer, or custom prayer name"','full'):
    fld('Note','text','','maxlength="200" placeholder="Kick-off event, anything else"','full');
  const title={td:'Touchdown',cp:'Completed pass',int:'Interception',ttm:'Throw team-mate',cas:'Casualty',inj:'Injury',ccas:'Crowd casualty',foul:'Foul',sent:'Sent off',surf:'Crowd surf',prayer:'Prayer to Nuffle',note:'Note'}[k];
  openDlg(k==='note'||k==='ccas'?title:`${title}: ${mSideName(m,s)}`,`<div class="fields">${body}</div>`,{submit:'Log it',handler:async(g,fd)=>{
    const issue=eventError();
    if(issue)bad(issue);
    const curM=MA(id),curL=curM.live||{},outVal=dform.out?.disabled?evForm.diceOut:g('out');
    const evSide=k==='ccas'?(g('vteam')==='a'?'a':'h'):k==='note'?(curL.active||''):s;
    const isOppAct=!!curL.active&&curL.active!==evSide;
    const e={t:k,team:evSide,half:int0(curL.half)||1,turn:(curL.active&&(k==='note'||k==='int'||k==='cas'||k==='ccas'||isOppAct))?liveTurnOf(curL,''):(k==='note'||k==='int'||k==='cas'||k==='ccas'||isOppAct)?liveTurnOf(curL,k==='note'?'':evSide):int0(curL['turn'+evSide.toUpperCase()]),at:Date.now(),by:S.me.id||''};
    if(['td','cp','int','ttm','cas','foul','sent','surf'].includes(k))e.pid=g('pid');
    if(k==='ttm'){e.tpid=g('tpid');e.land=fd.has('land');e.superb=fd.has('superb');e.ttmTo=!e.land&&fd.has('ttmTo')}
    if(k==='cas'){e.spp=!lfx&&!!g('pid')&&fd.has('spp');e.vpid=g('vpid');e.out=outVal}
    if(k==='inj'||k==='ccas'){e.vpid=g('vpid');e.out=outVal}
    if(k==='foul'){e.vpid=g('vpid');e.sent=fd.has('sent');const fcasOn=dform.fcas?.disabled?!!evForm.dice:fd.has('fcas');if(fcasOn)e.out=outVal;const tx=g('text');if(tx)e.text=tx}
    if(k==='sent'){e.reason=g('reason')||'Foul'}
    if(k==='surf'){e.vpid=g('vpid');if(dform.surfCas?.checked){e.out=outVal}}
    if(k==='prayer'){
      const pv=dform.prayer?.disabled?dform.prayer.value:g('prayer');if(!pv)bad('Roll or choose a Prayer to Nuffle.');
      if(pv==='__other'){const tx=g('text');if(!tx)bad('Enter the prayer name in the note field.');e.name=tx;e.desc=''}
      else{const pr=PRAYERS.find(x=>x[1]===pv);e.name=pv;e.desc=pr?pr[2]:'';const tx=g('text');if(tx)e.text=tx}
      if(evForm.prayDice)e.dice=evForm.prayDice;
    }
    if((k==='cas'||k==='inj'||k==='ccas'||((k==='surf'||k==='foul')&&e.out))&&evForm.dice&&evForm.diceOut===outVal)e.dice=evForm.dice;   // the roll, if the result wasn't changed by hand
    if(k==='note'){e.text=g('text');if(!e.text)bad('Write the note.')}
    const sentTo=k==='sent'&&e.reason!=='Secret Weapon',ttmFailTo=k==='ttm'&&!e.land&&e.ttmTo!==false;
    if((k==='inj'&&curL.active===s)||(k==='int'&&curL.active===o)||((sentTo||(k==='foul'&&e.sent)||ttmFailTo)&&curL.active===s))e.to=true;   // ends the turn (marked "turnover" in the feed)
    const uLive=liveUi[id]||(liveUi[id]={});
    const prevT={half:int0(curL.half)||1,active:curL.active||'',turnH:int0(curL.turnH),turnA:int0(curL.turnA)};
    if(k==='td'){
      uLive.toPrompt=null;lvClkReset(id);
      if(curL.active){e.prevTurn=prevT;e.nextTurn={half:prevT.half,active:'',turnH:prevT.turnH,turnA:prevT.turnA}}
      await commitTurn(id,{extraEvents:[e],nextLive:curL.active?{active:''}:{}});
      toast(title+' logged.');return;
    }
    const turnSide=k==='int'?o:s;
    const isAutoTo=(k==='inj'||k==='int'||sentTo||(k==='foul'&&e.sent)||ttmFailTo)&&e.to&&curL.active===turnSide;
    if(isAutoTo){
      const lp=nextTurnPatch(curL);
      if(lp){
        lvClkReset(id);
        e.prevTurn=prevT;e.nextTurn={half:prevT.half,active:lp.active||'',turnH:lp.turnH!=null?int0(lp.turnH):prevT.turnH,turnA:lp.turnA!=null?int0(lp.turnA):prevT.turnA};
        await commitTurn(id,{extraEvents:[e],nextLive:lp});
        const pnTxt=pid=>lfx?(pid?` (${pid})`:''):(pid&&P(pid)?` (${P(pid).name})`:'');
        const why=k==='int'?`Interception${pnTxt(e.pid)}`:k==='inj'?`Own injury${pnTxt(e.vpid)}`:k==='ttm'?`Failed throw team-mate${pnTxt(e.tpid||e.pid)}`:k==='foul'?`Sent off for fouling${pnTxt(e.pid)}`:`Sent off${e.reason?' ('+e.reason+')':''}${pnTxt(e.pid)}`;
        const prevTeam=mSideName(m,turnSide),nextSide=lp.active||'',nextTeam=nextSide?mSideName(m,nextSide):'',nextTurn=nextSide?int0(lp['turn'+nextSide.toUpperCase()]):0;
        uLive.toPrompt={why,prevTeam,nextSide,nextTeam,nextTurn,half:int0(curL.half)||1};pendingToFlash=true;schedule();
        toast(nextSide?`${title} logged — Turnover! Now ${/s$/i.test(nextTeam)?nextTeam+'’':nextTeam+"’s"} turn (Turn ${nextTurn}/8).`:`${title} logged — Turnover!`);return;
      }
    }
    if(curL.active){
      await stageTurnEvent(id,e);
      uLive.toPrompt=null;schedule();toast(`${title} recorded (logs when turn ends).`);return;
    }
    const eid=uid();await put('matches/'+id+'/events',eid,e);
    await pushTotals(id,[...evList().filter(x=>x.id!==eid),{...e,id:eid}]);
    uLive.toPrompt=null;schedule();toast(title+' logged.');
  }});
  evForm.dice='';evForm.diceOut='';evForm.prayDice='';
  dform.fcas?.addEventListener('change',()=>{const box=$('#foulCasBox');if(box)box.hidden=!dform.fcas.checked});
  dform.vteam?.addEventListener('change',()=>{
    const vs=dform.vteam.value==='a'?'a':'h',opts=plOpts(m,vs,unk);
    if(dform.vpid)dform.vpid.innerHTML=opts.map(([v,l])=>`<option value="${esc(v)}">${esc(l)}</option>`).join('');
  });
  $('#surfCasChk')?.addEventListener('change',e=>{
    const cb=e.currentTarget,box=$('#surfCasBox');
    if(!cb.checked&&evForm.dice&&!adminUI()){cb.checked=true;return}
    if(box)box.hidden=!cb.checked;
  });
  $('#casRollBtn')?.addEventListener('click',e=>{
    if(evForm.dice&&!adminUI())return;
    const issue=eventError();
    if(issue)return toast(issue);
    const r=roll(16);let kind=CAS_ROLL(r),txt=`D16: ${r} → ${INJ[kind]||'Lasting Injury'}`;
    if(kind==='li'){const d=roll(6),[k2,nm]=LI_ROLL(d);kind=k2;txt=`D16: ${r} → Lasting Injury, D6: ${d} → ${nm} (${INJ[k2].split(': ')[1]})`}
    dform.out.value=kind;evForm.dice=txt;evForm.diceOut=kind;$('#casOut').innerHTML=`Rolled <b>${esc(txt)}</b>`;
    if(!adminUI()){e.currentTarget.disabled=true;e.currentTarget.textContent='Rolled (locked)';dform.out.disabled=true;if(dform.surfCas)dform.surfCas.disabled=true;if(dform.fcas)dform.fcas.disabled=true;
      const curL=MA(id)?.live||{},rollSide=k==='ccas'?(dform.vteam?.value==='a'?'a':'h'):k==='surf'?o:s;
      put('matches/'+id+'/events',uid(),{t:'dice',text:`${k==='ccas'||k==='surf'?'Crowd casualty':k==='foul'?'Foul casualty':'Casualty'} roll (${txt})`,team:rollSide,half:int0(curL.half)||1,turn:curL.active?liveTurnOf(curL,''):liveTurnOf(curL,rollSide),at:Date.now(),by:S.me.id||''}).catch(()=>{})}
  });
  const showPray=()=>{const v=dform.prayer?.value,pr=PRAYERS.find(x=>x[1]===v),el=$('#prayDesc');if(el)el.innerHTML=pr?`<b>${esc(pr[1])}:</b> ${esc(pr[2])}`:v==='__other'?'Type the custom prayer name in the note field below.':'Roll D16 or pick a prayer from the list below.'};
  dform.prayer?.addEventListener('change',()=>{evForm.prayDice='';showPray()});
  $('#prayRollBtn')?.addEventListener('click',e=>{
    if(evForm.prayDice&&!adminUI())return;
    const issue=eventError();
    if(issue)return toast(issue);
    const r=roll(16),pr=PRAYERS[r-1];
    if(dform.prayer)dform.prayer.value=pr[1];
    evForm.prayDice=`D16: ${r}`;
    if(!adminUI()){
      e.currentTarget.disabled=true;
      e.currentTarget.textContent='Rolled (locked)';
      dform.prayer.disabled=true;
    }
    const el=$('#prayDesc');if(el)el.innerHTML=`Rolled <b>D16: ${r} — ${esc(pr[1])}</b>: ${esc(pr[2])}`;
  });
}
/* Simple line icons for the live match buttons (they take the text colour). */
const EV_ICON={
  td:'<ellipse cx="12" cy="12" rx="9.5" ry="5.8" transform="rotate(-35 12 12)"/><path d="M8.6 15.4 15.4 8.6M9.6 12.6l2 2M11 11l2 2M12.4 9.4l2 2"/>',
  cas:'<path d="M5 11a7 7 0 0 1 14 0c0 2.2-1 3.6-2.5 4.4V19h-9v-3.6C6 14.6 5 13.2 5 11z"/><circle cx="9.3" cy="11.2" r="1.5" fill="currentColor"/><circle cx="14.7" cy="11.2" r="1.5" fill="currentColor"/><path d="M10.5 19v-2.2M13.5 19v-2.2"/>',
  cp:'<ellipse cx="6.2" cy="17.8" rx="3.4" ry="2.1" transform="rotate(-38 6.2 17.8)"/><path d="M8.2 13.5C10.5 8.5 14.5 6.5 20 8"/><path d="M17.2 5l3.2 3-3 3.3"/>',
  int:'<path d="M3 12h10.5"/><path d="M10 8l4 4-4 4"/><path d="M18.5 4.5v15"/>',
  ttm:'<path d="M3.5 19c2-6 5.5-10 11-12" stroke-dasharray="2.2 2.2"/><circle cx="17" cy="6.5" r="2"/><path d="M11 10.5l5-1 2.5 3.5-2.5 3-3-1.5"/><path d="M16 9.5l3.5-1.5"/>',
  inj:'<rect x="2.8" y="8.2" width="18.4" height="7.6" rx="3.8" transform="rotate(-45 12 12)"/><rect x="9.5" y="9.5" width="5" height="5" rx=".8" transform="rotate(-45 12 12)"/>',
  to:'<path d="M17.5 4.5 21 8l-3.5 3.5M20.5 8H9a5 5 0 0 0 0 10h2"/><path d="M14.5 14l5 5m0-5-5 5" stroke-width="2"/>',
  foul:'<g transform="rotate(-14 12 11)"><path d="M7.5 4h5v6.5l4 1.2a2 2 0 0 1 1.4 1.9V16H7.5z"/><path d="M8.5 16l-.5 2.2.8-2.2M12.5 16l-.5 2.2.8-2.2M16.5 16l-.5 2.2.8-2.2"/></g><path d="M5.5 20.2h13" stroke-dasharray="2.5 2"/>',
  sent:'<rect x="6" y="3.5" width="12" height="17" rx="2"/><path d="M10 9l4 6M14 9l-4 6"/>',
  surf:'<path d="M3 12h12"/><path d="M11 8l4 4-4 4"/><path d="M19 5c1.5 2 1.5 5 0 7s-1.5 5 0 7"/>',
  prayer:'<path d="M12 2v2M6.2 4.2l1.4 1.4M17.8 4.2l-1.4 1.4M4 12H2M22 12h-2"/><rect x="6.5" y="7.5" width="11" height="11" rx="2.5"/><circle cx="10" cy="11" r="1" fill="currentColor" stroke="none"/><circle cx="14" cy="11" r="1" fill="currentColor" stroke="none"/><circle cx="12" cy="13" r="1" fill="currentColor" stroke="none"/><circle cx="10" cy="15" r="1" fill="currentColor" stroke="none"/><circle cx="14" cy="15" r="1" fill="currentColor" stroke="none"/>',
  note:'<path d="M4.5 19.5l1-4.2L16 4.8l3.2 3.2L8.7 18.5z"/><path d="M13.8 7l3.2 3.2"/>',
  rr:'<path d="M20 11a8 8 0 0 0-14.5-4.5L3 9m0-5v5h5"/><path d="M4 13a8 8 0 0 0 14.5 4.5L21 15m0 5v-5h-5"/>',
  bribe:'<circle cx="12" cy="12" r="8"/><path d="M12 7.5v9M9.5 10c0-1 1-1.8 2.5-1.8s2.5.7 2.5 1.8c0 1.2-1.1 1.6-2.5 2s-2.5.8-2.5 2c0 1.1 1.1 1.8 2.5 1.8s2.5-.8 2.5-1.8"/>',
  apo:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/>',
  lore:'<path d="M6 3.5h10.5a2 2 0 0 1 2 2V19a1.5 1.5 0 0 1-3 0v-1.5H4.5V19A1.5 1.5 0 0 0 6 20.5h11"/><path d="M6 3.5A1.5 1.5 0 0 0 4.5 5v12.5M8.5 8h6M8.5 11h6M8.5 14h4"/>'};
const evIcon=k=>EV_ICON[k]?`<svg class="evi" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${EV_ICON[k]}</svg>`:'';
const COIN='<svg class="coin" viewBox="0 0 24 24" width="1.3em" height="1.3em" aria-hidden="true"><g stroke="#7a4f00" stroke-width=".8" stroke-linejoin="round"><path d="M9.899999999999999 15.2v2.7a6.3 2.5 0 0 0 12.6 0V15.2" fill="#c98a12"/><ellipse cx="16.2" cy="15.2" rx="6.3" ry="2.5" fill="#f6c94f"/><path d="M9.899999999999999 12.5v2.7a6.3 2.5 0 0 0 12.6 0V12.5" fill="#c98a12"/><ellipse cx="16.2" cy="12.5" rx="6.3" ry="2.5" fill="#f6c94f"/><path d="M9.899999999999999 9.8v2.7a6.3 2.5 0 0 0 12.6 0V9.8" fill="#c98a12"/><ellipse cx="16.2" cy="9.8" rx="6.3" ry="2.5" fill="#f6c94f"/><path d="M1.8999999999999995 18.2v2.7a6.3 2.5 0 0 0 12.6 0V18.2" fill="#c98a12"/><ellipse cx="8.2" cy="18.2" rx="6.3" ry="2.5" fill="#f6c94f"/><path d="M1.8999999999999995 15.5v2.7a6.3 2.5 0 0 0 12.6 0V15.5" fill="#c98a12"/><ellipse cx="8.2" cy="15.5" rx="6.3" ry="2.5" fill="#f6c94f"/><path d="M1.8999999999999995 12.8v2.7a6.3 2.5 0 0 0 12.6 0V12.8" fill="#c98a12"/><ellipse cx="8.2" cy="12.8" rx="6.3" ry="2.5" fill="#f6c94f"/><path d="M1.8999999999999995 10.1v2.7a6.3 2.5 0 0 0 12.6 0V10.1" fill="#c98a12"/><ellipse cx="8.2" cy="10.1" rx="6.3" ry="2.5" fill="#f6c94f"/></g><path d="M5.4 9.6c1.2-.6 2.8-.8 4.2-.6" stroke="#fff6d0" stroke-width="1" fill="none" stroke-linecap="round"/><path d="M13.4 9.3c1.2-.6 2.8-.8 4.2-.6" stroke="#fff6d0" stroke-width="1" fill="none" stroke-linecap="round"/></svg>';   // small pile of gold coins, shown next to treasury amounts
const SK_ICON={   // one simple icon per skill category
  G:'<path d="M12 3 5 5.5v5.7c0 4.3 3 7.4 7 9.3 4-1.9 7-5 7-9.3V5.5z"/>',
  A:'<path d="M13.5 2.5 6 13h5.2l-1.2 8.5L18 11h-5.3z"/>',
  S:'<rect x="5" y="7" width="3" height="10" rx="1"/><rect x="16" y="7" width="3" height="10" rx="1"/><path d="M8 12h8M3 9.5v5M21 9.5v5"/>',
  P:'<ellipse cx="14" cy="10" rx="6.5" ry="4" transform="rotate(-35 14 10)"/><path d="m11.8 12.2 4.4-4.4M12.5 10.2l1.4 1.4M14 8.7l1.4 1.4"/><path d="M3.5 18l4-3.5M4 13.5l2.5-2.2M7.5 20l2.5-2.2"/>',
  M:'<path d="M6.5 20.5c-2.5-4.5-1.5-11 3.5-14.5 3.5-2.4 8-1.5 9.2 1.8 1 2.6-1 5.4-3.8 5.2-2-.2-3-2-1.8-3.6"/><circle cx="7.6" cy="11.2" r="1" fill="currentColor" stroke="none"/><circle cx="7" cy="14.6" r="1" fill="currentColor" stroke="none"/><circle cx="8.2" cy="17.8" r="1" fill="currentColor" stroke="none"/>',
  D:'<path d="M19.5 4.5 13 14.5 9.5 11z"/><path d="M7.5 9.5 14.5 16.5M9.5 14.5 5 19"/><circle cx="4.2" cy="19.8" r="1.2" fill="currentColor" stroke="none"/>',
  T:'<path d="M12 3l2.6 6.4L21 12l-6.4 2.6L12 21l-2.6-6.4L3 12l6.4-2.6z"/>'};
const skIcon=c=>`<svg class="ski" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SK_ICON[c]||SK_ICON.T}</svg>`;
/* ---------- skill glossary (#skills, #skill-<key>): every skill and trait, searchable; SKILL_INFO is in skills.js ---------- */
let glossQ='',glossCat='',skStart=null,glossView=(()=>{try{return localStorage.getItem('tbb-gloss-view')==='list'?'list':'cards'}catch{return 'cards'}})();   // cards or list, remembered on this device
const skPlain=s=>{const v=skInfo(s);return v?v.d.replace(/\[([^\]]+)\]/g,'$1'):''};
const skDesc=d=>esc(d).replace(/\[([^\]]+)\]/g,(m,n)=>{const v=skInfo(n);return v?`<a class="skl" href="#skill-${v.k}">${n}</a>`:n});
const skTags=v=>{const c=SKCAT[v.k]||'T';return `<div class="gtags"><span class="pill sk-cat-pill" data-cat="${c}">${c==='T'?'Trait':esc(CATN[c])+' skill'}</span>${ELITE.has(v.n)?'<span class="pill gold" title="Elite skills cost more as advancements">Elite</span>':''}<span class="pill" title="${v.a==='A'?'Used by choice or when its moment comes':'Always in effect'}">${v.a==='A'?'Active':'Passive'}</span></div>`};
function skStarters(k){   // the positions that start with a skill, by race
  if(!skStart){skStart={};for(const rk of TEAM_KEYS)for(const p of TEAMS[rk].p)for(const s of String(p.sk||'').split(', ')){const v=skInfo(s);if(!v)continue;const L=skStart[v.k]||(skStart[v.k]=[]);const last=L[L.length-1];if(last&&last.rk===rk){if(!last.ps.includes(p.n))last.ps.push(p.n)}else L.push({rk,ps:[p.n]})}}
  return skStart[k]||[];
}
function vSkills(focus){
  const cats=[['','All'],['G','General'],['A','Agility'],['S','Strength'],['P','Passing'],['M','Mutation'],['D','Devious'],['T','Traits']];
  const all=Object.values(SKILL_INFO).slice().sort((a,b)=>a.n.localeCompare(b.n)),list=glossView==='list';
  const data=v=>{const c=SKCAT[v.k]||'T';return `id="skill-${v.k}" data-c="${c}" data-n="${esc(v.n.toLowerCase())}" data-q="${esc((v.n+' '+skPlain(v.n)+' '+(c==='T'?'trait':CATN[c])+(ELITE.has(v.n)?' elite':'')+(v.a==='A'?' active':' passive')).toLowerCase())}"`};
  const card=v=>{const c=SKCAT[v.k]||'T',st=skStarters(v.k),n=st.reduce((a,x)=>a+x.ps.length,0);
    return `<article class="gsk${v.k===focus?' hit':''}" ${data(v)}><h3>${skIcon(c)}<a href="#skill-${v.k}">${esc(v.n)}</a></h3>${skTags(v)}<p>${skDesc(v.d)}</p>
    ${n?`<details><summary>Starting ${c==='T'?'trait':'skill'} of ${n} position${n===1?'':'s'}</summary><p>${st.map(x=>`<a href="#race-${esc(x.rk)}">${esc(TEAMS[x.rk].n)}</a>: ${esc(x.ps.join(', '))}`).join('<br>')}</p></details>`:''}</article>`};
  const row=v=>{const c=SKCAT[v.k]||'T';   // list view: one line per skill, like a table
    return `<div class="gsk grow${v.k===focus?' hit':''}" role="row" ${data(v)}><b class="gn" role="cell">${skIcon(c)}${esc(v.n)}${ELITE.has(v.n)?' <span class="pill gold" title="Elite skills cost more as advancements">Elite</span>':''}</b><span class="gc" role="cell"><span class="pill sk-cat-pill" data-cat="${c}">${c==='T'?'Trait':esc(CATN[c])}</span></span><span class="ga" role="cell" title="${v.a==='A'?'Used by choice or when its moment comes':'Always in effect'}">${v.a==='A'?'Active':'Passive'}</span><span class="gd" role="cell">${skDesc(v.d)}</span></div>`};
  if(typeof BBRules==='undefined'&&LAZY_MODS.rules)loadMod('rules').then(()=>schedule()).catch(()=>{});
  const basics=typeof BBRules!=='undefined'?BBRules.SKILL_BASICS:[];
  return `<div class="rhead"><div><h2>${hico('book','Skills &amp; traits')}</h2>
  <p class="mute small" style="max-width:75ch;margin-top:4px">Every skill and trait in Blood Bowl Third Season, in brief. The summaries are written for this site; the rulebook has the full wording. Skill names on rosters, team lists, stat blocks, player pages and the rules open these too.</p></div>${typeof BBRules!=='undefined'?BBRules.subNav('skills'):''}</div>
  ${basics.length?`<details class="gbasics"><summary>How skills and traits work</summary><ul>${basics.map(t=>`<li>${skDesc(t)}</li>`).join('')}</ul></details>`:''}
  <div class="gtools"><input id="skq" type="search" placeholder="Search, e.g. dodge, armour or foul" value="${esc(glossQ)}" aria-label="Search skills and traits" autocomplete="off"><div class="gcat" role="group" aria-label="Show">${cats.map(([c,l])=>`<button type="button" class="btn sm" data-gcat="${c}"${c?` data-cat="${c}"`:''} aria-pressed="${glossCat===c?'true':'false'}">${c?skIcon(c):''}${l}</button>`).join('')}</div>
</div>
  <div class="gbar"><p class="tiny mute" id="skCount"></p><div class="gview" role="group" aria-label="View as"><button type="button" class="btn sm" data-act="glossView" data-id="cards" aria-pressed="${!list}" title="Cards, with the positions that start with each skill">${ICO.cards}Cards</button><button type="button" class="btn sm" data-act="glossView" data-id="list" aria-pressed="${list}" title="A compact list, one line per skill">${ICO.rows}List</button></div></div>
  ${list?`<div class="glisthead" aria-hidden="true"><span>Skill</span><span>Category</span><span>Type</span><span>What it does</span></div><div class="glist rows" role="table" aria-label="Skills and traits">${all.map(row).join('')}</div>`:`<div class="glist">${all.map(card).join('')}</div>`}<div class="empty" id="skNone" hidden>No skill or trait matches that.</div>`;
}
function glossFilter(){   // search and category: hide what doesn't match, and put name matches first
  const ws=glossQ.toLowerCase().trim().split(/\s+/).filter(Boolean);let n=0;
  for(const el of document.querySelectorAll('#app .gsk')){const ok=(!glossCat||el.dataset.c===glossCat)&&ws.every(w=>el.dataset.q.includes(w));el.hidden=!ok;el.style.order=ws.length&&ws.every(w=>el.dataset.n.includes(w))?-1:'';if(ok)n++}
  const c=$('#skCount'),none=$('#skNone');if(c)c.textContent=`${n} ${n===1?'entry':'entries'}${ws.length?', names that match first':''}`;if(none)none.hidden=!!n;
  for(const b of document.querySelectorAll('#app [data-gcat]'))b.setAttribute('aria-pressed',b.dataset.gcat===glossCat?'true':'false');
}
let starsQ='',starsRace='';
let _starTeams=null;
function starEligibleTeams(sp){
  if(!_starTeams){_starTeams={};for(const s of STARS){const k=starKey(s.n);_starTeams[k]=TEAM_KEYS.map(rk=>({rk,pf:starPlaysFor(s,TEAMS[rk])})).filter(x=>x.pf.ok).sort((a,b)=>TEAMS[a.rk].n.localeCompare(TEAMS[b.rk].n))}}
  return _starTeams[starKey(sp.n)]||[];
}
function vStars(focus){
  if(typeof BBRules==='undefined'&&LAZY_MODS.rules)loadMod('rules').then(()=>schedule()).catch(()=>{});
  const all=STARS.slice().sort((a,b)=>a.n.localeCompare(b.n));
  const raceOpts=TEAM_KEYS.slice().sort((a,b)=>TEAMS[a].n.localeCompare(TEAMS[b].n));
  const fLabel=f=>f==='Any'?'Any team':f==='AnyExcept:Sylvanian Spotlight'?'Any except Sylvanian Spotlight':f;
  const card=sp=>{
    const k=starKey(sp.n),tms=starEligibleTeams(sp),rks=tms.map(x=>x.rk).join(' ');
    const sr=typeof starSrInfo==='function'?starSrInfo(sp.sr):null;
    const hay=[sp.n,sp.sr,sr?sr.d:'',sp.sk||'',...(sp.f||[]).map(fLabel),...(sp.pair?sp.pair.flatMap(x=>[x.n,x.sk]):[]),...tms.map(x=>TEAMS[x.rk].n)].join(' ').toLowerCase();
    const tags=[...(sp.pair?['<span class="pill">Pair · 2 players</span>']:[]),...(starHasSW(sp)?['<span class="pill">Secret Weapon</span>']:[]),...(sp.f||[]).map(f=>`<span class="pill">${esc(fLabel(f))}</span>`)].join('');
    return `<article class="gsk star-dir-card${k===focus?' hit':''}" id="star-${esc(k)}" data-n="${esc(sp.n.toLowerCase())}" data-q="${esc(hay)}" data-races="${esc(rks)}">
      <div class="sp-top"><h3 style="margin:0"><a href="#star-${esc(k)}">${esc(sp.n)}</a></h3><span class="sp-cost">${sp.c}k</span></div>
      <div class="gtags">${tags}</div>
      ${starProfsHtml(sp)}
      ${sr?`<p class="star-sr-desc tiny mute"><b>★ ${esc(sr.n)}:</b> ${skDesc(sr.d)}</p>`:''}
      <details><summary>Plays for ${tms.length} race${tms.length===1?'':'s'}</summary><p>${tms.map(x=>`<a href="#race-${esc(x.rk)}">${esc(TEAMS[x.rk].n)}</a>${x.pf.needFav?` <span class="tiny mute">(${esc(x.pf.needFav)})</span>`:''}`).join(' · ')}</p></details>
    </article>`;
  };
  return `<div class="rhead"><div><h2>${hico('star','Star Players')}</h2>
  <p class="mute small" style="max-width:75ch;margin-top:4px">Every Blood Bowl Third Season Star Player, their profile, skills, and special rule. Filter by race to see who your team can hire as an inducement.</p></div>${typeof BBRules!=='undefined'?BBRules.subNav('stars'):''}</div>
  <div class="gtools"><input id="starsQ" type="search" placeholder="Search by name, skill, special rule, or league…" value="${esc(starsQ)}" aria-label="Search Star Players" autocomplete="off"><label class="f stars-race-f"><span class="sr">Filter by race</span><select id="starsRace" aria-label="Filter Star Players by race"><option value="">All races (${STARS.length} Star Players)</option>${raceOpts.map(rk=>`<option value="${esc(rk)}"${starsRace===rk?' selected':''}>${esc(TEAMS[rk].n)}</option>`).join('')}</select></label></div>
  <div class="gbar"><p class="tiny mute" id="starsCount"></p></div>
  <div class="glist star-grid">${all.map(card).join('')}</div><div class="empty" id="starsNone" hidden>No Star Player matches that filter.</div>`;
}
function starsFilter(){
  const ws=starsQ.toLowerCase().trim().split(/\s+/).filter(Boolean);let n=0;
  for(const el of document.querySelectorAll('#app .star-dir-card')){
    const rList=(el.dataset.races||'').split(' ');
    const ok=(!starsRace||rList.includes(starsRace))&&ws.every(w=>el.dataset.q.includes(w));
    el.hidden=!ok;el.style.order=ws.length&&ws.every(w=>el.dataset.n.includes(w))?-1:'';
    if(ok)n++;
  }
  const c=$('#starsCount'),none=$('#starsNone');
  if(c)c.textContent=`${n} Star Player${n===1?'':'s'}${starsRace&&TEAMS[starsRace]?` legal for ${TEAMS[starsRace].n}`:''}${ws.length?', name matches first':''}`;
  if(none)none.hidden=!!n;
}
document.addEventListener('input',e=>{if(e.target.id==='skq'){glossQ=e.target.value;glossFilter()}else if(e.target.id==='starsQ'){starsQ=e.target.value;starsFilter()}});
document.addEventListener('click',e=>{const b=e.target.closest('#app [data-gcat]');if(b){glossCat=b.dataset.gcat;glossFilter();return}const sr=e.target.closest('[data-stars-race]');if(sr){starsRace=sr.dataset.starsRace||''}});
/* skill names in rosters, team lists, stat blocks, race pages, player pages and rules prose become links (a pass over the drawn page, like abbrPass) */
let _skProseRe=null;
const _SK_AMBI=new Set(['Block','Dodge','Tackle','Kick','Pass','Catch','Accurate','Defensive']);
const _SK_BAD_N=/^\s*(?:Action|Actions|Dice|Die|die|dice|Zone|Zones|zone|zones|roll|rolls|Roll|Rolls|test|Test|Assist|Assists|assist|assists|Pass|Off|-off|-Off|pool|result|results|bonus|out|into|away|or\s+Hand-off|or\s+Intercept|\/\s*Bounce|\/\s*Inaccurate|\/\s*Receive|it\b)/;
const _SK_BAD_P=/(?:Quick|Short|Long|High|Place|Accurate|Inaccurate|Fumbled|failed|Failed|no|first|same|of\s+the|a|the|vs|vs\.|Wildly\s+Inaccurate|Move\s+or)\s+$/;
const _SK_GOOD_P=/(?:has|have|with|lacks|without|using|Using|use|or|Elite:|Elite\s+Skills:|Block,|\/)\s*$/;
const _SK_GOOD_N=/^(?:\s+skill\b|\s+stays\s+up|\s*,\s*(?:Dodge|Guard|Mighty\s+Blow|Wrestle)\b|\s*\/\s*(?:Wrestle|Block|Dodge|Tackle)\b|\s+re-roll)/;
function skProseRe(){
  if(_skProseRe)return _skProseRe;
  const names=Object.values(SKILL_INFO).map(v=>v.n);
  const alts=[...new Set([...names,...names.map(n=>n.replace(/-[a-z]/g,m=>m.toUpperCase())),'Ball and Chain','Hit & Run'])].sort((a,b)=>b.length-a.length);
  const escR=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  return (_skProseRe=new RegExp('(?<![A-Za-z0-9\'-])('+alts.map(escR).join('|')+')(?![A-Za-z0-9\'-])','g'));
}
function skillPass(root){
  if(!root)return;
  for(const box of root.querySelectorAll('.skills,.rsk,.b-sk,.skchips .skc,.plsk,.sk-adv,.sp-sk')){
    if(box.closest('a,button,select,textarea'))continue;
    const badgeMode=!box.classList.contains('skc');
    const w=document.createTreeWalker(box,NodeFilter.SHOW_TEXT),nodes=[];while(w.nextNode())nodes.push(w.currentNode);
    for(const t of nodes){
      if(t.parentElement.closest('a,button,select,option,textarea'))continue;
      if(badgeMode&&/^,\s*$/.test(t.nodeValue)){const sp=document.createElement('span');sp.className='sk-sep';sp.textContent=t.nodeValue;t.replaceWith(sp);continue}
      const parts=t.nodeValue.split(/(,\s*|\s+·\s+)/);if(!parts.some(x=>x.trim()&&skInfo(x.trim())))continue;
      const frag=document.createDocumentFragment();
      for(const x of parts){
        const nm=x.trim(),v=nm&&!/^(?:,|\s*·)/.test(x)&&skInfo(nm);
        if(!v){
          if(badgeMode&&/^,\s*$/.test(x)){const sp=document.createElement('span');sp.className='sk-sep';sp.textContent=x;frag.append(sp)}
          else frag.append(x);
          continue;
        }
        const lead=x.match(/^\s*/)[0],trail=x.slice(lead.length+nm.length),a=document.createElement('a');
        const cat=SKCAT[v.k]||'T';
        a.className=badgeMode?'skl sk-badge':'skl';
        if(badgeMode)a.dataset.cat=cat;
        a.href='#skill-'+v.k;a.textContent=nm;
        if(lead)frag.append(lead);frag.append(a);if(trail)frag.append(trail);
      }
      t.replaceWith(frag);
    }
  }
  const re=skProseRe(),isDir=!!root.querySelector('#skDirSearch');
  for(const box of root.querySelectorAll('.rarticle p,.rarticle li,.rarticle td,.rarticle .note,.rnafbody,.rnafrow .small,.ndiff-row p')){
    if(box.closest('a,button,select,textarea,svg'))continue;
    const w=document.createTreeWalker(box,NodeFilter.SHOW_TEXT),nodes=[];while(w.nextNode())nodes.push(w.currentNode);
    for(const t of nodes){
      if(t.parentElement.closest('a,button,h1,h2,h3,code,pre,select,option,textarea,svg'))continue;
      const s=t.nodeValue;re.lastIndex=0;
      let m,last=0,frag=null;
      while((m=re.exec(s))){
        const w0=m[1],v=skInfo(w0.replace(' and ',' & '))||skInfo(w0.replace(' & ',' and '))||skInfo(w0);if(!v)continue;
        if(_SK_AMBI.has(w0)){
          const before=s.slice(Math.max(0,m.index-24),m.index),after=s.slice(m.index+w0.length,m.index+w0.length+26);
          if(_SK_BAD_N.test(after))continue;
          const goodN=_SK_GOOD_N.test(after),goodP=_SK_GOOD_P.test(before);
          if(!goodN&&(_SK_BAD_P.test(before)||!goodP))continue;
        }
        if(!frag)frag=document.createDocumentFragment();
        if(m.index>last)frag.append(s.slice(last,m.index));
        const a=document.createElement('a');a.className=isDir?'rlink':'skl';a.href='#skill-'+v.k;a.textContent=w0;
        frag.append(a);last=m.index+w0.length;
      }
      if(frag){if(last<s.length)frag.append(s.slice(last));t.replaceWith(frag)}
    }
  }
}
function openSkPopEl(html,label,at,fallback){
  let el=$('#skPop');
  if(!el){el=document.createElement('div');el.id='skPop';el.setAttribute('popover','');el.setAttribute('role','dialog');document.body.append(el)}
  el.innerHTML=html;el.setAttribute('aria-label',label);
  try{if(!el.matches(':popover-open'))el.showPopover()}catch{if(fallback)toast(fallback);return}
  if(!at){el.querySelector('.x').focus({preventScroll:true});return}
  const r=at.getBoundingClientRect(),w=el.offsetWidth,h=el.offsetHeight;
  el.style.left=Math.max(12,Math.min(r.left,innerWidth-w-12))+'px';
  el.style.top=(r.bottom+6+h<innerHeight-8?r.bottom+6:Math.max(8,r.top-h-6))+'px';
  el.querySelector('.x').focus({preventScroll:true});
}
function skillPop(k,at){   // a small card with what the skill does; works over dialogs too (it's a popover)
  const v=SKI[k];if(!v)return;
  const c=SKCAT[v.k]||'T';
  openSkPopEl(`<button type="button" class="btn sm x" aria-label="Close">✕</button><h3>${skIcon(c)}${esc(v.n)}</h3>${skTags(v)}<p>${skDesc(v.d)}</p><a class="more" href="#skill-${v.k}">Open in the skill glossary →</a>`,v.n,at,v.n+': '+skPlain(v.n));
}
function starSrPop(nm,at){   // Star Player ★ once-per-game / special rule popover
  const v=typeof starSrInfo==='function'?starSrInfo(nm):null;if(!v)return;
  openSkPopEl(`<button type="button" class="btn sm x" aria-label="Close">✕</button><h3>${ICO.star}${esc(v.n)}</h3><div class="gtags"><span class="pill gold">Star Player Special Rule</span></div><p>${skDesc(v.d)}</p>`,v.n,at,v.n+': '+v.d.replace(/\[([^\]]+)\]/g,'$1'));
}
document.addEventListener('click',e=>{
  const x=e.target.closest('#skPop .x');if(x){$('#skPop').hidePopover();return}
  const sr=e.target.closest('[data-srpop]');if(sr&&e.button===0){e.preventDefault();e.stopPropagation();starSrPop(sr.dataset.srpop,sr);return}
  const chip=e.target.closest('[data-skpop]');if(chip&&e.button===0){e.preventDefault();e.stopPropagation();skillPop(chip.dataset.skpop,chip);return}
  const a=e.target.closest('a.skl');if(!a||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey)return;
  if(!a.closest('#skPop')&&['skills','skill'].includes(route().v))return;   // on the glossary itself the link just goes to that entry
  e.preventDefault();e.stopPropagation();skillPop(a.getAttribute('href').slice(7),a.closest('#skPop')?null:a);
});
document.addEventListener('keydown',e=>{
  const sr=e.target.closest?.('[data-srpop]');
  if(sr&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation();starSrPop(sr.dataset.srpop,sr);return}
  const chip=e.target.closest?.('[data-skpop]');
  if(chip&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation();skillPop(chip.dataset.skpop,chip)}
});
window.addEventListener('hashchange',()=>{const p=$('#skPop');if(p&&p.matches(':popover-open'))p.hidePopover()});
document.addEventListener('click',e=>{
  const btn=e.target.closest?.('[data-mtl-pin]');
  if(btn){
    const tl=btn.closest('.mtimeline'),pin=btn.closest('.mtl-pin');if(!tl||!pin)return;
    const was=pin.classList.contains('is-open'),st=tl.querySelector('.mtl-stage'),sin=st?.querySelector('.mtl-stage-in');
    for(const o of document.querySelectorAll('.mtl-pin.is-open'))o.classList.remove('is-open');
    if(window.innerWidth<=720){
      if(was){st?.classList.remove('has-ev')}
      else{pin.classList.add('is-open');const tip=pin.querySelector('.mtl-tip');if(st&&sin&&tip){const sc=pin.classList.contains('is-red')||pin.classList.contains('is-to')||pin.classList.contains('is-cas')||pin.classList.contains('is-inj')?'var(--red)':pin.classList.contains('is-grn')?'var(--win)':pin.classList.contains('is-td')||pin.classList.contains('is-lore')||pin.classList.contains('is-gold')?'var(--gold)':(pin.style.getPropertyValue('--ec')||'var(--acc)');sin.innerHTML=`<div class="mtl-stage-card" style="--ec:${sc}">${tip.innerHTML}</div>`;st.classList.add('has-ev');hydratePics()}}
    }else if(!was){pin.classList.add('is-open')}
    return;
  }
  if(!e.target.closest?.('.mtl-pin,.mtl-stage')){
    for(const o of document.querySelectorAll('.mtl-pin.is-open'))o.classList.remove('is-open');
    for(const st of document.querySelectorAll('.mtl-stage.has-ev'))st.classList.remove('has-ev');
  }
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    for(const o of document.querySelectorAll('.mtl-pin.is-open'))o.classList.remove('is-open');
    for(const st of document.querySelectorAll('.mtl-stage.has-ev'))st.classList.remove('has-ev');
  }
});
function skChips(p){   // the player page's skill list: an icon & category tint for each skill; advancements in italics, Captain Pro marked
  const base=String(p.skills||'').split(',').map(x=>x.trim()).filter(Boolean).map(x=>[x,'']);
  const gained=(p.adv||[]).filter(a=>!STAT_VT.has(a.vt)&&a.skill).map(a=>[a.skill.trim(),advKind(p,a)||'X']);
  const cap=isTeamCaptain(p)&&![...base,...gained].some(([nm])=>normSk(nm)==='pro');
  const all=[...base,...(cap?[['Pro','C']]:[]),...gained];if(!all.length)return '<p class="mute">None</p>';
  return `<div class="skchips">${all.map(([nm,k])=>{const c=SKCAT[skInfo(nm)?.k||normSk(nm)]||'T',isAdv=k&&k!=='C';return `<span class="skc${isAdv?' sk-add':''}${k==='P'?' sk-p':k==='S'?' sk-s':k==='C'?' sk-cap':''}" data-cat="${c}" title="${esc(c==='T'?'Trait or special skill':CATN[c]+' skill')}${k==='C'?' · Team Captain (free)':isAdv?' · from an advancement':''}">${skIcon(c)}${esc(nm)}${k==='C'?' <small class="cap-sub">★</small>':''}</span>`}).join('')}</div>
  <p class="tiny mute sklegend">${['G','A','S','P','M','D','T'].map(c=>`<span class="skleg-c" data-cat="${c}">${skIcon(c)}${c==='T'?'Trait':CATN[c]}</span>`).join('')}</p>`;
}
const SKULL='<svg class="skull" viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 11a7 7 0 0 1 14 0c0 2.2-1 3.6-2.5 4.4V19h-9v-3.6C6 14.6 5 13.2 5 11z"/><circle cx="9.3" cy="11.2" r="1.6" fill="currentColor"/><circle cx="14.7" cy="11.2" r="1.6" fill="currentColor"/><path d="M10.5 19v-2.2M13.5 19v-2.2"/></svg>';
function injBanner(p,x){   // a clear red notice on the player page while a player is dead, out injured, or carries lasting injuries
  const dead=pDead(p),last=[...x.inj].reverse().find(j=>dead?j.kind==='dead':MNG_KINDS.has(j.kind));
  const lasting=Object.keys(x.mod).filter(k=>x.mod[k]).map(k=>`−${Math.abs(x.mod[k])} ${k.toUpperCase()}`),ni=x.ni;
  const perm=[...(ni?[`${ni} niggling injur${ni===1?'y':'ies'}`]:[]),...lasting].join(', ');
  if(!dead&&!x.mng&&!perm)return '';
  const when=last?.date?` on ${esc(fmtDate(last.date))}`:'',where=last?.mid?` <a href="#match-${esc(last.mid)}">See the match</a>`:'';
  return dead?`<div class="injb dead" role="status">${SKULL}<div><b>Dead</b><span>${esc(p.name||'This player')} was killed${when}.${where}</span></div></div>`
    :x.mng?`<div class="injb" role="status">${SKULL}<div><b>Injured: misses the next game</b><span>${last?esc(INJ[last.kind]):'Injury'}${when}.${perm?` Lasting: ${esc(perm)}.`:''}${where}</span></div></div>`
    :`<div class="injb perm" role="status">${SKULL}<div><b>Lasting injuries</b><span>${esc(perm)}</span></div></div>`;
}
const LORE_ICON='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-.25em;margin-right:6px"><path d="M6 3.5h10.5a2 2 0 0 1 2 2V19a1.5 1.5 0 0 1-3 0v-1.5H4.5V19A1.5 1.5 0 0 0 6 20.5h11"/><path d="M6 3.5A1.5 1.5 0 0 0 4.5 5v12.5M8.5 8h6M8.5 11h6M8.5 14h4"/></svg>';
const loreItems=()=>evList().filter(e=>e.t==='lore');
function loreSection(m,where){   // the lore log: what happened, in words and pictures, apart from the match feed
  const items=loreItems(),add=isCoach()&&(m.status==='played'||(isLfx(m)?lfxLive(m):['live','post'].includes(mPhase(m))));
  if(!items.length&&!add&&where==='match')return '';
  const tm=e=>e.at?new Date(num(e.at)).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):'';
  return `<section class="lore${where==='match'?' sec':''}"><div class="row between"><h3>${LORE_ICON}Lore log</h3>${add?`<button class="btn sm pri" data-act="loreAdd" data-id="${esc(m.id)}">Add to the lore</button>`:''}</div>
  ${items.length?`<div class="lorelist">${items.slice().reverse().map(e=>{const pics=Array.isArray(e.pics)?e.pics:[],h=int0(e.half),tn=int0(e.turn);return `<article class="card loreit">
    <div class="row between"><span class="tiny mute">${h?`<span class="pill gold lore-turn">H${h} · ${tn?`T${tn}`:'KO'}</span>`:''}${esc(e.name||'')}${h?` · half ${h}${tn?`, turn ${tn}`:''}`:''}${tm(e)?' · '+esc(tm(e)):''}</span>${isAdm()||(isCoach()&&!!S.me.id&&e.by===S.me.id)?`<button class="btn sm ghost" data-act="loreDel" data-id="${esc(m.id)}" data-i="${esc(e.id)}">Delete</button>`:''}</div>
    ${e.text?`<div class="ntext">${paras(e.text)}</div>`:''}
    ${pics.length?`<div class="ngal">${pics.map(id=>`<button type="button" class="ngb" data-act="picView" data-id="${esc(id)}" aria-label="Show picture larger">${picImg(id)}</button>`).join('')}</div>`:''}</article>`}).join('')}</div>`
  :`<div class="empty" style="margin-top:10px">${where==='live'?`No lore yet.${add?' Write what happened and add pictures, for anyone following the game.':''}`:'No lore was written during this match.'}</div>`}</section>`;
}
function loreForm(mid,opts={}){
  const add=[];let busy=false;
  const pick=!!opts.pickTurn,m0=MA(mid),L0=m0?.live||{},s0=L0.active||'';
  const initH=pick?Math.max(1,int0(opts.half)||1):(int0(L0.half)||1);
  const initT=pick?Math.max(0,Math.min(8,int0(opts.turn))):Math.min(8,liveTurnOf(L0,s0));
  const turnPick=sel('Half','half',[['1','1st Half'],['2','2nd Half']],String(initH))+sel('Turn','turn',[['0','Kick-off'],...Array.from({length:8},(_,i)=>[String(i+1),`Turn ${i+1}`])],String(initT));
  const dlgTitle=pick?`Add lore · Half ${initH}, ${initT?`Turn ${initT}`:'Kick-off'}`:'Add to the lore log';
  openDlg(dlgTitle,`<div class="fields">${turnPick}<label class="f full">What happened?<textarea name="text" maxlength="2000" rows="5" placeholder="The Troll ate the ball carrier. Again."></textarea></label>
  <div class="full"><div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><label class="btn sm pri">${ICO.camera}Take photo<input type="file" accept="image/*" capture="environment" id="lfCam" hidden></label><label class="btn sm">Choose pictures<input type="file" accept="image/*" multiple id="lfFiles" hidden></label><span class="tiny mute">Up to ${MAXPICS}. They're made smaller to save space.</span></div><div class="thumbs" id="lfThumbs"></div></div></div>
  <p class="tiny mute">${pick?'This entry appears on the match timeline at the chosen turn and in the Lore log.':'Everyone following the match sees it straight away, and it stays on the match page afterwards.'}</p>`,{submit:'Add',wide:true,handler:async g=>{
    if(busy)bad('Wait for the pictures to finish.');const text=String(g('text')||'').trim().slice(0,2000);if(!text&&!add.length)bad('Write something or add a picture.');
    const m=MA(mid),L=m?.live||{},s=L.active||'',ids=[];
    for(const d of add){const pid=uid();await put('pics',pid,{data:d,by:S.me.id,match:mid,at:Date.now()});picCache.set(pid,d);ids.push(pid)}
    const half=Math.max(1,int0(g('half'))||1),turn=Math.max(0,Math.min(8,int0(g('turn'))));
    let tlAt=null;
    if(pick){
      const existing=evList().filter(e=>e.t!=='dice'&&e.t!=='turn').sort((a,b)=>num(a.tlAt??a.at)-num(b.tlAt??b.at)||num(a.at)-num(b.at));
      const sameTurn=opts.anchorAt!=null&&half===initH&&turn===initT;
      if(sameTurn&&existing.length){
        let idx=-1;for(let i=0;i<existing.length;i++)if(num(existing[i].tlAt??existing[i].at)===opts.anchorAt)idx=i;
        if(idx>=0){const pAt=num(existing[idx].tlAt??existing[idx].at),nAt=idx+1<existing.length?num(existing[idx+1].tlAt??existing[idx+1].at):null;tlAt=nAt!=null&&nAt>pAt?(pAt+nAt)/2:pAt+1}
      }
      if(tlAt==null){
        let idx=-1;
        for(let i=0;i<existing.length;i++){const eh=Math.max(1,int0(existing[i].half)||1),et=int0(existing[i].turn);if(eh<half||(eh===half&&et<=turn))idx=i}
        if(idx>=0){const pAt=num(existing[idx].tlAt??existing[idx].at),nAt=idx+1<existing.length?num(existing[idx+1].tlAt??existing[idx+1].at):null;tlAt=nAt!=null&&nAt>pAt?(pAt+nAt)/2:pAt+1}
        else if(existing.length)tlAt=num(existing[0].tlAt??existing[0].at)-1000;
        else tlAt=half*100+turn;
      }
    }
    const ev={t:'lore',text,pics:ids,by:S.me.id,name:memberOf(S.me.id)?.name||(S.me.owner?'Commissioner':''),team:s||'',half,turn,at:Date.now()};
    if(tlAt!=null)ev.tlAt=tlAt;
    await put('matches/'+mid+'/events',uid(),ev);
    toast('Added to the lore log.')}});
  const draw=()=>{$('#lfThumbs').innerHTML=add.map((u,i)=>`<span class="th"><img src="${u}" alt=""><button type="button" data-a="${i}" aria-label="Remove picture">✕</button></span>`).join('')};
  $('#lfThumbs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;add.splice(int0(b.dataset.a),1);draw()});
  const onFiles=async e=>{if(!e.target.files?.length)return;busy=true;dmsg('<p class="small">Preparing pictures…</p>');const errs=await addPhotos(e.target.files,add);busy=false;dmsg(errs.length?`<p class="err">${errs.map(esc).join(' ')}</p>`:'');e.target.value='';draw()};
  $('#lfCam').addEventListener('change',onFiles);
  $('#lfFiles').addEventListener('change',onFiles);
}
async function loreDelete(mid,eid){const e=EV.list.get(eid);if(!e)return;if(!await confirmDlg('Delete from the lore log','Delete this entry'+((e.pics||[]).length?' and its pictures':'')+'?','Delete'))return;closeDlg();
  try{await del('matches/'+mid+'/events',eid);for(const pid of e.pics||[])del('pics',pid).catch(()=>{});toast('Deleted.')}catch(err){fail(err)}}
const diceLast={};   // the last dice-bar result on each match page (kept when the page redraws)
const halfTime=m=>{const L=(m&&m.live)||{};return int0(L.half)!==2&&int0(L.turnH)>=8&&int0(L.turnA)>=8&&!L.active};
const fullTime=m=>{const L=(m&&m.live)||{};return int0(L.half)===2&&int0(L.turnH)>=8&&int0(L.turnA)>=8&&!L.active};
function turnPrompt(m){   // half-time and full-time once both teams have had their 8 turns
  const L=m.live||{};if(L.active||int0(L.turnH)<8||int0(L.turnA)<8)return '';
  const lfx=isLfx(m);
  return int0(L.half)===2?`<div class="kickbar sec" style="margin-top:12px"><span class="lt"><b>Full time!</b><div class="small mute">Both teams have played their 8 turns of the second half.</div></span><button class="btn pri" data-act="${lfx?'lfxEnd':'endLive'}" data-id="${esc(m.id)}">${lfx?'End game':'End match: post-game'}</button></div>`
    :`<div class="kickbar sec" style="margin-top:12px"><span class="lt"><b>Half-time.</b><div class="small mute">Both teams have played their 8 turns. ${esc(mSideName(m,L.recv1||'h'))} kick off the second half.</div></span><button class="btn pri" data-act="half" data-id="${esc(m.id)}">Start 2nd half</button></div>`;
}
function kickPrompt(m,list){
  const key=list.filter(e=>e.t==='td'||e.t==='kick'||(e.t==='turn'&&/half/i.test(e.text||''))),last=key[key.length-1];
  if(last&&last.t==='kick')return '';const L=m.live||{};if(!L.active&&int0(L.turnH)>=8&&int0(L.turnA)>=8)return '';
  const msg=!last?'Start the match with the kick-off.':last.t==='td'?`Touchdown ${esc(mSideName(m,last.team))}! Set up for the next kick-off.`:'Second half: time for the kick-off.';
  return `<div class="kickbar sec" style="margin-top:12px"><span class="lt"><b>${msg}</b><div class="small mute">Set up, kick, then roll 2D6 for the kick-off event.</div></span><button class="btn pri" data-act="kickoff" data-id="${esc(m.id)}">Kick-off</button></div>`;
}
function wxPicker(cur){return `<div class="fields">${sel('Weather (2D6)','wxs',[...WXT.map(w=>[w.n,wxLbl(w)]),['__other','Something else…']],WXT.some(w=>w.n===cur)?cur:(cur?'__other':'Perfect Conditions'),'full')}${fld('Other weather','wxt',WXT.some(w=>w.n===cur)?'':cur||'','maxlength="40"','full')}</div><p class="row small" style="margin:8px 0 0"><button type="button" class="btn sm" id="wxRollBtn">Roll 2D6</button><span id="wxRollOut" class="mute"></span></p><div id="wxRule" class="ko-rule small" style="margin-top:8px"></div>`}
let wxRolledVal='';
function wxPickerWire(mid){wxRolledVal='';
  const sync=()=>{
    const o=dform.wxs.value==='__other';
    dform.wxt.closest('label').style.display=o?'':'none';
    const box=$('#wxRule');
    if(box){
      const row=!o&&(typeof QR_WX!=='undefined'?QR_WX:[]).find(w=>w[1].toLowerCase()===String(dform.wxs.value||'').toLowerCase());
      box.style.display=row?'':'none';
      box.innerHTML=row?`<b>${esc(row[1])} (${esc(row[0])}):</b> ${esc(row[2])}`:'';
    }
  };
  dform.wxs.addEventListener('change',sync);sync();
  $('#wxRollBtn').addEventListener('click',e=>{
    if(wxRolledVal&&!adminUI())return;
    const a=roll(6),b=roll(6),n=wxFromRoll(a+b);wxRolledVal=n;dform.wxs.value=n;sync();$('#wxRollOut').textContent=`Rolled ${a} + ${b} = ${a+b}: ${n}`;
    if(!adminUI()){e.currentTarget.disabled=true;e.currentTarget.textContent='Rolled (locked)';dform.wxs.disabled=true;dform.wxt.disabled=true;
      if(mid&&isAnyLive(mid)){const L=MA(mid)?.live||{};put('matches/'+mid+'/events',uid(),{t:'dice',text:`Weather 2D6: ${a} + ${b} = ${a+b} (${n})`,team:L.active||'h',half:int0(L.half)||1,turn:0,at:Date.now(),by:S.me.id||''}).catch(()=>{})}}
  })}
const wxRead=g=>dform.wxs?.disabled?wxRolledVal:(g('wxs')==='__other'?g('wxt'):g('wxs'));
function wxForm(id){const m=MA(id);if(!m)return;
  openDlg('Change the weather',wxPicker(m.pre?.weather||''),{submit:'Set weather',handler:async g=>{const w=wxRead(g);if(!w)bad('Choose or type the weather.');
    await patch('matches',id,{pre:{weather:w}});const rolled=($('#wxRollOut')?.textContent||'').trim();await put('matches/'+id+'/events',uid(),{t:'wx',text:w,...(rolled?{dice:rolled}:{}),half:int0(m.live?.half)||1,turn:liveTurnOf(m.live,''),at:Date.now(),by:S.me.id||''});toast('Weather: '+w)}});wxPickerWire(id)}
function kickForm(id){
  const m=MA(id);if(!m)return;
  const lfx=isLfx(m),list=evList(),lastTd=[...list].reverse().find(e=>e.t==='td'),lastKick=[...list].reverse().find(e=>e.t==='kick');
  const L0=m.live||{},fresh=!int0(L0.turnH)&&!int0(L0.turnA);
  const kicker=fresh&&int0(L0.half)===2&&L0.recv1?L0.recv1:lastTd&&(!lastKick||num(lastKick.at)<num(lastTd.at))?lastTd.team:lastKick?other(lastKick.team):'h';
  let koDice='',koRollVal=0;
  openDlg('Kick-off',`<div class="fields">${sel('Kicking team','kt',[['h',mSideName(m,'h')],['a',mSideName(m,'a')]],kicker,'full')}
  ${sel('Kick-off event (2D6)','kr',[['','Not rolled yet'],...Object.entries(KICKOFF).map(([k,v])=>[k,`${k}: ${v}`])],'','full')}</div>
  <p class="row small" style="margin:8px 0 0"><button type="button" class="btn sm" id="koRoll">Roll 2D6</button><span id="koOut" class="mute"></span></p>
  <div id="koRule" class="ko-rule small" style="display:none;margin-top:8px"></div>
  <div id="koWx" style="display:none;margin-top:12px"><p class="small"><b>Changing Weather:</b> roll for the new weather. <span class="mute">If the new roll is Perfect Conditions, the ball scatters 3 times before landing.</span></p>${wxPicker(m.pre?.weather||'')}</div>
  <div class="fields" style="margin-top:10px">${fld('Outcome note (optional)','note','','maxlength="120" placeholder="e.g. won cheering fans, 2 players stunned"','full')}</div>
  <p class="tiny mute">${lastTd&&(!lastKick||num(lastKick.at)<num(lastTd.at))?'The team that just scored kicks off.':'After a touchdown the scoring team kicks; at the start of each half it’s the team chosen before the game.'}</p>`,{submit:'Log kick-off',handler:async(g,fd)=>{
    const curM=MA(id),kr=dform.kr?.disabled?koRollVal:int0(g('kr')),kt=g('kt')==='a'?'a':'h',e={t:'kick',team:kt,roll:kr||0,half:int0(curM.live?.half)||1,turn:int0(curM.live?.['turn'+kt.toUpperCase()]),at:Date.now(),by:S.me.id||''};
    const tx=g('note');if(tx)e.text=tx;
    if(kr===8){const w=wxRead(g);if(w){e.wx=w;await patch('matches',id,{pre:{weather:w}})}}
    if(koDice)e.dice=koDice;
    if(e.wx){const wr=($('#wxRollOut')?.textContent||'').trim();if(wr)e.dice=(e.dice?e.dice+' · ':'')+'weather '+wr.replace(/^Rolled /,'')}
    if(turnBufOf(MA(id)).length)await commitTurn(id);
    const curM2=MA(id),L=curM2.live||{},rcv=other(e.team),lp={drives:int0(L.drives)+1,kicker:e.team,updatedAt:Date.now(),last:`Kick-off${kr?': '+KICKOFF[kr]:''}`};
    let tH=int0(L.turnH),tA=int0(L.turnA);
    if(!tH&&!tA){lp.active=rcv;if(rcv==='h')tH=1;else tA=1;if(int0(L.half)!==2)lp.recv1=rcv}   // start of a half: the receiving team has turn 1
    else if(!L.active&&(rcv==='h'?tH:tA)<8){lp.active=rcv;if(rcv==='h')tH++;else tA++}
    else if(!L.active&&(rcv==='h'?tH:tA)>=8){lp.active='';if(e.team==='h')tH=8;else tA=8}   // defensive TD on opponent's Turn 8 finishes the half instead of handing active back to kicker
    if(kr===3&&fd.has('koAdjTurn')){
      const ktPre=e.team==='a'?int0(L.turnA):int0(L.turnH),sh=ktPre>=6?-1:1;
      tH=Math.min(8,Math.max(lp.active==='h'?1:0,tH+sh));
      tA=Math.min(8,Math.max(lp.active==='a'?1:0,tA+sh));
      if(!L.active&&tH>=8&&tA>=8)lp.active='';
    }
    if(tH!==int0(L.turnH))lp.turnH=tH;
    if(tA!==int0(L.turnA))lp.turnA=tA;
    const rrWho=kr===7?g('koRr'):'';
    const rrSides=rrWho==='both'?['h','a']:(rrWho==='h'||rrWho==='a')?[rrWho]:[];
    const rrEvs=[];
    for(const rs of rrSides){
      const RS=rs.toUpperCase(),R2=liveResOf(curM2,rs);
      lp['rr'+RS]=R2.rr+1;lp['rrMax'+RS]=R2.rrMax;
      rrEvs.push({t:'rr',kind:'add',ko:true,team:rs,reason:'Brilliant Coaching (kick-off)',left:R2.rr+1,half:int0(L.half)||1,turn:rs==='h'?tH:tA,at:Date.now()+1,by:S.me.id||''});
    }
    lp.turnBuf=[];lp.turnSnap=snapTurnRes(curM2,{...L,...lp});
    await put('matches/'+id+'/events',uid(),e);
    for(const re of rrEvs)await put('matches/'+id+'/events',uid(),re);
    if(liveUi[id])liveUi[id].toPrompt=null;await patch('matches',id,{live:lp});
    toast('Kick-off logged.')}});
  wxPickerWire(id);
  const staffTot=(s,k)=>{
    if(lfx){const lx=lfxSide(m,s==='h'?'home':'away').L;return int0(lx?.[k==='cheerleaders'?'ch':'ac'])}
    const t=T(tidOf(m,s)),re=k==='cheerleaders'?/cheerleader/i:/assistant coach/i,ik=k==='cheerleaders'?'tempCh':'tempAc';
    const extra=matchInds(t,m.id).filter(x=>x.k===ik||re.test(x.name||'')).reduce((a,x)=>a+(int0(x.qty)||1),0);
    return int0(t?.[k])+extra;
  };
  const showKo=()=>{
    const r=dform.kr.disabled?koRollVal:int0(dform.kr.value);
    $('#koWx').style.display=r===8?'':'none';
    const box=$('#koRule');if(!box)return;
    const row=r?(typeof QR_KO!=='undefined'?QR_KO:[]).find(x=>int0(x[0])===r):null;
    if(!row){box.style.display='none';box.innerHTML='';return}
    const kt=dform.kt.value==='a'?'a':'h',ktT=int0(MA(id)?.live?.['turn'+kt.toUpperCase()]),sh=ktT>=6?-1:1;
    let extra='';
    if(r===2)extra='<div class="tiny mute" style="margin-top:4px">Both teams automatically gain +1 free Bribe in the live match tracker.</div>';
    else if(r===3)extra=`<div class="tiny" style="margin-top:4px">${esc(mSideName(m,kt))} turn marker is ${ktT} → both turn markers shift <b>${sh>0?'+1':'−1'}</b>.</div><label class="c" style="margin-top:6px"><input type="checkbox" name="koAdjTurn" value="1"> Shift both turn markers ${sh>0?'+1':'−1'} automatically</label>`;
    else if(r===6)extra=`<div class="tiny" style="margin-top:4px">Cheerleaders: <b>${esc(mSideName(m,'h'))} ${staffTot('h','cheerleaders')}</b> · <b>${esc(mSideName(m,'a'))} ${staffTot('a','cheerleaders')}</b></div>`;
    else if(r===7)extra=`<div class="tiny" style="margin-top:4px">Assistant coaches: <b>${esc(mSideName(m,'h'))} ${staffTot('h','assistants')}</b> · <b>${esc(mSideName(m,'a'))} ${staffTot('a','assistants')}</b></div><label class="f" style="margin-top:6px">Award +1 drive re-roll (optional)<select name="koRr"><option value="">Log manually / none</option><option value="h">${esc(mSideName(m,'h'))} (+1 RR)</option><option value="a">${esc(mSideName(m,'a'))} (+1 RR)</option><option value="both">Both teams — tie (+1 RR each)</option></select></label>`;
    else if(r===12&&!lfx){const fh=int0(m.pre?.ffH)||int0(T(m.home)?.fans)||1,fa=int0(m.pre?.ffA)||int0(T(m.away)?.fans)||1;extra=`<div class="tiny" style="margin-top:4px">Fan Factor: <b>${esc(mSideName(m,'h'))} ${fh}</b> · <b>${esc(mSideName(m,'a'))} ${fa}</b></div>`}
    box.style.display='';
    box.innerHTML=`<b>${esc(row[0])}: ${esc(row[1])}</b> — ${esc(row[2])}${extra}`;
  };
  dform.kr.addEventListener('change',showKo);
  dform.kt.addEventListener('change',showKo);
  $('#koRoll').addEventListener('click',e=>{
    if(koRollVal&&!adminUI())return;
    const a=roll(6),b=roll(6);koRollVal=a+b;dform.kr.value=String(a+b);koDice=`2D6: ${a} + ${b} = ${a+b}`;$('#koOut').textContent=`Rolled ${a} + ${b} = ${a+b}: ${KICKOFF[a+b]}`;
    if(!adminUI()){e.currentTarget.disabled=true;e.currentTarget.textContent='Rolled (locked)';dform.kr.disabled=true;
      const L=MA(id)?.live||{};put('matches/'+id+'/events',uid(),{t:'dice',text:`Kick-off 2D6: ${a} + ${b} = ${a+b} (${KICKOFF[a+b]})`,team:dform.kt.value==='a'?'a':'h',half:int0(L.half)||1,turn:0,at:Date.now(),by:S.me.id||''}).catch(()=>{})}
    showKo();
  });
}
async function pushTotals(id,list){
  const m=MA(id),all=[...list,...turnBufOf(m)],tot=evTotals(all),last=all[all.length-1];
  const lastTxt=last?String(evText(last,m)).replace(/<[^>]+>/g,'').trim().slice(0,120):'';
  const live={...tot,updatedAt:Date.now(),last:lastTxt};
  if(isLfx(m)){
    const ev=all.filter(e=>e.t==='td'||e.t==='cas').map(e=>({t:e.t,s:e.team==='a'?'a':'h',p:e.pid||'',at:e.at||Date.now()}));
    const extras={hfoul:tot.hfoul,afoul:tot.afoul,hsent:tot.hsent,asent:tot.asent,hsurf:tot.hsurf,asurf:tot.asurf,hpray:tot.hpray,apray:tot.apray};
    await patch('matches',id,{hs:tot.hs,as:tot.as,hcas:tot.hcas,acas:tot.acas,ev,extras,live,updatedAt:Date.now()});
    return;
  }
  await patch('matches',id,{live});
}
/* post-game */
const postDraft={},postUi={};
const EM={1:['mi','mi','ma','ma','ca','ca'],2:['av','mi','mi','ma','ma','ca'],3:['av','av','mi','mi','ma','ma'],4:['av','av','av','mi','mi','ma'],5:['av','av','av','av','mi','mi'],6:['av','av','av','av','av','mi']};
const EMN={av:'Crisis averted',mi:'Minor incident',ma:'Major incident',ca:'Catastrophe'};
const emCol=k=>Math.min(5,Math.floor((k-100)/100));
const emLoss=(out,k,sub)=>out==='mi'?(sub?sub*10:null):out==='ma'?Math.floor(k/2/5)*5:out==='ca'?(sub?Math.max(0,k-sub*10):null):0;
/* Expensive Mistakes left for after the post-game is saved (`post.emDue`), so a coach can spend the winnings first.
   It has to be rolled before the team's next game; a team that has dropped under 100k has nothing to roll. */
const emOpen=tid=>[...S.data.matches.values()].filter(m=>!m.archived&&m.status==='played'&&(m.home===tid||m.away===tid)&&m.post?.emDue?.[sideOf(m,tid)]);
const emDue=tid=>T(tid)&&teamMoney(T(tid)).treasury>=100?emOpen(tid):[];
const emDueTeams=m=>[m.home,m.away].filter(tid=>emDue(tid).length);
const emDueMsg=tids=>`${tids.map(tname).join(' and ')} must roll Expensive Mistakes for the last game first (on the team page).`;
async function settleEm(m){   // before a team's next game or result: the roll must be made, or not be needed any more
  const due=emDueTeams(m);if(due.length)throw {user:emDueMsg(due)};
  for(const tid of [m.home,m.away])for(const x of emOpen(tid))await patch('matches',x.id,{post:{emDue:{[sideOf(x,tid)]:false}}});
}
function emDueCard(tid){
  const L=emDue(tid);if(!L.length)return '';const m=L[0],k=teamMoney(T(tid)).treasury;
  return `<section class="card sec" data-emdue="${esc(tid)}"><div class="row between"><h3>${esc(tname(tid))}: Expensive Mistakes still to roll</h3><span class="small">${COIN}Treasury <b>${fmtK(k)}</b></span></div>
  <p class="small" style="margin:6px 0 10px">From the game against ${esc(tname(m.home===tid?m.away:m.home))}. Spend what you want on players and staff first, because the roll uses the gold that is left. Under 100k there is no roll. It has to be done before the team's next game.</p>
  ${canTeam(tid)?`<button class="btn pri" data-act="emLate" data-id="${esc(tid)}">Done spending: roll Expensive Mistakes</button>`:'<p class="small mute" style="margin:0">Waiting for the team\'s coach.</p>'}</section>`;
}
function emLateForm(tid){
  const m0=emDue(tid)[0];if(!m0||!canTeam(tid))return;
  const base=teamMoney(T(tid)).treasury,col=emCol(base),opts=(lo,hi,l)=>[['','Roll for me'],...Array.from({length:hi-lo+1},(_,i)=>[String(lo+i),l(lo+i)])];
  openDlg('Expensive Mistakes: '+tname(tid),`<p class="small">The treasury holds <b>${fmtK(base)}</b>. Buy players and staff before you roll. The roll can't be repeated.</p><div class="fields">
  ${sel('D6','d6',opts(1,6,v=>`${v}: ${EMN[EM[v][col]]}`),'','full')}
  ${EM[1][col]==='mi'||EM[2][col]==='mi'||EM[3][col]==='mi'||EM[4][col]==='mi'||EM[5][col]==='mi'||EM[6][col]==='mi'?sel('If it is a minor incident: D3','d3',opts(1,3,v=>`${v}: lose ${v*10}k`),'','full'):''}
  ${EM[1][col]==='ca'?sel('If it is a catastrophe: 2D6','d26',opts(2,12,v=>`${v}: keep ${v*10}k`),'','full'):''}</div><p class="tiny mute">Pick a number only if you rolled real dice.</p>`,{submit:'Roll',handler:async g=>{
    const m=emDue(tid)[0];if(!m||m.id!==m0.id)bad('This roll has already been made, or is no longer needed.');
    if(teamMoney(T(tid)).treasury!==base)bad('The treasury has changed. Close this and open it again.');
    const pick=(k,lo,hi,r)=>{const v=int0(g(k));return v>=lo&&v<=hi?v:r()};
    const s=sideOf(m,tid),d=pick('d6',1,6,()=>roll(6)),out=EM[d][col],sub=out==='mi'?pick('d3',1,3,()=>roll(3)):out==='ca'?pick('d26',2,12,()=>roll(6)+roll(6)):0,loss=emLoss(out,base,sub);
    const next={...strip(m),post:{...m.post,em:{...(m.post.em||{}),[s]:{out,loss,d6:d}},emDue:{...m.post.emDue,[s]:false}},updatedAt:Date.now()};
    if(m.snap?.[s])next.snap={...m.snap,[s]:{...m.snap[s],treasury:base-loss}};
    await saveMatchEdit(m,next,loss?[[uid(),{teamId:tid,amount:-loss,note:'Expensive mistakes: '+EMN[out],date:today(),at:Date.now()}]]:[]);
    const what=`${tname(tid)}: Expensive Mistakes, D6 ${d}: ${EMN[out].toLowerCase()}${loss?`, lost ${fmtK(loss)}`:''}`;
    logEv(what,'#match-'+m.id);toast(what+'.');
  }});
}
function postSource(m){
  // A manually entered result takes precedence over a partial live log.
  if(m.status==='played'){const stats=JSON.parse(JSON.stringify(m.stats||{}));for(const s of Object.values(stats))s.mvp=0;return {kind:'report',stats,injuries:m.injuries||[],hs:int0(m.hs),as:int0(m.as),hcas:int0(m.hcas),acas:int0(m.acas)}}
  const list=evList().filter(e=>e.t!=='lore');
  // A scoreless live game can finish without a single logged event.
  if(list.length||m.phase==='post'&&m.live){const stats={},injuries=[],part={h:new Set(m.pre?.plH||[]),a:new Set(m.pre?.plA||[])};
    const add=(pid,k,n=1)=>{if(!pid||!P(pid))return;(stats[pid]=stats[pid]||{td:0,cas:0,cp:0,int:0,ttm:0,land:0,mvp:0})[k]+=n};
    for(const e of list){if(e.t==='td')add(e.pid,'td');if(e.t==='cp')add(e.pid,'cp');if(e.t==='int')add(e.pid,'int');if(e.t==='ttm'){if(e.land&&e.superb!==false)add(e.pid,'ttm');if(e.land)add(e.tpid,'land')}if(e.t==='cas'&&e.spp)add(e.pid,'cas');
      if((e.t==='cas'||e.t==='inj'||e.t==='ccas'||(e.t==='surf'&&e.out)||(e.t==='foul'&&e.out))&&e.vpid&&e.out&&P(e.vpid))injuries.push({pid:e.vpid,kind:e.out});
      for(const k of ['pid','tpid','vpid'])if(e[k]&&P(e[k]))part[sideOf(m,P(e[k]).teamId)].add(e[k])}
    for(const s of ['h','a'])for(const pid of part[s])if(P(pid))stats[pid]=stats[pid]||{td:0,cas:0,cp:0,int:0,ttm:0,land:0,mvp:0};
    const totals=evTotals(list);
    // The league only counts casualties that earn SPP; the live score shows every casualty.
    for(const s of ['h','a'])totals[s+'cas']=list.filter(e=>e.t==='cas'&&e.spp&&(e.team==='a'?'a':'h')===s).length;
    if(!list.length)for(const k of ['hs','as','hcas','acas'])totals[k]=int0(m.live[k]);
    return {kind:'live',stats,injuries,...totals,nCas:list.filter(e=>e.t==='cas'&&!e.spp).length};
  }
  const stats={};
  for(const s of ['h','a']){
    const preIds=(m.pre?.['pl'+s.toUpperCase()]||[]).filter(pid=>P(pid));
    if(preIds.length)for(const pid of preIds)stats[pid]={td:0,cas:0,cp:0,int:0,ttm:0,land:0,mvp:0};
    else for(const p of sideInfo(m,s)?.avail||[])stats[p.id]={td:0,cas:0,cp:0,int:0,ttm:0,land:0,mvp:0};
  }
  return {kind:'none',stats,injuries:[],hs:0,as:0,hcas:0,acas:0};
}
function postOf(m){
  if(!postDraft[m.id]){const src=postSource(m),pre=m.pre||{};
    const deadIds=new Set((src.injuries||[]).filter(j=>j?.kind==='dead'&&j.pid).map(j=>j.pid));
    const part=s=>Object.keys(src.stats).filter(pid=>P(pid)?.teamId===tidOf(m,s)).sort((x,y)=>byRosterOrder(P(x),P(y)));
    const defNom=s=>{const all=part(s),alive=all.filter(pid=>!pDead(P(pid))&&!deadIds.has(pid));return alive.slice(0,6)};
    const oldMvp=s=>Object.entries(m.stats||{}).filter(([pid,st])=>int0(st.mvp)&&P(pid)?.teamId===tidOf(m,s)).map(([pid])=>pid);
    postDraft[m.id]={src,hs:src.hs,as:src.as,hcas:src.hcas,acas:src.acas,conc:m.conc||m.forfeit||'',concPrev:[],concTd:[],concFree:false,winner:m.winner||'',ffH:pre.ffH||'',ffA:pre.ffA||'',stallH:false,stallA:false,
      nomH:defNom('h'),nomA:defNom('a'),mvpH:oldMvp('h'),mvpA:oldMvp('a'),rollH:'',rollA:'',fanH:'',fanA:'',fanDH:'',fanDA:'',emH:'',emA:'',emSubH:'',emSubA:'',emMiH:'',emMiA:'',emCaH:'',emCaA:'',keepJ:[],clearInd:true,date:m.date||today()};
    const D0=postDraft[m.id];if(!m.conc&&m.forfeit){const w=m.forfeit==='home'?'as':'hs',l=m.forfeit==='home'?'hs':'as';D0.concPrev=[int0(D0.hs),int0(D0.as)];D0[w]=Math.max(2,int0(D0[w]));D0[l]=0}}   // a forfeit counts as conceding: same score rule as picking it below
  return postDraft[m.id];
}
function mvpSync(m,D){   // the MVP roll lives on the match, so every viewer sees the same one as soon as it's made
  for(const s of ['h','a']){const S_=s.toUpperCase(),r=(m.mvpRoll||{})[s];
    if(r){D['nom'+S_]=(r.noms||[]).filter(pid=>P(pid));D['mvp'+S_]=(r.picked||[]).slice();D['roll'+S_]=r.roll||'';D['mvpHow'+S_]=r.how||'rolled';D['mvpBy'+S_]=r.name||(r.by?mName(r.by):'');D['mvpLock'+S_]=true}
    else if(D['mvpLock'+S_]){D['mvp'+S_]=[];D['roll'+S_]='';D['mvpHow'+S_]='';D['mvpBy'+S_]='';D['mvpLock'+S_]=false}}
  return D;
}
const ownRoll=(m,k)=>!/^fanD?[HA]$/.test(k)||canTeam(tidOf(m,k.slice(-1).toLowerCase()));   // dedicated fans: each team's own coach rolls (or an admin)
const POST_ROLLS=['ffH','ffA','winD3','fanH','fanA','fanDH','fanDA','emH','emA','emSubH','emSubA','emMiH','emMiA','emCaH','emCaA'];
const POST_SYNC_KEYS=['hs','as','hcas','acas','conc','concFree','winner','stallH','stallA','nomH','nomA','keepJ','clearInd','date','concPrev','concTd'];
// Touchdowns a concession awarded on top of those scored in play: the winner's coach picks who gets the SPP for each.
const awardedTds=D=>{if(!D.conc||D.concPrev?.length!==2)return 0;const i=D.conc==='home'?1:0;return Math.min(2,Math.max(0,int0(i?D.as:D.hs)-int0(D.concPrev[i])))};
const canTakeTd=(m,D,pid)=>!!P(pid)&&!!D.src.stats[pid]&&P(pid).teamId===tidOf(m,D.conc==='home'?'a':'h');
const concTdOf=(m,D)=>(D.concTd||[]).slice(0,awardedTds(D)).filter(pid=>canTakeTd(m,D,pid));
const jmOf=mid=>[...S.data.players.values()].filter(p=>p.journeyman&&p.jmMatch===mid&&pActive(p));
const keptJm=(m,D)=>{const dead=new Set((D.src?.injuries||[]).filter(j=>j?.kind==='dead').map(j=>j.pid));return jmOf(m.id).filter(p=>!dead.has(p.id)&&(D.keepJ||[]).includes(p.id))};
const jmLocked=(m,D,tid)=>!!D['lkem'+(tid===m.home?'H':'A')];   // the roll is made on what is left after hiring, so it settles the hires
function postSync(m,D){   // post-game rolls and shared state live on the match: synced live for everyone
  const ps=m.postState||{};
  for(const k of POST_SYNC_KEYS)if(ps[k]!==undefined&&ps[k]!==null)D[k]=Array.isArray(ps[k])?ps[k].slice():ps[k];
  const pre=m.pre||{},R=m.postRolls||{};
  for(const k of POST_ROLLS){const r=R[k];
    if(r&&!r.reset&&r.v!=null&&r.v!==''){D[k]=String(r.v);D['lk'+k]=r}
    else if(!r&&k.startsWith('ff')&&int0(pre[k])){D[k]=String(pre[k]);D['lk'+k]={pre:true}}
    else{D[k]='';D['lk'+k]=null}}
  return D;
}
async function savePostRoll(id,k,v,how,dice){
  const m=M(id);if(!m||m.post?.done||mPhase(m)==='live')return;
  const r=m.postRolls?.[k];if(r&&!r.reset)return toast('That has already been rolled.');
  try{await patchMatch(m,{postRolls:{[k]:{v:String(v),how,reset:false,dice:dice||'',by:S.me.id||'',name:whoName(),at:Date.now()}}});toast(`${how==='entered'?'Entered':'Rolled'} ${v}.`)}catch(e){fail(e)}
}
function postCalc(m,D){
  const isFr=kindOf(m)==='friendly',hs=int0(D.hs),as=int0(D.as),conc=D.conc,pen=conc&&!D.concFree;
  const res=conc==='home'?['L','W']:conc==='away'?['W','L']:hs>as?['W','L']:hs<as?['L','W']:['D','D'];
  const ffH=int0(D.ffH),ffA=int0(D.ffA),att=ffH+ffA,winD3=int0(D.winD3);
  const win=s=>{const td=s==='h'?hs:as,r=res[s==='h'?0:1],c=(s==='h'&&conc==='home')||(s==='a'&&conc==='away');
    if(pen&&c)return {k:0,f:'Conceded: no winnings'};
    if(isFr){const wb=r==='W'?10:0;
      if(!winD3)return {k:0,f:`Roll D3 first (D3 × 10k + 10k${wb?' + 10k win':''})`};
      return {k:winD3*10+10+wb,f:`(D3 ${winD3} × 10k) + 10k${wb?' + 10k win':''}`}}
    if(pen)return {k:(att+td)*10,f:`(fan attendance ${att} + ${td} TD) × 10k`};
    const st=s==='h'?D.stallH:D.stallA,v=att/2+td+(st?0:1);return {k:v*10,f:`(${att} ÷ 2 + ${td} TD${st?'':' + 1 no stalling'}) × 10k`}};
  const O={isFr,res,att,winD3,win:{h:win('h'),a:win('a')},pen,mvpN:isFr?{h:0,a:0}:{h:1,a:1}};
  if(!isFr&&pen){O.mvpN[conc==='home'?'h':'a']=0;O.mvpN[conc==='home'?'a':'h']=2}
  for(const s of ['h','a']){const S_=s.toUpperCase(),t=T(tidOf(m,s)),df=int0(t?.fans)||1,r=res[s==='h'?0:1],c=(s==='h'&&conc==='home')||(s==='a'&&conc==='away'),roll=int0(D['fan'+S_]);let d=0,how='';
    if(c&&pen){const d3=int0(D['fanD'+S_]);d=d3?-Math.min(d3,df-1):0;how=df<=1?'Conceded: already at minimum 1':'Conceded: lose D3'+(d3?` (rolled ${d3})`:'')+', minimum 1'}
    else if(r==='W'){d=roll?(roll>=df&&df<7?1:0):0;how=df>=7?'Won: already at maximum 7':`Won: roll D6, ${df}+ gains 1 (max 7)`}
    else if(r==='L'){d=roll?(roll<df&&df>1?-1:0):0;how=df<=1?'Lost: already at minimum 1':`Lost: roll D6, under ${df} loses 1 (min 1)`}
    else how='Draw: no change';
    const canFanChg=(c&&pen)?df>1:r==='W'?df<7:r==='L'?df>1:false;
    O['fan'+s]={df,d,how,canChg:canFanChg,need:canFanChg&&((c&&pen)?!int0(D['fanD'+S_]):!roll)};
    const before=teamMoney(t).treasury-(m.status==='played'?num(s==='h'?m.winH:m.winA):0)+O.win[s].k,hires=keptJm(m,D).filter(p=>p.teamId===t?.id).reduce((a,p)=>a+pValue(p),0),base=before-hires;   // hiring comes before Expensive Mistakes
    let em=null;if(base>=100){const col=emCol(base),rl=int0(D['em'+S_]);
      const miSub=int0(D['emMi'+S_])||int0(D['emSub'+S_]),caSub=int0(D['emCa'+S_])||int0(D['emSub'+S_]);
      em={base,col,rl,out:rl?EM[rl][col]:null,loss:0,sub:0};
      em.sub=em.out==='mi'?miSub:em.out==='ca'?caSub:0;em.loss=emLoss(em.out,base,em.sub)}
    O['em'+s]=em;O['tr'+s]=before;O['hires'+s]=hires;O['left'+s]=base;
  }
  return O;
}
function vPost(id){
  const m=M(id);if(!m)return `<div class="empty">This match doesn't exist.</div>`;
  if(m.post&&m.post.done){const p=m.post;return `<p><a href="#match-${esc(id)}" class="btn sm back">← Match</a></p><h2>Post-game: done</h2><div class="card sec small">${['h','a'].map(s=>`<p class="tl2" style="flex-wrap:wrap">${crest(T(tidOf(m,s)),22)}<b>${esc(tname(tidOf(m,s)))}</b>${raceTag(tidOf(m,s))}: winnings ${fmtK(s==='h'?m.winH:m.winA)}${p.fans?.[s]?`, dedicated fans ${sign(p.fans[s])}`:''}${p.em?.[s]?`, ${esc(EMN[p.em[s].out]||'')}${p.em[s].loss?` (−${fmtK(p.em[s].loss)})`:''}`:''}.</p>`).join('')}<p class="mute">Recorded ${esc(new Date(p.at).toLocaleString())}. Change anything else by hand on the team pages.</p></div>${emDueTeams(m).map(emDueCard).join('')}`}
  if(EV.failed)return '<p class="note warn">Could not load the match log. Reload before saving the post-game.</p>';
  if(!EV.ready||EV.mid!==id)return '<p class="mute">Loading the match…</p>';
  const D=mvpSync(m,postSync(m,postOf(m))),O=postCalc(m,D),ed=canMatch(m),dis=ed?'':' disabled',src=D.src,u=postUi[m.id]||(postUi[m.id]={}),c_=cfg();
  const num_=(k,v,a='')=>ed?`<input id="po-${k}" type="number" min="0" data-po="${k}" value="${esc(v)}" style="max-width:110px"${dis}${a}>`:`<span class="ro-val">${int0(v)}</span>`;
  const team=s=>esc(tname(tidOf(m,s)));
  const nTd=awardedTds(D),concTd=concTdOf(m,D);
  const matchSpp=p=>{const st=src.stats[p.id];if(!st)return 0;const br=!!T(p.teamId)?.brutes;if(O.pen&&tidOf(m,D.conc==='home'?'h':'a')===p.teamId)return 0;return (int0(st.td)+concTd.filter(x=>x===p.id).length)*(br?c_.spp.bruteTd:c_.spp.td)+int0(st.cas)*(br?c_.spp.bruteCas:c_.spp.cas)+int0(st.cp)*c_.spp.cp+int0(st.int)*c_.spp.int+int0(st.ttm)*c_.spp.ttm+int0(st.land)*c_.spp.land};
  const already=m.status==='played'?(p=>{const st=(m.stats||{})[p.id];if(!st)return 0;const br=!!T(p.teamId)?.brutes;return int0(st.td)*(br?c_.spp.bruteTd:c_.spp.td)+int0(st.cas)*(br?c_.spp.bruteCas:c_.spp.cas)+int0(st.cp)*c_.spp.cp+int0(st.int)*c_.spp.int+int0(st.ttm)*c_.spp.ttm+int0(st.land)*c_.spp.land+int0(st.mvp)*c_.spp.mvp}):()=>0;
  const injMap=new Map();for(const x of src.injuries||[])if(x?.pid)injMap.set(x.pid,[...(injMap.get(x.pid)||[]),x.kind]);
  const deadOf=pid=>{const p=P(pid),injs=injMap.get(pid)||[];return !p||pDead(p)||injs.includes('dead')};
  const rollSel=(k,n,optLbl)=>{const rec=D['lk'+k];   // one roll only: after it's rolled (or entered from real dice) it's locked; admins can reset it
    if(rec)return `<span class="rolled" id="po-${k}" data-v="${esc(D[k])}"><b>${esc(D[k])}</b><span class="tiny mute">${rec.pre?'from the pre-game':`${rec.how==='entered'?'entered from real dice':'rolled'}${rec.dice?' ('+esc(rec.dice)+')':''}${rec.name?' by '+esc(rec.name):''}`}</span>${adminUI()?`<button class="btn sm ghost" data-act="poReset" data-id="${esc(id)}" data-k="${k}" title="Admins only: clear it so it can be rolled again">Reset</button>`:''}</span>`;
    if(!ed)return '<span class="small mute">Not rolled yet.</span>';
    if(!ownRoll(m,k))return `<span class="small mute">Waiting for ${esc(tname(tidOf(m,k.slice(-1).toLowerCase())))}'s coach to roll.</span>`;
    const ff=n==='ff',lo=n==='2d6'?2:1,hi=ff?3:n==='2d6'?12:+n.slice(1),df=ff?(int0(T(tidOf(m,k.slice(-1).toLowerCase()))?.fans)||1):0;
    return `<span class="rollbox"><button class="btn sm pri" data-act="poRoll" data-id="${esc(id)}" data-k="${k}" data-n="${n}">${ff?`Roll D3 + ${df}`:'Roll '+n.toUpperCase()}</button><select id="po-${k}" data-poman="${k}" data-n="${n}" aria-label="Enter a roll made with real dice"><option value="">Enter dice roll: ${ff?'D3':n.toUpperCase()}…</option>${Array.from({length:hi-lo+1},(_,i)=>{const v=i+lo;return `<option value="${v}">${esc(optLbl?optLbl(v):String(v))}</option>`}).join('')}</select></span>`};
  const mvpBlock=s=>{const S_=s.toUpperCase(),n=O.mvpN[s],parts=Object.keys(src.stats).filter(pid=>P(pid)?.teamId===tidOf(m,s)).sort((x,y)=>byRosterOrder(P(x),P(y)));
    if(!n)return `<p class="small mute" style="margin:0">${team(s)} conceded, so no MVP.</p>`;
    if(!parts.length)return `<p class="small mute" style="margin:0">No players recorded for this team.</p>`;
    const aliveParts=parts.filter(pid=>!deadOf(pid)),minNom=Math.min(6,aliveParts.length);
    if(!aliveParts.length)return `<p class="small mute" style="margin:0">No surviving players eligible for MVP.</p>`;
    const lk=!!D['mvpLock'+S_],noms=D['nom'+S_].filter(pid=>P(pid)&&parts.includes(pid)&&(lk||!deadOf(pid))).slice(0,6),mv=D['mvp'+S_].slice(0,n),atMax=noms.length>=6,need=Math.min(n,aliveParts.length),needMore=lk&&mv.length<need;
    const SH={td:'TD',cas:'CAS',cp:'CP',int:'INT',ttm:'TTM',land:'Land'};
    const rowHtml=pid=>{const p=P(pid),st=pStats(p),mSt=src.stats[pid]||{},ni=noms.indexOf(pid),on=ni>=0,inWin=mv.includes(pid),cap=!on&&atMax;
      const gSpp=matchSpp(p)+(inWin?c_.spp.mvp:0),sppNow=pSppFree(p)-already(p)+gSpp;
      const hits=['td','cas','cp','int','ttm','land'].filter(k=>int0(mSt[k])).map(k=>`${int0(mSt[k])} ${SH[k]}`).join(', ');
      const injs=injMap.get(pid)||[],dead=deadOf(pid),mng=!dead&&(injs.some(k=>MNG_KINDS.has(k))||pst(pid).mng),isCap=isTeamCaptain(p);
      const baseSk=isCap&&!(p.skills||'').split(',').some(x=>x.trim().toLowerCase()==='pro')?(p.skills?p.skills+', Pro':'Pro'):p.skills;
      const sk=skCell(baseSk,(p.adv||[]).filter(a=>!STAT_VT.has(a.vt)&&a.skill).map(a=>[a.skill.trim(),advKind(p,a)]));
      const inner=`${ed?`<input type="checkbox" data-nom="${s}" value="${esc(pid)}"${on?' checked':''}${lk||cap||dead?' disabled':dis} aria-label="Nominate #${esc(p.num??'')} ${esc(p.name||'Player')} (${esc(p.pos||'')})">`:''}<span class="pln">${esc(p.num??'')}</span><span class="plm"><span class="mvp-nm"><b>${esc(p.name||'Unnamed')}</b>${on&&ni<6?` <span class="pill" title="D6 number ${ni+1}">D6: ${ni+1}</span>`:''}${inWin?' <span class="pill gold">MVP</span>':''}</span><span class="plp">${esc(p.pos||'Position not set')}${hits?` · <span class="mvp-hits">${hits}</span>`:''}${isCap?' <span class="pill gold" title="Team Captain (free Pro)">★ Captain</span>':''}${p.journeyman?' <span class="pill gold">Journeyman</span>':''}${dead?' <span class="pill red">Dead</span>':mng?' <span class="pill red">MNG</span>':''}</span></span><span class="plst">${[['MA',st.ma],['ST',st.st],['AG',tgt(st.ag)],['PA',tgt(st.pa)],['AV',st.av+'+']].map(([k,v])=>`<span><i>${k}</i>${v}</span>`).join('')}<span class="spp" title="Unspent SPP${gSpp?` (incl. +${gSpp} this game)`:''}"><i>SPP</i>${sppNow}</span></span>${sk?`<span class="plsk">${sk}</span>`:''}`;
      return ed?`<label class="plr mvp-r${inWin?' mvp-win':on?' on':''}${lk?' lk':''}${cap||dead?' mvp-cap':''}${dead||mng?' dim':''}" data-pid="${esc(pid)}"${dead?' title="Dead players cannot be nominated for MVP"':cap?' title="Maximum 6 players nominated — untick another player first"':''}>${inner}</label>`:`<div class="plr${inWin?' mvp-win':on?' on':''}${dead||mng?' dim':''}" data-pid="${esc(pid)}">${inner}</div>`};
    return `${lk?'':`<p class="tiny mute" style="margin:0">${ed?`Nominate ${minNom} player${minNom===1?'':'s'}${minNom<6?' (all eligible)':''}, then roll D6 or enter real dice.${n===2?' The opponent conceded, so this team gets two MVPs.':''}`:`Waiting for the coach to nominate players and roll for MVP.${n===2?' This team gets two MVPs.':''}`}</p>`}
    <details class="plfold mvpfold" id="mvpfold-${s}" data-mvpfold="${s}"${u['mvpOpen'+S_]?' open':''}><summary><h4>Roster &amp; nominees</h4><span class="plfold-sum"><span class="pill${noms.length>=minNom?' grn':''}">${noms.length}/${minNom} nominated</span><span class="pill">${parts.length} played</span></span></summary>
    <div class="plist" role="group" aria-label="MVP nominations for ${team(s)}">${parts.map(rowHtml).join('')}</div></details>
    ${!lk&&noms.length?`<div class="mvp-chips" aria-label="Nominated players">${noms.map((pid,i)=>{const p=P(pid);return `<span class="mvp-chip"><span class="pill" title="D6 number ${i+1}">${i+1}</span><b>#${esc(p.num??'')} ${esc(p.name||'?')}</b>${p.pos?`<span class="mvp-cpos">${esc(p.pos)}</span>`:''}</span>`}).join('')}</div>`:''}
    ${lk?`<p class="mvpres" data-mvp-box="${s}"><span class="pill gold">MVP</span> <b>${mv.map(pid=>{const p=P(pid);return p?`${esc(p.name||'?')}${p.pos?` <span class="tiny mute" style="font-weight:500">(${esc(p.pos)})</span>`:''}`:'?'}).join(' and ')||'—'}</b> <span class="small mute">· ${D['mvpHow'+S_]==='entered'?'entered from real dice':'rolled'} ${esc(D['roll'+S_])}${D['mvpBy'+S_]?` by ${esc(D['mvpBy'+S_])}`:''}</span>${adminUI()?` <button class="btn sm ghost" data-act="mvpClear" data-id="${esc(id)}" data-k="${s}" title="Admins only: undo a roll made by mistake">Reset roll</button>`:''}</p>${needMore&&ed?`<p class="row mvp-act"><button class="btn sm pri" data-act="mvpRoll" data-id="${esc(id)}" data-k="${s}">Roll 2nd MVP</button><button type="button" class="btn sm" data-act="mvpEnter" data-id="${esc(id)}" data-k="${s}">Enter 2nd MVP…</button><span class="tiny mute">Opponent conceded — one more MVP to award.</span></p>`:''}`
      :ed?`<p class="row mvp-act"><button class="btn sm pri" data-act="mvpRoll" data-id="${esc(id)}" data-k="${s}">Roll for MVP</button>${n===1&&noms.length>=minNom&&noms.length<=6?`<select id="po-mvpman-${s}" data-mvpman="${s}" aria-label="Enter MVP D6 rolled with real dice" style="width:auto"><option value="">Enter dice roll: D6…</option>${noms.map((pid,i)=>{const p=P(pid);return `<option value="${i+1}">D6: ${i+1} — #${esc(p?.num??'')} ${esc(p?.name||'?')}${p?.pos?' ('+esc(p.pos)+')':''}</option>`}).join('')}</select>`:n===2&&noms.length>=Math.max(need,minNom)&&noms.length<=6?`<button type="button" class="btn sm" data-act="mvpEnter" data-id="${esc(id)}" data-k="${s}">Enter dice roll…</button>`:''}<span class="tiny mute">One roll only · synced live.</span></p>`
      :'<p class="small mute" style="margin:6px 0 0">Not rolled yet.</p>'}`};
  const fanRow=s=>{const F=O['fan'+s],S_=s.toUpperCase(),c=(s==='h'&&D.conc==='home')||(s==='a'&&D.conc==='away'),r=O.res[s==='h'?0:1];
    const ctrl=!F.canChg?'':c&&O.pen?rollSel('fanD'+S_,'d3',v=>`${v}: −${Math.min(v,F.df-1)} fan${Math.min(v,F.df-1)===1?'':'s'}`):r!=='D'?rollSel('fan'+S_,'d6',v=>`${v}: ${r==='W'?(v>=F.df&&F.df<7?'+1 fan':'no change'):(v<F.df&&F.df>1?'−1 fan':'no change')}`):'';
    return `<div class="po-srow"><div class="po-srow-h"><span class="tgn">${crest(T(tidOf(m,s)),20)}${team(s)}</span><b class="small" style="white-space:nowrap">${F.d?`Change: ${sign(F.d)} → ${F.df+F.d}`:'No change'}</b></div>
    <p class="tiny mute" style="margin:0">${esc(F.how)}. Currently ${F.df}.</p>${ctrl?`<div class="po-srow-ctrl">${ctrl}</div>`:''}</div>`};
  const emRow=s=>{const E=O['em'+s],S_=s.toUpperCase();
    if(!E)return `<div class="po-srow"><div class="po-srow-h"><span class="tgn">${crest(T(tidOf(m,s)),20)}${team(s)}</span><span class="tiny mute">${COIN}${fmtK(O['left'+s])} · under 100k, no roll</span></div></div>`;
    const band=E.col===5?'600k+':`${100*(E.col+1)}k–${100*(E.col+1)+95}k`;
    const miKey=D['lkemMi'+S_]||!D['lkemSub'+S_]?'emMi'+S_:'emSub'+S_;
    const caKey=D['lkemCa'+S_]||!D['lkemSub'+S_]?'emCa'+S_:'emSub'+S_;
    return `<div class="po-srow"><div class="po-srow-h"><span class="tgn">${crest(T(tidOf(m,s)),20)}${team(s)}</span><span class="tiny mute">${COIN}<b>${fmtK(E.base)}</b> (${band})</span></div>
    <div class="po-srow-ctrl">${rollSel('em'+S_,'d6',v=>`${v}: ${EMN[EM[v][E.col]]}`)} ${E.out?`<b class="small">${EMN[E.out]}</b>`:''}${E.out&&E.out!=='av'?`<span class="small">${E.loss==null?(ed?'Roll to see how much is lost.':'Waiting for loss roll.'):`Loses <b>${fmtK(E.loss)}</b>.`}</span>`:''}</div>
    ${E.out==='mi'?`<div class="po-srow-ctrl small">Lose D3 × 10k: ${rollSel(miKey,'d3',v=>`${v}: lose ${v*10}k`)}</div>`:E.out==='ca'?`<div class="po-srow-ctrl small">Keep 2D6 × 10k: ${rollSel(caKey,'2d6',v=>`${v}: keep ${v*10}k`)}</div>`:''}</div>`};
  const adv=s=>{const list=Object.keys(src.stats).map(P).filter(p=>p&&p.teamId===tidOf(m,s)&&!deadOf(p.id)&&(p.adv||[]).length<6),mv=D['mvp'+s.toUpperCase()].slice(0,O.mvpN[s]);
    const must=list.filter(p=>pSppFree(p)-already(p)+matchSpp(p)+(mv.includes(p.id)?c_.spp.mvp:0)>=num((c_.adv.rc||[])[Math.min((p.adv||[]).length,5)]));
    return must.length?`<p class="small" style="margin:6px 0 0"><b>${team(s)}:</b> after this game ${must.map(p=>plink(p.id)).join(', ')} can afford a characteristic improvement, so must take an advancement.</p>`:''};
  const pr=O.res[0]==='D'&&kindOf(m)==='playoff'&&!D.conc;
  const objCards=['h','a'].map(s=>{const S_=s.toUpperCase(),tid=tidOf(m,s),ob=m.pre?.['obj'+S_];if(!ob||!ob.name)return '';
    const canObj=canTeam(tid),seeObj=!ob.hidden||canObj;
    const badge=ob.done?'<span class="pill grn">✓ Achieved</span>':ob.hidden?`<span class="pill">${ICO.lock} Hidden</span>`:'<span class="pill gold">Revealed</span>';
    return `<div class="po-obj-card${ob.done?' done':''}"><div class="po-obj-h"><span class="tgn">${crest(T(tid),20)}${team(s)}</span>${badge}</div><div class="po-obj-body">${seeObj?`<b>${esc(ob.name)}</b>${ob.desc?`<div class="tiny mute" style="margin-top:2px">${esc(ob.desc)}</div>`:''}`:`<p class="tiny mute" style="margin:0">${ICO.lock} Hidden until revealed by ${team(s)}.</p>`}</div>${ed&&canObj?`<div class="po-obj-act"><button type="button" class="btn sm" data-act="objToggle" data-id="${esc(id)}" data-k="${s}" data-m="vis">${ob.hidden?'Reveal':'Hide'}</button><button type="button" class="btn sm${ob.done?' pri':''}" data-act="objToggle" data-id="${esc(id)}" data-k="${s}" data-m="done">${ob.done?'✓ Achieved':'Achieved'}</button></div>`:''}</div>`;
  }).filter(Boolean).join('');
  const postObjCard=objCards?`<section class="card sec po-objs"><h3>Secret objectives</h3><p class="tiny mute" style="margin:-4px 0 8px">${ed?'Reveal your secret objective and mark whether it was achieved before saving the match.':'Secret objectives drawn for this match (shown once revealed).'}</p><div class="po-obj-grid">${objCards}</div></section>`:'';
  const advH=adv('h'),advA=adv('a'),jmL=jmOf(id).filter(p=>!deadOf(p.id));
  const jmBlock=jmL.length?`<div class="jmkeep"><p class="small" style="margin:0 0 4px"><b>Journeymen:</b> ${ed?'tick the ones to hire permanently, for their current value (Loner goes). The others leave the team when you save. Hiring comes before the roll, so tick them first: the cost is taken off before Expensive Mistakes.':'journeymen eligible to be hired permanently after this match.'}</p>${jmL.map(p=>ed?`<label class="c small"><input type="checkbox" data-jmkeep="${esc(p.id)}"${(D.keepJ||[]).includes(p.id)?' checked':''}${jmLocked(m,D,p.teamId)?' disabled title="Expensive Mistakes has been rolled, so the hires are settled (an admin can reset the roll)"':dis}><span style="min-width:0"><span class="tl2" style="display:inline-flex">${crest(T(p.teamId),18)}${esc(p.name)}</span> <span class="mute">(${esc(tname(p.teamId))}${p.pos?' · '+esc(p.pos):''})</span> · hire for ${fmtK(pValue(p))}</span></label>`:`<div class="c small"><span style="min-width:0"><span class="tl2" style="display:inline-flex">${crest(T(p.teamId),18)}${esc(p.name)}</span> <span class="mute">(${esc(tname(p.teamId))}${p.pos?' · '+esc(p.pos):''})</span> · ${fmtK(pValue(p))}${(D.keepJ||[]).includes(p.id)?' <span class="pill grn">Hired</span>':''}</span></div>`).join('')}</div>`:'';
  const afterBody=`<h3>6. After saving</h3><p class="small" style="margin:0 0 6px">Then, on each team page: spend SPP (a player must take an advancement once they can afford a characteristic improvement), remove dead players, hire or fire players and staff${started()||teamLocked(T(m.home))||teamLocked(T(m.away))?' (re-rolls cost double now)':''}, and temporarily retire players if needed.</p>${advH}${advA}${O.emh&&!O.emh.out||O.ema&&!O.ema.out?'<p class="small" style="margin:6px 0 0">When a team has finished spending, roll its Expensive Mistakes on its team page.</p>':''}
   ${ed?`<label class="c small" style="margin-top:4px"><input type="checkbox" data-po="clearInd"${D.clearInd?' checked':''}${dis}> Clear both teams' inducements (they last one game)</label>`:''}`;
  return `${flowBar(m,'post',`${int0(D.hs)}–${int0(D.as)}`)}<div class="postpage">
  <div class="po-head nofl"><div class="row po-head-l"><a href="#match-${esc(id)}" class="btn sm back">← Match</a><h2 class="crh">Post-game: ${crest(T(m.home),26)}<span>${esc(tname(m.home))}${raceTag(m.home)}</span> v ${crest(T(m.away),26)}<span>${esc(tname(m.away))}${raceTag(m.away)}</span></h2></div><span class="mute small">${src.kind==='live'?'Filled in from the live match':src.kind==='report'?'Filled in from the match report':ed?'No live data: enter the score below':'No live data yet'}</span></div>
  ${mPhase(m)==='post'&&canMatch(m)?`<div class="note small row between postnote"><span>The live match has ended, so nothing more can be logged.</span><button class="btn sm" data-act="backToLive" data-id="${esc(id)}">Back to the live match</button></div>`:''}
  <section class="card sec"><h3>1. Outcome</h3>
   <div class="po-out">
    <div class="tgrid"><span></span><span class="tgh">Touchdowns</span><span class="tgh">Casualties caused</span>
     ${['h','a'].map(s=>`<span class="tgn">${crest(T(tidOf(m,s)),24)}${team(s)}</span>${num_(s+'s',D[s+'s'],` aria-label="${team(s)} touchdowns"`)}${num_(s+'cas',D[s+'cas'],` aria-label="${team(s)} casualties caused"`)}`).join('')}</div>
    ${src.kind==='live'&&src.nCas?`<p class="tiny mute" style="margin:0">${src.nCas} casualt${src.nCas===1?'y':'ies'} without SPP (crowd, foul, Star Player or other) left out: only casualties that earn SPP count for the league.</p>`:''}
    <div class="po-out-meta">
     ${ed?`<label class="f">Date played<input id="po-date" type="date" data-po="date" value="${esc(D.date)}"${dis}></label>
     <label class="f">Did a team concede?<select id="po-conc" data-po="conc"${dis}><option value="">No</option><option value="home"${D.conc==='home'?' selected':''}>${team('h')} conceded</option><option value="away"${D.conc==='away'?' selected':''}>${team('a')} conceded</option></select></label>`
     :`<div class="f"><span class="tiny mute">Date played</span><span class="ro-val">${esc(D.date?fmtDate(D.date):'—')}</span></div>
     <div class="f"><span class="tiny mute">Conceded</span><span class="ro-val">${D.conc==='home'?team('h')+' conceded':D.conc==='away'?team('a')+' conceded':'No'}</span></div>`}
    </div>
   </div>
   ${D.conc||pr?`<div class="po-out-extra">
    ${D.conc?(ed?`<label class="c"><input type="checkbox" id="po-concFree" data-po="concFree"${D.concFree?' checked':''}${dis}> Conceded without penalty (couldn't put three players on the line of scrimmage)</label>`:(D.concFree?'<p class="small mute" style="margin:0">Conceded without penalty (couldn\'t put three players on the line of scrimmage).</p>':'')):''}
    ${nTd?`<div data-conctd><p class="small" style="margin:0 0 4px"><b>Touchdowns awarded by the concession.</b> ${ed?`Choose who in ${team(D.conc==='home'?'a':'h')} gets the SPP for each.`:'The SPP for each goes to:'}</p>${Array.from({length:nTd},(_,i)=>{const cur=canTakeTd(m,D,D.concTd?.[i])?D.concTd[i]:'';return ed?`<label class="f" style="max-width:340px">Touchdown ${i+1}<select data-conctd-i="${i}"${dis}><option value="">Nobody</option>${Object.keys(src.stats).filter(pid=>canTakeTd(m,D,pid)).sort((x,y)=>byRosterOrder(P(x),P(y))).map(pid=>`<option value="${esc(pid)}"${pid===cur?' selected':''}>#${esc(P(pid).num??'')} ${esc(P(pid).name||'Unnamed')}</option>`).join('')}</select></label>`:`<div class="small">Touchdown ${i+1}: <b>${cur?esc(P(cur).name||'Unnamed'):'Not chosen yet'}</b></div>`}).join('')}</div>`:''}
    ${pr?(ed?`<label class="f" style="max-width:340px">Drawn playoff game: who advances?<select id="po-winner" data-po="winner"${dis}><option value="">Choose</option><option value="${esc(m.home)}"${D.winner===m.home?' selected':''}>${team('h')}</option><option value="${esc(m.away)}"${D.winner===m.away?' selected':''}>${team('a')}</option></select></label>`:`<div class="small">Playoff tie-break winner: <b>${D.winner?esc(tname(D.winner)):'Not decided yet'}</b></div>`):''}
    ${D.conc&&O.pen?`<p class="note small" style="margin:0">Conceding: the winner takes it 2–0 (or more if they had already scored more). The conceding team gets no winnings, loses the SPP its players earned this game, loses D3 dedicated fans, and each of its players with three or more advancements rolls a D6: on 1–3 they leave the team. Do those player rolls and remove anyone who leaves on the team page.</p>`:''}
   </div>`:''}</section>
  ${postObjCard}
  <section class="card sec"><h3>2. Winnings</h3>
   ${O.isFr?`<p class="tiny mute" style="margin:-4px 0 8px">Friendly game house rule: one shared D3 × 10k + 10k for both teams, plus an extra 10k for the winner (not tied to fan factor).</p>
   <div class="po-win-fr-roll"><span class="small"><b>Shared winnings roll (D3)</b></span>${rollSel('winD3','d3')}</div>
   <div class="po-win fr">
    ${['h','a'].map(s=>`<div class="po-win-row"><span class="tgn">${crest(T(tidOf(m,s)),24)}${team(s)}</span><div class="po-win-amt"><b>${COIN}${fmtK(O.win[s].k)}</b><span>${esc(O.win[s].f)}</span></div></div>`).join('')}
   </div>
   ${!O.winD3?(ed?'<p class="small err" style="margin:8px 0 0">Roll the shared D3 for friendly winnings.</p>':'<p class="small mute" style="margin:8px 0 0">Waiting for the shared D3 winnings roll.</p>'):''}`
   :`<div class="po-win${O.pen?' no-stall':''}">
    <span></span><span class="po-win-h">Fan factor (DF + D3)</span>${O.pen?'':'<span class="po-win-h">Stalling</span>'}<span class="po-win-h r">Winnings</span>
    ${['h','a'].map(s=>`<div class="po-win-row"><span class="tgn">${crest(T(tidOf(m,s)),24)}${team(s)}</span><div class="po-win-ff">${rollSel('ff'+s.toUpperCase(),'ff')}</div>${O.pen?'':`<div class="po-win-st">${ed?`<label class="c small" title="A ${team(s)} player was Stalling"><input type="checkbox" data-po="stall${s.toUpperCase()}"${D['stall'+s.toUpperCase()]?' checked':''}${dis} aria-label="A ${team(s)} player was Stalling"> Player stalled</label>`:`<span class="small mute">${D['stall'+s.toUpperCase()]?'Player stalled':'No stalling'}</span>`}</div>`}<div class="po-win-amt"><b>${COIN}${fmtK(O.win[s].k)}</b><span>${esc(O.win[s].f)}</span></div></div>`).join('')}
   </div>
   ${!int0(D.ffH)||!int0(D.ffA)?(ed?'<p class="small err" style="margin:8px 0 0">Roll both fan factors (dedicated fans + D3; usually done in the pre-game).</p>':'<p class="small mute" style="margin:8px 0 0">Waiting for both fan factor rolls.</p>'):''}`}</section>
  ${O.isFr?'<section class="card sec"><h3>3. MVP</h3><p class="small mute" style="margin:0">Friendly games do not have an MVP roll.</p></section>':`<div class="grid g2 sec po-mvpg">${['h','a'].map(s=>`<section class="card"><h3 class="crh">3. MVP: ${crest(T(tidOf(m,s)),24)}${team(s)}</h3>${mvpBlock(s)}</section>`).join('')}</div>`}
  <div class="grid g2 sec"><section class="card"><h3>4. Dedicated fans</h3><div class="po-split">${fanRow('h')}${fanRow('a')}</div></section><section class="card" data-em-card><h3>5. ${jmL.length?'Journeymen and expensive mistakes':'Expensive mistakes'}</h3>${jmBlock}${ed&&(O.trh>=100||O.tra>=100)?'<p class="tiny mute" style="margin:0 0 8px">Rolled on the gold left after hiring. <b>Want to spend the winnings first?</b> Leave the roll and save the result. Then buy players or staff on the team page and roll there.</p>':''}<div class="po-split">${emRow('h')}${emRow('a')}</div></section></div>
  ${ed?`<div class="grid g2 sec"><section class="card">${afterBody}</section><section class="card po-story"><h3>7. Match story <span class="mute small" style="font-weight:500">(optional)</span></h3>
   <p class="tiny mute" style="margin:0 0 8px">Add a headline, lore and pictures for the front page and match page (you can also add this later).</p>
   <div class="fields"><label class="f full">Headline<input id="po-storyTitle" data-story="storyTitle" maxlength="120" value="${esc(D.storyTitle||'')}" placeholder="e.g. ${esc(tname(m.home))} and ${esc(tname(m.away))} trade blows in the rain"></label>
   <label class="f full">The story<textarea id="po-storyText" data-story="storyText" maxlength="6000" rows="3" placeholder="Match highlights, big plays, casualties…">${esc(D.storyText||'')}</textarea></label>
   <div class="full"><label class="btn sm">Add pictures<input type="file" accept="image/*" multiple data-storypics hidden></label> <span class="tiny mute">Up to ${MAXPICS}.</span> <span class="small" id="poPicMsg">${esc(D.picMsg||'')}</span>
   <div class="thumbs">${(D.pics||[]).map((u,i)=>`<span class="th"><img src="${u}" alt=""><button type="button" data-act="poPicDel" data-id="${esc(id)}" data-i="${i}" aria-label="Remove picture">✕</button></span>`).join('')}</div></div></div></section></div>`:(advH||advA?`<section class="card sec">${afterBody}</section>`:'')}
  </div>${ed?`<div class="row sec flowact"><button class="btn pri" data-act="postSave" data-id="${esc(id)}">Save result and post-game</button><a class="btn ghost" href="#match-${esc(id)}">Cancel</a></div>`:'<p class="tiny mute sec">You’re watching the post-game live. Rolls and selections update automatically.</p>'}
  <p class="tiny mute sec" style="margin-top:10px">${O.isFr?'Post-game steps follow the friendly game house rule: winnings are one shared D3 × 10k + 10k for both teams (+10k for the winner, not tied to fan factor) and there is no MVP roll; dedicated fans and expensive mistakes follow the Third Season league rules.':'Post-game steps follow the Third Season league rules: winnings are (fan attendance ÷ 2 + touchdowns + 1 if nobody stalled) × 10k; dedicated fans change on a D6 after a win or loss; expensive mistakes apply from 100k in the treasury.'}</p>`;
}
document.addEventListener('toggle',e=>{const el=e.target,r=route();if(r.v==='post'&&el.dataset?.mvpfold){const u=postUi[r.id]||(postUi[r.id]={});u['mvpOpen'+el.dataset.mvpfold.toUpperCase()]=el.open}},true);
document.addEventListener('input',e=>{const el=e.target;if(!el.dataset?.story)return;const r=route();if(r.v!=='post')return;const m=M(r.id);if(m&&canMatch(m))postOf(m)[el.dataset.story]=el.value});
document.addEventListener('change',async e=>{const el=e.target;if(!el.matches?.('[data-storypics]'))return;const r=route(),m=M(r.id);if(r.v!=='post'||!m||!canMatch(m))return;const D=postOf(m);D.pics=D.pics||[];
  const msg=$('#poPicMsg');if(msg)msg.textContent='Preparing pictures…';const errs=await addPhotos(el.files,D.pics);D.picMsg=errs.join(' ');el.value='';schedule()});
document.addEventListener('change',async e=>{const el=e.target;if(!el.dataset?.poman||!el.value)return;const r=route(),m=M(r.id);if(r.v!=='post'||!m||!canMatch(m))return;
  const k=el.dataset.poman;if(!ownRoll(m,k)){el.value='';return toast("Only that team's coach (or an admin) can enter this roll.")}
  const n=el.dataset.n,d=int0(el.value),ff=n==='ff',df=ff?(int0(T(tidOf(m,k.slice(-1).toLowerCase()))?.fans)||1):0,v=ff?df+d:d;
  if(!await confirmDlg('Enter a real-dice roll',`Record ${ff?`a D3 roll of ${d} (fan factor ${v})`:`a roll of ${d}`}? It can't be changed afterwards (an admin can reset it).`,'Record it')){el.value='';return}closeDlg();
  await savePostRoll(m.id,k,v,'entered',ff?`D3 ${d} + ${df} dedicated fans`:'')});
document.addEventListener('change',async e=>{const el=e.target;if(!el.dataset?.mvpman||!el.value)return;const r=route(),m=M(r.id);if(r.v!=='post'||!m||!canMatch(m))return;
  if(kindOf(m)==='friendly'){el.value='';return toast('Friendly games do not have an MVP roll.')}
  const s=el.dataset.mvpman,S_=s.toUpperCase();if((m.mvpRoll||{})[s]){el.value='';return toast('The MVP has already been rolled for this team.')}
  const D=mvpSync(m,postSync(m,postOf(m))),deadIds=new Set((D.src.injuries||[]).filter(j=>j?.kind==='dead'&&j.pid).map(j=>j.pid));
  const parts=Object.keys(D.src.stats).filter(pid=>P(pid)?.teamId===tidOf(m,s)),aliveParts=parts.filter(pid=>!pDead(P(pid))&&!deadIds.has(pid)),minNom=Math.min(6,aliveParts.length);
  const noms=D['nom'+S_].filter(pid=>P(pid)&&!pDead(P(pid))&&!deadIds.has(pid)),d=int0(el.value),pid=noms[d-1];
  if(noms.length<minNom){el.value='';return toast(`Nominate ${minNom} eligible player${minNom===1?'':'s'} before entering the MVP roll.`)}
  if(!pid){el.value='';return}
  if(!await confirmDlg('Enter real-dice MVP roll',`Record a D6 roll of ${d} — MVP: ${P(pid)?.name||'player'}? It can't be changed afterwards (an admin can reset it).`,'Record MVP')){el.value='';return}closeDlg();
  try{await patchMatch(m,{mvpRoll:{[s]:{noms,picked:[pid],roll:`D6: ${d}`,how:'entered',by:S.me.id||'',name:whoName(),at:Date.now()}}});toast(`MVP for ${tname(tidOf(m,s))}: ${P(pid)?.name}`)}catch(err){fail(err)}});
document.addEventListener('change',e=>{const el=e.target,r=route();if(r.v!=='post'||el.dataset.story||el.dataset.poman||el.dataset.mvpman||el.matches('[data-storypics]'))return;const m=M(r.id);if(!m||!canMatch(m))return;const D=postSync(m,postOf(m));const ps={};
  if(el.dataset.po){const k=el.dataset.po;D[k]=el.type==='checkbox'?el.checked:el.value;ps[k]=D[k];
    if(k==='conc'){   // the score from before the pick is kept, so a mistaken concession can be changed or cleared
      const was=D.concPrev?.length===2?D.concPrev:[int0(D.hs),int0(D.as)];D.hs=was[0];D.as=was[1];
      if(D.conc){const w=D.conc==='home'?'as':'hs',l=D.conc==='home'?'hs':'as';D[w]=Math.max(2,D[w]);D[l]=0}
      D.concPrev=D.conc?was:[];D.concTd=[];ps.hs=D.hs;ps.as=D.as;ps.concPrev=D.concPrev;ps.concTd=[]}
    patch('matches',m.id,{postState:ps}).catch(()=>{});schedule()}
  else if(el.dataset.conctdI!=null){const L=[0,1].map(i=>D.concTd?.[i]||'');L[int0(el.dataset.conctdI)]=el.value;D.concTd=L;patch('matches',m.id,{postState:{concTd:L}}).catch(()=>{});schedule()}
  else if(el.dataset.jmkeep){const k=el.dataset.jmkeep;if(jmLocked(m,D,P(k)?.teamId)){schedule();return toast('Expensive Mistakes has already been rolled for this team, so its hires are settled.')}D.keepJ=el.checked?[...new Set([...(D.keepJ||[]),k])]:(D.keepJ||[]).filter(x=>x!==k);patch('matches',m.id,{postState:{keepJ:D.keepJ}}).catch(()=>{});schedule()}
  else if(el.dataset.nom){const k='nom'+el.dataset.nom.toUpperCase(),previous=D[k];
    const deadIds=new Set((D.src.injuries||[]).filter(j=>j?.kind==='dead'&&j.pid).map(j=>j.pid));
    const cur=previous.filter(pid=>P(pid)&&!pDead(P(pid))&&!deadIds.has(pid)).slice(0,6);
    if(el.checked){if(pDead(P(el.value))||deadIds.has(el.value)){el.checked=false;toast('Dead players cannot be nominated for MVP.');schedule();return}if(cur.includes(el.value))return;if(cur.length>=6){el.checked=false;toast('You can nominate at most 6 players.');schedule();return}D[k]=[...cur,el.value]}
    else D[k]=cur.filter(x=>x!==el.value);
    const proposed=D[k];
    patchMatch(m,{postState:{[k]:proposed}}).catch(err=>{
      // Leave unsaved match stories and the other team's draft intact.
      if(D[k]===proposed)D[k]=previous;
      schedule();fail(err);
    });schedule()}
});
const postSaving=new Set();
async function postSave(id){
  const m=M(id);
  if(!m||m.post?.done||postSaving.has(id))return;
  if(!EV.ready||EV.mid!==id)return toast('Wait for the match log to load before saving.');
  const D=mvpSync(m,postSync(m,postOf(m))),O=postCalc(m,D),src=D.src;
  if(!isDate(D.date))return toast('Enter the date played.');
  if(O.isFr){if(!O.winD3)return toast('Roll the friendly winnings D3 first.')}
  else if(!int0(D.ffH)||!int0(D.ffA))return toast('Roll both fan factors first.');
  if(O.res[0]==='D'&&kindOf(m)==='playoff'&&!D.conc&&!D.winner)return toast('Choose who advances from the drawn playoff game.');
  const deadIds=new Set((src.injuries||[]).filter(j=>j?.kind==='dead'&&j.pid).map(j=>j.pid));
  for(const s of ['h','a']){if(O['fan'+s].need)return toast(`Roll the dedicated fans for ${tname(tidOf(m,s))} first.`);const E=O['em'+s];if(E?.out&&E.loss==null)return toast(`Finish the expensive mistakes roll for ${tname(tidOf(m,s))} first.`);
    const aliveN=Object.keys(src.stats).filter(pid=>P(pid)?.teamId===tidOf(m,s)&&!pDead(P(pid))&&!deadIds.has(pid)).length;
    if(O.mvpN[s]&&D['mvp'+s.toUpperCase()].length<Math.min(O.mvpN[s],aliveN))return toast(`Roll the MVP for ${tname(tidOf(m,s))} first.`)}
  const emLeft=['h','a'].filter(s=>O['em'+s]&&!O['em'+s].out);
  try{await settleEm(m)}catch(e){return fail(e)}
  const journeymen=jmOf(id);
  const keep=keptJm(m,D);
  for(const s of ['h','a']){
    const tid=tidOf(m,s),keptSide=keep.filter(p=>p.teamId===tid),cost=O['hires'+s];
    if(cost&&cost>O['tr'+s])return toast(`Hiring those journeymen costs ${fmtK(cost)}, more than ${tname(tid)} has (${fmtK(O['tr'+s])}).`);
    if(keptSide.length){
      const perm=roster(tid).filter(x=>pTakesSlot(x)&&!x.journeyman);
      if(perm.length+keptSide.length>cfg().rosterMax)return toast(`${tname(tid)} can have at most ${cfg().rosterMax} permanent players.`);
      const RT=TEAMS[T(tid)?.raceKey];
      if(RT){for(const def of RT.p){const addN=keptSide.filter(x=>x.posKey===def.n).length;if(addN&&perm.filter(x=>x.posKey===def.n).length+addN>def.max)return toast(`${tname(tid)} already has the maximum ${def.max} ${def.n} players.`)}}
    }
  }
  const stats=JSON.parse(JSON.stringify(src.stats));
  for(const s of ['h','a'])for(const pid of D['mvp'+s.toUpperCase()].slice(0,O.mvpN[s]))if(stats[pid])stats[pid].mvp=int0(stats[pid].mvp)+1;
  for(const pid of concTdOf(m,D))stats[pid].td=int0(stats[pid].td)+1;
  if(O.pen){const cs=D.conc==='home'?'h':'a';for(const [pid,st] of Object.entries(stats))if(P(pid)?.teamId===tidOf(m,cs))for(const k of STATKEYS)st[k]=0}
  const conc=D.conc==='home'||D.conc==='away'?D.conc:null;
  const evs=evList(),ex=evTotals(evs);
  const cur=M(id),prevWin={h:num(cur.winH),a:num(cur.winA)},wasPlayed=cur.status==='played';
  const o={...strip(cur),phase:'done',status:'played',date:D.date,hs:int0(D.hs),as:int0(D.as),hcas:int0(D.hcas),acas:int0(D.acas),winH:O.win.h.k,winA:O.win.a.k,conc,winner:O.res[0]==='D'&&!conc?(D.winner||null):null,stats,injuries:src.injuries,updatedAt:Date.now(),
    post:{done:true,at:Date.now(),by:S.me.id||'',fans:{h:O.fanh.d,a:O.fana.d},em:{h:O.emh?.out?{out:O.emh.out,loss:O.emh.loss}:null,a:O.ema?.out?{out:O.ema.out,loss:O.ema.loss}:null},concFree:!!D.concFree,...(emLeft.length?{emDue:Object.fromEntries(emLeft.map(s=>[s,true]))}:{})}};
  if(evs.length){
    o.extras={hfoul:ex.hfoul,afoul:ex.afoul,hsent:ex.hsent,asent:ex.asent,hsurf:ex.hsurf,asurf:ex.asurf,hpray:ex.hpray,apray:ex.apray};
    o.prayers=evs.filter(e=>e.t==='prayer').map(e=>({team:e.team,name:e.name||'',desc:e.desc||'',text:e.text||''}));
  }
  delete o.postState;
  if(cur.live)o.live={...cur.live,on:false,endedAt:Date.now(),...ex};
  const adjustments=[],teams=[];
  for(const side of ['h','a']){
    const team=T(tidOf(m,side));
    if(!team)return toast('One of the teams no longer exists. Review the match before saving.');
    const fans=O['fan'+side],mistake=O['em'+side],changes={};
    if(fans.d)changes.fans=fans.df+fans.d;
    if(D.clearInd)changes.inducements=(team.inducements||[]).filter(x=>x.mid&&x.mid!==id);
    if(Object.keys(changes).length)teams.push([team,{...strip(team),...changes,updatedAt:Date.now()}]);
    if(wasPlayed&&Array.isArray(team.ledgerSince?.mids)&&team.ledgerSince.mids.includes(id)){
      const dw=O.win[side].k-prevWin[side];
      if(dw)adjustments.push([uid(),{teamId:team.id,amount:dw,note:'Winnings adjusted vs '+tname(tidOf(m,other(side))),date:D.date,at:Date.now()}]);
    }
    if(mistake?.loss)adjustments.push([uid(),{teamId:team.id,amount:-mistake.loss,
      note:'Expensive mistakes: '+EMN[mistake.out],date:D.date,at:Date.now()}]);
  }
  const players=journeymen.map(p=>{
    if(!keep.includes(p))return [p,{...strip(p),status:'released',releasedAt:o.updatedAt,updatedAt:o.updatedAt}];
    const {player,payment}=permanentHire(p);
    adjustments.push([uid(),payment]);
    return [p,player];
  });
  let saved=false;
  try{
    postSaving.add(id);
    await saveMatchEdit(m,o,adjustments,teams,players);
    saved=true;
    keep.forEach(logHire);
    const ms=captureMatchSnap({...o,id});if(ms){o.snap=ms;await patch('matches',id,{snap:ms});S.data.matches.set(id,{...o,id});ver++}
    const story=(D.storyTitle||'').trim()||(D.storyText||'').trim()||(D.pics||[]).length;let storyErr=false;
    if(story){try{await saveNews({title:(D.storyTitle||'').trim()||`${tname(cur.home)} ${int0(o.hs)} – ${int0(o.as)} ${tname(cur.away)}`,text:D.storyText||'',mid:id,add:D.pics||[]},null)}catch(e){storyErr=true;console.error(e)}}
    delete postDraft[id];delete postUi[id];delete liveUi[id];delete liveTimer[id];lvClkStopIfIdle();
    logEv(`Result and post-game: ${tname(cur.home)} ${int0(o.hs)} – ${int0(o.as)} ${tname(cur.away)}`,'#match-'+id);
    if(storyErr){toast("Result saved, but the story couldn't be saved. The commissioner may need to update the database rules.");location.hash='#match-'+id;return}
    toast(`Result and post-game saved.${emLeft.length?` Still to roll: Expensive Mistakes for ${emLeft.map(s=>tname(tidOf(o,s))).join(' and ')}, on the team page.`:''}`);location.hash='#match-'+id;
  }catch(e){
    if(saved)toast('Result saved. Check the match summary before continuing.');
    else fail(e);
  }finally{postSaving.delete(id)}
}
const MD_ACT={
  addJourney:(id,el)=>addJourneymen(id,el.dataset.k).catch(fail),
  loreAdd:id=>loreForm(id,{pickTurn:MA(id)?.status==='played'}),loreDel:(id,el)=>loreDelete(id,el.dataset.i),
  tlEdit:id=>{tlEdit[id]=!tlEdit[id];schedule()},
  tlLore:(id,el)=>loreForm(id,{pickTurn:true,half:int0(el.dataset.h)||1,turn:int0(el.dataset.t)}),
  async preWx(id){const m=M(id),P=preOf(m);if(P.wxLock&&!adminUI())return toast('Weather has already been rolled.');
    const a=roll(6),b=roll(6),w=wxFromRoll(a+b),wxRoll=`${a} + ${b} = ${a+b}: ${w}`;
    if(preUi[id])preUi[id].wxOther=false;
    try{await prePatch(id,{weather:w,wxRoll,wxLock:{how:'rolled',by:S.me.id||'',name:whoName(),at:Date.now()}});toast('Weather: '+w)}catch(e){fail(e)}},
  async preStRoll(id){const m=M(id),P=preOf(m);if(P.stLock&&!adminUI())return toast('Stadium has already been rolled.');
    const a=roll(6),b=roll(6),st=stFromRoll(a+b);
    try{await prePatch(id,{useSt:true,stadium:st.n,stRoll:`${a} + ${b} = ${a+b}`,stLock:{how:'rolled',by:S.me.id||'',name:whoName(),at:Date.now()}});toast('Stadium: '+st.n)}catch(e){fail(e)}},
  async preObjRoll(id,el){const m=M(id),P=preOf(m),s=el.dataset.k==='a'?'a':'h',S_=s.toUpperCase();
    if(!canTeam(tidOf(m,s)))return;if(P['obj'+S_+'Lock']&&!adminUI())return toast('Secret objective has already been drawn.');
    const r=roll(16),ob=SECRET_OBJS[r-1];
    try{await prePatch(id,{useObj:true,['obj'+S_]:{name:ob[1],desc:ob[2],roll:r,hidden:true,done:false},['obj'+S_+'Lock']:{how:'rolled',by:S.me.id||'',name:whoName(),at:Date.now()}});toast('Secret objective drawn.')}catch(e){fail(e)}},
  async objToggle(id,el){const m=M(id),s=el.dataset.k==='a'?'a':'h',k='obj'+s.toUpperCase(),cur=m?.pre?.[k];if(!cur||!cur.name)return;
    const next=el.dataset.m==='vis'?{...cur,hidden:!cur.hidden}:{...cur,done:!cur.done,hidden:!cur.done?false:cur.hidden};
    const delta={[k]:next,at:Date.now()};
    try{S.data.matches.set(id,{...m,pre:{...(m.pre||{}),...delta}});ver++;schedule();
      await patch('matches',id,{pre:delta});
      toast(el.dataset.m==='vis'?(next.hidden?'Secret objective hidden.':'Secret objective revealed.'):(next.done?'Secret objective marked achieved and revealed!':'Secret objective unmarked.'))}catch(e){fail(e)}},
  wxChange:id=>wxForm(id),kickoff:id=>kickForm(id),
  async preRoll(id,el){const m=M(id),P=preOf(m),k=el.dataset.k;if(P[k+'Lock'])return toast('That has already been rolled.');
    const d=roll(3);try{await prePatch(id,{[k]:d,[k+'Lock']:{how:'rolled',by:S.me.id||'',name:whoName(),at:Date.now()}});toast('Rolled D3: '+d)}catch(e){fail(e)}},
  async preReset(id,el){const k=el.dataset.k;if(!await confirmDlg('Reset this roll','Clear this pre-game roll so it can be rolled again? Only do this if it was rolled by mistake.','Reset'))return;closeDlg();
    try{if(k==='wx'){if(preUi[id])preUi[id].wxOther=false;await prePatch(id,{weather:'',wxRoll:'',wxLock:null})}
      else if(k==='st'){await prePatch(id,{stadium:'',stRoll:'',stLock:null})}
      else if(k==='objH'||k==='objA'){await prePatch(id,{[k]:null,[k+'Lock']:null})}
      else await prePatch(id,{[k]:0,[k+'Lock']:null});toast('Roll reset.')}catch(e){fail(e)}},
  preInd(id,el){const m=M(id),I=preState(m),s=el.dataset.k;indForm(tidOf(m,s),{mid:id,role:I.fav===s?'fav':I.dog===s?'dog':'eq',I})},
  savePre:id=>savePre(id,false).catch(fail),
  cancelPre:id=>cancelPre(id).catch(fail),
  startLive:id=>{const m=M(id);if(m.live&&m.live.on){location.hash='#live-'+id;return}if(!started()&&kindOf(m)==='friendly'){const unlk=[T(m.home),T(m.away)].filter(t=>t&&!teamLocked(t));if(unlk.length)return toast(`Before the league starts, ${unlk.map(t=>t.name).join(' and ')} must be locked before kicking off a friendly.`)}return savePre(id,true).catch(fail)},
  dice(id,el){const k=el.dataset.k,v=k==='2d6'?[roll(6),roll(6)]:[roll(+k.slice(1))],txt=`${k.toUpperCase()}: ${v.length>1?v.join(' + ')+' = '+(v[0]+v[1]):v[0]}`;diceLast[id||'']=txt;for(const o of document.querySelectorAll('.dice')){o.textContent=txt;if(!calmMotion()){o.classList.remove('dice-pop');void o.offsetWidth;o.classList.add('dice-pop')}}
    if(el&&!calmMotion()){el.classList.remove('dice-pop');void el.offsetWidth;el.classList.add('dice-pop')}
    const m=MA(id);if(id&&m&&canAnyMatch(m)&&isAnyLive(id)){const L=m.live||{},s=L.active||'h';put('matches/'+id+'/events',uid(),{t:'dice',text:txt,team:s,half:int0(L.half)||1,turn:int0(L['turn'+s.toUpperCase()]),at:Date.now(),by:S.me.id||''}).catch(fail)}},
  ev:(id,el)=>evForm(id,el.dataset.k,el.dataset.s),
  lvTimer:id=>lvClkToggle(id),
  lvTimerReset:id=>{lvClkReset(id);toast('Turn timer reset to 4:00.')},
  lvTab(id,el){const u=liveUi[id]||(liveUi[id]={}),next=el.dataset.s==='a'?'a':'h';if(u.mSide&&u.mSide!==next)u.slideDir=next==='a'?'l':'r';u.mSide=next;schedule()},
  lvSkin(){const next=lvFantasyOn()?'':'fantasy';try{if(next)localStorage.setItem('bb.lvskin',next);else localStorage.removeItem('bb.lvskin')}catch{}if(next)loadFantasyFonts();schedule();toast(next?'Fantasy Tavern mode enabled!':'Standard layout restored.')},
  lvDrawer(id,el){const u=liveUi[id]||(liveUi[id]={}),tab=el.dataset.tab||'close';
    const closeSmooth=()=>{const d=$('#lvDrawer'),b=document.querySelector('.lvdraw-back');if(d&&!calmMotion()){d.classList.add('closing');b?.classList.add('closing');setTimeout(()=>{u.drawer=false;schedule()},120);return}u.drawer=false;schedule()};
    if(tab==='close'){closeSmooth();return}
    if(el.dataset.tog&&u.drawer&&u.dTab===tab){closeSmooth();return}
    u.drawer=true;u.dTab=tab;
    if(tab==='roster'){const m=MA(id),L=m?.live||{},canS=s=>isLfx(m)?(!!S.me.id&&mSide(m,s).L?.ownerId===S.me.id):canTeam(tidOf(m,s)),ms=u.mSide||L.active||(!canS('h')&&canS('a')?'a':'h');u.dRoOpenH=ms==='h';u.dRoOpenA=ms==='a'}
    schedule()},
  toPromptOff(id){if(liveUi[id]){liveUi[id].toPrompt=null;schedule()}},
  async turnover(id,el){const m=MA(id);if(!isAnyLive(id))return;const L=m.live||{},s=el.dataset.s==='a'?'a':'h';if(L.active!==s)return toast(`It isn't ${mSideName(m,s)}'s turn.`);
    const lp=nextTurnPatch(L);
    const prevT={half:int0(L.half)||1,active:L.active||'',turnH:int0(L.turnH),turnA:int0(L.turnA)};
    const nextT=lp?{half:prevT.half,active:lp.active||'',turnH:lp.turnH!=null?int0(lp.turnH):prevT.turnH,turnA:lp.turnA!=null?int0(lp.turnA):prevT.turnA}:null;
    const e={t:'to',team:s,half:prevT.half,turn:int0(L['turn'+s.toUpperCase()]),at:Date.now(),by:S.me.id||'',...(nextT?{prevTurn:prevT,nextTurn:nextT}:{})};
    try{if(liveUi[id])liveUi[id].toPrompt=null;
      lvClkReset(id);pendingToFlash=true;
      await commitTurn(id,{extraEvents:[e],nextLive:lp||{},last:`Turnover ${mSideName(m,s)}`});
      toast(lp&&lp.active?`Turnover — ${mSideName(m,lp.active)}'s turn.`:'Turnover logged.')}catch(err){pendingToFlash=false;fail(err)}},
  async evDel(id,el){
    try{
      if(el.dataset.buf==='1'){
        const ev=await undoPendingEvent(id,el.dataset.i);
        if(ev)toast(`Undid: ${evShortLabel(ev,MA(id))}.`);
        return;
      }
      const ev=EV.list.get(el.dataset.i);
      const res=await undoCommittedEvent(id,ev);
      if(res)toast(res.restoredTurn&&res.restoredTurn.active?`Undone — back to ${mSideName(MA(id),res.restoredTurn.active)} Turn ${int0(res.restoredTurn['turn'+res.restoredTurn.active.toUpperCase()])}.`:'Undone.');
    }catch(e){fail(e)}},
  async lvUndo(id){const m=MA(id);if(!isAnyLive(id))return;
    const hit=lastUndoableEv(m);if(!hit)return toast('Nothing to undo.');
    try{
      if(hit.buf){
        const ev=await undoPendingEvent(id,hit.ev.id);
        if(ev)toast(`Undid: ${evShortLabel(ev,MA(id))}.`);
        return;
      }
      const res=await undoCommittedEvent(id,hit.ev);
      if(res){
        const lbl=evShortLabel(res.ev,MA(id));
        toast(res.restoredTurn&&res.restoredTurn.active?`Undid ${lbl} — back to ${mSideName(MA(id),res.restoredTurn.active)} Turn ${int0(res.restoredTurn['turn'+res.restoredTurn.active.toUpperCase()])}.`:`Undid: ${lbl}.`);
      }
    }catch(e){fail(e)}},
  async endTurn(id){const lp=nextTurnPatch(MA(id)?.live);if(!lp)return;
    if(liveUi[id])liveUi[id].toPrompt=null;
    lvClkReset(id);
    try{await commitTurn(id,{nextLive:lp})}catch(e){fail(e)}},
  async turnBack(id){const m=MA(id),L=m?.live||{},s=L.active;if(!s)return;const k='turn'+s.toUpperCase(),t=int0(L[k]),o=other(s),to=int0(L['turn'+o.toUpperCase()]);if(t<=1&&!to)return toast('This is the first turn of the half.');
    if(liveUi[id])liveUi[id].toPrompt=null;
    lvClkReset(id);
    const curHalf=int0(L.half)||1,tKey=`${curHalf}:${s}:${t}`,bufN=turnBufOf(m).length;
    const snap=ensureTurnSnap(m);
    const keepT=adminUI()?['lore','kick','turn']:['lore','kick','turn','dice','wx'];
    try{
      const rm=evList().filter(e=>!keepT.includes(e.t)&&!e.ko&&(e.turnKey===tKey||(!e.turnKey&&int0(e.half)===curHalf&&int0(e.turn)===t&&e.team===s)));
      for(const ev of rm)await del('matches/'+id+'/events',ev.id);
      const rmIds=new Set(rm.map(e=>e.id)),remList=evList().filter(e=>!rmIds.has(e.id));
      const tot=evTotals(remList),prevActive=to?o:s,nextTurn=Math.max(0,t-1);
      const resReset={};
      for(const side of ['H','A']){
        resReset['rr'+side]=int0(snap['rr'+side]);
        resReset['rrUsed'+side]=int0(snap['rrUsed'+side]);
        resReset['apo'+side]=!!snap['apo'+side];
        if(snap['apoN'+side]!=null)resReset['apoN'+side]=int0(snap['apoN'+side]);
        resReset['bribe'+side]=int0(snap['bribe'+side]);
      }
      for(const ev of rm){
        if(!['rr','bribe','apo'].includes(ev.t))continue;
        const es=ev.team==='a'?'A':'H',cnt=Math.max(1,int0(ev.count)||1);
        if(ev.t==='apo'){const R2=liveResOf(m,ev.team);if(R2.apoMax>1){const n=Math.max(0,(resReset['apoN'+es]??R2.apoUsedCount)-cnt);resReset['apoN'+es]=n;resReset['apo'+es]=n>=R2.apoMax}else resReset['apo'+es]=false}
        else if(ev.t==='bribe')resReset['bribe'+es]=Math.max(0,(resReset['bribe'+es]??int0(L['bribe'+es]))-cnt);
        else if(ev.kind==='add')resReset['rr'+es]=Math.max(0,(resReset['rr'+es]??liveResOf(m,ev.team).rr)-cnt);
        else{resReset['rr'+es]=(resReset['rr'+es]??liveResOf(m,ev.team).rr)+cnt;resReset['rrUsed'+es]=Math.max(0,(resReset['rrUsed'+es]??int0(L['rrUsed'+es]))-cnt)}
      }
      const mergedL={...L,...resReset,...tot,active:prevActive,[k]:nextTurn,turnBuf:[]};
      const nextSnap=snapTurnRes(m,mergedL);
      const last=remList[remList.length-1],lastTxt=last?String(evText(last,m)).replace(/<[^>]+>/g,'').trim().slice(0,120):'';
      const livePatch={...resReset,...tot,active:prevActive,[k]:nextTurn,turnBuf:[],turnSnap:nextSnap,updatedAt:Date.now(),last:lastTxt};
      if(isLfx(m)){
        const evArr=remList.filter(e=>e.t==='td'||e.t==='cas').map(e=>({t:e.t,s:e.team==='a'?'a':'h',p:e.pid||'',at:e.at||Date.now()}));
        const extras={hfoul:tot.hfoul,afoul:tot.afoul,hsent:tot.hsent,asent:tot.asent,hsurf:tot.hsurf,asurf:tot.asurf,hpray:tot.hpray,apray:tot.apray};
        await patch('matches',id,{hs:tot.hs,as:tot.as,hcas:tot.hcas,acas:tot.acas,ev:evArr,extras,live:livePatch,updatedAt:Date.now()});
      }else{
        await patch('matches',id,{live:livePatch});
      }
      toast(bufN||rm.length?`Rolled back Turn ${t} — nothing from that turn was logged.`:`Back to ${mSideName(m,prevActive)} Turn ${int0(mergedL['turn'+prevActive.toUpperCase()])}.`);
    }catch(e){fail(e)}},
  async half(id){if(!halfTime(MA(id)))return toast('The second half starts after both teams have played all 8 turns of the first half.');if(!await confirmDlg('Start the 2nd half','Start the second half? Both turn counters go back to 0, Team Re-rolls reset for the new half, and the team that received in the first half kicks off.','Start 2nd half'))return;closeDlg();try{if(liveUi[id])liveUi[id].toPrompt=null;lvClkReset(id);if(turnBufOf(MA(id)).length)await commitTurn(id);const m=MA(id),hr=liveResOf(m,'h').baseRR,ar=liveResOf(m,'a').baseRR;const h2={half:2,turnH:0,turnA:0,active:'',rrH:hr,rrMaxH:hr,rrUsedH:0,rrA:ar,rrMaxA:ar,rrUsedA:0,turnBuf:[],updatedAt:Date.now()};h2.turnSnap=snapTurnRes(m,{...(m.live||{}),...h2});await patch('matches',id,{live:h2});await put('matches/'+id+'/events',uid(),{t:'turn',text:'Second half kicked off (re-rolls reset)',half:2,turn:0,at:Date.now(),by:S.me.id||''})}catch(e){fail(e)}},
  async rrUse(id,el){const m=MA(id);if(!isAnyLive(id)||el.disabled)return;const s=el.dataset.s==='a'?'a':'h',S_=s.toUpperCase(),R=liveResOf(m,s),L=m.live||{};if(R.rr<=0)return toast('No re-rolls left.');
    el.disabled=true;
    try{await stageTurnEvent(id,{t:'rr',kind:'use',team:s,left:R.rr-1,half:int0(L.half)||1,turn:liveTurnOf(L,s),at:Date.now(),by:S.me.id||''},{['rr'+S_]:R.rr-1,['rrMax'+S_]:R.rrMax,['rrUsed'+S_]:R.rrUsed+1,last:`Re-roll used ${mSideName(m,s)}`});toast(`Re-roll used: ${R.rr-1} left.`)}catch(e){el.disabled=false;fail(e)}},
  rrAdd(id,el){const m=MA(id);if(!isAnyLive(id))return;const s=el.dataset.s==='a'?'a':'h',S_=s.toUpperCase(),R=liveResOf(m,s),snm=mSideName(m,s),list=evAll(m);
    const lastKick=[...list].reverse().find(e=>e.t==='kick');
    const starHasLeader=nm=>{const sp=starInfo(nm);if(!sp)return false;return /\bleader\b/i.test(sp.pair?sp.pair.map(p=>p.sk||'').join(', '):(sp.sk||''))};
    const hasLeader=isLfx(m)?lfxRosterEntries(m,s).some(p=>/\bleader\b/i.test([p.skBase,...(p.skExtra||[]).map(x=>Array.isArray(x)?x[0]:x)].join(', '))):(roster(tidOf(m,s)).some(p=>pActive(p)&&!pst(p.id).mng&&pSkills(p).some(sk=>/^leader$/i.test(sk)))||matchInds(T(tidOf(m,s)),m.id).some(x=>x.k==='star'&&starHasLeader(x.name)));
    const brilliant=lastKick&&int0(lastKick.roll)===7;
    const hints=[brilliant?'The latest kick-off was <b>Brilliant Coaching</b> (7).':'',hasLeader?'This team has a player with <b>Leader</b> on its roster.':'',list.some(e=>e.t==='prayer'&&e.team===s)?'This team has a Prayer to Nuffle in the feed.':''].filter(Boolean);
    openDlg(`Add a re-roll: ${snm}`,`<div class="fields">${sel('What earned the re-roll?','why',[['','Choose the reason…'],['Brilliant Coaching (kick-off)','Brilliant Coaching (kick-off)'],['Leader skill','Leader skill'],['Prayer to Nuffle','Prayer to Nuffle'],['Other','Other (explain below)']],brilliant?'Brilliant Coaching (kick-off)':'','full')}${fld('Note (optional)','text','','maxlength="120" placeholder="e.g. won the Brilliant Coaching roll"','full')}</div>
    <div class="note small" style="margin-top:10px">${hints.length?hints.join('<br>'):'Nothing in the match log shows this team earning a re-roll yet.'}</div>
    <p class="small mute" style="margin:10px 0 6px">This adds one re-roll for now only. The team’s ${R.rrMax} re-rolls per half stay the same.</p><div class="full">${chk('Yes, a rule gave this team an extra re-roll','sure',false)}</div>`,{submit:'Add re-roll',handler:async(g,fd)=>{
      if(!isAnyLive(id))bad('The match is no longer live.');const why=g('why'),tx=g('text');if(!why)bad('Choose what earned the re-roll.');if(why==='Other'&&!tx)bad('Explain what earned the re-roll in the note field.');if(!fd.has('sure'))bad('Tick the box to confirm a re-roll was really earned.');
      const R2=liveResOf(MA(id),s),L2=MA(id).live||{};
      await stageTurnEvent(id,{t:'rr',kind:'add',team:s,reason:why+(tx?' – '+tx:''),left:R2.rr+1,half:int0(L2.half)||1,turn:L2.active?liveTurnOf(L2,''):liveTurnOf(L2,s),at:Date.now(),by:S.me.id||''},{['rr'+S_]:R2.rr+1,['rrMax'+S_]:R2.rrMax,last:`Re-roll gained ${snm}`});toast(`+1 re-roll for ${snm}.`)}})},
  async apoTog(id,el){const m=MA(id);if(!isAnyLive(id))return;const s=el.dataset.s==='a'?'a':'h',S_=s.toUpperCase(),R=liveResOf(m,s),L=m.live||{};
    try{if(!R.apoUsed){const nxt=R.apoUsedCount+1,done=nxt>=R.apoMax;await stageTurnEvent(id,{t:'apo',team:s,half:int0(L.half)||1,turn:L.active?liveTurnOf(L,''):liveTurnOf(L,s),at:Date.now(),by:S.me.id||''},{['apo'+S_]:done,...(R.apoMax>1?{['apoN'+S_]:nxt}:{}),last:`Apothecary ${mSideName(m,s)}`})}
      else{
        const nextBuf=turnBufOf(m).filter(e=>!(e.t==='apo'&&e.team===s));
        for(const ev of evList().filter(e=>e.t==='apo'&&e.team===s))await del('matches/'+id+'/events',ev.id).catch(()=>{});
        const snap={...ensureTurnSnap(m),['apo'+S_]:false,...(R.apoMax>1?{['apoN'+S_]:0}:{})};
        await patchLiveWithTotals(id,nextBuf,{['apo'+S_]:false,...(R.apoMax>1?{['apoN'+S_]:0}:{}),turnSnap:snap});
      }}catch(e){fail(e)}},
  async bribeUse(id,el){const m=MA(id);if(!isAnyLive(id)||el.disabled)return;const s=el.dataset.s==='a'?'a':'h',S_=s.toUpperCase(),R=liveResOf(m,s),L=m.live||{};if(!R.bribeMax||R.bribeLeft<=0)return toast('No bribes left.');
    el.disabled=true;
    try{await stageTurnEvent(id,{t:'bribe',team:s,left:R.bribeLeft-1,half:int0(L.half)||1,turn:liveTurnOf(L,s),at:Date.now(),by:S.me.id||''},{['bribe'+S_]:R.bribeUsed+1,last:`Bribe used ${mSideName(m,s)}`});toast(`Bribe used: ${R.bribeLeft-1} left.`)}catch(e){el.disabled=false;fail(e)}},
  async endLive(id){if(mPhase(M(id))==='live'&&!fullTime(M(id)))return toast('The match ends after both teams have played all 8 turns of the second half. If a team gives up, use Forfeit.');if(!await confirmDlg('End the match',"End the match and move on to the post-game? Logging stops for everyone, and anyone watching moves to the post-game. If it was a mistake, there's a button there to go back to the live match.",'End match'))return;closeDlg();
    try{const m=M(id);if(mPhase(m)!=='live'){location.hash='#post-'+id;return}if(turnBufOf(m).length)await commitTurn(id,{nextLive:{active:''}});delete liveUi[id];delete liveTimer[id];lvClkStopIfIdle();await patch('matches',id,{phase:'post',live:{on:false,active:'',turnBuf:[],endedAt:Date.now(),updatedAt:Date.now()}});logEv(`Ended the live match ${tname(m.home)} v ${tname(m.away)}`,'#match-'+id);location.hash='#post-'+id}catch(e){fail(e)}},
  forfeit(id){const m=M(id),L=m.live||{};
    openDlg('Forfeit the match',`<p>Which team gives up? The match ends now and goes to the post-game, where that team is recorded as conceding.</p>
    <div class="forfopts">${['h','a'].map(s=>`<label class="c"><input type="radio" name="who" value="${s}"> ${crest(T(tidOf(m,s)),22)} ${esc(tname(tidOf(m,s)))} gives up</label>`).join('')}</div>
    <p class="small mute">Under the league rules a team that concedes gets no winnings${kindOf(m)==='friendly'?' and may lose dedicated fans':', may lose dedicated fans, and its opponent gets its MVP rolls'}. If it was a mistake, the post-game has a button to go back to the live match.</p>`,{submit:'Forfeit the match',danger:true,handler:async g=>{
      const w=g('who');if(w!=='h'&&w!=='a')bad('Choose the team that gives up.');if(mPhase(M(id))!=='live')bad('The match is no longer live.');
      delete liveUi[id];delete liveTimer[id];lvClkStopIfIdle();
      const curL=M(id)?.live||L,prevAct=curL.active||'',now=Date.now();
      await commitTurn(id,{extraEvents:[{t:'forfeit',team:w,half:int0(curL.half)||1,turn:curL.active?liveTurnOf(curL,''):int0(curL['turn'+w.toUpperCase()]),at:now,by:S.me.id||''}],nextLive:{prevActive:prevAct}});
      await patch('matches',id,{phase:'post',forfeit:w==='h'?'home':'away',live:{on:false,active:'',prevActive:prevAct,turnBuf:[],endedAt:now,updatedAt:now}});
      logEv(`${tname(tidOf(m,w))} forfeited ${tname(m.home)} v ${tname(m.away)}`,'#match-'+id);location.hash='#post-'+id}})},
  async backToLive(id){if(!await confirmDlg('Back to the live match','Go back to the live match? Everyone moves back to the live page, post-game dice locks clear, and logging opens again.','Back to live'))return;closeDlg();
    try{const m0=M(id);if(mPhase(m0)!=='post')return;delete postDraft[id];delete postUi[id];for(const e of evList().filter(e=>e.t==='forfeit'))await del('matches/'+id+'/events',e.id).catch(()=>{});const prevAct=m0.live?.prevActive||'';await patch('matches',id,{phase:'live',forfeit:null,postState:null,postRolls:null,mvpRoll:null,live:{on:true,...(prevAct?{active:prevAct}:{}),prevActive:'',updatedAt:Date.now()}});location.hash='#live-'+id}catch(e){fail(e)}},
  async cancelLive(id){const cur=MA(id),lfx=isLfx(cur);
    if(!await confirmDlg('Cancel live match',lfx?'Stop the live match and delete everything logged in it? The game goes back to “not played yet”.':'Stop the live match and delete everything logged in it? Pre-game and post-game rolls will be reset, temporary journeymen and petty-cash inducements will be cleared, and the match goes back to “still to play”.','Cancel live match'))return;
    try{
      const evSnap=S.db?await S.db.collection('matches/'+id+'/events').get().catch(()=>null):null;
      const evDocs=evSnap?evSnap.docs.map(d=>({id:d.id,...d.data()})):evList();
      for(const e of evDocs)if(e.t==='lore')for(const pid of e.pics||[])del('pics',pid).catch(()=>{});
      await deleteMany('matches/'+id+'/events',evDocs.map(e=>e.id),'Deleting');
      if(!lfx){
        for(const p of jmOf(id)){await del('players',p.id).catch(()=>{});S.data.players.delete(p.id)}
        await stripCancelInds(id);
      }
      const cur2=MA(id);if(!cur2){closeDlg();return}
      const o=strip(cur2);
      if(lfx){for(const k of ['live','pre','extras','prayers','lfxStats','lfxInjs','startedAt','endedAt'])delete o[k];Object.assign(o,{status:'scheduled',hs:0,as:0,hcas:0,acas:0,ev:[],updatedAt:Date.now()})}
      else{for(const k of ['live','phase','pre','postState','postRolls','mvpRoll','forfeit','snap'])delete o[k];o.updatedAt=Date.now()}
      delete preUi[id];delete postDraft[id];delete postUi[id];delete liveUi[id];delete liveTimer[id];lvClkStopIfIdle();delete diceLast[id];preStartSent.delete(id);await put('matches',id,o);logEv(`Cancelled live match ${mSideName(cur2,'h')} v ${mSideName(cur2,'a')}`,(lfx?'#lfx-':'#match-')+id);closeDlg();location.hash=(lfx?'#lfx-':'#match-')+id;toast('Live match cancelled.')}catch(e){closeDlg();fail(e)}},
  poPicDel(id,el){const D=postOf(M(id));(D.pics||[]).splice(int0(el.dataset.i),1);D.picMsg='';schedule()},
  poRoll(id,el){const m=M(id),n=el.dataset.n,k=el.dataset.k;
    if(n==='ff'){const df=int0(T(tidOf(m,k.slice(-1).toLowerCase()))?.fans)||1,d=roll(3);return savePostRoll(id,k,df+d,'rolled',`D3 ${d} + ${df} dedicated fans`)}
    if(n==='2d6'){const a=roll(6),b=roll(6);return savePostRoll(id,k,a+b,'rolled',`${a} + ${b}`)}
    return savePostRoll(id,k,roll(+n.slice(1)),'rolled','')},
  async poReset(id,el){const k=el.dataset.k,S_=/^em[HA]$/.test(k)?k.slice(2):'';if(!await confirmDlg('Reset this roll','Clear this result so it can be rolled again? Only do this if it was rolled by mistake.','Reset'))return;closeDlg();
    const r={reset:true,by:S.me.id||'',at:Date.now()};try{await patch('matches',id,{postRolls:{[k]:r,...(S_?{['emSub'+S_]:r,['emMi'+S_]:r,['emCa'+S_]:r}:{})}})}catch(e){fail(e)}},
  async mvpRoll(id,el){const m=M(id);if(kindOf(m)==='friendly')return toast('Friendly games do not have an MVP roll.');const D=mvpSync(m,postSync(m,postOf(m))),s=el.dataset.k,S_=s.toUpperCase(),O=postCalc(m,D);
    const deadIds=new Set((D.src.injuries||[]).filter(j=>j?.kind==='dead'&&j.pid).map(j=>j.pid));
    const parts=Object.keys(D.src.stats).filter(pid=>P(pid)?.teamId===tidOf(m,s)).sort((x,y)=>byRosterOrder(P(x),P(y)));
    const aliveParts=parts.filter(pid=>!pDead(P(pid))&&!deadIds.has(pid)),minNom=Math.min(6,aliveParts.length);
    const noms=D['nom'+S_].filter(pid=>P(pid)&&!pDead(P(pid))&&!deadIds.has(pid));
    const need=Math.min(O.mvpN[s],aliveParts.length),prev=(m.mvpRoll||{})[s],prevPicked=prev?(prev.picked||[]).filter(pid=>P(pid)):[];
    if(prev&&prevPicked.length>=need)return toast('The MVP has already been rolled for this team.');
    const pool=prev?(noms.length>=need?noms:[...new Set([...prevPicked,...aliveParts])].slice(0,6)):noms;
    if(!pool.length)return toast('Nominate at least one player.');if(pool.length>6)return toast('Nominate at most six players.');
    if(!prev&&pool.length<minNom)return toast(`Nominate ${minNom} eligible player${minNom===1?'':'s'} before rolling for MVP.`);
    if(!prev&&pool.length<need)return toast(`Nominate at least ${need} players when receiving two MVPs.`);
    const picked=prevPicked.slice(),rolls=[];let guard=0;while(picked.length<Math.min(need,pool.length)&&guard++<200){const r=roll(6);rolls.push(r);if(r<=pool.length&&!picked.includes(pool[r-1]))picked.push(pool[r-1])}
    const added=picked.length-prevPicked.length,rTxt=rolls.join(', ')+(rolls.length>added?' (re-rolled)':'');
    const r={noms:pool,picked,roll:prev?`${prev.roll} + 2nd: ${rTxt}`:rolls.join(', ')+(rolls.length>picked.length?' (numbers without a nominee re-rolled)':''),how:'rolled',by:S.me.id||'',name:whoName(),at:Date.now()};
    el.disabled=true;try{await patchMatch(m,{mvpRoll:{[s]:r}});toast(`MVP for ${tname(tidOf(m,s))}: ${picked.map(pid=>P(pid)?.name).join(' and ')}`)}catch(e){el.disabled=false;fail(e)}},
  mvpEnter(id,el){const m=M(id);if(kindOf(m)==='friendly')return toast('Friendly games do not have an MVP roll.');const D=mvpSync(m,postSync(m,postOf(m))),s=el.dataset.k,S_=s.toUpperCase(),O=postCalc(m,D);
    const deadIds=new Set((D.src.injuries||[]).filter(j=>j?.kind==='dead'&&j.pid).map(j=>j.pid));
    const parts=Object.keys(D.src.stats).filter(pid=>P(pid)?.teamId===tidOf(m,s)).sort((x,y)=>byRosterOrder(P(x),P(y)));
    const aliveParts=parts.filter(pid=>!pDead(P(pid))&&!deadIds.has(pid)),minNom=Math.min(6,aliveParts.length);
    const noms=D['nom'+S_].filter(pid=>P(pid)&&!pDead(P(pid))&&!deadIds.has(pid));
    const need=Math.min(O.mvpN[s],aliveParts.length),prev=(m.mvpRoll||{})[s],prevPicked=prev?(prev.picked||[]).filter(pid=>P(pid)):[];
    if(prev&&prevPicked.length>=need)return toast('The MVP has already been rolled for this team.');
    const pool=prev?(noms.length>=need?noms:[...new Set([...prevPicked,...aliveParts])].slice(0,6)):noms;
    if(!pool.length)return toast('Nominate at least one player.');if(pool.length>6)return toast('Nominate at most six players.');
    if(!prev&&pool.length<minNom)return toast(`Nominate ${minNom} eligible player${minNom===1?'':'s'} before entering the MVP roll.`);
    if(!prev&&pool.length<need)return toast(`Nominate at least ${need} players when receiving two MVPs.`);
    const opts=[['','Choose D6 result…'],...pool.map((pid,i)=>prevPicked.includes(pid)?null:[String(i+1),`D6: ${i+1} — #${P(pid)?.num??''} ${P(pid)?.name||'?'}${P(pid)?.pos?' ('+P(pid).pos+')':''}`]).filter(Boolean)];
    const rem=need-prevPicked.length;
    openDlg(`Enter ${prev?'2nd ':''}MVP dice roll: ${tname(tidOf(m,s))}`,`<p class="small">Enter the real-dice D6 result${rem>1?'s (two different players)':''}. Once recorded, it's locked (an admin can reset it).</p><div class="fields">${sel(prev?'Second MVP (D6)':'First MVP (D6)','r1',opts,'','full')}${rem>1?sel('Second MVP (D6)','r2',opts,'','full'):''}</div>`,{submit:'Record MVP',handler:async g=>{
      const r1=int0(g('r1')),r2=rem>1?int0(g('r2')):0;if(!r1||!pool[r1-1]||prevPicked.includes(pool[r1-1]))bad('Choose a valid D6 result.');
      if(rem>1&&(!r2||!pool[r2-1]||r2===r1))bad('Choose two different nominated players.');
      const picked=rem>1?[pool[r1-1],pool[r2-1]]:[...prevPicked,pool[r1-1]];
      const rollTxt=prev?`${prev.roll} + 2nd D6: ${r1}`:rem>1?`D6: ${r1}, ${r2}`:`D6: ${r1}`;
      await patchMatch(m,{mvpRoll:{[s]:{noms:pool,picked,roll:rollTxt,how:'entered',by:S.me.id||'',name:whoName(),at:Date.now()}}});
      toast(`MVP for ${tname(tidOf(m,s))}: ${picked.map(pid=>P(pid)?.name).join(' and ')}`)}})},
  async mvpClear(id,el){const s=el.dataset.k;if(!await confirmDlg('Reset the MVP roll',`Undo the MVP roll for ${tname(tidOf(M(id),s))} so it can be rolled again? Only do this if the roll was made by mistake.`,'Reset roll'))return;closeDlg();
    try{await patch('matches',id,{mvpRoll:{[s]:null}})}catch(e){fail(e)}},
  postSave:id=>postSave(id),
};
const isLive=id=>mPhase(M(id))==='live';
const MD_PERM={backToLive:id=>canMatch(M(id))&&mPhase(M(id))==='post',poPicDel:id=>canMatch(M(id)),preWx:id=>canMatch(M(id))&&mPhase(M(id))==='pre',preStRoll:id=>canMatch(M(id))&&mPhase(M(id))==='pre',preObjRoll:(id,el)=>{const m=M(id);return canMatch(m)&&mPhase(m)==='pre'&&canTeam(tidOf(m,el.dataset.k))},objToggle:(id,el)=>{const m=M(id);return canMatch(m)&&!(m?.post&&m.post.done)&&canTeam(tidOf(m,el.dataset.k))},preReset:()=>adminUI(),wxChange:id=>canAnyMatch(MA(id))&&isAnyLive(id),kickoff:id=>canAnyMatch(MA(id))&&isAnyLive(id),preRoll:id=>canMatch(M(id))&&mPhase(M(id))==='pre',preInd:(id,el)=>{const m=M(id);return canMatch(m)&&canTeam(tidOf(m,el.dataset.k))},savePre:id=>canMatch(M(id))&&mPhase(M(id))==='pre',cancelPre:id=>canMatch(M(id))&&preOn(M(id)),startLive:id=>canMatch(M(id))&&['pre','live'].includes(mPhase(M(id))),dice:()=>true,lvTimer:()=>true,lvTimerReset:()=>true,lvTab:()=>true,lvSkin:()=>true,lvDrawer:()=>true,toPromptOff:()=>true,ev:id=>canAnyMatch(MA(id))&&isAnyLive(id),turnover:id=>canAnyMatch(MA(id))&&isAnyLive(id),evDel:id=>canAnyMatch(MA(id))&&isAnyLive(id),lvUndo:id=>canAnyMatch(MA(id))&&isAnyLive(id),endTurn:id=>canAnyMatch(MA(id))&&isAnyLive(id),turnBack:id=>canAnyMatch(MA(id))&&isAnyLive(id),half:id=>canAnyMatch(MA(id))&&isAnyLive(id),rrUse:id=>canAnyMatch(MA(id))&&isAnyLive(id),rrAdd:id=>canAnyMatch(MA(id))&&isAnyLive(id),apoTog:id=>canAnyMatch(MA(id))&&isAnyLive(id),bribeUse:id=>canAnyMatch(MA(id))&&isAnyLive(id),endLive:id=>canMatch(M(id))&&['live','post'].includes(mPhase(M(id))),forfeit:id=>canMatch(M(id))&&isLive(id),addJourney:id=>canMatch(M(id))&&mPhase(M(id))==='pre',loreAdd:id=>{const m=MA(id);return isCoach()&&(m?.status==='played'||(isLfx(m)?lfxLive(m):['live','post'].includes(mPhase(m))))},loreDel:(id,el)=>{const e=EV.list.get(el.dataset.i);return !!e&&(isAdm()||(isCoach()&&!!S.me.id&&e.by===S.me.id))},tlEdit:()=>isCoach(),tlLore:id=>{const m=MA(id);return isCoach()&&(m?.status==='played'||(isLfx(m)?lfxLive(m):['live','post'].includes(mPhase(m))))},cancelLive:id=>{const m=MA(id);return canAnyMatch(m)&&(isLfx(m)?lfxLive(m):mPhase(m)!=='done')},poRoll:(id,el)=>canMatch(M(id))&&mPhase(M(id))!=='done'&&ownRoll(M(id),el.dataset.k),poReset:()=>adminUI(),mvpRoll:id=>canMatch(M(id))&&kindOf(M(id))!=='friendly',mvpEnter:id=>canMatch(M(id))&&kindOf(M(id))!=='friendly',mvpClear:()=>adminUI(),postSave:id=>canMatch(M(id))};
function liveBanner(){
  const lv=[...S.data.matches.values()].filter(m=>m.live&&m.live.on&&T(m.home)&&T(m.away));
  const lfxLv=[...S.lfx.values()].filter(lfxLive);
  if(!lv.length&&!lfxLv.length)return '';
  const row=m=>{const lfx=isLfx(m),H=mSide(m,'h'),A=mSide(m,'a'),L=m.live||{},hs=lfx?int0(m.hs):int0(L.hs),as=lfx?int0(m.as):int0(L.as);
    return `<a class="livebar" href="#${lfx?'lfx':'live'}-${esc(m.id)}" title="${esc(H.name)} v ${esc(A.name)}"><span class="livepill">Live</span>${m.pre?.weather?wxIcon(m.pre.weather,30):''}<span class="lt"><b class="row" style="gap:6px;flex-wrap:nowrap">${H.crest(24)}${tDisp(H.name)}<span style="white-space:nowrap">${hs} – ${as}</span>${tDisp(A.name)}${A.crest(24)}</b><span class="mute small">${int0(L.half)===2?'2nd half':'1st half'}${L.last?' · '+esc(L.last):''}</span></span><span class="btn sm">Watch</span></a>`};
  return [...lv,...lfxLv].map(row).join('');
}

const ROLE_ACT={
  signUp:()=>signUpForm(),
  setRole:(id,el)=>setRole(id,el.dataset.role),
  staff:(id,el)=>staffAct(id,el),
  delInd(id,el){const t=T(id);if(!t)return;const item=(t.inducements||[]).find(x=>x.id===el.dataset.i),back=el.dataset.ref==='1'?num(item?.trCost||(item?.src==='treasury'?num(item.cost)*(int0(item.qty)||1):0)):0;return saveTeam(t,{inducements:(t.inducements||[]).filter(x=>x.id!==el.dataset.i)},back>0?{amount:back,note:`Inducement removed: ${item?.name||'item'}`}:null).then(()=>toast(back>0?`Removed (${fmtK(back)} back in treasury).`:'Removed.'))},
  async clearInd(id){if(!await confirmDlg('Clear inducements','Clear all inducements for this team? Use this after the game they were bought for.','Clear'))return;try{await saveTeam(T(id),{inducements:[]});closeDlg();toast('Inducements cleared.')}catch(e){closeDlg();fail(e)}},
};
const PERM={emLate:id=>canTeam(id),bkLater:()=>true,installGo:()=>true,installOff:()=>true,setTheme:()=>true,tvToggle:()=>true,standToggle:()=>true,standView:()=>true,standCopy:()=>true,sbMng:()=>true,redraftCalc:()=>true,statsScope:()=>true,calDay:()=>true,calJump:()=>true,calMove:()=>true,calToday:()=>true,roundCopy:()=>true,calAdd:()=>true,calFile:()=>true,calCopy:()=>true,homeArrange:()=>true,homeDone:()=>true,homeReset:()=>true,homeUseBase:()=>true,homeSaveMe:()=>true,homeSaveBase:()=>adminUI(),homeWide:()=>true,homeHide:()=>true,hireJm:id=>canTeam(P(id)?.teamId),motto:(id,el)=>canTeam(el.dataset.k==='team'?id:P(id)?.teamId),mottoHint:(id,el)=>canTeam(el.dataset.k==='team'?id:P(id)?.teamId),delAccount:()=>!!S.me.id&&!S.me.owner,delMember:()=>!!S.me.owner,editMember:()=>isAdm(),resetCoachPw:()=>isAdm(),copyEmail:()=>isAdm(),logo:id=>canTeam(id),teamPhotos:id=>canTeam(id),playerPhoto:id=>canTeam(P(id)?.teamId),apoToggle:id=>canTeam(id),consolidate:id=>canTeam(id),unconsolidate:id=>canTeam(id),ledgerToggle:()=>true,rMode:()=>true,rGroup:()=>true,rBatch:id=>canTeam(id),schedMatch:id=>canMatch(S.data.matches.get(id)),recapPng:()=>true,authIn:()=>true,authOut:()=>true,importData:()=>!!S.me.owner,
  rulesGrp:()=>true,rulesClear:()=>true,glossView:()=>true,nafType:()=>true,nafCat:()=>true,nafReset:()=>true,rulesPrint:()=>true,rulesDl:()=>true,
  copyRoster:()=>true,copyResult:()=>true,search:()=>true,passChart:()=>true,oddsCalc:()=>true,fxQuick:()=>true,trOpen:()=>true,viewSeason:()=>true,picView:()=>true,newsWrite:()=>isCoach(),newsEdit:id=>canNews(S.news.get(id)),newsDel:id=>canNews(S.news.get(id)),export:()=>true,toggleRetired:()=>true,lPrint:()=>true,lCopy:()=>true,teamPrint:()=>true,signUp:()=>true,
  addTeam:()=>started()?isAdm():isCoach(),addMatch:()=>isCoach(),newList:()=>isCoach(),lDup:()=>isCoach(),
  lockTeam:id=>!started()&&canTeam(id)&&!!T(id)&&!T(id).retired&&!T(id).locked,unlockTeam:id=>!started()&&isAdm()&&!!T(id)&&!!T(id).locked,
  editTeam:id=>canTeam(id),addPlayer:id=>canTeam(id),addPlayerPos:id=>canTeam(id),addLedger:()=>isAdm(),staff:id=>canTeam(id),delInd:()=>isAdm(),clearInd:id=>canTeam(id),
  delLedger:()=>isAdm(),clearLedger:()=>isAdm(),dbTeams:()=>isAdm(),dbPlayers:()=>isAdm(),
  editPlayer:id=>canTeam(P(id)?.teamId),addAdv:id=>canTeam(P(id)?.teamId),delAdv:()=>isAdm(),delPlayer:id=>isAdm()&&teamLocked(T(P(id)?.teamId)),firePlayer:id=>canTeam(P(id)?.teamId),resign:id=>canTeam(P(id)?.teamId),letGo:id=>canTeam(P(id)?.teamId),addEv:()=>isAdm(),addInj:()=>isAdm(),delEv:()=>isAdm(),delInj:()=>isAdm(),
  report:id=>canMatch(S.data.matches.get(id)),unplay:id=>canMatch(S.data.matches.get(id)),
  lAdd:id=>canList(draftOf(id)),lRace:()=>true,lVariant:id=>canList(draftOf(id)),varHelp:()=>true,lName:id=>canList(draftOf(id)),lNameAll:id=>canList(draftOf(id)),lDel:id=>canList(draftOf(id)),lRenum:id=>canList(draftOf(id)),lStar:id=>canList(draftOf(id)),lStarDel:id=>canList(draftOf(id)),lStaff:id=>canList(draftOf(id)),lInd:id=>canList(draftOf(id)),lDelList:id=>canList(draftOf(id)),
};

const RULES_ACT={
  rulesGrp:(id,el)=>{BBRules.st.ruleGroup=el.dataset.g||'all';schedule()},
  rulesClear:()=>{BBRules.st.ruleQ='';schedule();afterRender(()=>$('#rulesSearch')?.focus())},
  nafType:(id,el)=>{BBRules.st.nafType=el.dataset.t||'all';schedule()},
  nafCat:(id,el)=>{BBRules.st.nafCat=el.dataset.c||'all';schedule()},
  nafReset:()=>{BBRules.st.nafQ='';BBRules.st.nafType='all';BBRules.st.nafCat='all';schedule()},
  rulesPrint:id=>loadMod('rules').then(()=>BBRules.openOrDownload(id,'print',S.dl,toast)),
  rulesDl:id=>loadMod('rules').then(()=>BBRules.openOrDownload(id,'dl',S.dl,toast)),
};
const delBusy=new Set();
const ACT={emLate:id=>emLateForm(id),hireJm:id=>hireJourneyman(id),redraftCalc:id=>redraftCalcDlg(id),...CAL_ACT,...LIST_ACT,...LFX_ACT,...ROLE_ACT,...MD_ACT,...HOME_ACT,...RULES_ACT,
  setTheme:(id,el)=>{setTheme(el.dataset.t);schedule()},
  standToggle:()=>{standFull=!standFull;schedule()},
  statsScope:(id,el)=>{statsScope=el.dataset.v==='all'?'all':'season';schedule()},
  fxQuick:(id,el)=>{if(el.dataset.tm){fxFilter.team=fxFilter.team===el.dataset.tm?'':el.dataset.tm}else{fxFilter.status=el.dataset.st||'all';fxFilter.team='';if(fxFilter.status==='all')fxFilter.kind='all'}schedule()},
  addTeam:()=>teamForm(),editTeam:id=>teamForm(T(id)),addPlayer:id=>playerForm(id),addPlayerPos:(id,el)=>playerForm(id,null,el?.dataset.pos),editPlayer:id=>playerForm(P(id).teamId,P(id)),
  trOpen:id=>{if(dlg?.open)closeDlg();loadMod('training').then(()=>{window.__TR?.trSet?.(id);location.hash='#training';schedule()}).catch(fail)},
  addAdv:id=>advForm(P(id)),addMatch:id=>matchForm(null,id),editMatch:id=>matchForm(S.data.matches.get(id)),report:id=>reportForm(S.data.matches.get(id)),
  addLedger:id=>ledgerForm(id),clearLedger:id=>clearLedgerForm(id),genSched:()=>{setView('');genForm()},swiss:()=>{setView('');swissForm()},addBracket:()=>{setView('');bracketForm()},editLeague:leagueForm,dbTeams:()=>dbTeamsDlg(),dbPlayers:()=>dbPlayersDlg(),
  toggleRetired:()=>{showRetired=!showRetired;schedule()},
  async delAdv(id,el){if(!isAdm())return;const p=P(id),i=int0(el.dataset.i),a=(p.adv||[])[i];if(!a)return;if(!await confirmDlg('Remove advancement','Remove “'+(STAT_VT.has(a.vt)?VTYPES[a.vt]:a.skill)+'” from '+p.name+'? Its SPP are refunded and its value removed.','Remove'))return;
    try{const adv=[...(p.adv||[])];adv.splice(i,1);await put('players',id,{...strip(p),adv,updatedAt:Date.now()});closeDlg();toast('Advancement removed.')}catch(e){closeDlg();fail(e)}},
  async delLedger(id){const e=S.data.ledger.get(id);if(!e)return;if(!await confirmDlg('Remove treasury entry','Remove “'+(e.note||'entry')+'” ('+fmtK(e.amount)+')?','Remove'))return;try{await del('ledger',id);closeDlg();logEv(`${tname(e.teamId)}: removed treasury entry “${e.note||''}” (${fmtK(e.amount)})`,'#games-'+e.teamId);undoToast('Entry removed.',[['ledger',id,e]],'treasury entry removed')}catch(x){closeDlg();fail(x)}},
  async unplay(id){const m=S.data.matches.get(id),pa=pAt(m);
    // advancements bought with this game's SPP: recorded with it, or (older ones) added after it and before the team's next game
    const hits=[];for(const tid of [m.home,m.away]){const next=derive().allPlayed.filter(x=>x.id!==id&&(x.home===tid||x.away===tid)).map(pAt).filter(t=>t>pa).sort((x,y)=>x-y)[0]||Infinity;
      for(const p of roster(tid)){const took=!!(m.stats||{})[p.id],from=a=>a&&(a.mid===id||(!a.mid&&took&&num(a.at)>pa&&num(a.at)<next));
        const rm=(p.adv||[]).filter(from),pend=from(p.pendingRoll);if(rm.length||pend)hits.push({p,rm,pend})}}
    const done=m.post&&m.post.done,fans=done?m.post.fans||{}:{},em=done?m.post.em||{}:{},fanD=s=>Math.trunc(num(fans[s]));
    const undo=[...hits.map(h=>`<li>${esc(h.p.name)}: ${h.rm.map(a=>esc(STAT_VT.has(a.vt)?VTYPES[a.vt]:a.skill)).join(', ')}${h.pend?`${h.rm.length?', ':''}an unchosen random skill roll`:''}</li>`),
      ...['h','a'].filter(s=>fanD(s)).map(s=>`<li>${esc(tname(tidOf(m,s)))}: dedicated fans ${sign(-fanD(s))}</li>`),
      ...['h','a'].filter(s=>em[s]&&num(em[s].loss)).map(s=>`<li>${esc(tname(tidOf(m,s)))}: ${fmtK(num(em[s].loss))} lost to expensive mistakes is given back</li>`)];
    if(!await confirmDlg('Clear result','Clear the result of this match? Scores, player stats, injuries, winnings and the post-game rolls (MVP, fans, expensive mistakes) are removed and it goes back to “still to play”.','Clear result',undo.length?`<p class="small" style="margin:10px 0 4px"><b>Also undone:</b></p><ul class="small">${undo.join('')}</ul>`:''))return;
    try{const o=strip(m);for(const k of ['hs','as','hcas','acas','winH','winA','winner','conc','stats','injuries','extras','prayers','phase','live','post','postState','mvpRoll','postRolls','forfeit','snap'])delete o[k];preStartSent.delete(id);
      const evSnap=S.db?await S.db.collection('matches/'+id+'/events').get().catch(()=>null):null;
      if(evSnap)for(const d of evSnap.docs){if(d.data()?.t!=='lore')await del('matches/'+id+'/events',d.id).catch(()=>{})}
      await put('matches',id,{...o,status:'scheduled',updatedAt:Date.now()});delete postDraft[id];delete postUi[id];delete liveUi[id];delete preUi[id];delete liveTimer[id];lvClkStopIfIdle();
      for(const h of hits){const cur=P(h.p.id),q={...strip(cur),adv:(cur.adv||[]).filter(a=>!h.rm.some(r=>num(r.at)===num(a.at)&&r.vt===a.vt&&(r.skill||'')===(a.skill||''))),updatedAt:Date.now()};if(h.pend)delete q.pendingRoll;await put('players',cur.id,q)}
      for(const s of ['h','a']){const t=T(tidOf(m,s));if(!t)continue;
        const patchT={};
        if(fanD(s))patchT.fans=Math.min(7,Math.max(1,int0(t.fans)-fanD(s)));
        let rmWin=0;
        if(Array.isArray(t.ledgerSince?.mids)&&t.ledgerSince.mids.includes(id)){
          const mids=t.ledgerSince.mids.filter(x=>x!==id);
          patchT.ledgerSince=mids.length?{...t.ledgerSince,mids}:null;
          rmWin=m.home===t.id?num(m.winH):num(m.winA);
        }
        if(Object.keys(patchT).length)await saveTeam(t,patchT);
        if(rmWin)await put('ledger',uid(),{teamId:t.id,amount:-rmWin,note:'Match winnings removed (result cleared)',date:today(),at:Date.now()});
        if(em[s]&&num(em[s].loss))await put('ledger',uid(),{teamId:t.id,amount:num(em[s].loss),note:'Expensive mistakes given back (result cleared)',date:today(),at:Date.now()})}
      logEv(`Cleared the result of ${tname(m.home)} v ${tname(m.away)}`,'#match-'+id);closeDlg();toast('Result cleared.')}catch(e){closeDlg();fail(e)}},
  async delMatch(id){if(!await confirmDlg('Delete match','Delete this match for good? Any stats, injuries and winnings recorded on it go with it.','Delete'))return;try{const m=S.data.matches.get(id);
    const evSnap=S.db?await S.db.collection('matches/'+id+'/events').get().catch(()=>null):null;
    if(evSnap)for(const d of evSnap.docs){const ev=d.data();if(ev?.t==='lore')for(const pid of ev.pics||[])del('pics',pid).catch(()=>{});await del('matches/'+id+'/events',d.id).catch(()=>{})}
    for(const p of jmOf(id)){await del('players',p.id).catch(()=>{});S.data.players.delete(p.id)}
    if(m)await stripCancelInds(id);
    await del('matches',id);
    if(m&&m.status==='played'){
      const done=m.post&&m.post.done,fans=done?m.post.fans||{}:{},em=done?m.post.em||{}:{};
      for(const [s,tid,wk] of [['h',m.home,'winH'],['a',m.away,'winA']]){
        const t=T(tid);if(!t)continue;
        const patchT={},fd=Math.trunc(num(fans[s]));
        if(fd)patchT.fans=Math.min(7,Math.max(1,int0(t.fans)-fd));
        let rmWin=0;
        if(Array.isArray(t.ledgerSince?.mids)&&t.ledgerSince.mids.includes(id)){
          const mids=t.ledgerSince.mids.filter(x=>x!==id);
          patchT.ledgerSince=mids.length?{...t.ledgerSince,mids}:null;
          rmWin=num(m[wk]);
        }
        if(Object.keys(patchT).length)await saveTeam(t,patchT);
        if(rmWin)await put('ledger',uid(),{teamId:t.id,amount:-rmWin,note:'Match winnings removed (match deleted)',date:today(),at:Date.now()});
        if(em[s]&&num(em[s].loss))await put('ledger',uid(),{teamId:t.id,amount:num(em[s].loss),note:'Expensive mistakes given back (match deleted)',date:today(),at:Date.now()});
      }
    }
    closeDlg();location.hash='#fixtures';toast('Match deleted.')}catch(e){closeDlg();fail(e)}},
  async delPlayer(id){const p=P(id);if(!p||!isAdm()||!teamLocked(T(p.teamId))||delBusy.has(id))return;const used=[...S.data.matches.values()].some(m=>(m.stats||{})[id]||(m.injuries||[]).some(j=>j.pid===id));
    if(used){openDlg('Can\'t delete this player',`<p>${esc(p.name)} appears in match reports, so deleting them would change past results. Set their status to Retired or Released instead (Edit player).</p>`,{submit:''});return}
    const lk0=teamLocked(T(p.teamId)),back=!lk0&&(p.status||'active')==='active'?paidFor(p):0;
    if(!await confirmDlg('Delete player','Delete '+p.name+'? Use this only for players added by mistake. '+(back?fmtK(back)+' (the hire price) goes back to the treasury.':lk0?(isAdm()?(started()?'The league has started':'This team is locked in')+', so no money comes back; add a treasury entry if the hire was a mistake.':(started()?'The league has started':'This team is locked in')+', so no money comes back; ask an admin to adjust the treasury if the hire was a mistake.'):'Nothing was paid for this player, so nothing goes back.'),'Delete'))return;
    if(delBusy.has(id))return;delBusy.add(id);
    try{
      const cur=P(id);if(!cur)return;
      const back2=!teamLocked(T(cur.teamId))&&(cur.status||'active')==='active'?paidFor(cur):0;
      if(back2)await waitPreFlush(cur.teamId);
      const tm=T(cur.teamId),wasCap=tm?.captainId===id,prev=snap(cur),prevT=(back2||wasCap)?snap(tm):null;
      await del('players',id);S.data.players.delete(id);ver++;
      if(wasCap&&tm)await saveTeam(tm,{captainId:''});
      if(back2)await recordPreBuf(cur.teamId,{kind:'pl',pid:id,amt:back2,name:cur.name||'player',pos:cur.pos||''});
      closeDlg();location.hash='#team-'+cur.teamId;
      const what=`${tname(cur.teamId)}: deleted ${cur.name||'a player'}`;logEv(what,'#team-'+cur.teamId);undoToast('Player deleted.'+(back2?' '+fmtK(back2)+' back in the treasury.':''),[['players',id,prev],...((back2||wasCap)&&prevT?[['teams',cur.teamId,prevT]]:[])],what,back2?cur.teamId:null);
    }catch(e){closeDlg();fail(e)}finally{delBusy.delete(id)}},
  firePlayer:id=>firePlayer(id),addEv:id=>careerForm(id),motto:(id,el)=>mottoForm(el.dataset.k,id),mottoHint:(id,el)=>mottoHintOff(el.dataset.k,id),addInj:id=>injForm(id),
  delEv(id,el){return delHandAdded(id,'ev',int0(el.dataset.i))},delInj(id,el){return delHandAdded(id,'inj',int0(el.dataset.i))},
  async copyResult(id){const m=S.data.matches.get(id);if(!m)return;const txt=resultText(m);try{await navigator.clipboard.writeText(txt);toast('Result copied. Paste it into your group chat.')}catch{openDlg('Result for the group chat',`<p class="small">Copy this text:</p><textarea readonly style="min-height:220px">${esc(txt)}</textarea>`,{submit:''})}},
  search:()=>searchDlg(),passChart:(id,el)=>passChartDlg(el?.dataset?.tab||'pass'),oddsCalc:()=>oddsDlg(),
  glossView:id=>{glossView=id==='list'?'list':'cards';try{localStorage.setItem('tbb-gloss-view',glossView)}catch{}schedule()},
  newsWrite:(id,el)=>newsForm(null,el?.dataset.mid),newsEdit:id=>newsForm(id),newsDel:id=>newsDelete(id),picView:id=>picView(id),
  viewSeason(id,el){const k=el?.dataset.k||'';seasMenu(false);calSt.day='';calSt.month='';setView(k);if(!['home','standings','fixtures','playoffs'].includes(route().v))location.hash='#home';toast(k?`Showing ${k}. Use the Home menu to go back.`:'Back to the current season.')},
  startLeague:()=>{setView('');startForm()},newSeason:()=>{seasMenu(false);setView('');seasonForm()},resign:id=>resignPlayer(id),letGo:id=>letGo(id),
  async lockTeam(id){
    if(started())return;
    const t0=T(id);if(!t0||t0.retired||t0.locked||!canTeam(id))return;
    const iss=teamIssues(t0);if(iss.length)return toast('Fix your team-building checklist first: '+iss[0]);
    const ov=teamAuditOver(t0);if(ov.over>0&&!isAdm())return toast(`Team is ${fmtK(ov.over)} over the ${fmtK(ov.cap)} starting budget — ask a commissioner to check before locking.`);
    const warnHtml=ov.over>0?`<p class="note warn small" style="margin:8px 0 0"><b>Admin note:</b> This team is currently ${fmtK(ov.over)} over the ${fmtK(ov.cap)} starting budget.</p>`:'';
    const rulesHtml=`${warnHtml}<ul class="small" style="margin:8px 0 0"><li>You can play pre-season friendlies against other locked teams, earn SPP, take advancements, and hire journeymen.</li><li>Team re-rolls cost double (${fmtK(num(t0.rerollCost)*2)} to buy; team value still counts ${fmtK(t0.rerollCost)}).</li><li>Firing players or removing sideline staff gives no refund.</li><li>Dedicated fans only change in the post-game, and your Team Captain (if any) is locked.</li><li>Only a commissioner/admin can unlock the team back to team building.</li></ul>`;
    if(!await confirmDlg(`Lock ${t0.name} for friendlies?`,`End team building early for ${t0.name} so it can play pre-season friendlies right away?`,'Lock team',rulesHtml))return;
    try{
      closeDlg();
      clearTimeout(preTimers[id]);delete preTimers[id];
      await waitPreFlush(id);
      if(T(id)?.preBuf)await flushPreBuf(id);
      const curT=T(id);if(!curT||curT.locked)return;
      const now=Date.now(),d0=today(),o={...strip(curT),locked:true,lockedOn:d0,lockedAt:now,updatedAt:now};
      delete o.preBuf;delete o.ledgerCut;
      await put('teams',id,o);S.data.teams.set(id,{...o,id});ver++;schedule();
      logEv(`${curT.name}: locked in early for pre-season friendlies`,'#team-'+id);
      toast(`${curT.name} is locked and ready for pre-season friendlies.`);
    }catch(e){fail(e)}
  },
  async unlockTeam(id){
    if(started()||!isAdm())return;
    const t0=T(id);if(!t0||!t0.locked)return;
    if(!await confirmDlg(`Unlock ${t0.name}?`,`Return ${t0.name} to team building? Team re-rolls will go back to normal price and firing players or removing staff will refund again.`,'Unlock team'))return;
    try{
      closeDlg();
      const curT=T(id);if(!curT)return;
      const o={...strip(curT),updatedAt:Date.now()};delete o.locked;delete o.lockedOn;delete o.lockedAt;
      await put('teams',id,o);S.data.teams.set(id,{...o,id});ver++;schedule();
      logEv(`${curT.name}: unlocked back to team building (commissioner)`,'#team-'+id);
      toast(`${curT.name} returned to team building.`);
    }catch(e){fail(e)}
  },
  async unstartLeague(){if(!await confirmDlg('Reopen team building','Go back to team building? Firing players will refund their hire price again and re-rolls go back to their normal price. Fixtures and seeds are kept.','Reopen'))return;
    try{await put('league','main',{...strip(lg()),started:false,updatedAt:Date.now()});closeDlg();logEv('Reopened team building','#league');toast('Team building reopened.')}catch(e){closeDlg();fail(e)}},
  async delTeam(id){const t=T(id);if(!t)return;
    const myMs=[...S.data.matches.values()].filter(m=>m.home===id||m.away===id);
    const playedMs=myMs.filter(m=>m.status==='played'),upMs=myMs.filter(m=>m.status!=='played');
    const brs=[...S.data.brackets.values()].filter(b=>(b.seeds||[]).includes(id));
    if(playedMs.length||brs.length){
      const why=[playedMs.length?`${playedMs.length} played match${playedMs.length===1?'':'es'}`:'',brs.length?'a playoff seeding':''].filter(Boolean).join(' and ');
      openDlg('Can\'t delete this team',`<p>${esc(t.name)} has ${why}. ${t.retired?'Use Reset to purge its match results and playoff seeding first, then delete the team.':'Mark the team as retired (Edit team), or use Reset to purge its match results first.'}</p>`,{submit:''});return}
    const extra=upMs.length?`, and its ${upMs.length} upcoming match${upMs.length===1?'':'es'}`:'';
    if(!await confirmDlg('Delete team',`Delete ${t.name}, its roster, its treasury entries${extra}? This can't be undone.`,'Delete team'))return;
    try{
      clearTimeout(preTimers[id]);delete preTimers[id];await waitPreFlush(id);
      if(upMs.length)await deleteMany('matches',upMs.map(m=>m.id),'Deleting matches');
      await deleteMany('players',roster(id).map(p=>p.id),'Deleting players');
      await deleteMany('ledger',[...S.data.ledger.values()].filter(e=>e.teamId===id).map(e=>e.id),'Deleting entries');
      const L0=lg(),lPatch={};
      if(Array.isArray(L0.seeds)&&L0.seeds.includes(id))lPatch.seeds=L0.seeds.filter(x=>x!==id);
      if(L0.byes&&typeof L0.byes==='object'&&!Array.isArray(L0.byes)){
        let byesCh=false;const nb={};
        for(const [rk,arr] of Object.entries(L0.byes)){
          if(Array.isArray(arr)){const f=arr.filter(x=>x!==id);if(f.length!==arr.length)byesCh=true;if(f.length)nb[rk]=f}
          else nb[rk]=arr;
        }
        if(byesCh)lPatch.byes=nb;
      }else if(Array.isArray(L0.byes)&&L0.byes.includes(id))lPatch.byes=L0.byes.filter(x=>x!==id);
      if(Object.keys(lPatch).length)await put('league','main',{...strip(L0),...lPatch,updatedAt:Date.now()});
      await del('teams',id);
      logEv(`Deleted team ${t.name}`,'#teams');
      closeDlg();location.hash='#teams';toast('Team deleted.');
    }catch(e){closeDlg();fail(e)}},
  async resetTeam(id){const t=T(id);if(!t)return;
    const ps=roster(id),ms=[...S.data.matches.values()].filter(m=>m.home===id||m.away===id);
    const playedN=ms.filter(m=>m.status==='played').length,upN=ms.length-playedN;
    const led=[...S.data.ledger.values()].filter(e=>e.teamId===id);
    const brs=[...S.data.brackets.values()].filter(b=>(b.seeds||[]).includes(id));
    const start=startTr();
    const parts=[ps.length?`${ps.length} player${ps.length===1?'':'s'}`:'',playedN?`${playedN} match result${playedN===1?'':'s'}`:'',upN?`${upN} upcoming match${upN===1?'':'es'}`:'',brs.length?'playoff seeding':'','sideline staff, inducements, and treasury history'].filter(Boolean);
    if(!await confirmDlg('Reset team',`Reset ${t.name} to a fresh team? This permanently removes ${parts.join(', ')}. Name, race, logo, colours, coach, motto, and notes are kept, and the treasury resets to ${fmtK(start)}. This can't be undone.`,'Reset team'))return;
    try{
      clearTimeout(preTimers[id]);delete preTimers[id];await waitPreFlush(id);
      // Clean up opponent post-start winnings references before deleting played matches
      for(const m of ms){
        if(m.status!=='played')continue;
        const oppId=m.home===id?m.away:m.home,wk=m.home===id?'winA':'winH',opp=T(oppId);
        if(opp&&Array.isArray(opp.ledgerSince?.mids)&&opp.ledgerSince.mids.includes(m.id)){
          const mids=opp.ledgerSince.mids.filter(x=>x!==m.id);
          await saveTeam(opp,{ledgerSince:mids.length?{...opp.ledgerSince,mids}:null});
          if(num(m[wk]))await put('ledger',uid(),{teamId:opp.id,amount:-num(m[wk]),note:`Match winnings removed (${t.name} reset)`,date:today(),at:Date.now()});
        }
      }
      if(ms.length)await deleteMany('matches',ms.map(m=>m.id),'Removing matches');
      for(const b of brs)await put('brackets',b.id,{...strip(b),seeds:(b.seeds||[]).filter(x=>x!==id),updatedAt:Date.now()});
      if(ps.length)await deleteMany('players',ps.map(p=>p.id),'Removing players');
      if(led.length)await deleteMany('ledger',led.map(e=>e.id),'Clearing treasury');
      const curT=T(id)||t,o={...strip(curT),rerolls:0,assistants:0,cheerleaders:0,apothecary:false,fans:1,inducements:[],staffPaid:{},retired:false,updatedAt:Date.now()};
      delete o.preBuf;delete o.ledgerCut;delete o.ledgerSince;delete o.redraftCap;delete o.baseFans;delete o.carryOver;delete o.captainId;delete o.locked;delete o.lockedAt;delete o.lockedOn;
      await put('teams',id,o);S.data.teams.set(id,{...o,id});ver++;
      if(start){const lid=uid(),le={teamId:id,amount:start,note:'Starting treasury (team reset)',date:today(),at:Date.now()};await put('ledger',lid,le);S.data.ledger.set(lid,{...le,id:lid});ver++}
      logEv(`Reset team ${o.name}`,'#team-'+id);
      closeDlg();schedule();toast(`${o.name} reset: players, matches and treasury cleared.`);
    }catch(e){closeDlg();fail(e)}},
  async clearSched(){
    if(!isAdm()||derive().view)return;
    const fixtures=derive().ms.filter(untouchedFixture);
    if(!fixtures.length)return toast('No unstarted league fixtures to delete.');
    const msg=`Delete ${fixtures.length} unstarted league fixture${fixtures.length===1?'':'s'} across all rounds and teams? Games in pre-game, live or post-game and completed results are kept.`;
    if(!await confirmDlg('Delete unstarted fixtures',msg,'Delete fixtures'))return;
    let removed=0;
    try{
      for(const fixture of fixtures)if(await removeUntouchedFixture(fixture))removed++;
      const skipped=fixtures.length-removed;
      toast(`Deleted ${removed} fixture${removed===1?'':'s'}.`+(skipped?` Skipped ${skipped} that changed.`:''));
    }catch(e){toast(`Stopped after deleting ${removed} of ${fixtures.length} fixtures. Review the schedule before retrying.`)}
    finally{schedule()}
  },
  async delBracket(id){const b=S.data.brackets.get(id);if(!await confirmDlg('Delete bracket','Delete the bracket “'+(b.name||'Playoffs')+'”? Its matches stay under Matches & Results as playoff games.','Delete'))return;try{await del('brackets',id);closeDlg();toast('Bracket deleted.')}catch(e){closeDlg();fail(e)}},
  async schedSlot(id,el){const b=S.data.brackets.get(id),M=bracketModel(b),[r,i]=el.dataset.slot.split('-').map(Number),s=M.rounds[r][i];if(!s||!s.a||!s.b||s.m)return;
    try{const mid=uid();await put('matches',mid,{kind:'playoff',bracket:id,slot:s.slot,roundLabel:roundName(r,M.R),home:s.a,away:s.b,status:'scheduled',date:'',createdAt:Date.now()});toast('Playoff match scheduled.');location.hash='#match-'+mid}catch(e){fail(e)}},
  async copyRoster(id){const txt=teamText(id);try{await navigator.clipboard.writeText(txt);toast('Roster copied.')}catch{openDlg('Roster',`<textarea readonly style="min-height:300px">${esc(txt)}</textarea>`,{submit:''})}},
  delAccount:()=>delAccountFlow().catch(e=>{closeDlg();fail(e)}),
  delMember:id=>delMemberFlow(id).catch(e=>{closeDlg();fail(e)}),
  editMember:id=>editMemberForm(id),
  resetCoachPw:id=>resetCoachPwFlow(id),
  copyEmail:id=>copyCoachEmail(id),
  logo:id=>logoForm(id),
  teamPhotos:id=>teamPhotosForm(id),
  playerPhoto:id=>playerPhotoForm(id),
  apoToggle:id=>apoToggle(id),
  consolidate:id=>consolidateForm(id),
  unconsolidate(id){const t=T(id);if(t)return saveTeam(t,{ledgerCut:null}).then(()=>toast('Treasury log shows every entry again.')).catch(fail)},
  ledgerToggle(id){if(ledgerOpen.has(id))ledgerOpen.delete(id);else ledgerOpen.add(id);ver++;schedule()},
  tvToggle(id){if(tvBreakOpen.has(id))tvBreakOpen.delete(id);else tvBreakOpen.add(id);schedule()},
  rMode(id,el){rosterMode=el.dataset.m==='table'?'table':'cards';try{localStorage.setItem('bb.rosterMode',rosterMode)}catch{}ver++;schedule()},
  rGroup(){rosterGroup=!rosterGroup;ver++;schedule()},
  rBatch:id=>rosterBatchForm(id),
  schedMatch:id=>scheduleForm(id),
  recapPng:id=>matchRecapPng(id),
  authIn:()=>authForm(),
  authOut:()=>window.__auth.call('out'),
  importData:importLeagueBackup,
  export:exportLeagueBackup,
};
window.__BB={$,esc,int0,skInfo,skPlain,passBand,underPassRuler,PASS_BANDS,schedule,afterRender,toast,hico,ICO,ACT,PERM};
/*@TRAINING@*/
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b||!document.body.contains(b))return;const f=ACT[b.dataset.act];if(!f)return;e.preventDefault();
  const ok=(PERM[b.dataset.act]||MD_PERM[b.dataset.act]||LFX_PERM[b.dataset.act]||isAdm)(b.dataset.id,b);
  if(!ok){toast(!live()?'You can view the league but not edit it.':myRole()==='none'?'Sign up as a coach to make changes.':myRole()==='pending'?'Your sign-up is waiting for approval.':'Only the commissioner or an admin can do that.');return}
  if(b.closest('#lvDrawer')&&!['lvDrawer','dice','evDel','lvUndo'].includes(b.dataset.act)){const r=route();if(liveUi[r.id]){liveUi[r.id].drawer=false;schedule()}}
  Promise.resolve(f(b.dataset.id,b)).catch(err=>{console.error(err);fail(err)})});
document.addEventListener('change',e=>{
  if(e.target.id==='raceSel'&&TEAMS[e.target.value]){navReplace=true;location.replace('#race-'+e.target.value);return}
  if(e.target.id==='starsRace'){starsRace=e.target.value||'';starsFilter();return}
  if(e.target.dataset.capTeam){
    const tid=e.target.dataset.capTeam,t=T(tid);if(!t||!canTeam(tid)||!hasCaptainRule(t.raceKey))return;
    const curCap=teamCaptainId(t),pid=e.target.value||'';
    if(teamLocked(t)&&!adminUI()&&curCap&&pid!==curCap){toast('Team Captain cannot be changed mid-season unless retired or dead.');schedule();return}
    if(pid&&!canBeCaptain(t,P(pid))){toast('Big Guys and inactive players cannot be Team Captain.');schedule();return}
    saveTeam(t,{captainId:pid}).then(()=>{const cp=pid?P(pid):null;const msg=cp?`${t.name}: appointed ${cp.name} as Team Captain`:`${t.name}: cleared Team Captain`;logEv(msg,'#team-'+tid);toast(cp?`${cp.name} is now Team Captain (free Pro).`:'Team Captain cleared.')}).catch(fail);
    return;
  }
  if(e.target.id==='fxTeam'){fxFilter.team=e.target.value;schedule()}if(e.target.id==='fxStatus'){fxFilter.status=e.target.value;schedule()}if(e.target.id==='fxKind'){fxFilter.kind=e.target.value;schedule()}
});
document.addEventListener('input',e=>{if(e.target.id==='rulesSearch'&&typeof BBRules!=='undefined'){BBRules.st.ruleQ=e.target.value;schedule()}else if(e.target.id==='nafSearch'&&typeof BBRules!=='undefined'){BBRules.st.nafQ=e.target.value;schedule()}});

/* ---------- boot ---------- */

let memberMetaOff=null;
function syncMemberMetaSub(){
  if(!S.db)return;
  if(isAdm()){
    if(!memberMetaOff){
      try{memberMetaOff=S.db.collection('memberMeta').onSnapshot(snap=>{const m=new Map();for(const d of snap.docs){const v=d.data();if(v)m.set(d.id,{...v,id:d.id})}S.memberMeta=m;schedule()},()=>{memberMetaOff=null})}
      catch{memberMetaOff=null}
    }
  }else if(memberMetaOff){try{memberMetaOff()}catch{}memberMetaOff=null;S.memberMeta=new Map()}
}
render();
(async()=>{
  const timer=setTimeout(()=>{S.slow=true;schedule()},10000);
  let db=null;try{db=await window.claude?.use?.('db')}catch{}
  if(!db){clearTimeout(timer);S.failed=true;render();return}
  S.db=db;
  try{S.dl=await window.claude.use('downloads')}catch{}
  try{const u=await window.claude.use('user');S.user=u;if(u){try{S.canWrite=await u.can('data.write')}catch{}try{S.admin=await u.canEdit()}catch{}try{S.me.id=await u.id()}catch{}try{S.me.owner=!!(await u.isOwner())}catch{}}}catch{}
  let gotAll=false;
  for(const c of COLS){
    db.collection(c).onSnapshot(snap=>{
      const m=new Map();for(const d of snap.docs){const v=d.data();if(v)m.set(d.id,{...v,id:d.id})}
      if(c==='matches'){const lf=new Map();for(const [k,v] of m)if(v.kind==='lists'){lf.set(k,v);m.delete(k)}S.lfx=lf}   // team-list friendlies stay out of the league's matches
      S.data[c]=m;S.ready.add(c);ver++;
      if(!snap.metadata?.fromCache&&S.ready.size===COLS.length&&!gotAll){gotAll=true;clearTimeout(timer);S.slow=false}
      if(S.ready.size===COLS.length){syncPreBufTimers();syncMemberMetaSub();syncMyMeta()}
      schedule();
    },err=>{console.error(c,err);S.ready.add(c);if(err&&err.code==='revoked'){S.ro=true}clearTimeout(timer);schedule()});
  }
  try{db.collection('news').onSnapshot(snap=>{const m=new Map();for(const d of snap.docs){const v=d.data();if(v)m.set(d.id,{...v,id:d.id})}S.news=m;S.newsOff=false;schedule()},()=>{S.newsOff=true;schedule()})}catch{S.newsOff=true}
  try{db.collection('log').onSnapshot(snap=>{const m=new Map();for(const d of snap.docs){const v=d.data();if(v)m.set(d.id,{...v,id:d.id})}S.log=m;S.logOff=false;schedule()},()=>{S.logOff=true;schedule()})}catch{S.logOff=true}
})();
