/* ---------- dialogs ---------- */
const dlg=$('#dlg'),dform=$('#dlgForm');
let onSubmit=null,dlgDownBack=false;
function openDlg(title,body,{submit='Save',wide=false,med=false,danger=false,top=false,handler}={}){
  dform.innerHTML=`<div class="dh"><h3>${esc(title)}</h3><button type="button" class="btn sm" data-close aria-label="Close">✕</button></div><div class="db">${body}<div class="msgs" id="dmsg"></div></div><div class="df"><button type="button" class="btn" data-close>${submit?'Cancel':'Close'}</button>${submit?`<button type="submit" class="btn ${danger?'dng':'pri'}" id="dsub">${esc(submit)}</button>`:''}</div>`;
  dlg.style.transform='';dlg.classList.remove('dragging-sheet');
  dlg.classList.toggle('wide',wide);dlg.classList.toggle('med',med);dlg.classList.toggle('top',top);onSubmit=handler;
  if(!dlg.open)dlg.showModal();
  const f=dform.querySelector('input:not([type=checkbox]),select,textarea');if(f&&!wide&&!med)f.focus();abbrPass(dform);skillPass(dform);
}
function closeDlg(){dlg.style.transform='';dlg.classList.remove('dragging-sheet');if(dlg.open)dlg.close();onSubmit=null}
function dmsg(html){const e=$('#dmsg');if(e)e.innerHTML=html;e?.scrollIntoView({block:'nearest'})}
dlg.addEventListener('pointerdown',e=>{if(e.target!==dlg){dlgDownBack=false;return}const r=dlg.getBoundingClientRect();dlgDownBack=e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom});
dlg.addEventListener('click',e=>{if(!dlgDownBack||e.target!==dlg||(e.clientX===0&&e.clientY===0))return;dlgDownBack=false;const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDlg()});
dform.addEventListener('click',e=>{if(e.target.closest('[data-close]'))closeDlg()});
dform.addEventListener('submit',async e=>{
  e.preventDefault();if(!onSubmit)return;
  const b=$('#dsub');if(b?.disabled)return;
  const fd=new FormData(dform),get=k=>(fd.get(k)??'').toString().trim();
  if(b)b.disabled=true;
  try{const r=await onSubmit(get,fd);if(r!==false)closeDlg()}
  catch(err){if(err&&err.user)dmsg(`<p class="err">${esc(err.user)}</p>`);else{console.error(err);fail(err);dmsg('<p class="err">Not saved.</p>')}}
  finally{if(b&&dlg.open)b.disabled=false}
});
const bad=msg=>{throw {user:msg}};
async function wipeMember(uid,self){
  // order matters for the security rules: things that need coach rights go first
  if(self&&isCoach())for(const L of [...S.data.lists.values()].filter(L=>L.ownerId===uid)){clearTimeout(saveTimers[L.id]);dirty[L.id]=false;delete drafts[L.id];await del('lists',L.id).catch(()=>{})}
  if(!self||isCoach())for(const t of [...S.data.teams.values()].filter(t=>t.ownerId===uid))await saveTeam(t,{ownerId:''}).catch(()=>{});
  if(S.data.roles.has(uid))await del('roles',uid);
  await del('memberMeta',uid).catch(()=>{});
  await del('members',uid);
}
function typeToConfirm(title,body,label,go){
  openDlg(title,`${body}<div class="fields" style="margin-top:12px">${fld('Type DELETE to confirm','confirm','','autocomplete="off" autocapitalize="characters" spellcheck="false" required','full')}</div>`,{submit:label,danger:true,handler:async g=>{
    if(g('confirm').trim().toUpperCase()!=='DELETE')bad('Type DELETE (in capitals) to confirm.');await go()}});
}
async function delAccountFlow(){
  const uid=S.me.id,m=memberOf(uid);if(!uid)return;
  if(!m){   // signed in but never set up as a coach: only the sign-in account exists
    if(!SA)return toast("There's nothing to delete: you haven't joined the league as a coach.");
    if(!await confirmDlg('Delete your account?',"This deletes your sign-in account for this site. You haven't set up a coach profile, so nothing in the league changes. This can't be undone.",'Delete account'))return;
    await new Promise(r=>setTimeout(r,40));
    if(!(await window.__auth.call('recent').catch(()=>false))){openDlg('Sign in again first',`<p>For safety, deleting an account needs a fresh sign-in. Sign out, sign back in, and choose “Delete my account” again within a few minutes.</p>`,{submit:'Sign out now',handler:async()=>{await window.__auth.call('out')}});return}
    try{if(roleOf(uid)&&roleOf(uid)!=='none')await del('roles',uid).catch(()=>{});await window.__auth.call('deleteMe');toast('Your account has been deleted.');location.hash='#home'}catch(e){fail(e)}
    return}
  const lists=[...S.data.lists.values()].filter(L=>L.ownerId===uid).length,teams=myTeams().length;
  const ok=await confirmDlg('Delete your account?',`This removes your profile “${m.name||'Unnamed'}”${SA?' and your sign-in account':''}.${teams?` Your ${teams} team${teams===1?'':'s'} stay${teams===1?'s':''} in the league without a coach.`:''}${lists?` Your ${lists} team list${lists===1?'':'s'} will be deleted.`:''} This can't be undone.`,'Continue');
  if(!ok)return;
  await new Promise(r=>setTimeout(r,40)); // let the first dialog finish closing
  if(SA&&!(await window.__auth.call('recent').catch(()=>false))){
    openDlg('Sign in again first',`<p>For safety, deleting an account needs a fresh sign-in. Sign out, sign back in, and choose “Delete my account” again within a few minutes.</p>`,{submit:'Sign out now',handler:async()=>{await window.__auth.call('out')}});return}
  typeToConfirm('Last check',`<p class="small">You're about to permanently delete <b>${esc(m.name||'your account')}</b>.</p>`,'Delete my account',async()=>{
    await wipeMember(uid,true);
    if(SA){try{await window.__auth.call('deleteMe')}catch(e){toast("Your profile was deleted, but the sign-in account couldn't be removed. Sign out, sign in again and contact the commissioner.");return}}
    toast('Your account has been deleted.');location.hash='#home';
  });
}
async function delMemberFlow(uid){
  const m=memberOf(uid);if(!m||!S.me.owner||m.owner||uid===S.me.id)return;
  const teams=[...S.data.teams.values()].filter(t=>t.ownerId===uid).length;
  const ok=await confirmDlg('Delete this coach?',`This removes ${m.name||'this coach'}'s profile and their access to edit anything.${teams?` Their ${teams} team${teams===1?'':'s'} stay${teams===1?'s':''} in the league without a coach.`:''} They can still view the league, and they could sign up again, which you'd have to approve.`,'Continue');
  if(!ok)return;
  await new Promise(r=>setTimeout(r,40)); // let the first dialog finish closing
  typeToConfirm('Last check',`<p class="small">You're about to delete <b>${esc(m.name||'this coach')}</b>.</p>`,'Delete coach',async()=>{await wipeMember(uid,false);toast('Coach deleted.')});
}
function confirmDlg(title,text,label,extra=''){return new Promise(res=>{let done=false;openDlg(title,`<p>${esc(text)}</p>${extra}`,{submit:label,danger:true,handler:async()=>{done=true;res(true)}});dlg.addEventListener('close',()=>{if(!done)res(false)},{once:true})})}
const DIE=`<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><rect x="2.5" y="2.5" width="15" height="15" rx="3.5" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="6.6" cy="6.6" r="1.4" fill="currentColor"/><circle cx="10" cy="10" r="1.4" fill="currentColor"/><circle cx="13.4" cy="13.4" r="1.4" fill="currentColor"/></svg>`;
const fld=(label,name,val,attrs='',cls='')=>`<label class="f ${cls}">${label}<input name="${name}" value="${esc(val??'')}" ${attrs}></label>`;
const sel=(label,name,opts,val,cls='')=>`<label class="f ${cls}">${label}<select name="${name}">${opts.map(([v,l])=>`<option value="${esc(v)}"${String(v)===String(val??'')?' selected':''}>${esc(l)}</option>`).join('')}</select></label>`;
const chk=(label,name,on)=>`<label class="c"><input type="checkbox" name="${name}"${on?' checked':''}> ${label}</label>`;
const teamOpts=(blank)=>[...(blank?[['',blank]]:[]),...[...S.data.teams.values()].filter(t=>!t.retired).sort((a,b)=>String(a.name).localeCompare(String(b.name))).map(t=>[t.id,t.name])];

/* ---------- actions ---------- */
const DF_COST=5;
const STARTED_RULES=['Firing a player or removing staff gives no money back.','Re-rolls cost double to buy (team value still counts them at the normal price).','Dedicated fans only change in the post-game.','Coaches can only change their team’s notes; the commissioner can still edit everything.','Only admins can add new teams.','Each team starts with a fresh treasury log at its current balance, and every change is logged straight away.'];   // what changes once the league has started
const startTr=()=>Math.max(0,Math.min(5000,Math.round(num(cfg().startTr??1000)/5)*5));   // a new team's treasury (k), set in League settings; also what a team gets back after changing race
const teamBuildCap=t=>Math.max(startTr(),num(t?.redraftCap));   // team-building TV cap: 1,000k (startTr) for new teams, or the team's redraft budget in later seasons
function teamForm(t){
  const n=!t;t=t||{fans:1,rerollCost:50,c1:'#1b5a35',c2:'#f2f6f0'};
  const locked=!n&&teamLocked(t)&&!isAdm();   // once the league has started or the team is locked, a coach can only change the notes; admins can change everything
  openDlg(n?'Add team':'Edit team & staff',`${locked?`<p class="note small" id="teamLocked">${started()?'The league has started':'This team is locked in'}, so only the motto and notes can be changed here. Ask the commissioner if anything else needs changing.</p>`:''}<div class="fields${locked?' flock':''}">
  ${fld('Team name','name',t.name,'required maxlength="80"','full')}
  ${sel('Team roster','raceKey',[...TEAM_KEYS.map(k=>[k,TEAMS[k].n]),...(isAdm()||(!n&&!t.raceKey)?[['','Other / custom']]:[])],t.raceKey!==undefined?t.raceKey:(n?'human':''))}
  <label class="f" id="raceOther">Race name<input name="race" value="${esc(t.raceKey&&TEAMS[t.raceKey]?'':(t.race||''))}" maxlength="60"></label>
  ${n?'':`<div class="full note warn small" id="raceWarn" hidden><b>Changing the race starts this team again.</b> <span id="raceWhat"></span><div style="margin-top:6px">${chk('Yes, start the team again as this race','raceOk',false)}</div></div>`}
  ${fld('Coach','coach',t.coach??(n?(memberOf(S.me.id)?.name||''):''),'maxlength="60"')}${isAdm()?fld('Division / group (optional)','division',t.division,'maxlength="40" placeholder="e.g. North"'):''}
  ${isAdm()?sel('Coach account (can edit this team)','ownerId',[['','Nobody (admins only)'],...[...S.data.members.entries()].filter(([id])=>roleOf(id)==='coach'||roleOf(id)==='admin').map(([id,m])=>[id,m.name||'Unnamed'])],t.ownerId??(n?S.me.id||'':''),'full'):''}
  ${fld('Primary colour','c1',col(t.c1,'#1b5a35'),'type="color"')}${fld('Secondary colour','c2',col(t.c2,'#f2f6f0'),'type="color"')}
  <label class="f" id="rrBox">Re-roll cost (k)<input name="rerollCost" type="number" min="10" max="150" step="10" inputmode="numeric" value="${esc(num(t.rerollCost)||50)}"></label><p class="tiny mute full" id="rrNote" style="margin:-6px 0 0"></p>
  ${n?fld('Starting treasury (k)','start',startTr(),'type="number" readonly tabindex="-1"'):''}${n?`<p class="tiny mute" id="startNote" style="margin:-6px 0 0;align-self:center">Every new team starts with ${fmtK(startTr())}. ${isAdm()?'Change it in League settings.':'Set by the commissioner in League settings.'}</p>`:''}
  ${n?'':isAdm()?fld('Dedicated fans (commissioner correction)','fans',int0(t.fans)||1,'type="number" min="1" max="7" inputmode="numeric"'):''}
  <p class="tiny mute full" style="margin:0">Re-rolls, assistant coaches, cheerleaders, the apothecary and extra dedicated fans are bought on the team page${n?' once the team exists':''}; the treasury is updated automatically.</p>
  <div class="full">${chk('Brawlin’ Brutes team (uses the Brutes touchdown and casualty SPP from the league settings)','brutes',t.brutes)}${!n?chk('Retired from the league','retired',t.retired):''}</div>
  ${fld('Team motto (optional)','motto',t.motto||'','maxlength="120" placeholder="e.g. Smash first, score later"','w2')}
  ${sel('Motto font','mottoFont',MOTTO_FONT_KEYS.map(fk=>[fk,MOTTO_FONTS[fk].n]),mottoFontKey(t.mottoFont))}
  <label class="f full">Notes<textarea name="notes" maxlength="4000">${esc(t.notes||'')}</textarea></label></div>`,{handler:async(g,fd)=>{
    const mf=mottoFontKey(g('mottoFont'));
    if(locked){const cur=T(t.id);if(!cur)bad('This team no longer exists.');const u={...strip(cur),motto:g('motto'),notes:g('notes'),updatedAt:Date.now()};if(mf!=='script')u.mottoFont=mf;else delete u.mottoFont;await put('teams',t.id,u);logEv(`Edited the notes of ${cur.name}`,'#team-'+t.id);toast('Saved.');return}
    const name=g('name');if(!name)bad('Give the team a name.');
    const rkv=dform.raceKey.disabled?(t.raceKey||''):g('raceKey'),rk=TEAMS[rkv]?rkv:'';if(!rk&&!isAdm()&&(n||t.raceKey))bad('Choose a team roster.');if(!rk&&!g('race'))bad('Choose a roster or type the race name.');
    const reset=!n&&rk!==(t.raceKey||'');
    if(reset&&!fd.has('raceOk'))bad('Changing the race starts the team again. Tick the box under the roster to confirm, or put the race back.');
    const RT=TEAMS[rk],rrc=RT?RT.rr:Math.min(150,Math.max(10,Math.round(num(g('rerollCost'))/10)*10||50)),start=n?startTr():0,fans=n?1:isAdm()?Math.min(7,Math.max(1,int0(g('fans'))||1)):(int0(t.fans)||1);
    const id=n?uid():t.id;
    if(reset){clearTimeout(preTimers[id]);delete preTimers[id];await waitPreFlush(id)}
    const curT=n?null:(T(id)||t);
    const o={...(n?{}:strip(curT)),name,raceKey:rk,race:rk?TEAMS[rk].n:g('race'),coach:g('coach'),c1:col(g('c1'),'#1b5a35'),c2:col(g('c2'),'#f2f6f0'),rerollCost:rrc,...(n?{rerolls:0,assistants:0,cheerleaders:0,apothecary:false}:{}),fans,brutes:RT?hasRule(RT,"Brawlin' Brutes"):fd.has('brutes'),motto:g('motto'),notes:g('notes'),updatedAt:Date.now()};
    if(mf!=='script')o.mottoFont=mf;else delete o.mottoFont;
    if(!n)o.retired=fd.has('retired');
    if(isAdm()){o.division=g('division');o.ownerId=g('ownerId')}else if(n)o.ownerId=S.me.id;
    if(n){o.createdAt=Date.now();o.retired=false;o.staffPaid={}}
    if(reset){Object.assign(o,{rerolls:0,assistants:0,cheerleaders:0,apothecary:false,fans:1,staffPaid:{},inducements:[]});delete o.preBuf;delete o.redraftCap;delete o.baseFans;delete o.carryOver;delete o.ledgerCut;delete o.captainId;delete o.locked;delete o.lockedAt;delete o.lockedOn}   // a new race: no staff, re-rolls, extra fans, captain, lock or inducements
    const tr0=reset?teamMoney(curT).treasury-preBufAmt(curT):0;
    await put('teams',id,o);S.data.teams.set(id,{...o,id});ver++;
    if(reset){   // players go (those with match history stay on record as released), and the treasury goes back to 1000k
      for(const p of roster(id)){if(pUsed(p.id)){const po={...strip(P(p.id)),status:'released',updatedAt:Date.now()};delete po.refunded;await put('players',p.id,po)}else await del('players',p.id)}
      if(startTr()-tr0)await put('ledger',uid(),{teamId:id,amount:startTr()-tr0,note:`Race changed to ${o.race||'a custom race'}: treasury back to ${fmtK(startTr())}`,date:today(),at:Date.now()});
      logEv(`${name} changed race to ${o.race||'a custom race'} and started again`,'#team-'+id);toast(`${name} is now ${o.race||'a custom race'}: players and staff cleared, treasury ${fmtK(startTr())}.`);return}
    if(n&&start){const lid=uid(),le={teamId:id,amount:start,note:'Starting treasury',date:today(),at:Date.now()+0};await put('ledger',lid,le);S.data.ledger.set(lid,{...le,id:lid});ver++}
    logEv(n?`Added the team ${name}`:`Edited the team ${name}`,'#team-'+id);if(n)location.hash='#team-'+id;toast(n?'Team added.':'Team saved.');
  }});
  // known rosters fix the re-roll price and the Brawlin' Brutes rule; only custom teams type them in
  const syncRace=()=>{const k=dform.raceKey.value,r=TEAMS[k];$('#raceOther').style.display=r?'none':'';
    dform.rerollCost.readOnly=!!r;dform.brutes.disabled=!!r;if(r){dform.rerollCost.value=r.rr;dform.brutes.checked=hasRule(r,"Brawlin' Brutes")}
    $('#rrNote').textContent=r?`Set by the ${r.n} roster.`:'10k to 150k.'};
  const warnRace=()=>{if(n)return;const ch=TEAMS[dform.raceKey.value]?dform.raceKey.value:'',on=ch!==(t.raceKey||'');$('#raceWarn').hidden=!on;if(!on){dform.raceOk.checked=false;return}
    const ps=roster(t.id),kept=ps.filter(p=>pUsed(p.id)).length,tr=teamMoney(T(t.id)||t).treasury;
    $('#raceWhat').textContent=`${ps.length?`All ${ps.length} player${ps.length===1?' is':'s are'} removed${kept?` (${kept} with match history ${kept===1?'stays':'stay'} on record as released)`:''}; `:''}re-rolls, sideline staff, extra dedicated fans and inducements are cleared; and the treasury goes back to ${fmtK(startTr())} (it's ${fmtK(tr)} now).`};
  dform.raceKey.addEventListener('change',()=>{syncRace();warnRace()});syncRace();warnRace();
  if(locked)for(const el of dform.elements)if(el.name!=='notes'&&el.name!=='motto'&&el.name!=='mottoFont'&&el.id!=='dsub'&&el.type!=='submit'&&el.type!=='button')el.disabled=true;
}
function playerForm(tid,p,initPos){
  const n=!p,c=cfg();p=p||{ma:6,st:3,ag:3,pa:4,av:9,cost:50,num:(Math.max(0,...roster(tid).map(x=>int0(x.num)))+1)};
  const count=roster(tid).filter(pTakesSlot).length,tm=T(tid),RT=TEAMS[tm?.raceKey];
  const others=roster(tid).filter(x=>pTakesSlot(x)&&(n||x.id!==p.id));
  const posCount=nm=>others.filter(x=>x.posKey===nm).length;
  const initPk=n?'':(p.posKey||(RT&&RT.p.find(x=>x.n===p.pos)?.n)||'');
  const initDef=!n&&RT&&initPk?RT.p.find(x=>x.n===initPk):null;
  const bgOn=others.filter(x=>RT&&RT.p.find(q=>q.n===x.posKey)?.bg),full=x=>posCount(x.n)>=x.max&&(n||initPk!==x.n),bgFull=x=>x.bg&&RT.bg&&bgOn.length>=RT.bg&&(n||!RT.p.find(q=>q.n===initPk)?.bg);
  const why=x=>full(x)?`full: ${posCount(x.n)}/${x.max}`:bgFull(x)?`Big Guy limit reached (${bgOn.length}/${RT.bg})`:'';
  if(n&&count>=c.rosterMax)return toast(`The roster is full: ${count} of ${c.rosterMax} players. Fire someone first to hire a new player.`);
  if(n&&RT){const f=(initPos&&RT.p.find(x=>x.n===initPos&&!why(x)))||RT.p.find(x=>!why(x));if(!f)return toast('Every position on this roster is full.');Object.assign(p,{posKey:f.n,pos:f.n,ma:f.ma,st:f.st,ag:f.ag,pa:f.pa,av:f.av,cost:f.cost,skills:f.sk,pri:f.pri,sec:f.sec})}
  const tm0=tm?teamMoney(tm):{tv:0,treasury:0},cap0=tm?teamBuildCap(tm):startTr(),lk0=teamLocked(tm);
  const canStatus=!n&&(isAdm()||(lk0&&pActive(p)));
  const hasLi=!n&&hasLasting(p.id);
  const statusOpts=isAdm()?[['active','On the roster'],['retired','Temporarily retired'],['released','Released / fired'],['dead','Dead']]:[['active','On the roster'],...(hasLi||p.status==='retired'?[['retired','Temporarily retired (Lasting Injury)']]:[]),['released','Released / fired']];
  openDlg(n?'Hire player':'Edit player',`${n&&count>=c.rosterMax?`<p class="note warn small">This roster already has ${count} players (limit ${c.rosterMax}).</p>`:''}<div class="fields">
  ${RT?`<label class="f full">${esc(RT.n)} position<select name="posKey"${!n?' disabled':''}>${RT.p.map(x=>`<option value="${esc(x.n)}"${x.n===(n?p.posKey:initPk)?' selected':''}${why(x)?' disabled':''}>${esc(x.n)} — ${x.cost}k (${why(x)||`${posCount(x.n)}/${x.max} on roster`})${x.bg?' · Big Guy':''}</option>`).join('')}${!n&&!initDef?`<option value="${esc(initPk)}" selected>${esc(p.pos||initPk||'Custom player')} (locked)</option>`:''}</select></label>
  <div class="full profline" id="profLine"></div>`:(!n?`<div class="full profline" id="profLine"></div>`:'')}
  ${fld('Number','num',p.num,'type="number" min="1" max="99" inputmode="numeric"')}<label class="f w2">Name<span class="inrow"><input name="name" value="${esc(p.name??'')}" required maxlength="60"><button type="button" class="btn ico" id="nameGen" title="Random name for this race and position" aria-label="Random name">${DIE}</button></span></label>${fld('Position','pos',p.pos,'maxlength="60" placeholder="e.g. Blitzer"')}
  ${fld('MA — Movement Allowance','ma',p.ma,'type="number" min="1" max="9" inputmode="numeric"')}${fld('ST — Strength','st',p.st,'type="number" min="1" max="8" inputmode="numeric"')}${fld('AG — Agility (target, e.g. 3 for 3+)','ag',p.ag,'type="number" min="1" max="6" inputmode="numeric"')}${fld('PA — Passing Ability (target; blank for –)','pa',p.pa??'','type="number" min="1" max="6" inputmode="numeric"')}${fld('AV — Armour Value (target, e.g. 9 for 9+)','av',p.av,'type="number" min="3" max="11" inputmode="numeric"')}
  ${fld('Hire cost (k)','cost',p.cost,'type="number" min="0" max="300" step="5" inputmode="numeric"')}
  ${fld('Starting skills &amp; traits (comma separated)','skills',p.skills,'maxlength="500"','full')}
  ${fld('Primary skill access (letters)','pri',p.pri||'','maxlength="6" placeholder="e.g. GA" autocapitalize="characters"')}${fld('Secondary skill access','sec',p.sec||'','maxlength="6" placeholder="e.g. PS" autocapitalize="characters"')}
  ${canStatus?sel('Status','status',statusOpts,p.status||'active'):''}
  ${!n&&isAdm()?fld('SPP adjustment (commissioner)','sppAdj',num(p.sppAdj),'type="number" min="-200" max="200" step="1" inputmode="numeric" title="Add or remove SPP by hand, e.g. SPP from before this site"'):''}
  ${!n&&RT&&initDef&&isAdm()?`<div class="full ovr">${chk('Edit stats by hand (admins only)','ovr',!!p.statOverride)}<p class="tiny mute" style="margin:2px 0 0 30px">For corrections the rules don't cover. The player keeps their position; the stats you set stay until an admin unticks this.</p></div>`:''}
  ${n?`<p class="tiny mute full" style="margin:0">The hire cost is taken from the treasury automatically.${!lk0?` Treasury: <b>${fmtK(tm0.treasury)}</b> · Team value: <b>${fmtK(tm0.tv)}</b> / ${fmtK(cap0)}.`:''}</p>`:''}
  <label class="f full">Notes<textarea name="notes" maxlength="2000">${esc(p.notes||'')}</textarea></label></div>
  <p class="tiny mute">${RT?'Picking a position fills in its Third Season stats, skills, cost and skill access. ':''}Skill access letters: G General, A Agility, S Strength, P Passing, M Mutation, D Devious. Advancements and lasting injuries are applied on top automatically.${!n&&isAdm()?' Use the SPP adjustment for SPP earned before this site, or other corrections.':''} Roster positions use their Third Season profile, which can't be edited; stats stay within the rules (MA 1–9, ST 1–8, AG/PA 1+ to 6+, AV 3+ to 11+).</p>`,{handler:async(g,fd)=>{
    const name=g('name');if(!name)bad('Give the player a name.');
    await waitPreFlush(tid);
    const tmLive=T(tid)||tm,lk=teamLocked(tmLive);
    const cur=n?null:P(p.id);
    if(!n&&!cur)bad('This player was deleted.');
    const curAct=roster(tid).filter(pTakesSlot),curOthers=curAct.filter(x=>n||x.id!==p.id);
    const curPosCount=nm=>curOthers.filter(x=>x.posKey===nm).length;
    const curBgOn=curOthers.filter(x=>RT&&RT.p.find(q=>q.n===x.posKey)?.bg);
    // Position is permanently locked once a player has been hired (even for custom/legacy players or admins)
    const lockedPk=!n?(cur.posKey||(RT&&RT.p.find(x=>x.n===cur.pos)?.n)||''):'';
    const pkIn=n?g('posKey'):lockedPk;
    const def=RT&&pkIn?RT.p.find(x=>x.n===pkIn):null;
    const pk=n?(def?pkIn:''):lockedPk;
    if(n&&RT&&!def)bad('Pick a position from the roster.');
    if(n&&!RT&&!isAdm())bad('This team needs a roster before hiring players.');
    const was=!n&&pActive(cur),wasSlot=!n&&pTakesSlot(cur);
    const allowedSt=isAdm()?['active','retired','released','dead']:['active','retired','released'];
    const reqSt=g('status');
    const st=n?'active':(isAdm()||(lk&&was))&&allowedSt.includes(reqSt)?reqSt:(cur.status||'active');
    if(!n&&!isAdm()&&st==='retired'&&cur.status!=='retired'&&!hasLasting(cur.id))
      bad('Only players who have suffered a Lasting Injury may temporarily retire during the season.');
    if(!n&&!isAdm()&&lk&&st==='released'&&was&&!canLeave(cur))bad(leaveWhy(name));
    const onRoster=n||(st==='active'&&!pDead({...cur,status:st}));
    const takesSlot=onRoster||(!n&&st==='retired'&&!pDead({...cur,status:st}));
    const number=Math.min(99,Math.max(1,int0(g('num'))||1));
    if(takesSlot&&curOthers.some(x=>int0(x.num)===number))bad(`Number ${number} is already taken on this team.`);
    const w=[];
    const who=L=>L.map(x=>`${x.name||'Unnamed'} (${x.pos||x.posKey}${x.num!=null?', #'+x.num:''})`).join(', ');
    if(def&&takesSlot){
      if((n||!wasSlot)&&curPosCount(def.n)>=def.max)w.push(`${RT.n} teams may have at most ${def.max} ${def.n}${def.max===1?'':'s'}, and the roster already has ${curPosCount(def.n)}: ${who(curOthers.filter(x=>x.posKey===def.n))}.`);
      if(def.bg&&RT.bg&&(n||!wasSlot)&&curBgOn.length>=RT.bg)w.push(`${def.n} is a Big Guy, and ${RT.n} teams may have ${RT.bg} Big Guy${RT.bg===1?'':'s'} in total. Already on the roster: ${who(curBgOn)}.`)}
    if((n||!wasSlot)&&takesSlot&&curAct.length>=c.rosterMax)w.push(`The roster is full: ${curAct.length} of ${c.rosterMax} players.`);
    const ovr=!n&&!!def&&(isAdm()?fd.has('ovr'):!!cur.statOverride);
    const keepCur=!n&&!isAdm()&&(!def||ovr);   // coaches can never edit a player's stored stats/cost/skills
    const rawCost=Math.max(0,Math.min(300,Math.round(num(g('cost'))/5)*5));
    const cost=keepCur?num(cur.cost):(def&&!ovr?def.cost:rawCost);
    const tmNow=tmLive?teamMoney(tmLive):{tv:0,treasury:0},cap=tmLive?teamBuildCap(tmLive):startTr();
    if(n&&tmLive&&cost>tmNow.treasury)w.push(`Hiring costs ${fmtK(cost)} and the treasury has ${fmtK(tmNow.treasury)}.`);
    if(!n&&tmLive&&!lk&&!was&&onRoster&&num(cur.refunded)>tmNow.treasury)w.push(`Returning ${name} to the roster costs ${fmtK(cur.refunded)} and the treasury has ${fmtK(tmNow.treasury)}.`);
    const advVal=n?0:(cur.adv||[]).reduce((s,a)=>s+num(a.value),0),newVal=cost+advVal;
    const addTv=n?cost:(!was&&onRoster?newVal:(was&&onRoster?Math.max(0,newVal-pValue(cur)):0));
    if(tmLive&&!lk&&addTv>0&&tmNow.tv+addTv>cap)w.push(`During team building a team's value can't go above ${fmtK(cap)} (currently ${fmtK(tmNow.tv)}).`);
    if(w.length)bad(w.join(' '));
    const lett=v=>[...new Set(String(v||'').toUpperCase().replace(/[^GASPMD]/g,''))].join('');
    const pa=g('pa');
    const lockedPos=!n?(def?def.n:(cur.pos||lockedPk||'')):(def?def.n:(g('pos')||''));
    const prof=keepCur?{pos:lockedPos,ma:cur.ma,st:cur.st,ag:cur.ag,pa:cur.pa??null,av:cur.av,cost:cur.cost,skills:cur.skills||'',pri:cur.pri||'',sec:cur.sec||''}
      :def&&!ovr?{pos:def.n,ma:def.ma,st:def.st,ag:def.ag,pa:def.pa??null,av:def.av,cost:def.cost,skills:def.sk,pri:def.pri,sec:def.sec}
      :{pos:lockedPos,ma:clampStat('ma',g('ma')),st:clampStat('st',g('st')),ag:clampStat('ag',g('ag')),pa:pa===''?null:clampStat('pa',pa),av:clampStat('av',g('av')),cost,skills:g('skills'),pri:lett(g('pri')),sec:lett(g('sec'))};
    const o={...(n?{}:strip(cur)),teamId:tid,num:number,name,posKey:pk,...prof,notes:g('notes'),adv:n?[]:(cur.adv||[]),updatedAt:Date.now()};
    if(def){if(ovr)o.statOverride=true;else delete o.statOverride}else delete o.statOverride;
    if(!n){o.status=st;if(isAdm())o.sppAdj=Math.max(-200,Math.min(200,Math.trunc(num(g('sppAdj')))))}else{o.status='active';o.sppAdj=0;o.createdAt=Date.now();o.paid=o.cost}
    const id=n?uid():p.id;
    // before the league starts (and while unlocked), letting a player go gives the hire price back (and taking them back charges it again)
    let money=null;
    if(!n&&tmLive&&!lk){const now=o.status==='active'&&!pDead({...o,id});
      if(was&&(o.status==='released'||o.status==='retired')){const back=paidFor(cur);if(back){o.refunded=back;money={amount:back,note:`Refund: ${name} left the team`}}}
      else if(!was&&now&&num(cur.refunded)){money={amount:-num(cur.refunded),note:`${name} back on the roster`};delete o.refunded}}
    await put('players',id,o);S.data.players.set(id,{...o,id});ver++;
    if(!n&&o.status!=='active'&&T(tid)?.captainId===id){const to={...strip(T(tid)),captainId:'',updatedAt:Date.now()};await put('teams',tid,to);S.data.teams.set(tid,{...to,id:tid});ver++}
    if(money){await waitPreFlush(tid);await recordPreBuf(tid,{kind:'pl',pid:id,amt:money.amount,name,pos:o.pos||''})}
    if(n&&o.cost){
      if(!lk){await waitPreFlush(tid);await recordPreBuf(tid,{kind:'pl',pid:id,amt:-o.cost,name,pos:o.pos||''})}
      else{const lid=uid(),le={teamId:tid,amount:-o.cost,note:'Hired '+name+(o.pos?' ('+o.pos+')':''),date:today(),at:Date.now()};await put('ledger',lid,le);S.data.ledger.set(lid,{...le,id:lid});ver++}
    }
    logEv(n?`${tname(tid)}: hired ${name}${o.pos?' ('+o.pos+')':''}${o.paid?' for '+fmtK(o.paid):''}`:`${tname(tid)}: edited ${name}${!n&&(cur.status||'active')!==o.status?' (now '+o.status+')':''}`,'#player-'+id);
    toast(n?'Player hired.':money?`Player saved. ${money.amount>0?fmtK(money.amount)+' back in the treasury.':fmtK(-money.amount)+' paid from the treasury.'}`:'Player saved.');
  }});
  let lastGen='';
  const taken=roster(tid).filter(x=>n||x.id!==p.id).map(x=>x.name);
  const gen=()=>{lastGen=NG(tm?.raceKey||tm?.race||'',dform.pos.value||dform.posKey?.value||'',taken);dform.name.value=lastGen};
  $('#nameGen').addEventListener('click',e=>{e.preventDefault();gen();dform.name.focus()});
  if(RT&&n)dform.posKey.addEventListener('change',()=>{dmsg('');const f=RT.p.find(x=>x.n===dform.posKey.value);if(!f)return;
    for(const [k,v] of [['pos',f.n],['ma',f.ma],['st',f.st],['ag',f.ag],['pa',f.pa??''],['av',f.av],['cost',f.cost],['skills',f.sk],['pri',f.pri],['sec',f.sec]])dform[k].value=v;
    if(lastGen&&dform.name.value===lastGen)gen()});
  // roster positions use their fixed profile; a hired player's position cannot be changed
  const PROF=['pos','ma','st','ag','pa','av','cost','skills','pri','sec'];
  const lock=()=>{
    const f0=RT&&RT.p.find(x=>x.n===(n?dform.posKey?.value:initPk));
    const hand=!n&&((!dform.ovr&&p.statOverride&&f0)||(!f0&&!isAdm()));
    const f=dform.ovr?.checked?null:hand?{n:p.pos||initPk||'Custom',ma:p.ma,st:p.st,ag:p.ag,pa:p.pa,av:p.av,cost:p.cost,sk:p.skills||'',pri:p.pri||'',sec:p.sec||''}:f0;
    for(const k of PROF){
      const hid=!!f||(k==='pos'&&!n);
      dform[k].readOnly=hid;dform[k].closest('label').hidden=hid;
    }
    const pl=$('#profLine');if(!pl)return;
    const posNote=!n?`<p class="tiny mute" style="margin:${f?'4px':'0'} 0 0">Position${!f&&p.pos?` (<b>${esc(p.pos)}</b>)`:''} can't be changed after hiring.${!lk0&&pActive(p)?` During team building you can fire this player${paidFor(p)?` for a full ${fmtK(paidFor(p))} refund`:''} and hire a different position.`:''}</p>`:'';
    if(!f){pl.hidden=!posNote;pl.innerHTML=posNote;return}
    pl.hidden=false;
    const st=(k,lbl,v)=>`<span class="pst" title="${esc(lbl)}"><i>${k}</i><b>${esc(v)}</b></span>`;
    pl.innerHTML=`<div class="pstats">${st('MA','Movement Allowance',f.ma)}${st('ST','Strength',f.st)}${st('AG','Agility',f.ag+'+')}${st('PA','Passing Ability',f.pa?f.pa+'+':'–')}${st('AV','Armour Value',f.av+'+')}<span class="pst"><i>Cost</i><b>${esc(f.cost)}k</b></span></div>
      <p class="small skills" style="margin:8px 0 0">${f.sk?esc(f.sk):'<span class="mute">No starting skills</span>'}</p><p class="tiny mute" style="margin:4px 0 0">Skill access: primary ${esc(f.pri||'–')}, secondary ${esc(f.sec||'–')}. ${hand&&p.statOverride?'Set by an admin.':RT&&f0?`Set by the ${esc(RT.n)} roster.`:'Locked player profile.'}</p>${posNote}`;
    skillPass(pl)};
  if(RT&&n)dform.posKey.addEventListener('change',lock);
  dform.ovr?.addEventListener('change',lock);
  lock();
  if(RT&&!n)dform.posKey.disabled=true;
}
function advForm(p){
  if(!pActive(p)&&!isAdm())return toast('Only active players can take advancements.');
  if((p.adv||[]).length>=6)return toast(`${p.name} already has 6 advancements, the most a player can have.`);
  if(p.pendingRoll&&p.pendingRoll.skills)return rpChoose(p.id);   // a random skill was already rolled: choose from that pair, no re-rolling
  const c=cfg(),k=Math.min((p.adv||[]).length,5),free=pSppFree(p),adm=isAdm();
  const haveList=pSkills(p),known=!!(p.pri||p.sec);
  const cats=kind=>[...(known?(kind==='P'?p.pri||'':p.sec||''):'GASPMD')].filter(x=>SKILLS[x]);
  const left=x=>SKILLS[x].filter(sk=>skLegalFor(haveList,sk).ok);
  openDlg('Add advancement',`<p class="small">${esc(p.name)} has <b>${free}</b> unspent SPP and ${(p.adv||[]).length} advancement${(p.adv||[]).length===1?'':'s'}.${known?` Skill access: primary ${esc(p.pri||'–')}, secondary ${esc(p.sec||'–')}.`:''}</p><div class="fields">
  ${sel('What kind of advancement','track',Object.entries(TRACKS).map(([tk,lbl])=>[tk,`${lbl} (${num((c.adv[tk]||[])[k])} SPP)`]),'rp','full')}
  <div class="full" id="rpBox"><label class="f">Skill category to roll on<select name="cat">${cats('P').map(x=>`<option value="${x}"${left(x).length?'':' disabled'}>${CATN[x]} (${left(x).length} skill${left(x).length===1?'':'s'} left)</option>`).join('')}</select></label>
    <p class="small" style="margin:6px 0 0">When you press <b>Add advancement</b>, two skills are rolled on this table (any skill ${esc(p.name)} already has or cannot legally take is re-rolled) and you choose one of them.</p></div>
  <div class="full" id="rcBox"><div class="row" style="gap:10px;align-items:flex-end"><button type="button" class="btn sm pri" id="rcRollBtn">Roll D8 here</button><span class="small mute" style="padding-bottom:10px">or</span><label class="f" style="width:auto">Rolled with real dice? Enter it<select name="rcRoll" style="width:auto"><option value="">D8…</option>${Array.from({length:8},(_,i)=>{const rv=i+1,a=RC_ROLL(rv);return `<option value="${rv}">${rv}: ${a.length===5?'Any characteristic':a.map(x=>x.toUpperCase()).join(' / ')}</option>`}).join('')}</select></label></div>
    <p class="small" id="rcWhat" style="margin:6px 0 0"></p></div>
  <label class="f full" id="vtBox">Result<select name="vt">${Object.entries(VTYPES).map(([v,l])=>`<option value="${v}">${v==='p'?'Primary skill instead':v==='s'?'Secondary skill instead':esc(l)}</option>`).join('')}</select></label>
  <div class="full" id="skBox"><label class="f">Skill<input name="skill" maxlength="60" autocomplete="off" placeholder="Type to search, or pick below" role="combobox" aria-controls="skOpts" aria-expanded="true"></label><div class="skopts" id="skOpts" role="listbox"></div></div>
  ${fld('SPP spent','spp',c.adv.rp[k],'type="number" min="0" max="60" inputmode="numeric" readonly tabindex="-1"')}${fld('Value increase (k)','value',c.val.p,`type="number" min="0" max="100" step="5" inputmode="numeric"${adm?'':' readonly'}`)}</div>
  <p class="tiny mute">SPP is locked to the advancement type from the league settings${adm?'; as commissioner you can adjust the value increase':''}. Characteristic results update the stat line automatically. A characteristic can be improved at most twice, up to MA 9, ST 8, AG 1+, PA 1+ and AV 11+.</p>`,{submit:'Add advancement',handler:async g=>{
    const curP=P(p.id);if(!curP)bad('This player was deleted.');
    if(!pActive(curP)&&!adm)bad('Only active players can take advancements.');
    if((curP.adv||[]).length>=6)bad(`${curP.name} already has 6 advancements, the most a player can have.`);
    if(curP.pendingRoll&&curP.pendingRoll.skills)bad('A random skill roll is already waiting for this player.');
    const curK=Math.min((curP.adv||[]).length,5),curFree=pSppFree(curP),curHave=pSkills(curP),curOwn=new Set(curHave.map(normSk));
    const curLeft=x=>SKILLS[x].filter(sk=>skLegalFor(curHave,sk).ok);
    let vt=g('vt');const track=g('track'),skill=String(g('skill')||'').trim();if(!TRACKS[track])bad('Pick the kind of advancement.');
    const spp=num((c.adv[track]||[])[curK]);
    const sppOk=()=>{if(spp>curFree){if(!adm)bad(`That costs ${spp} SPP but ${curP.name} only has ${curFree}.`);if(!advForm.ok){advForm.ok=true;dmsg(`<p class="err">That costs ${spp} SPP but ${esc(curP.name)} only has ${curFree}. As commissioner you can press “Add advancement” again to record it anyway.</p>`);return false}}return true};
    if(track==='rp'){   // random primary skill: roll two distinct skills on the chosen table, then the coach picks one
      const cat=g('cat');if(!cats('P').includes(cat))bad('Choose a primary skill category.');const pool=curLeft(cat);if(!pool.length)bad(`${curP.name} already has every legal ${CATN[cat]} skill.`);
      const tmA=T(curP.teamId),capA=tmA?teamBuildCap(tmA):startTr();
      const rpMax=pool.some(sk=>ELITE.has(sk))?Math.max(num(c.val.p),num(c.val.pe)):num(c.val.p);
      if(tmA&&!teamLocked(tmA)&&pActive(curP)&&teamMoney(tmA).tv+rpMax>capA)bad(`During team building a team's value can't go above ${fmtK(capA)}.`);
      if(!sppOk())return false;advForm.ok=false;
      const one=(excl='')=>{for(let i=0;i<200;i++){const d1=roll(6),d2=roll(6),sk=SKILLS[cat][(d1<=3?0:6)+d2-1];if(sk!==excl&&skLegalFor(curHave,sk).ok)return [sk,`${d1}, ${d2}`]}const alt=pool.find(sk=>sk!==excl)||pool[0];return [alt,'']};
      const a=one(),b=one(pool.length>1?a[0]:''),dv=c.val.p;
      const nextP={...strip(curP),pendingRoll:{cat,skills:[a[0],b[0]],dice:[a[1],b[1]],spp,mid:advMid(curP),...(adm&&num(g('value'))!==dv?{value:Math.min(100,Math.max(0,num(g('value'))))}:{}),at:Date.now()},updatedAt:Date.now()};
      await put('players',p.id,nextP);S.data.players.set(p.id,{...nextP,id:p.id});ver++;
      setTimeout(()=>rpChoose(p.id),40);return}
    if(!VTYPES[vt])bad('Pick the result.');
    if(!STAT_VT.has(vt)&&skill)vt=vt[0]+([...ELITE].some(x=>normSk(x)===normSk(skill))?'e':'');   // elite skills are worth more
    const isSk=!STAT_VT.has(vt);if(isSk&&!skill)bad('Pick the skill gained.');
    if(track==='cp'&&!['p','pe'].includes(vt))bad(`${TRACKS[track]} gives a primary skill.`);
    if(track==='cs'&&!['s','se'].includes(vt))bad('A chosen secondary skill gives a secondary skill.');
    if(STAT_VT.has(vt)&&track!=='rc')bad('Characteristic improvements come from the random characteristic roll.');
    const rcRoll=int0(g('rcRoll'));
    if(track==='rc'&&STAT_VT.has(vt)){if(!rcRoll)bad('Roll the D8 first, or enter the number you rolled with real dice.');if(!RC_ROLL(rcRoll).includes(vt))bad(`A roll of ${rcRoll} lets ${curP.name} ${RC_TXT(rcRoll)}, not ${vt.toUpperCase()}. A primary or secondary skill can be taken instead.`)}
    if(isSk){const cat=Object.keys(SKILLS).find(x=>SKILLS[x].some(sk=>normSk(sk)===normSk(skill)));
      if(curOwn.has(normSk(skill)))bad(`${curP.name} already has ${skill}.`);
      const leg=skLegalFor(curHave,skill);
      if(!leg.ok&&!adm)bad(leg.why);
      if(!cat&&!adm)bad(`“${skill}” isn't a skill on the Third Season skill list. Pick one from the list.`);
      if(cat&&known){const pri=(curP.pri||'').includes(cat),sec=(curP.sec||'').includes(cat);
        if((vt==='p'||vt==='pe')&&!pri)bad(`${skill} is a ${CATN[cat]} skill, which isn't primary for this player (primary: ${curP.pri||'–'}).`);
        if((vt==='s'||vt==='se')&&!sec&&!pri)bad(`${skill} is a ${CATN[cat]} skill, which this player can't take (primary ${curP.pri||'–'}, secondary ${curP.sec||'–'}).`);
        if((vt==='s'||vt==='se')&&pri)bad(`${skill} is a primary skill for this player; record it as a primary skill.`)}}
    if(STAT_VT.has(vt)){const times=(curP.adv||[]).filter(a=>a.vt===vt).length,cur=pStats(curP),nm=vt.toUpperCase();
      if(times>=2)bad(`${nm} has already been improved twice, the most allowed.`);
      if(vt==='pa'&&(cur.pa==null||cur.pa===''||num(cur.pa)<=0))bad(`${curP.name} has PA –, which can't be improved.`);
      if(vt==='ma'&&cur.ma>=9||vt==='st'&&cur.st>=8||vt==='av'&&cur.av>=11||vt==='ag'&&cur.ag<=1||vt==='pa'&&num(cur.pa)<=1)bad(`${nm} is already at its best (${{ma:'9',st:'8',ag:'1+',pa:'1+',av:'11+'}[vt]}).`)}
    const value=adm?Math.min(100,Math.max(0,num(g('value')))):num(c.val[vt]);
    const tmA=T(curP.teamId),capA=tmA?teamBuildCap(tmA):startTr(),tvInc=tmA&&!teamLocked(tmA)?Math.max(value,num(c.val[vt]??0)):value;
    if(tmA&&!teamLocked(tmA)&&pActive(curP)&&teamMoney(tmA).tv+tvInc>capA)bad(`During team building a team's value can't go above ${fmtK(capA)}.`);
    if(!sppOk())return false;
    advForm.ok=false;
    await put('players',p.id,{...strip(curP),adv:[...(curP.adv||[]),{track,vt,skill:STAT_VT.has(vt)?'':skill,spp,value,...(track==='rc'&&rcRoll?{roll:rcRoll}:{}),mid:advMid(curP),at:Date.now()}],updatedAt:Date.now()});
    logEv(`${curP.name}: advancement ${STAT_VT.has(vt)?VTYPES[vt]:skill} (${spp} SPP)`,'#player-'+p.id);toast('Advancement added.');
  }});
  advForm.ok=false;
  // what each kind of advancement allows; characteristics also need the D8 roll and must not be maxed out
  const cur0=pStats(p),maxed=k=>(p.adv||[]).filter(a=>a.vt===k).length>=2||(k==='ma'&&cur0.ma>=9)||(k==='st'&&cur0.st>=8)||(k==='av'&&cur0.av>=11)||(k==='ag'&&cur0.ag<=1)||(k==='pa'&&(cur0.pa==null||cur0.pa===''||num(cur0.pa)<=1));
  const hasPri=cats('P').some(x=>left(x).length>0),hasSec=cats('S').some(x=>left(x).length>0);
  const mode=()=>{const tr=dform.track.value,v=dform.vt.value;return tr==='cp'||(tr==='rc'&&(v==='p'||v==='pe'))?'P':tr==='cs'||(tr==='rc'&&(v==='s'||v==='se'))?'S':''};
  const isElite=()=>[...ELITE].some(x=>normSk(x)===normSk(dform.skill.value));
  const drawOpts=()=>{const md=mode(),box=$('#skOpts');if(!md){box.innerHTML='';return}
    const q=normSk(dform.skill.value),cur=q&&Object.values(SKILLS).flat().find(sk=>normSk(sk)===q);
    const groups=cats(md).map(x=>{const L=left(x).filter(sk=>!q||cur||normSk(sk).includes(q));return L.length?`<div class="skg">${skIcon(x)}${known?(md==='P'?'Primary':'Secondary'):'Any'}: ${CATN[x]}</div>${L.map(sk=>`<button type="button" class="sko${cur&&normSk(sk)===q?' on':''}" role="option" data-sk="${esc(sk)}" title="${esc(skPlain(sk))}">${esc(sk)}${ELITE.has(sk)?' <span class="tiny mute">elite</span>':''}</button>`).join('')}`:''}).join('');
    box.innerHTML=(cur&&skInfo(cur)?`<p class="skdesc small">${skIcon(SKCAT[normSk(cur)]||'T')} <b>${esc(cur)}:</b> ${esc(skPlain(cur))}</p>`:'')+(groups||`<p class="small mute" style="margin:6px 4px">${q?'No skill matches that.':'No skills left to choose here.'}</p>`)};
  const upd=()=>{const tr=dform.track.value,r=int0(dform.rcRoll.value);
    $('#rpBox').hidden=tr!=='rp';$('#rcBox').hidden=tr!=='rc';$('#vtBox').hidden=tr!=='rc';
    if(tr==='rc'){const okStats=RC_ROLL(r).filter(k=>!maxed(k)),okSet=new Set([...okStats,...(hasPri?['p']:[]),...(hasSec?['s']:[]),...(!hasPri&&!hasSec?['p']:[])]);
      for(const o of dform.vt.options){o.disabled=!okSet.has(o.value);o.hidden=!STAT_VT.has(o.value)&&o.value!=='p'&&o.value!=='s'}
      if(dform.vt.selectedOptions[0]?.disabled||dform.vt.selectedOptions[0]?.hidden)dform.vt.value=okStats[0]||(hasSec?'s':'p')}   // first allowed characteristic, else a skill
    else dform.vt.value=tr==='cs'?'s':'p';
    const md=mode();$('#skBox').hidden=!md;
    $('#rcWhat').innerHTML=tr!=='rc'?'':r?`Rolled <b>${r}</b>: ${RC_TXT(r)}, or take a primary or secondary skill instead.${RC_ROLL(r).some(maxed)?` <span class="mute">(${RC_ROLL(r).filter(maxed).map(k=>k.toUpperCase()).join(', ')} can't go any higher.)</span>`:''}`:'Roll the D8 here, or roll it at the table and enter the number. 1 AV · 2 AV or PA · 3–4 AV, MA or PA · 5 MA or PA · 6 AG or MA · 7 AG or ST · 8 any.';
    const vt=dform.vt.value,vte=STAT_VT.has(vt)?vt:vt[0]+(isElite()?'e':'');dform.spp.value=(c.adv[tr]||[])[k]??0;dform.value.value=c.val[tr==='rp'?'p':vte]??0;
    drawOpts()};
  const newRoll=()=>{const okStats=RC_ROLL(int0(dform.rcRoll.value)).filter(k=>!maxed(k));dform.vt.value=okStats[0]||(hasSec?'s':'p');upd()};   // a new roll suggests the first characteristic it allows
  $('#rcRollBtn').addEventListener('click',()=>{dform.rcRoll.value=String(roll(8));newRoll()});
  dform.track.addEventListener('change',()=>{advForm.ok=false;dform.skill.value='';upd()});dform.vt.addEventListener('change',upd);dform.rcRoll.addEventListener('change',newRoll);
  dform.skill.addEventListener('input',upd);
  dform.skill.addEventListener('keydown',e=>{if(e.key!=='Enter')return;const first=$('#skOpts .sko');const q=normSk(dform.skill.value);if(first&&!Object.values(SKILLS).flat().some(sk=>normSk(sk)===q)){e.preventDefault();dform.skill.value=first.dataset.sk;upd()}});
  $('#skOpts').addEventListener('click',e=>{const b=e.target.closest('.sko');if(!b)return;dform.skill.value=b.dataset.sk;upd()});
  upd();
}
/* Random primary skill, step 2: the two rolled skills are kept on the player, so closing this can't give a new roll. */
function rpChoose(pid){
  const p=P(pid),pr=p&&p.pendingRoll;if(!pr||!Array.isArray(pr.skills))return;
  const c=cfg(),uniq=[...new Set(pr.skills)];
  const skLink=sk=>{const v=skInfo(sk);return v?`<a class="skl" href="#skill-${v.k}">${esc(sk)}</a>`:esc(sk)};
  openDlg('Random primary skill',`<p>${esc(p.name)} rolled twice on the <b>${esc(CATN[pr.cat]||'')}</b> skill table. Choose one:</p>
  <div class="forfopts">${uniq.map((sk,i)=>{const d=skPlain(sk);return `<label class="c" style="align-items:flex-start;flex-wrap:wrap"><input type="radio" name="sk" value="${esc(sk)}"${i===0?' checked':''} style="margin-top:4px"> <span class="skc">${skIcon(SKCAT[normSk(sk)]||'T')}${skLink(sk)}</span>${ELITE.has(sk)?' <span class="tiny mute">elite</span>':''}<span class="tiny mute" style="margin-left:auto">${pr.skills.map((s2,j)=>s2===sk&&pr.dice?.[j]?'D6s '+esc(pr.dice[j]):'').filter(Boolean).join(' · ')}</span>${d?`<span class="tiny mute" style="flex-basis:100%;padding-left:28px;line-height:1.4;margin-top:2px">${esc(d.length>150?d.slice(0,147).replace(/\s+\S*$/,'')+'…':d)}</span>`:''}</label>`}).join('')}</div>
  ${uniq.length===1?'<p class="small mute">Both rolls gave the same skill.</p>':''}
  <p class="tiny mute">Costs ${num(pr.spp)} SPP. The roll is saved, so closing this window keeps the same two skills for later.</p>`,{submit:'Take this skill',handler:async g=>{
    const sk=g('sk');if(!pr.skills.includes(sk))bad('Choose one of the two skills.');
    const cur=P(pid);if(!cur?.pendingRoll)bad('This roll has already been used.');
    const vt=ELITE.has(sk)?'pe':'p',value=pr.value!=null?num(pr.value):num(c.val[vt]),o={...strip(cur)};delete o.pendingRoll;
    const tmR=T(cur.teamId),capR=tmR?teamBuildCap(tmR):startTr(),tvInc=tmR&&!teamLocked(tmR)?Math.max(value,num(c.val[vt]??0)):value;
    if(tmR&&!teamLocked(tmR)&&pActive(cur)&&teamMoney(tmR).tv+tvInc>capR)bad(`During team building a team's value can't go above ${fmtK(capR)}.`);
    await put('players',pid,{...o,adv:[...(cur.adv||[]),{track:'rp',vt,skill:sk,spp:num(pr.spp),value,rolls:pr.skills.join(' / '),mid:pr.mid||advMid(cur),at:Date.now()}],updatedAt:Date.now()});
    logEv(`${p.name}: advancement ${sk} (random, ${num(pr.spp)} SPP)`,'#player-'+pid);
    setTimeout(()=>openDlg('New skill!',`<div class="gained">${skIcon(SKCAT[normSk(sk)]||'T')}<div><b>${skLink(sk)}</b><span>${esc(p.name)} gained a new ${esc(CATN[SKCAT[normSk(sk)]]||'')} skill${ELITE.has(sk)?' (elite)':''}.</span></div></div>`,{submit:''}),80)}});
}
function matchForm(m,day){   // day: a new match's date (from the calendar)
  const n=!m,defRound=(Math.max(0,...[...S.data.matches.values()].filter(x=>kindOf(x)==='league'&&!x.archived).map(x=>int0(x.round)))||1);
  m=m||{kind:isAdm()?'league':'friendly',round:isAdm()?defRound:0,date:isDate(day)?day:''};
  const preSt=!started();
  const opts=teamOpts('Choose a team').map(([id,nm])=>[id,preSt&&id&&T(id)?.locked?`${nm} (locked)`:nm]);
  if(!n){for(const id of [m.home,m.away])if(T(id)&&!opts.some(o=>o[0]===id))opts.push([id,T(id).name])}
  const kinds=[...(isAdm()?[['league','League']]:[]),['friendly','Friendly'],...(n?[['lists','Team list one-off']]:[])];
  const lopts=lfxListOpts();
  openDlg(n?'Add match':'Edit fixture',`<div class="fields">
  ${m.bracket?`<p class="full small mute">Playoff match from a bracket: teams are set by the bracket.</p>`:sel('Type','kind',kinds,isAdm()?kindOf(m):'friendly','full')}
  ${!isAdm()?'<p class="full tiny mute lgonly">Coaches can add friendlies for their own teams. League fixtures are set by the commissioner or an admin.</p>':''}
  ${preSt?'<p class="full tiny mute frpreonly">Before the league starts, both teams must be locked on their team pages before playing a pre-season friendly.</p>':''}
  <p class="full tiny mute lfxonly">A game between two team lists. It's kept apart from the league: no standings, SPP, injuries or treasury.</p>
  ${m.bracket?'':fld('Round','round',kindOf(m)==='friendly'?'':(m.round??''),'type="number" min="0" inputmode="numeric"','lgonly')}
  ${scheduleFields(m)}
  ${m.bracket?'':sel('Home team','home',opts,m.home||'','full lgonly')+sel('Away team','away',opts,m.away||'','full lgonly')}
  ${n?sel('Home team list','lhome',lopts,'','full lfxonly')+sel('Away team list','laway',lopts,'','full lfxonly'):''}</div>`,{handler:async g=>{
    const date=g('date');if(date&&!isDate(date))bad('Use a valid date.');
    if(n&&g('kind')==='lists')return lfxCreate(g('lhome'),g('laway'),date);
    const o={...(n?{}:strip(m)),updatedAt:Date.now()};
    readSchedule(g,o);
    if(!m.bracket){const h=g('home'),a=g('away');if(!h||!a)bad('Pick both teams.');if(h===a)bad('A team can\'t play itself.');
      if(!n&&(h!==m.home||a!==m.away||g('kind')!==kindOf(m))){
        if(m.status==='played')bad('Clear the result before changing teams or match type.');
        if(m.phase||m.live||m.pre)bad('Cancel the pre-game or live match before changing teams or match type.');
      }
      if(!isAdm()&&!canTeam(h)&&!canTeam(a))bad('One of the teams must be yours.');
      const kd=isAdm()?(g('kind')||'league'):'friendly';
      if(!started()&&kd==='friendly'){
        const unlk=[T(h),T(a)].filter(t=>t&&!teamLocked(t));
        if(unlk.length)bad(`Before the league starts, ${unlk.map(t=>t.name).join(' and ')} must be locked on ${unlk.length>1?'their team pages':'its team page'} before playing a friendly.`);
      }
      Object.assign(o,{kind:kd,round:kd==='friendly'?0:int0(g('round')),home:h,away:a})}
    if(n)Object.assign(o,{status:'scheduled',createdAt:Date.now()});
    const id=n?uid():m.id;
    if(n)await put('matches',id,o);else await saveMatchEdit(m,o);
    logEv(`${n?'Scheduled':'Edited'} ${tname(o.home)} v ${tname(o.away)}`,'#match-'+id);if(n)location.hash='#match-'+id;toast('Match saved.');
  }});
  watchSchedule(m);
  let savedRound=int0(m.round)||defRound;
  const k=dform.kind;if(k){const show=()=>{const L=k.value==='lists',F=k.value==='friendly';
    for(const e of dform.querySelectorAll('.lgonly'))e.style.display=L?'none':'';
    for(const e of dform.querySelectorAll('.lfxonly'))e.style.display=L?'':'none';
    for(const e of dform.querySelectorAll('.frpreonly'))e.style.display=F?'':'none';
    dform.time.disabled=L;dform.venue.disabled=L;
    if(dform.round){if(!F&&dform.round.value)savedRound=int0(dform.round.value)||savedRound;
      dform.round.disabled=F;dform.round.placeholder=F?'Not used':'';dform.round.value=F?'':(dform.round.value||String(savedRound));
      const rl=dform.round.closest('label');if(rl)rl.style.opacity=F?'.5':''}};
    k.addEventListener('change',show);show()}
  else{for(const e of dform.querySelectorAll('.lfxonly'))e.style.display='none';for(const e of dform.querySelectorAll('.frpreonly'))e.style.display='none'}
}
function reportForm(m){
  const played=m.status==='played',fr=kindOf(m)==='friendly',skCols=fr?STATKEYS.filter(k=>k!=='mvp'):STATKEYS;
  let acknowledged='';
  const shown=new Map();
  const injuryFields=(p,existing)=>{
    const entries=existing.length?existing:[{kind:''}];
    return entries.map(({kind},i)=>`<select name="inj_${esc(p.id)}" aria-label="Injury ${i+1} for ${esc(p.name)}">
      <option value="">-</option>${injOpts().map(([v,l])=>`<option value="${v}"${kind===v?' selected':''}>${esc(l)}</option>`).join('')}
      ${kind&&!Object.hasOwn(INJ,kind)?`<option value="${esc(kind)}" selected>${esc(kind)}</option>`:''}</select>`).join('<br>');
  };
  const side=tid=>{
    const list=roster(tid).filter(p=>pActive(p)||(m.stats||{})[p.id]||(m.injuries||[]).some(j=>j.pid===p.id));
    if(!list.length)return '<p class="mute small">No players on this roster. Team totals can still be recorded.</p>';
    return `<div class="scroll"><table class="ptab"><thead><tr><th>Played</th><th>Player</th>${skCols.map(k=>`<th class="n" title="${k==='ttm'?'Successful throw team-mate (thrower)':k==='land'?'Thrown player landed safely':''}">${STATLBL[k]}</th>`).join('')}<th>Injury</th></tr></thead><tbody>${list.map(p=>{
      const s=(m.stats||{})[p.id],inj=(m.injuries||[]).filter(j=>j.pid===p.id),mng=!played&&pst(p.id).mng;
      shown.set(p.id,{tid,inj});
      const on=played?!!s:!mng;
      return `<tr><td><input type="checkbox" name="pl_${esc(p.id)}"${on?' checked':''} aria-label="${esc(p.name)} played"></td><td style="white-space:nowrap">#${esc(p.num??'')} ${esc(p.name)}${mng?' <span class="pill red">MNG</span>':''}</td>${skCols.map(k=>k==='mvp'?`<td><input type="checkbox" name="${k}_${esc(p.id)}"${int0(s?.mvp)?' checked':''} aria-label="MVP"></td>`:`<td><input type="number" min="0" max="20" inputmode="numeric" name="${k}_${esc(p.id)}" value="${int0(s?.[k])||''}" aria-label="${STATLBL[k]}"></td>`).join('')}<td>${injuryFields(p,inj)}</td></tr>`}).join('')}</tbody></table></div>`;
  };
  const po=kindOf(m)==='playoff';
  openDlg((played?'Edit result: ':'Enter result: ')+tname(m.home)+' v '+tname(m.away),`<div class="fields">
  <div class="full tgrid" style="--cols:3;margin-top:0"><span></span><span class="tgh">Score</span><span class="tgh">Casualties caused</span><span class="tgh">Winnings (k)</span>
  ${[['h',m.home],['a',m.away]].map(([x,tid])=>`<span class="tgn">${crest(T(tid),26)}${esc(tname(tid))}</span><input name="${x}s" value="${played?int0(m[x+'s']):''}" type="number" min="0" max="30" required inputmode="numeric" aria-label="${esc(tname(tid))} score"><input name="${x}cas" value="${played?int0(m[x+'cas']):0}" type="number" min="0" max="30" inputmode="numeric" aria-label="${esc(tname(tid))} casualties caused"><input name="win${x.toUpperCase()}" value="${played?num(m['win'+x.toUpperCase()]):''}" type="number" min="0" max="500" step="5" inputmode="numeric" aria-label="${esc(tname(tid))} winnings (k)">`).join('')}</div>
  ${fr?'<p class="full tiny mute" style="margin:0">Friendly game house rule: winnings are one shared D3 × 10k + 10k for both teams (+10k for the winner, not tied to fan factor), and there is no MVP.</p>':''}
  ${fld('Date played','date',m.date||today(),'type="date"')}
  ${sel('Did a team concede?','conc',[['','No'],['home',tname(m.home)+' conceded'],['away',tname(m.away)+' conceded']],m.conc||'','full')}
  ${po?sel('If drawn, who advances?','winner',[['','Choose the tie-break winner'],[m.home,tname(m.home)],[m.away,tname(m.away)]],m.winner||'','full'):''}</div>
  <h3 class="crh" style="margin:18px 0 6px">${crest(T(m.home),26)}${esc(tname(m.home))}</h3>${side(m.home)}
  <h3 class="crh" style="margin:18px 0 6px">${crest(T(m.away),26)}${esc(tname(m.away))}</h3>${side(m.away)}
  <p class="tiny mute">Untick “Played” for players who didn't take part (players marked MNG are unticked for you). CAS here means casualties that earn SPP; the team “casualties caused” total above is what counts in the standings. TTM = successful throw team-mate (thrower), Landed = thrown player landed safely. Winnings go straight into each team's treasury.</p>
  <label class="f" style="margin-top:12px">Match notes<textarea name="notes" maxlength="4000">${esc(m.notes||'')}</textarea></label>`,{wide:true,submit:'Save result',handler:async(g,fd)=>{
    const date=g('date');if(!isDate(date))bad('Enter the date the match was played.');
    if(g('hs')===''||g('as')==='')bad('Enter both scores.');
    const hs=int0(g('hs')),as=int0(g('as'));
    const conc=g('conc')==='home'||g('conc')==='away'?g('conc'):null;
    let winner=null;if(po&&hs===as&&!conc){winner=g('winner');if(!winner)bad('A drawn playoff game needs a tie-break winner.')}
    // Keep historical entries that no longer have a row on either roster.
    const stats=Object.fromEntries(Object.entries(m.stats||{}).filter(([pid])=>!shown.has(pid)));
    const injuryEdits=new Map(),addedInjuries=[],warn=[];
    for(const [tid,score,cas] of [[m.home,hs,int0(g('hcas'))],[m.away,as,int0(g('acas'))]]){
      let tds=0,cs=0,mvp=0;
      for(const [k,row] of shown){
        if(row.tid!==tid)continue;
        const p=P(k);
        if(!p||p.teamId!==tid)bad('The roster changed. Reopen this result before saving.');
        fd.getAll('inj_'+k).forEach((kind,i)=>{
          const old=row.inj[i];
          if(old?.kind===kind)return;
          if(kind&&!Object.hasOwn(INJ,kind))bad('Choose a listed injury.');
          if(old)injuryEdits.set(old,kind?{...old,kind}:null);
          else if(kind)addedInjuries.push({pid:k,kind});
        });
        if(fd.has('pl_'+k)){const s={...m.stats?.[k]};for(const sk of STATKEYS)s[sk]=sk==='mvp'?(fr?0:(fd.has('mvp_'+k)?1:0)):int0(g(sk+'_'+k));stats[k]=s;tds+=s.td;cs+=s.cas;mvp+=s.mvp}
        else if(skCols.some(sk=>sk==='mvp'?fd.has('mvp_'+k):int0(g(sk+'_'+k))))warn.push(`${p.name} has stats but isn't ticked as played, so the stats won't be saved.`);
      }
      const tn=tname(tid);
      if(Object.keys(stats).some(id=>P(id)?.teamId===tid)&&tds!==score)warn.push(`${tn}: player touchdowns add up to ${tds}, but the score is ${score}.`);
      if(cs>cas)warn.push(`${tn}: players are credited with ${cs} casualties, more than the team total of ${cas}.`);
      if(mvp>(conc===(tid===m.home?'away':'home')?2:1))warn.push(`${tn}: ${mvp} MVPs ticked.`);
    }
    const injuries=(m.injuries||[]).map(j=>injuryEdits.has(j)?injuryEdits.get(j):j).filter(Boolean).concat(addedInjuries);
    const signature=JSON.stringify([...fd]);
    if(warn.length&&signature!==acknowledged){acknowledged=signature;dmsg(`<div class="note warn small"><b>Please check:</b><ul>${warn.map(w=>`<li>${esc(w)}</li>`).join('')}</ul>Press “Save result” again to save anyway.</div>`);return false}
    const cur=m;if(cur.status!=='played')await settleEm(cur);
    const winH=Math.min(500,Math.max(0,num(g('winH')))),winA=Math.min(500,Math.max(0,num(g('winA'))));
    const nextM={...strip(cur),...(cur.live?{live:{...cur.live,on:false,endedAt:Date.now()}}:{}),phase:'done',status:'played',date,hs,as,hcas:int0(g('hcas')),acas:int0(g('acas')),winH,winA,winner,conc,stats,injuries,notes:g('notes'),updatedAt:Date.now()};
    if(cur.status!=='played'){const ms=captureMatchSnap({...nextM,id:m.id});if(ms)nextM.snap=ms}
    else if(cur.snap&&cur.snap.h&&cur.snap.a){const ms=updateMatchSnap(cur,{...nextM,id:m.id});if(ms)nextM.snap=ms}
    const adjustments=[],teams=[];
    for(const tid of [m.home,m.away]){
      const tm0=T(tid);
      if(tm0&&(tm0.inducements||[]).some(x=>x.mid===m.id)){
        teams.push([tm0,{...strip(tm0),inducements:(tm0.inducements||[]).filter(x=>x.mid!==m.id),updatedAt:Date.now()}]);
      }
    }
    const jms=jmOf(m.id).map(p=>[p,{...strip(p),status:'released',releasedAt:nextM.updatedAt,updatedAt:nextM.updatedAt}]);
    if(cur.status==='played'){
      for(const [tid,wk,opp] of [[m.home,'winH',m.away],[m.away,'winA',m.home]]){
        const tm0=T(tid),dw=num(nextM[wk])-num(cur[wk]);
        if(tm0&&dw&&Array.isArray(tm0.ledgerSince?.mids)&&tm0.ledgerSince.mids.includes(m.id)){
          const lid=uid(),le={teamId:tid,amount:dw,note:'Adjusted winnings vs '+tname(opp),date,at:Date.now()};
          adjustments.push([lid,le]);
        }
      }
    }
    await saveMatchEdit(m,nextM,adjustments,teams,jms);
    delete postDraft[m.id];
    logEv(`Result: ${tname(m.home)} ${hs} – ${as} ${tname(m.away)}`,'#match-'+m.id);toast('Result saved.');
  }});
}
function ledgerForm(tid){
  if(!isAdm())return;
  openDlg('Treasury entry: '+tname(tid),`<div class="fields">${fld('Amount (k) — negative for spending','amount','','type="number" step="5" min="-2000" max="2000" required inputmode="numeric" placeholder="-50"')}${fld('Date','date',today(),'type="date"')}${fld('What for','note','','maxlength="120" placeholder="e.g. Bought a team re-roll" required','full')}</div>`,{handler:async g=>{
    if(g('amount')===''||!num(g('amount')))bad('Enter an amount other than zero.');if(!g('note'))bad('Say what the entry is for.');
    const amt=Math.round(num(g('amount'))/5)*5;if(Math.abs(amt)>2000)bad('Entries are limited to 2,000k either way.');
    await put('ledger',uid(),{teamId:tid,amount:amt,note:g('note'),date:isDate(g('date'))?g('date'):today(),at:Date.now()});logEv(`${tname(tid)}: treasury ${amt>0?'+':''}${fmtK(amt)}${g('note')?' ('+g('note')+')':''}`,'#games-'+tid);toast('Treasury updated.');
  }});
}
function roundRobin(ids,double){
  const a0=[...ids];if(a0.length%2)a0.push(null);
  const n=a0.length,rounds=[],hc={};let a=a0;
  for(let r=0;r<n-1;r++){
    const pairs=[];
    for(let i=0;i<n/2;i++){const x=a[i],y=a[n-1-i];if(x==null||y==null)continue;
      const hx=hc[x]||0,hy=hc[y]||0,swap=hx!==hy?hx>hy:(r+i)%2===1,pr=swap?[y,x]:[x,y];hc[pr[0]]=(hc[pr[0]]||0)+1;pairs.push(pr)}
    rounds.push(pairs);a=[a[0],a[n-1],...a.slice(1,n-1)];
  }
  if(double)rounds.push(...rounds.map(p=>p.map(([h,w])=>[w,h])));
  return rounds;
}
async function putRounds(rr,start,d0,gap){
  const total=rr.reduce((s,r)=>s+r.length,0);let done=0;const sub=$('#dsub'),t0=Date.now();
  for(let r=0;r<rr.length;r++)for(const [h,a] of rr[r]){
    await put('matches',uid(),{kind:'league',round:start+r,date:isDate(d0)?addDays(d0,r*gap):'',home:h,away:a,status:'scheduled',createdAt:t0+done});
    done++;if(sub)sub.textContent=`Creating ${done}/${total}…`;
  }
  return total;
}
/* ---------- starting the league: random seeds, teams locked in ---------- */
function startForm(){
  const teams=[...S.data.teams.values()].filter(t=>!t.retired).sort((a,b)=>String(a.name).localeCompare(String(b.name)));
  if(teams.length<2){toast('Add at least two teams first.');return}
  const hasLeague=[...S.data.matches.values()].some(m=>kindOf(m)==='league'&&!m.archived);
  const nextR=Math.max(0,...[...S.data.matches.values()].filter(m=>kindOf(m)==='league'&&!m.archived).map(m=>int0(m.round)))+1;
  const cnt=id=>roster(id).filter(pActive).length;
  openDlg('Start the league',`<p class="small">This draws the seeds at random and locks the teams in. From then on:</p><ul class="small">${STARTED_RULES.map(x=>`<li>${x}</li>`).join('')}</ul><p class="small">You can reopen team building later if needed.</p>
  <fieldset style="border:1px solid var(--line);border-radius:10px;padding:8px 12px;margin:0 0 12px"><legend class="small">Teams taking part</legend>${teams.map(t=>{if(t.locked)return chk(`${esc(t.name)} <span class="tiny mute">${cnt(t.id)} players, locked for friendlies (ready)</span>`,'t_'+t.id,true);const iss=teamIssues(t),ov=teamAuditOver(t),ovNote=ov.over?` Over starting budget by +${fmtK(ov.over)} (${fmtK(ov.total)} vs ${fmtK(ov.cap)}).`:'';return chk(`${esc(t.name)} <span class="tiny ${iss.length||ov.over?'err':'mute'}">${iss.length?'Not ready: '+iss.map(esc).join(' ')+esc(ovNote):ov.over?`${cnt(t.id)} players —${esc(ovNote)}`:cnt(t.id)+' players, ready'}</span>`,'t_'+t.id,true)}).join('')}</fieldset>
  <div class="full">${chk('Also create the league schedule from the seeds (round-robin)','sched',!hasLeague)}${hasLeague?'<p class="tiny mute" style="margin:2px 0 8px">There are league fixtures already; leave this off unless you want more.</p>':''}</div>
  <div class="fields" id="stSched">${sel('Format','fmt',[['1','Single round-robin'],['2','Double (home and away)']],'1')}${fld('First round number','start',nextR,'type="number" min="1" inputmode="numeric"')}${fld('First round date (optional)','date','','type="date"')}${fld('Days between rounds','gap',7,'type="number" min="0" inputmode="numeric"')}</div>`,{submit:'Start the league',handler:async(g,fd)=>{
    const ids=teams.filter(t=>fd.has('t_'+t.id)).map(t=>t.id);if(ids.length<2)bad('Choose at least two teams.');
    const rnd=new Uint32Array(ids.length);crypto.getRandomValues(rnd);
    for(let i=ids.length-1;i>0;i--){const j=rnd[i]%(i+1);[ids[i],ids[j]]=[ids[j],ids[i]]}
    for(const tid of Object.keys(preTimers)){clearTimeout(preTimers[tid]);delete preTimers[tid]}
    await Promise.all(Object.values(preFlushing).filter(Boolean));
    preResetting=true;
    try{
      const d=derive(),now=Date.now(),d0=today();
      for(const t0 of teams){
        const curT=T(t0.id);if(!curT)continue;
        if(curT.locked){
          const o=strip(curT);delete o.locked;delete o.lockedAt;delete o.lockedOn;delete o.preBuf;delete o.ledgerCut;delete o.redraftCap;delete o.baseFans;delete o.carryOver;o.updatedAt=now;
          await put('teams',curT.id,o);S.data.teams.set(curT.id,{...o,id:curT.id});
          ledgerOpen.delete(curT.id);ver++;continue;
        }
        const curTr=teamMoney(curT).treasury;
        const winMids=d.allPlayed.filter(m=>(m.home===curT.id&&num(m.winH))||(m.away===curT.id&&num(m.winA))).map(m=>m.id);
        const oldLed=[...S.data.ledger.values()].filter(e=>e.teamId===curT.id).map(e=>e.id);
        const lid=uid(),le={teamId:curT.id,amount:curTr,note:'Starting treasury',date:d0,at:now};
        await put('ledger',lid,le);S.data.ledger.set(lid,{...le,id:lid});
        const o=strip(curT);delete o.preBuf;delete o.ledgerCut;delete o.redraftCap;delete o.baseFans;delete o.carryOver;
        if(winMids.length)o.ledgerSince={at:now,mids:winMids};else delete o.ledgerSince;
        o.updatedAt=now;
        await put('teams',curT.id,o);S.data.teams.set(curT.id,{...o,id:curT.id});
        for(const oldId of oldLed){await del('ledger',oldId);S.data.ledger.delete(oldId)}
        ledgerOpen.delete(curT.id);ver++;
      }
      for(const rt of [...S.data.teams.values()].filter(x=>x.retired&&x.preBuf))await flushPreBuf(rt.id);
      const lObj={...strip(lg()),started:true,startedOn:d0,startedAt:now,seeds:ids,updatedAt:now};
      await put('league','main',lObj);S.data.league.set('main',{...lObj,id:'main'});ver++;
    }finally{preResetting=false}
    let msg='The league has started. Seeds drawn and treasury logs reset.';
    if(fd.has('sched')){const rr=roundRobin(ids,g('fmt')==='2');const n=await putRounds(rr,Math.max(1,int0(g('start'))),g('date'),int0(g('gap')));msg+=` ${n} fixtures created.`}
    logEv('Started the league (seeds drawn, fresh treasury logs)','#league');toast(msg);location.hash='#league';
  }});
  const tog=()=>{$('#stSched').hidden=!dform.sched.checked};dform.sched.addEventListener('change',tog);tog();
}
function leagueStatusCard(){
  const c=cfg(),seeds=(Array.isArray(c.seeds)?c.seeds:[]).filter(id=>T(id)),nPlayed=derive().played.length;
  const lockedT=[...S.data.teams.values()].filter(t=>!t.retired&&t.locked).sort((a,b)=>String(a.name).localeCompare(String(b.name)));
  if(!started())return `<div class="card sec"><div class="row between"><h3>Team building${c.season?' · '+esc(c.season):''}</h3>${adminUI()?'<button class="btn pri" data-act="startLeague">Start the league…</button>':''}</div>
    <p class="small" style="margin:8px 0 0">The league hasn't officially started. Until it does, firing a player or removing staff gives back what was paid, re-rolls cost their normal price, and extra dedicated fans can be bought (${fmtK(DF_COST)} each, up to 3). Teams that are ready can lock in early on their team page to play pre-season friendlies and advance under post-start rules. Starting the league draws the seeds at random and locks the remaining teams in.${nPlayed?` <b>${nPlayed} game${nPlayed===1?' has':'s have'} already been played</b>, so the commissioner will probably want to start the league now.`:''}</p>${lockedT.length?`<p class="small" style="margin:8px 0 0"><b>Locked for pre-season friendlies (${lockedT.length}):</b> ${lockedT.map(t=>`<a href="#team-${esc(t.id)}">${esc(t.name)}</a>`).join(' · ')}</p>`:''}</div>`;
  return `<div class="card sec"><div class="row between"><h3>League started${c.startedOn?' '+esc(fmtDate(c.startedOn)):''}</h3>${adminUI()?'<span class="row"><button class="btn sm" data-act="unstartLeague">Reopen team building</button><button class="btn sm" data-act="newSeason">End season…</button></span>':''}</div>
    <p class="small" style="margin:8px 0 4px">Teams are locked in:</p><ul class="small" style="margin:0">${STARTED_RULES.map(x=>`<li>${x}</li>`).join('')}</ul>
    ${seeds.length?`<h4 style="margin:12px 0 6px">Seeds (drawn at random)</h4><ol class="seeds">${seeds.map(id=>`<li>${tl(id)}</li>`).join('')}</ol>`:''}</div>`;
}
/* ---------- new season: keep the final table, put last season's games away, optional redraft ---------- */
function nextSeasonName(n){const m=String(n||'').match(/^(.*?)(\d+)(\D*)$/);return m?m[1]+(int0(m[2])+1)+m[3]:(n?n+' (next)':'Season 2')}
function redraftRecord(d,tid){
  let w=0,dr=0,l=0;
  for(const m of d.played){
    if(kindOf(m)!=='league'&&kindOf(m)!=='playoff')continue;
    if(m.home!==tid&&m.away!==tid)continue;
    const r=mRes(m)[m.home===tid?0:1];
    if(r==='W')w++;else if(r==='D')dr++;else l++;
  }
  return {w,d:dr,l};
}
const healName=k=>k==='si'?'Niggling injury':'−1 '+String(k||'').toUpperCase();
/* Off-season Rest & Relaxation (Third Season): a D6 for each niggling injury and, if the player was temporarily retired,
   for each lost characteristic point. +1 with an apothecary; 4+ heals it. */
function restRolls(p,t,season){
  const x=pst(p.id),plus=t.apothecary?1:0,out=[];
  const go=(k,n)=>{for(let i=0;i<n;i++){const r=roll(6);out.push({pid:p.id,name:p.name||'Unnamed',tid:t.id,k,r,plus,ok:r+plus>=4,season})}};
  go('si',x.ni);
  if(p.status==='retired')for(const [k,v] of Object.entries(x.mod))go(k,Math.abs(v));
  return out;
}
const withHealed=(po,rolls)=>{const ok=rolls.filter(r=>r.ok);if(ok.length)po.healed=[...(Array.isArray(po.healed)?po.healed:[]),...ok.map(r=>({k:r.k,season:r.season,at:Date.now()}))];return po};
const clearManualMng=inj=>Array.isArray(inj)?inj.map(j=>j&&j.mng?{...j,mng:false}:j):inj;
function seasonForm(){
  const c=cfg(),d=derive(),old=c.season||'Season 1',teams=[...S.data.teams.values()].filter(t=>!t.retired);
  const unplayed=d.ms.filter(m=>m.status!=='played').length,top=d.table[0];
  openDlg('End the season and start a new one',`<p class="small">The final table of <b>${esc(old)}</b> is saved on the League tab${top&&d.ts[top.id]?.p?` (top of the table: <b>${esc(tname(top.id))}</b>)`:''}. This season's games and playoff brackets move to “earlier seasons”: standings and fixtures start empty, while players keep their SPP, injuries and career stats. The league goes back to team building.</p>
  ${unplayed?`<p class="note warn small">${unplayed} game${unplayed===1?' is':'s are'} still unplayed. They'll be put away with this season.</p>`:''}
  <div class="fields">${fld('Name of the new season','season',nextSeasonName(old),'maxlength="60" required','full')}
  <div class="full">${chk('Redraft every team (rebuild from a new budget)','redraft',true)}</div>
  <div class="full">${chk('Roll for injuries healing in the off-season (Rest &amp; Relaxation)','rest',true)}<p class="tiny mute" style="margin:2px 0 0 30px">A D6 for each niggling injury, and for each lost characteristic of a temporarily retired player. On 4+ it heals (+1 if the team has an apothecary). The site rolls, and the results are listed under the season on this page.</p></div></div>
  <div id="rdBox"><p class="tiny mute" style="margin:4px 0 8px">Each team's treasury is set to its redraft budget (counting league &amp; playoff matches), while dedicated fans carry over. Re-rolls, sideline staff and inducements are cleared and bought again. Every player (including temporarily retired players) waits on the team page to be re-signed for their current value plus an agent fee per season played, or let go.</p>
  <div class="fields">${fld('Base budget (k)','rdBase',startTr(),'type="number" min="0" step="5" inputmode="numeric"')}${fld('Agent fee per season played (k)','rdFee',20,'type="number" min="0" step="5" inputmode="numeric"')}
  ${fld('Per win — league &amp; playoffs (k)','rdW',40,'type="number" min="0" step="5" inputmode="numeric"')}${fld('Per draw (k)','rdD',30,'type="number" min="0" step="5" inputmode="numeric"')}${fld('Per loss (k)','rdL',20,'type="number" min="0" step="5" inputmode="numeric"')}${fld('Budget cap (k, 0 = none; BB2025: 1300)','rdCap',0,'type="number" min="0" step="5" inputmode="numeric"')}
  <div class="full">${chk("Add the team's treasury to its budget",'rdTr',true)}</div></div><p class="small" id="rdPrev" style="margin:8px 0 0"></p></div>`,{submit:'Start the new season',danger:true,wide:true,handler:async(g,fd)=>{
    const name=g('season');if(!name)bad('Name the new season.');if(name===old||seasonNames().includes(name))bad('A season with that name already exists. Give the new season a unique name.');
    const dueEm=[...S.data.teams.values()].filter(t=>!t.retired&&emDue(t.id).length);if(dueEm.length)bad(emDueMsg(dueEm.map(t=>t.id)));
    for(const tid of Object.keys(preTimers)){clearTimeout(preTimers[tid]);delete preTimers[tid]}
    for(const t0 of S.data.teams.values())if(t0.preBuf)await flushPreBuf(t0.id);
    const dNow=derive(),curTeams=[...S.data.teams.values()].filter(t=>!t.retired);
    const rest=[],rests=(p,t)=>{const L=fd.has('rest')?restRolls(p,t,old):[];rest.push(...L);return L};
    const rd=fd.has('redraft'),o={base:num(g('rdBase')),fee:Math.max(0,num(g('rdFee'))),w:num(g('rdW')),d:num(g('rdD')),l:num(g('rdL')),cap:Math.max(0,num(g('rdCap'))),tr:fd.has('rdTr')};
    const calcBud=(x,tr)=>{const raw=Math.max(0,o.base+(o.tr?Math.max(0,tr):0)+x.w*o.w+x.d*o.d+x.l*o.l);return o.cap>0?Math.min(o.cap,raw):raw};
    const sub=$('#dsub'),step=t=>{if(sub)sub.textContent=t};
    const table=dNow.table.filter(r=>T(r.id)).map((r,i)=>({pos:i+1,id:r.id,name:tname(r.id),p:r.p,w:r.w,d:r.d,l:r.l,tf:r.tf,ta:r.ta,cf:r.cf,ca:r.ca,pts:r.pts}));
    const budgets=rd?Object.fromEntries(curTeams.map(t=>{const x=redraftRecord(dNow,t.id),tr=teamMoney(T(t.id)||t).treasury;return [t.id,{tr,b:calcBud(x,tr)}]})):{};
    let i=0;const cur=[...S.data.matches.values()].filter(m=>!m.archived),brs=[...S.data.brackets.values()].filter(b=>!b.archived);
    for(const m of cur){await put('matches',m.id,{...strip(m),archived:old});step(`Putting games away ${++i}/${cur.length}…`)}
    for(const b of brs)await put('brackets',b.id,{...strip(b),archived:old});
    if(rd){i=0;for(const t of curTeams){
      const bud=budgets[t.id],curT=T(t.id)||t,to={...strip(curT),rerolls:0,assistants:0,cheerleaders:0,apothecary:false,staffPaid:{},inducements:[],baseFans:Math.max(1,int0(curT.fans)||1),redraftCap:bud.b,updatedAt:Date.now()};
      delete to.captainId;delete to.carryOver;delete to.locked;delete to.lockedAt;delete to.lockedOn;
      await put('teams',t.id,to);
      if(bud.b-bud.tr)await put('ledger',uid(),{teamId:t.id,amount:bud.b-bud.tr,note:`Redraft budget for ${name}`,date:today(),at:Date.now()});
      for(const p of roster(t.id).filter(x=>pTakesSlot(x)||x.status==='unsigned')){
        const curP=P(p.id),po=strip(curP);if(Array.isArray(po.inj))po.inj=clearManualMng(po.inj);
        if(p.journeyman||p.status==='unsigned'){await put('players',p.id,{...po,status:'released',updatedAt:Date.now()});continue}
        const nextSeas=int0(p.seasons)+1;
        await put('players',p.id,{...withHealed(po,rests(p,curT)),status:'unsigned',seasons:nextSeas,resign:pValue(p)+o.fee*nextSeas,updatedAt:Date.now()});
      }
      step(`Redrafting ${++i}/${curTeams.length}…`)}}
    else{i=0;for(const t of curTeams){
      const curT=T(t.id)||t,tmNow=teamMoney(curT),capKeep=Math.max(startTr(),tmNow.tv+Math.max(0,tmNow.treasury));
      const to={...strip(curT),staffPaid:{},inducements:[],baseFans:Math.max(1,int0(curT.fans)||1),redraftCap:capKeep,carryOver:true,updatedAt:Date.now()};
      delete to.locked;delete to.lockedAt;delete to.lockedOn;
      await put('teams',t.id,to);
      for(const p of roster(t.id).filter(x=>pTakesSlot(x)||x.status==='unsigned')){
        const curP=P(p.id),po=strip(curP);if(Array.isArray(po.inj))po.inj=clearManualMng(po.inj);
        if(p.journeyman||p.status==='unsigned'){await put('players',p.id,{...po,status:'released',updatedAt:Date.now()});continue}
        await put('players',p.id,{...withHealed(po,rests(p,curT)),paid:0,seasons:int0(p.seasons)+1,updatedAt:Date.now()});
      }
      step(`Updating teams ${++i}/${curTeams.length}…`)}}
    const l=lg();await put('league','main',{...strip(l),season:name,started:false,seeds:[],byes:{},seasons:[...(Array.isArray(l.seasons)?l.seasons:[]),{name:old,ended:today(),table,redraft:rd,...(rest.length?{rest:rest.map(({season,...r})=>r)}:{})}],updatedAt:Date.now()});
    logEv(`Ended ${old} and started ${name}${rd?' with a redraft':''}${rest.length?`; off-season healing: ${rest.filter(r=>r.ok).length} of ${rest.length} rolls succeeded`:''}`,'#league');toast(`${name} has begun.${rd?' Coaches can now re-sign their players on their team pages.':''}`);location.hash='#league';
  }});
  const upd=()=>{$('#rdBox').hidden=!dform.redraft.checked;const o={base:num(dform.rdBase.value),w:num(dform.rdW.value),d:num(dform.rdD.value),l:num(dform.rdL.value),cap:Math.max(0,num(dform.rdCap.value)),tr:dform.rdTr.checked};
    $('#rdPrev').innerHTML='Budgets: '+teams.map(t=>{const x=redraftRecord(d,t.id),tr=teamMoney(t).treasury,raw=Math.max(0,o.base+(o.tr?Math.max(0,tr):0)+x.w*o.w+x.d*o.d+x.l*o.l);return `${esc(t.name)} <b>${fmtK(o.cap>0?Math.min(o.cap,raw):raw)}</b>`}).join(' · ')};
  const db=dform.querySelector('.db');db.addEventListener('input',upd);db.addEventListener('change',upd);upd();   // .db is replaced with the next dialog, so these listeners go with it
}
function resignCard(t){
  const L=roster(t.id).filter(p=>p.status==='unsigned');if(!L.length)return '';
  const ed=canTeam(t.id),tm=teamMoney(t),tr=tm.treasury,cap=teamBuildCap(t),actN=roster(t.id).filter(pActive).length,c=cfg();
  const spent=Math.max(0,cap-tr),pct=cap?Math.min(100,Math.round(spent/cap*100)):0;
  return `<section class="card sec"><div class="row between"><h3>Re-sign players for ${esc(c.season||'the new season')}</h3><span class="row" style="gap:8px;flex-wrap:wrap"><span class="pill ${actN>=11?'grn':'gold'}">${actN} / 11+ signed</span><span class="small">${COIN}Treasury left <b>${fmtK(tr)}</b>${num(t.redraftCap)?` <span class="mute">of ${fmtK(cap)}</span>`:''}</span></span></div>
  ${num(t.redraftCap)?`<div class="bar" style="margin:8px 0 4px"><i style="width:${pct}%"></i></div>`:''}
  <p class="small mute" style="margin:6px 0 10px">Each player from last season can be re-signed for their current value plus the agent fee (${L.length} player${L.length===1?' is':'s are'} waiting), or let go. Anyone not re-signed doesn't play.</p>
  <div class="scroll"><table><tbody>${L.map(p=>{
    const s=pStats(p),x=pst(p.id),sk=pSkills(p).join(', '),val=pValue(p),fee=Math.max(0,num(p.resign)-val),seas=int0(p.seasons)||1;
    const injTags=[x.ni?`NI ×${x.ni}`:'',...['ma','st','ag','pa','av'].filter(k=>x.mod?.[k]).map(k=>`−${Math.abs(x.mod[k])} ${k.toUpperCase()}`)].filter(Boolean);
    return `<tr><td><a href="#player-${esc(p.id)}"><b>${esc(p.name||'Unnamed')}</b></a>${seas>1?` <span class="pill" title="${seas} previous seasons">${seas}y</span>`:''}${injTags.length?` <span class="pill red">${esc(injTags.join(', '))}</span>`:''}<div class="tiny mute">${esc(p.pos||'')} · MA${s.ma} ST${s.st} AG${tgt(s.ag)} PA${tgt(s.pa)} AV${s.av}+ · value ${fmtK(val)}${fee?` + ${fmtK(fee)} fee`:''}</div>${sk?`<div class="tiny skills" style="margin-top:2px">${esc(sk)}</div>`:''}</td><td class="n"><b>${fmtK(num(p.resign))}</b></td><td style="white-space:nowrap;text-align:right">${ed?`<button class="btn sm pri" data-act="resign" data-id="${esc(p.id)}"${num(p.resign)>tr?' disabled title="Not enough in the treasury"':''}>Re-sign</button> <button class="btn sm" data-act="letGo" data-id="${esc(p.id)}">Let go</button>`:''}</td></tr>`;
  }).join('')}</tbody></table></div></section>`;
}
function redraftCalcDlg(tid){
  const t=T(tid);if(!t)return;
  const d=derive(),c=cfg(),RT=TEAMS[t.raceKey],positions=RT?RT.p:[],apoAllowed=!RT||!!RT.apo;
  const tm=teamMoney(t),row=redraftRecord(d,tid);
  const act=roster(tid).filter(p=>pTakesSlot(p)&&!p.journeyman),uns=roster(tid).filter(p=>p.status==='unsigned');
  const inRedraft=!teamLocked(t)&&(uns.length>0||(num(t.redraftCap)>0&&!t.carryOver));
  const pool=(uns.length?[...act,...uns]:act).slice().sort(byRosterOrder);
  const posOf=p=>positions.find(x=>x.n===(p.posKey||p.pos))||positions.find(x=>normSk(x.n)===normSk(p.posKey||p.pos))||null;
  const isInj=p=>{const x=pst(p.id);return x.ni>0||['ma','st','ag','pa','av'].some(k=>x.mod?.[k])};
  const hasAnyInj=pool.some(isInj);
  const linemanPos=positions.find(p=>p.max>=11)||positions[0]||null;
  const initState=()=>({
    base:num(t.redraftCap)&&inRedraft?num(t.redraftCap):startTr(),
    useCustomCap:!!(num(t.redraftCap)&&inRedraft),
    fee:20,wBonus:40,dBonus:30,lBonus:20,cap:0,
    wins:int0(row.w),draws:int0(row.d),losses:int0(row.l),
    trAmt:Math.max(0,tm.treasury),incTr:true,
    keep:new Set((inRedraft&&act.length&&uns.length?act:pool).map(p=>p.id)),
    hired:Object.fromEntries(positions.map(pos=>[pos.n,0])),
    rr:int0(t.rerolls),apo:!!(t.apothecary&&apoAllowed),ac:int0(t.assistants),ch:int0(t.cheerleaders)
  });
  let st=initState();
  openDlg(`Redraft planner — ${t.name}`,`<div id="rdCalcBox">
    <div class="row between" style="margin:0 0 8px;gap:8px"><p class="tiny mute" style="margin:0">Sandbox planner — nothing is saved to your team. Re-sign veterans, hire new rookies, and adjust staff to plan next season.</p><button type="button" class="btn xs" id="rdcReset" hidden>Reset</button></div>
    <div id="rdcTop"></div>
    ${st.useCustomCap?'':`<details class="rdc-cfg" id="rdcDetails" style="margin-bottom:10px"><summary class="tiny mute" id="rdcSum" style="cursor:pointer"></summary>
      <div class="fields rdc-fgrid" style="margin-top:8px">
        <label class="f">Season wins (incl. playoffs)<input type="number" step="1" min="0" max="50" data-rdc-num="wins" value="${st.wins}"></label>
        <label class="f">Draws<input type="number" step="1" min="0" max="50" data-rdc-num="draws" value="${st.draws}"></label>
        <label class="f">Losses<input type="number" step="1" min="0" max="50" data-rdc-num="losses" value="${st.losses}"></label>
        <label class="f">Treasury (k)<input type="number" step="5" min="0" max="5000" data-rdc-num="trAmt" value="${st.trAmt}"></label>
        <label class="f">Base budget (k)<input type="number" step="5" min="0" max="5000" data-rdc-num="base" value="${st.base}"></label>
        <label class="f">Budget cap (k, 0 = none)<input type="number" step="5" min="0" max="5000" data-rdc-num="cap" value="${st.cap}" placeholder="e.g. 1300"></label>
        <label class="f">Agent fee / season (k)<input type="number" step="5" min="0" max="200" data-rdc-num="fee" value="${st.fee}"></label>
        <label class="f">Per win / draw / loss (k)<span class="row" style="gap:4px;flex-wrap:nowrap"><input type="number" step="5" min="0" data-rdc-num="wBonus" value="${st.wBonus}" aria-label="Win bonus (k)"><input type="number" step="5" min="0" data-rdc-num="dBonus" value="${st.dBonus}" aria-label="Draw bonus (k)"><input type="number" step="5" min="0" data-rdc-num="lBonus" value="${st.lBonus}" aria-label="Loss bonus (k)"></span></label>
        <label class="c" style="align-self:end;padding-bottom:8px"><input type="checkbox" id="rdcIncTr" data-rdc-tr${st.incTr?' checked':''}> Add treasury to budget</label>
      </div></details>`}
    <div class="grid g2 rdc-grid" style="align-items:start"><div id="rdcLeft"></div><div id="rdcRight" class="rdc-rcol"></div></div>
  </div>`,{submit:'',wide:true,top:true});

  const box=()=>$('#rdCalcBox');
  const playerCostInfo=p=>{
    const val=pValue(p),isUns=uns.includes(p);
    if(inRedraft){
      if(isUns&&p.resign!=null){const cs=num(p.resign);return {val,cost:cs,fee:Math.max(0,cs-val),seas:Math.max(1,int0(p.seasons)||1)}}
      const seas=int0(p.seasons);
      if(!isUns&&p.paid!=null){const cs=num(p.paid);return {val,cost:cs,fee:Math.max(0,cs-val),seas}}
      if(!seas&&!isUns){return {val,cost:val,fee:0,seas:0}}
      const s=Math.max(1,seas||1),cs=val+st.fee*s;return {val,cost:cs,fee:st.fee*s,seas:s};
    }
    const seas=int0(p.seasons)+1,fee=st.fee*seas;
    return {val,cost:val+fee,fee,seas};
  };

  const draw=()=>{
    const root=box();if(!root)return;
    const rawBud=Math.max(0,st.base+(st.incTr?Math.max(0,st.trAmt):0)+st.wins*st.wBonus+st.draws*st.dBonus+st.losses*st.lBonus);
    const projBud=st.useCustomCap?st.base:(st.cap>0?Math.min(st.cap,rawBud):rawBud);
    const keptByPos=new Map();
    let keptCost=0,keptTv=0,keptN=0,keptBg=0,feeTot=0;
    const fmtS=(k,v)=>k==='ag'||k==='pa'?tgt(v):k==='av'?v+'+':v;
    const pRows=pool.map(p=>{
      const on=st.keep.has(p.id),ci=playerCostInfo(p),pos=posOf(p);
      if(on){
        keptCost+=ci.cost;keptTv+=ci.val;feeTot+=ci.fee;keptN++;
        if(pos){keptByPos.set(pos.n,(keptByPos.get(pos.n)||0)+1);if(pos.bg)keptBg++}
      }
      const s=pStats(p),x=pst(p.id),sk=pSkills(p).join(', ');
      const free=pSppFree(p),nAdv=(p.adv||[]).length,nxt=nAdv<6?num((c.adv.rp||[])[Math.min(nAdv,5)]):0;
      const injTags=[x.ni?`NI ×${x.ni}`:'',...['ma','st','ag','pa','av'].filter(k=>x.mod?.[k]).map(k=>`−${Math.abs(x.mod[k])} ${k.toUpperCase()}`)].filter(Boolean);
      const stTxt=['ma','st','ag','pa','av'].map(k=>{
        const lbl=k.toUpperCase()+fmtS(k,s[k]);
        return s[k]!==s.base[k]?`<b style="color:var(${statBetter(s,k)?'--win':'--red'})">${lbl}</b>`:lbl;
      }).join(' ');
      const feeSub=ci.seas?`${fmtK(ci.val)} + ${fmtK(ci.fee)} (${ci.seas}y)`:`${fmtK(ci.val)} rookie`;
      return `<label class="rdc-row${on?' on':''}"><input type="checkbox" data-rdc-p="${esc(p.id)}"${on?' checked':''}>
        <span class="rdc-who"><b>#${esc(p.num??'')} ${esc(p.name||'Unnamed')}</b> <span class="tiny mute">${esc(p.pos||'')} · ${stTxt}</span>${p.status==='retired'?' <span class="pill">Retired</span>':''}${injTags.length?` <span class="pill red">${esc(injTags.join(', '))}</span>`:''}${nxt&&free>=nxt?` <span class="pill grn" title="${free} unspent SPP — buying an advancement before redraft raises value">${free} SPP</span>`:''}${sk?`<span class="tiny mute skills" style="display:block">${esc(sk)}</span>`:''}</span>
        <span class="rdc-cost"><b>${fmtK(ci.cost)}</b><small class="tiny mute">${feeSub}</small></span></label>`;
    }).join('');

    let newCost=0,newN=0,newBg=0;
    for(const pos of positions){
      const n=int0(st.hired[pos.n]);
      if(n>0){newN+=n;newCost+=n*pos.cost;if(pos.bg)newBg+=n}
    }
    const totPl=keptN+newN,totBg=keptBg+newBg;
    const rrCost=num(t.rerollCost),staffCost=st.rr*rrCost+(st.apo?c.staff.apo:0)+st.ac*c.staff.asst+st.ch*c.staff.cheer;
    const totSpent=keptCost+newCost+staffCost,nextTv=keptTv+newCost+staffCost,rem=projBud-totSpent;
    const pct=projBud?Math.min(100,Math.round(totSpent/projBud*100)):100;
    const over=rem<0;

    const issues=[];
    if(over)issues.push(`Over budget by ${fmtK(-rem)}`);
    if(totPl<11)issues.push(`Need ${11-totPl} more player${11-totPl===1?'':'s'} (minimum 11)`);
    if(totPl>c.rosterMax)issues.push(`${totPl-c.rosterMax} too many players (maximum ${c.rosterMax})`);
    for(const pos of positions){
      const totPos=(keptByPos.get(pos.n)||0)+int0(st.hired[pos.n]);
      if(totPos>pos.max)issues.push(`Too many ${pos.n} (${totPos}/${pos.max})`);
    }
    if(RT?.bg&&totBg>RT.bg)issues.push(`Too many Big Guys (${totBg}/${RT.bg})`);
    const plOk=totPl>=11&&totPl<=c.rosterMax&&!issues.some(s=>s.startsWith('Too many'));

    const init=initState();
    const dirty=st.rr!==init.rr||st.apo!==init.apo||st.ac!==init.ac||st.ch!==init.ch||newN>0||st.keep.size!==init.keep.size||[...st.keep].some(id=>!init.keep.has(id))||st.base!==init.base||st.cap!==init.cap||st.fee!==init.fee||st.wins!==init.wins||st.draws!==init.draws||st.losses!==init.losses||st.trAmt!==init.trAmt||st.incTr!==init.incTr||st.wBonus!==init.wBonus||st.dBonus!==init.dBonus||st.lBonus!==init.lBonus;
    const rstBtn=$('#rdcReset');if(rstBtn)rstBtn.hidden=!dirty;

    $('#rdcTop').innerHTML=`<div class="hero" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,145px),1fr));margin-bottom:${issues.length?'8px':'10px'}">
      <div class="tile"><div class="v">${fmtK(projBud)}</div><div class="k">${st.useCustomCap?'Redraft budget':'Projected budget'}${!st.useCustomCap&&st.cap>0?` (cap ${fmtK(st.cap)})`:''}</div></div>
      <div class="tile"><div class="v"${over?' style="color:var(--red)"':''}>${fmtK(totSpent)}</div><div class="k">Planned spend${feeTot?` (${fmtK(feeTot)} fees)`:''}</div><div class="bar"><i style="width:${pct}%;${over?'background:var(--red)':''}"></i></div></div>
      <div class="tile"><div class="v" style="color:${over?'var(--red)':'var(--win)'}">${rem>=0?fmtK(rem):'−'+fmtK(-rem)}</div><div class="k">${over?'Over budget':'Treasury left'}</div></div>
      <div class="tile"><div class="v" style="color:${plOk?'':'var(--gold)'}">${totPl} <span class="mute" style="font-size:.55em">/ 11–${c.rosterMax}</span></div><div class="k">Next TV ${fmtK(nextTv)} · ${keptN} kept${newN?` + ${newN} new`:''}</div></div>
    </div>${issues.length?`<div class="note warn small" style="margin:0 0 10px;padding:7px 10px">${issues.map(esc).join(' · ')}</div>`:''}`;

    const sumEl=$('#rdcSum');
    if(sumEl)sumEl.textContent=`Formula: ${fmtK(st.base)} base${st.incTr?` + ${fmtK(Math.max(0,st.trAmt))} treasury`:''} + ${st.wins}W×${st.wBonus}k + ${st.draws}D×${st.dBonus}k + ${st.losses}L×${st.lBonus}k${st.cap>0?` (cap ${fmtK(st.cap)})`:''} · Agent fee +${st.fee}k/season (adjust)`;

    const prevScroll=$('#rdcList')?.scrollTop||0;
    $('#rdcLeft').innerHTML=`<div class="rdc-sec"><div class="row between" style="margin-bottom:6px;gap:6px"><h4 style="margin:0">Re-sign current players (${keptN}/${pool.length})</h4><span class="row" style="gap:4px">${hasAnyInj?'<button type="button" class="btn xs" data-rdc-noinj title="Untick players with lasting or niggling injuries">Drop injured</button>':''}<button type="button" class="btn xs" data-rdc-all="1">All</button><button type="button" class="btn xs" data-rdc-all="0">None</button></span></div>
      <div class="rdc-list" id="rdcList">${pRows||'<p class="small mute" style="margin:4px 0">No current players on the roster.</p>'}</div></div>`;
    if($('#rdcList'))$('#rdcList').scrollTop=prevScroll;

    const lmRoom=linemanPos?Math.max(0,Math.min(11-totPl,linemanPos.max-((keptByPos.get(linemanPos.n)||0)+int0(st.hired[linemanPos.n])))):0;
    const posRows=positions.map((pos,i)=>{
      const kCnt=keptByPos.get(pos.n)||0,nNew=int0(st.hired[pos.n]),totPos=kCnt+nNew;
      const bgCap=!!(pos.bg&&RT?.bg&&totBg>=RT.bg);
      const canAdd=totPl<c.rosterMax&&totPos<pos.max&&!bgCap;
      return `<div class="lpick${nNew>0?' has':''}"${pos.sk?` title="${esc(pos.n+': '+pos.sk)}"`:''}><div class="lpick-lbl"><span>${esc(pos.n)}<span class="lpick-sr"> (${pos.cost}k)</span></span><span class="lpick-sub">MA${pos.ma} ST${pos.st} AG${tgt(pos.ag)} PA${tgt(pos.pa)} AV${pos.av}+ · <b style="color:${totPos>pos.max?'var(--red)':'var(--ink)'}">${totPos}/${pos.max}</b>${kCnt?` (${kCnt} kept)`:''}${pos.bg&&RT?.bg?` · Big Guy`:''}</span>${pos.sk?`<span class="lpick-sub skills rdc-sk">${esc(pos.sk)}</span>`:''}</div><span class="lpick-cost" aria-hidden="true">${lpCost(nNew,pos.cost)}</span><div class="lpick-ctl"><button type="button" class="btn sm" data-rdc-pos="${i}" data-d="-1" aria-label="Fewer ${esc(pos.n)}"${nNew<=0?' disabled':''}>−</button><span class="lpick-val">${nNew}</span><button type="button" class="btn sm" data-rdc-pos="${i}" data-d="1" aria-label="Hire ${esc(pos.n)}"${!canAdd?' disabled':''}>+</button></div></div>`;
    }).join('');

    const stepRow=(k,lbl,val,cost,mn,mx)=>`<div class="lpick${val>0?' has':''}"><div class="lpick-lbl"><span>${lbl}<span class="lpick-sr"> (${cost}k)</span></span><span class="lpick-sub">${fmtK(cost)} each · ${mn}–${mx}</span></div><span class="lpick-cost" aria-hidden="true">${lpCost(val,cost)}</span><div class="lpick-ctl"><button type="button" class="btn sm" data-rdc-st="${k}" data-d="-1" aria-label="Fewer ${lbl}"${val<=mn?' disabled':''}>−</button><span class="lpick-val">${val}</span><button type="button" class="btn sm" data-rdc-st="${k}" data-d="1" aria-label="More ${lbl}"${val>=mx?' disabled':''}>+</button></div></div>`;
    const apoRow=`<div class="lpick lpick-apo${st.apo?' has':''}${apoAllowed?'':' off'}"><label class="lpick-lbl" for="rdcApo"><span>Apothecary<span class="lpick-sr"> (${c.staff.apo}k)</span></span><span class="lpick-sub">${apoAllowed?'Optional · 0–1':'Not available to this team'}</span></label><span class="lpick-cost" aria-hidden="true">${apoAllowed?fmtK(c.staff.apo):'—'}</span><span class="lpick-chk"><input id="rdcApo" type="checkbox" role="switch" class="lswitch" data-rdc-apo${st.apo?' checked':''}${apoAllowed?'':' disabled'}><span class="lpick-yn" aria-hidden="true">${apoAllowed?(st.apo?'Yes':'No'):'No'}</span></span></div>`;

    $('#rdcRight').innerHTML=`<div class="rdc-sec"><div class="row between" style="margin-bottom:4px;gap:6px"><h4 style="margin:0">Hire new players${newN?` <span class="pill grn">+${newN} · ${fmtK(newCost)}</span>`:''}</h4><span class="row" style="gap:4px">${lmRoom>0?`<button type="button" class="btn xs" data-rdc-fill11 title="Add ${lmRoom} rookie ${esc(linemanPos.n)} to reach 11 players">Fill to 11</button>`:''}${newN>0?'<button type="button" class="btn xs" data-rdc-clrnew>Clear</button>':''}</span></div>
      <div class="lpick-list">${posRows||'<p class="small mute">Unknown team roster.</p>'}</div></div>
      <div class="rdc-sec"><div class="row between" style="margin-bottom:4px"><h4 style="margin:0">Re-rolls &amp; sideline staff</h4>${staffCost?`<span class="pill">${fmtK(staffCost)}</span>`:''}</div>
        <div class="lpick-list">${stepRow('rr','Team re-rolls',st.rr,rrCost,0,8)}${apoRow}${stepRow('ac','Assistant coaches',st.ac,c.staff.asst,0,6)}${stepRow('ch','Cheerleaders',st.ch,c.staff.cheer,0,6)}</div>
        <p class="tiny mute" style="margin:8px 0 0">Dedicated fans (${int0(t.fans)||1}) carry over for free. Re-rolls cost their normal team-building price (${fmtK(rrCost)}).</p>
      </div>`;

    if(typeof skillPass==='function'){skillPass($('#rdcLeft'));skillPass($('#rdcRight'))}
  };

  const syncFormInputs=()=>{
    for(const el of box()?.querySelectorAll('[data-rdc-num]')||[])el.value=st[el.dataset.rdcNum];
    const trCb=$('#rdcIncTr');if(trCb)trCb.checked=st.incTr;
  };
  box()?.addEventListener('input',e=>{
    const ni=e.target.closest('[data-rdc-num]');
    if(ni){st[ni.dataset.rdcNum]=Math.max(0,num(ni.value));draw()}
  });
  box()?.addEventListener('change',e=>{
    const cb=e.target.closest('[data-rdc-p]');
    if(cb){const pid=cb.dataset.rdcP;if(cb.checked)st.keep.add(pid);else st.keep.delete(pid);draw();return}
    if(e.target.hasAttribute('data-rdc-apo')){if(apoAllowed){st.apo=e.target.checked;draw()}return}
    if(e.target.hasAttribute('data-rdc-tr')){st.incTr=e.target.checked;draw();return}
    const ni=e.target.closest('[data-rdc-num]');
    if(ni){st[ni.dataset.rdcNum]=Math.max(0,num(ni.value));ni.value=st[ni.dataset.rdcNum];draw()}
  });
  box()?.addEventListener('click',e=>{
    if(e.target.closest('#rdcReset')){st=initState();syncFormInputs();draw();return}
    const ab=e.target.closest('[data-rdc-all]');
    if(ab){st.keep=ab.dataset.rdcAll==='1'?new Set(pool.map(p=>p.id)):new Set();draw();return}
    if(e.target.closest('[data-rdc-noinj]')){for(const p of pool)if(isInj(p))st.keep.delete(p.id);draw();return}
    if(e.target.closest('[data-rdc-clrnew]')){for(const k of Object.keys(st.hired))st.hired[k]=0;draw();return}
    if(e.target.closest('[data-rdc-fill11]')&&linemanPos){
      const keptN=[...st.keep].length,newN=Object.values(st.hired).reduce((a,b)=>a+int0(b),0);
      const kLm=pool.filter(p=>st.keep.has(p.id)&&posOf(p)===linemanPos).length;
      const add=Math.max(0,Math.min(11-(keptN+newN),linemanPos.max-(kLm+int0(st.hired[linemanPos.n]))));
      if(add>0){st.hired[linemanPos.n]=int0(st.hired[linemanPos.n])+add;draw()}
      return;
    }
    const pb=e.target.closest('[data-rdc-pos]');
    if(pb){
      const pos=positions[int0(pb.dataset.rdcPos)];if(!pos)return;
      const delta=pb.dataset.d==='1'?1:-1,cur=int0(st.hired[pos.n]);
      if(delta<0){if(cur>0){st.hired[pos.n]=cur-1;draw()}return}
      const keptN=[...st.keep].length,newN=Object.values(st.hired).reduce((a,b)=>a+int0(b),0);
      const kCnt=pool.filter(p=>st.keep.has(p.id)&&posOf(p)===pos).length;
      const totBg=pool.filter(p=>st.keep.has(p.id)&&posOf(p)?.bg).length+positions.filter(x=>x.bg).reduce((a,x)=>a+int0(st.hired[x.n]),0);
      if(keptN+newN<c.rosterMax&&kCnt+cur<pos.max&&!(pos.bg&&RT?.bg&&totBg>=RT.bg)){st.hired[pos.n]=cur+1;draw()}
      return;
    }
    const sb=e.target.closest('[data-rdc-st]');
    if(sb){const k=sb.dataset.rdcSt,delta=sb.dataset.d==='1'?1:-1,mx=k==='rr'?8:6;st[k]=Math.max(0,Math.min(mx,int0(st[k])+delta));draw()}
  });
  draw();
}
const resignBusy=new Set();
async function resignPlayer(id){
  if(resignBusy.has(id))return;resignBusy.add(id);
  try{
    const p0=P(id);if(!p0||p0.status!=='unsigned')return;
    const pre=!teamLocked(T(p0.teamId));
    if(pre)await waitPreFlush(p0.teamId);
    const p=P(id);if(!p||p.status!=='unsigned')return;
    const t=T(p.teamId),c=cfg(),RT=TEAMS[t?.raceKey],act=roster(p.teamId).filter(pTakesSlot),cost=num(p.resign),tm=teamMoney(t),tr=tm.treasury,cap=teamBuildCap(t);
    if(act.length>=c.rosterMax)return toast(`The roster is full: ${act.length} of ${c.rosterMax} players.`);
    const def=RT&&p.posKey?RT.p.find(x=>x.n===p.posKey):null;
    if(def){
      if(act.filter(x=>x.posKey===def.n).length>=def.max)return toast(`${RT.n} teams may have at most ${def.max} ${def.n}${def.max===1?'':'s'}.`);
      if(def.bg&&RT.bg&&act.filter(x=>RT.p.find(q=>q.n===x.posKey)?.bg).length>=RT.bg)return toast(`${RT.n} teams may have at most ${RT.bg} Big Guy${RT.bg===1?'':'s'}.`);
    }
    if(cost>tr)return toast(`Not enough in the treasury: re-signing ${p.name} costs ${fmtK(cost)} and there's ${fmtK(tr)}.`);
    if(pre&&tm.tv+pValue(p)>cap)return toast(`During team building a team's value can't go above ${fmtK(cap)} (currently ${fmtK(tm.tv)}).`);
    const usedNums=new Set(act.map(x=>int0(x.num)).filter(n=>n>0));
    let nextNum=int0(p.num);if(!nextNum||usedNums.has(nextNum)){nextNum=1;while(usedNums.has(nextNum)&&nextNum<99)nextNum++}
    const prev=snap(p),prevT=pre&&cost>0?snap(t):null,lid=!pre&&cost?uid():null,o={...strip(p),num:nextNum,status:'active',paid:cost,updatedAt:Date.now()};delete o.resign;delete o.refunded;
    await put('players',id,o);S.data.players.set(id,{...o,id});ver++;
    if(pre&&cost>0)await recordPreBuf(p.teamId,{kind:'pl',pid:id,amt:-cost,name:p.name||'player',pos:p.pos||'',resign:true});
    else if(lid){const le={teamId:p.teamId,amount:-cost,note:'Re-signed '+(p.name||'player'),date:today(),at:Date.now()};await put('ledger',lid,le);S.data.ledger.set(lid,{...le,id:lid});ver++}
    const what=`${tname(p.teamId)}: re-signed ${p.name} (${fmtK(cost)})`;logEv(what,'#player-'+id);undoToast(`${p.name} re-signed for ${fmtK(cost)}.`,[['players',id,prev],...(pre&&prevT?[['teams',p.teamId,prevT]]:lid?[['ledger',lid,null]]:[])],what,pre&&cost>0?p.teamId:null);
  }catch(e){fail(e)}finally{resignBusy.delete(id)}
}
async function letGo(id){
  const p=P(id);if(!p)return;
  const tm=T(p.teamId),wasCap=tm?.captainId===id,prev=snap(p),prevT=wasCap?snap(tm):null,o={...strip(p),status:'released',updatedAt:Date.now()};delete o.resign;
  await put('players',id,o);
  if(wasCap&&tm)await put('teams',tm.id,{...strip(tm),captainId:'',updatedAt:Date.now()});
  const what=`${tname(p.teamId)}: let ${p.name} go`;logEv(what,'#player-'+id);undoToast(`${p.name} let go.`,[['players',id,prev],...(wasCap&&prevT?[['teams',tm.id,prevT]]:[])],what);
}
const restHtml=x=>{const L=Array.isArray(x.rest)?x.rest:[];if(!L.length)return '';
  return `<h4 style="margin:12px 0 4px">Off-season healing</h4><ul class="small" data-rest>${L.map(r=>`<li>${P(r.pid)?plink(r.pid):esc(r.name)} <span class="mute">(${esc(tname(r.tid))})</span>: ${esc(healName(r.k))}, D6 ${int0(r.r)}${r.plus?' + 1 apothecary':''}: <b>${r.ok?'healed':'not healed'}</b></li>`).join('')}</ul>`};
function pastSeasons(){
  const L=(Array.isArray(cfg().seasons)?cfg().seasons:[]).slice().reverse();if(!L.length)return '';
  return `<div class="card sec"><h3>Earlier seasons</h3>${L.map(x=>`<details style="margin-top:8px"><summary><b>${esc(x.name)}</b>${x.table?.[0]?` · top of the table: ${esc(x.table[0].name)}`:''}${x.ended?` <span class="tiny mute">ended ${esc(fmtDate(x.ended))}</span>`:''}</summary>
    <div class="scroll"><table><thead><tr><th class="n">#</th><th>Team</th><th class="n">P</th><th class="n">W</th><th class="n">D</th><th class="n">L</th><th class="n">TD±</th><th class="n">CAS±</th><th class="n">Pts</th></tr></thead><tbody>${(x.table||[]).map(r=>`<tr><td class="n">${int0(r.pos)}</td><td>${T(r.id)?tl(r.id):esc(r.name)}</td><td class="n">${int0(r.p)}</td><td class="n">${int0(r.w)}</td><td class="n">${int0(r.d)}</td><td class="n">${int0(r.l)}</td><td class="n">${sign(int0(r.tf)-int0(r.ta))}</td><td class="n">${sign(int0(r.cf)-int0(r.ca))}</td><td class="n"><b>${num(r.pts)}</b></td></tr>`).join('')}</tbody></table></div>${restHtml(x)}</details>`).join('')}</div>`;
}
const seedOf=id=>{const L=Array.isArray(cfg().seeds)?cfg().seeds:[];const i=L.indexOf(id);return i<0?0:i+1};
function genForm(){
  const teams=[...S.data.teams.values()].filter(t=>!t.retired).sort((a,b)=>String(a.name).localeCompare(String(b.name)));
  const nextR=Math.max(0,...[...S.data.matches.values()].filter(m=>kindOf(m)==='league'&&!m.archived).map(m=>int0(m.round)))+1;
  if(teams.length<2){toast('Add at least two teams first.');return}
  const hasDiv=teams.some(t=>(t.division||'').trim());
  openDlg('Generate league schedule',`<p class="small">Creates a round-robin where every chosen team plays every other team. With an odd number of teams, one team sits out each round.</p>
  <fieldset style="border:1px solid var(--line);border-radius:10px;padding:8px 12px;margin:0 0 12px"><legend class="small">Teams</legend>${teams.map(t=>chk(esc(t.name),'t_'+t.id,true)).join('')}</fieldset>
  <div class="fields">${sel('Format','fmt',[['1','Single round-robin'],['2','Double (home and away)']],'1')}${fld('First round number','start',nextR,'type="number" min="1" inputmode="numeric"')}${fld('First round date (optional)','date','','type="date"')}${fld('Days between rounds','gap',7,'type="number" min="0" inputmode="numeric"')}<div class="full">${chk('Shuffle the order of opponents','shuf',true)}${hasDiv?chk('Only play teams in the same division','div',true):''}</div></div>`,{submit:'Create fixtures',handler:async(g,fd)=>{
    let ids=teams.filter(t=>fd.has('t_'+t.id)).map(t=>t.id);if(ids.length<2)bad('Choose at least two teams.');
    if(fd.has('shuf'))for(let i=ids.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]]}
    let rr;
    if(hasDiv&&fd.has('div')){
      const by={};for(const id of ids)(by[(T(id).division||'').trim()]=by[(T(id).division||'').trim()]||[]).push(id);
      const parts=Object.values(by).filter(l=>l.length>1).map(l=>roundRobin(l,g('fmt')==='2'));if(!parts.length)bad('Each division needs at least two chosen teams.');
      rr=[];const R=Math.max(...parts.map(p=>p.length));for(let r=0;r<R;r++)rr.push(parts.flatMap(p=>p[r]||[]));
    } else rr=roundRobin(ids,g('fmt')==='2');
    const total=await putRounds(rr,Math.max(1,int0(g('start'))),g('date'),int0(g('gap')));
    toast(`${total} fixtures created over ${rr.length} rounds.`);location.hash='#fixtures';
  }});
}
function swissPairs(ids,met){
  let steps=0;
  const go=list=>{if(!list.length)return [];if(++steps>20000)return null;const a=list[0];
    for(let j=1;j<list.length;j++){const b=list[j];if(met.has(a+'|'+b))continue;const rest=go(list.filter((_,k)=>k!==0&&k!==j));if(rest)return [[a,b],...rest]}
    return null};
  return go(ids);
}
function swissForm(){
  const d=derive(),order=d.table.map(x=>x.id).filter(id=>T(id)&&!T(id).retired);
  if(order.length<2){toast('Add at least two teams first.');return}
  const met=new Set();for(const m of S.data.matches.values())if(kindOf(m)==='league'&&!m.archived){met.add(m.home+'|'+m.away);met.add(m.away+'|'+m.home)}
  const ids=[...order];let bye=null;
  if(ids.length%2){
    const byeCnt={};for(const tid of Object.values(lg().byes||{}).flat())byeCnt[tid]=(byeCnt[tid]||0)+1;
    const minB=Math.min(...ids.map(id=>byeCnt[id]||0));
    let k=ids.length-1;while(k>0&&(byeCnt[ids[k]]||0)>minB)k--;
    bye=ids.splice(k,1)[0];
  }
  let pairs=swissPairs(ids,met),rematch=false;
  if(!pairs){pairs=[];for(let i=0;i<ids.length;i+=2)pairs.push([ids[i],ids[i+1]]);rematch=true}
  const nextR=Math.max(0,...[...S.data.matches.values()].filter(m=>kindOf(m)==='league'&&!m.archived).map(m=>int0(m.round)))+1;
  openDlg('Swiss pairing: round '+nextR,`<p class="small">Teams are paired by their current standings, top against next-best, avoiding rematches where possible.</p>
  ${rematch?'<p class="note warn small">Every possible pairing includes a rematch, so teams are paired straight down the table.</p>':''}
  <ol class="small">${pairs.map(([a,b])=>`<li><span class="tl2" style="display:inline-flex">${crest(T(a),18)}${esc(tname(a))} v ${crest(T(b),18)}${esc(tname(b))}</span>${met.has(a+'|'+b)?' <span class="pill red">Rematch</span>':''}</li>`).join('')}</ol>
  ${bye?`<p class="small">Bye this round: ${crest(T(bye),18)} <b>${esc(tname(bye))}</b> (no match is created; award points by hand if your league gives them).</p>`:''}
  <div class="fields">${fld('Round number','round',nextR,'type="number" min="1" inputmode="numeric"')}${fld('Date (optional)','date','','type="date"')}</div>`,{submit:'Create these fixtures',handler:async g=>{
    const round=Math.max(1,int0(g('round'))),date=isDate(g('date'))?g('date'):'',t0=Date.now();let i=0;
    for(const [a,b] of pairs){await put('matches',uid(),{kind:'league',round,date,home:a,away:b,status:'scheduled',createdAt:t0+i});i++}
    if(bye&&adminUI()){const l=lg();await put('league','main',{...strip(l),byes:{...(l.byes||{}),['r'+round]:[bye]}})}
    toast(pairs.length+' fixtures created for round '+round+'.');
  }});
}
function bracketForm(){
  const d=derive(),order=d.table.map(x=>x.id).filter(id=>T(id)&&!T(id).retired);
  if(order.length<2){toast('You need at least two teams for a bracket.');return}
  const max=Math.min(32,order.length);
  const sizes=[];for(let i=2;i<=max;i++)sizes.push([i,i+' teams']);
  const opts=teamOpts();
  const seedsHtml=k=>Array.from({length:k},(_,i)=>sel('Seed '+(i+1),'s'+i,opts,order[i]||'')).join('');
  openDlg('New playoff bracket',`<div class="fields">${fld('Name','name',(cfg().season||'')+' Playoffs','maxlength="80" required','full')}${sel('Number of teams','n',sizes,Math.min(4,max),'full')}</div><p class="small mute" style="margin:12px 0 6px">Seeds start from the current standings. Change any of them.</p><div class="fields" id="seedBox">${seedsHtml(Math.min(4,max))}</div>`,{submit:'Create bracket',handler:async g=>{
    const k=int0(g('n')),seeds=[];for(let i=0;i<k;i++){const v=g('s'+i);if(!v)bad('Fill every seed.');if(seeds.includes(v))bad(tname(v)+' is seeded twice.');seeds.push(v)}
    if(!g('name'))bad('Name the bracket.');
    await put('brackets',uid(),{name:g('name'),seeds,createdAt:Date.now()});toast('Bracket created.');
  }});
  dform.n.addEventListener('change',()=>{$('#seedBox').innerHTML=seedsHtml(int0(dform.n.value))});
}
function leagueForm(){
  const c=cfg();
  const nf=(l,nm,v,step='1')=>fld(l,nm,v,`type="number" step="${step}" inputmode="numeric"`);
  openDlg('League settings',`<div class="fields">${fld('League name','name',c.name,'maxlength="80" required','full')}${fld('Season','season',c.season,'maxlength="60"','full')}
  ${fld('Roster limit','rosterMax',c.rosterMax,'type="number" min="11" max="30" step="1" inputmode="numeric"')}${fld('Starting treasury for new teams (k)','startTr',startTr(),'type="number" min="0" max="5000" step="5" inputmode="numeric"')}<p class="tiny mute full" style="margin:-6px 0 0">Every team created from now on gets this much. Teams that already exist keep their treasury. A team that changes race also goes back to this amount.</p></div>
  <h4 style="margin:16px 0 8px">Format &amp; scoring</h4>
  <div class="fields">${sel('Scoring preset','preset',[['','Choose a preset to fill the points…'],...Object.entries(PRESETS).map(([k,v])=>[k,v.n])],'','full')}
  ${nf('Points for a win','ptsW',c.ptsW)}${nf('Points for a draw','ptsD',c.ptsD)}${nf('Points for a loss','ptsL',c.ptsL)}${nf('Points for conceding','ptsConc',c.ptsConc)}
  ${nf('Bonus for scoring N+ TDs (0 = off)','bTd',c.bTd)}${nf('N touchdowns','bTdN',c.bTdN)}${nf('Bonus for causing N+ CAS (0 = off)','bCas',c.bCas)}${nf('N casualties','bCasN',c.bCasN)}${nf('Bonus for conceding no TDs (0 = off)','bShut',c.bShut)}${nf('Bonus for losing by 1 TD (0 = off)','bClose',c.bClose)}${fld('Playoff spots (0 = auto from bracket)','playoffCut',int0(c.playoffCut),'type="number" min="0" max="32" step="1" inputmode="numeric"')}</div>
  <div class="fields" style="margin-top:12px">${[0,1,2,3].map(i=>sel(`Tie-breaker ${i+1}`,'tb'+i,[['none','—'],...Object.entries(TBK).map(([k,v])=>[k,v.n])],(Array.isArray(c.tb)?c.tb:DEF.tb)[i]||'none')).join('')}</div>
  <p class="tiny mute">Divisions: give teams a division on their Edit team page and the standings split into one table per division. Swiss pairing and round-robins are on the Matches &amp; Results tab.</p>
  <h4 style="margin:16px 0 8px">Star Player Points</h4><div class="fields">${[['td','Touchdown'],['cas','Casualty'],['cp','Completed pass'],['int','Interception'],['ttm','Throw team-mate'],['land','Safe landing'],['mvp','MVP'],['bruteTd','Brutes touchdown'],['bruteCas','Brutes casualty']].map(([k,l])=>nf(l,'spp.'+k,c.spp[k])).join('')}</div>
  <h4 style="margin:16px 0 8px">Advancement SPP costs (1st to 6th, comma separated)</h4><div class="fields">${Object.keys(TRACKS).map(k=>fld(esc(TRACKS[k]),'adv.'+k,(c.adv[k]||[]).join(', '),'','full')).join('')}</div>
  <h4 style="margin:16px 0 8px">Value increases and staff (k)</h4><div class="fields">${Object.keys(VTYPES).map(k=>nf(VTYPES[k],'val.'+k,c.val[k],'5')).join('')}${nf('Apothecary','staff.apo',c.staff.apo,'5')}${nf('Assistant coach','staff.asst',c.staff.asst,'5')}${nf('Cheerleader','staff.cheer',c.staff.cheer,'5')}</div>
  <label class="f" style="margin-top:16px">Notice board (shown on Home)<textarea name="notice" maxlength="3000">${esc(c.notice)}</textarea></label>
  <label class="f" style="margin-top:12px">League rules &amp; house rules<textarea name="rules" maxlength="20000" style="min-height:180px">${esc(c.rules)}</textarea></label>`,{wide:true,handler:async g=>{
    if(!g('name'))bad('Name the league.');
    const tb=[0,1,2,3].map(i=>g('tb'+i)).filter(k=>TBK[k]);if(new Set(tb).size!==tb.length)bad('Each tie-breaker can only be used once.');
    const o={name:g('name'),short:String(cfg().short||''),season:g('season'),ptsW:Math.trunc(num(g('ptsW'))),ptsD:Math.trunc(num(g('ptsD'))),ptsL:Math.trunc(num(g('ptsL'))),ptsConc:Math.trunc(num(g('ptsConc'))),bTd:Math.trunc(num(g('bTd'))),bTdN:Math.max(1,int0(g('bTdN'))),bCas:Math.trunc(num(g('bCas'))),bCasN:Math.max(1,int0(g('bCasN'))),bShut:Math.trunc(num(g('bShut'))),bClose:Math.trunc(num(g('bClose'))),playoffCut:Math.max(0,Math.min(32,int0(g('playoffCut')))),tb,rosterMax:Math.max(11,Math.min(30,int0(g('rosterMax'))||16)),startTr:Math.max(0,Math.min(5000,Math.round(num(g('startTr'))/5)*5)),notice:g('notice'),rules:g('rules'),spp:{},adv:{},val:{},staff:{},updatedAt:Date.now()};
    for(const k of Object.keys(DEF.spp))o.spp[k]=int0(g('spp.'+k));
    for(const k of Object.keys(DEF.val))o.val[k]=Math.max(0,num(g('val.'+k)));
    for(const k of Object.keys(DEF.staff))o.staff[k]=Math.max(0,num(g('staff.'+k)));
    for(const k of Object.keys(TRACKS)){const v=g('adv.'+k).split(/[,\s]+/).filter(Boolean).map(Number);if(v.length!==6||v.some(x=>!Number.isFinite(x)||x<0))bad(`${TRACKS[k]}: enter six numbers.`);o.adv[k]=v.map(Math.trunc)}
    await put('league','main',{...strip(lg()),...o});logEv('Changed the league settings','#league');toast('League settings saved.');
  }});
  dform.preset.addEventListener('change',()=>{const p=PRESETS[dform.preset.value];if(!p)return;for(const k of ['ptsW','ptsD','ptsL','ptsConc'])dform[k].value=p[k]});
}
async function deleteMany(col,ids,label){
  let i=0;for(const id of ids){await del(col,id);if(S.data[col]){S.data[col].delete(id);ver++}i++;const b=$('#dsub');if(b)b.textContent=`${label} ${i}/${ids.length}…`}
}
/* ---------- database audit & purge (admins) ---------- */
async function dbRefreshLive(){
  if(!S.db)return;
  for(const c of ['teams','players','ledger','matches','brackets','league']){
    try{
      const sn=await S.db.collection(c).get();
      if(sn&&Array.isArray(sn.docs)){
        const m=new Map();
        for(const d of sn.docs){const v=d.data?.();if(v)m.set(d.id,{...v,id:d.id})}
        if(c==='matches'){const lf=new Map();for(const [k,v] of m)if(v.kind==='lists'){lf.set(k,v);m.delete(k)}S.lfx=lf}
        S.data[c]=m;ver++;
      }
    }catch{}
  }
}
function teamDbInfo(t){
  const id=t.id;
  const ps=[...S.data.players.values()].filter(p=>p.teamId===id);
  const actN=ps.filter(pActive).length;
  const ms=[...S.data.matches.values()].filter(m=>m.home===id||m.away===id);
  const playedN=ms.filter(m=>m.status==='played').length,upN=ms.length-playedN;
  const led=[...S.data.ledger.values()].filter(e=>e.teamId===id);
  const brs=[...S.data.brackets.values()].filter(b=>(b.seeds||[]).includes(id));
  const inSeeds=Array.isArray(lg().seeds)&&lg().seeds.includes(id);
  const picSet=new Set([...(Array.isArray(t.photos)?t.photos:[]),...(t.bannerPic?[t.bannerPic]:[]),...ps.map(p=>p.pic).filter(Boolean)]);
  const hiddenOnLive=!!t.retired||!String(t.name||'').trim();
  const flags=[];
  if(!String(t.name||'').trim())flags.push({lbl:'Unnamed',cls:'red'});
  if(t.retired)flags.push({lbl:'Not on Teams page (Retired)',cls:'red'});
  if(!t.raceKey&&!String(t.race||'').trim())flags.push({lbl:'No race',cls:'gold'});
  if(t.ownerId&&!memberOf(t.ownerId))flags.push({lbl:'Missing owner',cls:'gold'});
  if(!ps.length)flags.push({lbl:'0 players',cls:''});
  return {t,id,ps,actN,ms,playedN,upN,led,brs,inSeeds,pics:[...picSet],hiddenOnLive,flags,suspicious:flags.length>0};
}
function playerDbInfo(p){
  const t=p.teamId?T(p.teamId):null;
  const orphaned=!p.teamId||!t;
  const unnamed=!String(p.name||'').trim();
  const danglingJm=!!p.journeyman&&(!p.jmMatch||!S.data.matches.has(p.jmMatch)||S.data.matches.get(p.jmMatch)?.status==='played');
  const retTeam=!!(t&&t.retired);
  const inactive=!pActive(p);
  const matchesN=[...S.data.matches.values()].filter(m=>(m.stats||{})[p.id]||(m.injuries||[]).some(j=>j.pid===p.id)).length;
  const flags=[];
  if(!p.teamId)flags.push({lbl:'No team ID',cls:'red'});
  else if(!t)flags.push({lbl:'Team missing',cls:'red'});
  if(unnamed)flags.push({lbl:'Unnamed',cls:'red'});
  if(danglingJm)flags.push({lbl:'Leftover journeyman',cls:'gold'});
  if(retTeam)flags.push({lbl:'Retired team',cls:'gold'});
  if(p.status==='released')flags.push({lbl:'Released',cls:''});
  else if(p.status==='retired')flags.push({lbl:'Retired',cls:''});
  else if(p.status==='dead')flags.push({lbl:'Dead',cls:'red'});
  else if(p.status==='unsigned')flags.push({lbl:'Unsigned',cls:'gold'});
  const stray=orphaned||unnamed||danglingJm||retTeam;
  return {p,id:p.id,t,orphaned,unnamed,danglingJm,retTeam,inactive,matchesN,flags,stray};
}
function dbAuditCard(){
  if(!adminUI())return '';
  const tInfos=[...S.data.teams.values()].map(teamDbInfo);
  const nTeams=tInfos.length,nHiddenTeams=tInfos.filter(x=>x.hiddenOnLive).length,nFlagTeams=tInfos.filter(x=>x.suspicious).length;
  const nPlayers=S.data.players.size;
  const pInfos=[...S.data.players.values()].map(playerDbInfo);
  const nOrphanPlayers=pInfos.filter(x=>x.orphaned).length;
  const nStrayPlayers=pInfos.filter(x=>x.stray).length;
  const nOrphanLed=[...S.data.ledger.values()].filter(e=>!e.teamId||!T(e.teamId)).length;
  return `<section class="card sec dbcard"><div class="row between"><h3>Database maintenance</h3><div class="row"><button type="button" class="btn sm" data-act="dbTeams">${ICO.table}Inspect teams (${nTeams})</button><button type="button" class="btn sm${nOrphanPlayers?' dng':''}" data-act="dbPlayers">${ICO.helmet}Find stray players${nStrayPlayers?` (${nStrayPlayers})`:''}</button></div></div>
  <p class="small mute" style="margin:8px 0 0">Check the live database for team entries not showing up on the Teams page, retired/broken teams, or stray players, and purge them cleanly after a double check.</p>
  <div class="row small" style="margin-top:8px;gap:6px"><span class="pill">${nTeams} team${nTeams===1?'':'s'} in DB</span><span class="pill">${nPlayers} player${nPlayers===1?'':'s'} in DB</span>${nHiddenTeams?`<span class="pill red">${nHiddenTeams} hidden from Teams page</span>`:''}${nFlagTeams&&nFlagTeams>nHiddenTeams?`<span class="pill gold">${nFlagTeams} flagged team${nFlagTeams===1?'':'s'}</span>`:''}${nOrphanPlayers?`<span class="pill red">${nOrphanPlayers} orphaned player${nOrphanPlayers===1?'':'s'}</span>`:nStrayPlayers?`<span class="pill gold">${nStrayPlayers} stray player${nStrayPlayers===1?'':'s'}</span>`:'<span class="pill grn">No stray players</span>'}${nOrphanLed?`<span class="pill gold">${nOrphanLed} orphaned treasury entr${nOrphanLed===1?'y':'ies'}</span>`:''}</div></section>`;
}
async function dbTeamsDlg(){
  if(!isAdm())return;
  await dbRefreshLive();
  const all=[...S.data.teams.values()].map(teamDbInfo).sort((a,b)=>(b.hiddenOnLive-a.hiddenOnLive)||(b.suspicious-a.suspicious)||String(a.t.name||'').localeCompare(String(b.t.name||''))||String(a.id).localeCompare(String(b.id)));
  const nHidden=all.filter(x=>x.hiddenOnLive).length,nFlag=all.filter(x=>x.suspicious).length;
  const orphanPlayers=[...S.data.players.values()].filter(p=>!p.teamId||!T(p.teamId));
  const orphanLed=[...S.data.ledger.values()].filter(e=>!e.teamId||!T(e.teamId));
  let mode='all',q='';
  const selIds=new Set();
  const noteOrph=[orphanPlayers.length?`<b>${orphanPlayers.length}</b> stray player${orphanPlayers.length===1?'':'s'} point to missing teams <button type="button" class="btn sm" id="dbJumpPlayers" style="margin-left:6px">Find stray players</button>`:'',
    orphanLed.length?`<b>${orphanLed.length}</b> orphaned treasury entr${orphanLed.length===1?'y':'ies'} point to missing teams <button type="button" class="btn sm dng" id="dbPurgeOrphLed" style="margin-left:6px">Purge orphaned entries…</button>`:''].filter(Boolean);
  openDlg('Database teams',`<p class="small">Live snapshot of every entry in the <code>teams</code> collection (${all.length} total; ${all.length-nHidden} shown on the Teams page${nHidden?`, <b>${nHidden} hidden</b>`:''}). Purging a team permanently deletes the team, <b>all players associated with it</b>, its matches, photos and treasury entries — after a double check.</p>
  ${noteOrph.length?`<div class="note warn small" style="margin:0 0 10px">${noteOrph.join('<br>')}</div>`:''}
  <div class="dbtools"><div class="seg" role="group" aria-label="Filter teams"><button type="button" class="btn sm" data-dbf="all" aria-pressed="true">All (${all.length})</button><button type="button" class="btn sm" data-dbf="hidden" aria-pressed="false">Not on Teams page (${nHidden})</button><button type="button" class="btn sm" data-dbf="flag" aria-pressed="false">Flagged (${nFlag})</button></div><input type="search" id="dbSearch" placeholder="Filter by name, ID, race or coach…" aria-label="Filter database teams"></div>
  <div class="scroll" id="dbTeamWrap" style="max-height:52vh"></div>
  <div class="row between" style="margin-top:10px"><span class="small mute" id="dbSelTxt">Select teams to purge, or use a row’s Purge button.</span><button type="button" class="btn sm dng" id="dbPurgeSel" disabled>Purge selected (0)…</button></div>`,{submit:'',wide:true});
  const wrap=$('#dbTeamWrap'),selTxt=$('#dbSelTxt'),purgeBtn=$('#dbPurgeSel');
  const visible=()=>{const s=q.trim().toLowerCase();return all.filter(x=>(mode==='all'||(mode==='hidden'?x.hiddenOnLive:x.suspicious))&&(!s||`${x.t.name||''} ${x.id} ${x.t.race||''} ${x.t.raceKey||''} ${x.t.coach||''} ${x.t.ownerId?mName(x.t.ownerId):''}`.toLowerCase().includes(s)))};
  const syncSel=()=>{const n=selIds.size;purgeBtn.disabled=!n;purgeBtn.textContent=`Purge selected (${n})…`;selTxt.textContent=n?`${n} team${n===1?'':'s'} selected for purge.`:'Select teams to purge, or use a row’s Purge button.';const a=$('#dbAll'),v=visible();if(a)a.checked=v.length>0&&v.every(x=>selIds.has(x.id))};
  const paint=()=>{
    const list=visible();
    if(!list.length){wrap.innerHTML=`<div class="empty">${mode==='hidden'?'Every team in the database is currently shown on the Teams page.':mode==='flag'?'No flagged teams found.':'No matching teams in the database.'}</div>`;syncSel();return}
    const allChk=list.length>0&&list.every(x=>selIds.has(x.id));
    wrap.innerHTML=`<table class="dbtbl"><thead><tr><th class="dbchk"><input type="checkbox" id="dbAll"${allChk?' checked':''} aria-label="Select all shown teams"></th><th>Team &amp; DB ID</th><th>Flags</th><th>Associated records</th><th style="text-align:right">Action</th></tr></thead><tbody>${list.map(x=>{
      const nm=String(x.t.name||'').trim(),owner=x.t.ownerId?(memberOf(x.t.ownerId)?mName(x.t.ownerId):`missing (${x.t.ownerId})`):(x.t.coach||'no coach');
      const flags=x.flags.length?x.flags.map(f=>`<span class="pill${f.cls?' '+f.cls:''}">${esc(f.lbl)}</span>`).join(' '):'<span class="pill grn">On Teams page</span>';
      const assoc=[`${x.ps.length} player${x.ps.length===1?'':'s'}${x.ps.length&&x.actN!==x.ps.length?` (${x.actN} active)`:''}`,
        x.ms.length?`${x.ms.length} match${x.ms.length===1?'':'es'}${x.playedN?` (${x.playedN} played)`:''}`:'',
        x.led.length?`${x.led.length} treasury`:'',
        x.pics.length?`${x.pics.length} photo${x.pics.length===1?'':'s'}`:'',
        x.brs.length||x.inSeeds?'seeded':''].filter(Boolean).join(' · ');
      return `<tr><td class="dbchk"><input type="checkbox" data-dbid="${esc(x.id)}"${selIds.has(x.id)?' checked':''} aria-label="Select ${esc(nm||x.id)}"></td>
        <td>${nm?`<a href="#team-${esc(x.id)}" data-close><b>${esc(nm)}</b></a>`:'<b class="mute">(unnamed)</b>'}<div class="tiny mute">${esc(x.t.race||TEAMS[x.t.raceKey]?.n||'No race')} · ${esc(owner)}</div><code class="dbid">${esc(x.id)}</code></td>
        <td class="dbflags">${flags}</td>
        <td class="small">${esc(assoc||'No linked records')}</td>
        <td style="text-align:right;white-space:nowrap"><button type="button" class="btn sm dng" data-purge-team="${esc(x.id)}">Purge…</button></td></tr>`;
    }).join('')}</tbody></table>`;
    syncSel();
  };
  dform.querySelectorAll('[data-dbf]').forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.dbf;dform.querySelectorAll('[data-dbf]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));paint()}));
  $('#dbSearch').addEventListener('input',e=>{q=e.target.value;paint()});
  wrap.addEventListener('change',e=>{
    const el=e.target;
    if(el.id==='dbAll'){for(const x of visible()){if(el.checked)selIds.add(x.id);else selIds.delete(x.id)}paint();return}
    if(el.dataset.dbid){if(el.checked)selIds.add(el.dataset.dbid);else selIds.delete(el.dataset.dbid);syncSel()}
  });
  wrap.addEventListener('click',e=>{const b=e.target.closest('[data-purge-team]');if(b)confirmPurgeTeams([b.dataset.purgeTeam])});
  purgeBtn.addEventListener('click',()=>{if(selIds.size)confirmPurgeTeams([...selIds])});
  $('#dbJumpPlayers')?.addEventListener('click',()=>dbPlayersDlg());
  $('#dbPurgeOrphLed')?.addEventListener('click',()=>confirmPurgeOrphanLedger(orphanLed.map(e=>e.id)));
  paint();
}
function confirmPurgeTeams(ids){
  if(!isAdm()||!ids.length)return;
  const idSet=new Set(ids);
  const infos=ids.map(id=>T(id)).filter(Boolean).map(teamDbInfo);
  if(!infos.length)return toast('Those teams are already gone.');
  const ps=[...S.data.players.values()].filter(p=>idSet.has(p.teamId));
  const ms=[...S.data.matches.values()].filter(m=>idSet.has(m.home)||idSet.has(m.away));
  const playedN=ms.filter(m=>m.status==='played').length;
  const led=[...S.data.ledger.values()].filter(e=>idSet.has(e.teamId));
  const brs=[...S.data.brackets.values()].filter(b=>(b.seeds||[]).some(x=>idSet.has(x)));
  const picSet=new Set();for(const x of infos)for(const pid of x.pics)picSet.add(pid);
  const items=[`<b>${infos.length} team${infos.length===1?'':'s'}</b>: ${infos.map(x=>`${esc(x.t.name||'(unnamed)')} <code class="dbid">${esc(x.id)}</code>`).join(', ')}`,
    `<b>${ps.length} associated player${ps.length===1?'':'s'}</b>${ps.length?` (${ps.slice(0,8).map(p=>esc(p.name||'Unnamed')).join(', ')}${ps.length>8?`, +${ps.length-8} more`:''})`:''}`,
    ms.length?`<b>${ms.length} match${ms.length===1?'':'es'}</b>${playedN?` (${playedN} played — standings &amp; opponent winnings will update)`:''} and their event logs`:'',
    led.length?`<b>${led.length} treasury entr${led.length===1?'y':'ies'}</b>`:'',
    picSet.size?`<b>${picSet.size} uploaded photo${picSet.size===1?'':'s'}</b>`:'',
    brs.length||infos.some(x=>x.inSeeds)?'league &amp; playoff seed references':''].filter(Boolean);
  typeToConfirm(
    `Double-check: purge ${infos.length} team${infos.length===1?'':'s'}?`,
    `<p class="note warn small"><b>This permanently purges these entries from the database and cannot be undone.</b></p><ul class="small dbsum">${items.map(s=>`<li>${s}</li>`).join('')}</ul>`,
    `Purge ${infos.length} team${infos.length===1?'':'s'}`,
    ()=>purgeTeams(infos.map(x=>x.id))
  );
}
async function purgeTeams(ids){
  if(!isAdm()||!ids.length)return;
  const idSet=new Set(ids);
  for(const tid of ids){clearTimeout(preTimers[tid]);delete preTimers[tid];await waitPreFlush(tid)}
  const names=ids.map(id=>T(id)?.name||id);
  const ps=[...S.data.players.values()].filter(p=>idSet.has(p.teamId));
  const ms=[...S.data.matches.values()].filter(m=>idSet.has(m.home)||idSet.has(m.away));
  const led=[...S.data.ledger.values()].filter(e=>idSet.has(e.teamId));
  const brs=[...S.data.brackets.values()].filter(b=>(b.seeds||[]).some(x=>idSet.has(x)));
  // Clean up surviving opponents' post-start winnings references before deleting played matches
  for(const m of ms){
    if(m.status!=='played')continue;
    for(const [side,oppId,wk] of [['home',m.away,'winA'],['away',m.home,'winH']]){
      if(!idSet.has(m[side])||idSet.has(oppId))continue;
      const opp=T(oppId);
      if(opp&&Array.isArray(opp.ledgerSince?.mids)&&opp.ledgerSince.mids.includes(m.id)){
        const mids=opp.ledgerSince.mids.filter(x=>x!==m.id);
        await saveTeam(opp,{ledgerSince:mids.length?{...opp.ledgerSince,mids}:null});
        if(num(m[wk])){const lid=uid(),le={teamId:opp.id,amount:-num(m[wk]),note:`Match winnings removed (${tname(m[side])} purged)`,date:today(),at:Date.now()};await put('ledger',lid,le);S.data.ledger.set(lid,{...le,id:lid});ver++}
      }
    }
  }
  // Delete match event subcollections (and lore photos) before deleting matches
  for(const m of ms){
    try{
      const evSnap=S.db?await S.db.collection('matches/'+m.id+'/events').get().catch(()=>null):null;
      if(evSnap&&evSnap.docs&&evSnap.docs.length){
        for(const d of evSnap.docs){const v=d.data?.();for(const pid of (v?.pics||[]))await del('pics',pid).catch(()=>{});await del('matches/'+m.id+'/events',d.id).catch(()=>{})}
      }
    }catch{}
  }
  if(ms.length)await deleteMany('matches',ms.map(m=>m.id),'Purging matches');
  for(const b of brs){const nb={...strip(b),seeds:(b.seeds||[]).filter(x=>!idSet.has(x)),updatedAt:Date.now()};await put('brackets',b.id,nb);S.data.brackets.set(b.id,{...nb,id:b.id});ver++}
  const l=S.data.league.get('main');
  if(l){
    const oldSeeds=Array.isArray(l.seeds)?l.seeds:[],newSeeds=oldSeeds.filter(x=>!idSet.has(x));
    const oldByes=l.byes&&typeof l.byes==='object'?l.byes:null;
    let byeChg=false,newByes=oldByes?{}:null;
    if(oldByes)for(const [k,v] of Object.entries(oldByes)){
      const arr=Array.isArray(v)?v.filter(x=>!idSet.has(x)):[];
      if(Array.isArray(v)&&arr.length!==v.length)byeChg=true;
      if(arr.length)newByes[k]=arr;
    }
    if(newSeeds.length!==oldSeeds.length||byeChg){
      const nl={...strip(l),seeds:newSeeds,...(oldByes?{byes:newByes}:{}),updatedAt:Date.now()};
      await put('league','main',nl);S.data.league.set('main',{...nl,id:'main'});ver++;
    }
  }
  for(const p of ps)if(p.pic)await del('pics',p.pic).catch(()=>{});
  if(ps.length)await deleteMany('players',ps.map(p=>p.id),'Purging players');
  if(led.length)await deleteMany('ledger',led.map(e=>e.id),'Purging treasury');
  for(const tid of ids){
    const t=T(tid);
    const tpics=new Set([...(Array.isArray(t?.photos)?t.photos:[]),...(t?.bannerPic?[t.bannerPic]:[])]);
    for(const pid of tpics)await del('pics',pid).catch(()=>{});
  }
  await deleteMany('teams',ids,'Purging teams');
  const curTid=teamPageOf(route());
  if(curTid&&idSet.has(curTid))location.hash='#teams';
  logEv(`Purged ${ids.length} team${ids.length===1?'':'s'} (${names.join(', ')}) and ${ps.length} player${ps.length===1?'':'s'}`,'#profile');
  schedule();
  toast(`Purged ${ids.length} team${ids.length===1?'':'s'}${ps.length?`, ${ps.length} player${ps.length===1?'':'s'}`:''}${ms.length?`, ${ms.length} match${ms.length===1?'':'es'}`:''}${led.length?`, ${led.length} treasury entr${led.length===1?'y':'ies'}`:''}.`);
}
async function dbPlayersDlg(){
  if(!isAdm())return;
  await dbRefreshLive();
  const all=[...S.data.players.values()].map(playerDbInfo).sort((a,b)=>(b.orphaned-a.orphaned)||(b.stray-a.stray)||(b.inactive-a.inactive)||String(a.p.name||'').localeCompare(String(b.p.name||''))||String(a.id).localeCompare(String(b.id)));
  const nStray=all.filter(x=>x.stray).length,nOrph=all.filter(x=>x.orphaned).length,nInact=all.filter(x=>x.inactive).length;
  let mode=nStray?'stray':'all',q='';
  const selIds=new Set();
  openDlg('Stray players in database',`<p class="small">Inspect player entries stored in the <code>players</code> collection (${all.length} total). Stray entries include players whose team no longer exists, unnamed entries, leftover journeymen, and players on retired teams.</p>
  <div class="dbtools"><div class="seg" role="group" aria-label="Filter players"><button type="button" class="btn sm" data-dbf="stray" aria-pressed="${mode==='stray'}">Stray (${nStray})</button><button type="button" class="btn sm" data-dbf="inactive" aria-pressed="${mode==='inactive'}">Inactive (${nInact})</button><button type="button" class="btn sm" data-dbf="all" aria-pressed="${mode==='all'}">All (${all.length})</button></div>${nOrph?`<button type="button" class="btn sm" id="dbSelOrph">Select all orphaned (${nOrph})</button>`:''}<input type="search" id="dbSearch" placeholder="Filter by player, team, position or ID…" aria-label="Filter database players"></div>
  <div class="scroll" id="dbPlWrap" style="max-height:52vh"></div>
  <div class="row between" style="margin-top:10px"><span class="small mute" id="dbSelTxt">Select players to purge, or use a row’s Purge button.</span><button type="button" class="btn sm dng" id="dbPurgeSel" disabled>Purge selected (0)…</button></div>`,{submit:'',wide:true});
  const wrap=$('#dbPlWrap'),selTxt=$('#dbSelTxt'),purgeBtn=$('#dbPurgeSel');
  const visible=()=>{const s=q.trim().toLowerCase();return all.filter(x=>(mode==='all'||(mode==='stray'?x.stray:x.inactive))&&(!s||`${x.p.name||''} ${x.p.pos||''} ${x.id} ${x.p.teamId||''} ${x.t?.name||''}`.toLowerCase().includes(s)))};
  const syncSel=()=>{const n=selIds.size;purgeBtn.disabled=!n;purgeBtn.textContent=`Purge selected (${n})…`;selTxt.textContent=n?`${n} player${n===1?'':'s'} selected for purge.`:'Select players to purge, or use a row’s Purge button.';const a=$('#dbAll'),v=visible();if(a)a.checked=v.length>0&&v.every(x=>selIds.has(x.id))};
  const paint=()=>{
    const list=visible();
    if(!list.length){wrap.innerHTML=`<div class="empty">${mode==='stray'?'No stray players found in the database.':mode==='inactive'?'No inactive players found.':'No matching players in the database.'}</div>`;syncSel();return}
    const allChk=list.length>0&&list.every(x=>selIds.has(x.id));
    wrap.innerHTML=`<table class="dbtbl"><thead><tr><th class="dbchk"><input type="checkbox" id="dbAll"${allChk?' checked':''} aria-label="Select all shown players"></th><th>Player &amp; DB ID</th><th>Team</th><th>Flags &amp; history</th><th style="text-align:right">Action</th></tr></thead><tbody>${list.map(x=>{
      const nm=String(x.p.name||'').trim();
      const teamCell=x.t?`<a href="#team-${esc(x.t.id)}" data-close>${esc(x.t.name||'(unnamed)')}</a>`:`<span class="pill red">${x.p.teamId?'Team missing':'No team ID'}</span>${x.p.teamId?`<div class="tiny"><code class="dbid">${esc(x.p.teamId)}</code></div>`:''}`;
      const flags=[...(x.flags.length?x.flags.map(f=>`<span class="pill${f.cls?' '+f.cls:''}">${esc(f.lbl)}</span>`):['<span class="pill grn">Active</span>']),
        x.matchesN?`<span class="pill">${x.matchesN} match${x.matchesN===1?'':'es'}</span>`:'<span class="tiny mute">No match history</span>'].join(' ');
      return `<tr><td class="dbchk"><input type="checkbox" data-dbid="${esc(x.id)}"${selIds.has(x.id)?' checked':''} aria-label="Select ${esc(nm||x.id)}"></td>
        <td>${nm?`<a href="#player-${esc(x.id)}" data-close><b>${esc(nm)}</b></a>`:'<b class="mute">(unnamed)</b>'}<div class="tiny mute">${x.p.num!=null?'#'+esc(x.p.num)+' · ':''}${esc(x.p.pos||'No position')}</div><code class="dbid">${esc(x.id)}</code></td>
        <td class="small">${teamCell}</td>
        <td class="dbflags">${flags}</td>
        <td style="text-align:right;white-space:nowrap"><button type="button" class="btn sm dng" data-purge-player="${esc(x.id)}">Purge…</button></td></tr>`;
    }).join('')}</tbody></table>`;
    syncSel();
  };
  dform.querySelectorAll('[data-dbf]').forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.dbf;dform.querySelectorAll('[data-dbf]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));paint()}));
  $('#dbSearch').addEventListener('input',e=>{q=e.target.value;paint()});
  $('#dbSelOrph')?.addEventListener('click',()=>{for(const x of all)if(x.orphaned)selIds.add(x.id);mode='stray';dform.querySelectorAll('[data-dbf]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.dbf==='stray')));paint()});
  wrap.addEventListener('change',e=>{
    const el=e.target;
    if(el.id==='dbAll'){for(const x of visible()){if(el.checked)selIds.add(x.id);else selIds.delete(x.id)}paint();return}
    if(el.dataset.dbid){if(el.checked)selIds.add(el.dataset.dbid);else selIds.delete(el.dataset.dbid);syncSel()}
  });
  wrap.addEventListener('click',e=>{const b=e.target.closest('[data-purge-player]');if(b)confirmPurgePlayers([b.dataset.purgePlayer])});
  purgeBtn.addEventListener('click',()=>{if(selIds.size)confirmPurgePlayers([...selIds])});
  paint();
}
function confirmPurgePlayers(ids){
  if(!isAdm()||!ids.length)return;
  const infos=ids.map(id=>P(id)).filter(Boolean).map(playerDbInfo);
  if(!infos.length)return toast('Those players are already gone.');
  const usedN=infos.filter(x=>x.matchesN>0).length;
  const picsN=infos.filter(x=>x.p.pic).length;
  const preview=infos.slice(0,12).map(x=>`<li><b>${esc(x.p.name||'(unnamed)')}</b>${x.p.pos?' ('+esc(x.p.pos)+')':''} · ${x.t?esc(x.t.name):'<span class="mute">missing team</span>'} <code class="dbid">${esc(x.id)}</code></li>`).join('');
  typeToConfirm(
    `Double-check: purge ${infos.length} player${infos.length===1?'':'s'}?`,
    `<p class="note warn small"><b>This permanently removes ${infos.length} player${infos.length===1?'':'s'}${picsN?` and ${picsN} photo${picsN===1?'':'s'}`:''} from the database and cannot be undone.</b>${usedN?` ${usedN} of them appear${usedN===1?'s':''} in recorded match reports.`:''}</p>
    <ul class="small dbsum">${preview}${infos.length>12?`<li class="mute">…and ${infos.length-12} more</li>`:''}</ul>`,
    `Purge ${infos.length} player${infos.length===1?'':'s'}`,
    ()=>purgePlayers(infos.map(x=>x.id))
  );
}
async function purgePlayers(ids){
  if(!isAdm()||!ids.length)return;
  const idSet=new Set(ids);
  const ps=ids.map(id=>P(id)).filter(Boolean);
  for(const p of ps)if(p.pic)await del('pics',p.pic).catch(()=>{});
  for(const t of S.data.teams.values()){
    const dropCap=t.captainId&&idSet.has(t.captainId),hasBuf=t.preBuf?.pl&&Object.keys(t.preBuf.pl).some(pid=>idSet.has(pid));
    if(!dropCap&&!hasBuf)continue;
    const o=strip(t);if(dropCap)o.captainId='';
    if(hasBuf){
      const pl=Object.fromEntries(Object.entries(t.preBuf.pl).filter(([pid])=>!idSet.has(pid)));
      const st=t.preBuf.st||{};
      if(Object.keys(pl).length||Object.keys(st).length){let tot=0;for(const v of Object.values(pl))tot+=num(v.amt);for(const v of Object.values(st))tot+=num(v.amt);o.preBuf={...t.preBuf,pl,amt:tot}}
      else delete o.preBuf;
    }
    o.updatedAt=Date.now();await put('teams',t.id,o);S.data.teams.set(t.id,{...o,id:t.id});ver++;
  }
  await deleteMany('players',ps.map(p=>p.id),'Purging players');
  const r=route();
  if(r.v==='player'&&idSet.has(r.id))location.hash='#profile';
  logEv(`Purged ${ps.length} player${ps.length===1?'':'s'} from the database`,'#profile');
  schedule();
  toast(`Purged ${ps.length} player${ps.length===1?'':'s'} from the database.`);
}
function confirmPurgeOrphanLedger(ids){
  if(!isAdm()||!ids.length)return;
  typeToConfirm(
    `Double-check: purge ${ids.length} orphaned treasury entr${ids.length===1?'y':'ies'}?`,
    `<p class="note warn small"><b>This permanently deletes ${ids.length} treasury entr${ids.length===1?'y':'ies'} whose team no longer exists in the database.</b> This cannot be undone.</p>`,
    `Purge ${ids.length} entr${ids.length===1?'y':'ies'}`,
    async()=>{await deleteMany('ledger',ids,'Purging treasury');logEv(`Purged ${ids.length} orphaned treasury entr${ids.length===1?'y':'ies'}`,'#profile');schedule();toast(`Purged ${ids.length} orphaned treasury entr${ids.length===1?'y':'ies'}.`)}
  );
}
