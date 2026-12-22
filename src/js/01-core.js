/* ---------- helpers ---------- */
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{const n=Number(v);return Number.isFinite(n)?n:0};
const int0=v=>Math.max(0,Math.trunc(num(v)));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const addDays=(s,n)=>{const [y,m,d]=s.split('-').map(Number);const t=new Date(y,m-1,d+n);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')};
const isDate=validMatchDate;
/* "30.12." / "12/30": the date without the year, for tight spots on phones */
const fmtDay=s=>{if(!isDate(s))return '';const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString(undefined,{day:'numeric',month:'numeric'})};
/* team name acronym from capital letters when a multi-word team name is too long for a tight/aligned slot */
function teamAcronym(name){
  const s=String(name||'').trim();if(!s)return '';
  const words=s.split(/\s+/).filter(Boolean);
  if(words.length<2)return '';
  const hasLower=/\p{Ll}/u.test(s);
  let acr='';
  if(hasLower){
    for(const w of words){
      const ups=w.match(/\p{Lu}/gu);
      if(!ups)continue;
      if(!/\p{Ll}/u.test(w)&&ups.length>3)acr+=ups[0];
      else acr+=ups.join('');
    }
  }else{
    acr=words.map(w=>(w.match(/\p{Lu}/u)||[''])[0]).join('');
  }
  if(acr.length<2){
    acr=words.map(w=>(w.match(/\p{L}/u)||[''])[0].toUpperCase()).join('');
  }
  acr=acr.slice(0,6);
  return acr.length>=2&&acr.length<s.length?acr:'';
}
function tDisp(name){
  const s=String(name||'').trim();if(!s)return '';
  const acr=teamAcronym(s);
  if(!acr)return esc(s);
  return `<span class="tname-fit" aria-label="${esc(s)}"><span class="tn-full">${esc(s)}</span><span class="tn-acr" aria-hidden="true">${esc(acr)}</span></span>`;
}
/* team names in the hero "Next:" pill: full names stay visible whenever they fit; fitTeamNames() swaps the longest multi-word name to its acronym only if the pill would clip or wrap */
const pillNames=(a,b)=>{
  const L=[String(a||'').length,String(b||'').length],long=L[0]>=L[1]?0:1,both=L[0]>12&&L[1]>12;
  return [a,b].map((n,i)=>{
    const hasAcr=!!teamAcronym(n);
    return `<b style="flex-shrink:${both?1:i===long?1000:0}${L[i]>8&&!hasAcr?';min-width:4em':''}">${tDisp(n)}</b>`;
  });
};
function tnLines(fullEl){
  const rs=fullEl.getClientRects();if(rs.length<=1)return rs.length;
  let n=1,y=rs[0].top;
  for(let i=1;i<rs.length;i++)if(rs[i].width>0.5&&Math.abs(rs[i].top-y)>4){n++;y=rs[i].top}
  return n;
}
function tnClips(el){
  for(let cur=el.parentElement;cur&&cur!==document.body;cur=cur.parentElement){
    const cs=getComputedStyle(cur);
    if(cs.display==='inline'||cur.clientWidth<=0)continue;
    if(cs.overflowX==='hidden'||cs.overflowX==='clip'||cs.textOverflow==='ellipsis'){
      if(cur.scrollWidth>cur.clientWidth+2)return true;
      break;
    }
    if(cur.matches?.('td,th,a,button,.tm,.cgn,.fxn,.tnn,.rsn,.smvs,.vs,.tl2,.lv-mt-nm'))break;
  }
  return false;
}
function fitTeamNames(root=document){
  const fits=[...root.querySelectorAll('.tname-fit')];
  if(!fits.length)return;
  const vis=el=>{const cs=getComputedStyle(el);return cs.visibility!=='hidden'&&(el.offsetParent!==null||cs.position==='fixed')};
  const setAcr=el=>{el.classList.add('is-acr');const f=el.querySelector('.tn-full')?.textContent;if(f)el.title=f};
  for(const el of fits){el.classList.remove('is-acr');el.removeAttribute('title')}
  const handled=new Set();
  const byLen=list=>list.slice().sort((a,b)=>(b.querySelector('.tn-full')?.textContent.length||0)-(a.querySelector('.tn-full')?.textContent.length||0));
  const collapseGroup=(box,isBad)=>{
    if(!vis(box))return;
    const list=[...box.querySelectorAll('.tname-fit')];
    for(const el of list)handled.add(el);
    if(!list.length||!isBad())return;
    for(const el of byLen(list)){
      setAcr(el);
      if(!isBad())break;
    }
  };
  // 1. Hero "Next:" single-line pill: collapse longest name first, only if clipping/wrapping/overflowing
  for(const a of root.querySelectorAll('.heronext'))collapseGroup(a,()=>{
    const r=a.getBoundingClientRect(),bar=a.parentElement?.getBoundingClientRect();
    if(bar&&(r.right>bar.right+1||r.left<bar.left-1))return true;
    if(r.height>44||a.scrollWidth>a.clientWidth+1)return true;
    for(const b of a.querySelectorAll('b')){const g=document.createRange();g.selectNodeContents(b);if(g.getBoundingClientRect().width>b.getBoundingClientRect().width+0.5)return true}
    return false;
  });
  // 2. Live match top banner: only collapse if the single-line score row overflows or wraps
  for(const bar of root.querySelectorAll('.livebar'))collapseGroup(bar,()=>{
    const row=bar.querySelector('.lt > b');
    return bar.scrollWidth>bar.clientWidth+2||(row&&(row.scrollWidth>row.clientWidth+2||row.getBoundingClientRect().height>40));
  });
  // 3. Sidebar "Your upcoming matches": keep full names on one line when they fit
  for(const vs of root.querySelectorAll('.smine .smvs'))collapseGroup(vs,()=>{
    if(vs.scrollWidth>vs.clientWidth+2)return true;
    const ks=[...vs.children].map(c=>c.getBoundingClientRect()).filter(r=>r.width>0&&r.height>0);
    if(ks.length&&Math.max(...ks.map(r=>r.bottom))-Math.min(...ks.map(r=>r.top))>28)return true;
    return [...vs.querySelectorAll('.tname-fit:not(.is-acr) .tn-full')].some(f=>tnLines(f)>1);
  });
  // 4. Match timeline legend & H2H rows: only collapse if a team name wraps or overflows
  for(const leg of root.querySelectorAll('.mtl-leg'))collapseGroup(leg,()=>leg.scrollWidth>leg.clientWidth+2||[...leg.querySelectorAll('.tname-fit:not(.is-acr) .tn-full')].some(f=>tnLines(f)>1));
  for(const a of root.querySelectorAll('.h2list a'))collapseGroup(a,()=>a.scrollWidth>a.clientWidth+2||[...a.querySelectorAll('.tname-fit:not(.is-acr) .tn-full')].some(f=>tnLines(f)>1));
  // 5. Individual slots: scoreboards (.big.mhead), fixture rows (.fx) and full standings (.stand-tbl outside .hstand) comfortably wrap to 2 lines
  //    and only swap when clipping, overflowing, or stacking to 3+ lines; compact front-page standings (.hstand .stand-tbl) and compact single-row slots swap if clipping or wrapping >1 line
  for(const el of fits){
    if(handled.has(el)||!vis(el))continue;
    const full=el.querySelector('.tn-full');if(!full)continue;
    const maxL=el.closest('.big.mhead,.fx')||(el.closest('.stand-tbl')&&!el.closest('.hstand'))?2:1;
    const host=el.closest('.big.mhead,.fx,.cgame,.rsres a,.bracket .tm');
    const hostOver=host&&host.scrollWidth>host.clientWidth+2;
    if(tnClips(el)||hostOver||tnLines(full)>maxL)setAcr(el);
  }
  // 6. Standings table scroll wrapper: if a table still horizontally overflows, collapse longest team name(s) that actually reduce width until it fits
  for(const tbl of root.querySelectorAll('.stand-tbl')){
    const sc=tbl.closest('.scroll');if(!sc||!vis(tbl)||sc.scrollWidth<=sc.clientWidth+2)continue;
    for(const el of byLen([...tbl.querySelectorAll('.tname-fit:not(.is-acr)')])){
      const before=sc.scrollWidth;
      setAcr(el);
      if(sc.scrollWidth>=before){el.classList.remove('is-acr');el.removeAttribute('title')}
      if(sc.scrollWidth<=sc.clientWidth+2)break;
    }
  }
}
const fmtDate=s=>{if(!isDate(s))return '';const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})};
const fmtK=k=>Math.round(num(k)).toLocaleString('en-US')+'k';
const sign=n=>n>0?'+'+n:String(n);
const ord=n=>{const s=['th','st','nd','rd'],v=n%100;return n+(s[(v-20)%10]||s[v]||s[0])};
const col=(c,f)=>/^#[0-9a-fA-F]{6}$/.test(c||'')?c:f;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const LAZY_MODS=/*@LAZY@*/{};
const _modP={};
function loadMod(k){
  if(k==='rules'&&typeof BBRules!=='undefined')return Promise.resolve();
  if(k==='pdf'&&typeof BBRosterPDF!=='undefined')return Promise.resolve();
  if(k==='training'&&window.__TR)return Promise.resolve();
  const url=LAZY_MODS[k];if(!url)return Promise.resolve();
  return _modP[k]||(_modP[k]=new Promise((res,rej)=>{
    const sc=document.createElement('script');sc.src=url;
    sc.onload=()=>res();sc.onerror=()=>{delete _modP[k];rej(new Error('Could not load '+k))};
    document.head.appendChild(sc);
  }));
}

const DEF={name:'Blood Bowl League',season:'Season 1',ptsW:3,ptsD:1,ptsL:0,ptsConc:0,bTd:0,bTdN:3,bCas:0,bCasN:3,bShut:0,bClose:0,tb:['tdd','casd','tdf','none'],rosterMax:16,startTr:1000,
  spp:{td:3,cas:2,cp:1,int:2,ttm:1,land:1,mvp:4,bruteTd:2,bruteCas:3},
  adv:{rp:[3,4,6,8,10,15],cp:[6,8,12,16,20,30],cs:[10,12,16,20,24,34],rc:[14,16,20,24,28,38]},
  val:{p:20,pe:30,s:40,se:50,ma:20,st:60,ag:30,pa:20,av:10},
  staff:{apo:50,asst:10,cheer:10},notice:'',rules:''};
const TBK={tdd:{n:'Touchdown difference',f:x=>x.tf-x.ta},casd:{n:'Casualty difference',f:x=>x.cf-x.ca},tdf:{n:'Touchdowns scored',f:x=>x.tf},casf:{n:'Casualties caused',f:x=>x.cf},tda:{n:'Fewest touchdowns conceded',f:x=>-x.ta},wins:{n:'Most wins',f:x=>x.w},h2h:{n:'Head-to-head points',f:x=>x.h2h}};
const PRESETS={bb25:{n:'Third Season league: win 3, draw 1, loss 0',ptsW:3,ptsD:1,ptsL:0,ptsConc:0},t520:{n:'Tournament: win 5, draw 2, loss 0',ptsW:5,ptsD:2,ptsL:0,ptsConc:0},t210:{n:'Classic: win 2, draw 1, loss 0',ptsW:2,ptsD:1,ptsL:0,ptsConc:0}};
const TRACKS={rp:'Random primary skill',cp:'Chosen primary skill',cs:'Chosen secondary skill',rc:'Random characteristic (or skill chosen instead)'};
const VTYPES={p:'Primary skill',pe:'Primary skill (elite)',s:'Secondary skill',se:'Secondary skill (elite)',ma:'+1 MA',st:'+1 ST',ag:'+1 AG',pa:'+1 PA',av:'+1 AV'};
const STAT_VT=new Set(['ma','st','ag','pa','av']);
/* Characteristic limits (Blood Bowl Second/Third Season): best MA 9, ST 8, AG 1+, PA 1+, AV 11+; worst MA 1, ST 1, AG 6+, PA 6+, AV 3+.
   A characteristic can be improved at most twice. */
const LIM={ma:[1,9],st:[1,8],ag:[1,6],pa:[1,6],av:[3,11]};
/* Random characteristic table (Third Season, D8): on any result a primary or secondary skill can be taken instead. */
const RC_ROLL=r=>r>=8?['ma','st','ag','pa','av']:r===7?['ag','st']:r===6?['ag','ma']:r===5?['ma','pa']:r>=3?['av','ma','pa']:r===2?['av','pa']:r===1?['av']:[];
const RC_TXT=r=>{const a=RC_ROLL(r).map(k=>k.toUpperCase());return r>=8?'improve any characteristic':`improve ${a.slice(0,-1).join(', ')}${a.length>1?' or ':''}${a[a.length-1]}`};
const clampStat=(k,v)=>Math.min(LIM[k][1],Math.max(LIM[k][0],int0(v)||LIM[k][0]));
const INJ={bh:'Badly Hurt',sh:'Seriously Hurt (MNG)',si:'Serious Injury (NI + MNG)','li-av':'Lasting Injury: −1 AV','li-ma':'Lasting Injury: −1 MA','li-pa':'Lasting Injury: −1 PA','li-ag':'Lasting Injury: −1 AG','li-st':'Lasting Injury: −1 ST',dead:'Dead'};
const INJ_ROLL={bh:'1–8',sh:'9–10',si:'11–12','li-av':'13–14, D6 1–2','li-ma':'13–14, D6 3','li-pa':'13–14, D6 4','li-ag':'13–14, D6 5','li-st':'13–14, D6 6',dead:'15–16'};
const injOpts=()=>Object.entries(INJ).map(([k,l])=>[k,`${INJ_ROLL[k]}: ${l}`]);
/* Casualty table (D16): Third Season: 1-8 Badly Hurt, 9-10 Seriously Hurt, 11-12 Serious Injury, 13-14 Lasting Injury (D6), 15-16 Dead.
   Lasting Injury (D6): 1-2 Head Injury −1 AV, 3 Smashed Knee −1 MA, 4 Broken Arm −1 PA, 5 Dislocated Hip −1 AG, 6 Broken Shoulder −1 ST. */
const CAS_ROLL=r=>r<=8?'bh':r<=10?'sh':r<=12?'si':r<=14?'li':'dead';
const LI_ROLL=r=>r<=2?['li-av','Head Injury']:r===3?['li-ma','Smashed Knee']:r===4?['li-pa','Broken Arm']:r===5?['li-ag','Dislocated Hip']:['li-st','Broken Shoulder'];
const MNG_KINDS=new Set(['sh','si','li-av','li-ma','li-pa','li-ag','li-st']);
const STATKEYS=['td','cas','cp','int','ttm','land','mvp'];
const STATLBL={td:'TD',cas:'CAS',cp:'CP',int:'INT',ttm:'TTM',land:'Landed',mvp:'MVP'};

/* ---------- state ---------- */
const COLS=['league','teams','players','matches','ledger','brackets','lists','members','roles'];
const S={lfx:new Map(),me:{id:null,owner:false},dl:null,db:null,user:null,canWrite:null,admin:null,ro:false,ready:new Set(),failed:false,slow:false,data:{}};
for(const c of COLS)S.data[c]=new Map();
S.log=new Map();S.news=new Map();S.memberMeta=new Map();
let ver=0,D=null,dVer=-1;
/* roles: the page owner is always an admin; everyone else signs up and is approved (coach) or promoted (admin) */
const SA=!!(window.__auth&&window.__auth.standalone);
const live=()=>!S.ro&&!!S.db&&S.canWrite!==false;
const memberOf=id=>id?S.data.members.get(id):null;
const memberMetaOf=id=>id?S.memberMeta.get(id):null;
const roleOf=id=>{if(!id)return 'none';if(id===S.me.id&&S.me.owner)return 'admin';const m=memberOf(id);if(m&&m.owner)return 'admin';const r=S.data.roles.get(id)?.role;return r==='admin'||r==='coach'||r==='removed'?r:(m?'pending':'none')};
const myRole=()=>S.me.owner?'admin':roleOf(S.me.id);
const isAdm=()=>live()&&myRole()==='admin';
const isCoach=()=>live()&&(myRole()==='admin'||myRole()==='coach');
const canTeam=id=>isAdm()||(isCoach()&&!!T(id)&&T(id).ownerId===S.me.id);
const canMatch=m=>!!m&&(isAdm()||(isCoach()&&(canTeam(m.home)||canTeam(m.away))));
const canList=L=>!!L&&(isAdm()||(isCoach()&&L.ownerId===S.me.id));
const myTeams=()=>[...S.data.teams.values()].filter(t=>S.me.id&&t.ownerId===S.me.id);
const writer=isCoach,adminUI=isAdm;
const ROLEN={admin:'Admin',coach:'Coach',pending:'Waiting for approval',removed:'Not approved',none:'Not signed up'};
const mName=id=>memberOf(id)?.name||'Unknown coach';
const lg=()=>S.data.league.get('main')||{};
const started=()=>lg().started===true;   // league officially started: teams locked in
const teamLocked=t=>started()||!!(t&&t.locked);   // team finished building: league started or locked early for pre-season friendlies
const sppOf=(c,k,brute)=>k==='td'?(brute?c.spp.bruteTd:c.spp.td):k==='cas'?(brute?c.spp.bruteCas:c.spp.cas):num(c.spp[k]);
const EVN={td:'Touchdown',cas:'Casualty caused',cp:'Completed pass',int:'Interception',ttm:'Team-mate throw',land:'Safe landing',mvp:'MVP award'};
function cfg(){const l=lg(),o={...DEF,...l};for(const k of ['spp','adv','val','staff'])o[k]={...DEF[k],...(l[k]||{})};return o}
const T=id=>S.data.teams.get(id);
const P=id=>S.data.players.get(id);
const tname=id=>T(id)?.name||'Deleted team';
const raceOf=id=>{const t=T(id);return t?String(t.race||TEAMS[t.raceKey]?.n||''):''};
const raceTag=id=>{const r=raceOf(id);return r?`<span class="trace">(${esc(r)})</span>`:''};   // "(Norse)" with a team name where nothing else shows the race; on its own line under the name in match rows and scoreboards
const kindOf=m=>m.kind||'league';

const preTimers={},preFlushing={};let preResetting=false;
function toast(msg,o={}){const t=$('#toast');t.textContent=msg;toast.undo=o.undo||null;toast.undoTid=o.undo?(o.tid||null):null;
  if(o.undo){const b=document.createElement('button');b.type='button';b.id='undoBtn';b.textContent='Undo';t.append(' ',b)}
  t.classList.toggle('u',!!o.undo);t.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(()=>{t.classList.remove('on','u');toast.undo=null;toast.undoTid=null},o.undo?8000:3800)}
document.addEventListener('click',e=>{if(e.target.id!=='undoBtn'||!toast.undo)return;const f=toast.undo,ut=toast.undoTid;toast.undo=null;toast.undoTid=null;$('#toast').classList.remove('on','u');if(ut&&preFlushing[ut])return;Promise.resolve(f()).catch(fail)});
async function copyText(txt,ok='Copied.',title='Copy text'){try{await navigator.clipboard.writeText(txt);toast(ok)}catch{openDlg(title,`<p class="small">Copy this text:</p><textarea readonly style="min-height:240px">${esc(txt)}</textarea>`,{submit:''})}}
const matchInds=(t,mid)=>(t?.inducements||[]).filter(x=>!mid||!x.mid||x.mid===mid);
const srSpan=sr=>{if(!sr)return '';const info=typeof starSrInfo==='function'?starSrInfo(sr):null;return info?`<span class="star-sr sr-pop" role="button" tabindex="0" data-srpop="${esc(info.k)}" title="Tap to see special rule">★ ${esc(sr)}</span>`:`<span class="star-sr">★ ${esc(sr)}</span>`};
const starStatRowHtml=p=>`<div class="sp-stats">${p.lbl?`<span class="sp-pnm">${esc(p.lbl)}</span>`:''}<span class="sp-stat"><i>MA</i><b>${p.ma}</b></span><span class="sp-stat"><i>ST</i><b>${p.st}</b></span><span class="sp-stat"><i>AG</i><b>${tgt(p.ag)}</b></span><span class="sp-stat"><i>PA</i><b>${tgt(p.pa)}</b></span><span class="sp-stat"><i>AV</i><b>${p.av}+</b></span></div>`;
const starProfsHtml=sp=>sp.pair
  ?sp.pair.map(mp=>`${starStatRowHtml({...mp,lbl:mp.n})}<div class="sp-sk">${esc(mp.sk)}</div>`).join('')+`<div class="sp-sk">${srSpan(sp.sr)}</div>`
  :`${starStatRowHtml(sp)}<div class="sp-sk">${srSpan(sp.sr)}${sp.sk?`<span> · </span>${esc(sp.sk)}`:''}</div>`;
/* Undo: put documents back as they were. list = [[collection, id, previous document or null to delete]] */
const snap=o=>o?JSON.parse(JSON.stringify(o)):null;
async function restoreDocs(list){for(const [c,id,prev] of list){
  // only admins can delete treasury entries, so for everyone else an undo adds an entry that cancels it out
  if(c==='ledger'&&!isAdm()){if(prev)continue;const e=S.data.ledger.get(id);if(e&&num(e.amount))await put('ledger',uid(),{teamId:e.teamId,amount:-num(e.amount),note:'Undone: '+(e.note||'entry'),date:today(),at:Date.now()});continue}
  if(prev){const o=strip(prev);await put(c,id,o);
    if(c==='matches'&&o.kind==='lists'){S.data.matches.delete(id);S.lfx.set(id,{...o,id});ver++}
    else if(S.data[c]){if(c==='matches')S.lfx.delete(id);S.data[c].set(id,{...o,id});ver++}}
  else{await del(c,id);if(c==='matches')S.lfx.delete(id);if(S.data[c]){S.data[c].delete(id);ver++}}
  if(c==='teams'){clearTimeout(preTimers[id]);delete preTimers[id];if(prev?.preBuf)armPreFlush(id)}
}schedule()}
function undoToast(msg,list,what,tid){const at0=tid?num(T(tid)?.updatedAt):0;toast(msg,{tid,undo:async()=>{if(tid&&at0&&num(T(tid)?.updatedAt)!==at0)return toast("Can't undo: the team changed after this action.");await restoreDocs(list);toast('Undone.');logEv('Undid: '+(what||msg))}})}

/* ---------- writes ---------- */
async function withRetry(fn){
  for(let i=0;;i++){
    try{return await fn()}catch(e){
      const c=e&&e.code;
      if((c==='resource_exhausted'||c==='unavailable')&&i<3){await sleep(1200*(i+1)+Math.random()*400);continue}
      throw e}
  }
}
function fail(e){
  if(e?.user)return toast(e.user);
  const c=e&&e.code;
  if(c==='invalid_argument'){S.ro=true;toast(SA?"This change wasn't saved: your account isn't allowed to change it.":"This change wasn't saved: your access to this page doesn't allow editing league data.");schedule()}
  else if(c==='quota_exceeded')toast('Storage is full, so this wasn\'t saved: '+(e.message||''));
  else toast('Couldn\'t save just now. Please try again.');
}
async function put(colName,id,obj){if(!S.db)throw {code:'unavailable'};await withRetry(()=>S.db.doc(colName+'/'+id).set(obj))}
async function del(colName,id){if(!S.db)throw {code:'unavailable'};await withRetry(()=>S.db.doc(colName+'/'+id).delete())}
const strip=o=>{const c={...o};delete c.id;return c};

// Firestore map keys can come back in a different order. Compare actual
// fields, including nested dice and line-ups that don't bump updatedAt.
function sameRecord(a,b){
  if(a===b)return true;
  if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
  const keys=Object.keys(a);
  return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&sameRecord(a[k],b[k]));
}
async function saveMatchEdit(original,next,adjustments=[],teams=[],players=[]){
  const id=original.id,base=strip(original);
  const check=data=>{
    if(!data)bad('This match was deleted. Your changes were not saved.');
    if(!sameRecord(base,data))bad('This match changed while you were editing. Reopen it to review the latest version before saving.');
  };
  if(!canMatch(M(id)))bad(M(id)?'You can no longer edit this match.':'This match was deleted.');
  check(strip(M(id)));
  if(S.db.writeChecked){
    const extra=adjustments.map(([key,data])=>['ledger/'+key,data]);
    const guard=(collection,changes,label)=>{
      for(const [record,data] of changes){
        extra.push([collection+'/'+record.id,data,current=>{
          if(!sameRecord(strip(record),current))bad(label+' changed during the post-game. Review the latest numbers before saving.');
        }]);
      }
    };
    guard('teams',teams,'A team');
    guard('players',players,'A journeyman');
    await S.db.writeChecked('matches/'+id,check,next,extra);
  }else{
    // Single-file preview hosts provide only the basic document API.
    const snapshot=await S.db.doc('matches/'+id).get();
    check(snapshot.exists?snapshot.data():null);
    await put('matches',id,next);
    for(const [team,data] of teams)await put('teams',team.id,data);
    for(const [player,data] of players)await put('players',player.id,data);
    for(const [key,data] of adjustments)await put('ledger',key,data);
  }
  S.data.matches.set(id,{...next,id});
  for(const [team,data] of teams)S.data.teams.set(team.id,{...data,id:team.id});
  for(const [player,data] of players)S.data.players.set(player.id,{...data,id:player.id});
  for(const [key,data] of adjustments)S.data.ledger.set(key,{...data,id:key});
  ver++;schedule();
}

// A league fixture stops being disposable as soon as either coach starts it.
const untouchedFixture=m=>!!m&&!m.archived&&kindOf(m)==='league'&&m.status==='scheduled'&&
  !m.phase&&!m.pre&&!m.live&&!m.post&&!m.postState&&!m.postRolls&&!m.mvpRoll&&!m.forfeit&&!m.stats&&!m.injuries;
async function removeUntouchedFixture(m){
  const check=data=>{
    if(!untouchedFixture(data)||!sameRecord(strip(m),data))throw {changed:true};
  };
  try{
    if(S.db.writeChecked)await S.db.writeChecked('matches/'+m.id,check,null);
    else{
      const doc=await S.db.doc('matches/'+m.id).get();
      check(doc.exists?doc.data():null);
      await del('matches',m.id);
    }
    S.data.matches.delete(m.id);ver++;
    return true;
  }catch(e){if(e?.changed)return false;throw e}
}

/* ---------- derived data ---------- */
const fixtureTime=m=>m.date&&m.time?String(m.time).padStart(5,'0'):'99:99';
const cmpM=(a,b)=>String(a.date||'9999-12-31').localeCompare(b.date||'9999-12-31')||fixtureTime(a).localeCompare(fixtureTime(b))||num(a.round)-num(b.round)||num(a.createdAt)-num(b.createdAt)||String(a.id).localeCompare(String(b.id));
function mRes(m){if(m.conc==='home')return ['L','W'];if(m.conc==='away')return ['W','L'];const h=int0(m.hs),a=int0(m.as);return h>a?['W','L']:h<a?['L','W']:['D','D']}
function mWinner(m){if(m.conc==='home')return m.away;if(m.conc==='away')return m.home;const h=num(m.hs),a=num(m.as);if(h>a)return m.home;if(a>h)return m.away;return (m.winner===m.home||m.winner===m.away)?m.winner:null}
function buildStandings(c,playedSeason,winMatches,archivedOnly=false){
  const ts={},tS=id=>ts[id]||(ts[id]={id,p:0,w:0,d:0,l:0,tf:0,ta:0,cf:0,ca:0,pts:0,base:0,bonus:0,conc:0,h2h:0,form:[],all:{w:0,d:0,l:0},win:0});
  const ptsFor=(r,cc)=>cc?c.ptsConc:r==='W'?c.ptsW:r==='D'?c.ptsD:c.ptsL;
  for(const t of S.data.teams.values())tS(t.id);
  for(const m of winMatches||[]){tS(m.home).win+=num(m.winH);tS(m.away).win+=num(m.winA)}
  for(const m of playedSeason){
    const h=tS(m.home),a=tS(m.away),hs=int0(m.hs),as=int0(m.as),[rh,ra]=mRes(m);
    h.all[rh.toLowerCase()]++;a.all[ra.toLowerCase()]++;
    if(kindOf(m)==='league'){
      const cFree=!!m.post?.concFree;
      for(const [x,r,f,ag,cf,ca,cc] of [[h,rh,hs,as,int0(m.hcas),int0(m.acas),!cFree&&m.conc==='home'],[a,ra,as,hs,int0(m.acas),int0(m.hcas),!cFree&&m.conc==='away']]){
        x.p++;x[r.toLowerCase()]++;x.tf+=f;x.ta+=ag;x.cf+=cf;x.ca+=ca;x.form.push(r);x.base+=ptsFor(r,cc);if(cc)x.conc++;
        if(c.bTd&&!cc&&f>=c.bTdN)x.bonus+=c.bTd;if(c.bCas&&!cc&&cf>=c.bCasN)x.bonus+=c.bCas;if(c.bShut&&!cc&&ag===0)x.bonus+=c.bShut;if(c.bClose&&r==='L'&&!cc&&ag-f===1)x.bonus+=c.bClose}
    }
  }
  for(const x of Object.values(ts))x.pts=x.base+x.bonus;
  const lms=playedSeason.filter(m=>kindOf(m)==='league');
  const h2hPts=ids=>{const st=new Set(ids),o={};for(const id of ids)o[id]=0;for(const m of lms)if(st.has(m.home)&&st.has(m.away)&&m.home!==m.away){const [rh,ra]=mRes(m),cf=!!m.post?.concFree;o[m.home]+=ptsFor(rh,!cf&&m.conc==='home');o[m.away]+=ptsFor(ra,!cf&&m.conc==='away')}return o};
  const tbs=(Array.isArray(c.tb)?c.tb:DEF.tb).filter(k=>TBK[k]);
  const sortRows=rows=>{const g={};for(const r of rows)(g[r.pts]=g[r.pts]||[]).push(r);
    for(const grp of Object.values(g)){if(grp.length>1){const o=h2hPts(grp.map(r=>r.id));for(const r of grp)r.h2h=o[r.id]}else grp[0].h2h=0}
    return rows.sort((a,b)=>b.pts-a.pts||tbs.reduce((v,k)=>v||TBK[k].f(b)-TBK[k].f(a),0)||tname(a.id).localeCompare(tname(b.id)))};
  const eligible=Object.values(ts).filter(x=>T(x.id)&&((!archivedOnly&&!T(x.id).retired)||x.p>0)).map(x=>({...x}));
  const table=sortRows(eligible.map(x=>({...x})));
  return {ts,table,eligible,sortRows};
}
const mPlayAt=x=>num(x.post?.at)||num(x.endedAt)||num(x.updatedAt)||num(x.createdAt);
const cmpPlayedAsc=(a,b)=>(a.date||'0000-00-00').localeCompare(b.date||'0000-00-00')||(mPlayAt(a)-mPlayAt(b))||num(a.round)-num(b.round)||String(a.id).localeCompare(String(b.id));
function derive(){
  if(dVer===ver)return D;
  const c=cfg();
  const view=S.view&&[...S.data.matches.values()].some(m=>m.archived===S.view)||S.view&&seasonNames().includes(S.view)?S.view:'';
  const allMs=[...S.data.matches.values()].sort(cmpM),ms=allMs.filter(m=>view?m.archived===view:!m.archived);   // archived = from an earlier season; view = the season being looked at
  const allPlayed=allMs.filter(m=>m.status==='played'),played=ms.filter(m=>m.status==='played');
  const ps={},last={};
  const pS=id=>ps[id]||(ps[id]={gp:0,td:0,cas:0,cp:0,int:0,ttm:0,land:0,mvp:0,spp:0,inj:[],ni:0,mod:{ma:0,st:0,ag:0,pa:0,av:0},dead:false,mng:false});
  for(const m of allPlayed){
    for(const [pid,s] of Object.entries(m.stats||{})){
      const p=P(pid);const brute=!!(p&&T(p.teamId)?.brutes);const x=pS(pid);x.gp++;
      for(const k of STATKEYS)x[k]+=int0(s[k]);
      x.spp+=int0(s.td)*(brute?c.spp.bruteTd:c.spp.td)+int0(s.cas)*(brute?c.spp.bruteCas:c.spp.cas)+int0(s.cp)*c.spp.cp+int0(s.int)*c.spp.int+int0(s.ttm)*c.spp.ttm+int0(s.land)*c.spp.land+int0(s.mvp)*c.spp.mvp;
    }
    for(const j of m.injuries||[]){
      if(!INJ[j.kind])continue;const x=pS(j.pid);x.inj.push({kind:j.kind,mid:m.id,date:m.date});
      if(j.kind==='si')x.ni++;if(j.kind==='dead')x.dead=true;
      if(j.kind.startsWith('li-')){const st=j.kind.slice(3);x.mod[st]+=(st==='ag'||st==='pa')?1:-1}
    }
  }
  // Track each team's most recent current-season game in true chronological order so MNG clears between seasons and on same-day friendlies
  for(const m of allPlayed.filter(x=>!x.archived).sort(cmpPlayedAsc)){last[m.home]=m;last[m.away]=m}
  const gpT={};for(const m of allPlayed){gpT[m.home]=(gpT[m.home]||0)+1;gpT[m.away]=(gpT[m.away]||0)+1}
  for(const p of S.data.players.values()){   // events and injuries added by hand on the player page
    const brute=!!T(p.teamId)?.brutes;
    for(const e of Array.isArray(p.ev)?p.ev:[]){if(!STATKEYS.includes(e.k))continue;const n=Math.max(1,int0(e.n)),x=pS(p.id);x[e.k]+=n;x.spp+=n*sppOf(c,e.k,brute)}
    for(const j of Array.isArray(p.inj)?p.inj:[]){if(!INJ[j.kind])continue;const x=pS(p.id);x.inj.push({kind:j.kind,date:j.date||'',note:j.note||'',manual:true});
      if(j.kind==='si')x.ni++;if(j.kind==='dead')x.dead=true;
      if(j.kind.startsWith('li-')){const st=j.kind.slice(3);x.mod[st]+=(st==='ag'||st==='pa')?1:-1}
      if(MNG_KINDS.has(j.kind)&&j.mng!==false&&int0(j.gp)===(gpT[p.teamId]||0))x.mng=true}
  }
  // Injuries healed in an off-season (restRolls) stay in the history but no longer count.
  for(const p of S.data.players.values())for(const h of Array.isArray(p.healed)?p.healed:[]){const x=ps[p.id];if(!x)continue;
    if(h.k==='si')x.ni=Math.max(0,x.ni-1);else if(x.mod[h.k])x.mod[h.k]-=Math.sign(x.mod[h.k])}
  for(const [pid,x] of Object.entries(ps)){const p=P(pid);if(!p)continue;const lm=last[p.teamId];if(lm&&(lm.injuries||[]).some(j=>j.pid===pid&&MNG_KINDS.has(j.kind)))x.mng=true}
  const {ts,table,eligible,sortRows}=buildStandings(c,played,allPlayed,!!view);
  const divs=[...new Set(eligible.map(x=>(T(x.id).division||'').trim()))];
  const groups=divs.length>1||(divs.length===1&&divs[0])?divs.sort((a,b)=>(a===''?1:0)-(b===''?1:0)||a.localeCompare(b)).map(n=>({name:n||'No division',rows:sortRows(eligible.filter(x=>(T(x.id).division||'').trim()===n).map(x=>({...x})))})):[{name:'',rows:table}];
  const ledgerSum={};for(const e of S.data.ledger.values())ledgerSum[e.teamId]=(ledgerSum[e.teamId]||0)+num(e.amount);
  D={c,view,ms,played,allMs,allPlayed,ps,ts,table,groups,ledgerSum,last,gpT};dVer=ver;return D;
}
function standingsAt(m){
  const arch=m.archived||'',ms=[...S.data.matches.values()].filter(x=>x.status==='played'&&(arch?x.archived===arch:!x.archived)&&(x.id===m.id||cmpM(x,m)<=0)).sort(cmpM);
  return buildStandings(cfg(),ms,null,!!arch);
}
const pst=id=>derive().ps[id]||{gp:0,td:0,cas:0,cp:0,int:0,ttm:0,land:0,mvp:0,spp:0,inj:[],ni:0,mod:{ma:0,st:0,ag:0,pa:0,av:0},dead:false,mng:false};
function pDead(p){return pst(p.id).dead||p.status==='dead'}
function pActive(p){return !pDead(p)&&(p.status||'active')==='active'}
const hasLasting=id=>Object.values(pst(id).mod).some(v=>v);
function pTakesSlot(p){return pActive(p)||(!pDead(p)&&p.status==='retired')}
function pValue(p){return num(p.cost)+(p.adv||[]).reduce((s,a)=>s+num(a.value),0)}
function pSppFree(p){return pst(p.id).spp+num(p.sppAdj)-(p.adv||[]).reduce((s,a)=>s+num(a.spp),0)}
function pStats(p){
  const m=pst(p.id).mod,ad={ma:0,st:0,ag:0,pa:0,av:0};
  for(const a of p.adv||[])if(STAT_VT.has(a.vt))ad[a.vt]+=(a.vt==='ag'||a.vt==='pa')?-1:1;
  const hasPa=p.pa!==null&&p.pa!==''&&p.pa!==undefined&&num(p.pa)>0;
  return {ma:clampStat('ma',num(p.ma)+ad.ma+m.ma),st:clampStat('st',num(p.st)+ad.st+m.st),ag:clampStat('ag',num(p.ag)+ad.ag+m.ag),pa:hasPa?clampStat('pa',num(p.pa)+ad.pa+m.pa):(ad.pa<0?clampStat('pa',7+ad.pa+m.pa):null),av:clampStat('av',num(p.av)+ad.av+m.av),
    base:{ma:num(p.ma),st:num(p.st),ag:num(p.ag),pa:hasPa?num(p.pa):null,av:num(p.av)}};
}
const hasCaptainRule=rk=>hasRule(TEAMS[rk],'Team Captain');
const isBigGuyPos=(rk,pos)=>!!TEAMS[rk]?.p.find(q=>q.n===pos)?.bg;
const canBeCaptain=(t,p)=>!!t&&hasCaptainRule(t.raceKey)&&!!p&&pActive(p)&&!p.journeyman&&!isBigGuyPos(t.raceKey,p.posKey||p.pos);
const teamCaptainId=t=>t&&t.captainId&&canBeCaptain(t,P(t.captainId))?t.captainId:'';
const isTeamCaptain=p=>!!p&&teamCaptainId(T(p.teamId))===p.id;
function pSkills(p){const s=(p.skills||'').split(',').map(x=>x.trim()).filter(Boolean);for(const a of p.adv||[])if(!STAT_VT.has(a.vt)&&a.skill)s.push(a.skill.trim());if(isTeamCaptain(p)&&!s.some(x=>normSk(x)==='pro'))s.push('Pro');return s}
const pOrd=p=>p.ord!=null&&isFinite(p.ord)?num(p.ord):1e6+num(p.num);   // the order the coach dragged the players into; players added later go to the end, by number
const byRosterOrder=(a,b)=>pOrd(a)-pOrd(b)||num(a.num)-num(b.num)||String(a.name||'').localeCompare(String(b.name||''));
const roster=tid=>[...S.data.players.values()].filter(p=>p.teamId===tid).sort(byRosterOrder);
function activePreBuf(t){
  const b=t?.preBuf;
  if(!b||typeof b!=='object')return null;
  if(b.bid&&S.data.ledger.has(b.bid))return null;
  const pl=b.pl&&typeof b.pl==='object'?b.pl:{},st=b.st&&typeof b.st==='object'?b.st:{};
  if(!Object.keys(pl).length&&!Object.keys(st).length)return null;
  return {bid:String(b.bid||''),amt:num(b.amt),at:num(b.at),by:String(b.by||''),pl,st};
}
const preBufAmt=t=>activePreBuf(t)?.amt||0;
function teamWin(t,d){
  const skip=Array.isArray(t?.ledgerSince?.mids)&&t.ledgerSince.mids.length?new Set(t.ledgerSince.mids):null;
  if(!skip)return d.ts[t.id]?.win||0;
  let w=0;for(const m of d.allPlayed){if(skip.has(m.id))continue;if(m.home===t.id)w+=num(m.winH);if(m.away===t.id)w+=num(m.winA)}
  return w;
}
const preFlushMs=()=>Math.max(50,num(window.__preFlushMs)||60000);
const waitPreFlush=tid=>preFlushing[tid]||Promise.resolve();
const teamPageOf=r=>!r?null:['team','roster','games','teamblock'].includes(r.v)?(r.id||null):r.v==='player'?(P(r.id)?.teamId||null):null;
const STAFF_PLURAL={rerolls:'team re-rolls',assistants:'assistant coaches',cheerleaders:'cheerleaders',apothecary:'apothecary',fans:'dedicated fans'};
const staffPlural=k=>STAFF_PLURAL[k]||staffNoun(k);
function nextPreBuf(t,op){
  const prev=activePreBuf(t);
  const pl=prev?JSON.parse(JSON.stringify(prev.pl)):{},st=prev?JSON.parse(JSON.stringify(prev.st)):{};
  const bid=(prev&&prev.bid&&!S.data.ledger.has(prev.bid))?prev.bid:('pb_'+uid());
  if(op.kind==='pl'){
    if(!op.pid)return prev;
    const cur=pl[op.pid],amt=num(cur?.amt)+num(op.amt);
    if(amt===0)delete pl[op.pid];
    else pl[op.pid]={amt,name:String(op.name||cur?.name||'player'),pos:String(op.pos||cur?.pos||''),...(op.resign||cur?.resign?{resign:true}:{})};
  }else if(op.kind==='st'){
    if(!op.k)return prev;
    const cur=st[op.k],n=Math.trunc(num(cur?.n))+Math.trunc(num(op.d)),amt=num(cur?.amt)+num(op.amt);
    if(n===0&&amt===0)delete st[op.k];
    else st[op.k]={n,amt};
  }
  if(!Object.keys(pl).length&&!Object.keys(st).length)return null;
  let tot=0;for(const v of Object.values(pl))tot+=num(v.amt);for(const v of Object.values(st))tot+=num(v.amt);
  return {bid,amt:tot,at:Date.now(),by:S.me.id||'',pl,st};
}
function preBufParts(buf){
  const pl=Object.entries(buf.pl||{}).filter(([,v])=>v&&num(v.amt)!==0);
  const st=Object.entries(buf.st||{}).filter(([,v])=>v&&(Math.trunc(num(v.n))!==0||num(v.amt)!==0));
  const bought=[],refunded=[];
  const addPl=(list,entries)=>{
    const counts=new Map();
    for(const [pid,v] of entries){const p=P(pid),lbl=String(p?.pos||v.pos||p?.name||v.name||'player');counts.set(lbl,(counts.get(lbl)||0)+1)}
    for(const [lbl,n] of counts)list.push(n>1?`${n} × ${lbl}`:lbl);
  };
  addPl(bought,pl.filter(([,v])=>num(v.amt)<0));
  addPl(refunded,pl.filter(([,v])=>num(v.amt)>0));
  for(const [k,v] of st){
    const n=Math.trunc(num(v.n)),amt=num(v.amt);
    if(n>0)bought.push(k==='apothecary'?'Apothecary':n===1?staffNoun(k):`${n} ${staffPlural(k)}`);
    else if(n<0){const m=-n;refunded.push(k==='apothecary'?'Apothecary':m===1?staffNoun(k):`${m} ${staffPlural(k)}`)}
    else if(amt<0)bought.push(staffNoun(k)+' adjustment');
    else if(amt>0)refunded.push(staffNoun(k)+' adjustment');
  }
  return {pl,st,bought,refunded};
}
function preBufDesc(buf){
  const {bought,refunded}=preBufParts(buf);
  if(bought.length&&refunded.length)return `${bought.join(', ')}; refunded ${refunded.join(', ')}`;
  if(bought.length)return bought.join(', ');
  if(refunded.length)return 'refunded '+refunded.join(', ');
  return '';
}
function preBufSummary(buf){
  const {pl,st,bought,refunded}=preBufParts(buf);
  if(pl.length+st.length===1){
    if(pl.length===1){
      const [pid,v]=pl[0],p=P(pid),nm=String(p?.name||v.name||'player'),pos=String(p?.pos||v.pos||''),amt=num(v.amt);
      if(amt<0)return v.resign?'Re-signed '+nm:'Hired '+nm+(pos?` (${pos})`:'');
      return 'Refund: '+nm+(pos?` (${pos})`:'');
    }
    const [k,v]=st[0],n=Math.trunc(num(v.n));
    if(n>0)return k==='apothecary'?'Hired an apothecary':n===1?'Bought '+aN(k):`Bought ${n} ${staffPlural(k)}`;
    if(n<0){const m=-n;return k==='apothecary'?'Apothecary left (refund)':m===1?`Removed ${aN(k)} (refund)`:`Removed ${m} ${staffPlural(k)} (refund)`}
    return staffNoun(k)+' adjustment';
  }
  if(bought.length&&refunded.length)return `Team building: ${bought.join(', ')}; refunded ${refunded.join(', ')}`;
  if(bought.length)return 'Team building: '+bought.join(', ');
  if(refunded.length)return 'Team building refund: '+refunded.join(', ');
  return 'Team building';
}
function armPreFlush(tid,ms){
  clearTimeout(preTimers[tid]);
  preTimers[tid]=setTimeout(()=>{
    delete preTimers[tid];
    if(!T(tid)?.preBuf||!canTeam(tid))return;
    if(!teamLocked(T(tid))&&(dlg?.open||staffBusy.has(tid))){armPreFlush(tid,Math.min(15000,preFlushMs()));return}
    flushPreBuf(tid).catch(e=>{if(e?.code==='invalid_argument')fail(e)});
  },Math.max(0,ms==null?preFlushMs():ms));
}
function shouldFlushPreBuf(t,curTid,leaving){
  if(preResetting||!t||!t.preBuf||!canTeam(t.id)||preFlushing[t.id])return false;
  const buf=activePreBuf(t);
  if(!buf||teamLocked(t))return true;
  const mine=!buf.by||buf.by===(S.me.id||''),age=Date.now()-num(buf.at);
  if(age>=preFlushMs())return true;
  if(mine&&(leaving||t.id!==curTid))return true;
  return false;
}
async function flushPreBuf(tid){
  if(preFlushing[tid])return preFlushing[tid];
  const p=(async()=>{
    clearTimeout(preTimers[tid]);delete preTimers[tid];
    const t=T(tid);if(!t||!t.preBuf||!canTeam(tid))return;
    const raw=t.preBuf,buf=activePreBuf(t);
    if(buf){
      const lid=buf.bid||('pb_'+uid());
      if(!S.data.ledger.has(lid)){
        const e={teamId:tid,amount:buf.amt,note:preBufSummary(buf),date:today(),at:Date.now()};
        try{await put('ledger',lid,e);S.data.ledger.set(lid,{...e,id:lid});ver++}
        catch(err){
          const ex=!S.data.ledger.has(lid)&&S.db?await S.db.doc('ledger/'+lid).get().catch(()=>null):null;
          if(ex?.exists){S.data.ledger.set(lid,{...ex.data(),id:lid});ver++}
          else if(!S.data.ledger.has(lid))throw err;
        }
      }
    }
    const cur=T(tid);
    if(cur&&cur.preBuf&&(!raw.bid||cur.preBuf.bid===raw.bid)){
      const o=strip(cur);let dirtyTeam=false;
      if(num(cur.preBuf.at)===num(raw.at)){
        delete o.preBuf;dirtyTeam=true;
      } else if(buf){
        // Another tab appended to preBuf with the same bid while our ledger write was in flight: subtract flushed pl/st deltas under a fresh bid
        const pl={},st={};
        for(const [k,v] of Object.entries(cur.preBuf.pl||{})){const a=num(v?.amt)-num(buf.pl?.[k]?.amt);if(a)pl[k]={...v,amt:a}}
        for(const [k,v] of Object.entries(cur.preBuf.st||{})){const n=Math.trunc(num(v?.n))-Math.trunc(num(buf.st?.[k]?.n)),a=num(v?.amt)-num(buf.st?.[k]?.amt);if(n||a)st[k]={n,amt:a}}
        let rem=0;for(const v of Object.values(pl))rem+=num(v.amt);for(const v of Object.values(st))rem+=num(v.amt);
        if(Object.keys(pl).length||Object.keys(st).length){o.preBuf={...cur.preBuf,bid:'pb_'+uid(),amt:rem,pl,st}}else delete o.preBuf;
        dirtyTeam=true;
      }
      if(dirtyTeam){
        o.updatedAt=Date.now();
        await put('teams',tid,o);S.data.teams.set(tid,{...o,id:tid});ver++;
        if(toast.undo&&toast.undoTid===tid){toast.undo=null;toast.undoTid=null;$('#toast')?.classList.remove('u');$('#undoBtn')?.remove()}
      }
    }
    schedule();
  })();
  preFlushing[tid]=p;
  try{return await p}finally{if(preFlushing[tid]===p)delete preFlushing[tid]}
}
function flushPreBufs(curTid,leaving){
  for(const t of S.data.teams.values())if(shouldFlushPreBuf(t,curTid,leaving))flushPreBuf(t.id).catch(e=>{if(!leaving&&e?.code==='invalid_argument')fail(e)});
}
function syncPreBufTimers(){
  if(preResetting||S.ready.size<COLS.length||!live())return;
  const curTid=teamPageOf(route()),now=Date.now(),ms=preFlushMs();
  for(const t of S.data.teams.values()){
    if(!t.preBuf||!canTeam(t.id)||preFlushing[t.id])continue;
    if(shouldFlushPreBuf(t,curTid,false)){flushPreBuf(t.id).catch(e=>{if(e?.code==='invalid_argument')fail(e)});continue}
    const buf=activePreBuf(t);if(!buf)continue;
    const mine=!buf.by||buf.by===(S.me.id||''),rem=Math.max(0,ms-(now-num(buf.at)))+(mine?0:5000);
    if(!preTimers[t.id])armPreFlush(t.id,rem);
  }
}
async function recordPreBuf(tid,op){
  const t=T(tid);if(!t)return null;
  const buf=nextPreBuf(t,op),o=strip(t);
  if(buf)o.preBuf=buf;else delete o.preBuf;
  o.updatedAt=Date.now();
  await put('teams',tid,o);S.data.teams.set(tid,{...o,id:tid});ver++;
  clearTimeout(preTimers[tid]);delete preTimers[tid];
  if(buf)armPreFlush(tid);
  schedule();return buf;
}
function teamMoney(t){
  const d=derive(),c=d.c,act=roster(t.id).filter(pActive),RT=TEAMS[t.raceKey],lowCost=hasRule(RT,'Low Cost Linemen');
  const isLowLm=p=>lowCost&&!!RT?.p.find(q=>q.n===(p.posKey||p.pos)&&q.max>=12);
  const rerolls=int0(t.rerolls)*num(t.rerollCost);
  const sideline=int0(t.assistants)*c.staff.asst+int0(t.cheerleaders)*c.staff.cheer+(t.apothecary?c.staff.apo:0);
  const staff=rerolls+sideline;
  const playersBase=act.reduce((s,p)=>s+num(p.cost),0),pv=act.reduce((s,p)=>s+pValue(p),0),playersAdv=pv-playersBase;
  const mngPs=act.filter(p=>pst(p.id).mng),mngV=mngPs.reduce((s,p)=>s+pValue(p),0);
  const lowPs=lowCost?act.filter(p=>!pst(p.id).mng&&isLowLm(p)):[],lowCostVal=lowPs.reduce((s,p)=>s+num(p.cost),0);
  const indVal=(t.inducements||[]).reduce((s,x)=>s+num(x.cost)*Math.max(1,int0(x.qty)||1),0);
  return {tv:pv+staff,ctv:pv-mngV-lowCostVal+staff,treasury:(d.ledgerSum[t.id]||0)+teamWin(t,d)+preBufAmt(t),count:act.length,staff,
    players:pv,playersBase,playersAdv,mngVal:mngV,mngCount:mngPs.length,lowCostVal,lowCostCount:lowPs.length,rerolls,sideline,indVal};
}
function captureMatchSnap(mObj){
  const ht=T(mObj.home),at=T(mObj.away);if(!ht||!at)return null;
  const prev=S.data.matches.get(mObj.id);
  S.data.matches.set(mObj.id,mObj);ver++;
  try{
    const d=derive(),c=d.c,st=standingsAt(mObj);
    const sppFor=(tid,t)=>Object.entries(mObj.stats||{}).filter(([pid])=>P(pid)?.teamId===tid).reduce((a,[,st_])=>a+STATKEYS.reduce((s,k)=>s+int0(st_[k])*sppOf(c,k,!!t.brutes),0),0);
    const side=(tid,t)=>{const mm=teamMoney(t),x=st.ts[tid]||{p:0,w:0,d:0,l:0,pts:0,form:[]};const rk=x.p>0?st.table.findIndex(r=>r.id===tid)+1:0;
      return {tv:mm.tv,ctv:mm.ctv,treasury:mm.treasury,fans:int0(t.fans)||1,spp:sppFor(tid,t),p:int0(x.p),w:int0(x.w),d:int0(x.d),l:int0(x.l),pts:int0(x.pts),rank:int0(rk),form:x.form.slice(-3)}};
    return {at:Date.now(),h:side(mObj.home,ht),a:side(mObj.away,at)};
  }finally{if(prev)S.data.matches.set(mObj.id,prev);else S.data.matches.delete(mObj.id);ver++}
}
function updateMatchSnap(cur,nextM){
  const sn=cur?.snap;if(!sn||!sn.h||!sn.a)return null;
  const ht=T(nextM.home),at=T(nextM.away);if(!ht||!at)return null;
  const prev=S.data.matches.get(nextM.id);
  S.data.matches.set(nextM.id,nextM);ver++;
  try{
    const c=cfg(),st=standingsAt(nextM);
    const sppFor=(tid,t)=>Object.entries(nextM.stats||{}).filter(([pid])=>P(pid)?.teamId===tid).reduce((a,[,st_])=>a+STATKEYS.reduce((s,k)=>s+int0(st_[k])*sppOf(c,k,!!t.brutes),0),0);
    const side=(s,tid,t)=>{const S_=s.toUpperCase(),old=sn[s]||{},x=st.ts[tid]||{p:0,w:0,d:0,l:0,pts:0,form:[]},rk=x.p>0?st.table.findIndex(r=>r.id===tid)+1:0;
      return {tv:num(old.tv),ctv:num(old.ctv),treasury:num(old.treasury)+(num(nextM['win'+S_])-num(cur['win'+S_])),fans:int0(old.fans)||int0(t.fans)||1,spp:sppFor(tid,t),p:int0(x.p),w:int0(x.w),d:int0(x.d),l:int0(x.l),pts:int0(x.pts),rank:int0(rk),form:x.form.slice(-3)}};
    return {at:sn.at||Date.now(),h:side('h',nextM.home,ht),a:side('a',nextM.away,at)};
  }finally{if(prev)S.data.matches.set(nextM.id,prev);else S.data.matches.delete(nextM.id);ver++}
}

