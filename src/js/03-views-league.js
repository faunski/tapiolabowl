/* ---------- views ---------- */
/* ---------- match calendar: a month at a glance. On wide screens it sits at the right edge of the home page (like "My team" on the left);
   on smaller screens it is one of the home page blocks. ---------- */
const calWideMQ=matchMedia('(min-width:1760px)');calWideMQ.addEventListener?.('change',()=>schedule());
const calSt={month:'',day:''};
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
function calDays(){const by=new Map(),d=derive(),add=m=>{if(!by.has(m.date))by.set(m.date,[]);by.get(m.date).push(m)};for(const m of d.ms)if(isDate(m.date)&&T(m.home)&&T(m.away))add(m);if(!d.view)for(const m of S.lfx.values())if(isDate(m.date))add(m);return by}   // league games and one-off friendlies
function calWidget(where){   // where: 'edge' (the right edge) or 'blk' (a home block); ids differ so both can't clash
  const by=calDays(),dates=[...by.keys()].sort(),t=today(),add=writer();   // coaches can pick any day and add a match on it
  if(!calSt.day){calSt.day=dates.find(x=>x>=t)||dates[dates.length-1]||t}
  if(!calSt.month)calSt.month=calSt.day.slice(0,7);
  const [Y,Mo]=calSt.month.split('-').map(Number),first=new Date(Y,Mo-1,1),lead=(first.getDay()+6)%7,len=new Date(Y,Mo,0).getDate();
  const wk=[...Array(7)].map((_,i)=>new Date(2024,0,1+i).toLocaleDateString(undefined,{weekday:'narrow'}));   // 1 Jan 2024 was a Monday
  const cells=[];for(let i=0;i<lead;i++)cells.push('<span class="cd out"></span>');
  for(let n=1;n<=len;n++){const ds=ymd(new Date(Y,Mo-1,n)),L=by.get(ds)||[],cls=`cd${ds===t?' today':''}${ds===calSt.day?' sel':''}${L.length?' has':''}`;
    const dots=L.slice(0,3).map(m=>`<i class="${m.status==='played'?'p':(m.live&&m.live.on)||m.status==='live'?'l':'u'}"></i>`).join('');
    cells.push(L.length||ds===calSt.day||add?`<button type="button" class="${cls}" id="cd-${where}-${ds}" data-act="calDay" data-id="${ds}" aria-pressed="${ds===calSt.day}" aria-label="${esc(fmtDate(ds))}: ${L.length} match${L.length===1?'':'es'}">${n}<span class="dots">${dots}</span></button>`:`<span class="${cls}">${n}</span>`)}
  const L=(by.get(calSt.day)||[]),nx=dates.find(x=>x>calSt.day);
  const game=m=>{if(m.kind==='lists'){const h=lfxSide(m,'home'),a=lfxSide(m,'away'),sc=lfxScore(m),lv=lfxLive(m);return `<a class="cgame lfx" data-mk="lists" href="#lfx-${esc(m.id)}" title="${esc(h.name)} v ${esc(a.name)}"><span class="cgn h">${tDisp(h.name)}${raceEmblem(h.rk,20)}</span><b class="cgs">${lv?`<span class="livepill sm">Live</span>`:sc?`${sc[0]}–${sc[1]}`:'v'}</b><span class="cgn">${raceEmblem(a.rk,20)}${tDisp(a.name)}</span><span class="cgm tiny mute">Team list one-off</span></a>`}
    const pl=m.status==='played',lv=!pl&&m.live&&m.live.on;return `<a class="cgame" data-mk="${kindOf(m)}" href="#${lv?'live':'match'}-${esc(m.id)}" title="${esc(tname(m.home))} v ${esc(tname(m.away))}"><span class="cgn h">${tDisp(tname(m.home))}${crest(T(m.home),20)}</span><b class="cgs">${pl?`${int0(m.hs)}–${int0(m.as)}`:lv?`<span class="livepill sm">Live</span>`:'v'}</b><span class="cgn">${crest(T(m.away),20)}${tDisp(tname(m.away))}</span><span class="cgm tiny mute">${mLabel(m)}</span></a>`};
  const wd=isDate(calSt.day)?(()=>{const [y,m,d]=calSt.day.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'})})():'';
  const otherDates=where==='blk'?dates.filter(ds=>ds!==calSt.day&&(ds>=t||(by.get(ds)||[]).some(m=>m.status!=='played'))).slice(0,4):[];
  const recentDates=where==='blk'&&!otherDates.length?dates.filter(ds=>ds!==calSt.day).slice(-3).reverse():[];
  const jumpDates=otherDates.length?otherDates:recentDates;
  return `<div class="cal ${where}"><div class="calgrid"><div class="calhd"><button type="button" class="btn sm cnav" id="cm-${where}-p" data-act="calMove" data-id="-1" aria-label="Previous month">‹</button><b>${esc(first.toLocaleDateString(undefined,{month:'long',year:'numeric'}))}</b><button type="button" class="btn sm cnav" id="cm-${where}-n" data-act="calMove" data-id="1" aria-label="Next month">›</button></div>
    <div class="cdays">${wk.map(w=>`<span class="cw">${esc(w)}</span>`).join('')}${cells.join('')}</div>
    <p class="calkey tiny mute"><span><i class="u"></i>to play</span><span><i class="p"></i>played</span>${t.slice(0,7)!==calSt.month?`<button type="button" class="linkbtn" data-act="calToday">Today</button>`:''}</p></div>
    <div class="calday"><h4>${esc(wd)}</h4>${L.length?L.map(game).join(''):`<p class="small mute" style="margin:0">No matches on this day.</p>`}
    ${nx&&!L.some(m=>m.status!=='played')?`<p class="small" style="margin:8px 0 0">Next match day: <button type="button" class="linkbtn" data-act="calDay" data-id="${nx}">${esc(fmtDate(nx))}</button></p>`:''}
    <div class="row" style="margin-top:10px;gap:8px">${add&&isDate(calSt.day)?`<button type="button" class="btn sm pri" data-act="addMatch" data-id="${esc(calSt.day)}">＋ Add a match</button>`:''}${calBtn('league','Add to your calendar','btn sm')}</div>
    ${jumpDates.length?`<div class="cal-up"><div class="cal-up-h">${otherDates.length?'Other upcoming match days':'Other match days'}</div><div class="cal-up-list">${jumpDates.map(ds=>{const n=(by.get(ds)||[]).length;return `<button type="button" class="cal-up-btn" data-act="calJump" data-id="${ds}">${esc(fmtDay(ds))}<span class="tiny mute">${n}</span></button>`}).join('')}</div></div>`:''}</div></div>`;
}
const calBlock=()=>`<section class="card calcard"><h3 style="margin-bottom:8px">Match calendar</h3>${calWidget('blk')}</section>`;
function renderCalSide(r){   // right edge on wide screens (home page only): Match calendar, and below it Your upcoming matches
  const el=$('#calSide');if(!el)return;
  const ok=r.v==='home'&&calWideMQ.matches&&!homeEdit&&S.ready.size>=COLS.length&&!S.failed;
  const hide=ok?homePrefs().hide:[];
  const calHtml=ok&&!hide.includes('cal')?`<section class="sbox" aria-label="Match calendar"><h3>Match calendar</h3>${calWidget('edge')}</section>`:'';
  const upHtml=ok&&!hide.includes('mine')?upcomingSideCard():'';
  const html=calHtml+upHtml;
  el.hidden=!html;el.innerHTML=html;
}
/* ---------- "put it on your home screen": the site installs as an app (manifest.webmanifest) ---------- */
let installEv=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEv=e;schedule()});   // Chrome, Edge, Samsung Internet: we show our own button
window.addEventListener('appinstalled',()=>{installEv=null;try{localStorage.setItem('tbb-install-off','1')}catch{}schedule()});
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const isIOS=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
function installCard(){
  if(standalone())return '';try{if(localStorage.getItem('tbb-install-off')==='1')return ''}catch{}
  const web=/^https?:$/.test(location.protocol)||window.__installDemo;   // (__installDemo: lets the tests show the card on a local file)
  if(!installEv&&!(web&&(matchMedia('(max-width: 900px)').matches||isIOS())))return '';
  const how=installEv?'':isIOS()?'Tap the Share button <svg class="shr" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M10 2.5v10M6.5 6 10 2.5 13.5 6M6 9H4.5v8.5h11V9H14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg> at the bottom of Safari, then <b>Add to Home Screen</b>.':'Open your browser’s menu <b>⋮</b> and choose <b>Install app</b> or <b>Add to Home screen</b>.';
  return `<section class="note instcard"><img src="icon-192.png" alt="" width="44" height="44"><div><b>Put the league on your home screen</b><div class="small">${installEv?'It opens like an app, full screen and one tap away.':how}</div></div><div class="row">${installEv?'<button type="button" class="btn sm pri" data-act="installGo">Install</button>':''}<button type="button" class="btn sm" data-act="installOff">Not now</button></div></section>`;
}
/* ---------- backup reminder: the commissioner and admins see a nudge on the home page once results have piled up since the last backup ---------- */
const bkLast=()=>{let l=0;try{l=num(localStorage.getItem('tbb-backup-at'))}catch{}return Math.max(num(lg().lastBackup),l)};
async function bkMark(){const t=Date.now();try{localStorage.setItem('tbb-backup-at',String(t))}catch{}if(isAdm()&&S.data.league.get('main'))try{await patch('league','main',{lastBackup:t})}catch(e){console.warn('backup time not saved to the league',e)}schedule()}
function bkSince(){const l=bkLast();return derive().allPlayed.filter(m=>!l||pAt(m)>l).length}
function backupNote(){
  if(!adminUI())return '';const l=bkLast(),n=bkSince();if(!n)return '';
  try{if(num(localStorage.getItem('tbb-backup-later'))>Date.now())return ''}catch{}
  if(l&&n<3&&Date.now()-l<7*864e5)return '';   // a result or two, recently backed up: no need yet
  return `<section class="note bknote"><div><b>Time for a backup</b><div class="small">${l?`${n} result${n===1?' has':'s have'} been added since the last backup (${esc(ago(l))}).`:`No backup has been downloaded yet, and the league has ${n} result${n===1?'':'s'}.`} Back up teams, players, results and match logs. News, pictures and sign-in accounts are separate.</div></div><div class="row"><button type="button" class="btn sm pri" data-act="export">Download backup</button><button type="button" class="btn sm" data-act="bkLater">Remind me later</button></div></section>`;
}
function roundSummary(){   // the latest league round with a result: its scores and what stood out
  const d=derive(),lp=d.played.filter(m=>kindOf(m)==='league'&&int0(m.round)>0);if(!lp.length)return null;
  const R=Math.max(...lp.map(m=>int0(m.round))),all=d.ms.filter(m=>kindOf(m)==='league'&&int0(m.round)===R),pl=all.filter(m=>m.status==='played');
  const H=[],name=id=>tname(id),pn=id=>`${P(id)?.name||'Unknown'} (${tname(P(id)?.teamId)})`;
  const big=pl.filter(m=>!m.conc).map(m=>({m,g:Math.abs(int0(m.hs)-int0(m.as))})).sort((a,b)=>b.g-a.g)[0];
  if(big&&big.g>0){const m=big.m,hw=int0(m.hs)>int0(m.as),w=hw?m.home:m.away,l=hw?m.away:m.home;H.push(['Biggest win',`${name(w)} beat ${name(l)} ${Math.max(int0(m.hs),int0(m.as))}–${Math.min(int0(m.hs),int0(m.as))}`,m.id])}
  const tdm=pl.filter(m=>!m.conc).map(m=>({m,n:int0(m.hs)+int0(m.as)})).sort((a,b)=>b.n-a.n)[0];
  if(tdm&&tdm.n>=4&&(!big||tdm.m!==big.m))H.push(['Most touchdowns',`${name(tdm.m.home)} v ${name(tdm.m.away)}, ${tdm.n} in all`,tdm.m.id]);
  const cas=pl.flatMap(m=>[{m,id:m.home,n:int0(m.hcas),o:m.away},{m,id:m.away,n:int0(m.acas),o:m.home}]).sort((a,b)=>b.n-a.n)[0];
  if(cas&&cas.n>0)H.push(['Most casualties',`${name(cas.id)} caused ${cas.n} against ${name(cas.o)}`,cas.m.id]);
  const sum=k=>{const o={};for(const m of pl)for(const [pid,st] of Object.entries(m.stats||{}))if(P(pid)&&int0(st[k]))o[pid]=(o[pid]||0)+int0(st[k]);return Object.entries(o).sort((a,b)=>b[1]-a[1])};
  const td=sum('td');if(td.length){const top=td.filter(x=>x[1]===td[0][1]).slice(0,3);H.push([top.length>1?'Top scorers':'Top scorer',`${top.map(x=>pn(x[0])).join(', ')}: ${td[0][1]} touchdown${td[0][1]===1?'':'s'}`])}
  const mvp=sum('mvp');if(mvp.length)H.push([mvp.length>1?'MVPs':'MVP',mvp.slice(0,6).map(x=>pn(x[0])).join(', ')]);
  const dead=pl.flatMap(m=>(m.injuries||[]).filter(j=>j.kind==='dead'&&P(j.pid)));if(dead.length)H.push(['Killed',dead.map(j=>pn(j.pid)).join(', ')]);
  return {R,all,pl,H};
}
function roundText(){const r=roundSummary();if(!r)return '';const c=cfg();
  return [`${c.name||'Blood Bowl'} · Round ${r.R}${r.pl.length<r.all.length?` (${r.pl.length} of ${r.all.length} games played)`:''}`,'',...r.pl.map(m=>`${tname(m.home)} ${int0(m.hs)} – ${int0(m.as)} ${tname(m.away)}${m.conc?' (conceded)':''}`),...(r.H.length?['',...r.H.map(([k,v])=>`${k}: ${v}`)]:[]),...(SA?['',SITE+'/']:[])].join('\n')}
function roundCard(){
  const r=roundSummary();if(!r)return '';
  const res=m=>`<li><a href="#match-${esc(m.id)}" title="${esc(tname(m.home))} ${int0(m.hs)} – ${int0(m.as)} ${esc(tname(m.away))}"><span class="rsn r">${tDisp(tname(m.home))}</span>${crest(T(m.home),20)}<b class="rss">${int0(m.hs)} – ${int0(m.as)}</b>${crest(T(m.away),20)}<span class="rsn">${tDisp(tname(m.away))}</span></a></li>`;
  return `<section class="card rsum"><div class="row between"><h3>Round ${r.R} summary</h3><button type="button" class="btn sm" data-act="roundCopy">${ICO.copy}Copy for group chat</button></div>
  <p class="small mute" style="margin:2px 0 8px">${r.pl.length} of ${r.all.length} game${r.all.length===1?'':'s'} played</p>
  <ul class="rsres">${r.pl.map(res).join('')}</ul>
  ${r.H.length?`<dl class="rsh">${r.H.map(([k,v,mid])=>`<div><dt>${esc(k)}</dt><dd>${mid?`<a href="#match-${esc(mid)}">${esc(v)}</a>`:esc(v)}</dd></div>`).join('')}</dl>`:''}</section>`;
}
const cmpPlayedDesc=(x,y)=>(!x.date)-(!y.date)||String(y.date||'').localeCompare(String(x.date||''))||(pAt(y)-pAt(x))||(num(y.createdAt)-num(x.createdAt))||String(y.id).localeCompare(String(x.id));
function vHome(){
  const d=derive(),c=d.c,teams=[...S.data.teams.values()].filter(t=>!t.retired);
  const up=d.ms.filter(m=>m.status!=='played').slice(0,6);
  const total=d.ms.filter(m=>kindOf(m)==='league').length,done=d.played.filter(m=>kindOf(m)==='league').length;
  const playedDesc=d.played.slice().sort(cmpPlayedDesc);
  const lastM=playedDesc[0];
  const showLatest=!!lastM&&!homePrefs().hide.includes('latest');
  const recent=(showLatest?playedDesc.filter(m=>m.id!==lastM.id):playedDesc).slice(0,6);
  const tdTot=d.played.reduce((s,m)=>s+int0(m.hs)+int0(m.as),0),casTot=d.played.reduce((s,m)=>s+int0(m.hcas)+int0(m.acas),0);
  const deadIds=new Set();
  for(const m of d.played)for(const j of (m.injuries||[]))if(j.kind==='dead'&&P(j.pid))deadIds.add(j.pid);
  if(!d.view)for(const p of S.data.players.values())if((p.inj||[]).some(j=>j.kind==='dead'))deadIds.add(p.id);
  const dead=deadIds.size;
  let setup='';
  if(writer()&&!S.data.league.get('main')&&adminUI())setup=`<div class="note" style="margin-bottom:18px"><b>Welcome, commissioner.</b> Name the league and check the points and SPP settings on the <a href="#league">League</a> tab, then add teams on the <a href="#teams">Teams</a> tab.</div>`;
  const feature=lastM?(()=>{const wg=fxWings(lastM),hc=col(T(lastM.home)?.c1,'#60a5fa'),ac=col(T(lastM.away)?.c1,'#34d399');return `<div class="big mhead hres" data-mk="${kindOf(lastM)}" style="--hc:${hc};--ac:${ac}"><a class="fxm" href="#match-${esc(lastM.id)}"><span class="sr">Latest result: ${esc(tname(lastM.home))} ${int0(lastM.hs)} – ${int0(lastM.as)} ${esc(tname(lastM.away))}</span></a><span class="dsc">${int0(lastM.hs)}</span><span class="mh">${wg.h}<a class="tn r" href="#team-${esc(lastM.home)}" title="${esc(tname(lastM.home))}"><span class="tnn">${tDisp(tname(lastM.home))}${raceFormTag(lastM.home)}</span>${crest(T(lastM.home),34)}</a></span><span class="sc tbd">vs</span><span class="ma"><a class="tn" href="#team-${esc(lastM.away)}" title="${esc(tname(lastM.away))}">${crest(T(lastM.away),34)}<span class="tnn">${tDisp(tname(lastM.away))}${raceFormTag(lastM.away)}</span></a>${wg.a}</span><span class="dsc">${int0(lastM.as)}</span><div class="meta">${mkTag(lastM)}<span class="sb-st final">Final</span><span>Latest result${lastM.date?' · '+esc(fmtDate(lastM.date)):''}</span></div></div>`})():'';
  const nx=up[0];
  const hero=`<section class="herowrap logo"><h1 class="sr">${esc(c.name||'Blood Bowl League')}</h1><div class="hb"><img class="hb-title" src="banner-title.webp?v=2" alt="Tapiola Blood Bowl" width="1177" height="444" decoding="async" fetchpriority="high"></div><div class="herobar"><span>${esc(d.view||c.season||'')}${d.view||c.season?' · ':''}${teams.length} team${teams.length===1?'':'s'} · ${done} of ${total} league games played</span>${nx?`<a class="heronext" href="#match-${esc(nx.id)}" title="${esc(tname(nx.home))} v ${esc(tname(nx.away))}"><span class="hnl">Next:</span>${crest(T(nx.home),22)}${pillNames(tname(nx.home),tname(nx.away))[0]}<span class="hnv">v</span>${crest(T(nx.away),22)}${pillNames(tname(nx.home),tname(nx.away))[1]}${nx.date?`<span class="hnd">· <span class="dl">${esc(fmtDate(nx.date))}</span><span class="ds">${esc(fmtDay(nx.date))}</span></span>`:''}</a>`:''}</div></section>`;
  const blk={
    todo:()=>todoCard(),
    mine:()=>myUpcomingCard(),
    news:()=>newsSection(),
    notice:()=>c.notice?`<div class="note notice-seal pre">${ICO.wax}<b>Notice board</b><br>${esc(c.notice)}</div>`:'',
    latest:()=>feature,
    round:()=>roundCard(),
    cal:()=>calBlock(),
    stats:()=>`<div class="hero ticker">${tileHtml(teams.length,'Teams','shield')}${tileHtml(`${done}/${total}`,'League games played','whistle')}${tileHtml(tdTot,'Touchdowns','ball','pitch')}${tileHtml(casTot,'Casualties','bandage','blood')}${tileHtml(dead,'Players killed','skull','blood')}</div>`,
    standings:()=>`<section class="card sheet hstand"><div class="row between" style="margin-bottom:10px"><h2>${hico('trophy','Standings')}</h2><a class="btn sm" href="#standings">Full table</a></div>${groupedStandings(d,true)}</section>`,
    fixtures:()=>{const [u2,r2]=withLfx(up,recent,d),row=m=>m.kind==='lists'?lfxRow(m):fxRow(m),rh=showLatest?(r2.some(m=>m.kind==='lists')?'More results':'Earlier results'):'Latest results';return `<section><h2 style="margin-bottom:6px;font-size:24px">Coming up</h2>${u2.length?`<div class="round"${roundMk(u2)} style="margin-bottom:8px">${u2.map(row).join('')}</div>`:'<div class="empty" style="padding:14px 16px">No matches scheduled.</div>'}${r2.length?`
  <h2 style="margin:10px 0 6px;font-size:24px">${rh}</h2><div class="round"${roundMk(r2)} style="margin-bottom:0">${r2.map(row).join('')}</div>`:showLatest?'':`
  <h2 style="margin:10px 0 6px;font-size:24px">Latest results</h2><div class="empty" style="padding:14px 16px">No results yet.</div>`}</section>`},
    leaders:()=>`<div class="grid g3">${leaderList('spp','Most SPP',5)}${leaderList('td','Top scorers',5)}${leaderList('cas','Most casualties',5)}</div>`,
    changes:()=>adminUI()?`<details class="card flat rcfold" id="rcFold"${rcOpen()?' open':''}><summary><h3>Recent changes</h3><a class="small" href="#league" data-goto="lgFold">All changes →</a></summary>${logList(8)}</details>`:'',
  };
  return `${liveBanner()}${hero}${roleNote()}${setup}${backupNote()}${installCard()}${homeBlocks(blk)}`;
}
function withLfx(up,recent,d){   // one-off friendlies join the home page's "Coming up" and "Latest results" (by date; newest first for results), not in a past season
  if(d.view||!S.lfx.size)return [up,recent];
  const mixUp=(lg,lf)=>{const a=[...lg.map((m,i)=>({m,i,l:0})),...lf.map((m,i)=>({m,i,l:1}))];const key=x=>x.m.date||'9999';
    return a.sort((x,y)=>key(x).localeCompare(key(y))||(x.l-y.l)||(x.i-y.i)).map(x=>x.m)};
  const lf=lfxAll(),u=lf.filter(m=>m.status!=='played').reverse(),r=lf.filter(m=>m.status==='played');
  return [mixUp(up,u).slice(0,6),[...recent,...r].sort(cmpPlayedDesc).slice(0,6)];
}
function vStandings(){
  const d=derive(),c=d.c,hasMat=d.table.length>=2;
  if(!hasMat&&standView==='matrix')standView='table';
  return `<div class="row between"><h2>${hico('trophy','League standings')}</h2><div class="row" style="gap:8px">${hasMat?`<div class="seg" role="group" aria-label="Standings view"><button type="button" class="btn sm" data-act="standView" data-v="table" aria-pressed="${standView!=='matrix'}">Table</button><button type="button" class="btn sm" data-act="standView" data-v="matrix" aria-pressed="${standView==='matrix'}">Cross-table</button></div>`:''}${standView!=='matrix'?`<button type="button" class="btn sm stand-tog" data-act="standToggle" aria-pressed="${standFull}">${standFull?'Compact view':'All columns'}</button>`:''}${d.table.length?`<button type="button" class="btn sm" data-act="standCopy" title="Copy standings for WhatsApp or Discord">${ICO.copy}Copy</button>`:''}<span class="mute small">${esc(c.season||'')}</span></div></div>
  <div class="card sheet sec" style="margin-top:12px">${groupedStandings(d,false)}</div>
  <p class="mute small" style="margin-top:12px">League games only. ${esc(scoringText(c))}</p>`;
}
let fxFilter={team:'',status:'all',kind:'all'};
function vFixtures(){   // two parts: matches still to play (soonest first) and all played matches grouped together (newest first), whatever their match type or dates say
  const d=derive(),st=fxFilter.status;
  const teams=[...S.data.teams.values()].sort((a,b)=>String(a.name).localeCompare(String(b.name)));
  const myT=S.me.id?teams.filter(t=>t.ownerId===S.me.id&&!t.retired):[];
  const myIds=new Set(myT.map(t=>t.id));
  if(fxFilter.team&&fxFilter.team!=='__mine__'&&!T(fxFilter.team))fxFilter.team='';
  if(fxFilter.team==='__mine__'&&!myT.length)fxFilter.team='';
  if(fxFilter.kind==='lists'&&(d.view||!S.lfx.size))fxFilter.kind='all';
  const kd=fxFilter.kind;
  const ms=kd==='lists'?[]:d.ms.filter(m=>{
    if(kd!=='all'&&kindOf(m)!==kd)return false;
    if(!fxFilter.team)return true;
    if(fxFilter.team==='__mine__')return myIds.has(m.home)||myIds.has(m.away);
    return m.home===fxFilter.team||m.away===fxFilter.team;
  });
  const gkey=m=>kindOf(m)==='league'?'L'+String(int0(m.round)).padStart(4,'0'):kindOf(m)==='playoff'?'P':'F';
  const grpMk=k=>k==='P'?'playoff':k==='F'?'friendly':'league';
  const cards=(list,cmp)=>{   // the usual round cards; matches in the given order, the cards in the order of their first match
    const groups=new Map();for(const m of list.slice().sort(cmp)){const k=gkey(m);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(m)}
    return [...groups].map(([k,g])=>`<div class="round glass" data-mk="${grpMk(k)}">${g.map(m=>fxRow(m)).join('')}</div>`).join('')};
  const up=ms.filter(m=>m.status!=='played'),past=ms.filter(m=>m.status==='played');
  const myLfx=m=>m.by===S.me.id||[m.home,m.away].some(id=>S.data.lists.get(id?.listId||id)?.ownerId===S.me.id);
  const lf=d.view||(kd!=='all'&&kd!=='lists')||(fxFilter.team&&fxFilter.team!=='__mine__')?[]:(fxFilter.team==='__mine__'?lfxAll().filter(myLfx):lfxAll());
  const lfUp=lf.filter(m=>m.status!=='played').sort(cmpM),lfPast=lf.filter(m=>m.status==='played');
  const lfBox=L=>L.length?`<div class="round glass lfxbox" data-mk="lists">${L.map(lfxRow).join('')}</div>`:'';
  const allPast=[...past,...lfPast].sort(cmpPlayedDesc);
  const pastBox=allPast.length?`<div class="round glass"${roundMk(allPast)}>${allPast.map(m=>m.kind==='lists'?lfxRow(m):fxRow(m)).join('')}</div>`:'<div class="empty">No results yet.</div>';
  const none=!ms.length&&!lf.length,hasLg=d.ms.some(m=>kindOf(m)==='league')||started();   // once there's a league schedule, adding single matches is the main button
  const myKey=myT.length===1?myT[0].id:'__mine__';
  const kindOpts=[['all','All types'],['league','League'],['playoff','Playoffs'],['friendly','Friendlies'],...(!d.view&&S.lfx.size?[['lists','One-off lists']]:[])];
  return `<div class="row between"><h2>${hico('swords','Matches &amp; results')}</h2><div class="row">${calBtn('league')}${writer()?`<button class="btn${hasLg||!adminUI()?' pri':''}" data-act="addMatch">${ICO.swords}Add match</button>`:''}${adminUI()?`<button class="btn" data-act="swiss">Swiss round</button><button class="btn${hasLg?'':' pri'}" data-act="genSched">${ICO.scroll}Generate schedule</button>`:''}</div></div>
  <div class="row sec" style="margin-top:14px;align-items:flex-end"><label class="f" style="flex:1 1 160px;max-width:250px">Team<select id="fxTeam"><option value="">All teams</option>${myT.length>1?`<option value="__mine__"${fxFilter.team==='__mine__'?' selected':''}>My teams (${myT.length})</option>`:''}${teams.map(t=>`<option value="${esc(t.id)}"${fxFilter.team===t.id?' selected':''}>${esc(t.name)}</option>`).join('')}</select></label>
  <label class="f" style="flex:1 1 130px;max-width:175px">Type<select id="fxKind">${kindOpts.map(([v,l])=>`<option value="${v}"${kd===v?' selected':''}>${l}</option>`).join('')}</select></label>
  <label class="f" style="flex:1 1 140px;max-width:190px">Show<select id="fxStatus">${[['all','Everything'],['scheduled','Still to play'],['played','Results']].map(([v,l])=>`<option value="${v}"${st===v?' selected':''}>${l}</option>`).join('')}</select></label>
  ${myT.length>=1?`<button type="button" class="btn sm" data-act="fxQuick" data-tm="${esc(myKey)}" aria-pressed="${fxFilter.team===myKey}" style="min-height:44px">${ICO.shield}My matches</button>`:''}</div>
  ${none?`<div class="sec"><div class="empty">${fxFilter.team||kd!=='all'?'No matches match this filter.':'No matches here yet.'}${!fxFilter.team&&kd==='all'&&adminUI()?' Use “Generate schedule” to create a round-robin, or add matches one by one.':''}</div></div>`:''}
  ${!none&&st!=='played'?`<section class="sec fxpart" id="fxUp"><h2 class="fxh">Upcoming matches</h2>${up.length||lfUp.length?cards(up,cmpM)+lfBox(lfUp):'<div class="empty">Nothing left to play.</div>'}</section>`:''}
  ${!none&&st!=='scheduled'?`<section class="sec fxpart" id="fxPast"><h2 class="fxh">Past matches</h2>${pastBox}</section>`:''}
  ${adminUI()&&!d.view&&d.ms.some(untouchedFixture)?'<p class="sec"><button class="btn dng sm" data-act="clearSched">Delete unstarted league fixtures</button></p>':''}`;
}
function mLabelText(m){if(m.archived)return `${m.archived} · ${mLabelText({...m,archived:''})}`;const k=kindOf(m);if(k==='league')return m.round?'Round '+m.round:'League';if(k==='playoff')return 'Playoff'+(m.roundLabel?' · '+m.roundLabel:'');return 'Friendly'}
function resultText(m){
  const c=cfg(),out=[],hs=int0(m.hs),as=int0(m.as),w=mWinner(m);
  out.push(`${c.name||'Blood Bowl'} · ${mLabelText(m)}${m.date?' · '+fmtDate(m.date):''}`);
  out.push(`${tname(m.home)} ${hs} – ${as} ${tname(m.away)}`);
  if(m.conc)out.push(`${tname(m.conc==='home'?m.home:m.away)} conceded.`);else if(hs===as&&w)out.push(`${tname(w)} win the tie-break.`);
  const LBL={td:'Touchdowns',cas:'Casualties',cp:'Completed passes',int:'Interceptions',ttm:'Team-mate throws',land:'Safe landings',mvp:'MVP'};
  for(const k of STATKEYS){const per=[m.home,m.away].map(tid=>{const L=Object.entries(m.stats||{}).filter(([pid,s])=>P(pid)?.teamId===tid&&int0(s[k])).map(([pid,s])=>P(pid).name+(int0(s[k])>1?' ×'+int0(s[k]):''));return L.length?`${L.join(', ')} (${tname(tid)})`:''}).filter(Boolean);
    if(per.length)out.push(`${LBL[k]}: ${per.join(' · ')}`)}
  const inj=(m.injuries||[]).filter(j=>P(j.pid)&&INJ[j.kind]&&j.kind!=='bh').map(j=>`${P(j.pid).name} (${tname(P(j.pid).teamId)}): ${INJ[j.kind]}`);if(inj.length)out.push('Injuries: '+inj.join(' · '));
  out.push(`Casualties caused: ${tname(m.home)} ${int0(m.hcas)}, ${tname(m.away)} ${int0(m.acas)} · Winnings: ${tname(m.home)} ${fmtK(m.winH)}, ${tname(m.away)} ${fmtK(m.winA)}`);
  if(SA&&/^https:/.test(location.href))out.push(location.origin+location.pathname+'#match-'+m.id);
  return out.join('\n');
}
function vRace(k){   // a race: short background, how the team plays, its rules and every position with its starting profile
  const R=TEAMS[k];if(!R)return `<div class="empty">There's no such race. <a class="btn sm" href="#teams">Back to teams</a></div>`;
  const L=RACE_LORE[k]||['',''],mine=[...S.data.teams.values()].filter(t=>t.raceKey===k&&!t.retired).sort((a,b)=>String(a.name).localeCompare(String(b.name)));
  const acc=x=>x?[...x].map(c=>`<abbr title="${esc(CATN[c]||c)}">${esc(c)}</abbr>`).join(''):'–';
  const fact=(n,v)=>`<div class="rfact"><dt>${n}</dt><dd>${v}</dd></div>`;
  const raceStars=STARS.map(sp=>({sp,pf:starPlaysFor(sp,R)})).filter(x=>x.pf.ok).sort((a,b)=>a.sp.c-b.sp.c||a.sp.n.localeCompare(b.sp.n));
  const starRow=({sp,pf})=>{
    const skey=starKey(sp.n),fav=pf.needFav?` <span class="pill" title="Requires choosing this special rule">${esc(pf.needFav)}</span>`:'',sw=starHasSW(sp)?' <span class="pill">Secret Weapon</span>':'';
    if(sp.pair){
      return sp.pair.map((mp,pi)=>`<tr${pi?' class="star-sub"':''}><td>${pi?`<span class="mute">↳ ${esc(mp.n)}</span>`:`<a class="plink" href="#star-${esc(skey)}"><b>${esc(sp.n)}</b></a> <span class="pill">Pair</span>${fav}${sw}<div class="tiny mute">${esc(mp.n)}</div>`}</td><td class="n">${pi?'<span class="tiny mute">pair</span>':fmtK(sp.c)}</td><td class="n">${mp.ma}</td><td class="n">${mp.st}</td><td class="n">${tgt(mp.ag)}</td><td class="n">${tgt(mp.pa)}</td><td class="n">${tgt(mp.av)}</td><td class="rsk">${esc(mp.sk||'–')}${pi===0?` · ${srSpan(sp.sr)}`:''}</td></tr>`).join('');
    }
    return `<tr><td><a class="plink" href="#star-${esc(skey)}"><b>${esc(sp.n)}</b></a>${fav}${sw}</td><td class="n">${fmtK(sp.c)}</td><td class="n">${sp.ma}</td><td class="n">${sp.st}</td><td class="n">${tgt(sp.ag)}</td><td class="n">${tgt(sp.pa)}</td><td class="n">${tgt(sp.av)}</td><td class="rsk">${esc(sp.sk||'–')} · ${srSpan(sp.sr)}</td></tr>`;
  };
  return `${backBtn('#teams','Teams')}
  <div class="racehead"><div><span class="tag">Race</span><h1>${raceEmblem(k,44)}${esc(R.n)}</h1><div class="sub">${esc(R.leagues)}</div></div>
    <label class="f racesel">Other races<select id="raceSel">${TEAM_KEYS.map(x=>`<option value="${esc(x)}"${x===k?' selected':''}>${esc(TEAMS[x].n)}</option>`).join('')}</select></label></div>
  <div class="grid g2 sec racegrid"><section class="card"><h3>Background</h3><p>${esc(L[0])}</p><h3 style="margin-top:14px">How they play</h3><p>${esc(L[1])}</p></section>
  <section class="card"><h3>The team</h3><dl class="rfacts">${fact('Team re-rolls',`${fmtK(R.rr)} each`)}${fact('Apothecary',R.apo?'Allowed':'Not allowed')}${fact('Special rules',esc(R.rules||'None'))}${fact('Regional leagues',esc(R.leagues))}${R.bg?fact('Big Guys',`Up to ${R.bg} in total from the positions marked Big Guy`):''}${fact('Players',`11 to ${cfg().rosterMax}`)}</dl>
  ${mine.length?`<h3 style="margin-top:14px">${mine.length===1?'Team':'Teams'} in this league</h3><p class="rteams">${mine.map(t=>`<a class="tlink crh" href="#team-${esc(t.id)}">${crest(t,22)}<span>${esc(t.name)}</span></a>`).join('')}</p>`:''}</section></div>
  <section class="card glass sec"><h3>Positions</h3><p class="small mute" style="margin:4px 0 10px">Starting profiles and costs. "Up to" is the most of that position a team may have. Click a skill to see what it does, or open the <a href="#skills">skill glossary</a>.</p>
  <div class="scroll"><table class="rpos"><thead><tr><th class="n">Up to</th><th>Position</th><th class="n">Cost</th><th class="n">MA</th><th class="n">ST</th><th class="n">AG</th><th class="n">PA</th><th class="n">AV</th><th>Skills &amp; traits</th><th>Primary</th><th>Secondary</th></tr></thead>
  <tbody>${R.p.map(q=>`<tr><td class="n">${q.max}</td><td><b>${esc(q.n)}</b>${q.bg?' <span class="pill">Big Guy</span>':''}</td><td class="n">${q.cost}k</td><td class="n">${q.ma}</td><td class="n">${q.st}</td><td class="n">${tgt(q.ag)}</td><td class="n">${tgt(q.pa)}</td><td class="n">${tgt(q.av)}</td><td class="rsk">${esc(q.sk||'–')}</td><td>${acc(q.pri)}</td><td>${acc(q.sec)}</td></tr>`).join('')}</tbody></table></div>
  <p class="tiny mute" style="margin-top:8px">Skill access: ${Object.entries(CATN).map(([c,n])=>`${c} ${n}`).join(', ')}. Rosters follow Blood Bowl Third Season.</p></section>
  <section class="card glass sec"><div class="row between" style="margin-bottom:6px"><h3>${hico('star',`Legal Star Players <span class="mute small" style="font-weight:600">${raceStars.length}</span>`)}</h3><a class="btn sm" href="#stars" data-stars-race="${esc(k)}">All Star Players →</a></div>
  <p class="small mute" style="margin:0 0 10px">Star Players available to ${esc(R.n)} teams as inducements (${esc(R.leagues)}${R.rules?` · ${esc(R.rules)}`:''}). Click any skill or ★ special rule to see what it does.</p>
  <div class="scroll"><table class="rstars"><thead><tr><th>Star Player</th><th class="n">Cost</th><th class="n">MA</th><th class="n">ST</th><th class="n">AG</th><th class="n">PA</th><th class="n">AV</th><th>Skills &amp; special rule</th></tr></thead>
  <tbody>${raceStars.map(starRow).join('')}</tbody></table></div></section>`;
}
function vMatch(id){
  const m=S.data.matches.get(id);if(!m)return `<div class="empty">This match doesn't exist (it may have been deleted). <a class="btn sm" href="#fixtures">Back to fixtures</a></div>`;
  const played=m.status==='played',ph=mPhase(m),lv=!played&&ph==='live',postOn=!played&&ph==='post',w=played?mWinner(m):null;
  const statTable=tid=>{
    const rows=Object.entries(m.stats||{}).filter(([pid])=>P(pid)?.teamId===tid);
    const inj=(m.injuries||[]).filter(j=>P(j.pid)?.teamId===tid);
    if(!rows.length&&!inj.length)return '<p class="mute small">No player stats recorded.</p>';
    const any=rows.filter(([,s])=>STATKEYS.some(k=>int0(s[k])));
    return `${any.length?`<div class="scroll"><table><thead><tr><th>Player</th>${STATKEYS.map(k=>`<th class="n">${STATLBL[k]}</th>`).join('')}</tr></thead><tbody>${any.map(([pid,s])=>`<tr><td>${plink(pid)}</td>${STATKEYS.map(k=>`<td class="n">${int0(s[k])||''}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="legend">TD Touchdown · CAS Casualty · CP Pass · INT Interception · TTM Team-Mate Throw · Landed Safe Landing · MVP Most Valuable Player</p>`:'<p class="mute small">No SPP actions recorded.</p>'}
    <p class="small mute" style="margin-top:6px">${rows.length} player${rows.length===1?'':'s'} took part.</p>
    ${inj.length?`<h4 style="margin-top:10px">${hico('bandage','Injuries','blood-i')}</h4><ul class="small">${inj.map(j=>`<li>${plink(j.pid)}: ${esc(INJ[j.kind]||j.kind)}</li>`).join('')}</ul>`:''}`;
  };
  const side=(tid,sc,cas,win,label)=>{
    const sKey=tid===m.home?'h':'a',S_=sKey.toUpperCase(),ex=m.extras||{},tm=T(tid);
    const mvps=Object.entries(m.stats||{}).filter(([pid,s])=>P(pid)?.teamId===tid&&int0(s.mvp)>0).map(([pid])=>plink(pid));
    const sm=k=>ICO[k].replace(/width="18" height="18"/,'width="13" height="13"');
    const obj=m.pre?.['obj'+S_];
    const objShow=obj&&obj.name&&(played||!obj.hidden||canTeam(tid));
    const inds=!played&&(tm?.inducements||[]).filter(x=>!x.mid||x.mid===m.id)||[];
    const chips=[
      int0(ex[sKey+'foul'])?`<span class="pill">Fouls ${int0(ex[sKey+'foul'])}</span>`:'',
      int0(ex[sKey+'sent'])?`<span class="pill red">Sent off ${int0(ex[sKey+'sent'])}</span>`:'',
      int0(ex[sKey+'surf'])?`<span class="pill">Crowd surfs ${int0(ex[sKey+'surf'])}</span>`:'',
      ...(Array.isArray(m.prayers)?m.prayers.filter(p=>p.team===sKey).map(p=>`<span class="pill gold" title="${esc(p.desc||p.name)}">${ICO.pray} ${esc(p.name)}</span>`):[]),
      ...inds.map(x=>`<span class="pill" title="${esc(x.name)}">${int0(x.qty)>1?int0(x.qty)+'× ':''}${esc(x.name)}</span>`),
      objShow?`<span class="pill${obj.done?' grn':' gold'}" title="${esc(obj.desc||obj.name)}">${obj.done?'✓ ':''}Objective: ${esc(obj.name)}</span>`:obj&&obj.name?`<span class="pill">${ICO.lock} Secret objective set</span>`:''
    ].filter(Boolean).join('');
    const roHtml=!played&&tm?liveRosterFold(m,sKey,lv||postOn?evList():[],{open:false,attr:'data-mro',idPre:'mro',title:'Roster'}):'';
    const miniHud=lv&&m.live?(()=>{const R=liveResOf(m,sKey),act=m.live.active===sKey;return `<div class="lv-mini-hud${act?' on':''}"><span>${act?'<b>Their turn</b> · ':''}Turn <b>${int0(m.live['turn'+S_])}</b>/8</span><span><b>${R.rr}</b> RR left${R.hasApo?` · ${R.apoUsed?'Apo used':'Apo ready'}`:''}${R.bribeMax?` · ${R.bribeLeft} bribe${R.bribeLeft===1?'':'s'}`:''}</span></div>`})():'';
    return `<div class="card glass"><div class="row between"><h3><a class="tlink crh" href="#team-${esc(tid)}">${crest(tm,28)}<span>${esc(tname(tid))}${raceTag(tid)}</span></a></h3><span class="pill">${label}</span></div>${played?`<div class="mstats"><div class="mstat"><span>${sm('ball')}Touchdowns</span><b>${sc}</b></div><div class="mstat"><span>${sm('skull')}Casualties</span><b>${cas}</b></div><div class="mstat"><span>Winnings</span><b>${COIN}${fmtK(win)}</b></div>${mvps.length?`<div class="mstat mvp"><span>${sm('star')}MVP</span><b>${mvps.join(', ')}</b></div>`:''}</div>`:miniHud}${chips?`<div class="mextras">${chips}</div>`:''}${played?statTable(tid):roHtml}</div>`;
  };
  const stPill=played?'<span class="sb-st final">Final</span>':lv?'<span class="sb-st live">Live</span>':postOn?'<span class="sb-st live">Post-game</span>':'<span class="sb-st up">Upcoming</span>';
  const showSc=played||lv||postOn;
  const scH=played?int0(m.hs):int0(m.live?.hs),scA=played?int0(m.as):int0(m.live?.as);
  const mPri=[canMatch(m)&&ph==='pre'?`<a class="btn pri" href="#pre-${esc(m.id)}">${ICO.whistle}${preOn(m)?'Back to the pre-game':'Pre-game &amp; play live'}</a>`:'',canMatch(m)&&preOn(m)?`<button class="btn dng" data-act="cancelPre" data-id="${esc(m.id)}">Cancel pre-game</button>`:'',ph==='live'?`<a class="btn pri" href="#live-${esc(m.id)}">${ICO.whistle}${canMatch(m)?'Back to the live match':'Watch live'}</a>`:'',ph==='post'?`<a class="btn pri" href="#post-${esc(m.id)}">${ICO.scroll}${canMatch(m)?'Continue the post-game':'Watch post-game'}</a>`:'',canMatch(m)&&played&&!(m.post&&m.post.done)?`<a class="btn pri" href="#post-${esc(m.id)}">${ICO.scroll}Post-game sequence</a>`:'',!played&&canMatch(m)?`<button class="btn${lv?' pri':''}" data-act="report" data-id="${esc(m.id)}">${ICO.edit}Enter result by hand</button>`:'',played?`<button class="btn" data-act="copyResult" data-id="${esc(m.id)}">${ICO.copy}Copy result for group chat</button><button class="btn" data-act="recapPng" data-id="${esc(m.id)}">${ICO.camera}Recap image</button>`:''].filter(Boolean).join('');
  const mSec=[!played&&canMatch(m)?`<button class="btn sm" data-act="schedMatch" data-id="${esc(m.id)}">${ICO.pin}${m.date||m.venue?'Date &amp; place':'Schedule date &amp; place'}</button>`:'',!played&&isDate(m.date)?calBtn('m:'+m.id,'Add to calendar','btn sm'):'',played&&canMatch(m)?`<button class="btn sm" data-act="report" data-id="${esc(m.id)}">${ICO.edit}Edit result</button><button class="btn sm" data-act="unplay" data-id="${esc(m.id)}">Clear result</button>`:'',adminUI()?`${played&&canMatch(m)||(!played&&(isDate(m.date)||canMatch(m)))?'<span class="tbar-sep" aria-hidden="true"></span>':''}<button class="btn sm" data-act="editMatch" data-id="${esc(m.id)}">${ICO.edit}Edit fixture</button><button class="btn sm dng" data-act="delMatch" data-id="${esc(m.id)}">${ICO.trash}Delete match</button>`:''].filter(Boolean).join('');
  const metaBits=[played?'':lv?'In progress':postOn?'Post-game':'Not played yet',m.archived?esc(m.archived):'',m.date?esc(fmtDate(m.date)):'',!played&&m.time?esc(m.time):'',!played&&m.venue?esc(m.venue):''].filter(Boolean).join(' · ');
  return `${backBtn('#fixtures','Matches')}
  <div class="big mhead" data-mk="${kindOf(m)}" style="--hc:${col(T(m.home)?.c1,'#60a5fa')};--ac:${col(T(m.away)?.c1,'#34d399')}">${showSc?`<span class="dsc">${scH}</span>`:'<span class="dsc none"></span>'}<a class="tn r" href="#team-${esc(m.home)}" title="${esc(tname(m.home))}"><span class="tnn">${tDisp(tname(m.home))}${raceFormTag(m.home)}</span>${crest(T(m.home),34)}</a><span class="sc tbd">vs</span><a class="tn" href="#team-${esc(m.away)}" title="${esc(tname(m.away))}">${crest(T(m.away),34)}<span class="tnn">${tDisp(tname(m.away))}${raceFormTag(m.away)}</span></a>${showSc?`<span class="dsc">${scA}</span>`:'<span class="dsc none"></span>'}
  <div class="meta">${mkTag(m)}${stPill}<span>${metaBits}${played&&m.conc?` · ${esc(tname(m.conc==='home'?m.home:m.away))} conceded`:played&&int0(m.hs)===int0(m.as)&&w?` · ${esc(tname(w))} win the tie-break`:''}</span>${m.pre?.weather?wxBadge(m.pre.weather):''}${m.pre?.stadium?stBadge(m.pre.stadium):''}</div></div>
  ${m.live&&m.live.on?`<a class="livebar sec" href="#live-${esc(m.id)}"><span class="livepill">Live</span><span class="lt"><b>This match is being played now</b><span class="mute small">${m.live.last?esc(m.live.last):'Follow it live'}</span></span><span class="btn sm">${canMatch(m)?'Open':'Watch'}</span></a>`:postOn?`<a class="livebar sec" href="#post-${esc(m.id)}"><span class="pill gold">Post-game</span><span class="lt"><b>Post-game is in progress</b><span class="mute small">Follow winnings, MVP and fan rolls live</span></span><span class="btn sm">${canMatch(m)?'Open':'Watch'}</span></a>`:!played&&m.phase==='pre'?`<a class="livebar sec" href="#pre-${esc(m.id)}"><span class="pill gold">Pre-game</span><span class="lt"><b>Pre-game has started</b><span class="mute small">Follow the pre-game rolls and line-ups live</span></span><span class="btn sm">Open pre-game</span></a>`:''}
  ${m.post&&m.post.done?`<p class="small sec" style="margin-top:12px">Post-game sequence done. <a href="#post-${esc(m.id)}">See what changed</a>.</p>${emDueTeams(m).filter(tid=>emDue(tid).some(x=>x.id===m.id)).map(emDueCard).join('')}`:''}
  ${mPri||mSec?`<div class="tbar">${mPri?`<div class="tbar-pri">${mPri}</div>`:''}${mSec?`<div class="tbar-sec">${mSec}</div>`:''}</div>`:''}
  ${lv||postOn?matchTimelineCard(m,{live:true}):''}
  ${lv||postOn?liveStatsCard(m,evList()):''}
  ${played?matchCurrentStatsCard(m):matchPreviewCard(m)}
  ${h2hCard(m)}
  <div class="grid g2 sec">${side(m.home,int0(m.hs),int0(m.hcas),m.winH,'Home')}${side(m.away,int0(m.as),int0(m.acas),m.winA,'Away')}</div>
  ${played?matchTimelineCard(m):''}
  ${m.notes?`<div class="sec card"><h3>Match notes</h3><p class="pre">${esc(m.notes)}</p></div>`:''}
  ${loreSection(m,'match')}
  ${(()=>{const f=evList().filter(e=>e.t!=='lore');return f.length?`<details class="sec card feedarch"><summary><b>Match feed</b> <span class="small mute">(${f.length} entr${f.length===1?'y':'ies'} logged during the game)</span></summary><div class="feed" style="margin-top:8px">${f.slice().reverse().map(e=>`<div class="fe"><span>${evText(e,m)}</span></div>`).join('')}</div></details>`:''})()}
  ${(()=>{const st=newsList().filter(n=>n.mid===m.id);return st.length||(played&&isCoach())?`<section class="sec"><div class="row between" style="margin-bottom:10px"><h3>Match story</h3>${played&&isCoach()?`<button class="btn sm" data-act="newsWrite" data-mid="${esc(m.id)}">${ICO.edit}${st.length?'Add another story':'Add a story or pictures'}</button>`:''}</div>${st.length?`<div class="nlist">${st.map(n=>newsCard(n,true)).join('')}</div>`:'<p class="small mute">No match report yet.</p>'}</section>`:''})()}`;
}
const SCOUT_THREATS=[
  ['Claws','hot'],['Mighty Blow','hot'],['Dirty Player','hot'],['Frenzy','hot'],
  ['Guard','key'],['Block','key'],['Dodge','key'],['Tackle','key'],['Strip Ball','key'],
  ['Wrestle',''],['Sure Hands',''],['Sneaky Git',''],['Sidestep',''],['Stand Firm',''],['Leader',''],['Regeneration','']
];
function scoutTeam(tid,onlyAvail=false){
  const list=roster(tid).filter(p=>pActive(p)&&(!onlyAvail||!pst(p.id).mng));
  if(!list.length)return null;
  let ma=0,st=0,ag=0,av=0,nAg=0;
  const bySk=new Map();
  for(const p of list){
    const s=pStats(p);ma+=s.ma;st+=s.st;av+=s.av;if(s.ag>0&&s.ag<7){ag+=s.ag;nAg++}
    const sks=new Set(pSkills(p).map(x=>x.replace(/\s*\([^)]*\)\s*$/,'').trim()));
    for(const [nm] of SCOUT_THREATS){
      for(const sk of sks){if(sk.toLowerCase()===nm.toLowerCase()||(nm==='Claws'&&sk.toLowerCase()==='claw')){if(!bySk.has(nm))bySk.set(nm,[]);bySk.get(nm).push(p);break}}
    }
  }
  const n=list.length,avgMa=ma/n,avgSt=st/n,avgAg=nAg?ag/nAg:4,avgAv=av/n;
  const clamp=(v,a,b)=>Math.max(0,Math.min(100,Math.round((v-a)/(b-a)*100)));
  const bars=[
    {k:'Speed',v:avgMa.toFixed(1)+' MA',p:clamp(avgMa,4,8)},
    {k:'Strength',v:avgSt.toFixed(2)+' ST',p:clamp(avgSt,2,4.5)},
    {k:'Agility',v:avgAg.toFixed(1)+'+ AG',p:clamp(6-avgAg,1,4)},
    {k:'Armour',v:avgAv.toFixed(1)+'+ AV',p:clamp(avgAv,7,10.5)}
  ];
  const threats=SCOUT_THREATS.map(([nm,lvl])=>({nm,lvl,ps:bySk.get(nm)||[]})).filter(x=>x.ps.length).sort((a,b)=>(b.lvl==='hot')-(a.lvl==='hot')||(b.lvl==='key')-(a.lvl==='key')||b.ps.length-a.ps.length);
  return {n,bars,threats};
}
function teamIdentityHtml(tid){
  const sc=scoutTeam(tid,false);if(!sc)return '';
  return `<div class="tid-bars" aria-label="Team profile">${sc.bars.map(b=>`<div class="tid-item"><span class="tid-h"><span>${b.k}</span><b>${b.v}</b></span><span class="tid-trk"><i style="width:${Math.max(8,b.p)}%"></i></span></div>`).join('')}</div>`;
}
function scoutCompareHtml(m){
  const ht=T(m.home),at=T(m.away);if(!ht||!at)return '';
  const hs=scoutTeam(m.home,true),as=scoutTeam(m.away,true);if(!hs&&!as)return '';
  const box=(t,sc)=>{if(!sc)return `<div class="scout-box"><div class="scout-head">${crest(t,20)}<span>${esc(t.name)}</span></div><p class="tiny mute" style="margin:0">No fit players on roster.</p></div>`;
    const pills=sc.threats.slice(0,10).map(x=>{const tip=x.ps.map(p=>`#${p.num??''} ${p.name||'Unnamed'} (${p.pos||''})`).join(', ');
      return `<span class="scout-pill${x.lvl?' '+x.lvl:''}" title="${esc(x.nm+': '+tip)}">${esc(x.nm)} <b>×${x.ps.length}</b></span>`}).join('');
    return `<div class="scout-box"><div class="scout-head">${crest(t,20)}<span>${esc(t.name)}</span><span class="tiny mute" style="margin-left:auto">${sc.n} fit</span></div>
    <div class="scout-bars">${sc.bars.map(b=>`<div class="tid-item"><span class="tid-h"><span>${b.k}</span><b>${b.v}</b></span><span class="tid-trk"><i style="width:${Math.max(8,b.p)}%"></i></span></div>`).join('')}</div>
    <div class="scout-pills">${pills||'<span class="tiny mute">No key threat skills yet.</span>'}</div></div>`};
  return `<div class="scout-sec"><div class="scout-title">Opponent scouting &amp; threat skills</div><div class="scout-grid">${box(ht,hs)}${box(at,as)}</div></div>`;
}
function scheduleFields(m){
  return fld('Date','date',m.date||'','type="date"')+
    fld('Kickoff (Helsinki time)','time',m.time||'','type="time"','lgonly')+
    fld('Venue / location (optional)','venue',m.venue||'','maxlength="100" placeholder="e.g. Tapiola Club, Table 2"','full lgonly')+
    '<div class="full small note warn" id="scheduleWarning" role="status" hidden></div>';
}
function readSchedule(g,match){
  const date=g('date'),time=g('time'),venue=g('venue').slice(0,100);
  if(date&&!isDate(date))bad('Use a valid date.');
  if(time&&!date)bad('Choose a date for the kickoff time, or clear the time.');
  if(time&&kickoffMs(date,time)==null)bad('Choose a valid kickoff time in Helsinki. The clocks may change on that date.');
  match.date=date;
  if(time)match.time=time;else delete match.time;
  if(venue)match.venue=venue;else delete match.venue;
}
function watchSchedule(m){
  const note=dform.querySelector('#scheduleWarning');
  if(m.archived||m.status==='played')return;
  const field=k=>dform.elements.namedItem(k)?.value;
  const refresh=()=>{
    note.hidden=true;
    if(field('kind')==='lists')return;
    const start=kickoffMs(field('date'),field('time'));
    if(start==null)return;
    const teams=new Set([field('home')??m.home,field('away')??m.away].filter(Boolean));
    const collisions=[];
    for(const x of S.data.matches.values()){
      if(x.id===m.id||x.archived||x.status==='played'||!x.time||!(teams.has(x.home)||teams.has(x.away)))continue;
      const otherStart=kickoffMs(x.date,x.time);
      if(otherStart!=null&&Math.abs(start-otherStart)<matchDurationMs)
        collisions.push(`${tname(x.home)} v ${tname(x.away)} (${fmtDate(x.date)}, ${x.time})`);
    }
    note.hidden=!collisions.length;
    note.textContent=collisions.length?'Possible double booking. Allowing two hours per match, this overlaps with '+collisions.join(', ')+'. You can still save.':'';
  };
  const fields=note.closest('.fields');
  fields.addEventListener('input',refresh);
  fields.addEventListener('change',refresh);
  refresh();
}
function scheduleForm(id){
  const m=M(id);if(!m||m.status==='played')return;
  openDlg('Schedule date & place',`<p class="small mute" style="margin:0 0 10px">${esc(tname(m.home))} v ${esc(tname(m.away))}. Leave kickoff blank for an all-day calendar entry.</p><div class="fields">${scheduleFields(m)}</div>`,{submit:'Save schedule',handler:async g=>{
    const o={...strip(m),updatedAt:Date.now()};
    readSchedule(g,o);
    await saveMatchEdit(m,o);
    const desc=[o.date?fmtDate(o.date):'',o.time,o.venue].filter(Boolean).join(' · ')||'date cleared';
    logEv(`Scheduled ${tname(o.home)} v ${tname(o.away)} (${desc})`,'#match-'+id);
    toast('Match schedule saved.');
  }});
  watchSchedule(m);
}
async function matchRecapPng(id){
  const m=M(id);if(!m||m.status!=='played')return;
  const ht=T(m.home),at=T(m.away),c=cfg();
  const W=1200,H=675,cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');
  const cH=col(ht?.c1,'#1b5a35'),cA=col(at?.c1,'#2a4234');
  // stadium dark card background + dual team colour glow
  const bg=x.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#0d1410');bg.addColorStop(.5,'#141d17');bg.addColorStop(1,'#0d1310');
  x.fillStyle=bg;x.fillRect(0,0,W,H);
  const g1=x.createRadialGradient(210,240,20,210,240,420);g1.addColorStop(0,cH+'48');g1.addColorStop(1,'transparent');x.fillStyle=g1;x.fillRect(0,0,W,H);
  const g2=x.createRadialGradient(W-210,240,20,W-210,240,420);g2.addColorStop(0,cA+'48');g2.addColorStop(1,'transparent');x.fillStyle=g2;x.fillRect(0,0,W,H);
  // gold frame
  x.strokeStyle='rgba(226,179,66,.45)';x.lineWidth=3;x.strokeRect(18,18,W-36,H-36);
  x.strokeStyle='rgba(226,179,66,.16)';x.lineWidth=1;x.strokeRect(28,28,W-56,H-56);
  // header bar
  x.textAlign='center';x.fillStyle='#e2b342';x.font='700 20px "Saira Condensed",Barlow,sans-serif';
  x.fillText((c.name||'TAPIOLA BLOOD BOWL').toUpperCase(),W/2,64);
  x.fillStyle='#c9c1ad';x.font='600 18px Barlow,sans-serif';
  const sub=[mLabelText(m),m.date?fmtDate(m.date):'',m.pre?.weather||''].filter(Boolean).join('  ·  ');
  x.fillText(sub,W/2,92);
  // draw uploaded logo or vector crest (preserving 100:115 shield aspect ratio)
  const rrect=(rx,ry,rw,rh,rr)=>{x.beginPath();x.moveTo(rx+rr,ry);x.arcTo(rx+rw,ry,rx+rw,ry+rh,rr);x.arcTo(rx+rw,ry+rh,rx,ry+rh,rr);x.arcTo(rx,ry+rh,rx,ry,rr);x.arcTo(rx,ry,rx+rw,ry,rr);x.closePath()};
  const drawCrest=async(tm,cx,cy,sz)=>{
    if(!tm)return;
    if(tm.logo&&LOGO_RE.test(tm.logo)){
      await new Promise(res=>{const im=new Image();im.onload=()=>{
        x.save();rrect(cx-sz/2,cy-sz/2,sz,sz,18);x.clip();
        const sc=Math.max(sz/(im.naturalWidth||sz),sz/(im.naturalHeight||sz));
        const dw=(im.naturalWidth||sz)*sc,dh=(im.naturalHeight||sz)*sc;
        x.drawImage(im,cx-dw/2,cy-dh/2,dw,dh);x.restore();res()};im.onerror=res;im.src=tm.logo});
      return;
    }
    const svg=logoSVG(tm,tm.crestDesign||null,sz).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ');
    const url='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
    const h=Math.round(sz*1.15);
    await new Promise(res=>{const im=new Image();im.onload=()=>{x.drawImage(im,cx-sz/2,cy-h/2,sz,h);res()};im.onerror=res;im.src=url});
  };
  await Promise.all([drawCrest(ht,260,210,122),drawCrest(at,W-260,210,122)]);
  // score box
  rrect(W/2-135,146,270,126,18);x.fillStyle='rgba(10,16,13,.88)';x.fill();x.strokeStyle='rgba(226,179,66,.55)';x.lineWidth=2;x.stroke();
  x.fillStyle='#f8f3e6';x.font='800 84px "Saira Condensed",sans-serif';x.textAlign='center';
  x.fillText(`${int0(m.hs)}  –  ${int0(m.as)}`,W/2,238);
  // team names & races
  const fitTxt=(txt,cx,cy,maxW,sz)=>{x.font=`800 ${sz}px "Saira Condensed",sans-serif`;let s=sz;while(s>20&&x.measureText(txt).width>maxW){s-=2;x.font=`800 ${s}px "Saira Condensed",sans-serif`}x.fillText(txt,cx,cy)};
  x.fillStyle='#f7f2e5';fitTxt(tname(m.home),260,316,380,38);fitTxt(tname(m.away),W-260,316,380,38);
  x.fillStyle='#aeb5a8';x.font='600 18px Barlow,sans-serif';
  x.fillText(ht?.race||'',260,344);x.fillText(at?.race||'',W-260,344);
  // stat comparison bar
  x.strokeStyle='rgba(255,255,255,.12)';x.lineWidth=1;x.beginPath();x.moveTo(70,372);x.lineTo(W-70,372);x.stroke();
  const sideStats=(tid,cx,cas,win)=>{
    const rows=Object.entries(m.stats||{}).filter(([pid])=>P(pid)?.teamId===tid);
    const tds=rows.filter(([,s])=>int0(s.td)>0).map(([pid,s])=>`${P(pid).name}${int0(s.td)>1?' ×'+int0(s.td):''}`);
    const mvps=rows.filter(([,s])=>int0(s.mvp)>0).map(([pid])=>P(pid).name);
    const injs=(m.injuries||[]).filter(j=>P(j.pid)?.teamId===tid&&j.kind&&j.kind!=='bh').map(j=>`${P(j.pid).name} (${INJ_SHORT[j.kind]||j.kind})`);
    x.fillStyle='#e2b342';x.font='700 22px "Saira Condensed",sans-serif';
    x.fillText(`CAS ${int0(cas)}   ·   Winnings ${fmtK(win)}`,cx,410);
    x.font='500 17px Barlow,sans-serif';let y=446;
    const line=(lbl,arr,colTxt)=>{if(!arr.length)return;const full=`${lbl}: ${arr.slice(0,3).join(', ')}${arr.length>3?` +${arr.length-3}`:''}`;x.fillStyle=colTxt||'#efeae0';x.fillText(full.slice(0,64),cx,y,490);y+=30};
    line('TD',tds,'#7ae5a8');line('MVP',mvps,'#f2c641');line('Injuries',injs,'#ff7b7f');
  };
  sideStats(m.home,295,m.hcas,m.winH);sideStats(m.away,W-295,m.acas,m.winA);
  // footer
  x.fillStyle='rgba(201,193,173,.65)';x.font='600 15px Barlow,sans-serif';x.textAlign='center';
  x.fillText(`${c.name||'Tapiola Blood Bowl'}  ·  ${m.conc?tname(m.conc==='home'?m.home:m.away)+' conceded':'Final Match Recap'}`,W/2,H-36);
  const dataUrl=cv.toDataURL('image/png'),fn=safeName(`${tname(m.home)}-vs-${tname(m.away)}-recap`)+'.png';
  openDlg('Match recap image',`<p class="small mute" style="margin:0 0 10px">Ready to drop straight into WhatsApp or Discord.</p><img class="recap-img" src="${dataUrl}" alt="Match recap scoreboard">`,{submit:'Download PNG',wide:true,handler:async()=>{
    const a=document.createElement('a');a.href=dataUrl;a.download=fn;document.body.appendChild(a);a.click();a.remove();toast('Recap image downloaded.');
  }});
}
function matchPreviewCard(m){
  const ht=T(m.home),at=T(m.away);if(!ht||!at)return '';
  const d=derive(),H=sideInfo(m,'h'),A=sideInfo(m,'a');if(!H||!A)return '';
  const hs=d.ts[m.home]||{p:0,w:0,d:0,l:0,tf:0,ta:0,cf:0,ca:0,form:[]},as=d.ts[m.away]||{p:0,w:0,d:0,l:0,tf:0,ta:0,cf:0,ca:0,form:[]};
  const totCtv=Math.max(1,H.ctv+A.ctv),hp=Math.round(H.ctv/totCtv*100),diff=Math.abs(H.ctv-A.ctv);
  const dog=H.ctv<A.ctv?ht:A.ctv<H.ctv?at:null;
  const avg=(n,p)=>p?(n/p).toFixed(1):'—';
  const starOf=tid=>{const pl=roster(tid).filter(p=>pActive(p)&&!pst(p.id).mng).map(p=>({p,x:pst(p.id),spp:pst(p.id).spp+num(p.sppAdj)})).sort((a,b)=>b.spp-a.spp||pValue(b.p)-pValue(a.p))[0];return pl||null};
  const sh=starOf(m.home),sa=starOf(m.away);
  const watch=(st,tm,lbl)=>{if(!st)return '';const {p,x,spp}=st,tr=pTierBadge(p);
    const bits=[`${spp} SPP`,x.td?`${x.td} TD`:'',x.cas?`${x.cas} CAS`:''].filter(Boolean).join(' · ');
    return `<a class="tw-card" href="#player-${esc(p.id)}" style="--pri:${col(tm.c1,'#1b5a35')};--sec:${col(tm.c2,'#ffffff')}"><span class="tw-num">${esc(p.num??'')}</span><div class="tw-info"><span class="tiny mute">${esc(lbl)} · Player to watch</span><b>${esc(p.name||'Unnamed')} ${tr}</b><span>${esc(p.pos||'')} · ${esc(bits)}</span></div></a>`};
  const row=(l,hv,av)=>`<div class="tape-row"><span class="tv h">${hv}</span><span class="tl">${l}</span><span class="tv a">${av}</span></div>`;
  return `<section class="card sec tape"><div class="row between"><h3>${hico('scales','Tale of the tape')}</h3><span class="pill${diff?' gold':''}">${dog?`${esc(dog.name)} +${fmtK(diff)} petty cash`:'Equal team value'}</span></div>
  <div class="tape-head"><span class="tape-side">${crest(ht,24)}<span>${esc(ht.name)}</span></span><span class="tiny mute">CTV</span><span class="tape-side r"><span>${esc(at.name)}</span>${crest(at,24)}</span></div>
  <div class="tape-bar" aria-hidden="true"><i style="width:${hp}%;background:${col(ht.c1,'#1b5a35')}"></i><i style="width:${100-hp}%;background:${col(at.c1,'#4a5b52')}"></i></div>
  <div class="tape-rows">
    ${row('Current TV',fmtK(H.ctv),fmtK(A.ctv))}
    ${row('League record',`${hs.w}-${hs.d}-${hs.l}${hs.form.length?' '+formChips(hs.form.slice(-3)):''}`,`${as.form.length?formChips(as.form.slice(-3))+' ':''}${as.w}-${as.d}-${as.l}`)}
    ${row('TD / game',avg(hs.tf,hs.p),avg(as.tf,as.p))}
    ${row('CAS / game',avg(hs.cf,hs.p),avg(as.cf,as.p))}
    ${row('Squad ready',`${H.avail.length}${H.jm?` (+${H.jm} JM)`:''}`,`${A.avail.length}${A.jm?` (+${A.jm} JM)`:''}`)}
    ${row('Re-rolls · Fans',`${int0(ht.rerolls)} RR · ${H.df} DF`,`${int0(at.rerolls)} RR · ${A.df} DF`)}
  </div>
  ${sh||sa?`<div class="tape-watch">${watch(sh,ht,ht.name)}${watch(sa,at,at.name)}</div>`:''}
  ${scoutCompareHtml(m)}</section>`;
}
function matchCurrentStatsCard(m){
  const ht=T(m.home),at=T(m.away);if(!ht||!at)return '';
  const sn=m.snap&&m.snap.h&&m.snap.a?m.snap:null;
  let H,A;
  if(sn){H=sn.h;A=sn.a}
  else{
    const d=derive(),c=d.c,st=standingsAt(m),mh=teamMoney(ht),ma=teamMoney(at);
    const sppFor=(tid,t)=>Object.entries(m.stats||{}).filter(([pid])=>P(pid)?.teamId===tid).reduce((a,[,s_])=>a+STATKEYS.reduce((s,k)=>s+int0(s_[k])*sppOf(c,k,!!t.brutes),0),0);
    const leg=(tid,t,mm)=>{const x=st.ts[tid]||{p:0,w:0,d:0,l:0,pts:0,form:[]};const rk=x.p>0?st.table.findIndex(r=>r.id===tid)+1:0;
      return {tv:mm.tv,ctv:mm.ctv,treasury:mm.treasury,fans:int0(t.fans)||1,spp:sppFor(tid,t),p:int0(x.p),w:int0(x.w),d:int0(x.d),l:int0(x.l),pts:int0(x.pts),rank:int0(rk),form:x.form.slice(-3)}};
    H=leg(m.home,ht,mh);A=leg(m.away,at,ma);
  }
  const totCtv=Math.max(1,num(H.ctv)+num(A.ctv)),hp=Math.round(num(H.ctv)/totCtv*100),diff=Math.abs(num(H.ctv)-num(A.ctv));
  const row=(l,hv,av)=>`<div class="tape-row"><span class="tv h">${hv}</span><span class="tl">${l}</span><span class="tv a">${av}</span></div>`;
  const valSide=(s,main,sub)=>sub?`<span class="tp-val${s==='a'?' r':''}">${s==='a'?sub+main:main+sub}</span>`:main;
  const tvCell=(s,mm)=>valSide(s,esc(fmtK(num(mm.ctv))),num(mm.tv)!==num(mm.ctv)?`<span class="tp-sub" title="Full TV including MNG players">(${esc(fmtK(num(mm.tv)))} TV)</span>`:'');
  const trCell=(s,mm)=>{
    const win=num(s==='h'?m.winH:m.winA),loss=num(m.post?.em?.[s]?.loss),net=win-loss;
    const tip=[win?`+${fmtK(win)} winnings`:'',loss?`−${fmtK(loss)} expensive mistakes`:''].filter(Boolean).join(', ');
    const badge=net?`<span class="tp-d ${net>0?'pos':'neg'}" title="${esc(tip)}">${net>0?'+':'−'}${esc(fmtK(Math.abs(net)))}</span>`:'';
    return valSide(s,`${COIN}<b>${esc(fmtK(num(mm.treasury)))}</b>`,badge);
  };
  const injCell=(s,tid)=>{
    const list=(m.injuries||[]).filter(j=>P(j.pid)?.teamId===tid&&INJ[j.kind]);
    const ser=list.filter(j=>j.kind!=='bh').sort((a,b)=>(INJ_PRIO[a.kind]??9)-(INJ_PRIO[b.kind]??9));
    const bh=list.length-ser.length;
    if(!ser.length&&!bh)return '<span class="mute">None</span>';
    const chips=ser.slice(0,3).map(j=>{const p=P(j.pid);return `<span class="tp-inj${j.kind==='dead'?' dead':''}" title="${esc((p?.name||'Player')+' — '+(INJ[j.kind]||j.kind))}">${esc(p?.name||'Unknown')} <b>${esc(INJ_SHORT[j.kind]||j.kind)}</b></span>`}).join('');
    const more=ser.length>3?`<span class="tp-sub">+${ser.length-3} more</span>`:'';
    const bhTag=bh?`<span class="tp-sub" title="${bh} Badly Hurt">${ser.length?'+':''}${bh} BH</span>`:'';
    return `<span class="tp-injs${s==='a'?' r':''}">${chips}${more}${bhTag}</span>`;
  };
  const hSpp=int0(H.spp),aSpp=int0(A.spp);
  const dfH=Math.trunc(num(m.post?.fans?.h)),dfA=Math.trunc(num(m.post?.fans?.a));
  const fanCell=(s,mm,df)=>{const dSign=df>0?'+':df<0?'−':'';const badge=df?`<span class="tp-d ${df>0?'pos':'neg'}" title="Dedicated fans change after this match">${dSign}${Math.abs(df)}</span>`:'';return valSide(s,`${int0(mm.fans)||1} DF`,badge)};
  const recCell=(s,mm)=>{const f=Array.isArray(mm.form)?mm.form.slice(-3):[];return s==='h'?`${int0(mm.w)}-${int0(mm.d)}-${int0(mm.l)}${f.length?' '+formChips(f):''}`:`${f.length?formChips(f)+' ':''}${int0(mm.w)}-${int0(mm.d)}-${int0(mm.l)}`};
  const rkCell=mm=>int0(mm.rank)>0&&int0(mm.p)>0?`#${int0(mm.rank)} · ${int0(mm.pts)} pts`:'—';
  return `<section class="card sec tape tape-post"><div class="row between"><div><h3>Post-match stats</h3><p class="tiny mute tape-sub">${sn?'Snapshot of both teams right after this match.':'Legacy match: TV, treasury and fans show current team values.'}</p></div><span class="pill">${diff?`CTV gap ${fmtK(diff)}`:'Equal CTV'}</span></div>
  <div class="tape-head"><span class="tape-side">${crest(ht,24)}<span>${esc(ht.name)}</span></span><span class="tiny mute">CTV</span><span class="tape-side r"><span>${esc(at.name)}</span>${crest(at,24)}</span></div>
  <div class="tape-bar" aria-hidden="true"><i style="width:${hp}%;background:${col(ht.c1,'#1b5a35')}"></i><i style="width:${100-hp}%;background:${col(at.c1,'#4a5b52')}"></i></div>
  <div class="tape-rows">
    ${row('TV after match',tvCell('h',H),tvCell('a',A))}
    ${row('Treasury after match',trCell('h',H),trCell('a',A))}
    ${row('Injuries',injCell('h',m.home),injCell('a',m.away))}
    ${hSpp||aSpp?row('SPP earned',`${hSpp} SPP`,`${aSpp} SPP`):''}
    ${dfH||dfA?row('Dedicated fans',fanCell('h',H,dfH),fanCell('a',A,dfA)):''}
    ${row('League record',recCell('h',H),recCell('a',A))}
    ${int0(H.p)||int0(A.p)?row('Standing',rkCell(H),rkCell(A)):''}
  </div></section>`;
}
const tlEdit={};
function matchTimelineCard(m,opts={}){
  if((!opts.live&&m.status!=='played')||EV.mid!==m.id)return '';
  const lfx=isLfx(m),H=mSide(m,'h'),A=mSide(m,'a');
  if(!lfx&&(!H.t||!A.t))return '';
  const items=evList().filter(e=>e.t!=='dice'&&e.t!=='turn').sort((a,b)=>num(a.tlAt??a.at)-num(b.tlAt??b.at)||num(a.at)-num(b.at)||String(a.id).localeCompare(String(b.id)));
  if(!items.length&&!opts.live)return '';
  const canEd=isCoach()&&!opts.live,edOn=canEd&&!!tlEdit[m.id];
  const liveNow=!!opts.live&&isAnyLive(m.id),curH=liveNow?(int0(m.live?.half)||1):0,curT=liveNow?Math.min(8,liveTurnOf(m.live,m.live?.active||'')):0;
  const maxHalf=Math.min(3,Math.max(1,int0(m.live?.half),...items.map(e=>Math.max(1,int0(e.half)||1))));
  const pn=id=>lfx?(id?esc(id):''):(id&&P(id)?plink(id):'');
  const injT=out=>out?`<span class="mtl-tag bad" title="${esc(INJ[out]||out)}">${esc(INJ_SHORT[out]||INJ[out]||out)}</span>`:'';
  const slots=new Map();
  let rh=0,ra=0;
  for(const e of items){
    const h=Math.max(1,Math.min(maxHalf,int0(e.half)||1)),tn=Math.max(0,Math.min(8,int0(e.turn)));
    const hLbl=h===1?'1st Half':h===2?'2nd Half':`Half ${h}`,tTxt=tn?`Turn ${tn}`:'Kick-off';
    let cls='',ec='',teamHtml='',ico=evIcon(e.t)||evIcon('note'),body='',extra='',lbl='';
    if(e.t==='kick'){
      cls='is-mid';ec='var(--brass)';ico=ICO.whistle;
      const ks=e.team==='a'?'a':'h',K=ks==='h'?H:A;
      teamHtml=`<span class="mtl-team">${K.crest(14)}${esc(K.name)} kick</span>`;
      body=`<b class="mtl-k">Kick-off</b>${e.roll?` <span>${int0(e.roll)}: ${esc(KICKOFF[int0(e.roll)]||'')}</span>`:''}${e.wx?`<span class="mtl-tag">${esc(e.wx)}</span>`:''}`;
      lbl=`Kick-off ${K.name}`;
    }else if(e.t==='wx'){
      cls='is-mid';ec='var(--brass)';ico=ICO.spark;teamHtml='<span class="mtl-team">Weather</span>';
      body=`<b class="mtl-k">${esc(e.text||'Weather')}</b>${e.dice?` <span class="mute">${esc(e.dice)}</span>`:''}`;
      lbl=`Weather ${e.text||''}`;
    }else if(e.t==='note'){
      cls='is-mid';ec='var(--brass)';ico=evIcon('note');
      const N=e.team==='h'?H:e.team==='a'?A:null;
      teamHtml=N?`<span class="mtl-team">${N.crest(14)}${esc(N.name)}</span>`:'<span class="mtl-team">Note</span>';
      body=`<b class="mtl-k">Note</b> <span>${esc(e.text||'')}</span>`;lbl='Note';
    }else if(e.t==='lore'){
      cls='is-lore';ico=evIcon('lore');
      const Lt=e.team==='h'?H:e.team==='a'?A:null,pics=Array.isArray(e.pics)?e.pics:[],canDel=isAdm()||(isCoach()&&!!S.me.id&&e.by===S.me.id);
      ec=Lt?Lt.col:'var(--gold)';
      teamHtml=`<span class="mtl-team">Lore log${e.name?' · '+esc(e.name):''}</span>`;
      body=`<b class="mtl-k">Lore entry</b>${canDel&&edOn?` <button type="button" class="btn sm ghost" data-act="loreDel" data-id="${esc(m.id)}" data-i="${esc(e.id)}">Delete</button>`:''}`;
      extra=(e.text?`<div class="mtl-ltxt">${esc(e.text)}</div>`:'')+(pics.length?`<div class="mtl-pics">${pics.map(pid=>`<button type="button" class="mtl-picb" data-act="picView" data-id="${esc(pid)}" aria-label="Show picture larger">${picImg(pid,'mtl-pic')}</button>`).join('')}</div>`:'');
      lbl=`Lore: ${e.name||'Entry'}`;
    }else{
      const s=e.team==='a'?'a':'h',Tm=s==='h'?H:A;ec=Tm.col;
      teamHtml=`<span class="mtl-team">${Tm.crest(14)}${esc(Tm.name)}</span>`;
      if(e.t==='td'){
        if(s==='h')rh++;else ra++;cls='is-td';ico=FX_ICO.td;
        body=`<b class="mtl-k">Touchdown</b>${pn(e.pid)?` <span>${pn(e.pid)}</span>`:''}<b class="mtl-sc" title="Score">${rh}–${ra}</b>`;
        lbl=`Touchdown ${Tm.name} ${rh}-${ra}`;
      }else if(e.t==='cas'){
        cls='is-cas';ico=e.out==='dead'?FX_ICO.dead:FX_ICO.cas;
        body=`<b class="mtl-k">Casualty</b>${pn(e.pid)?` <span>${pn(e.pid)}</span>`:''}${pn(e.vpid)?` <span class="mute">→</span> <span>${pn(e.vpid)}</span>`:''}${injT(e.out)}${!lfx&&e.pid&&e.spp===false?'<span class="tp-sub">(no SPP)</span>':''}`;
        lbl=`Casualty ${Tm.name}`;
      }else if(e.t==='inj'){
        cls='is-inj';ico=e.out==='dead'?FX_ICO.dead:FX_ICO.inj;
        const injLbl=e.to?'Own injury':'Injury';
        body=`<b class="mtl-k mtl-red">${injLbl}</b>${pn(e.vpid)?` <span>${pn(e.vpid)}</span>`:''}${injT(e.out)}${e.to?'<span class="mtl-tag bad">turnover</span>':''}`;
        lbl=`${injLbl} ${Tm.name}`;
      }else if(e.t==='ccas'){
        cls='is-inj';ico=e.out==='dead'?FX_ICO.dead:FX_ICO.cas;
        body=`<b class="mtl-k mtl-red">Crowd casualty</b>${pn(e.vpid)?` <span>${pn(e.vpid)}</span>`:''}${injT(e.out)}`;
        lbl=`Crowd casualty ${Tm.name}`;
      }else if(e.t==='cp'){
        ico=evIcon('cp');body=`<b class="mtl-k">Pass</b>${pn(e.pid)?` <span>${pn(e.pid)}</span>`:''}`;lbl=`Completed pass ${Tm.name}`;
      }else if(e.t==='int'){
        if(e.to)cls='is-red';ico=evIcon('int');
        body=`<b class="mtl-k${e.to?' mtl-red':''}">Interception</b>${pn(e.pid)?` <span>${pn(e.pid)}</span>`:''}${e.to?'<span class="mtl-tag bad">turnover</span>':''}`;
        lbl=`Interception ${Tm.name}`;
      }else if(e.t==='ttm'){
        if(!e.land&&e.to)cls='is-red';ico=evIcon('ttm');body=`<b class="mtl-k">Throw team-mate</b>${pn(e.pid)?` <span>${pn(e.pid)}</span>`:''}${pn(e.tpid)?` <span class="mute">→</span> <span>${pn(e.tpid)}</span>`:''}${e.land?'<span class="mtl-tag good">landed</span>':'<span class="mtl-tag bad">failed</span>'}${e.to?'<span class="mtl-tag bad">turnover</span>':''}`;
        lbl=`Throw team-mate ${Tm.name}`;
      }else if(e.t==='foul'){
        if(e.sent)cls='is-red';else if(e.out)cls='is-cas';
        ico=e.out==='dead'?FX_ICO.dead:evIcon('foul');
        body=`<b class="mtl-k${e.sent?' mtl-red':''}">Foul</b>${pn(e.pid)?` <span>${pn(e.pid)}</span>`:''}${pn(e.vpid)?` <span class="mute">on</span> <span>${pn(e.vpid)}</span>`:''}${injT(e.out)}${e.sent?'<span class="mtl-tag bad">sent off</span>':''}${e.sent&&e.to?'<span class="mtl-tag bad">turnover</span>':''}${e.text?`<span class="tp-sub">${esc(e.text)}</span>`:''}`;
        lbl=`Foul ${Tm.name}`;
      }else if(e.t==='sent'){
        cls='is-red';ico=evIcon('sent');
        body=`<b class="mtl-k mtl-red">Sent off</b>${pn(e.pid)?` <span>${pn(e.pid)}</span>`:''}${e.reason?`<span class="mtl-tag bad">${esc(e.reason)}</span>`:''}${e.to?'<span class="mtl-tag bad">turnover</span>':''}`;
        lbl=`Sent off ${Tm.name}`;
      }else if(e.t==='rr'){
        const n=Math.max(1,int0(e.count)||1),add=e.kind==='add';
        cls=add?'is-grn is-rr-add':'is-red is-rr-use';
        ico=evIcon('rr');body=`<b class="mtl-k ${add?'mtl-grn':'mtl-red'}">Re-roll</b><span>${add?(n>1?`Gained ${n} re-rolls`:'Gained a re-roll'):(n>1?`Used ${n} re-rolls`:'Used a re-roll')}${e.reason?' · '+esc(e.reason):''}</span><span class="mtl-tag ${add?'good':'bad'}">${add?'+':'−'}${n}</span><span class="mtl-tag">${int0(e.left)} left</span>`;
        lbl=`Re-roll ${add?'gained':'used'} ${Tm.name}`;
      }else if(e.t==='bribe'){
        const n=Math.max(1,int0(e.count)||1);
        ico=evIcon('bribe');body=`<b class="mtl-k">Bribe</b><span>${n>1?`Used ${n} bribes`:'Used a bribe'}${e.text?' · '+esc(e.text):''}</span><span class="mtl-tag">${int0(e.left)} left</span>`;
        lbl=`Bribe ${Tm.name}`;
      }else if(e.t==='apo'){
        ico=evIcon('apo');body=`<b class="mtl-k">Apothecary</b><span>Used the apothecary</span>`;lbl=`Apothecary ${Tm.name}`;
      }else if(e.t==='surf'){
        if(e.out)cls='is-inj';
        ico=e.out==='dead'?FX_ICO.dead:evIcon('surf');
        body=`<b class="mtl-k${e.out?' mtl-red':''}">Crowd surf</b>${pn(e.pid)?` <span>${pn(e.pid)}</span>`:''}${pn(e.vpid)?` <span class="mute">→</span> <span>${pn(e.vpid)}</span>`:''}${e.out?injT(e.out):''}`;
        lbl=`Crowd surf ${Tm.name}`;
      }else if(e.t==='prayer'){
        cls='is-gold';ico=evIcon('prayer');body=`<b class="mtl-k">Prayer</b><span title="${esc(e.desc||e.name||'')}">${esc(e.name||'Prayer')}</span>${e.text?`<span class="tp-sub">${esc(e.text)}</span>`:''}`;
        lbl=`Prayer ${Tm.name}`;
      }else if(e.t==='to'){
        cls='is-to is-red';ico=evIcon('to');body=`<b class="mtl-k mtl-red">Turnover</b>`;lbl=`Turnover ${Tm.name}`;
      }else if(e.t==='forfeit'){
        cls='is-red';ico=evIcon('sent');body=`<b class="mtl-k mtl-red">Forfeit</b><span>Conceded</span>`;lbl=`Forfeit ${Tm.name}`;
      }else{
        body=`<b class="mtl-k">${esc(e.t||'Event')}</b>${e.text?` <span>${esc(e.text)}</span>`:''}`;lbl=e.t||'Event';
      }
    }
    const pinHtml=`<div class="mtl-pin${cls?' '+cls:''}" style="--ec:${ec}"><button type="button" class="mtl-ibtn" data-mtl-pin="1" aria-label="${esc(hLbl)} ${esc(tTxt)}: ${esc(lbl)}">${ico}</button><div class="mtl-tip"><div class="mtl-th"><span>${esc(hLbl)} · ${esc(tTxt)}</span>${teamHtml}</div><div class="mtl-tb">${body}</div>${extra}</div></div>`;
    const k=`${h}:${tn}`;(slots.get(k)||slots.set(k,[]).get(k)).push(pinHtml);
  }
  const totalSlots=maxHalf*9;let gIdx=0;
  const halves=[];
  for(let h=1;h<=maxHalf;h++){
    const sl=[];
    for(let t=0;t<=8;t++){
      const pins=slots.get(`${h}:${t}`)||[];
      const edge=gIdx<3?' pos-l':gIdx>=totalSlots-3?' pos-r':'';
      const hTxt=h===1?'1st Half':h===2?'2nd Half':`Half ${h}`,tTip=`${hTxt}, ${t?`Turn ${t}`:'Kick-off'}`;
      const koCls=t===0?' is-ko':'';
      const nodeEl=canEd
        ?`<button type="button" class="mtl-node mtl-tbtn${koCls}${edOn?' ed':''}" data-act="tlLore" data-id="${esc(m.id)}" data-h="${h}" data-t="${t}" title="${esc(tTip)} — click to add a lore entry on this turn">${t||'KO'}</button>`
        :`<span class="mtl-node${koCls}" title="${esc(tTip)}">${t||'KO'}</span>`;
      const isCur=liveNow&&h===curH&&t===curT;
      sl.push(`<div class="mtl-slot${pins.length?' has-ev':''}${isCur?' is-cur':''}${edge}" data-h="${h}" data-t="${t}"><div class="mtl-pins">${pins.join('')}</div>${nodeEl}</div>`);
      gIdx++;
    }
    halves.push(`<div class="mtl-halfgrp"><div class="mtl-slots">${sl.join('')}</div><div class="mtl-hlbl"><span>${h===1?'1st Half':h===2?'2nd Half':`Half ${h}`}</span></div></div>`);
    if(h<maxHalf)halves.push(`<div class="mtl-ht" aria-hidden="true"><span>${h===1?'HT':'OT'}</span></div>`);
  }
  const edBar=edOn?`<div class="mtl-edbar" role="region" aria-label="Add lore entry to a turn"><p>Click any turn below — or click a turn number on the timeline — to add a lore log entry at that turn.</p>${Array.from({length:maxHalf},(_,i)=>i+1).map(h=>`<div class="mtl-edrow"><span class="mtl-edlbl">${h===1?'1st Half':h===2?'2nd Half':`Half ${h}`}</span>${Array.from({length:9},(_,t)=>`<button type="button" class="mtl-chip" data-act="tlLore" data-id="${esc(m.id)}" data-h="${h}" data-t="${t}" title="Add lore entry at Half ${h}, ${t?'Turn '+t:'Kick-off'}">${t?'T'+t:'KO'}</button>`).join('')}</div>`).join('')}</div>`:'';
  const hint=items.length?`Tap an icon for details.${canEd?' Click a turn to add lore.':''}`:'Waiting for kick-off — events appear here live as plays are logged.';
  const keyHtml=items.length?`<span class="mtl-key" aria-label="Timeline color key"><span class="mtl-ki"><i class="is-td"></i>TD</span><span class="mtl-ki"><i class="is-grn"></i>RR gained</span><span class="mtl-ki"><i class="is-red"></i>Turnover / RR used / CAS</span></span>`:'';
  return `<section class="card sec mtimeline"><div class="row between mtl-top"><h3>Match timeline</h3><span class="mtl-leg"><span class="mtl-side" title="${esc(H.name)}"><i class="mtl-dot" style="--ec:${H.col}" aria-hidden="true"></i>${H.crest(18)}${tDisp(H.name)}</span><span class="mtl-side" title="${esc(A.name)}"><i class="mtl-dot" style="--ec:${A.col}" aria-hidden="true"></i>${A.crest(18)}${tDisp(A.name)}</span><span class="pill">${items.length} event${items.length===1?'':'s'}</span>${canEd?`<button type="button" class="btn sm${edOn?' pri':''}" data-act="tlEdit" data-id="${esc(m.id)}">${ICO.edit}${edOn?'Done editing':'Edit timeline'}</button>`:''}</span></div>
  <div class="mtl-sub"><p class="tiny mute mtl-hint">${hint}</p>${keyHtml}</div>
  ${edBar}
  <div class="mtl-scroll"><div class="mtl-track">${halves.join('')}</div></div>
  <div class="mtl-stage" aria-live="polite"><div class="mtl-stage-in"></div></div></section>`;
}
/* ---------- calendars: subscribe to the league's or a team's matches (feeds made by worker/index.js), or download a file ---------- */
const SITE=/^https?:$/.test(location.protocol)&&!/^(localhost|127\.)/.test(location.hostname)?location.origin:'https://tapiolabowl.org';
const CALI='<svg viewBox="0 0 20 20" width="17" height="17" aria-hidden="true"><rect x="3" y="4.5" width="14" height="12.5" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3 8.5h14M7 2.5v4M13 2.5v4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';
const calBtn=(key,label='Add to calendar',cls='btn')=>`<button type="button" class="${cls} calbtn" data-act="calAdd" data-id="${esc(key)}">${CALI}${esc(label)}</button>`;   // key: 'league', a team id, or 'm:' + a match id
function calMatches(key){const d=derive();return key==='league'?d.allMs.filter(m=>!m.archived):key.startsWith('m:')?[M(key.slice(2))].filter(Boolean):d.allMs.filter(m=>!m.archived&&(m.home===key||m.away===key))}
const calName=key=>key==='league'?cfg().name||'Tapiola Blood Bowl':key.startsWith('m:')?cfg().name||'Tapiola Blood Bowl':`${tname(key)} · ${cfg().name||'Tapiola Blood Bowl'}`;
const calIcs=key=>icsCalendar({name:calName(key),matches:calMatches(key),teamName:tname,base:SITE});
function calAdd(key){
  if(key.startsWith('m:')){const m=M(key.slice(2));if(!m)return;
    const slot=calendarSlot(m);
    if(!slot){toast('This match has no date yet.');return}
    const dates=slot.start+'/'+slot.end;
    const q={action:'TEMPLATE',text:`Blood Bowl: ${tname(m.home)} v ${tname(m.away)}`,dates,details:`${mLabelText(m)} · ${cfg().name||'Tapiola Blood Bowl'}\n${SITE}/#match-${m.id}`};
    if(slot.timed)q.ctz='Europe/Helsinki';
    if(m.venue)q.location=m.venue;
    const g='https://calendar.google.com/calendar/render?'+new URLSearchParams(q);
    openDlg('Add this match to your calendar',`<p class="small">${esc(tname(m.home))} v ${esc(tname(m.away))} · ${esc(fmtDate(m.date))}${slot.timed?' · '+esc(m.time)+' Helsinki time':' (all day)'}${m.venue?' · '+esc(m.venue):''}.</p>
    <div class="calopts"><a class="btn pri" href="${esc(g)}" target="_blank" rel="noopener">Google Calendar</a><button type="button" class="btn" data-act="calFile" data-id="${esc(key)}">Other calendars (download the file)</button></div>
    <p class="tiny mute" style="margin:12px 0 0">Want every match without adding them one by one? Use “Add to calendar” on your team's page or on the Matches page: it keeps itself up to date.</p>`,{submit:''});return}
  const n=key==='league'?null:T(key);if(key!=='league'&&!n)return;
  const http=`${SITE}/calendar/${encodeURIComponent(key)}.ics`,web=http.replace(/^https?:/,'webcal:');
  openDlg(n?`${n.name}: matches in your calendar`:'All league matches in your calendar',`<p class="small">Subscribe once and the matches appear in your phone's calendar. New and moved fixtures show up by themselves, and results are added to played games (calendar apps check every few hours).</p>
  <div class="calopts"><a class="btn pri" href="${esc(web)}">iPhone, iPad or Mac</a><a class="btn pri" href="${esc('https://calendar.google.com/calendar/render?cid='+encodeURIComponent(web))}" target="_blank" rel="noopener">Google Calendar (Android)</a></div>
  <p class="tiny mute" style="margin:8px 0 0">Google Calendar: subscribing opens Google Calendar on the web; press Add, and the matches then show in the calendar app on your Android phone as well.</p>
  <label class="f" style="margin-top:14px">Calendar address, for Outlook and other apps (“Add calendar from the internet”)<div class="inrow"><input id="calUrl" readonly value="${esc(http)}"><button type="button" class="btn" data-act="calCopy">Copy</button></div></label>
  <p class="small" style="margin:14px 0 0"><button type="button" class="btn sm" data-act="calFile" data-id="${esc(key)}">Download the matches as a file</button> <span class="tiny mute">A one-off copy: it won't update when fixtures change.</span></p>`,{submit:''});
}
async function calFile(key){
  const txt=calIcs(key),m=key.startsWith('m:')?M(key.slice(2)):null,name=m?`${tname(m.home)} v ${tname(m.away)}`:key==='league'?cfg().name||'league':tname(key)+' matches';
  if(S.dl){try{await S.dl.save({filename:safeName(name)+'.ics',data:txt,mimeType:'text/calendar'});toast('Calendar file saved. Open it to add the matches.');return}catch{}}
  openDlg('Calendar file',`<p class="small">Downloads aren't available here. Copy this text into a file ending in .ics:</p><textarea readonly style="min-height:260px">${esc(txt)}</textarea>`,{submit:''});
}
function h2hOf(A,B,skip){   // every played game between teams A and B (all seasons, all kinds), oldest first, from A's side
  const L=derive().allPlayed.filter(x=>x.id!==skip&&((x.home===A&&x.away===B)||(x.home===B&&x.away===A)));
  const o={L,w:0,d:0,l:0,tf:0,ta:0};
  for(const x of L){const [rh,ra]=mRes(x),aH=x.home===A,r=aH?rh:ra;o[r.toLowerCase()]++;o.tf+=int0(aH?x.hs:x.as);o.ta+=int0(aH?x.as:x.hs)}
  return o;
}
function h2hCard(m){   // match page: how the two teams have done against each other
  const A=m.home,B=m.away;if(!T(A)||!T(B))return '';
  const o=h2hOf(A,B,m.id),n=o.L.length,played=m.status==='played';
  if(!n)return `<section class="card sec h2h"><h3>${hico('swords','Head to head')}</h3><p class="small mute" style="margin:4px 0 0">${played?'These teams haven’t met in any other game.':'The first time these teams meet.'}</p></section>`;
  const side=(id,w,r)=>`<a class="h2side${r?' r':''}" href="#team-${esc(id)}">${crest(T(id),30)}<span><b>${w}</b><span class="small mute">${w===1?'win':'wins'}</span></span></a>`;
  const row=x=>`<li><a href="#match-${esc(x.id)}" title="${esc(tname(x.home))} ${int0(x.hs)}–${int0(x.as)} ${esc(tname(x.away))}"><span class="tiny mute">${x.date?esc(fmtDate(x.date))+' · ':''}${mLabel(x)}</span><span>${tDisp(tname(x.home))} <b>${int0(x.hs)} – ${int0(x.as)}</b> ${tDisp(tname(x.away))}</span></a></li>`;
  return `<section class="card sec h2h"><div class="row between"><h3>${hico('swords','Head to head')}</h3><span class="small mute">${played?'Their other games':'Earlier games'}: ${n}</span></div>
  <div class="h2bar">${side(A,o.w,0)}<div class="h2mid"><b>${o.d}</b><span class="small mute">${o.d===1?'draw':'draws'}</span></div>${side(B,o.l,1)}</div>
  <p class="small" style="text-align:center;margin:8px 0 0">Touchdowns <b>${o.tf} – ${o.ta}</b></p>
  <ul class="h2list">${o.L.slice(-5).reverse().map(row).join('')}</ul>${n>5?`<p class="tiny mute" style="margin:4px 0 0">The last 5 of ${n} games.</p>`:''}</section>`;
}
let showRetired=false;
const teamBannerPic=t=>{if(!t||!t.bannerPic)return '';const ps=Array.isArray(t.photos)?t.photos:[];return !ps.length||ps.includes(t.bannerPic)?t.bannerPic:''};
const teamBannerBg=t=>{const bp=teamBannerPic(t);if(!bp)return '';const f=teamBannerPos(t);return `<div class="thbg" aria-hidden="true" style="--bx:${f.x}%;--by:${f.y}%;--bz:${(f.z/100).toFixed(2)}">${picImg(bp,'thbg-img')}</div>`};
const teamBannerWm=t=>t?raceWatermark(t.raceKey):'';
function vTeams(){
  const d=derive(),all=[...S.data.teams.values()].sort((a,b)=>String(a.name).localeCompare(String(b.name)));
  const teams=all.filter(t=>showRetired||!t.retired),nRet=all.filter(t=>t.retired).length;
  return `<div class="row between"><h2>${hico('shield','Teams')}</h2><div class="row">${nRet?`<button class="btn sm" data-act="toggleRetired">${showRetired?'Hide':'Show'} ${nRet} retired</button>`:''}${(started()?adminUI():writer())?`<button class="btn pri" data-act="addTeam">${ICO.shield}Add team</button>`:''}</div></div>
  <div class="grid g3 sec">${teams.length?teams.map(t=>{const x=d.ts[t.id],$m=teamMoney(t),bg=teamBannerBg(t),ok=teamReady(t);return `<a class="tcard${bg?' has-bpic':''}" href="#team-${esc(t.id)}" style="--pri:${col(t.c1,'#777777')};--sec:${col(t.c2,'#ffffff')}">${bg||teamBannerWm(t)}<div class="band"></div><div class="in"><div class="row" style="flex-wrap:nowrap;gap:12px;align-items:flex-start">${crest(t,40)}<div style="flex:1;min-width:0"><h3>${esc(t.name)}</h3><div class="mute small tmeta"><span class="rlab">${raceEmblem(t.raceKey,16)}${esc(t.race||'Race not set')}</span><span class="tcoach">${t.coach?'Coach '+esc(t.coach):'No coach set'}</span></div></div>${ok?teamReadyMark():''}</div><div class="row small tpills"><span class="pill">${x.w}-${x.d}-${x.l} league</span><span class="pill">TV ${fmtK($m.tv)}</span><span class="pill">${$m.count} player${$m.count===1?'':'s'}</span>${seedOf(t.id)?`<span class="pill">Seed ${seedOf(t.id)}</span>`:''}${!started()&&t.locked?`<span class="pill gold">${ICO.lock} Locked</span>`:''}${t.retired?'<span class="pill red">Retired</span>':''}</div></div></a>`}).join(''):`<div class="empty" style="grid-column:1/-1">No teams yet.${writer()?' Press “Add team” to create the first one.':''}</div>`}</div>`;
}
/* Third Season titles go by how many advancements a player has bought (the rows of the Advancement table), not by SPP. */
const P_TIERS=[[6,'Legend','★★★'],[5,'Super Star','★★★'],[4,'Star','★★'],[3,'Emerging Star','★★'],[2,'Veteran','★'],[1,'Experienced','★']];
function pTier(p){const n=(p?.adv||[]).length;for(const [lvl,name,stars] of P_TIERS)if(n>=lvl)return {lvl,name,stars,n};return null}
function pTierBadge(p,short=false){const tr=pTier(p);if(!tr)return '';return `<span class="tier t${tr.lvl}" title="${tr.name}: ${tr.n} advancement${tr.n===1?'':'s'}">${tr.stars}${short?'':' '+tr.name}</span>`}
const statBetter=(s,k)=>k==='pa'?(s.base.pa==null?s.pa!=null:s.pa!=null&&s.pa<s.base.pa):k==='ag'?s.ag<s.base[k]:s[k]>s.base[k];
function captainBar(t,act){
  if(!t||!hasCaptainRule(t.raceKey))return '';
  const elig=(act||[]).filter(p=>canBeCaptain(t,p));
  const curId=teamCaptainId(t),curP=curId?P(curId):null,ed=canTeam(t.id),lk=teamLocked(t),canPick=ed&&(!lk||adminUI()||!curP);
  if(canPick){
    return `<div class="capbar" role="region" aria-label="Team Captain"><span class="capbar-lbl"><span class="pill gold cap-pill">★ Team Captain</span><span class="tiny mute">Free <a class="skl" href="#skill-pro">Pro</a> · excludes Big Guys</span></span>${elig.length?`<select class="capbar-sel" data-cap-team="${esc(t.id)}" aria-label="Choose Team Captain"><option value="">None (pick captain)</option>${elig.map(p=>`<option value="${esc(p.id)}"${p.id===curId?' selected':''}>#${esc(p.num??'')} ${esc(p.name||'Unnamed')} — ${esc(p.pos||'')}</option>`).join('')}</select>`:'<span class="tiny mute">Hire a non-Big Guy player to appoint a captain.</span>'}</div>`;
  }
  return curP?`<div class="capbar" role="region" aria-label="Team Captain"><span class="capbar-lbl"><span class="pill gold cap-pill">★ Team Captain</span><a class="plink" href="#player-${esc(curP.id)}"><b>#${esc(curP.num??'')} ${esc(curP.name||'Unnamed')}</b></a><span class="tiny mute">(${esc(curP.pos||'')} · free <a class="skl" href="#skill-pro">Pro</a>${ed&&lk?' · locked for season':''})</span></span></div>`:'';
}
function rosterTable(list,tid,drag){
  const c=cfg();drag=!!drag&&canTeam(tid)&&list.length>1;
  if(!list.length)return '<div class="empty">No players on the roster yet.</div>';
  return `<div class="scroll frost"><table${drag?` data-rorder="${esc(tid)}"`:''}><thead><tr>${drag?'<th class="gripc"><span class="sr">Move</span></th>':''}<th class="n">#</th><th>Position</th><th>Player</th><th class="n">MA</th><th class="n">ST</th><th class="n">AG</th><th class="n">PA</th><th class="n">AV</th><th>Skills &amp; traits</th><th class="n">SPP</th><th class="n">Value</th><th>Status</th></tr></thead><tbody>${list.map(p=>{const s=pStats(p),x=pst(p.id),free=pSppFree(p),totSpp=x.spp+num(p.sppAdj),tb=pTierBadge(p),nAdv=(p.adv||[]).length,nxt=nAdv<6?num((c.adv.rp||[])[Math.min(nAdv,5)]):0,cap=isTeamCaptain(p);
  const fmtS=(k,v)=>k==='ag'||k==='pa'?tgt(v):k==='av'?v+'+':v;
  const ch=k=>s[k]!==s.base[k]?` style="color:var(${statBetter(s,k)?'--win':'--red'});font-weight:700" title="Base ${fmtS(k,s.base[k])} → ${fmtS(k,s[k])}"`:'';
  const flags=[pDead(p)?'<span class="pill red">Dead</span>':'',x.mng&&!pDead(p)?'<span class="pill red">Misses next game</span>':'',x.ni?`<span class="pill">NI ×${x.ni}</span>`:'',p.status==='retired'?'<span class="pill">Retired</span>':'',p.status==='released'?'<span class="pill">Released</span>':'',p.status==='unsigned'?'<span class="pill gold">Not re-signed</span>':'',free<0?'<span class="pill red">SPP overspent</span>':''].filter(Boolean).join(' ');
  const advB=nxt&&free>=nxt&&pActive(p)?' <span class="pill grn">Can advance</span>':'';
  const advSk=(p.adv||[]).filter(a=>!STAT_VT.has(a.vt)&&a.skill).map(a=>[a.skill.trim(),advKind(p,a)]);
  const hasPro=(String(p.skills||'').split(',').map(normSk).includes('pro'))||advSk.some(([sk])=>normSk(sk)==='pro');
  const capBase=cap&&!hasPro?(p.skills?p.skills+', Pro':'Pro'):p.skills;
  return `<tr data-pid="${esc(p.id)}">${drag?`<td class="gripc">${rGrip(p)}</td>`:''}<td class="n">${esc(p.num??'')}</td><td>${esc(p.pos||'')}</td><td><a class="plink" href="#player-${esc(p.id)}"><b>${esc(p.name||'Unnamed')}</b></a>${cap?' <span class="pill gold cap-pill" title="Team Captain: gains Pro for free">★ Captain</span>':''}${tb?' '+tb:''}${p.journeyman?' <span class="pill" title="Free for one game; can be hired permanently after it">Journeyman</span>':''}</td><td class="n"${ch('ma')}>${s.ma}</td><td class="n"${ch('st')}>${s.st}</td><td class="n"${ch('ag')}>${tgt(s.ag)}</td><td class="n"${ch('pa')}>${tgt(s.pa)}</td><td class="n"${ch('av')}>${s.av}+</td><td class="skills">${skCell(capBase,advSk)||'<span class="mute">–</span>'}</td><td class="n" title="Unspent / earned">${free} <span class="mute tiny">/ ${totSpp}</span></td><td class="n">${fmtK(pValue(p))}</td><td>${(flags||'<span class="pill grn">Ready</span>')+advB}</td></tr>`}).join('')}</tbody></table></div><p class="legend">MA Movement · ST Strength · AG Agility · PA Passing · AV Armour · SPP Star Player Points</p>`;
}
let rosterMode=(()=>{try{return localStorage.getItem('bb.rosterMode')==='table'?'table':'cards'}catch{return 'cards'}})();
function pCard(p,t){
  const s=pStats(p),x=pst(p.id),c=cfg(),free=pSppFree(p),tr=pTier(p),nAdv=(p.adv||[]).length,cap=isTeamCaptain(p);
  const better=k=>statBetter(s,k);
  const show=k=>k==='ag'||k==='pa'?tgt(s[k]):k==='av'?s[k]+'+':s[k];
  const base=(p.skills||'').split(',').map(v=>v.trim()).filter(Boolean),gained=(p.adv||[]).filter(a=>!STAT_VT.has(a.vt)&&a.skill).map(a=>a.skill.trim());
  const capPro=cap&&![...base,...gained].some(k=>normSk(k)==='pro');
  const skPill=(k,gain,isCap)=>{const v=skInfo(k),cat=SKCAT[v?.k||normSk(k)]||'T';return v?`<span class="sk${gain?' gain':''}${isCap?' sk-cap':''} skl-chip" data-cat="${cat}" role="button" tabindex="0" data-skpop="${v.k}" title="${isCap?'Team Captain (free) · ':gain?'Advancement · ':''}${esc(cat==='T'?'Trait':CATN[cat]+' skill')} · Click to see what ${esc(k)} does">${esc(k)}</span>`:`<span class="sk${gain?' gain':''}" data-cat="${cat}"${gain?' title="Advancement"':''}>${esc(k)}</span>`};
  const next=nAdv<6?num((c.adv.rp||[])[Math.min(nAdv,5)]):0,pct=next?Math.max(0,Math.min(100,Math.round(free/next*100))):100;
  const flags=[cap?'<span class="pill gold cap-pill" title="Team Captain: gains Pro for free">★ Captain</span>':'',tr?pTierBadge(p):'',pDead(p)?'<span class="pill red">Dead</span>':'',x.mng&&!pDead(p)?'<span class="pill red">Misses next game</span>':'',x.ni?`<span class="pill">NI ×${x.ni}</span>`:'',p.status==='retired'?'<span class="pill">Retired</span>':'',p.status==='released'?'<span class="pill">Released</span>':'',p.status==='unsigned'?'<span class="pill gold">Not re-signed</span>':'',free<0?'<span class="pill red">SPP overspent</span>':'',next&&free>=next&&pActive(p)?'<span class="pill grn">Can advance</span>':''].filter(Boolean).join('');
  return `<a class="pcard${x.mng||pDead(p)?' out':''}${tr&&tr.lvl>=4?' tier-hi':''}" href="#player-${esc(p.id)}" style="--pri:${col(t?.c1,'#555555')};--sec:${col(t?.c2,'#ffffff')}">
  <div class="pc-top"><span class="pc-num">${esc(p.num??'')}</span><div class="pc-id"><b>${esc(p.name||'Unnamed')}</b><span>${esc(p.pos||'Position not set')}</span></div><span class="pc-val">${fmtK(pValue(p))}</span></div>
  <div class="pc-stats">${['ma','st','ag','pa','av'].map(k=>`<span class="${s[k]!==s.base[k]?(better(k)?'up':'down'):''}"><i>${k.toUpperCase()}</i>${show(k)}</span>`).join('')}</div>
  <div class="pc-sk">${base.map(k=>skPill(k,false,false)).join('')}${capPro?skPill('Pro',false,true):''}${gained.map(k=>skPill(k,true,false)).join('')}${!base.length&&!gained.length&&!capPro?'<span class="tiny mute">No skills</span>':''}</div>
  <div class="pc-foot"><span class="tiny"><b>${free}</b> SPP${next?` · next at ${next}`:' · fully advanced'}</span><span class="pc-bar" aria-hidden="true"><i style="width:${pct}%"></i></span>${flags?`<span class="pc-flags">${flags}</span>`:''}</div></a>`;
}
let rosterSort='order',rosterFilt='all',rosterGroup=false;
function vRoster(id,act,gone){
  const t=T(id),c=cfg(),RT=TEAMS[t.raceKey];
  const sorted=l=>l.slice().sort(byRosterOrder);
  const A0=sorted(act),G=sorted(gone),val=A0.reduce((v,p)=>v+pValue(p),0);
  const canAdv=p=>{const nA=(p.adv||[]).length,nxt=nA<6?num((c.adv.rp||[])[Math.min(nA,5)]):0;return !!nxt&&pSppFree(p)>=nxt};
  const hasMng=A0.some(p=>pst(p.id).mng),hasAdv=A0.some(canAdv);
  if((rosterFilt==='mng'&&!hasMng)||(rosterFilt==='ready'&&!hasMng)||(rosterFilt==='adv'&&!hasAdv))rosterFilt='all';
  let A=rosterFilt==='ready'?A0.filter(p=>!pst(p.id).mng):rosterFilt==='mng'?A0.filter(p=>pst(p.id).mng):rosterFilt==='adv'?A0.filter(canAdv):A0.slice();
  if(rosterSort==='num')A.sort((a,b)=>int0(a.num)-int0(b.num)||String(a.name).localeCompare(String(b.name)));
  else if(rosterSort==='val')A.sort((a,b)=>pValue(b)-pValue(a)||byRosterOrder(a,b));
  else if(rosterSort==='spp')A.sort((a,b)=>(pst(b.id).spp+num(b.sppAdj))-(pst(a.id).spp+num(a.sppAdj))||byRosterOrder(a,b));
  else if(rosterSort==='pos')A.sort((a,b)=>String(a.pos||'').localeCompare(String(b.pos||''))||byRosterOrder(a,b));
  const bgOn=RT&&RT.bg?A0.filter(p=>RT.p.find(q=>q.n===p.posKey)?.bg).length:0;
  const ed=canTeam(id)&&A0.length<c.rosterMax;
  const chips=RT?RT.p.map(q=>{const n=A0.filter(p=>p.posKey===q.n).length,canHire=ed&&n<q.max&&!(q.bg&&RT.bg&&bgOn>=RT.bg);return canHire?`<button type="button" class="poschip hire${n?'':' none'}" data-act="addPlayerPos" data-id="${esc(id)}" data-pos="${esc(q.n)}" title="Hire a ${esc(q.n)} (${q.cost}k)">+ ${esc(q.n)} <b>${n}/${q.max}</b></button>`:`<span class="poschip${n>=q.max?' full':''}${n?'':' none'}">${esc(q.n)} <b>${n}/${q.max}</b></span>`}).join(''):'';
  const custom=RT?A0.filter(p=>!RT.p.some(q=>q.n===p.posKey)).length:0;
  const dr=canTeam(id)&&A.length>1&&rosterSort==='order'&&rosterFilt==='all'&&!rosterGroup;
  const filtOpts=[['all','All players'],...(hasMng?[['ready','Ready only'],['mng','MNG only']]:[]),...(hasAdv?[['adv','Can advance']]:[])];
  const renderList=(list,canDrag)=>rosterMode==='table'?rosterTable(list,id,canDrag):canDrag?`<div class="pgrid" data-rorder="${esc(id)}">${list.map(p=>`<div class="pcw" data-pid="${esc(p.id)}">${pCard(p,t)}${rGrip(p)}</div>`).join('')}</div>`:`<div class="pgrid">${list.map(p=>pCard(p,t)).join('')}</div>`;
  let body='';
  if(!A.length)body=`<div class="empty">${A0.length?'No players match this filter.':'No players on the roster yet.'}</div>`;
  else if(rosterGroup){
    const byPos=new Map();
    for(const p of A){const k=p.posKey||p.pos||'Other';if(!byPos.has(k))byPos.set(k,[]);byPos.get(k).push(p)}
    const order=RT?RT.p.map(q=>q.n):[];
    const keys=[...byPos.keys()].sort((a,b)=>{const ia=order.indexOf(a),ib=order.indexOf(b);if(ia>=0&&ib>=0)return ia-ib;if(ia>=0)return -1;if(ib>=0)return 1;return a.localeCompare(b)});
    body=keys.map(k=>{const list=byPos.get(k),q=RT&&RT.p.find(x=>x.n===k);return `<section class="rgrp"><h3 class="rgrp-h">${esc(k)} <span class="pill">${list.length}${q?'/'+q.max:''}</span></h3>${renderList(list,false)}</section>`}).join('');
  }else body=renderList(A,dr);
  return `<div class="row between" style="align-items:flex-end;margin-bottom:12px"><div><h2 style="margin:0">${hico('helmet','Roster')}</h2><div class="small mute">${A0.length} of ${c.rosterMax} players · ${fmtK(val)} in players · ${fmtK(teamMoney(t).tv)} team value</div></div>
  <div class="rtools">${A0.length>1?`<select id="rosterSort" aria-label="Sort players">${[['order','Custom order'],['num','Sort: #'],['val','Sort: Value'],['spp','Sort: SPP'],['pos','Sort: Position']].map(([v,l])=>`<option value="${v}"${rosterSort===v?' selected':''}>${l}</option>`).join('')}</select>`:''}${hasMng||hasAdv?`<select id="rosterFilt" aria-label="Filter players">${filtOpts.map(([v,l])=>`<option value="${v}"${rosterFilt===v?' selected':''}>${l}</option>`).join('')}</select>`:''}${A0.length>1?`<button type="button" class="btn sm" data-act="rGroup" aria-pressed="${rosterGroup}">Group by position</button>`:''}${canTeam(id)&&A0.length?`<button type="button" class="btn sm" data-act="rBatch" data-id="${esc(id)}">${ICO.edit}Batch edit</button>`:''}<div class="seg" role="group" aria-label="Roster layout"><button class="btn sm" data-act="rMode" data-m="cards" aria-pressed="${rosterMode!=='table'}">Cards</button><button class="btn sm" data-act="rMode" data-m="table" aria-pressed="${rosterMode==='table'}">Table</button></div></div></div>
  ${captainBar(t,A0)}
  ${chips||custom?`<div class="poschips">${chips}${custom?`<span class="poschip">Custom <b>${custom}</b></span>`:''}</div>`:''}
  ${dr?'<p class="tiny mute rohint">Drag a player by the ⠿ handle (or focus it and use the arrow keys) to change the order. Shirt numbers stay the same.</p>':canTeam(id)&&A0.length>1&&(rosterSort!=='order'||rosterFilt!=='all'||rosterGroup)?'<p class="tiny mute rohint">Switch back to Custom order, All players and ungrouped view to drag-reorder.</p>':''}${body}${rosterMode==='table'&&A.length?`<p class="tiny mute" style="margin:6px 0 0">${SK_LEGEND_APP}</p>`:''}
  ${G.length?`<details class="sec gonebox"><summary>Dead, retired and released (${G.length})</summary><div style="margin-top:12px">${rosterMode==='table'?rosterTable(G,id):`<div class="pgrid">${G.map(p=>pCard(p,t)).join('')}</div>`}</div></details>`:''}`;
}
function rosterBatchForm(id){
  const t=T(id);if(!t)return;
  const list=roster(id).filter(pActive).sort(byRosterOrder);if(!list.length)return toast('No active players to edit.');
  const rows=list.map(p=>`<tr data-pid="${esc(p.id)}"><td><input class="bnum" name="num_${esc(p.id)}" type="number" min="1" max="99" inputmode="numeric" value="${esc(p.num??'')}" aria-label="Number for ${esc(p.name||'player')}"></td><td class="small mute">${esc(p.pos||'')}</td><td><span class="inrow"><input class="bname" name="name_${esc(p.id)}" value="${esc(p.name||'')}" maxlength="60" required aria-label="Name for ${esc(p.pos||'player')}"><button type="button" class="btn sm ico bgen" data-pid="${esc(p.id)}" data-pos="${esc(p.pos||p.posKey||'')}" title="Random name" aria-label="Random name">${DIE}</button></span></td></tr>`).join('');
  openDlg('Batch edit roster',`<p class="small">Update shirt numbers and player names for <b>${esc(t.name)}</b> in one go.</p>
  <div class="row" style="margin-bottom:10px"><button type="button" class="btn sm" id="batchRenum">Renumber 1–${list.length}</button><button type="button" class="btn sm" id="batchRand">${DIE}Randomise all names</button></div>
  <div class="scroll"><table class="batch-tbl"><thead><tr><th style="width:76px;text-align:center">#</th><th>Position</th><th>Player name</th></tr></thead><tbody>${rows}</tbody></table></div>`,{submit:'Save changes',wide:true,handler:async g=>{
    const edits=[],seenNums=new Map();
    const editIds=new Set(list.map(p=>p.id));
    for(const p of roster(id).filter(x=>pActive(x)&&!editIds.has(x.id)&&x.num!==''&&x.num!=null))seenNums.set(String(p.num),p.name||'another player');
    for(const p of list){
      const cur=P(p.id);if(!cur)continue;
      const nm=g('name_'+p.id).replace(/\s+/g,' ').trim();
      if(!nm)bad(`Enter a name for #${g('num_'+p.id)||p.num||'?'} (${p.pos||'player'}).`);
      const nv=g('num_'+p.id)===''?'':Math.min(99,Math.max(1,int0(g('num_'+p.id))));
      if(nv!==''){
        const k=String(nv);
        if(seenNums.has(k))bad(`Shirt #${k} is used more than once (${seenNums.get(k)} and ${nm}).`);
        seenNums.set(k,nm);
      }
      if(nm!==String(cur.name||'')||String(nv)!==String(cur.num??''))edits.push({cur,nm,nv});
    }
    if(!edits.length){toast('No changes to save.');return}
    const prevs=[];
    for(const e of edits){prevs.push(['players',e.cur.id,snap(e.cur)]);await put('players',e.cur.id,{...strip(e.cur),num:e.nv,name:e.nm,updatedAt:Date.now()})}
    const what=`${t.name}: updated ${edits.length} player${edits.length===1?'':'s'} via batch edit`;
    logEv(what,'#roster-'+id);undoToast(`Saved ${edits.length} player${edits.length===1?'':'s'}.`,prevs,what);
  }});
  const allNames=()=>[...dform.querySelectorAll('input.bname')].map(i=>i.value.trim()).filter(Boolean);
  $('#batchRenum')?.addEventListener('click',()=>{dform.querySelectorAll('input.bnum').forEach((inp,i)=>{inp.value=String(i+1)})});
  $('#batchRand')?.addEventListener('click',()=>{const taken=[];dform.querySelectorAll('tr[data-pid]').forEach(tr=>{const btn=tr.querySelector('.bgen'),inp=tr.querySelector('input.bname');const nm=NG(t.raceKey||t.race||'',btn?.dataset.pos||'',taken);taken.push(nm);inp.value=nm})});
  dform.querySelectorAll('.bgen').forEach(btn=>btn.addEventListener('click',()=>{const inp=dform['name_'+btn.dataset.pid];if(!inp)return;const taken=allNames().filter(x=>x!==inp.value.trim());inp.value=NG(t.raceKey||t.race||'',btn.dataset.pos||'',taken);inp.focus()}));
}
document.addEventListener('change',e=>{if(e.target.id==='rosterSort'){rosterSort=e.target.value;schedule()}else if(e.target.id==='rosterFilt'){rosterFilt=e.target.value;schedule()}});
const ledgerOpen=new Set();
function ledgerBox(t,led){
  const id=t.id,ed=canTeam(id),cut=t.ledgerCut&&t.ledgerCut.date?t.ledgerCut:null,pb=activePreBuf(t);
  const inCut=e=>!!cut&&((e.date||'')<cut.date||((e.date||'')===cut.date&&(e.src==='match'||num(e.at)<=num(cut.at))));
  const old=led.filter(inCut),recent=led.filter(e=>!inCut(e)),open=ledgerOpen.has(id),sum=old.reduce((a,e)=>a+num(e.amount),0);
  const rowH=(e,dim)=>`<tr${dim?' class="dim"':''}><td class="tiny mute" style="white-space:nowrap">${esc(fmtDate(e.date))}</td><td>${e.src==='match'?`<a href="#match-${esc(e.mid)}">${esc(e.note)}</a>`:esc(e.note||'')}</td><td class="n" style="color:${num(e.amount)<0?'var(--red)':num(e.amount)>0?'var(--win)':'var(--mute)'}">${num(e.amount)>0?'+':''}${fmtK(e.amount)}</td><td>${e.src==='ledger'&&ed&&adminUI()?`<button class="btn sm" data-act="delLedger" data-id="${esc(e.id)}" aria-label="Remove entry">✕</button>`:''}</td></tr>`;
  const fwd=old.length?`<tr class="fwd"><td class="tiny mute" style="white-space:nowrap">${esc(fmtDate(cut.date))}</td><td><b>Brought forward</b><div class="tiny mute">${old.length} earlier entr${old.length===1?'y':'ies'} combined · <a href="#" data-act="ledgerToggle" data-id="${esc(id)}">${open?'Hide':'Show'} them</a></div></td><td class="n" style="color:${sum<0?'var(--red)':sum>0?'var(--win)':'var(--mute)'}"><b>${sum>0?'+':''}${fmtK(sum)}</b></td><td></td></tr>${open?old.map(e=>rowH(e,true)).join(''):''}`:'';
  const pbNote=pb?`<p class="note small" style="margin:0 0 10px"><b>Team building in progress</b> (${pb.amt>0?'+':''}${fmtK(pb.amt)}): ${esc(preBufDesc(pb))}. This will be added to the treasury log once you leave the team or after a minute of inactivity.</p>`:'';
  return `<div class="row between" style="margin-bottom:12px"><h2>${COIN}Treasury <span class="mute" style="font-weight:600">${fmtK(teamMoney(t).treasury)}</span></h2><div class="row">${ed&&led.length?`<button class="btn sm" data-act="consolidate" data-id="${esc(id)}">${cut?'Consolidate again':'Consolidate'}</button>`:''}${ed&&cut?`<button class="btn sm" data-act="unconsolidate" data-id="${esc(id)}">Undo</button>`:''}${adminUI()&&(led.length||pb||cut)?`<button class="btn sm dng" data-act="clearLedger" data-id="${esc(id)}">Clear treasury log</button>`:''}</div></div>
  ${pbNote}${led.length?`<div class="card glass" style="padding:6px 12px"><table class="ledger"><tbody>${recent.map(e=>rowH(e,false)).join('')}${fwd}</tbody></table></div>`:'<div class="empty">No treasury entries.</div>'}`;
}
function consolidateForm(id){
  const t=T(id);if(!t)return;
  openDlg('Consolidate the treasury log',`<p class="small">Combine every entry up to a date into one “Brought forward” line, to keep the log short. Nothing is deleted and the treasury total doesn't change. You can show the combined entries at any time, or undo this.</p><div class="fields">${fld('Combine entries up to and including','date',today(),'type="date" required')}</div>`,{submit:'Consolidate',handler:async g=>{
    const d=g('date');if(!/^\d{4}-\d{2}-\d{2}$/.test(d))bad('Pick a date.');
    await saveTeam(T(id),{ledgerCut:{date:d,at:Date.now()}});ledgerOpen.delete(id);toast('Treasury log consolidated.')}});
}
function clearLedgerForm(id){
  if(!isAdm())return;
  const t=T(id);if(!t)return;
  const d=derive(),curTr=teamMoney(t).treasury,pb=activePreBuf(t);
  const oldLed=[...S.data.ledger.values()].filter(e=>e.teamId===id);
  const skipMids=new Set(Array.isArray(t.ledgerSince?.mids)?t.ledgerSince.mids:[]);
  const winCnt=d.allPlayed.filter(m=>!skipMids.has(m.id)&&((m.home===id&&num(m.winH))||(m.away===id&&num(m.winA)))).length;
  const parts=[oldLed.length?`${oldLed.length} log entr${oldLed.length===1?'y':'ies'}`:'',winCnt?`${winCnt} match winning${winCnt===1?'':'s'} line${winCnt===1?'':'s'} (match reports are kept)`:'',pb?'the pending team-building buffer':''].filter(Boolean);
  openDlg('Clear treasury log',`<p class="small">Clear the treasury log for <b>${esc(t.name)}</b>? This permanently removes ${parts.length?parts.join(', '):'the log history'} and resets any consolidation.</p>
  ${curTr!==0?`<div class="full">${chk(`Keep current treasury balance (<b>${fmtK(curTr)}</b>) as a single clean entry`,'keep',true)}<p class="tiny mute" style="margin:2px 0 0">Uncheck to leave the log completely empty and set treasury to ${fmtK(0)}.</p></div>`:`<p class="small mute">Current treasury is already ${fmtK(0)}, so the log will be completely empty.</p>`}`,{submit:'Clear treasury log',danger:true,handler:async(g,fd)=>{
    if(!isAdm())return;
    clearTimeout(preTimers[id]);delete preTimers[id];
    await waitPreFlush(id);
    preResetting=true;
    try{
      const curT=T(id);if(!curT)return;
      const d1=derive(),now=Date.now(),d0=today(),bal=teamMoney(curT).treasury;
      const keep=curTr!==0&&fd.has('keep')&&bal!==0;
      const winMids=d1.allPlayed.filter(m=>(m.home===id&&num(m.winH))||(m.away===id&&num(m.winA))).map(m=>m.id);
      const delIds=[...S.data.ledger.values()].filter(e=>e.teamId===id).map(e=>e.id);
      if(keep){
        const lid=uid(),le={teamId:id,amount:bal,note:'Treasury balance',date:d0,at:now};
        await put('ledger',lid,le);S.data.ledger.set(lid,{...le,id:lid});
      }
      const o=strip(curT);delete o.preBuf;delete o.ledgerCut;
      if(winMids.length)o.ledgerSince={at:now,mids:winMids};else delete o.ledgerSince;
      o.updatedAt=now;
      await put('teams',id,o);S.data.teams.set(id,{...o,id});
      if(delIds.length)await deleteMany('ledger',delIds,'Clearing treasury log');
      ledgerOpen.delete(id);ver++;schedule();
      logEv(`${curT.name}: cleared treasury log (${keep?'kept '+fmtK(bal)+' balance':'reset to '+fmtK(0)})`,'#games-'+id);
      toast(keep?`Treasury log cleared (${fmtK(bal)} balance kept).`:'Treasury log cleared.');
    }finally{preResetting=false}
  }});
}
function teamTabs(id,tab){
  const n=roster(id).filter(pActive).length;
  const tabs=[['team','Overview'],['roster',`Roster <span class="cnt">${n}</span>`],['games','<span>Matches<span class="wide"> &amp; treasury</span></span>']];
  return `<nav class="ttabs" aria-label="Team sections">${tabs.map(([v,l])=>`<a href="#${v}-${esc(id)}"${v===tab?' aria-current="page"':''}>${l}</a>`).join('')}</nav>`;
}
const TROPHY=['#d4a017','#a8b0b8','#b8733a'];   // gold, silver, bronze
const trophySvg=(c,sz=34)=>`<svg class="trophy" viewBox="0 0 32 32" width="${sz}" height="${sz}" aria-hidden="true"><path d="M9 4h14v7a7 7 0 0 1-14 0z" fill="${c}"/><path d="M9 6H5v3a5 5 0 0 0 5 5M23 6h4v3a5 5 0 0 1-5 5" fill="none" stroke="${c}" stroke-width="2.2"/><path d="M14 18h4v5h-4z" fill="${c}"/><path d="M10 24h12v4H10z" fill="${c}"/><path d="M12.5 7.5v3.5a3.5 3.5 0 0 0 2 3.2" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round"/></svg>`;
const MOTTO_FONTS={
  script:     {n:'Classic Script',    sub:'Flowing tavern ink',          gf:''},
  blood:      {n:'Written in Blood',  sub:'Dripping crimson & splatters',gf:'Nosifer',blood:true},
  blackletter:{n:'Old World Gothic',  sub:'Medieval blackletter',        gf:'UnifrakturMaguntia'},
  imperial:   {n:'Imperial Carved',   sub:'Chiseled royal serif',        gf:'Cinzel+Decorative:wght@700'},
  elven:      {n:'Elven Quill',       sub:'Graceful calligraphy',        gf:'Great+Vibes'},
  dwarven:    {n:'Dwarven Runic',     sub:'Ancient stone uncial',        gf:'Uncial+Antiqua'},
  orcish:     {n:'Orcish Warcry',     sub:'Spiky brutal warpaint',       gf:'Metal+Mania'},
  undead:     {n:'Crypt Horror',      sub:'Graveyard chills',            gf:'Creepster'},
  plague:     {n:'Plague-Gnawed',     sub:'Corroded Nurgle rot',         gf:'Eater'},
  chronicle:  {n:'Tavern Chronicle',  sub:'Inked Old World lore',        gf:'MedievalSharp'},
  pirata:     {n:'Woodcut Banner',    sub:'Bold dark woodcut',           gf:'Pirata+One'},
  arcane:     {n:'Arcane Tome',       sub:'Wizardly grimoire',           gf:'Eagle+Lake'},
  goblin:     {n:'Goblin Scrawl',     sub:'Crooked & mischievous',       gf:'Irish+Grover'},
  stadium:    {n:'Stadium Woodblock', sub:'Arena poster print',          gf:'Rye'}
};
const MOTTO_FONT_KEYS=Object.keys(MOTTO_FONTS);
const mottoFontKey=k=>MOTTO_FONTS[k]?k:'script';
const _mfLoaded=new Set(['script']);
function loadMottoFonts(keys){
  const list=[...new Set((keys||[]).filter(k=>MOTTO_FONTS[k]?.gf&&!_mfLoaded.has(k)))];
  if(!list.length)return;
  for(const k of list)_mfLoaded.add(k);
  const lk=document.createElement('link');
  lk.rel='stylesheet';lk.href='https://fonts.googleapis.com/css2?'+list.map(k=>'family='+MOTTO_FONTS[k].gf).join('&')+'&display=swap';
  document.head.appendChild(lk);
}
function mottoBox(k,o,can){   // k 'team' or 'player'; o the team or player; can: the viewer may edit it
  const m=String(o.motto||'').trim(),fk=mottoFontKey(o.mottoFont);
  if(m)loadMottoFonts([fk]);
  const q=m?`<p class="mq mf-${fk}">“${esc(m)}”</p>`:'';
  if(!can)return m?`<div class="motto">${q}</div>`:'';
  const hint=!m&&o.mottoHint!==false;
  return `<div class="motto"><button type="button" class="mbtn" data-act="motto" data-k="${k}" data-id="${esc(o.id)}" title="${m?'Change the motto or font':'Set up a motto'}" aria-label="${m?'Change the motto or font':'Set up a motto'}">${q||(hint?'<span class="mhint">Set up a motto here</span>':'')}</button>${hint?`<button type="button" class="mx" data-act="mottoHint" data-k="${k}" data-id="${esc(o.id)}" title="Hide this text (you can still click here to set a motto)" aria-label="Hide the motto hint">✕</button>`:''}</div>`;
}
function mottoForm(k,id){
  const cn=k==='team'?'teams':'players',o=k==='team'?T(id):P(id);if(!o)return;
  loadMottoFonts(MOTTO_FONT_KEYS);
  const curF=mottoFontKey(o.mottoFont),tm=k==='team'?o:T(o.teamId),pri=col(tm?.c1,'#b88a30'),sec=col(tm?.c2,'#ffffff'),bg=teamBannerBg(tm),ph=k==='team'?'Blood for the Blood Bowl!':'Nobody passes me twice.';
  openDlg(k==='team'?'Team motto':'Player motto',`<div class="fields"><label class="f full">Motto<input name="motto" value="${esc(o.motto||'')}" maxlength="120" placeholder="e.g. ${ph}"></label>
  <p class="tiny mute full" style="margin:-4px 0 0">Shown on the banner. Leave blank to clear.</p>
  <div class="full"><div class="mfprev${bg?' has-bpic':''}" style="--pri:${pri};--sec:${sec}">${bg||teamBannerWm(tm)}<p class="mq mf-${curF}" id="mfPrev"></p></div></div>
  <div class="full"><div style="font-size:14px;font-weight:600;margin-bottom:6px">Motto font</div><div class="mfgrid" role="radiogroup" aria-label="Motto font">${MOTTO_FONT_KEYS.map(fk=>{const f=MOTTO_FONTS[fk];return `<label class="mfopt${f.blood?' is-blood':''}"><input type="radio" name="mottoFont" value="${fk}"${fk===curF?' checked':''}><span><b class="mfsamp mf-${fk}">${esc(f.n)}</b><i>${esc(f.sub)}</i></span></label>`}).join('')}</div></div>
  <div class="full">${chk('While there is no motto, show “Set up a motto here” on the banner','hint',o.mottoHint!==false)}</div></div>`,{handler:async(g,fd)=>{
    const cur=k==='team'?T(id):P(id);if(!cur)bad('This '+k+' no longer exists.');
    const m=g('motto').replace(/\s+/g,' ').trim().replace(/^["“”']+|["“”']+$/g,'').trim(),fk=mottoFontKey(g('mottoFont')),prev=snap(cur),o2={...strip(cur),mottoHint:fd.has('hint'),updatedAt:Date.now()};
    if(m)o2.motto=m;else delete o2.motto;
    if(fk!=='script')o2.mottoFont=fk;else delete o2.mottoFont;
    await put(cn,id,o2);const nm=cur.name||'Unnamed',what=m?`${nm}: motto set to “${m}”`:`${nm}: motto removed`;logEv(what,k==='team'?'#team-'+id:'#player-'+id);
    undoToast(m?'Motto saved.':String(cur.motto||'').trim()?'Motto removed.':'Saved.',[[cn,id,prev]],what)}});
  const updPrev=()=>{const pv=$('#mfPrev');if(!pv)return;const raw=dform.motto.value.replace(/\s+/g,' ').trim().replace(/^["“”']+|["“”']+$/g,'').trim(),fk=mottoFontKey(dform.querySelector('input[name="mottoFont"]:checked')?.value);
    pv.className='mq mf-'+fk+(raw?'':' empty-p');pv.textContent=`“${raw||ph}”`};
  dform.motto.addEventListener('input',updPrev);
  for(const r of dform.querySelectorAll('input[name="mottoFont"]'))r.addEventListener('change',updPrev);
  updPrev();hydratePics();
}
async function mottoHintOff(k,id){
  const col=k==='team'?'teams':'players',cur=k==='team'?T(id):P(id);if(!cur)return;
  await put(col,id,{...strip(cur),mottoHint:false,updatedAt:Date.now()});toast('Hidden. You can still click that space on the banner to set a motto.');
}
function rankBadge(n){   // the team's place in the league table, at the right of the team title; a trophy for the top three
  const t=n<=3?TROPHY[n-1]:'';
  return `<div class="thrank${t?' medal':''}"${t?` style="--medal:${t}"`:''} title="${ord(n)} in the league table">${t?trophySvg(t,44):''}<div><b>${ord(n)}</b><span>in the league</span></div></div>`;
}
function teamBannerPos(t){
  const legY=t?.bannerPos==='top'?0:t?.bannerPos==='bottom'?100:50;
  const x=t?.bannerX!=null&&isFinite(Number(t.bannerX))?Math.max(0,Math.min(100,Math.round(Number(t.bannerX)))):50;
  const y=t?.bannerY!=null&&isFinite(Number(t.bannerY))?Math.max(0,Math.min(100,Math.round(Number(t.bannerY)))):legY;
  const z=t?.bannerZoom!=null&&isFinite(Number(t.bannerZoom))?Math.max(100,Math.min(200,Math.round(Number(t.bannerZoom)))):100;
  return {x,y,z};
}
function teamPhotosForm(id){
  const t=T(id);if(!t)return;
  const orig=[...(Array.isArray(t.photos)?t.photos:[])];
  const items=orig.map(pid=>({k:'id:'+pid,pid,data:null}));
  let ban=t.bannerPic&&orig.includes(t.bannerPic)?'id:'+t.bannerPic:'';
  const bp0=teamBannerPos(t);
  let bx=bp0.x,by=bp0.y,bz=bp0.z;
  let busy=false,seq=0;
  const raceLbl=TEAMS[t.raceKey]?`${raceEmblem(t.raceKey,16)}${esc(TEAMS[t.raceKey].n)}`:esc(t.race||'');
  openDlg('Team photos & banner background',`<p class="small">Upload up to ${MAXPICS} photos of your painted miniatures or team. You can also place any photo behind your team's banner, drag to align it, and toggle it off at any time.</p>
  <div class="row" style="margin-bottom:8px"><label class="btn sm pri">${ICO.camera}Upload photos<input type="file" accept="image/*" multiple id="tpFiles" hidden></label><span class="tiny mute" id="tpCnt"></span></div>
  <div id="tpGrid" class="tpgrid"></div>
  <div class="tpban" id="tpBanOpts" hidden>
    <div class="tpban-head"><b>Banner photo alignment</b><div class="tpban-presets"><button type="button" class="btn sm" data-bp="top">Top</button><button type="button" class="btn sm" data-bp="center">Center</button><button type="button" class="btn sm" data-bp="bottom">Bottom</button><button type="button" class="btn sm ghost" data-bp="reset">Reset</button></div></div>
    <div id="tpBanPrev" class="teamhead has-bpic tpban-prev" tabindex="0" role="application" aria-label="Drag to align banner photo, or use arrow keys" style="--pri:${col(t.c1,'#555555')};--sec:${col(t.c2,'#ffffff')}">
      <div class="thbg" id="tpBanBg" aria-hidden="true"></div>
      <div class="tpban-grid" aria-hidden="true"></div>
      <span class="tpban-hint">Drag to align</span>
      ${crest(t,52)}
      <div class="tpban-meta">${raceLbl?`<span class="racelink">${raceLbl}</span>`:''}<div class="tpban-nm">${esc(t.name)}</div>${t.coach?`<div class="sub">Coach ${esc(t.coach)}</div>`:''}</div>
    </div>
    <div class="tpban-ctrls">
      <label class="tpban-sl"><span>Horizontal <b id="tpBxVal">${bx}%</b></span><input type="range" id="tpBx" name="bannerX" min="0" max="100" step="1" value="${bx}"></label>
      <label class="tpban-sl"><span>Vertical <b id="tpByVal">${by}%</b></span><input type="range" id="tpBy" name="bannerY" min="0" max="100" step="1" value="${by}"></label>
      <label class="tpban-sl"><span>Zoom <b id="tpBzVal">${bz}%</b></span><input type="range" id="tpBz" name="bannerZoom" min="100" max="200" step="1" value="${bz}"></label>
    </div>
    <p class="tiny mute" style="margin:6px 0 0">Drag the preview (or use the sliders / arrow keys) to frame your photo. Zoom in slightly if you want more room to shift left or right.</p>
  </div>`,{submit:'Save photos',wide:true,handler:async()=>{
    if(busy)bad('Wait for the photos to finish preparing.');
    const cur=T(id);if(!cur)bad('This team no longer exists.');
    const idMap=new Map(),photos=[];
    for(const it of items){
      if(it.pid){photos.push(it.pid);idMap.set(it.k,it.pid)}
      else{const pid=uid();await put('pics',pid,{data:it.data,by:S.me.id,team:id,at:Date.now()});picCache.set(pid,it.data);photos.push(pid);idMap.set(it.k,pid)}
    }
    const finalBan=ban&&idMap.has(ban)?idMap.get(ban):'';
    const finalX=Math.max(0,Math.min(100,Math.round(bx))),finalY=Math.max(0,Math.min(100,Math.round(by))),finalZ=Math.max(100,Math.min(200,Math.round(bz)));
    const finalPos=finalY<=20?'top':finalY>=80?'bottom':'center';
    await saveTeam(cur,{photos,bannerPic:finalBan,bannerPos:finalPos,bannerX:finalX,bannerY:finalY,bannerZoom:finalZ});
    for(const pid of orig)if(!photos.includes(pid))del('pics',pid).catch(()=>{});
    logEv(`${cur.name}: updated team photos${finalBan?' (banner background set)':''}`,'#team-'+id);
    toast(finalBan?'Team photos and banner background saved.':'Team photos saved.');
  }});
  const syncBan=()=>{
    const bg=$('#tpBanBg');if(!bg)return;
    bg.style.setProperty('--bx',bx+'%');
    bg.style.setProperty('--by',by+'%');
    bg.style.setProperty('--bz',(bz/100).toFixed(2));
    const ix=$('#tpBx'),iy=$('#tpBy'),iz=$('#tpBz');
    if(ix)ix.value=String(bx);if(iy)iy.value=String(by);if(iz)iz.value=String(bz);
    const vx=$('#tpBxVal'),vy=$('#tpByVal'),vz=$('#tpBzVal');
    if(vx)vx.textContent=bx+'%';if(vy)vy.textContent=by+'%';if(vz)vz.textContent=bz+'%';
  };
  let lastBanKey='';
  const draw=()=>{
    const g=$('#tpGrid'),cnt=$('#tpCnt'),opt=$('#tpBanOpts'),bg=$('#tpBanBg'),pr=$('#tpBanPrev');if(!g)return;
    cnt.textContent=`${items.length} of ${MAXPICS} photos`;
    if(opt)opt.hidden=!ban;
    if(pr)pr.classList.toggle('has-bpic',!!ban);
    if(ban&&bg){
      const curIt=items.find(x=>x.k===ban);
      if(curIt&&lastBanKey!==ban){
        bg.innerHTML=curIt.pid?picImg(curIt.pid,'thbg-img'):`<img class="thbg-img" src="${curIt.data}" alt="">`;
        lastBanKey=ban;
      }
      syncBan();
    }else{if(bg)bg.innerHTML='';lastBanKey=''}
    if(!items.length){g.innerHTML='<p class="small mute" style="grid-column:1/-1;margin:6px 0">No photos yet. Press “Upload photos” to add your miniatures.</p>';return}
    g.innerHTML=items.map((it,i)=>{const isBan=ban===it.k;const im=it.pid?picImg(it.pid,''):`<img src="${it.data}" alt="Team photo">`;
      return `<div class="tp-card${isBan?' is-ban':''}"><div class="tp-img">${im}<button type="button" class="tp-del" data-del="${i}" aria-label="Remove photo">✕</button></div><div class="tp-foot"><button type="button" class="btn sm${isBan?' pri':''}" data-ban="${esc(it.k)}">${isBan?'✓ On team banner':'Use on banner'}</button></div></div>`}).join('');
    hydratePics();
  };
  $('#tpGrid').addEventListener('click',e=>{
    const d=e.target.closest('[data-del]');
    if(d){const i=int0(d.dataset.del),rm=items.splice(i,1)[0];if(rm&&ban===rm.k)ban='';draw();return}
    const b=e.target.closest('[data-ban]');
    if(b){ban=ban===b.dataset.ban?'':b.dataset.ban;draw()}
  });
  $('#tpBanOpts').addEventListener('click',e=>{
    const p=e.target.closest('[data-bp]');if(!p)return;
    const k=p.dataset.bp;
    if(k==='top'){by=0}else if(k==='center'){bx=50;by=50}else if(k==='bottom'){by=100}else if(k==='reset'){bx=50;by=50;bz=100}
    syncBan();
  });
  $('#tpBx').addEventListener('input',e=>{bx=Math.max(0,Math.min(100,int0(e.target.value)));syncBan()});
  $('#tpBy').addEventListener('input',e=>{by=Math.max(0,Math.min(100,int0(e.target.value)));syncBan()});
  $('#tpBz').addEventListener('input',e=>{bz=Math.max(100,Math.min(200,int0(e.target.value)));syncBan()});
  const prev=$('#tpBanPrev');
  let drag=null;
  prev.addEventListener('pointerdown',e=>{
    if(e.button>0)return;
    e.preventDefault();prev.focus({preventScroll:true});
    prev.setPointerCapture?.(e.pointerId);
    const r=prev.getBoundingClientRect();
    drag={pid:e.pointerId,x0:e.clientX,y0:e.clientY,bx0:bx,by0:by,w:Math.max(120,r.width),h:Math.max(80,r.height)};
    prev.classList.add('dragging');
  });
  prev.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.pid)return;
    const dx=e.clientX-drag.x0,dy=e.clientY-drag.y0;
    bx=Math.max(0,Math.min(100,Math.round(drag.bx0-(dx/drag.w)*100)));
    by=Math.max(0,Math.min(100,Math.round(drag.by0-(dy/drag.h)*100)));
    syncBan();
  });
  const endDrag=e=>{if(!drag||e.pointerId!==drag.pid)return;drag=null;prev.classList.remove('dragging')};
  prev.addEventListener('pointerup',endDrag);
  prev.addEventListener('pointercancel',endDrag);
  prev.addEventListener('keydown',e=>{
    const step=e.shiftKey?1:5;
    if(e.key==='ArrowLeft'){e.preventDefault();bx=Math.max(0,bx-step);syncBan()}
    else if(e.key==='ArrowRight'){e.preventDefault();bx=Math.min(100,bx+step);syncBan()}
    else if(e.key==='ArrowUp'){e.preventDefault();by=Math.max(0,by-step);syncBan()}
    else if(e.key==='ArrowDown'){e.preventDefault();by=Math.min(100,by+step);syncBan()}
    else if(e.key==='+'||e.key==='='){e.preventDefault();bz=Math.min(200,bz+step);syncBan()}
    else if(e.key==='-'){e.preventDefault();bz=Math.max(100,bz-step);syncBan()}
  });
  $('#tpFiles').addEventListener('change',async e=>{
    const files=[...(e.target.files||[])];e.target.value='';if(!files.length)return;
    busy=true;dmsg('<p class="small">Preparing photos…</p>');
    const tmp=[];const errs=await addPhotos(files,tmp);
    for(const data of tmp){if(items.length>=MAXPICS){errs.push(`Up to ${MAXPICS} pictures.`);break}items.push({k:'new:'+(++seq),pid:null,data})}
    busy=false;dmsg(errs.length?`<p class="err">${[...new Set(errs)].map(esc).join(' ')}</p>`:'');draw();
  });
  draw();
}
function playerPhotoForm(id){
  const p=P(id);if(!p)return;
  let curPic=p.pic||'',newData=null,removed=false,busy=false;
  openDlg('Player photo',`<p class="small">Upload a portrait or miniature photo for <b>${esc(p.name||'this player')}</b>. It appears on their player banner.</p>
  <div class="row" style="margin-bottom:10px"><label class="btn sm pri">${ICO.camera}${curPic?'Replace photo':'Upload photo'}<input type="file" accept="image/*" id="ppFile" hidden></label><button type="button" class="btn sm dng" id="ppRem"${curPic?'':' hidden'}>Remove photo</button></div>
  <div id="ppPrev"></div>`,{submit:'Save photo',handler:async()=>{
    if(busy)bad('Wait for the photo to finish preparing.');
    const cur=P(id);if(!cur)bad('This player no longer exists.');
    const oldPid=cur.pic||'';
    if(newData){
      const pid=uid();await put('pics',pid,{data:newData,by:S.me.id,player:id,at:Date.now()});picCache.set(pid,newData);
      await put('players',id,{...strip(cur),pic:pid,updatedAt:Date.now()});
      if(oldPid&&oldPid!==pid)del('pics',oldPid).catch(()=>{});
      logEv(`${cur.name||'Player'}: updated portrait photo`,'#player-'+id);toast('Player photo saved.');
    }else if(removed&&oldPid){
      const o={...strip(cur),updatedAt:Date.now()};delete o.pic;
      await put('players',id,o);del('pics',oldPid).catch(()=>{});
      logEv(`${cur.name||'Player'}: removed portrait photo`,'#player-'+id);toast('Player photo removed.');
    }else toast('No changes.');
  }});
  const draw=()=>{
    const el=$('#ppPrev'),rb=$('#ppRem');if(!el)return;
    const has=!!(newData||(curPic&&!removed));
    if(rb)rb.hidden=!has;
    el.innerHTML=newData?`<img class="lbimg" style="max-height:260px" src="${newData}" alt="Player photo preview">`:has?`<div style="max-width:260px">${picImg(curPic,'lbimg')}</div>`:'<p class="small mute">No player photo set.</p>';
    hydratePics();
  };
  $('#ppRem').addEventListener('click',()=>{newData=null;removed=true;draw()});
  $('#ppFile').addEventListener('change',async e=>{
    const f=e.target.files?.[0];e.target.value='';if(!f)return;
    busy=true;dmsg('<p class="small">Preparing photo…</p>');
    try{newData=await photoData(f);removed=false;dmsg('')}catch(err){dmsg(`<p class="err">${esc(err.message)}</p>`)}
    busy=false;draw();
  });
  draw();
}
function vTeam(id,tab='team'){
  const t=T(id);if(!t)return `<div class="empty">This team doesn't exist (it may have been deleted). <a class="btn sm" href="#teams">Back to teams</a></div>`;
  const d=derive(),c=d.c,x=d.ts[id],$m=teamMoney(t),all=roster(id);
  const act=all.filter(pActive),gone=all.filter(p=>!pActive(p));
  const msAll=d.allMs.filter(m=>m.home===id||m.away===id);
  const msUp=msAll.filter(m=>m.status!=='played').sort((a,b)=>((b.live&&b.live.on)?1:0)-((a.live&&a.live.on)?1:0)||cmpM(a,b));
  const msPast=msAll.filter(m=>m.status==='played').sort(cmpPlayedDesc);
  const skipMids=new Set(Array.isArray(t.ledgerSince?.mids)?t.ledgerSince.mids:[]);
  const led=[...S.data.ledger.values()].filter(e=>e.teamId===id).map(e=>({...e,src:'ledger'}));
  for(const m of d.allPlayed){if(skipMids.has(m.id))continue;if(m.home===id&&num(m.winH))led.push({id:'w'+m.id,amount:num(m.winH),note:'Winnings vs '+tname(m.away),date:m.date,at:pAt(m),src:'match',mid:m.id});if(m.away===id&&num(m.winA))led.push({id:'w'+m.id,amount:num(m.winA),note:'Winnings vs '+tname(m.home),date:m.date,at:pAt(m),src:'match',mid:m.id})}
  led.sort((a,b)=>(b.date||'').localeCompare(a.date||'')||num(b.at)-num(a.at));
  const pos=d.table.findIndex(r=>r.id===id);
  const pics=Array.isArray(t.photos)?t.photos:[];
  const bpic=t.bannerPic&&(!pics.length||pics.includes(t.bannerPic))?t.bannerPic:'',bp=teamBannerPos(t);
  const top=`${backBtn('#teams','Teams')}
  <div class="teamhead th${bpic?' has-bpic':''}" style="--pri:${col(t.c1,'#555555')};--sec:${col(t.c2,'#ffffff')}">${bpic?`<div class="thbg" aria-hidden="true" style="--bx:${bp.x}%;--by:${bp.y}%;--bz:${(bp.z/100).toFixed(2)}">${picImg(bpic,'thbg-img')}</div>`:teamBannerWm(t)}${canTeam(id)?`<button type="button" class="crestbtn" data-act="logo" data-id="${esc(id)}" title="Change the team logo" aria-label="Change the team logo">${crest(t,64)}<span>Edit</span></button>`:crest(t,64)}<div class="thmain">${TEAMS[t.raceKey]?`<a class="racelink" href="#race-${esc(t.raceKey)}" aria-label="About the ${esc(TEAMS[t.raceKey].n)} race: background and positions">${raceEmblem(t.raceKey,18)}${esc(TEAMS[t.raceKey].n)}<span aria-hidden="true">›</span></a>`:`<span class="racelink">${esc(t.race||'Race not set')}</span>`}${t.brutes?'<span class="tag">Brawlin’ Brutes</span>':''}${!started()&&t.locked?`<span class="tag">${ICO.lock} Locked for friendlies</span>`:''}<h1 style="margin:8px 0 4px">${esc(t.name)}${teamReady(t)?teamReadyMark():''}</h1><div class="sub">${t.coach?'Coach '+esc(t.coach)+' · ':''}${x.w}-${x.d}-${x.l} (W-D-L)${t.retired?' · Retired':''}</div>${x.form.length?`<div class="thform"><span class="tiny mute">League form</span>${formChips(x.form)}<b class="st${streakOf(x.form).r}">${esc(streakText(streakOf(x.form)))}</b></div>`:''}</div>${mottoBox('team',t,canTeam(id))}${pos>=0&&x.p>0?rankBadge(pos+1):''}</div>
  <div class="tbar">${canTeam(id)?`<div class="tbar-pri"><button class="btn pri" data-act="addPlayer" data-id="${esc(id)}">${ICO.userPlus}Hire player</button>${adminUI()?`<button class="btn" data-act="addLedger" data-id="${esc(id)}">${COIN}Treasury entry</button>`:''}</div>`:''}<div class="tbar-sec">${canTeam(id)?`<button class="btn sm" data-act="editTeam" data-id="${esc(id)}">${ICO.edit}Edit team</button><button class="btn sm" data-act="logo" data-id="${esc(id)}">${ICO.palette}Logo</button><button class="btn sm" data-act="teamPhotos" data-id="${esc(id)}">${ICO.camera}Photos${pics.length?` (${pics.length})`:''}</button>${!started()&&!t.retired&&!t.locked?`<button class="btn sm" data-act="lockTeam" data-id="${esc(id)}" title="Lock team early for pre-season friendlies">${ICO.lock}Lock team</button>`:''}${!started()&&t.locked&&adminUI()?`<button class="btn sm" data-act="unlockTeam" data-id="${esc(id)}" title="Return team to team building">${ICO.lock}Unlock team</button>`:''}<span class="tbar-sep" aria-hidden="true"></span>`:''}${calBtn(id,'Calendar','btn sm')}<a class="btn sm" href="#teamblock-${esc(id)}">${ICO.table}Stat block</a><button class="btn sm" data-act="teamPrint" data-id="${esc(id)}" title="Download printable roster PDF">${ICO.printer}Roster PDF</button><button class="btn sm" data-act="copyRoster" data-id="${esc(id)}" title="Copy roster as plain text">${ICO.copy}Copy text</button>${!t.retired&&TEAMS[t.raceKey]?`<button class="btn sm" data-act="redraftCalc" data-id="${esc(id)}" title="Plan next-season redraft budget">${COIN}Redraft planner</button>`:''}${adminUI()?`<span class="tbar-sep" aria-hidden="true"></span><button class="btn sm dng" data-act="resetTeam" data-id="${esc(id)}" title="Reset team to a fresh starting roster (keeps name, logo, motto &amp; notes; purges players, matches &amp; treasury)">${ICO.reroll}Reset</button><button class="btn sm dng" data-act="delTeam" data-id="${esc(id)}">${ICO.trash}Delete</button>`:''}</div></div>
  ${teamTabs(id,tab)}`;
  if(tab==='roster')return top+vRoster(id,act,gone);
  if(tab==='games'){
    const oppDone=new Set();
    for(const m of d.ms){if(kindOf(m)!=='league')continue;if(m.home===id)oppDone.add(m.away);else if(m.away===id)oppDone.add(m.home)}
    const myDiv=(t.division||'').trim();
    const unsched=d.view||t.retired?[]:[...S.data.teams.values()].filter(o=>o.id!==id&&!o.retired&&(!myDiv||(o.division||'').trim()===myDiv)&&!oppDone.has(o.id)).sort((a,b)=>String(a.name).localeCompare(String(b.name)));
    const mHtml=!msAll.length?'<h2 style="margin-bottom:12px">Matches</h2><div class="empty">No matches yet.</div>':`${msUp.length?`<h2 style="margin-bottom:8px">Coming up <span class="mute small" style="font-weight:600">${msUp.length}</span></h2><div class="round"${roundMk(msUp)}>${msUp.map(fxRow).join('')}</div>`:''}${msPast.length?`<h2 style="margin:${msUp.length?'16px':'0'} 0 8px">${msUp.length?'Results':'Matches'} <span class="mute small" style="font-weight:600">${msPast.length}</span></h2><div class="round"${roundMk(msPast)}>${msPast.map(fxRow).join('')}</div>`:''}`;
    const unHtml=unsched.length?`<div class="card flat" style="margin-top:14px;padding:12px 14px"><h4 style="margin:0">League opponents not yet scheduled <span class="mute small" style="font-weight:600">${unsched.length}</span></h4><div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px">${unsched.map(o=>{const oc=teamMoney(o).ctv,diff=oc-$m.ctv;return `<a class="pill opp" href="#team-${esc(o.id)}" title="CTV ${fmtK(oc)} (${diff===0?'even CTV':(diff>0?'+':'')+fmtK(diff)+' vs yours'})">${crest(o,16)} ${esc(o.name)}</a>`}).join('')}</div></div>`:'';
    return top+`<div class="grid g2 sec"><section>${mHtml}${unHtml}</section>
    <section>${ledgerBox(t,led)}<p class="tiny mute">Match winnings are added automatically from match reports.${adminUI()?' Add manual adjustments with “Treasury entry”.':''}</p></section></div>`;
  }
  const gal=pics.length?`<section class="sec card sheet tgal-card"><div class="row between"><h3>${hico('camera',`Team gallery <span class="mute small" style="font-weight:600">${pics.length}</span>`)}</h3>${canTeam(id)?`<button class="btn sm" data-act="teamPhotos" data-id="${esc(id)}">Manage photos</button>`:''}</div><div class="tgal">${pics.map(pid=>`<button type="button" class="tgal-it" data-act="picView" data-id="${esc(pid)}" aria-label="Show team photo larger">${picImg(pid,'')}${pid===bpic?'<span class="tgal-b">Banner</span>':''}</button>`).join('')}</div></section>`:'';
  const tvOpen=tvBreakOpen.has('team:'+id);
  const tvTile=`<button type="button" class="tile tv-btn${tvOpen?' open':''}" data-act="tvToggle" data-id="team:${esc(id)}" aria-expanded="${tvOpen}" aria-controls="tvbd-${esc(id)}"><span class="tico" data-ico="scales">${ICO.scales}</span><div class="v">${fmtK($m.ctv)}</div><div class="k">Current team value</div></button>`;
  const tvRows=[
    ['Players (base)',fmtK($m.playersBase)],
    ...($m.playersAdv?[['Advancements','+'+fmtK($m.playersAdv)]]:[]),
    ['Re-rolls'+`${int0(t.rerolls)?` (×${int0(t.rerolls)})`:''}`,fmtK($m.rerolls)],
    ['Sideline staff',fmtK($m.sideline)],
    ...($m.lowCostVal?[[`Low Cost Linemen (${$m.lowCostCount})`,'−'+fmtK($m.lowCostVal),'neg']]:[]),
    ...($m.mngVal?[[`Misses next game (${$m.mngCount})`,'−'+fmtK($m.mngVal),'neg']]:[]),
    ['Current team value (CTV)',fmtK($m.ctv),'tot'],
    ...(($m.mngVal||$m.lowCostVal)?[['Full team value (TV)',fmtK($m.tv),'sub']]:[]),
    ...($m.indVal?[['Next-game inducements (not in CTV)',fmtK($m.indVal),'sub']]:[]),
  ];
  const tvBreak=tvOpen?`<div class="tvbd card" id="tvbd-${esc(id)}" role="region" aria-label="Team value breakdown"><div class="tvbd-grid">${tvRows.map(([k,v,cls])=>`<span class="tvbd-k${cls?' '+cls:''}">${esc(k)}</span><span class="tvbd-v${cls?' '+cls:''}">${esc(v)}</span>`).join('')}</div></div>`:'';
  return top+`<div class="hero ticker sec">${tvTile}<div class="tile"><span class="tico" data-ico="coin">${COIN}</span><div class="v" ${$m.treasury<0?'style="color:var(--red)"':''}>${fmtK($m.treasury)}</div><div class="k">Treasury</div></div>${tileHtml(`${$m.count}<span class="mute" style="font-size:.6em">/${c.rosterMax}</span>`,'Players available or injured','helmet')}${tileHtml(int0(t.fans)||1,'Dedicated fans','crowd')}</div>${tvBreak}
  ${!started()&&(canTeam(id)||adminUI())?checklistCard(t):''}${emDueCard(id)}${resignCard(t)}
  <section class="sec card sheet"><div class="row between" style="margin-bottom:12px"><h2>${hico('helmet',`Roster <span class="mute" style="font-weight:600">${act.length}/${c.rosterMax}</span>`)}</h2><a class="btn sm" href="#roster-${esc(id)}">Player cards &amp; more →</a></div>${captainBar(t,act)}${teamIdentityHtml(id)}${rosterTable(act,id,true)}${act.length?`<p class="tiny mute" style="margin:6px 0 0">${SK_LEGEND_APP}</p>`:''}</section>
  <div class="grid g2 sec">${staffCard(t)}${indCard(t)}</div>
  ${gal}
  <p class="small mute">Staff and re-rolls add ${fmtK($m.staff)} to current team value; players missing the next game are left out.${t.ownerId?` Managed by ${esc(mName(t.ownerId))}.`:''}${t.division?` Division: ${esc(t.division)}.`:''}</p>
  ${t.notes?`<div class="sec card"><h3>Notes</h3><p class="pre">${esc(t.notes)}</p></div>`:''}`;
}
const paidFor=p=>p.paid!=null?num(p.paid):num(p.cost);
const pUsed=id=>[...S.data.matches.values()].some(m=>(m.stats||{})[id]||(m.injuries||[]).some(j=>j.pid===id));
const fireBusy=new Set();
/* After team building, firing may not take the players ready for the next game below 11 (hire first, then fire).
   A team that is already below 11 may still fire. */
const nextGameReady=p=>pActive(p)&&!p.journeyman&&!pst(p.id).mng;
const canLeave=p=>!nextGameReady(p)||roster(p.teamId).filter(nextGameReady).length!==11;
const leaveWhy=nm=>`${nm} can't be fired: the team would have fewer than 11 players for its next game. Hire a replacement first.`;
async function firePlayer(id){
  const p=P(id);if(!p||!pActive(p)||fireBusy.has(id))return;
  const pre0=!teamLocked(T(p.teamId)),back0=pre0?paidFor(p):0,used0=pUsed(id),nm=p.name||'this player';
  if(!pre0&&!isAdm()&&!canLeave(p))return toast(leaveWhy(nm));
  const txt=pre0?`Fire ${nm}? The league hasn't started yet, so ${back0?'the hire price of '+fmtK(back0)+' goes back to the treasury':'nothing was paid, so nothing goes back'}${used0?' and the player is marked Released.':' and the player is taken off the roster.'}`
    :`Fire ${nm}? ${started()?'The league has started':'This team is locked in'}, so no money comes back. The player is marked Released and stays in the records.`;
  const ok=await confirmDlg('Fire '+nm,txt,'Fire');closeDlg();if(!ok)return;
  if(fireBusy.has(id))return;fireBusy.add(id);
  try{
    const cur=P(id);if(!cur||!pActive(cur))return;
    const pre=!teamLocked(T(cur.teamId)),back=pre?paidFor(cur):0,used=pUsed(id);
    if(back)await waitPreFlush(cur.teamId);
    const cur2=P(id);if(!cur2||!pActive(cur2))return;
    const tm=T(cur2.teamId),wasCap=tm?.captainId===id;
    const prev=snap(cur2),prevT=(back||wasCap)?snap(tm):null;
    if(pre&&!used){await del('players',id);S.data.players.delete(id);ver++}
    else{const po={...strip(cur2),status:'released',...(back?{refunded:back}:{}),updatedAt:Date.now()};await put('players',id,po);S.data.players.set(id,{...po,id});ver++}
    if(wasCap&&tm){const to={...strip(T(cur2.teamId)),captainId:'',updatedAt:Date.now()};await put('teams',cur2.teamId,to);S.data.teams.set(cur2.teamId,{...to,id:cur2.teamId});ver++}
    if(back)await recordPreBuf(cur2.teamId,{kind:'pl',pid:id,amt:back,name:nm,pos:cur2.pos||''});
    const what=`${tname(cur2.teamId)}: fired ${nm}${back?' ('+fmtK(back)+' back)':''}`;logEv(what,'#team-'+cur2.teamId);
    location.hash='#team-'+cur2.teamId;undoToast(`${nm} fired.${back?' '+fmtK(back)+' back in the treasury.':''}`,[['players',id,prev],...((back||wasCap)&&prevT?[['teams',cur2.teamId,prevT]]:[])],what,back?cur2.teamId:null);
  }catch(e){fail(e)}finally{fireBusy.delete(id)}
}
function careerForm(id){
  if(!isAdm())return;
  const p=P(id);if(!p)return;const c=cfg(),brute=!!T(p.teamId)?.brutes;
  openDlg('Add career event',`<p class="small">For things that happened outside a match report on this site (for example a game played before the site, or a missed entry). SPP are added using the league's settings.</p><div class="fields">
  ${sel('Event','k',STATKEYS.map(k=>[k,`${EVN[k]} (${sppOf(c,k,brute)} SPP)`]),'td','full')}${fld('How many','n',1,'type="number" min="1" max="20" inputmode="numeric"')}${fld('Date','date',today(),'type="date"')}
  ${fld('Note (optional)','note','','maxlength="200" placeholder="e.g. Round 2 vs Blues"','full')}</div><p class="small" id="evSpp" style="margin:8px 0 0"></p>`,{submit:'Add',handler:async g=>{
    const k=g('k'),n=Math.min(20,Math.max(1,int0(g('n'))));if(!STATKEYS.includes(k))bad('Pick an event.');
    const cur=P(id);if(!cur)bad('This player was deleted.');
    const prev=snap(cur);await put('players',id,{...strip(cur),ev:[...(Array.isArray(cur.ev)?cur.ev:[]),{k,n,date:isDate(g('date'))?g('date'):today(),note:g('note'),at:Date.now()}],updatedAt:Date.now()});
    const what=`${p.name}: ${n} × ${EVN[k].toLowerCase()} added by hand (+${n*sppOf(c,k,brute)} SPP)`;logEv(what,'#player-'+id);
    undoToast(`Added: ${n} × ${EVN[k].toLowerCase()}, +${n*sppOf(c,k,brute)} SPP.`,[['players',id,prev]],what)}});
  const upd=()=>{const k=dform.k.value,n=Math.max(1,int0(dform.n.value));$('#evSpp').innerHTML=`${esc(p.name||'The player')} gets <b>+${n*sppOf(c,k,brute)} SPP</b>.${brute&&(k==='td'||k==='cas')?' (Brawlin’ Brutes values.)':''}`};
  dform.k.addEventListener('change',upd);dform.n.addEventListener('input',upd);upd();
}
function injForm(id){
  if(!isAdm())return;
  const p=P(id);if(!p)return;
  openDlg('Add injury',`<p class="small">For injuries that aren't on a match report here. Lasting injuries lower the characteristic straight away; a Serious Injury adds a niggling injury.</p><div class="fields">
  ${sel('Injury (D16)','kind',injOpts(),'bh','full')}${fld('Date','date',today(),'type="date"')}
  <div class="full" id="injMng">${chk('Misses the next game','mng',true)}</div>${fld('Note (optional)','note','','maxlength="200" placeholder="e.g. Crowd push, round 3"','full')}</div>`,{submit:'Add injury',handler:async(g,fd)=>{
    const kind=g('kind');if(!INJ[kind])bad('Pick an injury.');
    if(kind==='dead'&&!injForm.ok){injForm.ok=true;dmsg('<p class="err">This marks the player as dead and takes them off the roster. Press Add injury again to confirm.</p>');return false}
    injForm.ok=false;const cur=P(id);if(!cur)bad('This player was deleted.');
    const gp=derive().gpT[cur.teamId]||0,prev=snap(cur);
    await put('players',id,{...strip(cur),inj:[...(Array.isArray(cur.inj)?cur.inj:[]),{kind,date:isDate(g('date'))?g('date'):today(),note:g('note'),mng:MNG_KINDS.has(kind)&&fd.has('mng'),gp,at:Date.now()}],updatedAt:Date.now()});
    const what=`${p.name}: injury added by hand (${INJ[kind]})`;logEv(what,'#player-'+id);undoToast('Injury added: '+INJ[kind]+'.',[['players',id,prev]],what)}});
  injForm.ok=false;
  const upd=()=>{const k=dform.kind.value;$('#injMng').hidden=!MNG_KINDS.has(k);dform.mng.checked=MNG_KINDS.has(k);injForm.ok=false;dmsg('')};dform.kind.addEventListener('change',upd);upd();
}
async function delHandAdded(id,key,i){
  if(!isAdm())return;
  const p=P(id),L=Array.isArray(p?.[key])?p[key]:[],x=L[i];if(!x)return;
  const what=key==='ev'?`${int0(x.n)||1} × ${EVN[x.k]||'event'}`:INJ[x.kind]||'injury';
  if(!await confirmDlg(key==='ev'?'Remove career event':'Remove injury',`Remove “${what}” from ${p.name}?${key==='ev'?' The SPP it gave are taken away again.':' Its effects are undone.'}`,'Remove'))return;
  try{const cur=P(id);if(!cur){closeDlg();return}const prev=snap(cur),nl=[...(cur[key]||[])];nl.splice(i,1);await put('players',id,{...strip(cur),[key]:nl,updatedAt:Date.now()});closeDlg();
    const w=`${p.name}: removed ${what}`;logEv(w,'#player-'+id);undoToast('Removed.',[['players',id,prev]],w)}catch(e){closeDlg();fail(e)}
}
function pTimeline(p){   // the player page: every game, advancement and hand-added event or injury, newest first
  const id=p.id,c=cfg(),brute=!!T(p.teamId)?.brutes,E=[],used=new Set(),advTxt=a=>STAT_VT.has(a.vt)?VTYPES[a.vt]:'New skill: '+(a.skill||'skill');
  const chip=(t,cls='')=>`<span class="tlc${cls?' '+cls:''}">${t}</span>`,SH={td:'TD',cas:'CAS',cp:'pass',int:'INT',ttm:'TTM',land:'landing',mvp:'MVP'};
  derive().allPlayed.forEach((m,i)=>{const st=(m.stats||{})[id],inj=(m.injuries||[]).filter(j=>j.pid===id&&INJ[j.kind]);if(!st&&!inj.length)return;
    const sd=m.home===p.teamId?'h':m.away===p.teamId?'a':null,opp=sd?tidOf(m,other(sd)):null,res=sd?mRes(m)[sd==='h'?0:1]:'';
    const sc=sd==='a'?`${int0(m.as)}–${int0(m.hs)}`:`${int0(m.hs)}–${int0(m.as)}`,spp=st?STATKEYS.reduce((t,k)=>t+int0(st[k])*sppOf(c,k,brute),0):0;
    const ch=[...STATKEYS.filter(k=>st&&int0(st[k])).map(k=>chip(k==='mvp'?'MVP':`${int0(st[k])>1?int0(st[k])+' × ':''}${SH[k]}`,k==='mvp'?'gold':'')),
      ...(spp?[chip(`+${spp} SPP`,'spp')]:[]),...inj.map(j=>chip(esc(INJ[j.kind]),'bad')),
      ...(p.adv||[]).filter(a=>a.mid===m.id).map(a=>{used.add(a);return chip(esc(advTxt(a)),'gold')})];
    E.push({d:m.date||'',i,h:`<span class="tlm r${res}"></span><div><a class="tlh" href="#match-${esc(m.id)}">${sd?`${sd==='h'?'v':'@'} ${esc(tname(opp))}`:`${esc(tname(m.home))} v ${esc(tname(m.away))}`} <b>${sc}</b>${res?` <span class="tlr r${res}">${res==='W'?'Won':res==='L'?'Lost':'Draw'}</span>`:''}</a>
      <div class="tiny mute">${m.date?esc(fmtDate(m.date))+' · ':''}${mLabel(m)}</div>${ch.length?`<div class="tlcs">${ch.join('')}</div>`:'<div class="tiny mute">Played, no SPP actions.</div>'}</div>`})});
  for(const a of p.adv||[])if(!used.has(a)){const ds=num(a.at)>1e12?ymd(new Date(num(a.at))):'';E.push({d:ds,i:-1,h:`<span class="tlm adv"></span><div><b>${esc(advTxt(a))}</b><div class="tiny mute">${ds?esc(fmtDate(ds))+' · ':''}Advancement · ${num(a.spp)} SPP</div></div>`})}
  for(const e of Array.isArray(p.ev)?p.ev:[])if(EVN[e.k]){const n=Math.max(1,int0(e.n));E.push({d:isDate(e.date)?e.date:'',i:-1,h:`<span class="tlm hand"></span><div><b>${n>1?n+' × ':''}${esc(EVN[e.k])}</b> <span class="tlc spp">+${n*sppOf(c,e.k,brute)} SPP</span><div class="tiny mute">${isDate(e.date)?esc(fmtDate(e.date))+' · ':''}Added by hand${e.note?': '+esc(e.note):''}</div></div>`})}
  for(const j of Array.isArray(p.inj)?p.inj:[])if(INJ[j.kind])E.push({d:isDate(j.date)?j.date:'',i:-1,h:`<span class="tlm hurt"></span><div><span class="tlc bad">${esc(INJ[j.kind])}</span><div class="tiny mute">${isDate(j.date)?esc(fmtDate(j.date))+' · ':''}Injury added by hand${j.note?': '+esc(j.note):''}</div></div>`});
  if(num(p.createdAt)>1e12){const ds=ymd(new Date(num(p.createdAt)));E.push({d:ds,i:-2,h:`<span class="tlm join"></span><div><b>Joined ${esc(tname(p.teamId))}</b><div class="tiny mute">${esc(fmtDate(ds))}${p.journeyman?' · as a journeyman':''}</div></div>`})}
  E.sort((a,b)=>(b.d||'').localeCompare(a.d||'')||b.i-a.i);
  return E.length>(num(p.createdAt)>1e12?1:0)?`<ol class="tl">${E.map(e=>`<li>${e.h}</li>`).join('')}</ol>`:'<div class="empty">No games recorded yet.</div>';
}
function vPlayer(id){
  const p=P(id);if(!p)return `<div class="empty">This player doesn't exist. <a class="btn sm" href="#teams">Back to teams</a></div>`;
  const t=T(p.teamId),s=pStats(p),x=pst(id),c=cfg(),free=pSppFree(p),tb=pTierBadge(p),bg=teamBannerBg(t),lk=teamLocked(t);
  const games=derive().allPlayed.filter(m=>(m.stats||{})[id]||(m.injuries||[]).some(j=>j.pid===id));
  const cap=isTeamCaptain(p);
  return `${backBtn('#team-'+p.teamId,tname(p.teamId))}
  <div class="teamhead th${bg?' has-bpic':''}" style="--pri:${col(t?.c1,'#555555')};--sec:${col(t?.c2,'#ffffff')}">${bg||teamBannerWm(t)}${p.pic?`<button type="button" class="ppic-btn" data-act="picView" data-id="${esc(p.pic)}" title="Show player photo larger" aria-label="Show player photo larger">${picImg(p.pic,'')}</button>`:crest(t,56)}<div class="thmain pmain"><span class="tag">#${esc(p.num??'')} · ${esc(p.pos||'Position not set')}${p.journeyman?' · Journeyman':''}</span>${cap?' <span class="tag cap-tag" title="Team Captain: gains Pro for free">★ Team Captain</span>':''}${tb?' '+tb:''}<h1 style="margin:10px 0 4px">${esc(p.name||'Unnamed')}</h1><div class="sub">${t?`<a href="#team-${esc(t.id)}">${esc(t.name)}</a>`:esc(tname(p.teamId))}${pDead(p)?' · <b class="injtag">Dead</b>':''}${x.mng&&!pDead(p)?' · <b class="injtag">Misses next game</b>':''}</div></div>${mottoBox('player',p,canTeam(p.teamId))}</div>
  ${injBanner(p,x)}
  ${p.journeyman&&pActive(p)?`<div class="note small row between" style="margin-top:16px"><span><b>Journeyman.</b> Free for one game, with Loner (4+). After the game the team can hire ${esc(p.name)} permanently for their current value, <b>${fmtK(pValue(p))}</b>; otherwise they leave.</span>${canTeam(p.teamId)?`<button class="btn sm pri" data-act="hireJm" data-id="${esc(id)}">${COIN}Hire for ${fmtK(pValue(p))}</button>`:''}</div>`:''}
  ${canTeam(p.teamId)?`<div class="tbar sec"><div class="tbar-pri">${pActive(p)||adminUI()?`<button class="btn pri" data-act="addAdv" data-id="${esc(id)}">${ICO.star}Add advancement</button>`:''}${adminUI()?`<button class="btn" data-act="addEv" data-id="${esc(id)}">${ICO.scroll}Add career event</button><button class="btn" data-act="addInj" data-id="${esc(id)}">${ICO.bandage}Add injury</button>`:''}</div><div class="tbar-sec"><button class="btn sm" data-act="editPlayer" data-id="${esc(id)}">${ICO.edit}Edit player</button><button class="btn sm" data-act="playerPhoto" data-id="${esc(id)}">${ICO.camera}${p.pic?'Change photo':'Photo'}</button>${pActive(p)||(adminUI()&&lk)?'<span class="tbar-sep" aria-hidden="true"></span>':''}${pActive(p)?`<button class="btn sm dng" data-act="firePlayer" data-id="${esc(id)}">Fire player</button>`:''}${adminUI()&&lk?`<button class="btn sm dng" data-act="delPlayer" data-id="${esc(id)}">${ICO.trash}Delete player</button>`:''}</div></div>`:''}
  ${canTeam(p.teamId)&&pActive(p)&&!lk?`<p class="tiny mute" style="margin:8px 0 0">Team building: until the league starts, firing ${esc(p.name||'this player')} gives the hire price of ${fmtK(paidFor(p))} back to the treasury.</p>`:''}
  <div class="pstats ticker sec">${['ma','st','ag','pa','av'].map(k=>`<div class="tile"><div class="v">${k==='ag'||k==='pa'?tgt(s[k]):k==='av'?s[k]+'+':s[k]}</div><div class="k">${STATN[k]} (${k.toUpperCase()})${s[k]!==s.base[k]?` · base ${k==='ag'||k==='pa'?tgt(s.base[k]):k==='av'?s.base[k]+'+':s.base[k]}`:''}</div></div>`).join('')}</div>
  <div class="hero pkpi ticker" style="margin-top:10px"><div class="tile"><span class="tico">${ICO.star}</span><div class="v" ${free<0?'style="color:var(--red)"':''}>${free}</div><div class="k">Unspent SPP</div></div>${tileHtml(x.spp+num(p.sppAdj),`SPP earned${num(p.sppAdj)?` (incl. ${sign(num(p.sppAdj))} adjustment)`:''}`,'award')}${tileHtml(fmtK(pValue(p)),'Current value','tag')}${tileHtml(x.gp,'Games played','whistle')}</div>
  <div class="grid g2 sec"><div class="card sheet"><div class="row between"><h3>${hico('spark','Skills &amp; traits')}</h3><a class="small" href="#skills">Skill glossary →</a></div>${skChips(p)}
  ${p.pendingRoll&&canTeam(p.teamId)?`<p class="note small" style="margin:12px 0 0">A random skill was rolled (${(p.pendingRoll.skills||[]).map(sk=>`<span class="skills">${esc(sk)}</span>`).join(' or ')}) but not chosen yet. <button class="btn sm pri" data-act="addAdv" data-id="${esc(id)}">Choose it</button></p>`:''}<h3 style="margin-top:14px">${hico('star','Advancements')}</h3>${(p.adv||[]).length?`<table><tbody>${p.adv.map((a,i)=>`<tr><td><span${STAT_VT.has(a.vt)?'':' class="sk-adv"'}>${esc(STAT_VT.has(a.vt)?VTYPES[a.vt]:(a.skill||'Skill'))}</span><div class="tiny mute">${esc(TRACKS[a.track]||'')} · ${esc(VTYPES[a.vt]||'')}</div></td><td class="n">${num(a.spp)} SPP</td><td class="n">+${fmtK(a.value)}</td><td>${adminUI()?`<button class="btn sm" data-act="delAdv" data-id="${esc(id)}" data-i="${i}" aria-label="Remove advancement">✕</button>`:''}</td></tr>`).join('')}</tbody></table>`:'<p class="mute small">None yet.</p>'}
  ${(p.adv||[]).length>=6?'<p class="tiny mute">Maximum advancements reached (6/6 — Legend).</p>':`<p class="tiny mute">Next advancement costs: ${Object.keys(TRACKS).map(k=>`${esc(TRACKS[k].split(' (')[0])} ${(c.adv[k]||[])[Math.min((p.adv||[]).length,5)]??'–'}`).join(' · ')} SPP.</p>`}</div>
  <div class="card sheet${x.inj.length?' blood':''}"><h3>Career</h3><table><tbody>${STATKEYS.map(k=>`<tr><td>${{td:'Touchdowns',cas:'Casualties caused',cp:'Completed passes',int:'Interceptions',ttm:'Team-mate throws',land:'Safe landings',mvp:'MVP awards'}[k]}</td><td class="n">${x[k]}</td></tr>`).join('')}</tbody></table>
  ${(p.ev||[]).length?`<h4 style="margin:12px 0 4px" class="small">Added by hand</h4><table class="small"><tbody>${p.ev.map((e,i)=>`<tr><td>${int0(e.n)>1?int0(e.n)+' × ':''}${esc(EVN[e.k]||e.k)}<div class="tiny mute">${esc(fmtDate(e.date))}${e.note?' · '+esc(e.note):''}</div></td><td class="n">+${(Math.max(1,int0(e.n)))*sppOf(c,e.k,!!t?.brutes)} SPP</td><td style="width:44px">${adminUI()?`<button class="btn sm" data-act="delEv" data-id="${esc(id)}" data-i="${i}" aria-label="Remove this event">✕</button>`:''}</td></tr>`).join('')}</tbody></table>`:''}
  <h3 style="margin-top:14px">${hico('bandage','Injury history','blood-i')}</h3>${x.inj.length?`<ul class="small">${x.inj.filter(j=>!j.manual).map(j=>`<li><a href="#match-${esc(j.mid)}">${esc(fmtDate(j.date)||'Match')}</a>: ${esc(INJ[j.kind])}</li>`).join('')}${(p.inj||[]).map((j,i)=>INJ[j.kind]?`<li>${esc(fmtDate(j.date)||'No date')}: ${esc(INJ[j.kind])} <span class="tiny mute">(added by hand${j.note?': '+esc(j.note):''})</span>${adminUI()?` <button class="btn sm" data-act="delInj" data-id="${esc(id)}" data-i="${i}" aria-label="Remove this injury">✕</button>`:''}</li>`:'').join('')}</ul>`:'<p class="mute small">No injuries.</p>'}${(p.healed||[]).length?`<p class="small">Healed in the off-season: ${p.healed.map(h=>`${esc(healName(h.k))}${h.season?` (after ${esc(h.season)})`:''}`).join(', ')}.</p>`:''}${x.ni?`<p class="small">Niggling injuries: <b>${x.ni}</b></p>`:''}</div></div>
  <section class="sec"><h3 style="margin-bottom:10px">Career timeline <span class="mute small" style="font-weight:600">${games.length} game${games.length===1?'':'s'}</span></h3>${pTimeline(p)}</section>
  ${p.notes?`<div class="sec card pnote"><h3>Notes</h3><p class="pre">${esc(p.notes)}</p></div>`:''}`;
}
/* playoffs */
function seedOrder(n){let o=[1];while(o.length<n){const L=o.length*2;o=o.flatMap(x=>[x,L+1-x])}return o}
function roundName(r,R){const k=R-r;return k===1?'Final':k===2?'Semi-finals':k===3?'Quarter-finals':'Round '+(r+1)}
function bracketModel(b){
  const seeds=b.seeds||[],N=seeds.length,R=Math.max(1,Math.ceil(Math.log2(Math.max(2,N)))),size=2**R,order=seedOrder(size),rounds=[];
  const mfs=slot=>[...S.data.matches.values()].filter(m=>m.bracket===b.id&&m.slot===slot).sort(cmpM)[0]||null;
  for(let r=0;r<R;r++){
    const slots=[];
    for(let i=0;i<size/2**(r+1);i++){
      let a=null,bb=null,sa=null,sb=null;
      if(r===0){sa=order[2*i];sb=order[2*i+1];a=sa<=N?seeds[sa-1]:null;bb=sb<=N?seeds[sb-1]:null}
      else{a=rounds[r-1][2*i].winner;bb=rounds[r-1][2*i+1].winner;sa=rounds[r-1][2*i].ws;sb=rounds[r-1][2*i+1].ws}
      const slot=r+'-'+i,m=mfs(slot);let winner=null,ws=null,bye=false,stale=false;
      if(r===0&&(a==null)!==(bb==null)){winner=a??bb;ws=a!=null?sa:sb;bye=true}
      else if(a&&bb&&m){const ok=(m.home===a&&m.away===bb)||(m.home===bb&&m.away===a);if(!ok)stale=true;else if(m.status==='played'){winner=mWinner(m);ws=winner===a?sa:winner===bb?sb:null}}
      slots.push({r,i,slot,a,b:bb,sa,sb,m,winner,ws,bye,stale});
    }
    rounds.push(slots);
  }
  return {R,size,rounds,champion:rounds[R-1][0].winner};
}
function vPlayoffs(arch){
  const all=[...S.data.brackets.values()].sort((a,b)=>num(b.createdAt)-num(a.createdAt)),vw=derive().view,bs=vw?all.filter(b=>b.archived===vw):all.filter(b=>!!b.archived===!!arch),old=arch||vw?[]:all.filter(b=>b.archived);
  return `${arch?'':`<div class="row between"><h2>${hico('trophy',`Playoffs${vw?' · '+esc(vw):''}`)}</h2>${adminUI()&&!vw?`<button class="btn pri" data-act="addBracket">${ICO.trophy}New bracket</button>`:''}</div>`}
  ${bs.length?bs.map(b=>{const M=bracketModel(b);return `<section class="sec"><div class="row between"><h3>${esc(b.name||'Playoffs')}${b.archived?` <span class="mute small">(${esc(b.archived)})</span>`:''}</h3>${adminUI()?`<button class="btn dng sm" data-act="delBracket" data-id="${esc(b.id)}">${ICO.trash}Delete bracket</button>`:''}</div>
  <div class="bracket" style="margin-top:12px">${M.rounds.map((rs,r)=>`<div class="bcol"><h4>${roundName(r,M.R)}</h4>${rs.map(s=>{
    const line=(tid,sd,sc)=>`<div class="tm${s.winner&&s.winner===tid&&!s.bye?' w':''}"><span class="row" style="gap:6px"><span class="sd">${sd??''}</span>${tid?tl(tid,22,true):`<span class="mute small">${r===0?'Bye':'TBD'}</span>`}</span>${sc!=null?`<b>${sc}</b>`:''}</div>`;
    const m=s.m,pl=m&&m.status==='played'&&!s.stale;
    const scA=pl?(m.home===s.a?int0(m.hs):int0(m.as)):null,scB=pl?(m.home===s.b?int0(m.hs):int0(m.as)):null;
    let act='';
    if(s.bye)act='<span class="mute">Bye — advances automatically</span>';
    else if(s.stale)act=`<span class="err">This slot's match has different teams.</span> <a href="#match-${esc(m.id)}">Open match</a>`;
    else if(m)act=`<a href="#match-${esc(m.id)}">${pl?(m.conc?'Conceded · details':int0(m.hs)===int0(m.as)?'Won on tie-break · details':'Match details'):'Scheduled'+(m.date?' · '+esc(fmtDate(m.date)):'')+' · enter result'}</a>`;
    else if(s.a&&s.b)act=adminUI()?`<button class="btn sm" data-act="schedSlot" data-id="${esc(b.id)}" data-slot="${s.slot}">Schedule match</button>`:'<span class="mute">Awaiting scheduling</span>';
    else act='<span class="mute">Waiting for earlier results</span>';
    return `<div class="slot">${line(s.a,s.sa,scA)}${line(s.b,s.sb,scB)}<div class="act">${act}</div></div>`}).join('')}</div>`).join('')}
  <div class="bcol"><h4>Champion</h4><div class="champ">${M.champion?`<svg width="54" height="54" viewBox="0 0 54 54" aria-hidden="true"><path d="M15 8h24v10c0 9-5 16-12 16s-12-7-12-16z" fill="var(--gold)"/><path d="M15 12H7c0 8 4 12 9 12M39 12h8c0 8-4 12-9 12" fill="none" stroke="var(--gold)" stroke-width="3"/><rect x="23" y="33" width="8" height="8" fill="var(--gold)"/><rect x="16" y="41" width="22" height="6" rx="2" fill="var(--gold)"/></svg><div class="cond">${esc(tname(M.champion))}</div>`:'<span class="mute">To be decided</span>'}</div></div></div>
  <p class="tiny mute">Seeded ${(b.seeds||[]).length} teams. Higher seeds get byes when the field isn't a power of two. Drawn playoff games need a tie-break winner on the match report.</p></section>`}).join(''):`<div class="empty sec">No playoff brackets yet.${adminUI()?' Press “New bracket” and seed it from the standings.':''}</div>`}${old.length?`<details class="sec gonebox"><summary>Earlier seasons (${old.length})</summary>${vPlayoffs(true)}</details>`:''}`;
}
function vRecords(){   // all-time bests: every season and every kind of game
  const d=derive(),c=d.c,G=d.allPlayed;
  const best=list=>{const L=list.filter(x=>x.v>0).sort((a,b)=>b.v-a.v);if(!L.length)return null;const all=L.filter(x=>x.v===L[0].v);return {v:L[0].v,L:all.slice(0,3),more:all.length-3}};
  const when=m=>`${m.date?esc(fmtDate(m.date)):''}${m.archived?' · '+esc(m.archived):''}`;
  const game=m=>`<a href="#match-${esc(m.id)}">${esc(tname(m.home))} ${int0(m.hs)}–${int0(m.as)} ${esc(tname(m.away))}</a> <span class="tiny mute">${when(m)}</span>`;
  const who=pid=>{const tid=P(pid)?.teamId;return `${plink(pid)} <span class="small mute">(${T(tid)?`<a class="ltm" href="#team-${esc(tid)}">${esc(tname(tid))}</a>`:esc(tname(tid))})</span>`};
  const n=(w,ws)=>v=>v===1?w:ws;
  const card=(title,r,unit,cls='')=>`<div class="card lcol rec${cls?' '+cls:''}"><h4>${esc(title)}</h4>${r?`<div class="recv"><b>${r.v}</b><span>${unit(r.v)}</span></div><ul>${r.L.map(x=>`<li>${x.h}</li>`).join('')}</ul>${r.more>0?`<p class="tiny mute" style="margin:4px 0 0">…and ${r.more} more on ${r.v}.</p>`:''}`:'<p class="small mute" style="margin:6px 0 0">Not set yet.</p>'}</div>`;
  // one player, one game
  const pg={td:[],cas:[],spp:[],cp:[]};
  for(const m of G)for(const [pid,st] of Object.entries(m.stats||{})){if(!P(pid))continue;const brute=!!T(P(pid).teamId)?.brutes,h=`${who(pid)}<div>${game(m)}</div>`;
    for(const k of ['td','cas','cp'])pg[k].push({v:int0(st[k]),h});
    pg.spp.push({v:STATKEYS.reduce((t,k)=>t+int0(st[k])*sppOf(c,k,brute),0),h})}
  // one team, one game
  const tg={td:[],cas:[],win:[],tot:[]};
  for(const m of G){for(const [id,f,cas] of [[m.home,int0(m.hs),int0(m.hcas)],[m.away,int0(m.as),int0(m.acas)]])if(T(id)){tg.td.push({v:f,h:`${tl(id,18)}<div>${game(m)}</div>`});tg.cas.push({v:cas,h:`${tl(id,18)}<div>${game(m)}</div>`})}
    const g=Math.abs(int0(m.hs)-int0(m.as)),w=int0(m.hs)>int0(m.as)?m.home:m.away;if(!m.conc&&T(w))tg.win.push({v:g,h:`${tl(w,18)}<div>${game(m)}</div>`});tg.tot.push({v:int0(m.hs)+int0(m.as),h:game(m)})}
  // careers
  const car=k=>Object.entries(d.ps).filter(([id])=>P(id)).map(([id,x])=>({v:x[k],h:who(id)+(pDead(P(id))?' <span class="pill red">Dead</span>':'')}));
  // teams, all time: runs of results, wins, casualties, players lost
  const run={},tm={};
  for(const t of S.data.teams.values()){run[t.id]={w:0,u:0,bw:null,bu:null,cw:null,cu:null};tm[t.id]={w:0,cas:0,dead:0}}
  for(const m of G){const [rh,ra]=mRes(m);
    for(const [id,r,cas] of [[m.home,rh,int0(m.hcas)],[m.away,ra,int0(m.acas)]]){const R=run[id];if(!R)continue;tm[id].cas+=cas;if(r==='W')tm[id].w++;
      R.cw=r==='W'?(R.cw?{...R.cw,n:R.cw.n+1,to:m}:{id,n:1,from:m,to:m}):null;R.cu=r!=='L'?(R.cu?{...R.cu,n:R.cu.n+1,to:m}:{id,n:1,from:m,to:m}):null;
      if(R.cw&&(!R.bw||R.cw.n>R.bw.n))R.bw=R.cw;if(R.cu&&(!R.bu||R.cu.n>R.bu.n))R.bu=R.cu}}
  for(const [pid,x] of Object.entries(d.ps))if(x.dead&&P(pid)&&tm[P(pid).teamId])tm[P(pid).teamId].dead++;
  const span=b=>`${tl(b.id,18)}<div class="tiny mute">${b.from===b.to?when(b.from):`${when(b.from)} – ${when(b.to)}`}${run[b.id].cw===b||run[b.id].cu===b?' · still going':''}</div>`;
  const runs=k=>Object.values(run).filter(R=>R[k]).map(R=>({v:R[k].n,h:span(R[k])}));
  const team=k=>Object.entries(tm).filter(([id])=>T(id)).map(([id,x])=>({v:x[k],h:tl(id,18)}));
  const champs=(Array.isArray(c.seasons)?c.seasons:[]).filter(x=>x&&x.table&&x.table[0]&&int0(x.table[0].p)>0).slice().reverse();
  const sec=(t,cards)=>`<h3 class="rech">${t}</h3><div class="grid g3">${cards.join('')}</div>`;
  return `<div class="row between"><h2>League records</h2>${statsSubNav('records')}</div><p class="mute small">All-time bests from every season and every kind of game (league, playoffs and friendlies).</p>
  ${champs.length?`<h3 class="rech">Champions</h3><div class="card pnote honour"><ul class="champs">${champs.map(x=>`<li>${trophySvg(TROPHY[0],22)}<b>${esc(x.name)}</b><span>${T(x.table[0].id)?tl(x.table[0].id,18):esc(x.table[0].name)}</span><span class="tiny mute">top of the final table, ${int0(x.table[0].pts)} points</span></li>`).join('')}</ul></div>`:''}
  ${sec('In one game: players',[card('Most touchdowns',best(pg.td),n('touchdown','touchdowns'),'pitch-top'),card('Most casualties caused',best(pg.cas),n('casualty','casualties'),'blood'),card('Most SPP earned',best(pg.spp),()=>'SPP','gold-top'),card('Most completed passes',best(pg.cp),n('pass','passes'))])}
  ${sec('In one game: teams',[card('Biggest win',best(tg.win),n('touchdown margin','touchdown margin'),'gold-top'),card('Most touchdowns scored',best(tg.td),n('touchdown','touchdowns'),'pitch-top'),card('Most casualties caused',best(tg.cas),n('casualty','casualties'),'blood'),card('Highest-scoring game',best(tg.tot),n('touchdown in all','touchdowns in all'),'pitch-top')])}
  ${sec('Careers',[card('Most Star Player Points',best(car('spp')),()=>'SPP','gold-top'),card('Most touchdowns',best(car('td')),n('touchdown','touchdowns'),'pitch-top'),card('Deadliest player',best(car('cas')),n('casualty caused','casualties caused'),'blood'),card('Most MVP awards',best(car('mvp')),n('MVP','MVPs'),'gold-top'),card('Most games played',best(car('gp')),n('game','games'))])}
  ${sec('Teams, all time',[card('Longest winning run',best(runs('bw')),n('win in a row','wins in a row'),'gold-top'),card('Longest unbeaten run',best(runs('bu')),n('game without a defeat','games without a defeat')),card('Most wins',best(team('w')),n('win','wins'),'gold-top'),card('Most casualties caused',best(team('cas')),n('casualty','casualties'),'blood'),card('Most players lost',best(team('dead')),n('player killed','players killed'),'blood')])}`;
}
function statsSubNav(active){
  const tabs=[['stats','Overview'],['stats-skills','Skills<span class="wide"> &amp; Players</span>'],['stats-teams','Teams<span class="wide"> &amp; Meta</span>'],['stats-awards','Honours'],['leaders','Leaders'],['records','Records']];
  return `<nav class="ttabs stabs" style="margin:0" aria-label="Statistics sections">${tabs.map(([v,l])=>`<a href="#${v}"${v===active?' aria-current="page"':''}>${l}</a>`).join('')}</nav>`;
}
let statsScope='season';
function statsScopeBar(d){
  if(d.view||d.allPlayed.length<=d.played.length)return '';
  return `<div class="seg" role="group" aria-label="Stats season scope"><button type="button" class="btn sm" data-act="statsScope" data-v="season" aria-pressed="${statsScope!=='all'}">Current season</button><button type="button" class="btn sm" data-act="statsScope" data-v="all" aria-pressed="${statsScope==='all'}">All seasons</button></div>`;
}
const ST_PAL=['#2c7a4b','#c8962e','#b8322c','#5a4fa8','#2a838a','#c96b27','#8d3b72','#5b6e82','#3c8d63','#a56a2b'];
function statsDonut(items,bigVal,subLbl){
  const tot=items.reduce((a,x)=>a+x.v,0)||1,R=44,C=2*Math.PI*R;
  let off=0;
  const segs=items.map((x,i)=>{const len=x.v/tot*C,s=`<circle cx="64" cy="64" r="${R}" fill="none" stroke="${x.c||ST_PAL[i%ST_PAL.length]}" stroke-width="15" stroke-dasharray="${len.toFixed(2)} ${(C-len).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 64 64)"><title>${esc(x.n)}: ${x.v} (${Math.round(x.v/tot*100)}%)</title></circle>`;off+=len;return s}).join('');
  return `<svg class="donut-svg" viewBox="0 0 128 128" role="img" aria-label="${esc(bigVal)} ${esc(subLbl)}">
    <circle cx="64" cy="64" r="${R}" fill="none" stroke="color-mix(in srgb,var(--line) 65%,transparent)" stroke-width="15"/>
    ${segs}
    <text x="64" y="61" text-anchor="middle" fill="currentColor" font-family="'Saira Condensed',sans-serif" font-weight="700" font-size="26">${esc(bigVal)}</text>
    <text x="64" y="77" text-anchor="middle" fill="var(--mute)" font-family="Barlow,sans-serif" font-weight="600" font-size="11">${esc(subLbl)}</text>
  </svg>`;
}
function statsData(allTime=false){
  const d=derive(),useAll=!!allTime&&!d.view,G=useAll?d.allPlayed:d.played,allMs=useAll?d.allMs:d.ms;
  const viewIds=d.view?new Set([...d.table.map(r=>r.id),...d.ms.flatMap(m=>[m.home,m.away])]):null;
  const teams=[...S.data.teams.values()].filter(t=>viewIds?viewIds.has(t.id):!t.retired);
  let tds=0,cas=0,draws=0,forf=0,homeWins=0,awayWins=0,cleanSheets=0,injs=0,deaths=0,fouls=0,sents=0,surfs=0,prayers=0,objsDone=0,cp=0,ints=0,ttm=0,land=0;
  let hiTdM=null,hiCasM=null;
  const tmStats={},wxMap=new Map(),stMap=new Map(),injByKind={};
  for(const t of teams)tmStats[t.id]={p:0,w:0,d:0,l:0,tf:0,ta:0,cf:0,ca:0,inj:0,dead:0,foul:0,sent:0,surf:0,cp:0};
  for(const m of G){
    const hs=int0(m.hs),as=int0(m.as),hc=int0(m.hcas),ac=int0(m.acas);
    tds+=hs+as;cas+=hc+ac;
    if(!hiTdM||(hs+as)>(int0(hiTdM.hs)+int0(hiTdM.as)))hiTdM=m;
    if(!hiCasM||(hc+ac)>(int0(hiCasM.hcas)+int0(hiCasM.acas)))hiCasM=m;
    if(m.conc)forf++;
    else if(hs===as)draws++;
    else if(hs>as)homeWins++;
    else awayWins++;
    if(!m.conc&&(hs===0||as===0))cleanSheets++;
    const [rh,ra]=mRes(m);
    const ex=m.extras||{};
    if(tmStats[m.home]){const x=tmStats[m.home];x.p++;x.tf+=hs;x.ta+=as;x.cf+=hc;x.ca+=ac;x.foul+=int0(ex.hfoul);x.sent+=int0(ex.hsent);x.surf+=int0(ex.hsurf);if(rh==='W')x.w++;else if(rh==='D')x.d++;else x.l++}
    if(tmStats[m.away]){const x=tmStats[m.away];x.p++;x.tf+=as;x.ta+=hs;x.cf+=ac;x.ca+=hc;x.foul+=int0(ex.afoul);x.sent+=int0(ex.asent);x.surf+=int0(ex.asurf);if(ra==='W')x.w++;else if(ra==='D')x.d++;else x.l++}
    for(const j of (m.injuries||[])){
      if(!INJ[j.kind])continue;
      injByKind[j.kind]=(injByKind[j.kind]||0)+1;
      if(j.kind!=='bh'){
        injs++;
        if(j.kind==='dead')deaths++;
        const p=P(j.pid);if(p&&tmStats[p.teamId]){tmStats[p.teamId].inj++;if(j.kind==='dead')tmStats[p.teamId].dead++}
      }
    }
    for(const [pid,st] of Object.entries(m.stats||{})){
      cp+=int0(st.cp);ints+=int0(st.int);ttm+=int0(st.ttm);land+=int0(st.land);
      const p=P(pid);if(p&&tmStats[p.teamId])tmStats[p.teamId].cp+=int0(st.cp);
    }
    fouls+=int0(ex.hfoul)+int0(ex.afoul);sents+=int0(ex.hsent)+int0(ex.asent);surfs+=int0(ex.hsurf)+int0(ex.asurf);
    prayers+=Array.isArray(m.prayers)?m.prayers.length:(int0(ex.hpray)+int0(ex.apray));
    if(m.pre?.objH?.done)objsDone++;if(m.pre?.objA?.done)objsDone++;
    const wx=String(m.pre?.weather||'').trim();if(wx)wxMap.set(wx,(wxMap.get(wx)||0)+1);
    const st=String(m.pre?.stadium||'').trim();if(st)stMap.set(st,(stMap.get(st)||0)+1);
  }
  // Team economics, faction distribution, league affiliations, and average statlines
  const teamRows=teams.map(t=>{
    const m=teamMoney(t),x=tmStats[t.id],ps=roster(t.id).filter(pActive);
    let ma=0,st=0,ag=0,av=0,pa=0,paN=0;
    for(const p of ps){const s=pStats(p);ma+=num(s.ma);st+=num(s.st);ag+=num(s.ag);av+=num(s.av);if(s.pa!=null&&s.pa!==''){pa+=num(s.pa);paN++}}
    const pn=ps.length;
    return {t,m,x,rr:int0(t.rerolls),fans:int0(t.fans)||1,apo:!!t.apothecary,ass:int0(t.assistants),ch:int0(t.cheerleaders),
      avgStat:pn?{ma:ma/pn,st:st/pn,ag:ag/pn,av:av/pn,pa:paN?pa/paN:null}:null};
  });
  const nT=teamRows.length;
  const tvSum=teamRows.reduce((a,r)=>a+r.m.tv,0),ctvSum=teamRows.reduce((a,r)=>a+r.m.ctv,0),trSum=teamRows.reduce((a,r)=>a+r.m.treasury,0);
  const rosSum=teamRows.reduce((a,r)=>a+r.m.count,0),rrSum=teamRows.reduce((a,r)=>a+r.rr,0),fanSum=teamRows.reduce((a,r)=>a+r.fans,0);
  const avgTV=nT?Math.round(tvSum/nT/5)*5:0,avgCTV=nT?Math.round(ctvSum/nT/5)*5:0,avgTr=nT?Math.round(trSum/nT/5)*5:0;
  const minTV=nT?Math.min(...teamRows.map(r=>r.m.tv)):0,maxTV=nT?Math.max(...teamRows.map(r=>r.m.tv)):0;
  const avgRos=nT?(rosSum/nT).toFixed(1):'0.0',avgRR=nT?(rrSum/nT).toFixed(1):'0.0',avgFans=nT?(fanSum/nT).toFixed(1):'0.0';
  // Race / Faction distribution & League affiliation distribution
  const raceMap=new Map(),affMap=new Map(),indMap=new Map();
  let totApo=0,totAss=0,totCh=0;
  for(const r of teamRows){
    const rk=r.t.raceKey||'',rn=TEAMS[rk]?.n||r.t.race||'Custom',key=rk||rn.toLowerCase();
    const cur=raceMap.get(key)||{rk,n:rn,v:0,w:0,d:0,l:0,p:0,tvSum:0};
    cur.v++;cur.w+=r.x.w;cur.d+=r.x.d;cur.l+=r.x.l;cur.p+=r.x.p;cur.tvSum+=r.m.tv;
    raceMap.set(key,cur);
    const lgs=String(TEAMS[rk]?.leagues||'').split(',').map(s=>s.trim()).filter(Boolean);
    const aff=lgs[0]||'Independent / Custom';
    affMap.set(aff,(affMap.get(aff)||0)+1);
    if(r.apo)totApo++;totAss+=r.ass;totCh+=r.ch;
    for(const ind of (r.t.inducements||[])){const nm=String(ind.name||'').trim();if(nm)indMap.set(nm,(indMap.get(nm)||0)+(int0(ind.qty)||1))}
  }
  const races=[...raceMap.values()].sort((a,b)=>b.v-a.v||b.w-a.w||a.n.localeCompare(b.n));
  const affs=[...affMap.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
  const inds=[...indMap.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
  // Players & Skills analysis
  const activePs=[...S.data.players.values()].filter(p=>pActive(p)&&T(p.teamId)&&!T(p.teamId).retired);
  const deadInG=new Set(),archDead=new Set();
  for(const m of G)for(const j of (m.injuries||[]))if(j.kind==='dead')deadInG.add(j.pid);
  if(!useAll&&!d.view)for(const m of d.allPlayed)if(m.archived)for(const j of (m.injuries||[]))if(j.kind==='dead')archDead.add(j.pid);
  const deadPs=[...S.data.players.values()].filter(p=>{
    if(!pDead(p)||!T(p.teamId))return false;
    if(useAll)return true;
    if(deadInG.has(p.id))return true;
    return !d.view&&!archDead.has(p.id);
  }).sort((a,b)=>pValue(b)-pValue(a));
  const chosenSk=new Map(),randSk=new Map(),rosterSk=new Map(),advCats={G:0,A:0,S:0,P:0,M:0,D:0};
  const statInc={ma:0,st:0,ag:0,pa:0,av:0};
  let totAdvSk=0,totChosen=0,totRand=0,totStatUp=0;
  for(const p of S.data.players.values()){
    if(!T(p.teamId))continue;
    for(const a of (p.adv||[])){
      if(STAT_VT.has(a.vt)){statInc[a.vt]=(statInc[a.vt]||0)+1;totStatUp++;continue}
      if(!a.skill)continue;
      const raw=String(a.skill).trim(),info=skInfo(raw),nm=info?info.n:raw;if(!nm)continue;
      totAdvSk++;
      const cat=info?SKCAT[info.k]:'';if(cat&&advCats[cat]!=null)advCats[cat]++;
      if(a.track==='rp'){
        totRand++;const cur=randSk.get(nm)||{n:nm,tot:0};cur.tot++;randSk.set(nm,cur);
      }else{
        totChosen++;const k=advKind(p,a),cur=chosenSk.get(nm)||{n:nm,tot:0,pri:0,sec:0};
        cur.tot++;if(k==='S')cur.sec++;else cur.pri++;
        chosenSk.set(nm,cur);
      }
    }
  }
  let pValSum=0,pSppSum=0,lgMa=0,lgSt=0,lgAg=0,lgAv=0,lgPa=0,lgPaN=0;
  const tierCnt=new Array(7).fill(0);
  for(const p of activePs){
    pValSum+=pValue(p);
    const x=pst(p.id),totSpp=x.spp+num(p.sppAdj);pSppSum+=totSpp;
    const tr=pTier(p);tierCnt[tr?tr.lvl:0]++;
    const st=pStats(p);lgMa+=num(st.ma);lgSt+=num(st.st);lgAg+=num(st.ag);lgAv+=num(st.av);
    if(st.pa!=null&&st.pa!==''){lgPa+=num(st.pa);lgPaN++}
    const seen=new Set();
    for(const a of (p.adv||[])){
      if(STAT_VT.has(a.vt)||!a.skill)continue;
      const raw=String(a.skill).trim(),info=skInfo(raw),nm=info?info.n:raw;if(!nm||seen.has(nm))continue;
      seen.add(nm);
      const cur=rosterSk.get(nm)||{n:nm,tot:0};
      cur.tot++;
      rosterSk.set(nm,cur);
    }
  }
  const nP=activePs.length;
  const avgPVal=nP?Math.round(pValSum/nP):0,avgPSpp=nP?(pSppSum/nP).toFixed(1):'0.0';
  const lgAvgStat=nP?{ma:(lgMa/nP).toFixed(1),st:(lgSt/nP).toFixed(2),ag:(lgAg/nP).toFixed(2)+'+',pa:lgPaN?(lgPa/lgPaN).toFixed(1)+'+':'—',av:(lgAv/nP).toFixed(1)+'+'}:null;
  const statDec={ma:0,st:0,ag:0,pa:0,av:0};
  for(const p of S.data.players.values()){if(!T(p.teamId))continue;for(const j of (d.ps[p.id]?.inj||[]))if(j.kind&&j.kind.startsWith('li-')){const k=j.kind.slice(3);if(statDec[k]!=null)statDec[k]++}}
  const totStatDn=Object.values(statDec).reduce((a,b)=>a+b,0);
  const topChosen=[...chosenSk.values()].sort((a,b)=>b.tot-a.tot||a.n.localeCompare(b.n));
  const topRand=[...randSk.values()].sort((a,b)=>b.tot-a.tot||a.n.localeCompare(b.n));
  const topRosterSk=[...rosterSk.values()].sort((a,b)=>b.tot-a.tot||a.n.localeCompare(b.n));
  const topValPs=activePs.slice().sort((a,b)=>pValue(b)-pValue(a)||(pst(b.id).spp+num(b.sppAdj))-(pst(a.id).spp+num(a.sppAdj))).slice(0,8);
  const pend=allMs.filter(m=>m.status!=='played').length,gp=G.length;
  const weathers=[...wxMap.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
  const stadiums=[...stMap.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
  return {d,useAll,G,gp,pend,teams,teamRows,nT,tds,cas,draws,forf,homeWins,awayWins,cleanSheets,injs,deaths,fouls,sents,surfs,prayers,objsDone,cp,ints,ttm,land,hiTdM,hiCasM,
    avgTV,avgCTV,avgTr,minTV,maxTV,trSum,avgRos,avgRR,avgFans,races,affs,inds,totApo,totAss,totCh,
    activePs,deadPs,nP,avgPVal,avgPSpp,lgAvgStat,tierCnt,topChosen,topRand,topRosterSk,advCats,totAdvSk,totChosen,totRand,statInc,statDec,totStatUp,totStatDn,topValPs,weathers,stadiums};
}
function vStats(sub='overview'){
  const X=statsData(statsScope==='all'),activeTab=sub==='skills'?'stats-skills':sub==='teams'?'stats-teams':sub==='awards'?'stats-awards':'stats';
  const scBar=sub==='skills'?'':statsScopeBar(X.d);
  const hdr=(title,desc)=>`<div class="row between"><h2>${title}</h2>${statsSubNav(activeTab)}</div>
  <div class="row between" style="gap:8px;margin-top:4px"><p class="mute small" style="margin:0">${desc}${X.d.view?` Viewing ${esc(X.d.view)}.`:X.useAll?' Showing all seasons.':''}</p>${scBar}</div>`;
  const skBar=(s,max,extra)=>{const info=skInfo(s.n),cat=info?SKCAT[info.k]:'T',pct=Math.max(4,Math.round(s.tot/(max||1)*100));
    return `<div class="sbar-row"><span class="sbar-lbl">${skIcon(cat)}${info?`<a href="#skill-${info.k}">${esc(s.n)}</a>`:esc(s.n)}${ELITE.has(s.n)?'<span class="pill gold" style="padding:1px 5px;font-size:10px" title="Elite skill">E</span>':''}</span><span class="sbar-trk"><i style="width:${pct}%"></i></span><span class="sbar-val">${extra}</span></div>`};

  /* ---------- Subpage: Skills & Players (#stats-skills) ---------- */
  if(sub==='skills'){
    const tierDef=[['Rookie (0 adv)',0],['Experienced (1 adv)',1],['Veteran (2 adv)',2],['Emerging Star (3 adv)',3],['Star (4 adv)',4],['Super Star (5 adv)',5],['Legend (6 adv)',6]];
    const maxTier=Math.max(1,...X.tierCnt);
    const catDefs=[['G','General','#2c7a4b'],['S','Strength','#b8322c'],['A','Agility','#2a838a'],['P','Passing','#c8962e'],['M','Mutation','#8d3b72'],['D','Devious','#c96b27']];
    const catTot=Object.values(X.advCats).reduce((a,b)=>a+b,0);
    const cMax=X.topChosen[0]?.tot||1,rMax=X.topRand[0]?.tot||1,allMax=X.topRosterSk[0]?.tot||1;
    return `${hdr('Skills &amp; players','Skill meta across advancements and active rosters, characteristic changes, and player experience.')}
    <div class="hero ticker sec">${tileHtml(X.nP,`Active players${X.deadPs.length?` · ${X.deadPs.length} dead`:''}`,'helmet')}${tileHtml(X.totAdvSk,`Skills gained (${X.totChosen} chosen · ${X.totRand} random)`,'spark','pitch')}${tileHtml(`+${X.totStatUp} / −${X.totStatDn}`,'Stat upgrades vs lasting drops','star','blood')}${tileHtml(X.nP?fmtK(X.avgPVal):'—',`Avg player value · ${X.avgPSpp} avg SPP`,'tag')}</div>
    <div class="grid g2 sec">
      <section class="card sheet"><h3>Chosen skills (advancements)</h3>
        <p class="tiny mute" style="margin:2px 0 0">Skills selected on level-up across all teams (Primary / Secondary).</p>
        ${X.topChosen.length?`<div class="sbars">${X.topChosen.slice(0,12).map(s=>skBar(s,cMax,`${s.tot}${s.sec?` <span class="tiny mute">(${s.sec}S)</span>`:''}`)).join('')}</div>`:'<p class="mute small" style="margin:10px 0 0">No chosen skill advancements recorded yet.</p>'}
      </section>
      <section class="card sheet"><h3>Most common skills in the league</h3>
        <p class="tiny mute" style="margin:2px 0 0">Gained skills (chosen + random) currently on active rosters, excluding innate starting skills.</p>
        ${X.topRosterSk.length?`<div class="sbars">${X.topRosterSk.slice(0,12).map(s=>skBar(s,allMax,`${s.tot} <span class="tiny mute">(${Math.round(s.tot/(X.nP||1)*100)}%)</span>`)).join('')}</div>`:'<p class="mute small" style="margin:10px 0 0">No gained skills on active rosters yet.</p>'}
      </section>
    </div>
    <div class="grid g2 sec">
      <section class="card sheet"><h3>Random skills rolled</h3>
        ${X.topRand.length?`<div class="sbars">${X.topRand.slice(0,10).map(s=>skBar(s,rMax,s.tot)).join('')}</div>`:'<p class="mute small" style="margin:8px 0 0">No random skills rolled yet.</p>'}
        ${catTot?`<h4 style="margin:16px 0 4px">Advancements by category</h4>
        <div class="stkbar">${catDefs.filter(([k])=>X.advCats[k]>0).map(([k,nm,c])=>`<i style="width:${(X.advCats[k]/catTot*100).toFixed(1)}%;background:${c}" title="${nm}: ${X.advCats[k]}"></i>`).join('')}</div>
        <div class="stkleg">${catDefs.filter(([k])=>X.advCats[k]>0).map(([k,nm,c])=>`<span><em style="background:${c}"></em>${nm} ${X.advCats[k]}</span>`).join('')}</div>`:''}
      </section>
      <section class="card pnote"><h3>Characteristics: upgrades vs injuries</h3>
        <p class="tiny mute" style="margin:2px 0 0">Permanent stat increments from advancements vs permanent stat drops from lasting injuries.</p>
        <div class="statgrid">${[['ma','MA'],['st','ST'],['ag','AG'],['pa','PA'],['av','AV']].map(([k,lbl])=>`<div class="statcol"><span class="sk-k">${lbl}</span><span class="sk-up" title="+1 ${lbl} advancements">+${X.statInc[k]||0}</span><span class="sk-dn" title="−1 ${lbl} lasting injuries">−${X.statDec[k]||0}</span></div>`).join('')}</div>
        <h3 style="margin-top:18px">Player experience tiers</h3>
        ${X.nP?`<div class="sbars">${tierDef.filter(([,i])=>i===0||X.tierCnt[i]>0).map(([lbl,i])=>{const n=X.tierCnt[i],pct=Math.max(3,Math.round(n/maxTier*100));
          return `<div class="sbar-row"><span class="sbar-lbl"><span>${esc(lbl)}</span></span><span class="sbar-trk gold"><i style="width:${pct}%"></i></span><span class="sbar-val">${n} <span class="tiny mute">(${Math.round(n/X.nP*100)}%)</span></span></div>`}).join('')}</div>`:'<p class="mute small" style="margin:8px 0 0">No active players yet.</p>'}
      </section>
    </div>
    ${X.topValPs.length?`<section class="card sheet sec"><h3>Most valuable active players</h3>
      <div class="mvplist">${X.topValPs.map((p,i)=>{const t=T(p.teamId),nAdv=(p.adv||[]).length;
        return `<a class="mvprow" href="#player-${esc(p.id)}"><span class="mvp-l"><span class="mvp-rk">${i+1}</span>${crest(t,24)}<span class="mvp-n"><b>${esc(p.name||'Unnamed')}</b> <span class="tiny mute">${esc(p.pos||'')} · ${esc(tname(p.teamId))}${nAdv?` · ${nAdv} adv`:''}</span></span>${pTierBadge(p,true)}</span><span class="mvp-v">${fmtK(pValue(p))}</span></a>`}).join('')}</div>
    </section>`:''}`;
  }

  /* ---------- Subpage: Teams & Meta (#stats-teams) ---------- */
  if(sub==='teams'){
    const tvSort=X.teamRows.slice().sort((a,b)=>b.m.tv-a.m.tv||String(a.t.name).localeCompare(String(b.t.name)));
    const topTV=Math.max(1000,X.maxTV||1000);
    const avgPct=Math.min(98,Math.round(X.avgTV/topTV*100));
    const withStat=X.teamRows.filter(r=>r.avgStat);
    const fastest=withStat.slice().sort((a,b)=>b.avgStat.ma-a.avgStat.ma)[0];
    const strongest=withStat.slice().sort((a,b)=>b.avgStat.st-a.avgStat.st)[0];
    const agile=withStat.slice().sort((a,b)=>a.avgStat.ag-b.avgStat.ag)[0];
    const armoured=withStat.slice().sort((a,b)=>b.avgStat.av-a.avgStat.av)[0];
    const tableRows=X.teamRows.slice().sort((a,b)=>b.x.p-a.x.p||b.m.tv-a.m.tv||String(a.t.name).localeCompare(String(b.t.name)));
    return `${hdr('Teams &amp; meta','Team values, roster economics, average statlines, sideline staff, and the season morgue.')}
    <div class="hero ticker sec">${tileHtml(X.nT?fmtK(X.avgTV):'—',`Average team value${X.nT?` (${fmtK(X.minTV)}–${fmtK(X.maxTV)})`:''}`,'scales','pitch')}${tileHtml(X.nT?fmtK(X.avgCTV):'—','Average current TV (next game)','shield')}${tileHtml(X.nT?fmtK(X.avgTr):'—',`${COIN}Avg treasury · ${fmtK(X.trSum)} total`,'tag')}${tileHtml(X.avgRos,`Avg roster size · ${X.avgRR} RR · ${X.avgFans} fans`,'helmet')}</div>
    <div class="grid g2 sec">
      <section class="card sheet"><h3>Team value ladder</h3>
        <p class="tiny mute" style="margin:2px 0 0">Full bar = TV, solid fill = Current TV (excl. MNG). Gold line = league average (${fmtK(X.avgTV)}).</p>
        ${tvSort.length?`<div class="tvlad">${tvSort.map(r=>{const tvP=Math.round(r.m.tv/topTV*100),ctvP=Math.round(r.m.ctv/topTV*100);
          return `<div class="tvrow"><span class="sbar-lbl">${crest(r.t,18)}<a href="#team-${esc(r.t.id)}">${esc(r.t.name)}</a></span><span class="tvtrk" title="${esc(r.t.name)}: TV ${fmtK(r.m.tv)}, CTV ${fmtK(r.m.ctv)}"><i class="tvbar" style="width:${tvP}%"></i><i class="tvctv" style="width:${ctvP}%"></i>${X.nT>1?`<span class="tvavg-mk" style="left:${avgPct}%" title="League avg TV: ${fmtK(X.avgTV)}"></span>`:''}</span><span class="sbar-val">${fmtK(r.m.tv)}${r.m.ctv!==r.m.tv?` <span class="tiny mute">(${fmtK(r.m.ctv)})</span>`:''}</span></div>`}).join('')}</div>`:'<p class="mute small" style="margin:10px 0 0">No active teams yet.</p>'}
      </section>
      <section class="card pnote almanac"><h3>League average player profile</h3>
        ${X.lgAvgStat?`<div class="avgline">${[['MA',X.lgAvgStat.ma],['ST',X.lgAvgStat.st],['AG',X.lgAvgStat.ag],['PA',X.lgAvgStat.pa],['AV',X.lgAvgStat.av]].map(([k,v])=>`<div class="avgbox"><i>${k}</i><b>${v}</b></div>`).join('')}</div>
        <div class="supgrid" style="margin-top:14px">
          ${fastest?`<div class="supcard"><span class="sup-k">Fastest team<span>Avg MA</span></span><span class="sup-v">${fastest.avgStat.ma.toFixed(1)} MA</span><span class="sup-w">${tl(fastest.t.id,18)}</span></div>`:''}
          ${strongest?`<div class="supcard"><span class="sup-k">Strongest team<span>Avg ST</span></span><span class="sup-v">${strongest.avgStat.st.toFixed(2)} ST</span><span class="sup-w">${tl(strongest.t.id,18)}</span></div>`:''}
          ${agile?`<div class="supcard"><span class="sup-k">Most agile<span>Avg AG</span></span><span class="sup-v">${agile.avgStat.ag.toFixed(2)}+ AG</span><span class="sup-w">${tl(agile.t.id,18)}</span></div>`:''}
          ${armoured?`<div class="supcard"><span class="sup-k">Heaviest armour<span>Avg AV</span></span><span class="sup-v">${armoured.avgStat.av.toFixed(1)}+ AV</span><span class="sup-w">${tl(armoured.t.id,18)}</span></div>`:''}
        </div>`:'<p class="mute small" style="margin:8px 0 0">Add players to teams to see league stat averages.</p>'}
        <h4 style="margin:16px 0 6px">Sideline staff &amp; active inducements</h4>
        <div class="row" style="gap:6px;flex-wrap:wrap">
          <span class="pill">Apothecaries: <b>${X.totApo}/${X.nT}</b></span>
          <span class="pill">Assistants: <b>${X.totAss}</b></span>
          <span class="pill">Cheerleaders: <b>${X.totCh}</b></span>
          ${X.inds.map(([nm,cnt])=>`<span class="pill gold">${esc(nm)} <b>×${cnt}</b></span>`).join('')}
        </div>
      </section>
    </div>
    ${tableRows.length?`<section class="card sheet sec"><h3 style="margin-bottom:8px">Team breakdown</h3><div class="scroll"><table><thead><tr><th>Team</th><th class="n">P</th><th class="n">W-D-L</th><th class="n">Win%</th><th class="n">TD/g</th><th class="n">CAS/g</th><th class="n">Net CAS</th><th class="n">Inj</th><th class="n">Ros</th><th class="n">RR</th><th class="n">Treasury</th><th class="n">CTV</th><th class="n">TV</th></tr></thead><tbody>${tableRows.map(r=>{const wp=r.x.p?Math.round((r.x.w+r.x.d*0.5)/r.x.p*100)+'%':'–',nc=r.x.cf-r.x.ca;
      return `<tr><td>${tl(r.t.id)}<div class="tiny mute">${esc(r.t.race||'')}${r.t.coach?' · '+esc(r.t.coach):''}</div></td><td class="n">${r.x.p}</td><td class="n" style="white-space:nowrap">${r.x.w}-${r.x.d}-${r.x.l}</td><td class="n">${wp}</td><td class="n">${r.x.p?(r.x.tf/r.x.p).toFixed(2):'–'}</td><td class="n">${r.x.p?(r.x.cf/r.x.p).toFixed(2):'–'}</td><td class="n" style="color:${nc>0?'var(--win)':nc<0?'var(--red)':'var(--mute)'}">${r.x.p?(nc>0?'+':'')+nc:'–'}</td><td class="n">${r.x.inj}</td><td class="n">${r.m.count}</td><td class="n">${r.rr}</td><td class="n">${fmtK(r.m.treasury)}</td><td class="n">${fmtK(r.m.ctv)}</td><td class="n"><b>${fmtK(r.m.tv)}</b></td></tr>`}).join('')}</tbody></table></div></section>`:''}
    <section class="card sheet blood sec"><h3>The morgue</h3>
      ${X.deadPs.length?`<div class="scroll" style="margin-top:8px"><table><thead><tr><th>Player</th><th>Team</th><th>Position</th><th class="n">Career SPP</th><th class="n">Value lost</th></tr></thead><tbody>${X.deadPs.map(p=>`<tr><td>${plink(p.id)}</td><td>${tl(p.teamId,18)}</td><td class="small mute">${esc(p.pos||'')}</td><td class="n">${pst(p.id).spp+num(p.sppAdj)}</td><td class="n"><b>${fmtK(pValue(p))}</b></td></tr>`).join('')}</tbody></table></div>`:'<p class="mute small" style="margin:6px 0 0">No players have met Nuffle in the morgue yet this season.</p>'}
    </section>`;
  }

  /* ---------- Subpage: Season Honours (#stats-awards) ---------- */
  if(sub==='awards'){
    const sps=seasonPs(X.G,X.d.c);
    const pEntries=Object.entries(sps).map(([pid,st])=>({p:P(pid),pid,st})).filter(e=>e.p&&T(e.p.teamId));
    // 1. Giant Killer: biggest CTV/TV underdog win
    let giant=null;
    for(const m of X.G){
      if(m.conc)continue;
      const hs=int0(m.hs),as=int0(m.as);if(hs===as)continue;
      const wH=hs>as,wId=wH?m.home:m.away,lId=wH?m.away:m.home;
      if(!T(wId)||!T(lId))continue;
      const wCtv=num(wH?m.pre?.ctvH:m.pre?.ctvA)||num(wH?m.snap?.h?.ctv:m.snap?.a?.ctv)||teamMoney(T(wId)).ctv;
      const lCtv=num(wH?m.pre?.ctvA:m.pre?.ctvH)||num(wH?m.snap?.a?.ctv:m.snap?.h?.ctv)||teamMoney(T(lId)).ctv;
      const gap=lCtv-wCtv,diff=Math.abs(hs-as);
      if(gap>0&&(!giant||gap>giant.gap||(gap===giant.gap&&diff>giant.diff)))giant={m,wId,lId,gap,hs,as,diff};
    }
    // 2. Pound-for-Pound: highest SPP per 100k current player value (min 6 SPP in scope, active player)
    const p4p=pEntries.filter(e=>pActive(e.p)&&e.st.spp>=6).map(e=>({...e,val:Math.max(20,pValue(e.p)),ratio:e.st.spp/Math.max(20,pValue(e.p))*100}))
      .sort((a,b)=>b.ratio-a.ratio||b.st.spp-a.st.spp)[0]||null;
    // 3. Self-Made Star: most SPP earned with 0 MVPs in scope
    const selfMade=pEntries.filter(e=>e.st.mvp===0&&e.st.spp>=4).sort((a,b)=>b.st.spp-a.st.spp||b.st.td+b.st.cas-(a.st.td+a.st.cas))[0]||null;
    // 4. Nuffle's Favourite: most MVP awards in scope
    const favMvp=pEntries.filter(e=>e.st.mvp>=1).sort((a,b)=>b.st.mvp-a.st.mvp||a.st.gp-b.st.gp||b.st.spp-a.st.spp)[0]||null;
    // 5. Walking Scar Tissue: active living player who survived the most casualties
    const injCntInG=new Map();
    for(const m of X.G)for(const j of (m.injuries||[]))if(INJ[j.kind])injCntInG.set(j.pid,(injCntInG.get(j.pid)||0)+1);
    const scar=X.activePs.map(p=>({p,cnt:X.useAll?pst(p.id).inj.length:(injCntInG.get(p.id)||0),ni:pst(p.id).ni}))
      .filter(x=>x.cnt>=1).sort((a,b)=>b.cnt-a.cnt||b.ni-a.ni||pValue(b.p)-pValue(a.p))[0]||null;
    // 6. Hall of Valhalla: highest-value player lost to the morgue
    const valhalla=X.deadPs.slice().sort((a,b)=>pValue(b)-pValue(a)||(pst(b.id).spp+num(b.sppAdj))-(pst(a.id).spp+num(a.sppAdj)))[0]||null;
    // 7. Swiss Army Knife: most distinct on-pitch SPP action categories recorded in scope
    const ACT_CATS=['td','cas','cp','int','ttm','land'];
    const swiss=pEntries.map(e=>{const cats=ACT_CATS.filter(k=>e.st[k]>0);return {...e,cats}}).filter(e=>e.cats.length>=2)
      .sort((a,b)=>b.cats.length-a.cats.length||b.st.spp-a.st.spp)[0]||null;
    // 8. Goblin Airlines (or Air Superiority): TTM+Land hero, falling back to CP+INT aerial leader
    const ttmHero=pEntries.filter(e=>e.st.ttm+e.st.land>0).sort((a,b)=>(b.st.ttm+b.st.land)-(a.st.ttm+a.st.land)||b.st.spp-a.st.spp)[0]||null;
    const airHero=!ttmHero?pEntries.filter(e=>e.st.cp+e.st.int>=2).sort((a,b)=>(b.st.cp+b.st.int)-(a.st.cp+a.st.int)||b.st.spp-a.st.spp)[0]||null:null;
    // Clubhouse team honours
    const bountyMap=new Map(),shutMap=new Map(),clutchMap=new Map(),winGoldMap=new Map();
    for(const m of X.G){
      const hs=int0(m.hs),as=int0(m.as);
      winGoldMap.set(m.home,(winGoldMap.get(m.home)||0)+num(m.winH));
      winGoldMap.set(m.away,(winGoldMap.get(m.away)||0)+num(m.winA));
      if(!m.conc){
        if(as===0&&hs>0)shutMap.set(m.home,(shutMap.get(m.home)||0)+1);
        if(hs===0&&as>0)shutMap.set(m.away,(shutMap.get(m.away)||0)+1);
        if(Math.abs(hs-as)===1){const w=hs>as?m.home:m.away;clutchMap.set(w,(clutchMap.get(w)||0)+1)}
      }
      for(const j of (m.injuries||[])){
        if(!INJ[j.kind]||j.kind==='bh'||j.kind==='sh')continue;
        const vp=P(j.pid);if(!vp)continue;
        const killer=vp.teamId===m.home?m.away:vp.teamId===m.away?m.home:null;
        if(killer&&T(killer))bountyMap.set(killer,(bountyMap.get(killer)||0)+1);
      }
    }
    const topFrom=(mp,min=1)=>[...mp.entries()].filter(([tid,v])=>v>=min&&T(tid)&&(!X.d.view||X.teams.some(t=>t.id===tid))).sort((a,b)=>b[1]-a[1]||tname(a[0]).localeCompare(tname(b[0])))[0]||null;
    const bounty=topFrom(bountyMap,1),shutout=topFrom(shutMap,1),clutch=topFrom(clutchMap,1);
    const peoples=X.teamRows.filter(r=>r.x.p>0||r.fans>1).map(r=>({r,gold:winGoldMap.get(r.t.id)||0}))
      .sort((a,b)=>b.r.fans-a.r.fans||b.gold-a.gold)[0]||null;
    const hCard=(title,tag,icoHtml,val,whoHtml,desc,tone='')=>`<div class="hon-card${tone?' '+tone:''}"><div class="hon-top"><span class="hon-ico">${icoHtml}</span><div><div class="hon-k">${esc(title)}</div><div class="tiny mute">${esc(tag)}</div></div></div><div class="hon-v">${val}</div><div class="hon-w">${whoHtml}</div><div class="hon-d tiny mute">${desc}</div></div>`;
    const pWho=p=>`${crest(T(p.teamId),20)}${plink(p.id)} <span class="tiny mute">· ${esc(tname(p.teamId))}</span>`;
    const cards=[
      giant?hCard('Giant Killer','Biggest CTV upset',ICO.swords,`+${fmtK(giant.gap)}`,tl(giant.wId,20),`Beat <a href="#team-${esc(giant.lId)}">${esc(tname(giant.lId))}</a> <a href="#match-${esc(giant.m.id)}"><b>${giant.hs}–${giant.as}</b></a> despite a ${fmtK(giant.gap)} value deficit.`,'gold'):'',
      p4p?hCard('Pound-for-Pound','Best SPP per 100k value',ICO.scales,`${p4p.ratio.toFixed(1)} SPP/100k`,pWho(p4p.p),`${p4p.st.spp} SPP earned at just ${fmtK(p4p.val)} player value (${esc(p4p.p.pos||'')}).`,'pitch'):'',
      selfMade?hCard('Self-Made Star','Most SPP without an MVP',ICO.spark,`${selfMade.st.spp} SPP`,pWho(selfMade.p),`Pure on-pitch graft across ${selfMade.st.gp} game${selfMade.st.gp===1?'':'s'} (0 MVP awards).`,'pitch'):'',
      favMvp?hCard("Nuffle's Favourite",'Most MVP awards',ICO.award,`${favMvp.st.mvp} MVP${favMvp.st.mvp===1?'':'s'}`,pWho(favMvp.p),`Won MVP in ${favMvp.st.mvp} of ${favMvp.st.gp} appearance${favMvp.st.gp===1?'':'s'} (${favMvp.st.spp} total SPP).`,'gold'):'',
      scar?hCard('Walking Scar Tissue','Toughest active survivor',ICO.bandage,`${scar.cnt} casualt${scar.cnt===1?'y':'ies'}`,pWho(scar.p),`Still on the active roster after surviving ${scar.cnt} recorded casualt${scar.cnt===1?'y':'ies'}${scar.ni?` (${scar.ni} NI)`:''}.`,'blood'):'',
      valhalla?hCard('Hall of Valhalla','Biggest star lost in action',ICO.skull,fmtK(pValue(valhalla)),pWho(valhalla),`Fell on the pitch at ${fmtK(pValue(valhalla))} value (${pst(valhalla.id).spp+num(valhalla.sppAdj)} career SPP).`,'blood'):'',
      swiss?hCard('Swiss Army Knife','Most versatile playmaker',ICO.star,`${swiss.cats.length} categories`,pWho(swiss.p),`Recorded ${swiss.cats.map(k=>`${swiss.st[k]} ${{td:'TD',cas:'CAS',cp:'CP',int:'INT',ttm:'TTM',land:'LAND'}[k]}`).join(' · ')}.`,'gold'):'',
      ttmHero?hCard('Goblin Airlines','Throw Team-mate & landings',ICO.ball,`${ttmHero.st.ttm+ttmHero.st.land} flights`,pWho(ttmHero.p),`${ttmHero.st.ttm} team-mate throw${ttmHero.st.ttm===1?'':'s'} and ${ttmHero.st.land} safe landing${ttmHero.st.land===1?'':'s'}.`,'pitch'):airHero?hCard('Air Superiority','Passes & interceptions',ICO.ball,`${airHero.st.cp+airHero.st.int} aerial plays`,pWho(airHero.p),`${airHero.st.cp} completed pass${airHero.st.cp===1?'':'es'} and ${airHero.st.int} interception${airHero.st.int===1?'':'s'}.`,'pitch'):''
    ].filter(Boolean);
    const clubCards=[
      bounty?hCard('Bounty Hunters','Permanent injuries inflicted',ICO.skull,`${bounty[1]} inflicted`,tl(bounty[0],20),`Sent ${bounty[1]} opposing player${bounty[1]===1?'':'s'} to the apothecary or morgue (excl. Badly Hurt).`,'blood'):'',
      shutout?hCard('Iron Defence','Shutout victories',ICO.shield,`${shutout[1]} clean sheet${shutout[1]===1?'':'s'}`,tl(shutout[0],20),`Won ${shutout[1]} match${shutout[1]===1?'':'es'} without conceding a single touchdown.`,'pitch'):'',
      clutch?hCard('Cardiac Kids','One-touchdown victories',ICO.whistle,`${clutch[1]} 1-TD win${clutch[1]===1?'':'s'}`,tl(clutch[0],20),`Ground out ${clutch[1]} nail-biting win${clutch[1]===1?'':'s'} decided by a single score.`,'gold'):'',
      peoples&&(peoples.r.fans>1||peoples.gold>0)?hCard("People's Champions",'Dedicated fans & gate gold',ICO.crowd,`${peoples.r.fans} DF`,tl(peoples.r.t.id,20),`Backed by ${peoples.r.fans} Dedicated Fans${peoples.gold?` and ${fmtK(peoples.gold)} in match winnings`:''}.`,'gold'):''
    ].filter(Boolean);
    return `${hdr('Season honours','Special awards, underdog upsets, efficiency leaders, and clubhouse trophies computed from match reports.')}
    ${cards.length?`<section class="sec"><h3 style="margin-bottom:10px">${hico('trophy','Player &amp; match honours')}</h3><div class="hon-grid">${cards.join('')}</div></section>`:''}
    ${clubCards.length?`<section class="sec"><h3 style="margin-bottom:10px">${hico('shield','Clubhouse trophies')}</h3><div class="hon-grid">${clubCards.join('')}</div></section>`:''}
    ${!cards.length&&!clubCards.length?'<div class="empty sec">Play and log matches to unlock Season Honours — upsets, pound-for-pound stars, survivors, and clubhouse trophies appear automatically.</div>':''}`;
  }

  /* ---------- Subpage: Overview (#stats) ---------- */
  const tdAvg=X.gp?(X.tds/X.gp).toFixed(2):'0.00',casAvg=X.gp?(X.cas/X.gp).toFixed(2):'0.00';
  const playedT=X.teamRows.filter(r=>r.x.p>0);
  const bloodiest=playedT.slice().sort((a,b)=>(b.x.cf/b.x.p)-(a.x.cf/a.x.p)||b.x.cf-a.x.cf)[0];
  const clinical=playedT.slice().sort((a,b)=>(b.x.tf/b.x.p)-(a.x.tf/a.x.p)||b.x.tf-a.x.tf)[0];
  const ironCurtain=playedT.slice().sort((a,b)=>(a.x.ta/a.x.p)-(b.x.ta/b.x.p)||b.x.p-a.x.p)[0];
  const punchingBag=playedT.slice().sort((a,b)=>b.x.inj-a.x.inj||b.x.ca-a.x.ca)[0];
  const richest=X.teamRows.slice().sort((a,b)=>b.m.treasury-a.m.treasury)[0];
  const dirtiest=playedT.filter(r=>r.x.foul+r.x.sent>0).sort((a,b)=>(b.x.foul+b.x.sent)-(a.x.foul+a.x.sent))[0];
  const mvpVal=X.topValPs[0];
  const outTot=X.homeWins+X.awayWins+X.draws+X.forf;
  const wxMax=X.weathers[0]?.[1]||1;
  return `${hdr('League statistics','Season overview across all played matches, faction meta, team values, weather, and league highlights.')}
  <div class="hero ticker st-k6 sec">${tileHtml(`${X.gp}<span class="mute" style="font-size:.55em">${X.pend?' / '+(X.gp+X.pend):''}</span>`,`Matches played${X.gp?` · ${X.gp-X.draws-X.forf}W ${X.draws}D${X.forf?` · ${X.forf} conc.`:''}`:''}`,'whistle')}${tileHtml(X.nT?fmtK(X.avgTV):'—',`Avg team value${X.nT?` · CTV ${fmtK(X.avgCTV)}`:''}`,'scales','pitch')}${tileHtml(X.tds,`Touchdowns (${tdAvg}/game)`,'ball','pitch')}${tileHtml(X.cas,`Casualties (${casAvg}/game)`,'skull','blood')}${tileHtml(X.deaths,`Deaths · ${X.injs} lasting/MNG`,'bandage','blood')}${tileHtml(X.fouls+X.surfs+X.sents,`Fouls (${X.fouls}) · Surfs (${X.surfs}) · Sent off (${X.sents})`,'swords')}</div>
  <div class="grid g2 sec">
    <section class="card sheet"><div class="row between"><h3>Team distribution</h3><a class="tiny" href="#stats-teams">Teams &amp; meta →</a></div>
      ${X.races.length?`<div class="donut-wrap">${statsDonut(X.races,String(X.nT),X.races.length===1?'1 faction':X.races.length+' factions')}<div class="donut-leg">${X.races.map((r,i)=>`<div class="donut-item"><span class="donut-dot" style="background:${ST_PAL[i%ST_PAL.length]}"></span><span class="donut-nm">${TEAMS[r.rk]?`<a href="#race-${esc(r.rk)}">${esc(r.n)}</a>`:esc(r.n)}</span><span class="tiny mute">${r.p?`${r.w}-${r.d}-${r.l}`:''}</span><span class="sbar-val">${r.v} <span class="tiny mute">(${Math.round(r.v/X.nT*100)}%)</span></span></div>`).join('')}</div></div>
      ${X.affs.length?`<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:12px;padding-top:10px;border-top:1px dashed var(--line)"><span class="tiny mute" style="font-weight:600">Leagues:</span>${X.affs.map(([nm,c])=>`<span class="pill">${esc(nm)} <b>${c}</b></span>`).join('')}</div>`:''}`:'<p class="mute small" style="margin:8px 0 0">No active teams registered yet.</p>'}
    </section>
    <section class="card sheet"><div class="row between"><h3>Match outcomes &amp; events</h3><a class="tiny" href="#leaders">Leaders →</a></div>
      ${outTot?`<div class="stkbar">${[[X.homeWins,'Home wins','#2c7a4b'],[X.awayWins,'Away wins','#5a4fa8'],[X.draws,'Draws','#c8962e'],[X.forf,'Conceded','#b8322c']].filter(([v])=>v>0).map(([v,l,c])=>`<i style="width:${(v/outTot*100).toFixed(1)}%;background:${c}" title="${l}: ${v}"></i>`).join('')}</div>
      <div class="stkleg" style="margin-bottom:10px">${[[X.homeWins,'Home wins','#2c7a4b'],[X.awayWins,'Away wins','#5a4fa8'],[X.draws,'Draws','#c8962e'],[X.forf,'Conceded','#b8322c']].filter(([v])=>v>0).map(([v,l,c])=>`<span><em style="background:${c}"></em>${l} ${v}</span>`).join('')}</div>`:''}
      <div class="scroll"><table><tbody>
        <tr><td>Clean sheets (shutouts)</td><td class="n"><b>${X.cleanSheets}</b></td></tr>
        <tr><td>Completed passes / Interceptions</td><td class="n"><b>${X.cp}</b> / <b>${X.ints}</b></td></tr>
        <tr><td>Team-mate throws / safe landings</td><td class="n"><b>${X.ttm}</b> / <b>${X.land}</b></td></tr>
        <tr><td>Fouls / Sent off / Crowd surfs</td><td class="n"><b>${X.fouls}</b> / <b>${X.sents}</b> / <b>${X.surfs}</b></td></tr>
        ${X.prayers||X.objsDone?`<tr><td>Prayers to Nuffle / Secret objectives</td><td class="n"><b>${X.prayers}</b> / <b>${X.objsDone}</b></td></tr>`:''}
        ${X.hiTdM&&(int0(X.hiTdM.hs)+int0(X.hiTdM.as))>0?`<tr><td>Highest-scoring game</td><td class="n" style="white-space:normal"><a href="#match-${esc(X.hiTdM.id)}">${esc(tname(X.hiTdM.home))} ${int0(X.hiTdM.hs)}–${int0(X.hiTdM.as)} ${esc(tname(X.hiTdM.away))}</a></td></tr>`:''}
        ${X.hiCasM&&(int0(X.hiCasM.hcas)+int0(X.hiCasM.acas))>0?`<tr><td>Bloodiest game</td><td class="n" style="white-space:normal"><a href="#match-${esc(X.hiCasM.id)}">${esc(tname(X.hiCasM.home))} v ${esc(tname(X.hiCasM.away))} (${int0(X.hiCasM.hcas)+int0(X.hiCasM.acas)} CAS)</a></td></tr>`:''}
      </tbody></table></div>
    </section>
  </div>
  <div class="grid g2 sec">
    <section class="card sheet"><div class="row between"><h3>Top skills snapshot</h3><a class="tiny" href="#stats-skills">Full skill meta →</a></div>
      ${X.topChosen.length?`<p class="tiny mute" style="margin:2px 0 0">Most-picked advancements (chosen):</p><div class="sbars">${X.topChosen.slice(0,6).map(s=>skBar(s,X.topChosen[0].tot,s.tot)).join('')}</div>`:''}
      ${X.topRosterSk.length?`<p class="tiny mute" style="margin:${X.topChosen.length?'12px':'2px'} 0 0">Most common gained skills on active rosters:</p><div class="sbars">${X.topRosterSk.slice(0,X.topChosen.length?5:8).map(s=>skBar(s,X.topRosterSk[0].tot,`${s.tot} <span class="tiny mute">(${Math.round(s.tot/(X.nP||1)*100)}%)</span>`)).join('')}</div>`:(!X.topChosen.length?'<p class="mute small" style="margin:8px 0 0">No gained skills recorded yet.</p>':'')}
    </section>
    <section class="card pnote"><h3>Weather &amp; stadiums</h3>
      ${X.weathers.length?`<div class="sbars">${X.weathers.map(([w,cnt])=>`<div class="sbar-row"><span class="sbar-lbl wx-row">${wxIcon(w,18)}<span>${esc(w)}</span></span><span class="sbar-trk gold"><i style="width:${Math.max(6,Math.round(cnt/wxMax*100))}%"></i></span><span class="sbar-val">${cnt}</span></div>`).join('')}</div>`:'<p class="mute small" style="margin:8px 0 0">Weather is recorded automatically when matches use the pre-game sequence.</p>'}
      ${X.stadiums.length?`<h4 style="margin:14px 0 6px">Unusual playing surfaces</h4><div class="row" style="gap:6px;flex-wrap:wrap">${X.stadiums.map(([st,cnt])=>`${stBadge(st)}${cnt>1?`<span class="tiny mute">×${cnt}</span>`:''}`).join('')}</div>`:''}
    </section>
  </div>
  ${(bloodiest||clinical||richest||mvpVal)?`<section class="card pnote almanac sec"><h3>Nuffle's almanac</h3>
    <div class="supgrid">
      ${bloodiest&&bloodiest.x.cf>0?`<div class="supcard"><span class="sup-k">Bloodiest team<span>CAS/g</span></span><span class="sup-v">${(bloodiest.x.cf/bloodiest.x.p).toFixed(2)} CAS/g</span><span class="sup-w">${tl(bloodiest.t.id,18)}</span></div>`:''}
      ${clinical&&clinical.x.tf>0?`<div class="supcard"><span class="sup-k">Most clinical attack<span>TD/g</span></span><span class="sup-v">${(clinical.x.tf/clinical.x.p).toFixed(2)} TD/g</span><span class="sup-w">${tl(clinical.t.id,18)}</span></div>`:''}
      ${ironCurtain?`<div class="supcard"><span class="sup-k">Iron curtain<span>TD ag/g</span></span><span class="sup-v">${(ironCurtain.x.ta/ironCurtain.x.p).toFixed(2)} conceded</span><span class="sup-w">${tl(ironCurtain.t.id,18)}</span></div>`:''}
      ${punchingBag&&punchingBag.x.inj>0?`<div class="supcard"><span class="sup-k">Nuffle's punching bag<span>Injuries</span></span><span class="sup-v">${punchingBag.x.inj} inj${punchingBag.x.dead?` (${punchingBag.x.dead} dead)`:''}</span><span class="sup-w">${tl(punchingBag.t.id,18)}</span></div>`:''}
      ${dirtiest?`<div class="supcard"><span class="sup-k">Dirtiest team<span>Fouls</span></span><span class="sup-v">${dirtiest.x.foul} fouls · ${dirtiest.x.sent} sent off</span><span class="sup-w">${tl(dirtiest.t.id,18)}</span></div>`:''}
      ${richest?`<div class="supcard"><span class="sup-k">Deepest pockets<span>Treasury</span></span><span class="sup-v">${COIN}${fmtK(richest.m.treasury)}</span><span class="sup-w">${tl(richest.t.id,18)}</span></div>`:''}
      ${mvpVal?`<div class="supcard"><span class="sup-k">Most expensive player<span>Value</span></span><span class="sup-v">${fmtK(pValue(mvpVal))}</span><span class="sup-w">${crest(T(mvpVal.teamId),18)}${plink(mvpVal.id)}</span></div>`:''}
      ${X.nT?`<div class="supcard"><span class="sup-k">League averages<span>Rosters</span></span><span class="sup-v">${X.avgRos} players · ${X.avgRR} RR</span><span class="sup-w tiny mute">Avg TV ${fmtK(X.avgTV)} · ${X.avgFans} fans</span></div>`:''}
    </div>
  </section>`:''}`;
}
function vLeaders(){
  const d=derive(),useAll=statsScope==='all'&&!d.view;
  const cats=[['spp','Star Player Points'],['td','Touchdowns'],['cas','Casualties'],['cp','Completed passes'],['int','Interceptions'],['mvp','MVP awards'],['gp','Games played']];
  const full=cats.filter(([k])=>leaders(k,1,useAll).length),empty=cats.filter(([k])=>!leaders(k,1,useAll).length);
  const body=full.length?`<div class="leadgrid sec">${full.map(([k,t])=>leaderList(k,t,10,useAll)).join('')}</div>${empty.length?`<div class="lead-empty sec"><span>No entries yet:</span>${empty.map(([,t])=>`<span class="pill">${esc(t)}</span>`).join('')}</div>`:''}`:`<div class="empty sec">No player stats recorded yet.</div>`;
  return `<div class="row between"><h2>League leaders</h2>${statsSubNav('leaders')}</div><div class="row between" style="gap:8px;margin-top:4px"><p class="mute small" style="margin:0">${d.view?`Played matches in ${esc(d.view)} (league, playoffs and friendlies).`:useAll?'All played matches across every season (league, playoffs and friendlies).':'Played matches this season (league, playoffs and friendlies).'}</p>${statsScopeBar(d)}</div>${body}`;
}
function vLeague(){
  const c=cfg();
  const tbl=(o,keys,lbl)=>`<table><tbody>${keys.map(k=>`<tr><td>${lbl[k]}</td><td class="n">${esc(o[k])}</td></tr>`).join('')}</tbody></table>`;
  return `<div class="row between"><h2>${hico('scroll',esc(c.name))}</h2><div class="row">${adminUI()?`<button class="btn pri" data-act="editLeague">${ICO.edit}Edit league settings</button>`:''}<button class="btn" data-act="export" title="${bkLast()?'Last backup: '+esc(ago(bkLast())):'No backup downloaded yet'}">${ICO.dl}Download backup (JSON)</button>${S.me.owner&&live()?'<button class="btn" data-act="importData">Import backup</button>':''}</div></div>
  <p class="mute">${esc(c.season)}${adminUI()?` · <span class="small">${bkLast()?'Last backup '+esc(ago(bkLast())):'No backup downloaded yet'}</span>`:''}</p>
  ${leagueStatusCard()}${pastSeasons()}
  ${c.rules?`<div class="card sec"><h3>League rules</h3><p class="pre">${esc(c.rules)}</p></div>`:''}
  <div class="grid g3 sec"><div class="card glass"><h3>Format &amp; scoring</h3>${tbl(c,['ptsW','ptsD','ptsL','ptsConc'],{ptsW:'Win',ptsD:'Draw',ptsL:'Loss',ptsConc:'Conceded game'})}<p class="small">${esc(scoringText(c))}</p><p class="tiny mute">Roster limit: ${esc(c.rosterMax)} players. New teams start with ${fmtK(startTr())}.</p><h3 style="margin-top:14px">${hico('staff','Staff costs')}</h3>${tbl(c.staff,['apo','asst','cheer'],{apo:'Apothecary',asst:'Assistant coach',cheer:'Cheerleader'})}</div>
  <div class="card glass"><h3>Star Player Points</h3>${tbl(c.spp,['td','cas','cp','int','ttm','land','mvp','bruteTd','bruteCas'],{td:'Touchdown',cas:'Casualty',cp:'Completed pass',int:'Interception',ttm:'Throw team-mate (thrower)',land:'Thrown player lands safely',mvp:'MVP',bruteTd:'Brawlin’ Brutes touchdown',bruteCas:'Brawlin’ Brutes casualty'})}</div>
  <div class="card glass"><h3>Value increases</h3>${tbl(c.val,Object.keys(VTYPES),VTYPES)}</div></div>
  <div class="card glass sec"><h3>Advancement costs (SPP)</h3><div class="scroll"><table><thead><tr><th>Advancement</th>${['1st','2nd','3rd','4th','5th','6th'].map(x=>`<th class="n">${x}</th>`).join('')}</tr></thead><tbody>${Object.keys(TRACKS).map(k=>`<tr><td>${TRACKS[k]}</td>${(c.adv[k]||[]).map(v=>`<td class="n">${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
  <p class="tiny mute">Defaults follow the Third Season Edition league rules as published in community references; your commissioner can change any value above if your rulebook or house rules differ. Values are in thousands of gold (k).</p></div>
  <div class="card sec"><h3>How this site works</h3><ul class="small"><li>Everything is shared live: anyone signed in sees changes at once.</li><li>Admins (the commissioner and promoted Admins) can change league settings, generate schedules, run playoff brackets and delete things. Approved Coaches can manage their own teams, build lists and enter results for their matches.</li><li>SPP, injuries, “misses next game”, standings, team value and treasury are all calculated from match reports, so correcting a report corrects everything.</li><li>Casualty results from the d16 table: Badly Hurt (no effect), Seriously Hurt (misses next game), Serious Injury (niggling injury + misses next game), Lasting Injury (−1 to one characteristic + misses next game), Dead.</li></ul></div>
  <details class="card sec rcfold" id="lgFold" data-fold="tbb-lgrc"${foldOpen('tbb-lgrc')?' open':''}><summary><h3>Recent changes</h3><span class="small mute">${S.log.size?`${Math.min(S.log.size,250)} saved`:''}</span></summary>${logList(10)}${S.log.size>10?`<details style="margin-top:6px"><summary class="small">Show older changes (${Math.min(S.log.size,250)-10})</summary>${logList(240,10)}</details>`:''}</details>`;
}

/* ---------- render ---------- */
let pend=false;
function schedule(){if(!pend){pend=true;requestAnimationFrame(()=>{pend=false;render()})}}
// Where you came from, so "← Back" on a team, race, match or player page returns there (with its scroll position).
// One entry per page; a team's tabs (summary, roster, matches) count as one page, and so does picking another race on a race page.
const tvBreakOpen=new Set();
const navStack=[{h:location.hash||'#home',y:0}];let navReplace=false;
const navKey=h=>{const m=String(h).match(/^#(?:team|roster|games)-(.+)$/);return m?'#team-'+m[1]:/^#skill-/.test(h)?'#skills':/^#star-/.test(h)?'#stars':h};   // the glossary and stars directory are one page each
window.addEventListener('pagehide',()=>{flushAllLists();flushPreBufs(null,true)});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){flushAllLists();flushPreBufs(null,true)}});
let navFresh=false;   // a player link was clicked: always a new page, opened at the top (even if it's the page you were on before this one)
document.addEventListener('click',e=>{const a=e.target.closest?.('a[href^="#player-"]');if(a&&!a.classList.contains('back')&&a.getAttribute('href')!==location.hash)navFresh=true},true);
window.addEventListener('hashchange',()=>{flushAllLists();flushPreBufs(teamPageOf(route()),false);const h=location.hash||'#home',top=navStack[navStack.length-1],fresh=navFresh;navFresh=false;
  if(navReplace||navKey(h)===navKey(top.h)){navReplace=false;top.h=h;return}
  const prev=navStack[navStack.length-2];
  if(!fresh&&prev&&navKey(prev.h)===navKey(h)){navStack.pop();prev.h=h;render.backY=(/^#block-/.test(top.h)&&/^#list-/.test(h))||(/^#teamblock-/.test(top.h)&&/^#(?:team|roster|games)-/.test(h))?0:prev.y;return}   // (from a stat block back to its list or team: the top of the page)   // went back (the Back button, the browser's back or a link to it)
  top.y=window.scrollY;navStack.push({h,y:0});if(navStack.length>60)navStack.splice(0,navStack.length-60)});
const NAV_NAMES={home:'Home',standings:'Standings',fixtures:'Matches',teams:'Teams',playoffs:'Playoffs',stats:'Statistics','stats-skills':'Skills & Players','stats-teams':'Teams & Meta','stats-awards':'Honours',leaders:'Leaders',records:'Records',lists:'Team lists',skills:'Skill glossary',stars:'Star Players',rules:'Rules Guide','rules-naf':'NAF Competitive','rules-downloads':'Downloads',training:'Training ground',members:'Coaches',league:'League',news:'All news',profile:'Profile'};
function navLabel(h){   // what to call the page at hash h on a back button ('' when it can't be named)
  const m=String(h).replace(/^#/,'');let r;
  if(r=m.match(/^race-([a-z-]+)$/))return TEAMS[r[1]]?.n||'';
  if(r=m.match(/^rule-([a-z0-9-]+)$/))return (typeof BBRules!=='undefined'&&BBRules.ruleTitle(r[1]))||'Rules';
  if(r=m.match(/^(team|roster|games)-(.+)$/))return T(r[2])?tname(r[2]):'';
  if(r=m.match(/^(match|pre|live|post)-(.+)$/))return M(r[2])?'Match':'';
  if(r=m.match(/^player-(.+)$/))return P(r[1])?.name||'';
  if(r=m.match(/^news-(.+)$/))return 'News';
  if(r=m.match(/^list-(.+)$/))return 'Team list';
  if(r=m.match(/^(block|teamblock)-(.+)$/))return 'Stat block';
  if(r=m.match(/^skill-(.+)$/))return 'Skill glossary';
  if(r=m.match(/^star-(.+)$/))return 'Star Players';
  if(r=m.match(/^lfx-(.+)$/))return S.lfx.has(r[1])?'Team list one-off':'';
  if(r=m.match(/^coach-(.+)$/))return memberOf(r[1])?.name||'Coach';
  return NAV_NAMES[m||'home']||'';
}
function backBtn(href,label){   // back to the page you came from; href/label: where it goes when you arrived here directly
  const prev=navStack[navStack.length-2],cur=navStack[navStack.length-1],l=prev&&navKey(cur.h)===navKey(location.hash||'#home')?navLabel(prev.h):'';
  return `<p><a href="${esc(l?prev.h:href)}" class="btn sm back">← ${esc(l||label)}</a></p>`;
}
function route(){const h=(location.hash||'#home').slice(1);const rc=h.match(/^race-([a-z-]+)$/);if(rc)return {v:'race',id:rc[1]};const rl=h.match(/^rule-([a-z0-9-]+)$/);if(rl)return rl[1]==='skills-traits'?{v:'skills'}:{v:'rule',id:rl[1]};const co=h.match(/^coach-([A-Za-z0-9_-]+)$/);if(co)return {v:'coach',id:co[1]};/* the old skills chapter is now the glossary */const m=h.match(/^(team|roster|games|match|player|list|lfx|pre|live|post|news|block|teamblock|skill|star)-([a-z0-9_-]+)$/i);return m?{v:m[1],id:m[2]}:{v:h||'home'}}
function render(){
  if(listDrag||homeDrag||rosterDrag||dragSettling||window.__TR?.isDrag?.()){schedule.later=true;return}
  if(homeEdit&&route().v!=='home'){homeEdit=false;homeDraft=null}
  {const r0=route();if((r0.v==='list'||r0.v==='block')&&S.data.lists.has(r0.id))varRemember(S.data.lists.get(r0.id))}   // this team's variant to open next time
  const c=cfg();$('#lgSeason').textContent=derive().view||c.season||'';document.title=(c.name||'Blood Bowl League');
  renderWho();renderSide();syncEvSub();
  const nLive=[...S.data.matches.values()].filter(m=>m.live&&m.live.on).length+[...S.lfx.values()].filter(lfxLive).length,fa=document.querySelector('#tabs a[href="#fixtures"]');if(fa)fa.innerHTML='Matches'+(nLive?'<span class="tlive" title="A match is being played now"><span class="sr"> (live)</span></span>':'');const mt=$('#navToggle');if(mt)mt.classList.toggle('haslive',!!nLive);
  const pend=isAdm()?[...S.data.members.keys()].filter(id=>roleOf(id)==='pending').length:0,ca=document.querySelector('#tabs a[href="#members"]');if(ca)ca.innerHTML='Coaches'+(pend?`<span class="tcount" title="${pend} sign-up${pend===1?'':'s'} waiting">${pend}</span>`:'');
  const r=route();
  if(phaseRedirect(r))return;
  const isBlk=r.v==='block'||r.v==='teamblock';
  {const b=isBlk?'1':'';if((document.documentElement.dataset.blk||'')!==b){if(b)document.documentElement.dataset.blk=b;else delete document.documentElement.dataset.blk}}
  // match-flow full-screen layout on pre-game, live (including live team-list friendlies) and post-game pages
  {const fm=['pre','live','post'].includes(r.v)&&M(r.id),lfxOn=r.v==='lfx'&&lfxLive(S.lfx.get(r.id));
   const fl=fm&&T(fm.home)&&T(fm.away)?r.v:lfxOn?'live':'';
   if((document.documentElement.dataset.flow||'')!==fl){if(fl)document.documentElement.dataset.flow=fl;else delete document.documentElement.dataset.flow}
   const sk=fl==='live'&&lvFantasyOn()?'fantasy':'';
   if((document.documentElement.dataset.lvskin||'')!==sk){if(sk){loadFantasyFonts();document.documentElement.dataset.lvskin=sk}else delete document.documentElement.dataset.lvskin}
   syncWakeLock((r.v==='live'&&!!fm&&mPhase(fm)==='live')||lfxOn)}
  const tab=r.v==='team'||r.v==='roster'||r.v==='games'||r.v==='player'||r.v==='race'||r.v==='teamblock'?'teams':r.v==='match'||r.v==='lfx'||r.v==='pre'||r.v==='live'||r.v==='post'?'fixtures':r.v==='list'||r.v==='block'?'lists':r.v==='records'||r.v==='leaders'||r.v==='stats'||r.v==='stats-skills'||r.v==='stats-teams'||r.v==='stats-awards'?'stats':r.v==='profile'||r.v==='coach'?'members':r.v==='news'?'home':r.v==='rule'||r.v==='rules-naf'||r.v==='rules-downloads'||r.v==='skills'||r.v==='skill'||r.v==='stars'||r.v==='star'?'rules':r.v;
  for(const a of document.querySelectorAll('#tabs a,#homeLink')){if(a.getAttribute('href')==='#'+tab)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}
  fitNav();renderBnav(tab,r,nLive,pend);
  const app=$('#app');
  if(S.failed){app.innerHTML=SA?'<div class="empty">Couldn\'t connect to the league database. If you\'re setting the site up, check the settings in fb-config.js (setup guide, step 4).</div>':'<div class="empty">League data can\'t be loaded in this view.</div>';return}
  if(S.ready.size<COLS.length){app.innerHTML=`<p class="mute">${S.slow?'League data can\'t be reached yet. It will appear here as soon as it loads.':'Loading the league…'}</p>`;return}
  const y=window.scrollY,same=render.last===location.hash;
  if(r.v==='skill'&&!same){glossQ='';glossCat='';render.goto='skill-'+r.id}   // a link to one skill: show it, whatever was being searched
  if(r.v==='star'&&!same){starsQ='';starsRace='';render.goto='star-'+r.id}
  let html;
  const lazyView=(k,lbl)=>{loadMod(k).then(()=>schedule()).catch(()=>toast('Could not load '+lbl+'.'));return `<div class="empty">Loading ${lbl}…</div>`};
  try{
    if(['rule','rules','rules-naf','rules-downloads'].includes(r.v)&&typeof BBRules==='undefined'&&LAZY_MODS.rules)html=lazyView('rules','rules');
    else if(r.v==='training'&&!window.__TR&&LAZY_MODS.training)html=lazyView('training','training pitch');
    else html=r.v==='news'&&r.id?vNewsItem(r.id):r.v==='team'?vTeam(r.id):r.v==='roster'?vTeam(r.id,'roster'):r.v==='games'?vTeam(r.id,'games'):r.v==='match'?vMatch(r.id):r.v==='race'?vRace(r.id):r.v==='rule'?BBRules.renderChapter(r.id,backBtn('#rules','Rules Guide')):r.v==='records'?vRecords():r.v==='player'?vPlayer(r.id):r.v==='list'?vList(r.id):r.v==='block'?vListBlock(r.id):r.v==='skill'?vSkills(r.id):r.v==='star'?vStars(r.id):r.v==='teamblock'?vTeamBlock(r.id):r.v==='lfx'?vLfx(r.id):r.v==='pre'?vPre(r.id):r.v==='live'?vLive(r.id):r.v==='post'?vPost(r.id):r.v==='coach'?vCoach(r.id):
      ({news:vNews,profile:vProfile,members:vMembers,home:vHome,standings:vStandings,fixtures:vFixtures,teams:vTeams,playoffs:vPlayoffs,stats:()=>vStats('overview'),'stats-skills':()=>vStats('skills'),'stats-teams':()=>vStats('teams'),'stats-awards':()=>vStats('awards'),leaders:vLeaders,lists:vLists,league:vLeague,skills:vSkills,stars:vStars,rules:()=>BBRules.renderGuide(),'rules-naf':()=>BBRules.renderNaf(),'rules-downloads':()=>BBRules.renderDownloads(),training:()=>window.__TR.vTraining()}[r.v]||vHome)();
    if(['home','standings','fixtures','playoffs','stats','stats-skills','stats-teams','stats-awards','leaders'].includes(r.v))html=pastNote()+html;
    if(SA&&S.me.id&&!S.me.owner&&!memberOf(S.me.id)&&!dlg.open){let asked=false;try{asked=sessionStorage.getItem('tbb-asked-'+S.me.id)==='1';sessionStorage.setItem('tbb-asked-'+S.me.id,'1')}catch{}
      if(!asked)setTimeout(()=>{if(!dlg.open&&!memberOf(S.me.id))signUpForm()},300)}   // new account: set up the coach right away (it can be skipped)
  }catch(e){console.error(e);html='<div class="empty">Something went wrong drawing this page.</div>'}
  $('#seasBtn')?.classList.toggle('past',!!derive().view);
  const ae=document.activeElement,fid=ae&&app.contains(ae)&&ae.id?ae.id:null,sel0=fid&&typeof ae.selectionStart==='number'?[ae.selectionStart,ae.selectionEnd]:null;
  const hadLast=!!render.last,mSnap=same?snapMotionBefore(app):null;
  app.innerHTML=(r.v==='home'||isBlk?'':roleNote())+(S.slow?'<p class="note warn small" style="margin-bottom:14px">Showing saved data; the latest changes may not have arrived yet.</p>':'')+(!isBlk&&S.ro?`<p class="note small" style="margin-bottom:14px">${SA?"You can view the league, but your account isn't allowed to change it. If you've just been approved, reload the page.":'You can view the league, but this page is view-only for you. Ask the commissioner to share it with you with edit access.'}</p>`:'')+html;
  if(!same&&hadLast){app.classList.remove('view-in');void app.offsetWidth;app.classList.add('view-in')}
  const by=render.backY;render.backY=null;if(same)window.scrollTo(0,y);else window.scrollTo(0,by??0);
  if(render.goto&&!same){const el=document.getElementById(render.goto);render.goto=null;if(el){if(el.tagName==='DETAILS')el.open=true;el.scrollIntoView({block:'start'})}}
  if(same&&fid){const el=document.getElementById(fid);if(el){el.focus({preventScroll:true});if(sel0)try{el.setSelectionRange(sel0[0],sel0[1])}catch{}}}
  render.last=location.hash;hydratePics();abbrPass(app);skillPass(app);if(r.v==='skills'||r.v==='skill')glossFilter();if(r.v==='stars'||r.v==='star')starsFilter();renderCalSide(r);fitTeamNames();
  applyMotionAfter(app,same,hadLast,mSnap);
}
window.addEventListener('hashchange',()=>{if(dlg.open)closeDlg();moreOpen(false);for(const k in liveUi)liveUi[k].drawer=false;schedule()});
{const tt=$('#toTop');if(tt){const syncTop=()=>tt.classList.toggle('on',window.scrollY>480&&!dlg.open);window.addEventListener('scroll',syncTop,{passive:true});tt.addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));syncTop()}}

