/* JSON exports keep the existing top-level collections. Admin backups also
   include match event subcollections, which are loaded on demand in the UI. */
let backupBusy=false;
async function exportLeagueBackup(){
  if(backupBusy)return;
  backupBusy=true;
  const admin=isAdm();
  try{
    const backup={exportedAt:new Date().toISOString()};
    for(const c of COLS)backup[c]=[...S.data[c].values()];
    backup.matches.push(...S.lfx.values());
    if(admin){
      backup.matchEvents=[];
      // Limit simultaneous reads, including for large archived seasons.
      for(let i=0;i<backup.matches.length;i+=6){
        const groups=await Promise.all(backup.matches.slice(i,i+6).map(async m=>{
          const snap=await S.db.collection('matches/'+m.id+'/events').get();
          if(snap.metadata?.fromCache)throw new Error('Match log unavailable');
          return {mid:m.id,events:snap.docs.map(d=>({...d.data(),id:d.id}))};
        }));
        backup.matchEvents.push(...groups.filter(group=>group.events.length));
      }
      if(backup.matches.some(m=>!sameRecord(m,MA(m.id)))||backup.matches.length!==S.data.matches.size+S.lfx.size){
        toast('Matches changed during the backup. Please download it again.');return;
      }
    }
    const txt=JSON.stringify(backup,null,1);
    let saved=false;
    if(S.dl){
      try{
        await S.dl.save({filename:safeName(cfg().name||'league')+' backup '+today()+'.json',data:txt,mimeType:'application/json'});
        saved=true;toast('Backup saved.');
      }catch{}
    }
    if(!saved){
      try{await navigator.clipboard.writeText(txt);toast('Backup copied to the clipboard.')}
      catch{
        openDlg('Backup',`<p class="small">Automatic saving failed. Copy this text and keep it somewhere safe. The backup reminder stays on.</p><textarea readonly style="min-height:300px">${esc(txt)}</textarea>`,{submit:''});
        return;
      }
    }
    if(admin)await bkMark();
  }catch(e){console.error('Backup failed',e);toast('Backup failed. Check your connection and try again.')}
  finally{backupBusy=false}
}

function backupItems(o){
  if(!o||typeof o!=='object'||Array.isArray(o))bad('Choose a league backup file.');
  const items=[],seen=new Set(),matches=new Set();
  const validId=id=>typeof id==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(id);
  const collect=(col,docs)=>{
    if(!Array.isArray(docs))bad('Invalid backup collection: '+col);
    for(const doc of docs){
      if(!doc||!validId(doc.id))bad('Invalid record in '+col+'. Nothing was imported.');
      const path=col+'/'+doc.id;
      if(seen.has(path))bad('Duplicate record in '+col+'. Nothing was imported.');
      seen.add(path);items.push([col,doc]);
      if(col==='matches')matches.add(doc.id);
    }
  };
  for(const col of COLS){
    if(col!=='members'&&col!=='roles'&&Object.hasOwn(o,col))collect(col,o[col]);
  }
  if(!items.length)bad('No league data found in this file.');
  if(Object.hasOwn(o,'matchEvents')){
    if(!Array.isArray(o.matchEvents))bad('Invalid match logs. Nothing was imported.');
    for(const group of o.matchEvents){
      if(!matches.has(group?.mid))bad('A match log has no matching fixture. Nothing was imported.');
      collect('matches/'+group.mid+'/events',group.events);
    }
  }
  return items;
}

function importLeagueBackup(){
  openDlg('Import league data',`<p class="small">Choose a JSON backup. This restores teams, players, fixtures, results, treasury entries, brackets, team lists, settings and any included match logs. Records with the same ID are overwritten. Other records stay. Sign-in accounts, news and pictures are separate.</p>
    <div class="fields"><label class="f full">Backup file<input type="file" name="file" accept=".json,application/json" required></label></div>`,
    {submit:'Import',handler:async(g,fd)=>{
      const f=fd.get('file');
      if(!f?.size)bad('Choose a file.');
      let data;
      try{data=JSON.parse(await f.text())}catch{bad('Choose a league backup file.')}
      const items=backupItems(data);
      let n=0;
      try{
        for(const [col,doc] of items){
          const {id,...rest}=doc;
          if(col==='lists'){if(typeof saveTimers==='object'){clearTimeout(saveTimers[id]);delete saveTimers[id]}if(typeof dirty==='object')delete dirty[id];if(typeof drafts==='object')delete drafts[id]}
          // New lists must belong to their creator on the first write.
          if(col==='lists'&&!S.data.lists.has(id)&&rest.ownerId!==S.me.id)
            await put(col,id,{...rest,ownerId:S.me.id});
          await put(col,id,rest);
          n++;
          if(n%10===0)dmsg(`<p class="small">Imported ${n} of ${items.length}.</p>`);
        }
      }catch(e){
        console.error('Import stopped',e);
        bad(`Import stopped after ${n} of ${items.length} records. Earlier changes were saved. Check your connection and permissions before retrying.`);
      }
      toast(`Imported ${n} item${n===1?'':'s'}.`);
    }});
}
