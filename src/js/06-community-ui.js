/* ---------- profiles, roles, staff & inducements ---------- */
const initials=n=>String(n||'?').trim().split(/\s+/).slice(0,2).map(w=>w[0]||'').join('').toUpperCase()||'?';
function authForm(mode){
  const up=mode==='up';
  openDlg(up?'Create an account':'Sign in',`<button type="button" class="btn full" id="gIn" style="width:100%;justify-content:center;gap:10px;display:flex;align-items:center;padding:11px"><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.3-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.3-.4-3.5z"/></svg>Continue with Google</button>
  <p class="tiny mute" style="text-align:center;margin:14px 0">or with email</p>
  <div class="fields">${fld('Email','email','','type="email" autocomplete="email" required','full')}${fld('Password'+(up?' (at least 6 characters)':''),'pw','','type="password" autocomplete="'+(up?'new-password':'current-password')+'" required minlength="6"','full')}</div>
  <p class="small" style="margin-top:12px">${up?'Already have an account? <a href="#" id="toIn">Sign in</a>':'New here? <a href="#" id="toUp">Create an account</a> · <a href="#" id="pwReset">Forgot password?</a>'}</p>
  <p class="tiny mute">Signing in lets coaches sign up for the league. You don't need an account just to follow it.</p>`,{submit:up?'Create account':'Sign in',handler:async g=>{
    const email=g('email'),pw=g('pw');if(!email||!pw)bad('Enter your email and password.');
    try{await window.__auth.call(up?'emailUp':'emailIn',email,pw)}catch(e){bad(authMsg(e))}
    return false}});
  $('#gIn').onclick=async()=>{dmsg('');try{await window.__auth.call('google')}catch(e){dmsg(`<p class="err">${esc(authMsg(e))}</p>`)}};
  const sw=$(up?'#toIn':'#toUp');if(sw)sw.onclick=e=>{e.preventDefault();authForm(up?'in':'up')};
  const rs=$('#pwReset');if(rs)rs.onclick=async e=>{e.preventDefault();const em=dform.email.value.trim();if(!em){dmsg('<p class="err">Type your email above first.</p>');return}
    try{await window.__auth.call('reset',em);dmsg('<p class="small">If that address has an account, a reset link is on its way.</p>')}catch(x){dmsg(`<p class="err">${esc(authMsg(x))}</p>`)}};
}
function authMsg(e){const c=String(e&&e.code||'');return ({'auth/invalid-credential':'Wrong email or password.','auth/wrong-password':'Wrong email or password.','auth/user-not-found':'No account with that email. Create one instead?','auth/email-already-in-use':'That email already has an account. Sign in instead.','auth/weak-password':'Use a password of at least 6 characters.','auth/invalid-email':"That email address doesn't look right.",'auth/popup-closed-by-user':'The Google window was closed before signing in.','auth/popup-blocked':'Your browser blocked the Google window. Allow pop-ups for this site and try again.','auth/unauthorized-domain':"This site's address isn't on the Firebase list of authorised domains yet (see the setup guide, step 6).",'auth/operation-not-allowed':"This sign-in method isn't switched on in Firebase yet (see the setup guide, step 3).",'auth/too-many-requests':'Too many attempts. Wait a minute and try again.','auth/network-request-failed':"Couldn't reach the sign-in service. Check your connection."})[c]||('Sign-in failed'+(c?' ('+c+')':'')+'.')}
let myMetaSynced='';
function syncMyMeta(){
  if(!S.db||!S.me.id)return;
  const email=String(window.__auth?.email||'').trim().toLowerCase();
  const provider=String(window.__auth?.provider||'').trim();
  if(!email&&!provider)return;
  const cur=memberMetaOf(S.me.id),sig=`${S.me.id}|${email}|${provider}`;
  if(myMetaSynced===sig||(cur&&(cur.email||'')===email&&(cur.provider||'')===provider))return;
  myMetaSynced=sig;
  const o={email,provider:provider||'password',updatedAt:Date.now()};
  S.db.doc('memberMeta/'+S.me.id).set(o).then(()=>{S.memberMeta.set(S.me.id,{...o,id:S.me.id})}).catch(()=>{myMetaSynced=''});
}
const coachMeta=id=>{
  const meta=memberMetaOf(id)||{};
  const selfEmail=id===S.me.id?String(window.__auth?.email||'').trim():'';
  const selfProv=id===S.me.id?String(window.__auth?.provider||'').trim():'';
  return {email:String(meta.email||selfEmail||'').trim(),provider:String(meta.provider||selfProv||'').trim()};
};
const providerLabel=p=>p==='google'?'Google':p==='password'?'Email & password':p?'Other':'Unknown';
function signUpForm(){
  const me=memberOf(S.me.id);
  if(!S.me.id){if(SA)return authForm();toast('Sign in to claude.ai to sign up.');return}
  openDlg(me?'Your profile':S.me.owner?'Set your commissioner name':'Set up your coach',`${me||S.me.owner?'':`<p class="small">Choose the name the league will see. The commissioner or an admin approves new coaches before they can change anything.</p><p class="tiny mute">Not now? Press Cancel; you can do it later from <a href="#profile">your profile</a>, where you can also delete the account.</p>`}<div class="fields">${fld('Coach name','name',me?.name||'','required maxlength="40" autocomplete="nickname"','full')}</div>`,{submit:me?'Save':S.me.owner?'Save':'Sign up',handler:async g=>{
    const name=g('name');if(!name)bad('Enter a name.');
    const o={...(me?strip(me):{createdAt:Date.now()}),name,updatedAt:Date.now()};if(S.me.owner)o.owner=true;
    try{await withRetry(()=>S.db.doc('members/'+S.me.id).set(o))}
    catch(e){if(e&&e.code==='invalid_argument')bad(SA?"Your account couldn't be signed up. Sign out, sign in again and retry.":"Your access to this page is view-only, so you can't sign up yet. Ask the commissioner to share the page with you with edit access, then try again.");throw e}
    syncMyMeta();
    toast(me||S.me.owner?'Profile saved.':'Signed up. You can start editing once an admin approves you.');
  }});
}
function editMemberForm(uid){
  if(!isAdm())return toast('Only admins can edit coach profiles.');
  const m=memberOf(uid);if(!m)return toast("This coach profile doesn't exist.");
  if(m.owner&&!S.me.owner)return toast("Only the commissioner can edit the commissioner's profile.");
  const meta=coachMeta(uid),isGoogle=meta.provider==='google';
  const linked=[...S.data.teams.values()].filter(t=>t.ownerId===uid);
  openDlg(`Edit coach — ${m.name||'Unnamed'}`,`<div class="fields">
    ${fld('Coach name','name',m.name||'','required maxlength="40"','full')}
    ${linked.length?`<div class="full">${chk(`Also update the coach name on their ${linked.length} team${linked.length===1?'':'s'} (${linked.map(t=>esc(t.name)).join(', ')})`,'syncTeams',true)}</div>`:''}
    ${isGoogle?`<div class="full note small"><b>Google sign-in</b>${meta.email?` (${esc(meta.email)})`:''} — email and password are managed by Google.</div>`
      :`${fld('Email address (for admin reference & password resets)','email',meta.email,'type="email" maxlength="120" placeholder="coach@example.com"','full')}
        ${sel('Sign-in method','provider',[['password','Email & password'],['google','Google'],['','Unknown']],meta.provider||'password','full')}
        <p class="tiny mute full" style="margin:-4px 0 0">Passwords are encrypted by Firebase and cannot be read. Use “Send password reset” on their profile to let them set a new password.</p>`}
  </div>`,{submit:'Save changes',handler:async(g,fd)=>{
    const name=g('name');if(!name)bad('Enter a coach name.');
    const cur=memberOf(uid);if(!cur)bad('This coach no longer exists.');
    const o={...strip(cur),name,updatedAt:Date.now()};
    await put('members',uid,o);S.data.members.set(uid,{...o,id:uid});ver++;
    if(fd.has('syncTeams')){
      for(const t of [...S.data.teams.values()].filter(x=>x.ownerId===uid)){
        if(t.coach!==name)await saveTeam(t,{coach:name});
      }
    }
    if(!isGoogle){
      const email=g('email').toLowerCase(),prov=g('provider')||'';
      if(email&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))bad("That email address doesn't look right.");
      if(email||prov||meta.email||meta.provider){
        const mo={email,provider:prov||(email?'password':''),updatedAt:Date.now()};
        await put('memberMeta',uid,mo);S.memberMeta.set(uid,{...mo,id:uid});
      }
    }
    logEv(`Updated coach profile: ${name}`,'#coach-'+uid);
    schedule();toast('Coach profile saved.');
  }});
}
async function resetCoachPwFlow(uid){
  if(!isAdm())return toast('Only admins can send password resets.');
  const m=memberOf(uid);if(!m)return;
  const meta=coachMeta(uid);
  if(meta.provider==='google')return toast('Google accounts manage their password through Google.');
  if(!meta.email)return toast('No email recorded for this coach yet. Click Edit to add their email first.');
  if(!await confirmDlg('Send password reset email?',`Send a Firebase password reset link to ${m.name||'this coach'} at ${meta.email}? They will choose a new password from the link in their inbox.`,'Send reset email'))return;
  closeDlg();
  try{
    if(!window.__auth?.call)throw new Error('Password resets require the live Firebase site.');
    await window.__auth.call('reset',meta.email);
    logEv(`Sent password reset email to ${m.name||'coach'}`,'#coach-'+uid);
    toast(`Password reset email sent to ${meta.email}.`);
  }catch(e){toast(authMsg(e)||e.message||'Could not send password reset email.')}
}
async function copyCoachEmail(uid){
  if(!isAdm())return;
  const em=coachMeta(uid).email;if(!em)return toast('No email recorded yet.');
  try{await navigator.clipboard.writeText(em);toast('Email copied.')}catch{toast(em)}
}
function setRole(uid,role){
  const cur=roleOf(uid),own=S.me.owner;
  if(!isAdm())return toast('Only admins can change roles.');
  if(memberOf(uid)?.owner)return toast("The commissioner's role can't be changed.");
  if((role==='admin'||cur==='admin')&&!own)return toast('Only the commissioner can add or remove admins.');
  if(uid===S.me.id)return toast("You can't change your own role.");
  return put('roles',uid,{role,by:S.me.id,at:Date.now()}).then(()=>toast(`${mName(uid)} is now: ${ROLEN[role]||role}.`)).catch(fail);
}
function memberRoleActs(m){
  const adm=adminUI(),own=S.me.owner;
  if(!adm||m.owner||m.id===S.me.id)return '';
  const b=(r,l,cls='')=>`<button class="btn sm ${cls}" data-act="setRole" data-id="${esc(m.id)}" data-role="${r}">${l}</button>`;
  if(m.role==='pending'||m.role==='removed')return b('coach','Approve as coach','pri')+(m.role==='pending'?b('removed','Decline','dng'):'');
  if(m.role==='coach')return (own?b('admin','Make admin'):'')+b('removed','Remove access','dng');
  if(m.role==='admin')return own?b('coach','Remove admin','dng'):'';
  return '';
}
function vMembers(){
  const ms=[...S.data.members.entries()].map(([id,m])=>({id,...m,role:roleOf(id)})).sort((a,b)=>({admin:0,coach:1,pending:2,removed:3}[a.role]??4)-({admin:0,coach:1,pending:2,removed:3}[b.role]??4)||String(a.name).localeCompare(String(b.name)));
  const adm=adminUI(),own=S.me.owner,pend=ms.filter(m=>m.role==='pending').length;
  const teamsOf=id=>[...S.data.teams.values()].filter(t=>t.ownerId===id);
  const delB=m=>own&&!m.owner&&m.id!==S.me.id?`<button class="btn sm dng" data-act="delMember" data-id="${esc(m.id)}" title="Delete this coach's profile">Delete…</button>`:'';
  const accCell=m=>{
    const meta=coachMeta(m.id),isG=meta.provider==='google';
    const badge=isG?'<span class="pill">Google</span>':meta.provider==='password'?'<span class="pill grn">Email</span>':'';
    return `<td class="small">${meta.email?`<span style="word-break:break-all">${esc(meta.email)}</span>`:'<span class="mute">Not recorded yet</span>'}${badge?' '+badge:''}</td>`;
  };
  const editB=m=>adm&&(!m.owner||own)?`<button class="btn sm" data-act="editMember" data-id="${esc(m.id)}">Edit</button>`:'';
  const resetB=m=>{const meta=coachMeta(m.id);return adm&&meta.provider!=='google'&&meta.email?`<button class="btn sm" data-act="resetCoachPw" data-id="${esc(m.id)}" title="Send password reset email">Reset pw</button>`:''};
  return `<div class="row between"><h2>Coaches</h2>${S.me.id&&!memberOf(S.me.id)&&!S.me.owner?'<button class="btn pri" data-act="signUp">Sign up as a coach</button>':''}</div>
  ${adm&&pend?`<div class="note sec small" style="margin-top:12px"><b>${pend} sign-up${pend===1?'':'s'} waiting for approval.</b> Approve people you know; declined people can still view the league.</div>`:''}
  <div class="card sec" style="padding:6px 14px">${ms.length?`<div class="scroll"><table><thead><tr><th>Coach</th><th>Role</th>${adm?'<th>Account</th>':''}<th>Teams</th><th>Joined</th>${adm?'<th></th>':''}</tr></thead><tbody>${ms.map(m=>`<tr><td><a class="row" style="gap:8px;flex-wrap:nowrap;text-decoration:none;color:inherit" href="#coach-${esc(m.id)}"><span class="av">${esc(initials(m.name))}</span><b>${esc(m.name||'Unnamed')}</b>${m.id===S.me.id?' <span class="pill">You</span>':''}</a></td><td>${m.owner?'<span class="pill grn">Commissioner</span>':m.role==='admin'?'<span class="pill grn">Admin</span>':m.role==='coach'?'<span class="pill">Coach</span>':m.role==='pending'?'<span class="pill gold">Waiting</span>':'<span class="pill red">Not approved</span>'}</td>${adm?accCell(m):''}<td>${teamsOf(m.id).map(t=>tl(t.id)).join('<br>')||'<span class="mute small">—</span>'}</td><td class="small mute" style="white-space:nowrap">${m.createdAt?esc(new Date(m.createdAt).toLocaleDateString()):''}</td>${adm?`<td><div class="row" style="justify-content:flex-end;gap:5px">${editB(m)}${resetB(m)}${memberRoleActs(m)}${delB(m)}</div></td>`:''}</tr>`).join('')}</tbody></table></div>`:'<div class="empty" style="margin:10px 0">Nobody has signed up yet.</div>'}</div>
  <div class="card sec small"><h3 style="margin-bottom:8px">Who can do what</h3><ul style="margin:0;padding-left:20px"><li><b>Coaches</b> manage their own teams (players, advancements, staff, inducements, treasury), enter results for games their teams play, add friendlies, and build team lists.</li><li><b>Admins</b> can also edit any team, set fixtures and schedules, run playoff brackets, change league settings and approve coaches.</li><li><b>The commissioner</b> (whoever owns this page) is always an admin and is the only one who can make or remove admins.</li><li>Anyone else can view the league. To take part, sign up and wait for approval.</li></ul>
  ${adm?'<p class="tiny mute" style="margin-top:10px">Click any coach to open their profile, rename them, view their email, or send a password reset link (for non-Google accounts). Emails sync automatically the next time each coach signs in.</p>':''}</div>`;
}
function vCoach(uid){
  const m=memberOf(uid);
  if(!m)return `${backBtn('#members','Coaches')}<div class="empty">This coach profile doesn't exist.</div>`;
  const r=roleOf(uid),adm=adminUI(),own=S.me.owner,self=uid===S.me.id;
  const fullM={id:uid,...m,role:r},meta=adm?coachMeta(uid):{email:'',provider:''},isG=meta.provider==='google';
  const teams=[...S.data.teams.values()].filter(t=>t.ownerId===uid).sort((a,b)=>String(a.name).localeCompare(String(b.name)));
  const lists=[...S.data.lists.values()].filter(L=>L.ownerId===uid).sort((a,b)=>num(b.updatedAt)-num(a.updatedAt));
  const d=derive();
  const roleBadge=m.owner?'<span class="pill grn">Commissioner</span>':r==='admin'?'<span class="pill grn">Admin</span>':r==='coach'?'<span class="pill">Coach</span>':r==='pending'?'<span class="pill gold">Waiting</span>':'<span class="pill red">Not approved</span>';
  const delB=own&&!m.owner&&!self?`<button class="btn sm dng" data-act="delMember" data-id="${esc(uid)}">Delete coach…</button>`:'';
  const adminCard=adm?`<section class="card sec">
    <div class="row between"><h3>Account &amp; admin controls</h3><span class="pill">${esc(providerLabel(meta.provider))}</span></div>
    <div class="row sec" style="margin-top:10px;gap:12px 20px;align-items:center">
      <div><div class="tiny mute">Email address</div><div style="font-weight:600;word-break:break-all">${meta.email?esc(meta.email):'<span class="mute">Not recorded yet (syncs when they sign in, or add via Edit)</span>'}</div></div>
      <div><div class="tiny mute">Sign-in method</div><div style="font-weight:600">${esc(providerLabel(meta.provider))}</div></div>
      ${m.createdAt?`<div><div class="tiny mute">Joined</div><div style="font-weight:600">${esc(new Date(m.createdAt).toLocaleDateString())}</div></div>`:''}
    </div>
    <div class="row sec" style="margin-top:12px;gap:8px">
      ${!m.owner||own?`<button class="btn sm pri" data-act="editMember" data-id="${esc(uid)}">${ICO.edit}${isG?'Edit name':'Edit name &amp; email'}</button>`:''}
      ${meta.email?`<button class="btn sm" data-act="copyEmail" data-id="${esc(uid)}">${ICO.copy}Copy email</button>`:''}
      ${isG?'':`<button class="btn sm" data-act="resetCoachPw" data-id="${esc(uid)}"${meta.email?'':' disabled title="Add an email address first"'}>Send password reset email</button>`}
      ${memberRoleActs(fullM)}${delB}
    </div>
    <p class="tiny mute" style="margin-top:10px">${isG?'This account uses Google sign-in, so its password is managed by Google and cannot be viewed or reset here.':'Passwords are encrypted one-way by Firebase Authentication and cannot be viewed directly. Use “Send password reset email” so the coach can set a new password safely.'}</p>
  </section>`:'';
  return `${backBtn('#members','Coaches')}
  <div class="row between coachhd"><div class="row"><span class="av" style="width:48px;height:48px;font-size:18px">${esc(initials(m.name))}</span><div><h2 style="margin:0">${esc(m.name||'Unnamed')}</h2><div class="row" style="gap:6px;margin-top:4px">${roleBadge}${self?'<span class="pill">You</span>':''}${m.createdAt?`<span class="tiny mute">Joined ${esc(new Date(m.createdAt).toLocaleDateString())}</span>`:''}</div></div></div>
  ${self?'<button class="btn sm" data-act="signUp">Edit my name</button>':adm&&(!m.owner||own)?`<button class="btn sm" data-act="editMember" data-id="${esc(uid)}">${ICO.edit}Edit coach</button>`:''}</div>
  ${adminCard}
  <div class="grid g2 sec">
    <section><h3 style="margin-bottom:10px">Teams (${teams.length})</h3>${teams.length?`<div class="round">${teams.map(t=>{const x=d.ts[t.id]||{w:0,d:0,l:0},bg=teamBannerBg(t);return `<a class="fx tbanner-row${bg?' has-bpic':''}" style="--pri:${col(t.c1,'#555555')};--sec:${col(t.c2,'#ffffff')};grid-template-columns:1fr auto;text-decoration:none;color:inherit" href="#team-${esc(t.id)}">${bg||teamBannerWm(t)}<span class="row">${crest(t,26)}<span><b>${esc(t.name)}</b> <span class="mute small">${esc(t.race||'')}</span>${t.retired?' <span class="pill">Retired</span>':''}<br><span class="tiny mute">${x.w}-${x.d}-${x.l} W-D-L</span></span></span><span class="pill">TV ${fmtK(teamMoney(t).tv)}</span></a>`}).join('')}</div>`:'<div class="empty">No teams linked to this coach.</div>'}</section>
    <section><h3 style="margin-bottom:10px">Team lists (${lists.length})</h3>${lists.length?`<div class="round">${listGroups(lists).map(([L,...more])=>`<a class="fx tbanner-row" style="--pri:${listCols(L)[0]};--sec:${listCols(L)[1]};grid-template-columns:1fr auto;text-decoration:none;color:inherit" href="#list-${esc(L.id)}">${raceWatermark(L.race)}<span class="row">${raceEmblem(L.race,26)}<b>${esc(L.name||'Untitled')}</b>${more.length?`<span class="tiny mute">${more.length+1} variants</span>`:''}</span><span class="pill">${esc(RULESETS[L.rules]?.short||'')}</span></a>`).join('')}</div>`:'<div class="empty">No team lists yet.</div>'}</section>
  </div>`;
}
function themeCard(){
  const cur=getTheme();
  const sun='<svg class="ico" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2.5 12H5M19 12h2.5M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>';
  const moon='<svg class="ico" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>';
  const dev='<svg class="ico" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M8 20h8M12 16.5V20"/></svg>';
  return `<section class="card glass sec"><div class="row between"><div><h3>Appearance</h3><p class="small mute" style="margin:2px 0 0">Dark mode unless you choose light mode or your device's setting here. Saved on this device.</p></div>
  <div class="seg" role="group" aria-label="Theme"><button type="button" class="btn sm" data-act="setTheme" data-t="auto" aria-pressed="${cur==='auto'}">${dev}Device</button><button type="button" class="btn sm" data-act="setTheme" data-t="light" aria-pressed="${cur==='light'}">${sun}Light</button><button type="button" class="btn sm" data-act="setTheme" data-t="dark" aria-pressed="${cur==='dark'}">${moon}Dark</button></div></div></section>`;
}
function vProfile(){
  if(!S.me.id)return `${SA?`<div class="empty">Sign in to see your profile.<p class="sec"><button class="btn pri" data-act="authIn">Sign in</button></p></div>`:`<div class="empty">Profiles need you to be signed in to claude.ai.</div>`}${themeCard()}`;
  const m=memberOf(S.me.id),r=myRole();
  if(!m&&!S.me.owner)return `<h2>Your account</h2>${SA?`<p class="small mute">Signed in as ${esc(window.__auth.email||'')} · <a href="#" data-act="authOut">Sign out</a></p>`:''}
  <section class="card sec"><h3>Set up your coach</h3><p class="small" style="max-width:60ch">You haven't joined the league as a coach yet. Choose the name the league will see. Once the commissioner or an admin approves you, you can manage your own teams and enter results for your games.</p><p style="margin:12px 0 0"><button class="btn pri" data-act="signUp">Set up my coach</button></p></section>
  ${themeCard()}
  ${SA?`<section class="card sec danger"><h3>Delete my account</h3><p class="small">Changed your mind? This deletes your sign-in account for this site. Nothing in the league changes.</p><p style="margin:12px 0 0"><button class="btn dng" data-act="delAccount">Delete my account</button></p></section>`:''}`;
  const mine=myTeams(),lists=[...S.data.lists.values()].filter(L=>L.ownerId===S.me.id);
  return `<div class="row between"><div class="row"><span class="av" style="width:48px;height:48px;font-size:18px">${esc(initials(m?.name||'Commissioner'))}</span><div><h2>${esc(m?.name||'Commissioner')}</h2><div class="mute small">${S.me.owner?'Commissioner (page owner) · Admin':ROLEN[r]}</div></div></div><button class="btn" data-act="signUp">${m?'Edit name':'Set your name'}</button></div>
  ${SA?`<p class="small mute" style="margin-top:6px">Signed in as ${esc(window.__auth.email||'')} · <a href="#" data-act="authOut">Sign out</a></p>`:''}
  ${r==='pending'?'<div class="note sec small">Your sign-up is waiting for the commissioner or an admin to approve it. Until then you can view everything but not change anything.</div>':''}
  ${r==='removed'?'<div class="note warn sec small">Your sign-up wasn’t approved, so you can view the league but not change it. Talk to the commissioner if this is a mistake.</div>':''}
  ${themeCard()}
  <div class="grid g2 sec"><section><h3 style="margin-bottom:10px">Your teams</h3>${mine.length?`<div class="round">${mine.map(t=>{const bg=teamBannerBg(t);return `<a class="fx tbanner-row${bg?' has-bpic':''}" style="--pri:${col(t.c1,'#555555')};--sec:${col(t.c2,'#ffffff')};grid-template-columns:1fr auto;text-decoration:none;color:inherit" href="#team-${esc(t.id)}">${bg||teamBannerWm(t)}<span class="row">${crest(t,26)}<b>${esc(t.name)}</b><span class="mute small">${esc(t.race||'')}</span></span><span class="pill">TV ${fmtK(teamMoney(t).tv)}</span></a>`}).join('')}</div>`:`<div class="empty">No teams linked to you yet.${isCoach()?' Create one on the Teams tab, or ask an admin to link an existing one.':''}</div>`}</section>
  <section><h3 style="margin-bottom:10px">Your team lists</h3>${lists.length?`<div class="round">${listGroups(lists).map(([L,...more])=>`<a class="fx tbanner-row" style="--pri:${listCols(L)[0]};--sec:${listCols(L)[1]};grid-template-columns:1fr auto;text-decoration:none;color:inherit" href="#list-${esc(L.id)}">${raceWatermark(L.race)}<span class="row">${raceEmblem(L.race,26)}<b>${esc(L.name||'Untitled')}</b>${more.length?`<span class="tiny mute">${more.length+1} variants</span>`:''}</span><span class="pill">${esc(RULESETS[L.rules]?.short||'')}</span></a>`).join('')}</div>`:'<div class="empty">No team lists yet.</div>'}</section></div>
  ${m&&!S.me.owner?`<section class="card sec danger"><div class="danger-row"><div><h3>Delete my account</h3><p class="small">${SA?'Deletes your league profile and your sign-in account for this site.':'Deletes your league profile on this site. Your Claude account isn\'t affected.'} Your teams stay in the league with no coach linked, so the commissioner can hand them over; their results and history are kept.${lists.length?` Your ${lists.length} team list${lists.length===1?'':'s'} ${lists.length===1?'is':'are'} deleted.`:''}</p></div><button class="btn dng" data-act="delAccount">Delete my account…</button></div></section>`:''}
  ${dbAuditCard()}`;
}
/* ---------- league news and match stories ----------
   news/<id>: {title, text, mid?, pics:[ids], by, name, at, updatedAt}; pics/<id>: {data (JPEG data URL), by, news, at}.
   Pictures live in their own documents and are loaded only when shown. */
const PIC_RE=/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/,picCache=new Map(),MAXPICS=6;
function photoData(file){
  return new Promise((res,rej)=>{
    if(!file||(file.type&&!/^image\//.test(file.type)))return rej(new Error('Choose picture files (JPG, PNG, WebP…).'));
    if(file.size>25e6)return rej(new Error('That picture is over 25 MB. Pick a smaller one.'));
    const url=URL.createObjectURL(file),img=new Image();
    img.onload=()=>{URL.revokeObjectURL(url);let max=1600,q=.82,out='';
      for(let i=0;i<8;i++){const k=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight)),w=Math.max(1,Math.round(img.naturalWidth*k)),h=Math.max(1,Math.round(img.naturalHeight*k));
        const cv=document.createElement('canvas');cv.width=w;cv.height=h;const cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,w,h);cx.imageSmoothingQuality='high';cx.drawImage(img,0,0,w,h);
        out=cv.toDataURL('image/jpeg',q);if(out.length<600000)break;if(q>.62)q-=.1;else max=Math.round(max*.8)}
      if(out.length>=600000||!PIC_RE.test(out))return rej(new Error("That picture couldn't be made small enough."));res(out)};
    img.onerror=()=>{URL.revokeObjectURL(url);rej(new Error("That file couldn't be read as a picture."))};img.src=url;
  });
}
async function addPhotos(files,list,limit=MAXPICS){const errs=[];for(const f of [...files]){if(list.length>=limit){errs.push(`Up to ${MAXPICS} pictures.`);break}try{list.push(await photoData(f))}catch(e){errs.push(e.message)}}return [...new Set(errs)]}
function hydratePics(){
  for(const im of document.querySelectorAll('img[data-pic]')){const id=im.dataset.pic,c=picCache.get(id);
    if(typeof c==='string'&&c.startsWith('data:')){if(im.getAttribute('src')!==c)im.src=c;continue}
    if(c||!S.db)continue;picCache.set(id,'loading');
    S.db.doc('pics/'+id).get().then(sn=>{const d=sn&&sn.data&&sn.data();picCache.set(id,d&&PIC_RE.test(d.data||'')?d.data:'missing');hydratePics()}).catch(()=>picCache.delete(id))}
}
const picImg=(id,cls='npic')=>`<img class="${cls}" data-pic="${esc(id)}" alt="Picture from the league" loading="lazy">`;
const newsList=()=>[...S.news.values()].sort((a,b)=>num(b.at)-num(a.at));
const canNews=n=>!!n&&(isAdm()||(isCoach()&&n.by===S.me.id));
const paras=t=>String(t||'').trim().split(/\n{2,}/).map(x=>`<p>${esc(x).replace(/\n/g,'<br>')}</p>`).join('');
function newsMeta(n){const m=n.mid&&S.data.matches.get(n.mid);return `<span class="tiny mute">${esc(n.name||'')}${n.at?' · '+esc(new Date(num(n.at)).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})):''}${m?` · <a href="#match-${esc(m.id)}">${esc(tname(m.home))} ${m.status==='played'?int0(m.hs)+' – '+int0(m.as):'v'} ${esc(tname(m.away))}</a>`:''}</span>`}
function newsCard(n,full){
  const pics=Array.isArray(n.pics)?n.pics:[],txt=String(n.text||''),cut=!full&&txt.length>320;
  return `<article class="ncard${pics.length&&!full?' hasimg':''}">${pics.length&&!full?`<a class="ncover" href="#news-${esc(n.id)}" aria-label="Open ${esc(n.title||'story')}">${picImg(pics[0],'npic cover')}</a>`:''}
  <div class="nbody"><h3><a href="#news-${esc(n.id)}">${esc(n.title||'Untitled')}</a></h3>${newsMeta(n)}
  <div class="ntext">${cut?paras(txt.slice(0,320).replace(/\s+\S*$/,'')+'…'):paras(txt)}</div>${cut?`<a class="small" href="#news-${esc(n.id)}">Read more →</a>`:''}
  ${(()=>{const mm=n.mid&&S.data.matches.get(n.mid);return mm?`<a class="nmatch" href="#match-${esc(mm.id)}">${crest(T(mm.home),26)}<b>${esc(tname(mm.home))}</b><span class="nsc">${mm.status==='played'?int0(mm.hs)+' – '+int0(mm.as):'v'}</span><b>${esc(tname(mm.away))}</b>${crest(T(mm.away),26)}<span class="nmgo">${full?'See the match: stats, pictures and lore from the game':'See the match'} →</span></a>`:''})()}
  ${full&&pics.length?`<div class="ngal">${pics.map(id=>`<button type="button" class="ngb" data-act="picView" data-id="${esc(id)}" aria-label="Show picture larger">${picImg(id)}</button>`).join('')}</div>`:''}
  ${!full&&pics.length>1?`<p class="tiny mute" style="margin:6px 0 0">${pics.length} pictures</p>`:''}
  ${full&&canNews(n)?`<div class="row" style="margin-top:12px"><button class="btn sm" data-act="newsEdit" data-id="${esc(n.id)}">Edit</button><button class="btn sm dng" data-act="newsDel" data-id="${esc(n.id)}">Delete</button></div>`:''}</div></article>`;
}
function newsSection(){
  const L=newsList().slice(0,3);
  return `<section class="sec newsbox" style="margin-bottom:24px"><div class="row between" style="margin-bottom:12px"><h2>League news</h2><div class="row">${isCoach()?`<button class="btn sm pri" data-act="newsWrite">${ICO.edit}Write news</button>`:''}${S.news.size?'<a class="btn sm" href="#news">All news →</a>':''}</div></div>
  ${L.length?`<div class="ngrid">${L.map(n=>newsCard(n,false)).join('')}</div>`:`<div class="empty">${S.newsOff?'News isn\'t switched on yet (the commissioner needs to update the database rules).':`No news yet. Stories and pictures added in the post-game sequence show up here${isCoach()?', or press “Write news”':''}.`}</div>`}</section>`;
}
function vNews(){
  const L=newsList();
  return `<p><a href="#home" class="btn sm back">← Home</a></p><div class="row between"><h2>${hico('scroll','League news')}</h2>${isCoach()?`<button class="btn pri" data-act="newsWrite">${ICO.edit}Write news</button>`:''}</div>
  ${L.length?`<div class="nlist sec">${L.map(n=>newsCard(n,false)).join('')}</div>`:'<div class="empty sec">No news yet.</div>'}`;
}
function vNewsItem(id){
  const n=S.news.get(id);if(!n)return `<div class="empty">This story doesn't exist (it may have been deleted). <a class="btn sm" href="#news">All news</a></div>`;
  return `${backBtn('#news','All news')}<div class="nfull">${newsCard(n,true)}</div>`;
}
async function saveNews(o,old){
  const by=old?old.by:S.me.id,keep=(o.keep||[]),ids=[];
  const nid=old?old.id:uid();
  for(const d of o.add||[]){const pid=uid();await put('pics',pid,{data:d,by:S.me.id,news:nid,at:Date.now()});picCache.set(pid,d);ids.push(pid)}
  const doc={title:String(o.title||'').slice(0,120),text:String(o.text||'').slice(0,6000),mid:o.mid||'',pics:[...keep,...ids],by,name:old?old.name:(memberOf(S.me.id)?.name||(S.me.owner?'Commissioner':'')),at:old?old.at:Date.now(),updatedAt:Date.now()};
  await put('news',nid,doc);S.news.set(nid,{...doc,id:nid});ver++;
  for(const pid of (old?.pics||[]))if(!doc.pics.includes(pid))del('pics',pid).catch(()=>{});
  logEv(`${old?'Edited':'Posted'} news: ${doc.title||'story'}`,'#news-'+nid);schedule();return nid;
}
function newsForm(id,mid){
  const old=id?S.news.get(id):null;if(id&&!old)return;
  const keep=[...(old?.pics||[])],add=[];let busy=false;
  const recent=[...S.data.matches.values()].filter(m=>m.status==='played').sort((a,b)=>-cmpM(a,b)).slice(0,30);
  const curMid=old?old.mid:(mid||'');
  if(curMid&&!recent.some(m=>m.id===curMid)){const cm=S.data.matches.get(curMid);if(cm)recent.unshift(cm)}
  openDlg(old?'Edit news':'Write news',`<div class="fields">${fld('Headline','title',old?.title||'','maxlength="120" required placeholder="e.g. Reds crush Blues in the mud"','full')}
  <label class="f full">The story<textarea name="text" maxlength="6000" rows="7" placeholder="Match highlights, big plays, casualties…">${esc(old?.text||'')}</textarea></label>
  ${sel('About a match (optional)','mid',[['','No particular match'],...recent.map(m=>[m.id,`${tname(m.home)} ${int0(m.hs)} – ${int0(m.as)} ${tname(m.away)}${m.date?' · '+fmtDate(m.date):''}`])],curMid,'full')}
  <div class="full"><label class="btn sm">Add pictures<input type="file" accept="image/*" multiple id="nfFiles" hidden></label> <span class="tiny mute">Up to ${MAXPICS}. They're made smaller to save space.</span><div class="thumbs" id="nfThumbs"></div></div></div>`,{submit:old?'Save':'Publish',wide:true,handler:async g=>{
    if(busy)bad('Wait for the pictures to finish.');if(!g('title')&&!g('text')&&!add.length)bad('Write a headline or a story first.');
    await saveNews({title:g('title')||'Untitled',text:g('text'),mid:g('mid'),keep,add},old);toast(old?'Saved.':'Published in the league news.');
  }});
  const draw=()=>{$('#nfThumbs').innerHTML=[...keep.map((pid,i)=>`<span class="th">${picImg(pid,'')}<button type="button" data-k="${i}" aria-label="Remove picture">✕</button></span>`),...add.map((u,i)=>`<span class="th"><img src="${u}" alt=""><button type="button" data-a="${i}" aria-label="Remove picture">✕</button></span>`)].join('');hydratePics()};
  $('#nfThumbs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.k!=null)keep.splice(int0(b.dataset.k),1);else add.splice(int0(b.dataset.a),1);draw()});
  $('#nfFiles').addEventListener('change',async e=>{const rem=Math.max(0,MAXPICS-keep.length);if(add.length>=rem){dmsg(`<p class="err">Up to ${MAXPICS} pictures.</p>`);e.target.value='';return}busy=true;dmsg('<p class="small">Preparing pictures…</p>');const errs=await addPhotos(e.target.files,add,rem);busy=false;dmsg(errs.length?`<p class="err">${errs.map(esc).join(' ')}</p>`:'');e.target.value='';draw()});
  draw();
}
async function newsDelete(id){const n=S.news.get(id);if(!n)return;if(!await confirmDlg('Delete story',`Delete “${n.title||'this story'}” and its pictures?`,'Delete'))return;
  try{await del('news',id);S.news.delete(id);ver++;for(const pid of n.pics||[])del('pics',pid).catch(()=>{});closeDlg();logEv('Deleted news: '+(n.title||'story'),'#news');location.hash='#news';toast('Story deleted.')}catch(e){closeDlg();fail(e)}}
function picView(id){const c=picCache.get(id);if(!(typeof c==='string'&&c.startsWith('data:')))return;openDlg('Picture',`<img class="lbimg" src="${c}" alt="Picture from the league">`,{submit:'',wide:true})}
/* ---------- find a player, team, list, coach, news, skill or rule ---------- */
function searchDlg(){
  openDlg('Search',`<label class="f full">Player, team, list, coach, news, skill, or rule<input id="srchQ" type="search" autocomplete="off" placeholder="Type to search…"></label><div id="srchRes"></div>`,{submit:'',top:true});
  const q=$('#srchQ'),res=$('#srchRes'),norm=x=>String(x||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');   // lower case, dots and accents off: "hamara" finds Hämärä
  const run=()=>{const v=norm(q.value).trim();if(!v){res.innerHTML=`<p class="tiny mute" style="margin:0 0 6px">Jump straight to a tool:</p><div class="srch-quick"><button type="button" class="btn sm" data-act="passChart">${ICO.ball}<span>Quick reference</span><kbd>Q</kbd></button><button type="button" class="btn sm" data-act="oddsCalc">${ICO.dice}<span>Odds calculator</span><kbd>O</kbd></button><a class="btn sm" href="#skills">${ICO.book}<span>Skill glossary</span></a><a class="btn sm" href="#stars">${ICO.star}<span>Star Players</span></a><a class="btn sm" href="#training">${ICO.whistle}<span>Training pitch</span></a></div>`;return}
    const words=v.split(/\s+/),hit=txt=>words.every(w=>txt.includes(w));
    const tms=[...S.data.teams.values()].filter(t=>hit(norm(`${t.name} ${t.race} ${t.coach}`))).slice(0,5);
    const pls=[...S.data.players.values()].filter(p=>hit(norm(`${p.name} ${p.pos} ${tname(p.teamId)} #${p.num}`))).sort((a,b)=>(pActive(b)?1:0)-(pActive(a)?1:0)||String(a.name).localeCompare(String(b.name))).slice(0,10);
    const lst=[...S.data.lists.values()].filter(L=>hit(norm(`${L.name} ${TEAMS[L.race]?.n||L.race} ${L.coach} ${RULESETS[L.rules]?.name||''}`))).slice(0,5);
    const mbs=[...S.data.members.entries()].filter(([,m])=>hit(norm(m.name))).slice(0,4);
    const nws=newsList().filter(n=>hit(norm(`${n.title} ${n.text} ${n.name}`))).slice(0,4);
    const sks=Object.values(SKILL_INFO).filter(x=>hit(norm(x.n))).slice(0,5);
    const sps=STARS.filter(sp=>hit(norm(`${sp.n} ${sp.sr} ${sp.sk||''} ${(sp.pair||[]).map(x=>`${x.n} ${x.sk||''}`).join(' ')} ${(sp.f||[]).join(' ')}`))).slice(0,5);
    const rcs=TEAM_KEYS.filter(k=>hit(norm(TEAMS[k].n))).slice(0,4);
    const rls=typeof BBRules!=='undefined'?BBRules.searchAll(v):[];
    const rows=[
      ...sks.map(x=>`<a href="#skill-${x.k}"><b class="tl2">${skIcon(SKCAT[x.k]||'T')}${esc(x.n)}</b><span>${SKCAT[x.k]?esc(CATN[SKCAT[x.k]])+' skill':'Trait'}</span></a>`),
      ...sps.map(sp=>`<a href="#star-${esc(starKey(sp.n))}"><b>★ ${esc(sp.n)}</b><span>Star Player · ${sp.c}k · ${esc(sp.sr)}</span></a>`),
      ...tms.map(t=>`<a href="#team-${esc(t.id)}"><b class="tl2">${crest(t,22)}${esc(t.name)}</b><span>Team · ${esc(t.race||'')}</span></a>`),
      ...pls.map(p=>`<a href="#player-${esc(p.id)}"><b>${esc(p.name||'Unnamed')}</b><span>${esc(p.pos||'')} · ${esc(tname(p.teamId))}${pActive(p)?'':' · '+esc(pDead(p)?'dead':p.status||'')}</span></a>`),
      ...lst.map(L=>`<a href="#list-${esc(L.id)}"><b class="tl2">${raceEmblem(L.race,20)}${esc(L.name||'Untitled list')}</b><span>Team list · ${esc(TEAMS[L.race]?.n||'')} · ${esc(RULESETS[L.rules]?.short||'')}</span></a>`),
      ...mbs.map(([uid,m])=>`<a href="#coach-${esc(uid)}"><b>${esc(m.name||'Unnamed')}</b><span>Coach · ${esc(ROLEN[roleOf(uid)]||'Coach')}</span></a>`),
      ...nws.map(n=>`<a href="#news-${esc(n.id)}"><b>${esc(n.title||'Untitled story')}</b><span>News${n.name?' · '+esc(n.name):''}</span></a>`),
      ...rcs.map(k=>`<a href="#race-${esc(k)}"><b class="tl2">${raceEmblem(k,20)}${esc(TEAMS[k].n)}</b><span>Race roster &amp; guide</span></a>`),
      ...rls.map(r=>`<a href="${esc(r.href)}"><b>${esc(r.title)}</b><span>${esc(r.sub)}</span></a>`)
    ];
    res.innerHTML=rows.length?rows.join(''):'<p class="small mute">Nothing found.</p>'};
  q.addEventListener('input',run);
  q.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();closeDlg();return}if(e.key==='Enter'){e.preventDefault();if(!q.value.trim())return;const a=res.querySelector('a');if(a){const href=a.getAttribute('href');if(location.hash===href)closeDlg();else location.hash=href}}});
  res.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(a&&location.hash===a.getAttribute('href'))closeDlg()});
  run();
  if(typeof BBRules==='undefined'&&LAZY_MODS.rules)loadMod('rules').then(()=>{if(dlg.open&&$('#srchQ'))run()}).catch(()=>{});
}
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||dlg.open||/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName||'')||document.activeElement?.isContentEditable)return;
  if(e.key==='/'){e.preventDefault();searchDlg()}
  else if(e.key==='q'||e.key==='Q'){e.preventDefault();passChartDlg('pass')}
  else if(e.key==='o'||e.key==='O'){e.preventDefault();oddsDlg()}
});
/* ---------- instant quick reference popup: Passing chart, Weather & Kick-off, Injury & Casualty, Prayers to Nuffle, and Odds calculator ---------- */
const QR_WX=[
  ['2','Sweltering Heat','End of Drive: roll D3; each team benches that many players from pitch for next Drive.'],
  ['3','Very Sunny','−1 to all Passing Ability tests.'],
  ['4–10','Perfect Conditions','Clear skies — no special effect.'],
  ['11','Pouring Rain','−1 to Pick-up (incl. Secure the Ball), Catch & Interception rolls.'],
  ['12','Blizzard','−1 to Rush attempts; only Quick & Short Passes allowed.'],
];
const QR_KO=[
  ['2','Get the Ref','Both teams gain 1 free Bribe for the match.'],
  ['3','Time-Out!','Kicking Turn 6–8: both Turn Markers −1; otherwise both +1.'],
  ['4','Solid Defence','Kicking coach re-sets up to D3+3 Open players in their half.'],
  ['5','High Kick','Receiving coach moves 1 Open player under the landing square.'],
  ['6','Cheering Fans','D6 + Cheerleaders; winner (+both on tie) gets +1 Offensive Assist on 1st Block next turn.'],
  ['7','Brilliant Coaching','D6 + Asst. Coaches; winner (+both on tie) gains +1 Team Re-roll for this Drive.'],
  ['8','Changing Weather','Roll Weather again. If Perfect Conditions, ball Scatters (3) before landing.'],
  ['9','Quick Snap!','Receiving coach moves up to D3+3 Open players 1 square each.'],
  ['10','Charge!','Kicking coach activates up to D3+3 Open players (1 Blitz, 1 TTM, 1 KTM; ends on turnover).'],
  ['11','Dodgy Snack','Low D6 (both on tie) picks random player on pitch: D6 2+ = −1 MA/AV for Drive; 1 = Reserves.'],
  ['12','Pitch Invasion','D6 + Fan Factor; loser (both on tie) has D3 random players on pitch Placed Prone & Stunned.'],
];
const QR_INJ=[
  ['2–6','Stunned','Stunned'],
  ['7','Stunned','Knocked-out (Thick Skull → Stunned)'],
  ['8','Knocked-out (Thick Skull → Stunned)','Knocked-out'],
  ['9','Knocked-out','Badly Hurt (auto CAS)'],
  ['10–12','Casualty — roll D16','Casualty — roll D16'],
];
const QR_CAS=[
  ['1–8','Badly Hurt','Out for this match only.'],
  ['9–10','Seriously Hurt','Miss Next Game (MNG).'],
  ['11–12','Serious Injury','Niggling Injury (+1 to future Casualty rolls) + MNG.'],
  ['13–14','Lasting Injury','MNG + D6: 1–2 Head (−1 AV), 3 Smashed Knee (−1 MA), 4 Broken Arm (−1 PA), 5 Dislocated Hip (−1 AG), 6 Broken Shoulder (−1 ST).'],
  ['15–16','Dead!','Removed from roster unless saved by Apothecary or Regeneration (4+).'],
];
const QR_PRAYERS=PRAYERS.map(([r,n,d])=>[String(r),n,d]);
let oddsState={rr:'rr',steps:[{type:'block',dice:2,goal:'kd',ab:true,db:false,dd:false,sk:false},{type:'d6',t:3,sk:false}]};
function oddsBlockFaceP(st){
  // Block dice: faces = [Skull, Both Down, Push, Push, Stumbles, POW]
  const k=st.goal==='safe'?(4+(st.ab?1:0)):(1+(st.dd?0:1)+(st.ab&&!st.db?1:0));
  return k/6;
}
function oddsStepP(st){
  if(st.type==='d6'){const t=Math.min(6,Math.max(2,int0(st.t)||3));return (7-t)/6}
  if(st.type==='2d6'){const t=Math.min(12,Math.max(2,int0(st.t)||8));let ok=0;for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)if(a+b>=t)ok++;return ok/36}
  const p=oddsBlockFaceP(st),d=Number(st.dice)||2;
  return d>0?1-Math.pow(1-p,d):Math.pow(p,-d);
}
function oddsProSave(st){
  // Pro 3+ (4/6) re-rolls ONE die (not the whole Block pool)
  const q=oddsStepP(st);
  if(st.type==='d6')return (1-q)*(4/6)*q;
  if(st.type!=='block')return 0;
  const p=oddsBlockFaceP(st),d=Number(st.dice)||2;
  if(d>0)return Math.pow(1-p,d)*(4/6)*p;   // all d dice failed -> Pro re-rolls 1 die
  const m=-d;
  return m*Math.pow(p,m-1)*(1-p)*(4/6)*p;  // defender chooses: only salvageable if exactly 1 bad die
}
function oddsCalc(steps,rrMode){
  let pWith=rrMode==='none'?0:1,pNo=rrMode==='none'?1:0,pBase=1;
  for(const st of steps){
    const q=oddsStepP(st),canRR=st.type!=='2d6';
    if(st.sk){const qs=1-(1-q)*(1-q);pWith*=qs;pNo*=qs;pBase*=qs}
    else if(!canRR){pWith*=q;pNo*=q;pBase*=q}
    else{
      const rec=rrMode==='pro'?oddsProSave(st):(1-q)*q;
      const nw=pWith*q,nn=pNo*q+pWith*rec;
      pWith=nw;pNo=nn;pBase*=q;
    }
  }
  return {total:pWith+pNo,base:pBase};
}
function passInterference(dx,dy,halfWidth){
  const hits=[];
  // Both supported rulers can overlap one extra row or column on either side.
  for(let y=Math.min(0,dy)-1;y<=Math.max(0,dy)+1;y++){
    for(let x=Math.min(0,dx)-1;x<=Math.max(0,dx)+1;x++){
      if(underPassRuler(dx,dy,x,y,halfWidth))hits.push([x,y]);
    }
  }
  return hits;
}
function passChartDlg(initTab='pass'){
  const band=(dx,dy)=>{   // PASS_CHART in data.js: the same ranges as the Training ground and the Rules pages
    const c=passBand(dx,dy);
    if(c==='T')return ['T','pcT','Thrower',null];
    return PASS_BANDS[c]?[c,'pc'+c,PASS_BANDS[c].n.replace(/ p/,' P').replace(/ b/,' B'),PASS_BANDS[c].m]:['–','pcO','Out of range',null];
  };
  const buildRows=(mode,left=0,right=13,bottom=0,top=13)=>{
    let rows='';
    for(let dy=top;dy>=bottom;dy--){
      rows+=`<tr><th data-row="${dy}">${dy}</th>`;
      for(let dx=left;dx<=right;dx++){
        const [ch,cls,nm]=band(dx,dy);
        const noTtm=mode==='ttm'&&ch!=='T'&&ch!=='Q'&&ch!=='S';
        const tdCls=noTtm?'pcNo':cls;
        const inner=ch==='T'?'<span class="pc-th-dot" aria-hidden="true">T</span>':noTtm?'':`<span class="pc-ch">${ch}</span>`;
        rows+=`<td class="${tdCls}" data-dx="${dx}" data-dy="${dy}" data-b="${ch}" title="Across ${dx}, Up ${dy}: ${noTtm?'Cannot throw (Quick & Short only)':nm}">${inner}</td>`;
      }
      rows+='</tr>';
    }
    return rows;
  };
  const head=(left=0,right=13)=>`<tr><th>Δ</th>${Array.from({length:right-left+1},(_,j)=>j+left).map(i=>`<th data-col="${i}">${i}</th>`).join('')}</tr>`;
  const mkTab=(hd,rs)=>`<div class="scroll"><table class="qtab"><thead><tr>${hd.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rs.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const TABS=[['pass','Passing'],['wx','Weather & Kick-off'],['inj','Injury & Cas'],['pray','Prayers']];
  const cur=TABS.some(x=>x[0]===initTab)?initTab:'pass';
  openDlg('Quick reference',`<div class="qrtabs" role="tablist" aria-label="Quick reference sections">${TABS.map(([k,l])=>`<button type="button" class="qrtab" role="tab" data-qrt="${k}" aria-selected="${k===cur}">${l}</button>`).join('')}</div>
  <div data-qrp="pass"${cur==='pass'?'':' hidden'}>
    <div class="pc-modes" role="tablist" aria-label="Throwing mode">
      <button type="button" class="pc-mode" role="tab" data-pcm="pass" aria-selected="true">Pass Template</button>
      <button type="button" class="pc-mode" role="tab" data-pcm="ttm" aria-selected="false">Throw Team-Mate</button>
    </div>
    <div class="pcinfo" id="pcInfo"><div class="pcinfo-top"><b>Tap a square to check range &amp; interception zone</b></div><span class="pcsub">Count squares across and up/down from the Thrower (<b>T</b>) at bottom-left. The same both ways round.</span></div>
    <table class="pcgrid" id="pcGrid" role="grid" aria-label="Passing range chart"><tbody>${buildRows('pass')}</tbody><tfoot>${head()}</tfoot></table>
    <div id="pcOptions" class="tiny">
      <label>Ruler <select id="pcWidth"><option value="pitch">1 square (training)</option><option value="print">48 mm on 34 mm (printout)</option></select></label>
      <details id="pcScatter" hidden><summary>Inaccurate pass · enter total scatter</summary>
        <div class="row">${['Across','Up'].map(axis=>`<label>${axis} <select id="pc${axis}">${[-3,-2,-1,0,1,2,3].map(n=>`<option value="${n}"${n===0?' selected':''}>${n>0?'+':''}${n}</option>`).join('')}</select></label>`).join('')}</div>
        <b id="pcLanding"></b> Add all three D8 moves from the target. Negative numbers move left or down. Close to show an accurate pass.
      </details>
    </div>
    <div class="pcleg-wrap" id="pcLegWrap">
      <div class="pcleg" id="pcLeg">
        <span class="pc-li q" data-leg="Q"><i class="pc-dot"></i>Quick (0)</span>
        <span class="pc-li s" data-leg="S"><i class="pc-dot"></i>Short (−1)</span>
        <span class="pc-li l" data-leg="L"><i class="pc-dot"></i>Long (−2)</span>
        <span class="pc-li b" data-leg="B"><i class="pc-dot"></i>Bomb (−3)</span>
        <span class="pc-li o" data-leg="O"><i class="pc-dot"></i>Hail Mary / Out</span>
        <span class="pc-li ix" data-leg="I"><i class="pc-dot">×</i>Interception</span>
      </div>
    </div>
    <ul class="pcnotes"><li><b>Modifiers:</b> −1 per opponent Marking the Thrower · −1 in Very Sunny · Blizzard = Quick &amp; Short only.</li>
    <li><b>Result:</b> Meet PA (or nat 6) = Accurate · Fail = Inaccurate (3× D8 Scatter) · Nat 1 or modified &lt;1 (0 or less) = Fumble (Turnover).</li>
    <li><b>Interception:</b> Choose one Standing opponent with a Tackle Zone on a <b>×</b> square to test AG (−3 Accurate, −2 Inaccurate, −1/Mark, −1 Rain; nat 6 succeeds). Ignore off-pitch squares. The landing square is shown as a catch. <b>TTM:</b> Quick/Short only, cannot be intercepted.</li></ul>
    <div class="row" style="margin-top:12px"><a class="btn sm" href="#rule-passing" id="pcRules">${ICO.book}Full Passing rules →</a><button type="button" class="btn sm" data-act="trOpen" data-id="pass">${ICO.whistle}Practice passing →</button>${typeof BBRules!=='undefined'||LAZY_MODS.rules?`<button type="button" class="btn sm" data-act="rulesPrint" data-id="templates">${ICO.printer}Print A4 ruler &amp; chart</button>`:''}</div>
  </div>
  <div data-qrp="wx"${cur==='wx'?'':' hidden'}>
    <h3 class="qsec">Weather Table (2D6)</h3>${mkTab(['2D6','Weather','Effect'],QR_WX)}
    <h3 class="qsec">Kick-Off Event Table (2D6 — Third Season)</h3>${mkTab(['2D6','Event','Effect'],QR_KO)}
  </div>
  <div data-qrp="inj"${cur==='inj'?'':' hidden'}>
    <h3 class="qsec">Injury Table (2D6)</h3>${mkTab(['2D6','Standard','Stunty'],QR_INJ)}
    <h3 class="qsec">Casualty Table (D16)</h3>${mkTab(['D16','Result','Effect'],QR_CAS)}
    <p class="tiny mute" style="margin:6px 0 0"><b>Apothecary (1/match):</b> Turn KO into Stunned on pitch, OR re-roll D16 Casualty (pick either; Badly Hurt goes to Reserves). <b>Regeneration:</b> 4+ before Casualty roll → Reserves (attacker keeps 2 SPP).</p>
  </div>
  <div data-qrp="pray"${cur==='pray'?'':' hidden'}>
    <h3 class="qsec">Prayers to Nuffle (D16 — Third Season)</h3>${mkTab(['D16','Prayer','Effect'],QR_PRAYERS)}
  </div>`,{submit:'',top:true,wide:false});
  const showTab=k=>{for(const b of dform.querySelectorAll('[data-qrt]'))b.setAttribute('aria-selected',b.dataset.qrt===k);
    for(const p of dform.querySelectorAll('[data-qrp]'))p.hidden=p.dataset.qrp!==k};
  for(const b of dform.querySelectorAll('[data-qrt]'))b.onclick=()=>showTab(b.dataset.qrt);
  const grid=$('#pcGrid'),info=$('#pcInfo'),leg=$('#pcLeg');
  const width=$('#pcWidth'),scatter=$('#pcScatter'),across=$('#pcAcross'),up=$('#pcUp');
  let mode='pass',selSq=null;
  const drawGrid=(points=[])=>{
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
    const left=Math.min(0,...xs),right=Math.max(13,...xs);
    grid.tBodies[0].innerHTML=buildRows(mode,left,right,Math.min(0,...ys),Math.max(13,...ys));
    grid.tFoot.innerHTML=head(left,right);
  };
  const resetInfo=(next=null)=>{
    selSq=next;
    scatter.hidden=true;
    scatter.open=false;
    across.value=up.value='0';
    leg?.querySelectorAll('.pc-li.active').forEach(x=>x.classList.remove('active'));
    if(selSq){renderPass();return}
    drawGrid();
    if(info)info.innerHTML=mode==='ttm'
      ?'<div class="pcinfo-top"><b>Tap a square to check Throw Team-Mate range</b></div><span class="pcsub">Quick (0) and Short (−1) only. Thrown team-mates cannot be intercepted.</span>'
      :'<div class="pcinfo-top"><b>Tap a square to check range &amp; interception zone</b></div><span class="pcsub">Count squares across and up/down from the Thrower (<b>T</b>) at bottom-left. The same both ways round.</span>';
  };
  const setMode=m=>{
    mode=m;
    for(const b of dform.querySelectorAll('[data-pcm]'))b.setAttribute('aria-selected',b.dataset.pcm===m);
    $('#pcOptions').hidden=m==='ttm';
    if(leg){
      leg.innerHTML=m==='ttm'
        ?'<span class="pc-li q" data-leg="Q"><i class="pc-dot"></i>Quick (0)</span><span class="pc-li s" data-leg="S"><i class="pc-dot"></i>Short (−1)</span><span class="pc-li no" data-leg="N"><i class="pc-dot"></i>Cannot throw</span>'
        :'<span class="pc-li q" data-leg="Q"><i class="pc-dot"></i>Quick (0)</span><span class="pc-li s" data-leg="S"><i class="pc-dot"></i>Short (−1)</span><span class="pc-li l" data-leg="L"><i class="pc-dot"></i>Long (−2)</span><span class="pc-li b" data-leg="B"><i class="pc-dot"></i>Bomb (−3)</span><span class="pc-li o" data-leg="O"><i class="pc-dot"></i>Hail Mary / Out</span><span class="pc-li ix" data-leg="I"><i class="pc-dot">×</i>Interception</span>';
    }
    resetInfo();
  };
  for(const b of dform.querySelectorAll('[data-pcm]'))b.onclick=()=>setMode(b.dataset.pcm);
  $('#pcRules')?.addEventListener('click',()=>closeDlg());
  const cell=(x,y)=>grid.querySelector(`td[data-dx="${x}"][data-dy="${y}"]`);
  const renderPass=()=>{
    if(!selSq)return;
    const [dx,dy]=selSq;
    const [ch,,nm,mod]=band(dx,dy);
    const normal=mode==='pass'&&mod!=null;
    scatter.hidden=!normal;
    const lx=dx+(scatter.open?Number(across.value):0),ly=dy+(scatter.open?Number(up.value):0);
    const ints=normal?passInterference(lx,ly,width.value==='print'?24/34:0.5):[];
    drawGrid([selSq,[lx,ly],...ints]);
    const td=cell(dx,dy);
    td.classList.add('sel');
    grid.querySelector(`th[data-row="${dy}"]`)?.classList.add('hi');
    grid.querySelector(`th[data-col="${dx}"]`)?.classList.add('hi');
    const noTtm=mode==='ttm'&&ch!=='Q'&&ch!=='S';
    const rstBtn='<button type="button" class="btn xs pc-rst" id="pcReset">Reset</button>';
    if(noTtm){
      leg?.querySelector('[data-leg="N"]')?.classList.add('active');
      info.innerHTML=`<div class="pcinfo-top"><b>Across ${dx}, Up ${dy}</b><span class="pc-badge no">Cannot throw</span>${rstBtn}</div><span class="pcsub">Throw Team-Mate only reaches Quick and Short Pass squares.</span>`;
    }else if(mod==null){
      td.innerHTML='<span class="pc-tgt" aria-hidden="true">🏈</span>';
      leg?.querySelector('[data-leg="O"]')?.classList.add('active');
      info.innerHTML=`<div class="pcinfo-top"><b>Across ${dx}, Up ${dy} → Out of range</b><span class="pc-badge o">Hail Mary only</span>${rstBtn}</div><span class="pcsub">Beyond Long Bomb range — requires Hail Mary Pass (can’t be intercepted).</span>`;
    }else{
      td.innerHTML='<span class="pc-tgt" aria-hidden="true">🏈</span>';
      const mStr=mod===0?'0':`−${Math.abs(mod)}`;
      const bCls=ch.toLowerCase();
      leg?.querySelector(`[data-leg="${ch}"]`)?.classList.add('active');
      if(mode==='ttm'){
        const rolls=[3,4,5].map(pa=>`PA ${pa}+ → <b>${Math.min(6,pa-mod)}+</b>`).join(' · ');
        info.innerHTML=`<div class="pcinfo-top"><b>Across ${dx}, Up ${dy} → ${esc(nm)} (${mStr})</b><span class="pc-badge ${bCls}">${esc(nm)} (${mStr})</span>${rstBtn}</div><span class="pcsub">TTM (unmarked): ${rolls} · <b>Cannot be intercepted</b> · Scatters 3× D8 (2× Bullseye Superb; 1× Bounce if Fumbled).</span>`;
      }else{
        for(const [x,y] of ints){
          const c=cell(x,y);
          c.classList.add('pc-int');
          c.innerHTML='<span class="pc-x" aria-hidden="true">×</span>';
        }
        if(lx!==dx||ly!==dy){
          if(!td.classList.contains('pc-int'))td.textContent='◎';
          if(lx||ly)cell(lx,ly).innerHTML='<span class="pc-tgt" aria-hidden="true">🏈</span>';
        }
        $('#pcLanding').textContent=`Landing (${lx}, ${ly}) · AG −2.`;
        const landing=scatter.open?`<b>Inaccurate · lands at (${lx}, ${ly}) · AG −2</b><br>`:'';
        const rolls=[2,3,4,5].map(pa=>`PA ${pa}+ → <b>${Math.min(6,pa-mod)}+</b>`).join(' · ');
        info.innerHTML=`<div class="pcinfo-top"><b>Across ${dx}, Up ${dy} → ${esc(nm)} (${mStr})</b><span class="pc-badge ${bCls}">${ints.length} intercept tile${ints.length===1?'':'s'}</span>${rstBtn}</div><span class="pcsub">${landing}Needed (unmarked): ${rolls} <span class="mute">(nat 6 always Accurate)</span></span>`;
      }
    }
    $('#pcReset')?.addEventListener('click',()=>resetInfo());
  };
  width.onchange=across.onchange=up.onchange=scatter.ontoggle=renderPass;
  grid.addEventListener('click',e=>{
    const td=e.target.closest('td[data-dx]');if(!td)return;
    const dx=Number(td.dataset.dx),dy=Number(td.dataset.dy);
    const same=selSq&&selSq[0]===dx&&selSq[1]===dy;
    resetInfo(same||(!dx&&!dy)?null:[dx,dy]);
  });
}
function oddsDlg(){
  openDlg('Blood Bowl odds calculator','<div id="oddsBox"></div>',{submit:'',top:true,wide:false});
  const renderOdds=()=>{
    const box=$('#oddsBox');if(!box)return;
    const res=oddsCalc(oddsState.steps,oddsState.rr),pct=res.total*100,basePct=res.base*100;
    const cls=pct>=70?'hi':pct>=40?'mid':'lo',barCol=pct>=70?'var(--win)':pct>=40?'var(--gold)':'var(--red)';
    const stepRow=(st,i)=>{
      const q=oddsStepP(st),eff=st.sk?1-(1-q)*(1-q):q;
      const typeSel=`<select data-os="${i}" data-k="type" aria-label="Roll type" style="font-weight:600">${[['d6','D6'],['block','Block'],['2d6','2D6']].map(([v,l])=>`<option value="${v}"${st.type===v?' selected':''}>${l}</option>`).join('')}</select>`;
      const body=st.type==='d6'
        ?`<select data-os="${i}" data-k="t" aria-label="Target roll">${[2,3,4,5,6].map(n=>`<option value="${n}"${int0(st.t)===n?' selected':''}>${n}+</option>`).join('')}</select>
          <label class="tiny row" style="gap:4px"><input type="checkbox" data-os="${i}" data-k="sk"${st.sk?' checked':''} style="width:16px;height:16px">Skill RR</label>`
        :st.type==='2d6'
        ?`<select data-os="${i}" data-k="t" aria-label="2D6 target">${[2,3,4,5,6,7,8,9,10,11,12].map(n=>`<option value="${n}"${int0(st.t)===n?' selected':''}>≥ ${n}+ (AV/Inj)</option>`).join('')}</select>`
        :`<select data-os="${i}" data-k="dice" aria-label="Block dice">${[[3,'3D Block'],[2,'2D Block'],[1,'1D Block'],[-2,'-2D Block'],[-3,'-3D Block']].map(([v,l])=>`<option value="${v}"${Number(st.dice)===v?' selected':''}>${l}</option>`).join('')}</select>
          <select data-os="${i}" data-k="goal" aria-label="Block goal"><option value="kd"${st.goal==='kd'?' selected':''}>Knock down</option><option value="safe"${st.goal==='safe'?' selected':''}>Stay up (no TO)</option></select>
          <label class="tiny row" style="gap:3px" title="Attacker has Block"><input type="checkbox" data-os="${i}" data-k="ab"${st.ab?' checked':''} style="width:15px;height:15px">Att Blk</label>
          ${st.goal==='kd'?`<label class="tiny row" style="gap:3px" title="Defender has Block"><input type="checkbox" data-os="${i}" data-k="db"${st.db?' checked':''} style="width:15px;height:15px">Def Blk</label><label class="tiny row" style="gap:3px" title="Defender has Dodge"><input type="checkbox" data-os="${i}" data-k="dd"${st.dd?' checked':''} style="width:15px;height:15px">Def Ddg</label>`:''}`;
      return `<div class="odds-step"><span class="tiny mute">${i+1}.</span>${typeSel}${body}<span class="os-end"><span class="osp">${(eff*100).toFixed(1)}%</span><button type="button" class="btn sm ghost" data-odel="${i}" aria-label="Remove step" style="min-height:28px;padding:0 6px">✕</button></span></div>`;
    };
    box.innerHTML=`<div class="odds-res"><div><div class="tiny mute" style="text-transform:uppercase;letter-spacing:.05em;font-weight:700">Chain success chance</div><div class="odds-pct ${cls}">${pct.toFixed(1)}%</div><div class="tiny mute">Failure / turnover: <b>${(100-pct).toFixed(1)}%</b>${oddsState.rr!=='none'?` · Without RR: <b>${basePct.toFixed(1)}%</b>`:''}</div></div>
      <div class="seg" role="group" aria-label="Team re-roll">${[['none','No RR'],['rr','Team RR'],['pro','Pro 3+']].map(([k,l])=>`<button type="button" class="btn sm" data-orr="${k}" aria-pressed="${oddsState.rr===k}">${l}</button>`).join('')}</div>
      <div class="odds-bar"><i style="width:${Math.max(1,Math.min(100,pct))}%;background:${barCol}"></i></div></div>
    <div class="odds-presets"><span class="tiny mute" style="align-self:center">Presets:</span>
      <button type="button" class="btn sm" data-opre="blk">2D Block</button>
      <button type="button" class="btn sm" data-opre="dg">3+ Dodge → 2+ Rush</button>
      <button type="button" class="btn sm" data-opre="pass">3+ Pick-up → 3+ Pass → 3+ Catch</button>
      <button type="button" class="btn sm" data-opre="hero">2× 2+ Dodge → 2× 2+ Rush</button>
    </div>
    <div class="odds-steps">${oddsState.steps.length?oddsState.steps.map(stepRow).join(''):'<p class="small mute">Add a roll below to calculate its odds.</p>'}</div>
    <div class="odds-add"><button type="button" class="btn sm pri" data-oadd="d6">+ D6 roll (Dodge/Rush/Pass)</button><button type="button" class="btn sm" data-oadd="block">+ Block dice</button><button type="button" class="btn sm" data-oadd="2d6">+ 2D6 Armour / Injury</button>${oddsState.steps.length?'<button type="button" class="btn sm ghost" data-oclr="1">Clear</button>':''}</div>
    <p class="tiny mute" style="margin:8px 0 0">Exact discrete math. Built-in “Skill RR” (Dodge, Sure Feet, Sure Hands, Pass, Catch) re-rolls that step without spending your Team Re-roll. 2D6 Armour/Injury rolls do not consume Team Re-rolls.</p>`;
    for(const b of box.querySelectorAll('[data-orr]'))b.onclick=()=>{oddsState.rr=b.dataset.orr;renderOdds()};
    for(const b of box.querySelectorAll('[data-oadd]'))b.onclick=()=>{const k=b.dataset.oadd;
      oddsState.steps.push(k==='d6'?{type:'d6',t:3,sk:false}:k==='2d6'?{type:'2d6',t:8,sk:false}:{type:'block',dice:2,goal:'kd',ab:true,db:false,dd:false,sk:false});renderOdds()};
    for(const b of box.querySelectorAll('[data-odel]'))b.onclick=()=>{oddsState.steps.splice(int0(b.dataset.odel),1);renderOdds()};
    box.querySelector('[data-oclr]')?.addEventListener('click',()=>{oddsState.steps=[];renderOdds()});
    const PRES={blk:[{type:'block',dice:2,goal:'kd',ab:true,db:false,dd:false,sk:false}],dg:[{type:'d6',t:3,sk:false},{type:'d6',t:2,sk:false}],pass:[{type:'d6',t:3,sk:false},{type:'d6',t:3,sk:false},{type:'d6',t:3,sk:false}],hero:[{type:'d6',t:2,sk:false},{type:'d6',t:2,sk:false},{type:'d6',t:2,sk:false},{type:'d6',t:2,sk:false}]};
    for(const b of box.querySelectorAll('[data-opre]'))b.onclick=()=>{oddsState.steps=PRES[b.dataset.opre].map(x=>({...x}));renderOdds()};
    for(const el of box.querySelectorAll('[data-os]'))el.onchange=()=>{const i=int0(el.dataset.os),st=oddsState.steps[i],k=el.dataset.k;if(!st)return;
      if(k==='type'){const v=el.value;oddsState.steps[i]=v==='d6'?{type:'d6',t:st.t>=2&&st.t<=6?st.t:3,sk:!!st.sk}:v==='2d6'?{type:'2d6',t:st.t>=5&&st.t<=12?st.t:8,sk:false}:{type:'block',dice:st.dice||2,goal:st.goal||'kd',ab:st.ab??true,db:!!st.db,dd:!!st.dd,sk:false}}
      else st[k]=el.type==='checkbox'?el.checked:(k==='goal'?el.value:Number(el.value));
      renderOdds()};
  };
  renderOdds();
}
/* ---------- seasons menu on the Home tab: look at an earlier season, or (admins) start a new one ---------- */
try{S.view=sessionStorage.getItem('tbb-view')||''}catch{S.view=''}
function seasonNames(){const c=cfg(),L=(Array.isArray(c.seasons)?c.seasons:[]).map(x=>x&&x.name).filter(Boolean);for(const m of S.data.matches.values())if(m.archived&&!L.includes(m.archived))L.push(m.archived);return L}
function setView(k){S.view=k||'';try{sessionStorage.setItem('tbb-view',S.view)}catch{}ver++;schedule()}
function fitNav(){   // tabs beside Home if they fit; else on their own row; if even that is too narrow (phones, big zoom), a Menu bar that opens them all
  const top=$('.top'),n=$('#tabs');if(!top||!n)return;
  const cut=()=>{const l=n.querySelector('a:last-child');if(!l)return false;const pr=parseFloat(getComputedStyle(n).paddingRight)||0;return l.getBoundingClientRect().right>n.getBoundingClientRect().right-pr+1||n.scrollWidth>n.clientWidth+pr+1};
  const was=top.classList.contains('mopen');top.classList.remove('two','mnav','mopen','t1','t2');
  // before giving the tabs a row of their own, make room on the one row: t1 tighter tabs and no name by your initials, t2 also no Admin badge or "My teams" text
  if(cut()){top.classList.add('t1');if(cut()){top.classList.add('t2');if(cut()){top.classList.remove('t1','t2');top.classList.add('two');if(cut()){top.classList.remove('two');top.classList.add('mnav');if(was)top.classList.add('mopen')}}}}
  const cur=n.querySelector('a[aria-current=page]'),nc=$('#navCur');if(nc)nc.textContent=cur?cur.firstChild.textContent:'Home';
  $('#navToggle')?.setAttribute('aria-expanded',top.classList.contains('mopen')?'true':'false');
  navFade();tabHiTo(tabHover);document.documentElement.style.setProperty('--toph',top.offsetHeight+'px')}   // the edge panels (My team, Match calendar) start below the header
function navMenu(open){const top=$('.top');if(!top||!top.classList.contains('mnav'))return;top.classList.toggle('mopen',open);$('#navToggle').setAttribute('aria-expanded',open?'true':'false')}
document.addEventListener('click',e=>{if(e.target.closest('#navToggle')){navMenu(!$('.top').classList.contains('mopen'));return}if(e.target.closest('#tabs a')||!e.target.closest('.top'))navMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('.top')?.classList.contains('mopen')){navMenu(false);$('#navToggle').focus()}});
window.addEventListener('hashchange',()=>navMenu(false));
const tabHi=(()=>{const n=$('#tabs');if(!n)return null;const i=document.createElement('i');i.className='tabhi';i.setAttribute('aria-hidden','true');n.prepend(i);return i})();
let tabHover=null;
function tabHiTo(a){   // a = the tab being pointed at or focused; none = back to the open page's tab (or fade out when the page has no tab, e.g. Home)
  const n=$('#tabs'),top=$('.top');if(!tabHi||!n)return;
  if(!a||!a.isConnected)a=n.querySelector('a[aria-current=page]');
  if(!a||top?.classList.contains('mnav')){tabHi.classList.remove('on');return}
  const fresh=!tabHi.classList.contains('on');if(fresh)tabHi.classList.add('snap');   // appearing: no glide from wherever it was last
  tabHi.style.width=a.offsetWidth+'px';tabHi.style.transform=`translateX(${a.offsetLeft}px)`;
  if(fresh){void tabHi.offsetWidth;tabHi.classList.remove('snap')}
  tabHi.classList.add('on');
}
$('#tabs')?.addEventListener('pointerover',e=>{const a=e.target.closest('a');if(a&&a!==tabHover&&!(listDrag||homeDrag||rosterDrag)){tabHover=a;tabHiTo(a)}});   // not while something is being dragged past
$('#tabs')?.addEventListener('pointerleave',()=>{tabHover=null;tabHiTo(null)});
$('#tabs')?.addEventListener('focusin',e=>{const a=e.target.closest('a');if(a)tabHiTo(a)});
$('#tabs')?.addEventListener('focusout',e=>{if(!e.relatedTarget||!e.relatedTarget.closest?.('#tabs'))tabHiTo(tabHover)});
function navFade(){const n=$('#tabs'),l=n?.querySelector('a:last-child');if(n&&l)n.classList.toggle('more',l.getBoundingClientRect().right>n.getBoundingClientRect().right+1)}   // fade only while a tab is cut off
window.addEventListener('resize',fitNav);document.fonts?.ready?.then(fitNav);$('#tabs')?.addEventListener('scroll',navFade,{passive:true});
function seasMenu(open,anchor){
  const b=anchor||$('#seasBtn'),m=$('#seasMenu');if(!b||!m)return;
  if(!open){m.hidden=true;$('#seasBtn')?.setAttribute('aria-expanded','false');$('#moreSeasBtn')?.setAttribute('aria-expanded','false');return}
  const c=cfg(),v=derive().view,past=seasonNames().slice().reverse();
  m.innerHTML=`<div class="smh">Seasons</div><button type="button" role="menuitemradio" aria-checked="${!v}" data-act="viewSeason" data-k=""><span>${esc(c.season||'Current season')} <span class="tiny mute">current</span></span></button>
  ${past.map(n=>`<button type="button" role="menuitemradio" aria-checked="${v===n}" data-act="viewSeason" data-k="${esc(n)}"><span>${esc(n)}</span></button>`).join('')}${past.length?'':'<p class="tiny mute" style="margin:4px 10px 8px">No earlier seasons yet.</p>'}
  ${adminUI()?'<hr><button type="button" role="menuitem" data-act="newSeason"><span>Start a new season…</span></button>':''}`;
  m.hidden=false;b.setAttribute('aria-expanded','true');
  const r=b.getBoundingClientRect(),mh=m.offsetHeight||160;
  const top=r.bottom+6+mh>innerHeight-12?Math.max(10,r.top-mh-6):Math.round(r.bottom+6);
  m.style.top=top+'px';m.style.left=Math.round(Math.max(8,Math.min(r.left-8,innerWidth-m.offsetWidth-8)))+'px';
  m.querySelector('button[aria-checked=true]')?.focus({preventScroll:true});
}
document.addEventListener('click',e=>{const sb=e.target.closest('#seasBtn,#moreSeasBtn');if(sb){seasMenu($('#seasMenu').hidden,sb);return}if(e.target.closest('#seasMenu button')){moreOpen(false);return}if(!e.target.closest('#seasMenu'))seasMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#seasMenu').hidden){seasMenu(false);($('#moreSheet')?.classList.contains('open')?$('#moreSeasBtn'):$('#seasBtn'))?.focus()}});
for(const ev of ['hashchange','resize'])window.addEventListener(ev,()=>seasMenu(false));
document.addEventListener('scroll',e=>{if(e.target.closest?.('#tabs')||e.target===document)seasMenu(false)},true);
function pastNote(){const v=derive().view;return v?`<div class="note pastnote small"><span>You're looking at <b>${esc(v)}</b>, an earlier season.</span><button class="btn sm" data-act="viewSeason" data-k="">Back to ${esc(cfg().season||'the current season')}</button></div>`:''}
/* ---------- abbreviations: hovering (or tapping) one shows what it means ---------- */
const ABBR={MA:'Movement Allowance',ST:'Strength',AG:'Agility',PA:'Passing Ability',AV:'Armour Value',SPP:'Star Player Points',TV:'Team Value',CTV:'Current Team Value',
  TD:'Touchdowns',CAS:'Casualties',CP:'Completed passes',INT:'Interceptions',MVP:'Most Valuable Player awards',TTM:'Team-mate throws',MNG:'Misses the next game',NI:'Niggling injuries',
  GP:'Games played',P:'Played',W:'Won',D:'Drawn',L:'Lost',Pts:'Points','TD+':'Touchdowns scored','TD−':'Touchdowns conceded','TD-':'Touchdowns conceded','TD±':'Touchdown difference',
  'CAS+':'Casualties caused','CAS−':'Casualties suffered','CAS-':'Casualties suffered','CAS±':'Casualty difference',DF:'Dedicated fans',FF:'Fan factor',BH:'Badly Hurt',SI:'Serious Injury','#':'Shirt number'};
const STATN={ma:'Movement Allowance',st:'Strength',ag:'Agility',pa:'Passing Ability',av:'Armour Value'};
function abbrPass(root){
  if(!root)return;
  for(const el of root.querySelectorAll('th,td,i,b,span,div,dt,.pill')){
    if(el.children.length||el.title||el.closest('select,option,button:not(.pill),textarea,input,.ntext,.feed,.dicebar'))continue;
    const t=el.textContent.trim(),m=t.match(/^([A-Za-z]{2,4}[+±−-]?)(?:\s|$)/),full=ABBR[t]||(m&&t!==m[1]?ABBR[m[1]]:null);
    if(full){el.title=full;el.classList.add('abbr')}
  }
}
document.addEventListener('click',e=>{const a=e.target.closest('.abbr,.tname-fit.is-acr');if(!a||a.closest('a,button,tbody tr,.plr')||!a.title)return;const lbl=(a.querySelector('.tn-acr')?.textContent||a.textContent).trim().split(/\s/)[0];toast(`${lbl}: ${a.title}`)});
/* ---------- rows and cards that light up on hover open their main link when clicked anywhere ---------- */
document.addEventListener('click',e=>{
  if(e.defaultPrevented||e.button!==0)return;const box=e.target.closest('tbody tr, .ngrid .ncard, .nlist .ncard');if(!box)return;
  if(e.target.closest('a,button,input,select,textarea,label,summary,[data-act],.grip,img.lbimg'))return;
  if(String(window.getSelection?.()||'').trim())return;   // selecting text, not clicking
  const a=box.querySelector('a[href^="#"]:not([href="#"]):not(.skl)');if(!a)return;
  if(e.ctrlKey||e.metaKey){try{window.open(a.href,'_blank')}catch{}return}
  location.hash=a.getAttribute('href');
});
/* ---------- recent changes ---------- */
function logEv(text,href){
  if(!S.db||!S.me.id||S.ro)return;
  const e={text:String(text).slice(0,300),href:String(href||''),by:S.me.id,name:memberOf(S.me.id)?.name||(S.me.owner?'Commissioner':'Someone'),at:Date.now()};
  Promise.resolve().then(()=>S.db.doc('log/'+uid()).set(e)).then(()=>{if(isAdm()&&S.log.size>300)pruneLog()}).catch(()=>{});
}
function pruneLog(){const old=[...S.log.values()].sort((a,b)=>num(a.at)-num(b.at)).slice(0,S.log.size-250);for(const e of old)S.db.doc('log/'+e.id).delete().catch(()=>{})}
const ago=t=>{const s=Math.max(0,(Date.now()-num(t))/1000);return s<60?'just now':s<3600?Math.floor(s/60)+' min ago':s<86400?Math.floor(s/3600)+' h ago':s<86400*7?Math.floor(s/86400)+' d ago':new Date(num(t)).toLocaleDateString()};
/* Only admins see the change log, and it is read from the database only once one of its two boxes is opened
   (rcFold on the home page, lgFold on the League page). Both start folded on every visit. */
const logBox={rcFold:false,lgFold:false};   // which box is open, for this visit
let logSub=null,logLand='';   // logLand: the box "All changes" is heading for while the log is still on its way
function needLog(){
  if(logSub||!S.db||!isAdm())return;
  let first=true;
  const shown=()=>{S.logGot=true;schedule();
    if(logLand){const id=logLand;logLand='';requestAnimationFrame(()=>document.getElementById(id)?.scrollIntoView({block:'start'}))}};   // the box has grown: show it from its top again
  try{logSub=S.db.collection('log').onSnapshot(snap=>{
    const m=new Map();for(const d of snap.docs){const v=d.data();if(v)m.set(d.id,{...v,id:d.id})}
    S.log=m;S.logOff=false;
    if(first){first=false;if(isAdm()&&m.size>300)pruneLog()}   // trim once when it arrives, not again for every entry that goes
    shown();
  },()=>{S.logOff=true;shown()})}catch{logSub=()=>{};S.logOff=true;shown()}
}
function syncLogSub(){   // someone who stops being an admin stops reading it
  if(isAdm()||!logSub)return;
  try{logSub()}catch{}
  logSub=null;logLand='';S.log=new Map();S.logOff=S.logGot=false;logBox.rcFold=logBox.lgFold=false;
}
const logFold=id=>{   // ' open' for a box that is open; "All changes" on the home page opens the League box
  if(render.goto===id){logBox[id]=true;if(!S.logGot)logLand=id}
  if(logBox[id])needLog();
  return logBox[id]?' open':'';
};
document.addEventListener('toggle',e=>{const id=e.target.id;if(id==='rcFold'||id==='lgFold'){logBox[id]=e.target.open;if(e.target.open)needLog()}},true);
function logList(n,skip=0){
  const L=[...S.log.values()].sort((a,b)=>num(b.at)-num(a.at)).slice(skip,skip+n);if(skip&&!L.length)return '';
  if(S.logOff&&!L.length)return '<p class="mute small">The change log isn\'t switched on yet (the commissioner needs to update the database rules).</p>';
  if(!S.logGot)return '<p class="mute small">Loading the changes…</p>';
  if(!L.length)return '<p class="mute small">No changes yet.</p>';
  return `<ul class="loglist">${L.map(e=>`<li><span class="lt">${/^#[a-z0-9-]+$/i.test(e.href||'')?`<a href="${esc(e.href)}">${esc(e.text)}</a>`:esc(e.text)}</span><span class="tiny mute">${esc(e.name||'')} · ${esc(ago(e.at))}</span></li>`).join('')}</ul>`;
}
/* ---------- team-building checklist ---------- */
function teamIssues(t){
  const RT=TEAMS[t.raceKey],c=cfg(),act=roster(t.id).filter(pActive),slots=roster(t.id).filter(pTakesSlot),out=[],tm=teamMoney(t),tr=tm.treasury,cap=teamBuildCap(t);
  if(act.length<11)out.push(`${act.length} player${act.length===1?'':'s'}: a team needs at least 11.`);
  if(slots.length>c.rosterMax)out.push(`${slots.length} players: the most is ${c.rosterMax}.`);
  if(RT){for(const q of RT.p){const n=slots.filter(p=>p.posKey===q.n).length;if(n>q.max)out.push(`${n} × ${q.n}: the most is ${q.max}.`)}
    const bg=slots.filter(p=>RT.p.find(q=>q.n===p.posKey)?.bg).length;if(RT.bg&&bg>RT.bg)out.push(`${bg} Big Guys: the most is ${RT.bg}.`);
    if(t.apothecary&&!RT.apo)out.push(`${RT.n} teams can't have an apothecary.`)}
  if(tm.tv>cap)out.push(`Team value is ${fmtK(tm.tv)}: the limit during team building is ${fmtK(cap)}.`);
  if(tr<0)out.push(`The treasury is ${fmtK(tr)}: more was spent than the team had.`);
  const uns=roster(t.id).filter(p=>p.status==='unsigned').length;if(uns)out.push(`${uns} player${uns===1?' is':'s are'} waiting to be re-signed or let go.`);
  return out;
}
function teamAuditOver(t){
  const d=derive(),tm=teamMoney(t),cap=teamBuildCap(t),baseFans=Math.max(1,int0(t.baseFans)||1);
  const winEarned=Math.max(0,teamWin(t,d)),advEarned=Math.max(0,tm.playersAdv);
  let postFans=0;
  for(const m of d.allPlayed){if(m.post?.done&&m.post.fans){if(m.home===t.id)postFans+=Math.trunc(num(m.post.fans.h));if(m.away===t.id)postFans+=Math.trunc(num(m.post.fans.a))}}
  const auditTv=Math.max(0,tm.tv-advEarned),auditTr=tm.treasury-winEarned;
  const extraFans=Math.max(0,(int0(t.fans)||1)-baseFans-Math.max(0,postFans)),fansCost=extraFans*DF_COST;
  const total=auditTv+auditTr+fansCost,over=total-cap;
  return {tv:auditTv,treasury:auditTr,extraFans,fansCost,total,cap,over:over>0?over:0};
}
function teamReady(t){
  if(!t||t.retired||started())return false;
  if(t.locked)return true;
  if(teamIssues(t).length)return false;
  if(adminUI()&&teamAuditOver(t).over>0)return false;
  return true;
}
const teamReadyMark=()=>'<span class="tready" title="Ready to play" aria-label="Ready to play"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8.5 6.5 11.5 12.5 4.5"/></svg></span>';
function checklistCard(t){
  if(t.locked){
    return `<section class="card sec"><div class="row between" style="gap:8px;flex-wrap:wrap"><h3 style="margin:0">${hico('lock','Locked for pre-season friendlies')}</h3><span class="row" style="gap:6px">${canTeam(t.id)?`<button type="button" class="btn sm pri" data-act="addMatch">${ICO.swords}Schedule friendly</button>`:''}${adminUI()?`<button type="button" class="btn sm" data-act="unlockTeam" data-id="${esc(t.id)}">Unlock team</button>`:''}</span></div>
    <p class="small mute" style="margin:8px 0 0">This team finished team building early${t.lockedOn?' ('+esc(fmtDate(t.lockedOn))+')':''}. It can play pre-season friendlies, take advancements, and hire journeymen. Post-start rules apply: team re-rolls cost double, firing players or removing staff gives no refund, dedicated fans change in the post-game, and the Team Captain is locked.</p></section>`;
  }
  const RT=TEAMS[t.raceKey],c=cfg(),act=roster(t.id).filter(pActive),slots=roster(t.id).filter(pTakesSlot),tm=teamMoney(t),tr=tm.treasury,cap=teamBuildCap(t),iss=teamIssues(t);
  const posOk=!RT||(RT.p.every(q=>slots.filter(p=>p.posKey===q.n).length<=q.max)&&(!RT.bg||slots.filter(p=>RT.p.find(q=>q.n===p.posKey)?.bg).length<=RT.bg));
  const ovAll=teamAuditOver(t),ov=adminUI()?ovAll:null,hasOver=!!(ov&&ov.over>0);
  const row=(ok,txt)=>`<li class="${ok?'ok':'no'}"><span aria-hidden="true">${ok?'✓':'!'}</span><span class="ct">${txt}</span></li>`;
  const ok=!iss.length&&!hasOver,f=cklFold[t.id],open=f&&f.ok===ok?f.open:!ok;   // folded up once everything passes; the coach can open or close it, until it passes or fails anew
  const pill=iss.length?`<span class="row" style="gap:6px"><span class="pill red">${iss.length} to fix</span>${hasOver?`<span class="pill gold">Admin alert: +${fmtK(ov.over)}</span>`:''}</span>`
    :hasOver?`<span class="pill red">Admin alert: +${fmtK(ov.over)} over ${fmtK(ov.cap)}</span>`
    :'<span class="pill grn">Ready to play</span>';
  const alertBox=hasOver?`<div class="note warn small ckl-alert" role="alert" style="margin:8px 0 6px"><b>Admin alert:</b> Team value (${fmtK(ov.tv)}) + treasury (${fmtK(ov.treasury)}) + extra dedicated fans (${fmtK(ov.fansCost)}${ov.extraFans?`, ${ov.extraFans} × ${fmtK(DF_COST)}`:''}) = <b>${fmtK(ov.total)}</b> — <b>${fmtK(ov.over)}</b> over the ${fmtK(ov.cap)} starting treasury.</div>`:'';
  const showLock=canTeam(t.id)&&!t.retired,canLock=showLock&&!iss.length&&(ovAll.over===0||adminUI());
  const lockWhy=iss.length?`Finish the checklist above (${iss.length} ${iss.length===1?'item':'items'} left) before locking this team for pre-season friendlies.`
    :ovAll.over>0&&!adminUI()?`Team value + treasury is ${fmtK(ovAll.over)} over the ${fmtK(ovAll.cap)} starting budget — ask a commissioner to check before locking.`:'';
  const lockMsg=canLock?`<b>Want a head start?</b> Lock this team now to play pre-season friendlies and take advancements under post-start rules.${adminUI()&&ovAll.over>0?` <span class="mute">(Admin override: +${fmtK(ovAll.over)} over ${fmtK(ovAll.cap)}.)</span>`:''}`:esc(lockWhy);
  const lockBar=showLock?`<div class="card sec row between" style="gap:10px;align-items:center;flex-wrap:wrap"><span class="small${canLock?'':' mute'}" style="flex:1;min-width:200px">${lockMsg}</span>${canLock?`<button type="button" class="btn sm pri" data-act="lockTeam" data-id="${esc(t.id)}">${ICO.lock}Lock team for friendlies</button>`:`<button type="button" class="btn sm" disabled title="${esc(lockWhy)}">${ICO.lock}Lock team for friendlies</button>`}</div>`:'';
  return `<details class="card sec ckl rcfold" data-ckl="${esc(t.id)}" data-ok="${ok?1:0}"${open?' open':''}><summary><h3>Team building checklist</h3>${pill}</summary>
  ${alertBox}<ul>${row(act.length>=11&&slots.length<=c.rosterMax,`Players: <b>${act.length}</b>${slots.length>act.length?` (${slots.length} slots)`:''} (11 to ${c.rosterMax})`)}${row(posOk,'Position and Big Guy limits')}${row(tm.tv<=cap,`Team value: <b>${fmtK(tm.tv)}</b> / ${fmtK(cap)}`)}${row(tr>=0,`${COIN}Money left to spend: <b>${fmtK(tr)}</b>`)}${iss.filter(x=>!/^\d+ players?: |^\d+ ×|Big Guys|Team value is |treasury is/.test(x)).map(x=>row(false,esc(x))).join('')}</ul>
  <p class="tiny mute" style="margin:6px 0 0">Until the commissioner starts the league (or you lock this team for friendlies), firing a player or removing staff gives back what was paid, and re-rolls cost their normal price.</p></details>${lockBar}`;
}
const cklFold={};   // team id → open/closed as the coach left it (this visit only)
document.addEventListener('click',e=>{const d=e.target.closest?.('details[data-ckl]>summary')?.parentElement;if(d)cklFold[d.dataset.ckl]={open:!d.open,ok:d.dataset.ok==='1'}});   // a click, not 'toggle': drawing the page with open fires that too
/* ---------- coach to-do on the home page ---------- */
function nextAdvCost(p){const n=(p.adv||[]).length;return n<6?num((cfg().adv.rp||[])[Math.min(n,5)]):0}
function todoItems(mine){
  const d=derive(),items=[];
  for(const t of mine){
    const pre=mine.length>1?`<b>${esc(t.name)}</b>: `:'',lk=teamLocked(t);
    if(!lk)for(const x of teamIssues(t))items.push([`${pre}${esc(x)}`,'#team-'+t.id,'Fix']);
    const nx=d.allMs.find(m=>!m.archived&&m.status!=='played'&&(m.home===t.id||m.away===t.id)),avail=roster(t.id).filter(p=>pActive(p)&&!pst(p.id).mng).length;
    if(lk&&nx&&avail<11&&mPhase(nx)==='pre')items.push([`${pre}Only ${avail} player${avail===1?'':'s'} can play the next game: add ${11-avail} free journeym${11-avail===1?'an':'en'} in its pre-game`,canMatch(nx)?'#pre-'+nx.id:'#match-'+nx.id,'Pre-game']);
    for(const p of roster(t.id).filter(p=>p.journeyman&&pActive(p)&&p.jmMatch&&M(p.jmMatch)?.status==='played'))items.push([`${pre}${esc(p.name)} is a journeyman from a past game: hire for ${fmtK(pValue(p))} or let go`,'#player-'+p.id,'Decide']);
    if(emDue(t.id).length)items.push([`${pre}Buy players if you want, then roll Expensive Mistakes`,'#team-'+t.id,'Roll']);
    for(const m of d.allMs.filter(m=>!m.archived&&(m.home===t.id||m.away===t.id)&&canMatch(m)&&((m.status==='played'&&!(m.post&&m.post.done))||(m.status!=='played'&&mPhase(m)==='post'))).slice(-2))items.push([`${pre}Post-game sequence not done: ${mLabel(m)} v ${esc(tname(m.home===t.id?m.away:m.home))}`,'#post-'+m.id,'Do it']);
    for(const p of roster(t.id).filter(pActive)){const x=pst(p.id),free=pSppFree(p),nc=nextAdvCost(p);
      if(free<0)items.push([`${pre}${esc(p.name)} has spent more SPP than earned (${free})`,'#player-'+p.id,'Check']);
      else if(nc&&free>=nc)items.push([`<span class="adv-todo">${pre}<a class="adv-nm" href="#player-${esc(p.id)}">${esc(p.name)}</a><span class="adv-spp" title="Available Star Player Points">★ ${free} SPP</span></span>`,'#player-'+p.id,'Advance']);
      if(x.mng)items.push([`${pre}${esc(p.name)} misses the next game`,'#player-'+p.id,'See']);}
    if((t.inducements||[]).length)items.push([`${pre}Inducements are still listed: clear them after the game they were bought for`,'#team-'+t.id,'Open']);
    if(teamMoney(t).treasury<0&&lk)items.push([`${pre}The treasury is ${fmtK(teamMoney(t).treasury)}`,'#games-'+t.id,'Check']);
  }
  return items;
}
function todoCard(){
  const mine=sideTeams();if(!mine.length)return '';
  const items=todoItems(mine);
  return `<section class="card todo"><div class="row between"><h3>Available actions &amp; info</h3>${mine.length===1?`<a class="small" href="#team-${esc(mine[0].id)}">${esc(mine[0].name)} →</a>`:''}</div>
  ${items.length?`<ul>${items.slice(0,12).map(([h,href,b])=>`<li><span>${h}</span><a class="btn sm" href="${esc(href)}">${esc(b)}</a></li>`).join('')}</ul>${items.length>12?`<p class="tiny mute">…and ${items.length-12} more.</p>`:''}`:'<p class="small mute" style="margin:6px 0 0">All clear.</p>'}</section>`;
}
function todoSideCard(){
  const mine=sideTeams();if(!mine.length)return '';
  const items=todoItems(mine);
  return `<section class="sbox stodo" aria-label="Available actions &amp; info"><div class="sh"><h3>Available actions &amp; info</h3></div>
  ${items.length?`<ul>${items.slice(0,10).map(([h,href,b])=>`<li><span>${h}</span><a class="btn xs" href="${esc(href)}">${esc(b)}</a></li>`).join('')}</ul>${items.length>10?`<p class="tiny mute" style="margin:6px 0 0">…and ${items.length-10} more.</p>`:''}`:'<p class="small mute" style="margin:0">All clear.</p>'}</section>`;
}
function myUpcomingList(mine){
  const ids=new Set(mine.map(t=>t.id)),d=derive();
  return d.allMs.filter(m=>!m.archived&&m.status!=='played'&&(ids.has(m.home)||ids.has(m.away))).sort((a,b)=>((b.live&&b.live.on)?1:0)-((a.live&&a.live.on)?1:0)).slice(0,5);
}
function myUpcomingCard(){   // the signed-in coach's next games, next to the to-do list
  const mine=sideTeams();if(!mine.length)return '';
  const up=myUpcomingList(mine);
  const row=m=>{const live=m.live&&m.live.on,ph=mPhase(m),href=live?'#live-'+m.id:ph==='post'?'#post-'+m.id:canMatch(m)?'#pre-'+m.id:'#match-'+m.id,b=live?'Watch':ph==='post'?'Post-game':canMatch(m)?'Pre-game':'Open';
    return `<li><a class="upm" href="#match-${esc(m.id)}" title="Open the match page">${live?'<span class="livepill sm">Live</span> ':''}${crest(T(m.home),22)}<b>${esc(tname(m.home))}</b> v ${crest(T(m.away),22)}<b>${esc(tname(m.away))}</b><span class="small mute"> · ${mLabel(m)}${m.date?' · '+esc(fmtDate(m.date)):''}</span></a><a class="btn sm" href="${esc(href)}">${b}</a></li>`};
  return `<section class="card todo"><div class="row between"><h3>Your upcoming matches</h3><a class="small" href="#fixtures">All matches →</a></div>
  ${up.length?`<ul>${up.map(row).join('')}</ul>`:'<p class="small mute" style="margin:6px 0 0">No upcoming matches.</p>'}</section>`;
}
function upcomingSideCard(){
  const mine=sideTeams();if(!mine.length)return '';
  const up=myUpcomingList(mine);
  const row=m=>{const live=m.live&&m.live.on,ph=mPhase(m),href=live?'#live-'+m.id:ph==='post'?'#post-'+m.id:canMatch(m)?'#pre-'+m.id:'#match-'+m.id,b=live?'Watch':ph==='post'?'Post-game':canMatch(m)?'Pre-game':'Open';
    return `<li><a class="smtop" href="#match-${esc(m.id)}" title="${esc(tname(m.home))} v ${esc(tname(m.away))}"><span class="smvs">${live?'<span class="livepill sm">Live</span>':''}${crest(T(m.home),18)}<b>${tDisp(tname(m.home))}</b><span class="mute">v</span>${crest(T(m.away),18)}<b>${tDisp(tname(m.away))}</b></span></a><div class="smfoot"><span class="smmeta">${mLabel(m)}${m.date?' · '+esc(fmtDate(m.date)):''}</span><a class="btn xs" href="${esc(href)}">${b}</a></div></li>`};
  return `<section class="sbox smine" aria-label="Your upcoming matches"><div class="sh"><h3>Your upcoming matches</h3><a class="tiny" href="#fixtures">All →</a></div>
  ${up.length?`<ul>${up.map(row).join('')}</ul>`:'<p class="small mute" style="margin:0">No upcoming matches.</p>'}</section>`;
}
/* ---------- "My team" sidebar: own teams' roster, upcoming games and ready advancements ---------- */
const SHIELD='<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M10 2 3.5 4.2v5.3c0 4 2.8 6.9 6.5 8.5 3.7-1.6 6.5-4.5 6.5-8.5V4.2z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>';
const sideTeams=()=>S.me.id?myTeams().filter(t=>!t.retired).sort((a,b)=>String(a.name).localeCompare(String(b.name))):[];
const sideLists=()=>S.me.id?[...S.data.lists.values()].filter(L=>L.ownerId===S.me.id).sort((a,b)=>num(b.updatedAt)-num(a.updatedAt)):[];
const sideLabel=()=>{const n=sideTeams().length;return n?'My team'+(n>1?'s':''):'My team lists'};
const sideFold=()=>{try{return JSON.parse(localStorage.getItem('tbb-side-fold')||'{}')||{}}catch{return {}}};
const setSideFold=(k,on)=>{const m=sideFold();m[k]=!!on;try{localStorage.setItem('tbb-side-fold',JSON.stringify(m))}catch{}};
const SCHEV='<svg class="schev" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>';
function renderSide(){
  const el=$('#side');if(!el)return;
  const ok=S.db&&S.ready.size>=COLS.length,mine=ok?sideTeams():[],lists=ok?listGroups(sideLists()):[];
  if(!mine.length&&!lists.length){el.hidden=true;el.innerHTML='';sideOpen(false);return}
  el.hidden=false;
  const sf=sideFold(),fTeams=!!sf.teams,fLists=!!sf.lists;
  const r=route(),wideHome=r.v==='home'&&calWideMQ.matches&&!homeEdit,hide=wideHome?homePrefs().hide:[];
  const showMineRight=wideHome&&mine.length&&!hide.includes('mine');
  const showTodoLeft=wideHome&&mine.length&&!hide.includes('todo');
  const ids=new Set(mine.map(t=>t.id)),h=location.hash||'#home',cur=x=>h===x?' aria-current="page"':'';
  const up=derive().allMs.filter(m=>!m.archived&&m.status!=='played'&&(ids.has(m.home)||ids.has(m.away))).sort((a,b)=>((b.live&&b.live.on)?1:0)-((a.live&&a.live.on)?1:0)).slice(0,6);
  const advs=mine.flatMap(t=>roster(t.id).filter(pActive).map(p=>({t,p,free:pSppFree(p),nc:nextAdvCost(p)})).filter(x=>x.nc&&x.free>=x.nc));
  const team=t=>{const bg=teamBannerBg(t);return `<div class="sec" style="margin-top:12px"><a class="steam${bg?' has-bpic':''}" style="--pri:${col(t.c1,'#555555')};--sec:${col(t.c2,'#ffffff')}" href="#team-${esc(t.id)}">${bg||teamBannerWm(t)}${crest(t,36)}<div><b>${esc(t.name)}</b><span>${esc(t.race||'')}</span></div></a>
    <div class="slinks"><a href="#roster-${esc(t.id)}"${cur('#roster-'+t.id)}>Roster</a><a href="#games-${esc(t.id)}"${cur('#games-'+t.id)}>Games</a><a href="#team-${esc(t.id)}"${cur('#team-'+t.id)}>Overview</a><a href="#teamblock-${esc(t.id)}"${cur('#teamblock-'+t.id)}>Stat block</a></div></div>`};
  const list=G=>{const L=G[0],r=checkList(L),t=TEAMS[L.race];
    return `<div class="sec" style="margin-top:12px"><a class="steam" style="--pri:${listCols(L)[0]};--sec:${listCols(L)[1]}" href="#list-${esc(L.id)}">${raceWatermark(L.race)}${raceEmblem(L.race,36,t?t.n:'')}<div><b>${esc(L.name||'Untitled list')}</b><span>${G.length>1?esc(vLabel(L))+' · ':''}${esc(RULESETS[L.rules]?.short||'')}${G.length>1?` · ${G.length} variants`:''}${r.ok?'':' · <i class="bad">not legal yet</i>'}</span></div></a>
    <div class="slinks"><a href="#block-${esc(L.id)}"${cur('#block-'+L.id)}>Stat block</a><a href="#list-${esc(L.id)}"${cur('#list-'+L.id)}>${canList(L)?'Edit':'Open'}</a></div></div>`};
  const X='<button type="button" class="btn sm sx" id="sideX" aria-label="Close">✕</button>';
  const game=m=>{const home=ids.has(m.home),opp=home?m.away:m.home,ours=home?m.home:m.away,live=m.live&&m.live.on;
    return `<a class="smatch" href="#match-${esc(m.id)}"${cur('#match-'+m.id)} title="${esc(tname(m.home))} v ${esc(tname(m.away))}"><span class="vs">${live?'<span class="livepill sm">Live</span>':''}${crest(T(opp),22)}<span>${home?'v':'@'} ${tDisp(tname(opp))}</span></span><span class="meta">${mine.length>1?tDisp(tname(ours))+' · ':''}${mLabel(m)}${m.date?' · '+esc(fmtDate(m.date)):''}</span></a>`};
  const advRow=x=>`<li><span class="adv-todo">${mine.length>1?crest(x.t,16):''}<a class="adv-nm" href="#player-${esc(x.p.id)}">${esc(x.p.name)}</a><span class="adv-spp" title="Available Star Player Points">★ ${x.free} SPP</span></span><a class="btn xs" href="#player-${esc(x.p.id)}">Advance</a></li>`;
  el.innerHTML=(mine.length?`<section class="sbox${fTeams?' folded':''}" data-skey="teams" aria-label="My team${mine.length>1?'s':''}"><div class="sh"><button type="button" class="sfold" data-sfold="teams" aria-expanded="${!fTeams}"><h3>My team${mine.length>1?'s':''}</h3><span class="sfold-cnt">${mine.length}</span>${SCHEV}</button>${X}</div><div class="sbody"${fTeams?' hidden':''}>${mine.map(team).join('')}
  ${showMineRight?'':`<h4>Upcoming games</h4>${up.length?up.map(game).join(''):'<p class="mute small" style="margin:0">No games scheduled.</p>'}`}
  ${!showTodoLeft&&advs.length?`<h4>Advancements</h4><ul class="sadvs">${advs.slice(0,8).map(advRow).join('')}</ul>${advs.length>8?`<p class="tiny mute" style="margin:6px 0 0">…and ${advs.length-8} more.</p>`:''}`:''}</div></section>`:'')
  +(lists.length?`<section class="sbox${fLists?' folded':''}" data-skey="lists" aria-label="My team lists"><div class="sh"><button type="button" class="sfold" data-sfold="lists" aria-expanded="${!fLists}"><h3>My team lists</h3><span class="sfold-cnt">${lists.length}</span>${SCHEV}</button>${mine.length?'':X}</div><div class="sbody"${fLists?' hidden':''}>${lists.slice(0,6).map(list).join('')}
  <a class="smore" href="#lists">${lists.length>6?`All ${lists.length} team lists`:'All team lists'} →</a></div></section>`:'')
  +(showTodoLeft?todoSideCard():'');
}
function sideOpen(on){
  const el=$('#side'),bk=$('#sideBack');if(!el)return;
  el.classList.toggle('open',!!on);if(bk)bk.classList.toggle('open',!!on);
  const b=$('#myBtn');if(b)b.setAttribute('aria-expanded',on?'true':'false');
  if(on){fitTeamNames(el);(el.querySelector('.sbox:not(.folded) a,.sfold,a'))?.focus({preventScroll:true})}
}
document.addEventListener('click',e=>{
  const sf=e.target.closest('#side .sfold');
  if(sf){
    const k=sf.dataset.sfold,box=sf.closest('.sbox'),body=box?.querySelector('.sbody');
    if(box&&body){const next=!box.classList.contains('folded');box.classList.toggle('folded',next);body.hidden=next;sf.setAttribute('aria-expanded',next?'false':'true');setSideFold(k,next);if(!next)fitTeamNames(box)}
    return;
  }
  if(e.target.closest('#myBtn')){sideOpen(!$('#side').classList.contains('open'));return}
  if(e.target.closest('#sideX')||e.target.id==='sideBack'){sideOpen(false);$('#myBtn')?.focus();return}
  if(e.target.closest('#side a'))sideOpen(false);
});
window.addEventListener('hashchange',()=>sideOpen(false));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#side')?.classList.contains('open')){sideOpen(false);$('#myBtn')?.focus()}});

/* ---------- Mobile bottom bar, More sheet, sheet swipe gestures & smooth visual motion ---------- */
const MORE_TABS=[
  ['teams','Teams','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3 5 6v6c0 4.5 3 7.8 7 9 4-1.2 7-4.5 7-9V6l-7-3Z"/></svg>'],
  ['playoffs','Playoffs','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h5v4H4M4 14h5v4H4M9 8h4v8H9M13 12h7"/></svg>'],
  ['stats','Statistics','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h16M7 16v-5M12 16V7M17 16v-8"/></svg>'],
  ['lists','Team lists','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5h10M9 12h10M9 19h10M4.5 5h.01M4.5 12h.01M4.5 19h.01"/></svg>'],
  ['rules','Rules','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5v-16Z"/><path d="M8 7h8M8 11h6"/></svg>'],
  ['training','Training','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1" fill="currentColor"/></svg>'],
  ['members','Coaches','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M3 19c.6-3.2 3-4.8 6-4.8s5.4 1.6 6 4.8"/><circle cx="17" cy="9.5" r="2.3"/><path d="M16.8 14.3c2.1.3 3.7 1.6 4.2 4.7"/></svg>'],
  ['league','League','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.2a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.2a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.2a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9c.2.7.8 1.1 1.5 1.1H21a2 2 0 1 1 0 4h-.2c-.7 0-1.3.4-1.4.9Z"/></svg>']
];
function bnavHiTo(el,snap){
  const nav=$('#bnav'),hi=nav?.querySelector('.bnav-hi');if(!nav||!hi)return;
  if(!el||!nav.offsetWidth){hi.classList.remove('on');return}
  const fresh=snap||!hi.classList.contains('on');if(fresh)hi.classList.add('snap');
  hi.style.width=el.offsetWidth+'px';hi.style.transform=`translateX(${el.offsetLeft}px)`;
  if(fresh){void hi.offsetWidth;hi.classList.remove('snap')}
  hi.classList.add('on');
}
function renderBnav(tab,r,nLive,pend){
  const nav=$('#bnav'),sh=$('#moreSheet');if(!nav||!sh)return;
  const ready=S.db&&S.ready.size>=COLS.length;
  const mine=S.me.id&&ready?sideTeams():[];
  const singleMine=mine.length===1?mine[0]:null;
  const bt=$('#bnTeam'),bl=$('#bnTeamLbl');
  if(bt&&bl){
    bt.setAttribute('href',singleMine?'#team-'+singleMine.id:'#teams');
    bl.textContent=singleMine?'My team':'Teams';
  }
  const lv=nav.querySelector('.bnlive');if(lv)lv.hidden=!nLive;
  const bc=nav.querySelector('.bncnt');if(bc){bc.textContent=pend?String(pend):'';bc.hidden=!pend}
  const onMyTeam=singleMine&&['team','roster','games'].includes(r.v)&&r.id===singleMine.id;
  const onTeamTab=!singleMine&&tab==='teams';
  const primary=tab==='home'?'home':tab==='fixtures'?'fixtures':tab==='standings'?'standings':(onMyTeam||onTeamTab)?'teams':'more';
  let activeEl=null;
  for(const el of nav.querySelectorAll('a,button')){
    const isAct=el.dataset.bn===primary;
    if(el.tagName==='A'){if(isAct)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current')}
    else el.classList.toggle('on',isAct||sh.classList.contains('open'));
    if(isAct)activeEl=el;
  }
  bnavHiTo(sh.classList.contains('open')?$('#bnMore'):activeEl);
  let profHtml='';
  if(ready){
    if(!S.me.id){
      if(SA)profHtml=`<button type="button" class="more-prof" data-act="authIn"><span class="av">→</span><span class="more-prof-txt"><span class="more-prof-nm">Sign in</span><span class="more-prof-sub">Sign in to manage your teams and matches</span></span><span class="more-prof-chev" aria-hidden="true">›</span></button>`;
    }else{
      const mem=memberOf(S.me.id),rl=myRole();
      if(!mem&&!S.me.owner){
        profHtml=SA?`<a class="more-prof" href="#profile"${r.v==='profile'?' aria-current="page"':''}><span class="av">?</span><span class="more-prof-txt"><span class="more-prof-nm">My account</span><span class="more-prof-sub">Set up your coach profile</span></span><span class="more-prof-chev" aria-hidden="true">›</span></a>`
          :`<button type="button" class="more-prof" data-act="signUp"><span class="av">+</span><span class="more-prof-txt"><span class="more-prof-nm">Sign up</span><span class="more-prof-sub">Join the league as a coach</span></span><span class="more-prof-chev" aria-hidden="true">›</span></button>`;
      }else{
        const nm=mem?.name||'Commissioner';
        const badge=rl==='admin'?'<span class="pill grn">Admin</span>':rl==='coach'?'<span class="pill">Coach</span>':rl==='pending'?'<span class="pill gold">Pending</span>':'<span class="pill red">View only</span>';
        profHtml=`<a class="more-prof" href="#profile"${r.v==='profile'?' aria-current="page"':''}><span class="av">${esc(initials(nm))}</span><span class="more-prof-txt"><span class="more-prof-nm"><span>${esc(nm)}</span>${badge}</span><span class="more-prof-sub">Your profile &amp; appearance</span></span><span class="more-prof-chev" aria-hidden="true">›</span></a>`;
      }
    }
  }
  const hasSide=ready&&(mine.length||sideLists().length);
  const seasLbl=derive().view||cfg().season||'Season 1',isPast=!!derive().view;
  const qRefIco='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="12" cy="12" rx="9" ry="5.6" transform="rotate(-32 12 12)"/><path d="m9.4 13.6 5.2-3.2M10.1 10.6l1.8 2.9M12.2 9.3l1.8 2.9M5.2 15.8l-1.5 1.1M18.8 8.2l1.5-1.1"/></svg>';
  const oddsIco='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="3.2"/><circle cx="8.5" cy="8.5" r="1.25" fill="currentColor" stroke="none"/><circle cx="15.5" cy="8.5" r="1.25" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.25" fill="currentColor" stroke="none"/><circle cx="8.5" cy="15.5" r="1.25" fill="currentColor" stroke="none"/><circle cx="15.5" cy="15.5" r="1.25" fill="currentColor" stroke="none"/></svg>';
  const srchIco='<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5"/><path d="m13 13 4.5 4.5"/></svg>';
  const seasIco='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M8 3v4M16 3v4M3.5 10h17"/></svg>';
  const items=singleMine?MORE_TABS:MORE_TABS.filter(x=>x[0]!=='teams');
  sh.innerHTML=`<div class="more-sh-h"><h3>More</h3><div class="more-sh-acts">${hasSide?`<button type="button" class="btn sm" id="moreSideBtn">${SHIELD}<span>${sideLabel()}</span></button>`:''}<button type="button" class="btn sm" id="moreX" aria-label="Close">✕</button></div></div>
  <div class="more-body">${profHtml}
  <div class="more-sec-lbl">Tools</div>
  <div class="more-tools">
    <button type="button" data-act="passChart">${qRefIco}<span>Quick reference</span></button>
    <button type="button" data-act="oddsCalc">${oddsIco}<span>Odds calculator</span></button>
    <button type="button" data-act="search">${srchIco}<span>Search</span></button>
    <button type="button" id="moreSeasBtn" class="${isPast?'past':''}" aria-haspopup="menu" aria-expanded="false" aria-controls="seasMenu">${seasIco}<span>${esc(seasLbl)} ▾</span></button>
  </div>
  <div class="more-sec-lbl">Sections</div>
  <div class="more-grid">${items.map(([k,lbl,ico])=>`<a href="#${k}"${tab===k&&!onMyTeam&&!(k==='members'&&r.v==='profile')?' aria-current="page"':''}>${ico}<span>${lbl}</span>${k==='members'&&pend?`<span class="tcount">${pend}</span>`:''}</a>`).join('')}</div></div>`;
}
function moreOpen(on){
  const sh=$('#moreSheet'),bk=$('#moreBack'),btn=$('#bnMore');if(!sh||!bk)return;
  if(!on)seasMenu(false);
  sh.style.transform='';sh.classList.remove('dragging-sheet');
  sh.classList.toggle('open',!!on);bk.classList.toggle('open',!!on);
  if(btn){btn.setAttribute('aria-expanded',on?'true':'false');btn.classList.toggle('on',!!on||!$('#bnav a[aria-current=page]'))}
  bnavHiTo(on?btn:($('#bnav a[aria-current=page]')||btn));
}
document.addEventListener('click',e=>{
  if(e.target.closest('#bnMore')){moreOpen(!$('#moreSheet')?.classList.contains('open'));return}
  if(e.target.closest('#moreX')||e.target.id==='moreBack'){moreOpen(false);return}
  if(e.target.closest('#moreSideBtn')){moreOpen(false);sideOpen(true);return}
  if(e.target.closest('#moreSheet a,#moreSheet [data-act]'))moreOpen(false);
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#moreSheet')?.classList.contains('open')){moreOpen(false);$('#bnMore')?.focus()}});
window.addEventListener('resize',()=>{const cur=$('#moreSheet')?.classList.contains('open')?$('#bnMore'):($('#bnav a[aria-current=page]')||$('#bnMore.on'));bnavHiTo(cur,true);syncSegPills(true);syncScrollFades();fitTeamNames()});
document.fonts?.ready?.then(()=>fitTeamNames());

/* Swipe-down to dismiss mobile bottom sheets (dialog#dlg & #moreSheet) */
function wireSheetSwipe(sheetEl,handleSel,onClose){
  let sy=0,dy=0,drag=false;
  sheetEl.addEventListener('touchstart',e=>{
    if(innerWidth>720||e.touches.length!==1)return;
    if(!e.target.closest(handleSel)||e.target.closest('button,a,input,select'))return;
    sy=e.touches[0].clientY;dy=0;drag=true;sheetEl.classList.add('dragging-sheet');
  },{passive:true});
  sheetEl.addEventListener('touchmove',e=>{
    if(!drag)return;
    dy=Math.max(0,e.touches[0].clientY-sy);
    if(dy>4)sheetEl.style.transform=`translateY(${dy}px)`;
  },{passive:true});
  const end=()=>{
    if(!drag)return;drag=false;sheetEl.classList.remove('dragging-sheet');
    if(dy>80){sheetEl.style.transform='';onClose()}
    else sheetEl.style.transform='';
    dy=0;
  };
  sheetEl.addEventListener('touchend',end,{passive:true});
  sheetEl.addEventListener('touchcancel',end,{passive:true});
}
wireSheetSwipe(dlg,'.dh',closeDlg);
{const ms=$('#moreSheet');if(ms)wireSheetSwipe(ms,'.more-sh-h',()=>moreOpen(false))}

/* Sliding highlight pills for segmented controls (.ttabs, .seg, .lv-mtabs, .lvdraw-tabs) */
const segMem=new Map();
function syncSegPills(snap){
  const app=$('#app');if(!app)return;
  const els=app.querySelectorAll('.ttabs,.seg,.lv-mtabs,.lv-switch,.lvdraw-tabs');
  els.forEach((box,idx)=>{
    const act=box.querySelector('[aria-current=page],[aria-pressed=true],[aria-selected=true]');
    if(!act||!box.offsetWidth)return;
    box.classList.add('has-seghi');
    let hi=box.querySelector(':scope > .seghi');
    if(!hi){hi=document.createElement('i');hi.className='seghi';hi.setAttribute('aria-hidden','true');box.prepend(hi)}
    const key=(box.getAttribute('aria-label')||box.className.replace(/\bhas-seghi\b/g,'').trim())+':'+idx;
    const prev=segMem.get(key),cur={l:act.offsetLeft,t:act.offsetTop,w:act.offsetWidth,h:act.offsetHeight};
    const moved=!snap&&prev&&!calmMotion()&&(Math.abs(prev.l-cur.l)>1||Math.abs(prev.t-cur.t)>1||Math.abs(prev.w-cur.w)>1);
    if(moved){
      hi.classList.add('snap','on');
      hi.style.width=prev.w+'px';hi.style.height=prev.h+'px';hi.style.transform=`translate(${prev.l}px,${prev.t}px)`;
      void hi.offsetWidth;
      hi.classList.remove('snap');
    }else{
      hi.classList.add('snap');
    }
    hi.style.width=cur.w+'px';hi.style.height=cur.h+'px';hi.style.transform=`translate(${cur.l}px,${cur.t}px)`;
    if(!moved){void hi.offsetWidth;hi.classList.remove('snap')}
    hi.classList.add('on');
    segMem.set(key,cur);
  });
}

/* Scrollable table subtle edge fade indicators */
function syncScrollBox(el){
  if(!el)return;
  const max=el.scrollWidth-el.clientWidth;
  el.dataset.scL=max>4&&el.scrollLeft>4?'1':'0';
  el.dataset.scR=max>4&&el.scrollLeft<max-4?'1':'0';
}
function syncScrollFades(){
  for(const el of document.querySelectorAll('#app .scroll')){
    syncScrollBox(el);
    if(!el._scWired){el._scWired=true;el.addEventListener('scroll',()=>syncScrollBox(el),{passive:true})}
  }
}

/* Smooth progress bar interpolation, counter ticks, dice/TD/turnover/MVP moments & navigation stagger */
let pendingToFlash=false;
function motionKey(el,i){return el.id||el.dataset.mnum||(el.dataset.sc?'sc-'+el.dataset.sc:'')||(el.closest('.rolled')?.id?'rl-'+el.closest('.rolled').id:'')||'n'+i}
function snapMotionBefore(app){
  if(calmMotion())return null;
  const bars=[...app.querySelectorAll('.bar i,.pt-bar i')].map(b=>b.style.width||'');
  const nums=new Map();
  app.querySelectorAll('[data-mnum],.lpick-val,.lv-hud .rrnum b,.big.live .dsc,.rolled>b').forEach((el,i)=>nums.set(motionKey(el,i),el.textContent.trim()));
  const mvps=new Set([...app.querySelectorAll('[data-mvp-box]')].map(el=>el.dataset.mvpBox));
  const hblks=new Map();
  app.querySelectorAll('#hList > .hblk[data-k]').forEach(el=>hblks.set(el.dataset.k,el.getBoundingClientRect()));
  return {bars,nums,mvps,hblks};
}
function applyMotionAfter(app,same,hadLast,snap){
  syncSegPills();syncScrollFades();
  if(calmMotion()){pendingToFlash=false;return}
  if(same&&snap){
    if(snap.hblks&&snap.hblks.size){
      app.querySelectorAll('#hList > .hblk[data-k]').forEach(el=>{
        const old=snap.hblks.get(el.dataset.k);if(!old)return;
        const cur=el.getBoundingClientRect(),dx=old.left-cur.left,dy=old.top-cur.top;
        if(Math.abs(dx)<1&&Math.abs(dy)<1)return;
        el.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:'none'}],{duration:220,easing:'cubic-bezier(.22,1,.36,1)'});
      });
    }
    const bars=[...app.querySelectorAll('.bar i,.pt-bar i')];
    bars.forEach((b,i)=>{
      const oldW=snap.bars[i],newW=b.style.width||'';
      if(oldW&&newW&&oldW!==newW){b.classList.add('snap');b.style.width=oldW;void b.offsetWidth;b.classList.remove('snap');b.style.width=newW}
    });
    let tdScored=false;
    app.querySelectorAll('[data-mnum],.lpick-val,.lv-hud .rrnum b,.big.live .dsc,.rolled>b').forEach((el,i)=>{
      const k=motionKey(el,i),prev=snap.nums.get(k),cur=el.textContent.trim();
      if(el.matches('.rolled>b')){if(prev===undefined||prev!==cur)el.classList.add('dice-pop');return}
      if(prev===undefined||prev===cur)return;
      if(el.matches('.big.live .dsc')&&int0(cur)>int0(prev)){el.classList.add('td-boom');tdScored=true}
      else el.classList.add('num-pop');
    });
    if(tdScored)app.querySelector('.big.live')?.classList.add('td-boom');
    app.querySelectorAll('[data-mvp-box]').forEach(el=>{if(!snap.mvps.has(el.dataset.mvpBox))el.classList.add('mvp-pop')});
    if(pendingToFlash){pendingToFlash=false;app.querySelector('.big.live')?.classList.add('to-flash');app.querySelector('.lv:not(.m-hide)')?.classList.add('to-flash')}
  }else if(!same&&hadLast){
    pendingToFlash=false;
    const cards=[...app.querySelectorAll(':scope>.card,:scope>.big,:scope>.hero>.tile,:scope>.grid>.card,:scope>.sec>.card,:scope>.sec>.round,:scope>.sec>.grid>.card,:scope>.ngrid>.ncard,:scope>.lgrid>.lcard')].filter(el=>el.offsetWidth>0).slice(0,6);
    cards.forEach((el,i)=>{el.style.setProperty('--stagger',(i*16)+'ms');el.classList.add('stagger-in')});
  }else{pendingToFlash=false}
}

/* Mobile Live Match: horizontal swipe left/right to switch Home / Away team panels */
{
  let sx=0,sy=0,ok=false;
  const app=$('#app');
  app?.addEventListener('touchstart',e=>{
    if(document.documentElement.dataset.flow!=='live'||innerWidth>820||e.touches.length!==1){ok=false;return}
    if(e.target.closest('.scroll,#lvDrawer,input,select,textarea')){ok=false;return}
    sx=e.touches[0].clientX;sy=e.touches[0].clientY;ok=true;
  },{passive:true});
  app?.addEventListener('touchend',e=>{
    if(!ok||!e.changedTouches.length)return;ok=false;
    const dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;
    if(Math.abs(dx)<56||Math.abs(dx)<Math.abs(dy)*1.5)return;
    const r=route();if(!isLiveRoute(r))return;
    const m=MA(r.id);if(!m||!isAnyLive(r.id)||!canAnyMatch(m)||m.live?.active)return;
    const u=liveUi[r.id]||(liveUi[r.id]={});
    const canS=s=>isLfx(m)?(!!S.me.id&&mSide(m,s).L?.ownerId===S.me.id):canTeam(tidOf(m,s));
    const cur=u.mSide||m.live?.active||(!canS('h')&&canS('a')?'a':'h');
    const next=dx<0?'a':'h';
    if(next!==cur){u.mSide=next;u.slideDir=dx<0?'l':'r';schedule()}
  },{passive:true});
}
function renderWho(){
  const el=$('#who');if(!el)return;
  if(!S.db||S.ready.size<COLS.length){el.innerHTML='';return}
  if(!S.me.id){el.innerHTML=SA?'<button class="btn sm pri" data-act="authIn">Sign in</button>':'';return}
  const m=memberOf(S.me.id),r=myRole();
  if(!m&&!S.me.owner){el.innerHTML=SA?'<a class="btn sm pri" href="#profile" title="Set up your coach, or manage your account">My account</a>':'<button class="btn sm pri" data-act="signUp">Sign up</button>';return}
  const nm=m?.name||'Commissioner';
  el.innerHTML=(sideTeams().length||sideLists().length?`<button type="button" class="btn sm mybtn" id="myBtn" title="${sideLabel()}${sideTeams().length&&sideLists().length?' and team lists':''}" aria-label="${sideLabel()}" aria-controls="side" aria-expanded="${$('#side')?.classList.contains('open')?'true':'false'}">${SHIELD}<span class="nm">${sideLabel()}</span></button>`:'')+`<a class="chip" href="#profile" title="${esc(nm)}${r==='admin'?' (admin)':''}: your profile"><span class="av">${esc(initials(nm))}</span><span class="nm">${esc(nm)}</span>${r==='admin'?'<span class="pill grn">Admin</span>':r==='coach'?'':r==='pending'?'<span class="pill gold">Pending</span>':'<span class="pill red">View only</span>'}</a>`;
}
function roleNote(){
  if(!S.db||S.ro)return '';const r=myRole(),cls=route().v==='home'?'note small slim':'note small';
  if(!S.me.id)return SA&&route().v==='home'?`<div class="${cls}"><span>Coaches: <a href="#" data-act="authIn">sign in</a> to manage your team and enter results. Everyone else can just browse.</span></div>`:'';
  if(S.me.owner&&!memberOf(S.me.id))return `<div class="${cls}"${route().v==='home'?'':' style="margin-bottom:16px"'}><span>You're the commissioner. <a href="#" data-act="signUp">Set the name coaches will see</a>, then ${SA?"send your coaches this site's address":'share this page with your coaches'} so they can sign up.</span></div>`;
  if(r==='none')return `<div class="${cls}"${route().v==='home'?'':' style="margin-bottom:16px"'}><span>You're viewing the league. <a href="#" data-act="signUp">Sign up as a coach</a> to manage your team and enter results.</span></div>`;
  if(r==='pending')return `<div class="${cls}"${route().v==='home'?'':' style="margin-bottom:16px"'}><span>Your sign-up is waiting for approval. You can look around in the meantime.</span></div>`;
  if(r==='removed')return `<div class="${cls} warn"${route().v==='home'?'':' style="margin-bottom:16px"'}><span>You can view the league, but your access to change it hasn't been approved.</span></div>`;
  return '';
}
/* staff & inducements on the team page */
const STAFF={rerolls:{n:'Team re-rolls',max:8},assistants:{n:'Assistant coaches',max:6},cheerleaders:{n:'Cheerleaders',max:6},fans:{n:'Dedicated fans',max:7,min:1},apothecary:{n:'Apothecary',max:1}};
const minFansOf=t=>!teamLocked(t)?Math.max(1,int0(t?.baseFans)||1):1;
const fansLockedRedraft=t=>!teamLocked(t)&&(t?.baseFans!=null||num(t?.redraftCap)>0);
function staffPrice(t,k){const c=cfg();return k==='rerolls'?num(t.rerollCost)*(teamLocked(t)?2:1):k==='assistants'?c.staff.asst:k==='cheerleaders'?c.staff.cheer:k==='apothecary'?c.staff.apo:k==='fans'?DF_COST:0}
function staffCard(t){
  const ed=canTeam(t.id),lk=teamLocked(t),v=k=>k==='apothecary'?(t.apothecary?1:0):k==='fans'?(int0(t.fans)||1):int0(t[k]),RT=TEAMS[t.raceKey];
  const apo=v('apothecary'),apoOk=!(RT&&!RT.apo);
  const apoRow=`<div class="stp"><div><b>Apothecary</b><div class="tiny mute">${apoOk?`${fmtK(staffPrice(t,'apothecary'))}, paid from the treasury when hired${lk?'':'; given back in full if removed before the league starts'}`:'Not available to this team'}</div></div><div class="ctl">${ed&&apoOk?`<button class="switch" role="switch" aria-checked="${apo?'true':'false'}" data-act="apoToggle" data-id="${esc(t.id)}" aria-label="Apothecary"><i></i></button>`:''}<span class="val">${apo?'Yes':'No'}</span></div></div>`;
  const row=(k,sub)=>{const admFans=k==='fans'&&adminUI()&&(lk||fansLockedRedraft(t)),mn=admFans?(STAFF.fans.min||1):k==='fans'?minFansOf(t):(STAFF[k].min||0),mx=admFans?STAFF.fans.max:!lk&&k==='fans'?Math.max(3,mn):STAFF[k].max;return `<div class="stp"><div><b>${STAFF[k].n}</b><div class="tiny mute">${sub}</div></div><div class="ctl">${ed?`<button class="btn sm" data-act="staff" data-id="${esc(t.id)}" data-k="${k}" data-d="-1" aria-label="Fewer ${STAFF[k].n}"${v(k)<=mn||(k==='rerolls'&&lk&&!adminUI())?' disabled':''}>−</button>`:''}<span class="val">${k==='apothecary'?(v(k)?'Yes':'No'):v(k)}</span>${ed?`<button class="btn sm" data-act="staff" data-id="${esc(t.id)}" data-k="${k}" data-d="1" aria-label="More ${STAFF[k].n}"${v(k)>=mx||(k==='apothecary'&&RT&&!RT.apo)?' disabled':''}>+</button>`:''}</div></div>`};
  const fansHtml=lk
    ?(adminUI()?row('fans','Changes in the post-game; commissioner can correct it here'):`<div class="stp"><div><b>Dedicated fans</b><div class="tiny mute">Changes in the post-game</div></div><div class="ctl"><span class="val">${v('fans')}</span></div></div>`)
    :fansLockedRedraft(t)
      ?(adminUI()?row('fans','Kept from last season; commissioner can adjust if needed'):`<div class="stp"><div><b>Dedicated fans</b><div class="tiny mute">Kept from last season</div></div><div class="ctl"><span class="val">${v('fans')}</span></div></div>`)
      :row('fans',`${fmtK(DF_COST)} each while building the team, up to 3 (1 is free)`);
  return `<section class="card"><h3 style="margin-bottom:4px">${hico('reroll','Re-rolls &amp; sideline staff')}</h3>
  ${row('rerolls',`${fmtK(staffPrice(t,'rerolls'))} to buy now · ${fmtK(t.rerollCost)} each on team value`)}${row('assistants',`${fmtK(cfg().staff.asst)} each`)}${row('cheerleaders',`${fmtK(cfg().staff.cheer)} each`)}${fansHtml}${apoRow}
  <p class="tiny mute" style="margin:8px 0 0">${ed?`Buying takes the price from the treasury straight away. ${started()?'The league has started: re-rolls cost double, and removing staff gives nothing back.':lk?'This team is locked in: re-rolls cost double, and removing staff gives nothing back.':'Until the league starts, re-rolls cost their normal price and removing anything newly bought gives back what was paid.'}`:''}</p></section>`;
}
function indCard(t){
  const ed=canTeam(t.id),L=t.inducements||[],tot=L.reduce((a,x)=>a+num(x.cost)*(int0(x.qty)||1),0);
  const nx=derive().allMs.find(m=>!m.archived&&m.status!=='played'&&(m.home===t.id||m.away===t.id));
  const oppId=nx?(nx.home===t.id?nx.away:nx.home):null,opp=oppId?T(oppId):null,RT=TEAMS[t.raceKey];
  let nxBox='';
  if(nx&&opp){
    const myCtv=teamMoney(t).ctv,oppCtv=teamMoney(opp).ctv,diff=oppCtv-myCtv;
    const petty=diff>0?`<span class="ind-petty good">You get +${fmtK(diff)} petty cash</span>`:diff<0?`<span class="ind-petty">Opponent +${fmtK(-diff)} petty cash</span>`:`<span class="ind-petty">Even CTV</span>`;
    nxBox=`<div class="ind-next"><a class="ind-next-opp" href="#match-${esc(nx.id)}">${crest(opp,26)}<span>Next: vs ${esc(opp.name)}<span class="tiny mute" style="display:block;font-weight:500">CTV ${fmtK(myCtv)} vs ${fmtK(oppCtv)}${nx.date?' · '+esc(fmtDate(nx.date)):''}</span></span></a>${petty}</div>`;
  }
  const rulesBox=RT?`<div class="ind-rules"><span><b>League:</b> ${esc(RT.leagues)}</span>${RT.rules?`<span><b>Special rules:</b> ${esc(RT.rules)}</span>`:''}<span><b>Apothecary:</b> ${RT.apo?'Allowed':'Not allowed'}</span></div>`:'';
  return `<section class="card"><div class="row between"><h3>${hico('potion','Inducements for the next game')}</h3>${ed&&nx&&canMatch(nx)&&mPhase(nx)==='pre'?`<a class="btn sm" href="#pre-${esc(nx.id)}">Buy in the pre-game</a>`:''}</div>
  ${nxBox}
  ${L.length?'':`<p class="small mute" style="margin:8px 0 0">Inducements are bought in the pre-game of a match, where the favourite and underdog money is worked out.${nx&&!opp?` Next game: ${esc(tname(oppId))}.`:''}</p>`}
  ${L.length?`<table style="margin-top:8px"><tbody>${L.map(x=>`<tr><td>${int0(x.qty)>1?int0(x.qty)+' × ':''}${esc(x.name)}</td><td class="n">${fmtK(num(x.cost)*(int0(x.qty)||1))}</td><td style="width:44px">${ed&&adminUI()?`<button class="btn sm" data-act="delInd" data-id="${esc(t.id)}" data-i="${esc(x.id)}" aria-label="Remove ${esc(x.name)}">✕</button>`:''}</td></tr>`).join('')}<tr><td><b>Total</b></td><td class="n"><b>${fmtK(tot)}</b></td><td></td></tr></tbody></table>${ed?`<p style="margin:10px 0 0"><button class="btn sm" data-act="clearInd" data-id="${esc(t.id)}">Clear after the game</button></p>`:''}`:'<p class="mute small" style="margin:8px 0 0">None bought.</p>'}
  <p class="tiny mute" style="margin:8px 0 0">Inducements last for one game.${adminUI()?" Removing one doesn't refund the treasury.":''}</p>${rulesBox}</section>`;
}
async function saveTeam(t,patch,ledger){
  const cur=T(t.id)||t,o={...strip(cur),...patch,updatedAt:Date.now()};
  if('preBuf' in patch&&!patch.preBuf)delete o.preBuf;
  if('ledgerSince' in patch&&!patch.ledgerSince)delete o.ledgerSince;
  await put('teams',t.id,o);
  S.data.teams.set(t.id,{...o,id:t.id});ver++;   // local copy, so a quick second click sees the new numbers
  let lid=null;if(ledger&&num(ledger.amount)){lid=uid();const e={teamId:t.id,amount:num(ledger.amount),note:ledger.note,date:today(),at:Date.now()};await put('ledger',lid,e);S.data.ledger.set(lid,{...e,id:lid});ver++}
  schedule();return lid;
}
/* Re-rolls and sideline staff: buying takes the price from the treasury and removing gives back what was paid.
   staffPaid keeps what was paid for each item (newest last); items from before this was recorded refund at the base price (unless carryOver cleared staffPaid). */
const staffBusy=new Set();
const staffNoun=k=>({rerolls:'team re-roll',assistants:'assistant coach',cheerleaders:'cheerleader',apothecary:'apothecary',fans:'dedicated fan'})[k],aN=k=>(/^[aeiou]/.test(staffNoun(k))?'an ':'a ')+staffNoun(k);
const paidList=(t,k)=>{const v=(t.staffPaid||{})[k];return Array.isArray(v)?v.map(num):[]};
const staffRefund=(t,k)=>{const L=paidList(t,k);return L.length?L[L.length-1]:t?.carryOver?0:k==='rerolls'?num(t.rerollCost):staffPrice(t,k)};
const staffCount=(t,k)=>k==='apothecary'?(t.apothecary?1:0):k==='fans'?(int0(t.fans)||1):int0(t[k]);
async function staffBuy(tid,k){
  if(staffBusy.has(tid))return;staffBusy.add(tid);
  try{
    await waitPreFlush(tid);
    const t=T(tid),def=STAFF[k],RT=TEAMS[t?.raceKey];if(!t||!def)return;
    const lk=teamLocked(t);
    if(k==='fans'&&fansLockedRedraft(t)&&!isAdm())return toast('Returning teams keep their dedicated fans from last season.');
    const cur=staffCount(t,k),max=k==='fans'?(!lk?Math.max(3,minFansOf(t)):def.max):def.max;if(cur>=max)return toast(`${def.n}: ${max} is the most ${k==='fans'?'you can buy when building a team':'a team can have'}.`);
    if(k==='apothecary'&&RT&&!RT.apo)return toast(`${RT.n} teams can't hire an apothecary.`);
    const price=staffPrice(t,k),tm=teamMoney(t),tr=tm.treasury,cap=teamBuildCap(t);
    if(price>tr)return toast(`Not enough in the treasury: ${aN(k)} costs ${fmtK(price)} and there's ${fmtK(tr)}.`);
    const addTv=k==='fans'?0:(k==='rerolls'?num(t.rerollCost):price);
    if(!lk&&addTv>0&&tm.tv+addTv>cap)return toast(`During team building a team's value can't go above ${fmtK(cap)}.`);
    const prev=snap(t),note=k==='apothecary'?'Hired an apothecary':'Bought '+aN(k);
    const pre=!lk,buf=pre?nextPreBuf(t,{kind:'st',k,d:1,amt:-price}):null;
    const lid=await saveTeam(t,{[k]:k==='apothecary'?true:cur+1,staffPaid:{...(t.staffPaid||{}),[k]:[...paidList(t,k),price]},...(pre?{preBuf:buf}:{})},pre?null:{amount:-price,note});
    if(pre){clearTimeout(preTimers[tid]);delete preTimers[tid];if(buf)armPreFlush(tid)}
    const what=`${t.name}: ${k==='apothecary'?'hired an apothecary':'bought '+aN(k)} (${fmtK(price)})`;logEv(what,'#team-'+tid);
    undoToast(`${k==='apothecary'?'Apothecary hired':'Bought '+aN(k)}: ${fmtK(price)} paid. Treasury now ${fmtK(tr-price)}.`,[['teams',tid,prev],...(lid?[['ledger',lid,null]]:[])],what,pre?tid:null);
  }catch(e){fail(e)}finally{staffBusy.delete(tid)}
}
async function staffRemove(tid,k){
  const t0=T(tid),def=STAFF[k];if(!t0||!def||staffBusy.has(tid))return;
  if(teamLocked(t0)&&k==='rerolls'&&!isAdm())return toast('Bought re-rolls stay with the team: they can only be removed while building it.');
  if(teamLocked(t0)){
    const noun=staffNoun(k),buyBack=staffPrice(t0,k);
    const rebuy=buyBack?` Buying ${k==='apothecary'?'it':'one'} back later costs ${fmtK(buyBack)}${k==='rerolls'?' (double price)':''}.`:'';
    const ok=await confirmDlg(k==='apothecary'?'Let the apothecary go':'Remove '+aN(k),`Remove ${k==='apothecary'?'the apothecary':'one '+noun}? ${started()?'The league has started':'This team is locked in'}, so nothing goes back to the treasury.${rebuy}`,'Remove');
    closeDlg();if(!ok)return;
  }
  if(staffBusy.has(tid))return;staffBusy.add(tid);
  try{
    await waitPreFlush(tid);
    const t=T(tid),cur=staffCount(t,k),mn=k==='fans'?minFansOf(t):(def.min||0);if(cur<=mn)return;
    const pre=!teamLocked(t),back=pre?staffRefund(t,k):0,note=k==='apothecary'?'Apothecary left (refund)':'Removed '+aN(k)+' (refund)';
    const buf=pre&&back?nextPreBuf(t,{kind:'st',k,d:-1,amt:back}):null;
    const prev=snap(t),lid=await saveTeam(t,{[k]:k==='apothecary'?false:cur-1,staffPaid:{...(t.staffPaid||{}),[k]:paidList(t,k).slice(0,-1)},...(pre&&back?{preBuf:buf}:{})},pre||!back?null:{amount:back,note});
    if(pre&&back){clearTimeout(preTimers[tid]);delete preTimers[tid];if(buf)armPreFlush(tid)}
    const what=`${t.name}: ${k==='apothecary'?'apothecary left':'removed '+aN(k)}${back?' ('+fmtK(back)+' back)':''}`;logEv(what,'#team-'+tid);
    undoToast(`${k==='apothecary'?'Apothecary removed':'Removed '+aN(k)}.${back?' '+fmtK(back)+' back in the treasury.':''}`,[['teams',tid,prev],...(lid?[['ledger',lid,null]]:[])],what,pre&&back?tid:null);
  }catch(e){fail(e)}finally{staffBusy.delete(tid)}
}
function apoToggle(tid){const t=T(tid);if(!t)return;return t.apothecary?staffRemove(tid,'apothecary'):staffBuy(tid,'apothecary')}
function staffAct(tid,el){
  const t=T(tid),k=el.dataset.k,def=STAFF[k];if(!t||!def)return;
  const up=el.dataset.d!=='-1',next=staffCount(t,k)+(up?1:-1),mn=k==='fans'&&!isAdm()?minFansOf(t):(def.min||0);
  if(next<mn||next>def.max)return;
  if(k==='fans'){   // bought (5k each, up to 3) only while building teams; afterwards they change in the post-game, or by the commissioner
    if(teamLocked(t)||(fansLockedRedraft(t)&&isAdm())){if(!isAdm())return toast('Dedicated fans change in the post-game once the team is locked or the league has started.');return saveTeam(t,{fans:next,...(fansLockedRedraft(t)?{baseFans:next}:{})}).then(()=>{logEv(`${t.name}: dedicated fans set to ${next} (commissioner)`,'#team-'+tid);toast('Dedicated fans: '+next)}).catch(fail)}
    return up?staffBuy(tid,k):staffRemove(tid,k)}
  return up?staffBuy(tid,k):staffRemove(tid,k);
}
const indSrcLabel=x=>x.src==='split'?`${fmtK(x.pettyCost)} petty + ${fmtK(x.trCost)} treasury`:x.src==='petty'?'Petty':x.src==='treasury'?'Treasury':x.src==='free'?'Free':'Earlier';
function indForm(tid,ctx){
  if(!T(tid))return;
  const st={tab:'std',src:'',q:'',msg:'',err:false};
  let busy=false;
  const POOL=typeof LEAGUE_IND==='object'?LEAGUE_IND:IND;
  const BUGMAN_K=starKey('Josef Bugman');
  openDlg(`Inducements — ${tname(tid)}`,'<div id="indModal"></div>',{submit:'',med:true,top:true});
  const box=()=>$('#indModal');
  const setMsg=(m,err=true)=>{st.msg=m;st.err=err;const el=$('#indMsg');if(el)el.innerHTML=m?`<p class="${err?'err':'small'}" style="margin:0">${esc(m)}</p>`:''};
  const ctxState=()=>{
    const cur=T(tid),m=ctx?M(ctx.mid):null,I=m?preState(m):null;
    const tr=cur?teamMoney(cur).treasury:0;
    const role=ctx&&m?(I?.fav===sideOf(m,tid)?'fav':I?.dog===sideOf(m,tid)?'dog':'eq'):null;
    const pettyLeft=role==='dog'&&I?Math.max(0,I.petty-I.pettySpent):0;
    const dogTrCap=role==='dog'&&I?Math.max(0,50-I.dogTreasury):0;
    const dogTrLeft=role==='dog'?Math.min(tr,dogTrCap):tr;
    const freeOk=!ctx||isAdm()||(m&&kindOf(m)==='friendly');
    const srcOpts=!ctx?[['treasury',`Treasury (${fmtK(tr)})`],['','Free / already paid']]
      :role==='fav'?[['treasury',`Treasury (${fmtK(tr)})`],...(freeOk?[['free','Agreed / no cost']]:[])]
      :role==='dog'?[['petty',`Petty cash${dogTrLeft?` (+ up to ${fmtK(dogTrLeft)} treasury)`:''} (${fmtK(pettyLeft+dogTrLeft)})`],['treasury',`Treasury only (${fmtK(dogTrLeft)} left)`],...(freeOk?[['free','Agreed / no cost']]:[])]
      :freeOk?[['free','Agreed / no cost']]:[['locked','Equal CTV (no spend)']];
    const sideX=m&&I?I[sideOf(m,tid)]:null;
    const fieldPlayers=sideX?sideX.avail.length+sideX.jm:roster(tid).filter(p=>pActive(p)&&!pst(p.id).mng).length;
    return {cur,m,I,tr,role,pettyLeft,dogTrCap,dogTrLeft,srcOpts,freeOk,fieldPlayers};
  };
  const buyInd=async({k,name,qty,cost,models=1})=>{
    if(busy)return;const S1=ctxState(),{cur,I,tr,role,pettyLeft,dogTrCap,dogTrLeft,fieldPlayers}=S1;if(!cur)return;
    const RT=TEAMS[cur.raceKey],tt=RT||{rules:'',leagues:''},scoped=matchInds(cur,ctx?.mid);
    const starCur=scoped.filter(x=>x.k==='star');
    qty=Math.min(9,Math.max(1,int0(qty)));
    if(POOL[k]){
      cost=POOL[k].c(tt);name=POOL[k].n;
      if(RT&&POOL[k].ok&&!POOL[k].ok(RT))return setMsg(`${name}: ${POOL[k].why}.`);
      if(k==='bugman'&&starCur.some(x=>starKey(x.name)===BUGMAN_K))return setMsg('Josef Bugman is already hired as a Star Player.');
      const have=scoped.filter(x=>x.k===k).reduce((a,x)=>a+(int0(x.qty)||1),0);
      if(have+qty>indMax(POOL[k],RT))return setMsg(`${name}: at most ${indMax(POOL[k],RT)} per game.`);
    }else if(k==='star'){
      if(starCur.some(x=>starKey(x.name)&&starKey(x.name)===starKey(name)))return setMsg(`${name} is already hired.`);
      const starModels=starCur.reduce((a,x)=>a+(starInfo(x.name)?.pair?2:1),0);
      if(starCur.length>=2)return setMsg('At most 2 Star Players per game (a pair counts as one, but takes two roster spaces).');
      if(fieldPlayers+starModels+models>cfg().rosterMax)return setMsg(`Hiring ${name} would exceed the ${cfg().rosterMax}-player match roster limit.`);
      if(starKey(name)===BUGMAN_K&&scoped.some(x=>x.k==='bugman'))return setMsg('Josef Bugman is already hired as Infamous Coaching Staff.');
      const sp=starInfo(name),tLgs=(RT?.leagues||'').split(', ').filter(Boolean);
      if(sp&&RT&&starCur.length){
        const pf=starPlaysFor(sp,RT);
        if(pf?.needFav){
          const curFavs=new Set(starCur.map(x=>{const sx=starInfo(x.name);return sx&&starPlaysFor(sx,RT)?.needFav}).filter(Boolean));
          if(curFavs.size&&!curFavs.has(pf.needFav))return setMsg(`Can't combine ${[...curFavs,pf.needFav].join(' and ')} Star Players on the same team.`);
        }
        if(tLgs.length>1){
          let lgOk=tLgs.slice();
          for(const x of starCur){const sx=starInfo(x.name);if(sx)lgOk=lgOk.filter(l=>starTeamLeagues(sx,RT).includes(l))}
          if(!lgOk.some(l=>starTeamLeagues(sp,RT).includes(l)))return setMsg(`${name} belongs to a different League choice than your already-hired Star Player.`);
        }
      }
    }else{
      cost=Math.min(1000,Math.max(0,Math.round(num(cost)/5)*5));name=String(name||'').trim()||'Inducement';
    }
    const tot=cost*qty,pickedSrc=S1.srcOpts.some(([v])=>v===st.src)?st.src:S1.srcOpts[0][0];
    if(pickedSrc==='locked')return setMsg('Current team values are equal: neither team may buy inducements in a league match (ask an admin for agreed items).');
    let finalSrc=pickedSrc,fromPetty=0,fromTr=0;
    if(ctx){
      if(pickedSrc==='petty'&&role==='dog'&&I){
        if(tot>pettyLeft+dogTrLeft){
          if(tot<=pettyLeft+dogTrCap&&tr<dogTrCap)return setMsg(`Needs ${fmtK(tot)}: ${fmtK(pettyLeft)} petty cash + only ${fmtK(tr)} in treasury.`);
          return setMsg(`That needs ${fmtK(tot)}, more than ${fmtK(pettyLeft)} petty cash + ${fmtK(dogTrLeft)} treasury cap (${fmtK(pettyLeft+dogTrLeft)} total).`);
        }
        fromPetty=Math.min(tot,pettyLeft);
        fromTr=tot-fromPetty;
        finalSrc=fromPetty>0&&fromTr>0?'split':fromTr>0?'treasury':'petty';
      }else if(pickedSrc==='petty'){
        if(I&&I.pettySpent+tot>I.petty)return setMsg(`That needs ${fmtK(tot)} but only ${fmtK(pettyLeft)} petty cash is left.`);
        fromPetty=tot;
      }else if(pickedSrc==='treasury'){
        if(role==='dog'&&I&&I.dogTreasury+tot>50)return setMsg(`The underdog may add at most 50k from its treasury (${fmtK(dogTrCap)} left).`);
        if(tot>tr)return setMsg(`Only ${fmtK(tr)} in the treasury.`);
        fromTr=tot;
      }
    }else if(pickedSrc==='treasury'){
      if(tot>tr)return setMsg(`Only ${fmtK(tr)} in the treasury.`);
      fromTr=tot;
    }
    const list=[...(cur.inducements||[])];
    const idx=POOL[k]&&finalSrc!=='split'?list.findIndex(x=>x.k===k&&(x.src||'')===(finalSrc||'')&&(!ctx||x.mid===ctx.mid)&&num(x.cost)===cost):-1;
    if(idx>=0){
      const prev=list[idx];
      list[idx]={...prev,qty:(int0(prev.qty)||1)+qty,...(fromPetty?{pettyCost:num(prev.pettyCost)+fromPetty}:{}),...(fromTr?{trCost:num(prev.trCost)+fromTr}:{})};
    }else{
      list.push({id:uid(),k,name,qty,cost,...(finalSrc?{src:finalSrc}:{}),...(fromPetty?{pettyCost:fromPetty}:{}),...(fromTr?{trCost:fromTr}:{}),...(ctx?{mid:ctx.mid}:{})});
    }
    busy=true;setMsg('');
    try{
      await saveTeam(cur,{inducements:list},fromTr>0?{amount:-fromTr,note:'Inducement: '+(qty>1?qty+' × ':'')+name+(fromPetty>0?` (${fmtK(fromPetty)} petty + ${fmtK(fromTr)} treasury)`:'')}:null);
      toast(fromPetty>0&&fromTr>0?`Added ${name} (${fmtK(fromPetty)} petty cash + ${fmtK(fromTr)} treasury).`:`Added ${name}.`);draw();
    }catch(e){console.error(e);fail(e);setMsg('Not saved.')}finally{busy=false}
  };
  const draw=(keepFocus=false)=>{
    const el=box();if(!el)return;
    const S1=ctxState(),{cur,m,I,tr,role,pettyLeft,dogTrCap,dogTrLeft,srcOpts,fieldPlayers}=S1;if(!cur)return;
    if(!st.src||!srcOpts.some(([v])=>v===st.src))st.src=srcOpts[0][0];
    const RT=TEAMS[cur.raceKey],tt=RT||{rules:'',leagues:''};
    const sortK=Object.keys(POOL).sort((a,b)=>POOL[a].c(tt)-POOL[b].c(tt)||POOL[a].n.localeCompare(POOL[b].n));
    const ls=cur.raceKey?legalStars(cur.raceKey,'custom'):{allowed:false,legal:[]};
    const curInd=matchInds(cur,ctx?.mid);
    const starCur=curInd.filter(x=>x.k==='star');
    const starModels=starCur.reduce((a,x)=>a+(starInfo(x.name)?.pair?2:1),0);
    const hiredStars=new Set(starCur.map(x=>starKey(x.name)).filter(Boolean));
    const hasBugmanStaff=curInd.some(x=>x.k==='bugman');
    const curFavs=new Set(),tLgs=(RT?.leagues||'').split(', ').filter(Boolean);
    let curLgs=tLgs.slice();
    for(const x of starCur){
      const sp=starInfo(x.name),pf=sp&&RT&&starPlaysFor(sp,RT);
      if(pf&&pf.needFav)curFavs.add(pf.needFav);
      if(sp&&RT&&tLgs.length>1)curLgs=curLgs.filter(l=>starTeamLeagues(sp,RT).includes(l));
    }
    const availGold=st.src==='locked'?0:st.src==='petty'?(role==='dog'?pettyLeft+dogTrLeft:pettyLeft):st.src==='treasury'?(role==='dog'?dogTrLeft:tr):1e9;
    const pct=role==='dog'&&I&&I.petty?Math.round(pettyLeft/I.petty*100):0;
    const canDel=isAdm()||(canTeam(tid)&&(!m||mPhase(m)==='pre'));
    const hudHtml=`<div class="ind-hud">
      ${role==='eq'?'<p class="note small" style="margin:0">Current team values are equal — neither team gets petty cash or may spend treasury gold.</p>':''}
      <div class="ind-stats">
        ${role==='dog'&&I?`<div class="ind-stat"><div class="ind-stat-k">Petty cash left</div><div class="ind-stat-v"><b>${fmtK(pettyLeft)}</b><span>of ${fmtK(I.petty)} (${fmtK(I.diff)} gap + ${fmtK(I.favSpent)} fav)</span></div><div class="pt-bar"><i style="width:${pct}%"></i></div></div>`:''}
        <div class="ind-stat"><div class="ind-stat-k">${role==='dog'?'Treasury (up to 50k cap)':'Treasury'}</div><div class="ind-stat-v"><b>${COIN}${fmtK(tr)}</b>${role==='dog'?`<span>${fmtK(dogTrCap)} of 50k cap left</span>`:role==='fav'&&I?`<span>Spent so far: ${fmtK(I.favSpent)}</span>`:''}</div></div>
      </div>
      <div><div class="ind-stat-k" style="margin-bottom:5px">Pay with</div><div class="ind-src" role="group" aria-label="Payment source">${srcOpts.map(([v,lbl])=>`<button type="button" class="ind-sb" data-ind-src="${esc(v)}" aria-pressed="${st.src===v}"${v==='locked'?' disabled':''}>${esc(lbl)}</button>`).join('')}</div></div>
    </div><div id="indMsg">${st.msg?`<p class="${st.err?'err':'small'}" style="margin:0">${esc(st.msg)}</p>`:''}</div>`;
    let tabHtml='';
    if(st.tab==='std'){
      const elig=[],inelig=[];
      for(const k of sortK){const d=POOL[k];(!RT||!d.ok||d.ok(RT)?elig:inelig).push(k)}
      const rowHtml=(k,ok)=>{const d=POOL[k],cost=d.c(tt),mx=indMax(d,RT),have=curInd.filter(x=>x.k===k).reduce((a,x)=>a+(int0(x.qty)||1),0),bugBlk=k==='bugman'&&hiredStars.has(BUGMAN_K),atMax=have>=mx||bugBlk,can=ok&&!atMax&&cost<=availGold;
        return `<div class="ind-row${atMax||!ok?' maxed':''}"><div class="ind-info"><div class="ind-title"><b>${esc(d.n)}</b><span class="ind-have${have?' on':''}">${have}/${mx}</span></div>${bugBlk?'<span class="tiny mute">Josef Bugman already hired as Star Player</span>':d.why?`<span class="tiny mute">${esc(d.why)}</span>`:''}</div><div class="ind-act"><span class="ind-cost">${fmtK(cost)}</span>${ok?`<button type="button" class="btn sm${can?' pri':''}" data-ind-add="${k}"${atMax?' disabled':''}>${bugBlk?'Star hired':atMax?'Max':'+ Add'}</button>`:'<span class="tiny mute">N/A</span>'}</div></div>`};
      tabHtml=`<div class="ind-list">${elig.map(k=>rowHtml(k,true)).join('')}</div>
      ${inelig.length?`<details class="ind-unavail"><summary>Unavailable for ${esc(RT?.n||cur.race)} (${inelig.length})</summary><div class="ind-list" style="margin-top:6px;max-height:28vh">${inelig.map(k=>rowHtml(k,false)).join('')}</div></details>`:''}`;
    }else if(st.tab==='star'){
      const q=st.q.trim().toLowerCase();
      const stars=(ls.legal||[]).filter(sp=>!q||[sp.n,sp.sr,sp.sk||'',sp.needFav||'',...(sp.pair?sp.pair.flatMap(x=>[x.n,x.sk]):[])].join(' ').toLowerCase().includes(q));
      tabHtml=`<div class="sp-bar"><input id="indSpSearch" type="search" value="${esc(st.q)}" autocomplete="off" placeholder="Search legal Star Players for ${esc(RT?.n||cur.race)}…"><span class="pill${starCur.length>=2?' gold':''}">${starCur.length}/2 Stars</span></div>
      <div class="sp-list" style="max-height:44vh;overflow-y:auto">${stars.length?stars.map(sp=>{
        const models=sp.pair?2:1;let why='';
        if(hiredStars.has(starKey(sp.n)))why='Hired';
        else if(starKey(sp.n)===BUGMAN_K&&hasBugmanStaff)why='Staff hired';
        else if(starCur.length>=2)why='Max 2';
        else if(fieldPlayers+starModels+models>cfg().rosterMax)why=`Roster ${cfg().rosterMax}`;
        else if(sp.needFav&&curFavs.size&&!curFavs.has(sp.needFav))why='Conflicts';
        else if(RT&&tLgs.length>1&&starCur.length&&!curLgs.some(l=>starTeamLeagues(sp,RT).includes(l)))why='Conflicts';
        return `<div class="sp-card${why?' dis':''}"><div class="sp-top"><div class="sp-title"><b>${esc(sp.n)}</b>${sp.pair?'<span class="pill">Pair · 2 players</span>':''}${sp.needFav?`<span class="pill">${esc(sp.needFav)}</span>`:''}</div><div class="sp-act"><span class="sp-cost">${sp.c}k</span><button type="button" class="btn sm${!why&&sp.c<=availGold?' pri':''}" data-ind-star="${esc(sp.n)}"${why?' disabled':''}>${why?esc(why):'+ Hire'}</button></div></div>${starProfsHtml(sp)}</div>`}).join(''):'<p class="mute small" style="margin:8px 0">No matching Star Players.</p>'}</div>`;
    }else{
      tabHtml=`<div class="fields" style="margin-top:4px">
        <label class="f full">Name<input id="indCustName" type="text" maxlength="60" placeholder="Custom inducement or house-rule item"></label>
        <label class="f">How many<input id="indCustQty" type="number" min="1" max="9" value="1" inputmode="numeric"></label>
        <label class="f">Price each (k)<input id="indCustCost" type="number" min="0" step="5" value="0" inputmode="numeric"></label>
      </div><p style="margin:10px 0 0"><button type="button" class="btn pri" id="indCustAdd">Add custom inducement</button></p>`;
    }
    const curHtml=curInd.length?`<div class="ind-cur"><div class="ind-stat-k">Current inducements (${curInd.reduce((a,x)=>a+num(x.cost)*(int0(x.qty)||1),0)}k total)</div><div class="ind-cur-list">${curInd.map(x=>`<span class="ind-chip">${int0(x.qty)>1?int0(x.qty)+' × ':''}<b>${esc(x.name)}</b> <span class="mute">${fmtK(num(x.cost)*(int0(x.qty)||1))} · ${indSrcLabel(x)}</span>${canDel?`<button type="button" data-ind-del="${esc(x.id)}" aria-label="Remove ${esc(x.name)}">✕</button>`:''}</span>`).join('')}</div></div>`:'';
    el.innerHTML=`${hudHtml}<div class="qrtabs" role="tablist"><button type="button" class="qrtab" data-ind-tab="std" aria-selected="${st.tab==='std'}">Inducements</button><button type="button" class="qrtab" data-ind-tab="star" aria-selected="${st.tab==='star'}">Star Players</button><button type="button" class="qrtab" data-ind-tab="custom" aria-selected="${st.tab==='custom'}">Custom</button></div>${tabHtml}${curHtml}`;
    if(typeof skillPass==='function')skillPass(el);
    if(keepFocus){const spIn=$('#indSpSearch');if(spIn&&st.tab==='star'){spIn.focus();spIn.setSelectionRange(spIn.value.length,spIn.value.length)}}
  };
  box()?.addEventListener('click',e=>{
    const t=e.target.closest('[data-ind-src],[data-ind-tab],[data-ind-add],[data-ind-star],[data-ind-del],#indCustAdd');if(!t)return;
    if(t.hasAttribute('data-ind-src')){st.src=t.getAttribute('data-ind-src');setMsg('');draw();return}
    if(t.hasAttribute('data-ind-tab')){st.tab=t.getAttribute('data-ind-tab');setMsg('');draw();return}
    if(t.hasAttribute('data-ind-add')){buyInd({k:t.getAttribute('data-ind-add'),qty:1});return}
    if(t.hasAttribute('data-ind-star')){
      const nm=t.getAttribute('data-ind-star'),sp=starInfo(nm);if(!sp)return;
      buyInd({k:'star',name:sp.n,qty:1,cost:sp.c,models:sp.pair?2:1});return;
    }
    if(t.id==='indCustAdd'){
      buyInd({k:'other',name:$('#indCustName')?.value,qty:$('#indCustQty')?.value,cost:$('#indCustCost')?.value});return;
    }
    if(t.hasAttribute('data-ind-del')){
      const S1=ctxState(),canDel=isAdm()||(canTeam(tid)&&(!S1.m||mPhase(S1.m)==='pre'));
      if(!canDel)return;
      const cur=T(tid),id=t.getAttribute('data-ind-del');if(!cur||busy)return;
      const item=(cur.inducements||[]).find(x=>x.id===id);if(!item)return;
      const refund=item.trCost!=null?num(item.trCost):item.src==='treasury'?num(item.cost)*(int0(item.qty)||1):0;
      busy=true;
      saveTeam(cur,{inducements:(cur.inducements||[]).filter(x=>x.id!==id)},refund>0?{amount:refund,note:'Inducement removed (refund): '+item.name}:null).then(()=>{toast(refund>0?`Removed (${fmtK(refund)} refunded to treasury).`:'Removed.');draw()}).catch(fail).finally(()=>{busy=false});
    }
  });
  box()?.addEventListener('input',e=>{if(e.target.id==='indSpSearch'){st.q=e.target.value;draw(true)}});
  draw();
}
