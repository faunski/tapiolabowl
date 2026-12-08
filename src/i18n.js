/* ---------- Language: English (the site's own text) or Finnish ----------
   The site is written in English. In Finnish mode every piece of text drawn on the page (and the title,
   placeholder, aria-label, alt and option-group label of elements) is swapped for its Finnish version as it
   appears, from the list in i18n-fi.js ("English" → "Finnish").
   - A key with {0}, {1}… matches text with anything in those places (numbers, names), {#0} only a number; in the Finnish value
     {0} puts back what was there and {0t} puts it back translated when it is itself a known phrase.
   - Text the list doesn't know stays as it is: team names, player names, news, notes.
   - An element with translate="no" (and everything inside it) is never touched.
   - Joined phrases "A · B" and several sentences in one piece of text are tried piece by piece, and "←", "→", ":" and "…" around a known phrase are kept.
   - FI_CTX gives other words inside one part of the page: [[CSS selector, {English: Finnish}], …], checked first
     (the logo designer's "Round" is a shape, everywhere else it is a round of matches).
   The choice is kept in this browser (localStorage "tbb-lang"); switching reloads the page. */
const LANG=(()=>{try{return localStorage.getItem('tbb-lang')==='fi'?'fi':'en'}catch{return 'en'}})();
const LOCALE=LANG==='fi'?'fi-FI':undefined;
const I18N=(()=>{
  const audit=typeof window!=='undefined'&&window.__i18nAudit&&typeof FI_TEXT!=='undefined';   // tests: list text that has no Finnish yet (the page stays in English)
  const on=(LANG==='fi'||audit)&&typeof FI_TEXT!=='undefined';
  const norm=s=>String(s).replace(/\s+/g,' ').trim();
  const exact=new Map(),pats=[];
  const reEsc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const NUM='([−+-]?\\d[\\d\\s.,]*(?:st|nd|rd|th|k|\\.)?)';   // {#0} in a key: a number only (1, 1,000k, 3rd, 2.)
  const ANY='((?:(?! · |[.!?] [A-Z0-9“"(]).)+?)';   // {0}: anything, but not across a " · " or into the next sentence
  if(on)for(const [k0,v] of Object.entries(FI_TEXT)){
    const k=norm(k0);
    if(!/\{#?\d+\}/.test(k)){exact.set(k,v);continue}
    const parts=k.split(/\{(#?\d+)\}/),lits=parts.filter((_,i)=>i%2===0),order=parts.filter((_,i)=>i%2===1).map(x=>+x.replace('#',''));
    const re=new RegExp('^'+parts.map((p,i)=>i%2?(p[0]==='#'?NUM:ANY):reEsc(p)).join('')+'$');
    const lit=lits.reduce((a,b)=>b.length>a.length?b:a,'');
    pats.push({re,v,order,lit,weight:lits.join('').length});
  }
  pats.sort((a,b)=>b.weight-a.weight);   // the most specific pattern wins
  function startAudit(){
    const told=new Set(),SK=new Set(['SCRIPT','STYLE','TEXTAREA','NOSCRIPT']);
    const miss=(s,el,kind)=>{const k=norm(s);if(!k||!/[A-Za-z]{2}/.test(k)||told.has(k)||tr(k)!=null)return;if(el?.closest?.('[translate=no]'))return;told.add(k);console.log('I18NMISS\t'+kind+'\t'+location.hash+'\t'+(el?el.nodeName+'.'+String(el.className?.baseVal??el.className??'').slice(0,40):'')+'\t'+k)};
    const scan=root=>{if(root.nodeType===3){if(!SK.has(root.parentNode?.nodeName))miss(root.data,root.parentElement,'text');return}if(root.nodeType!==1&&root.nodeType!==9)return;
      const w=document.createTreeWalker(root,5);for(let n=root.nodeType===1?root:w.nextNode();n;n=w.nextNode()){if(n.nodeType===3){if(!SK.has(n.parentNode?.nodeName))miss(n.data,n.parentElement,'text')}else for(const a of ['title','placeholder','aria-label','alt','label']){const v=n.getAttribute(a);if(v)miss(v,n,a)}}};
    scan(document.documentElement);
    new MutationObserver(ms=>{for(const m of ms){if(m.type==='childList')m.addedNodes.forEach(scan);else if(m.type==='characterData')scan(m.target);else if(m.target.getAttribute)miss(m.target.getAttribute(m.attributeName)||'',m.target,m.attributeName)}}).observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['title','placeholder','aria-label','alt','label']});
    return {on:false,t:s=>s};
  }
  const fill=(v,caps)=>v.replace(/\{(\d+)(t?)\}/g,(_,i,t)=>{const c=caps[+i]??'';return t?(tr(c)??c):c});
  const EDGE=[[/^(← |‹ |« |: |, |— |– |· )(.+)$/,1],[/^(.+?)( →| ›| »|:|…|\.\.\.| ·)$/,2]];
  function tr(s,depth=0){
    const k=norm(s);if(!k||!/[A-Za-z]/.test(k))return null;
    let v=exact.get(k);if(v!=null)return v;
    for(const p of pats){if(p.lit&&!k.includes(p.lit))continue;const m=p.re.exec(k);if(m){const caps=[];p.order.forEach((n,j)=>{caps[n]=m[j+1]});return fill(p.v,caps)}}
    if(depth>2)return null;
    for(const [re,side] of EDGE){const m=re.exec(k);if(m){const inner=side===1?m[2]:m[1],t=tr(inner,depth+1);if(t!=null)return side===1?m[1]+t:t+m[2]}}
    if(k.includes(' · ')){const segs=k.split(' · ');let any=false;const out=segs.map(x=>{const t=tr(x,depth+1);if(t!=null){any=true;return t}return x});if(any)return out.join(' · ')}
    const sents=k.split(/(?<=[.!?])\s+(?=[A-Z“"(0-9])/);   // several sentences joined into one text: each on its own
    if(sents.length>1){let any=false;const out=sents.map(x=>{const t=tr(x,depth+1);if(t!=null){any=true;return t}return x});if(any)return out.join(' ')}
    return null;
  }
  /* a whole string, keeping the spaces around it; the string itself when there's nothing to change */
  const t=s=>{if(!on||s==null)return s;s=String(s);const v=tr(s);if(v==null)return s;return (s.match(/^\s*/)[0])+v+(s.match(/\s*$/)[0])};
  if(audit)return startAudit();
  if(!on)return {on,t};
  const SKIP=new Set(['SCRIPT','STYLE','TEXTAREA','NOSCRIPT']),ATTRS=['title','placeholder','aria-label','alt','label','data-label'];
  const seen=new WeakMap();
  const blocked=el=>!el||SKIP.has(el.nodeName)||!!el.closest?.('[translate=no]');
  const CTX=(typeof FI_CTX!=='undefined'?FI_CTX:[]).map(([sel,o])=>[sel,new Map(Object.entries(o).map(([k,v])=>[norm(k),v]))]);
  const inCtx=(s,el)=>{if(!CTX.length||!el)return null;const k=norm(s);for(const [sel,m] of CTX)if(m.has(k)&&el.closest(sel))return (s.match(/^\s*/)[0])+m.get(k)+(s.match(/\s*$/)[0]);return null};
  function text(n){const s=n.data;if(seen.get(n)===s||!/[A-Za-z]/.test(s))return;const el=n.parentElement;if(blocked(el)){seen.set(n,s);return}const v=inCtx(s,el)??t(s);if(v!==s)n.data=v;seen.set(n,n.data)}
  function attrs(el){for(const a of ATTRS){const s=el.getAttribute?.(a);if(s&&/[A-Za-z]/.test(s)){const v=inCtx(s,el)??t(s);if(v!==s)el.setAttribute(a,v)}}}
  function walk(root){
    if(root.nodeType===3){text(root);return}
    if(root.nodeType!==1&&root.nodeType!==9&&root.nodeType!==11)return;
    if(root.nodeType===1){if(blocked(root))return;attrs(root)}
    const w=document.createTreeWalker(root,5,{acceptNode:n=>n.nodeType===1&&(SKIP.has(n.nodeName)||n.getAttribute('translate')==='no')?2:1});
    for(let n=w.nextNode();n;n=w.nextNode()){if(n.nodeType===3)text(n);else attrs(n)}
  }
  document.documentElement.lang='fi';
  walk(document.documentElement);
  new MutationObserver(ms=>{for(const m of ms){
    if(m.type==='childList')for(const n of m.addedNodes)walk(n);
    else if(m.type==='characterData')text(m.target);
    else if(m.type==='attributes'&&!blocked(m.target)){const s=m.target.getAttribute(m.attributeName);if(s){const v=t(s);if(v!==s)m.target.setAttribute(m.attributeName,v)}}
  }}).observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTRS});
  return {on,t,walk};
})();
const tt=I18N.t;   // for text that never reaches the page as-is: downloads, the clipboard, PDFs
function setLang(v){try{if(v==='fi')localStorage.setItem('tbb-lang','fi');else localStorage.removeItem('tbb-lang')}catch{}location.reload()}
