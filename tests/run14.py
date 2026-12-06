# Alignment audit: boxes that share a row line up on every page and form (1280/900/600/390 px); team logos, not dots.
import os as _os
REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.path.join(REPO, 'tests', 'out'); _os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
import re, json
from playwright.sync_api import sync_playwright
PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []
def fill(page, values):
    for name, val in values.items():
        loc = page.locator(f'#dlgForm [name="{name}"]'); t = loc.get_attribute('type'); tag = loc.evaluate('e=>e.tagName')
        if t == 'checkbox':
            if bool(val) != loc.is_checked(): loc.click()
        elif tag == 'SELECT': loc.select_option(val)
        else: loc.fill(str(val))
def submit(page): page.click('#dsub'); page.wait_for_timeout(250)
def dlg(page): return page.evaluate('document.getElementById("dlg").open')
def text(page): return page.inner_text('#app')
def go(page, h): page.goto(PAGE + '#' + h); page.wait_for_timeout(250)
def store(page, col):
    d = page.evaluate('Object.fromEntries([...window.__store.entries()])')
    return {k[len(col) + 1:]: v for k, v in d.items() if k.startswith(col + '/') and k.count('/') == col.count('/') + 1}
def as_user(page, uid, owner, h='home'):
    st = page.evaluate('window.__store?Object.fromEntries(window.__store.entries()):{}')
    page.add_init_script('window.__seed=' + json.dumps({'store': st, 'uid': uid, 'owner': owner}))
    page.goto(PAGE + '#' + h); page.reload(); page.wait_for_timeout(400); page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')
def put(page, path, obj): page.evaluate("([p,o])=>window.claude.use('db').then(db=>db.doc(p).set(o))", [path, obj]); page.wait_for_timeout(30)
def tiles(page): return page.eval_on_selector_all('#app .tile .v', 'es=>es.map(e=>e.innerText.replace(/\\n/g,""))')

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 1280, 'height': 900})
    ctx.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx.add_init_script(path=REPO + '/tests/mock.js')
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.on('console', lambda m: errors.append('console: ' + m.text) if (m.type == 'error' and 'ERR_FAILED' not in m.text) or 'FSCHECK' in m.text else None)
    page.goto(PAGE); as_user(page, 'own', True)
    put(page, 'members/own', {'name': 'Boss', 'owner': True, 'createdAt': 1})
    # seed teams/players/ledger
    put(page, 'teams/reds', {'name': 'Reds', 'raceKey': 'human', 'race': 'Human', 'rerolls': 0, 'rerollCost': 50, 'fans': 2, 'ownerId': 'own', 'c1': '#aa2222', 'c2': '#ffffff'})
    put(page, 'teams/blues', {'name': 'Blues', 'raceKey': 'orc', 'race': 'Orc', 'rerolls': 0, 'rerollCost': 60, 'fans': 3, 'ownerId': 'u2', 'c1': '#2233aa', 'c2': '#ffffff', 'brutes': True})
    put(page, 'ledger/l1', {'teamId': 'reds', 'amount': 1000, 'note': 'Start', 'date': '2026-12-01', 'at': 1})
    put(page, 'ledger/l2', {'teamId': 'blues', 'amount': 1000, 'note': 'Start', 'date': '2026-12-01', 'at': 1})
    for i in range(9): put(page, f'players/r{i}', {'teamId': 'reds', 'num': i + 1, 'name': f'Red{i+1}', 'pos': 'Human Lineman', 'posKey': 'Human Lineman', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 50, 'skills': '', 'pri': 'G', 'sec': 'ASD', 'status': 'active', 'adv': []})
    for i in range(11): put(page, f'players/b{i}', {'teamId': 'blues', 'num': i + 1, 'name': f'Blue{i+1}', 'pos': 'Orc Lineman', 'posKey': 'Orc Lineman', 'ma': 5, 'st': 3, 'ag': 3, 'pa': 4, 'av': 10, 'cost': 50, 'skills': '', 'pri': 'GS', 'sec': 'AD', 'status': 'active', 'adv': []})
    put(page, 'players/b11', {'teamId': 'blues', 'num': 12, 'name': 'Blitz', 'pos': 'Orc Blitzer', 'posKey': 'Orc Blitzer', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 10, 'cost': 85, 'skills': 'Block, Break Tackle', 'pri': 'GS', 'sec': 'AD', 'status': 'active', 'adv': []})
    put(page,'teams/reds',{**store(page,'teams')['reds'],'name':'Reikland Reavers of Altdorf Old Town','division':'North'})
    put(page,'teams/blues',{**store(page,'teams')['blues'],'division':'North'})
    put(page,'league/main',{'name':'Tapiola Blood Bowl','season':'Season 1'})
    put(page,'matches/m1',{'kind':'league','round':1,'date':'2026-12-06','home':'reds','away':'blues','status':'played','hs':2,'as':1,'createdAt':1,'stats':{'r0':{'td':2,'cas':0,'cp':0,'int':0,'ttm':0,'land':0,'mvp':1}}})
    put(page,'matches/m2',{'kind':'league','round':2,'date':'2026-12-20','home':'blues','away':'reds','status':'scheduled','createdAt':2})
    put(page,'matches/m3',{'kind':'league','round':3,'date':'2026-12-21','home':'reds','away':'blues','status':'scheduled','createdAt':3,'pre':{'weather':'Perfect Conditions','plH':[f'r{i}' for i in range(9)],'plA':[f'b{i}' for i in range(12)]},'live':{'on':True,'half':1,'turnH':1,'turnA':0,'active':'h'}})
    put(page,'matches/m4',{'kind':'league','round':4,'date':'2026-12-22','home':'blues','away':'reds','status':'scheduled','createdAt':4,'phase':'post','pre':{'ffH':4,'ffA':3},'live':{'on':False,'half':2}})
    AUDIT=r'''(()=>{const out=[];
     const ctl=it=>it.matches('label.f,.f')?it.querySelector(':scope>input:not([type=checkbox]):not([type=radio]),:scope>select,:scope>textarea,:scope>.inrow,:scope>.row,:scope>span>input,:scope>span>select'):null;
     for(const g of document.querySelectorAll('.fields,.tgrid,.row')){
       const items=[...g.children].filter(e=>e.offsetParent&&e.matches('label.f,.f'));const rows={};
       for(const it of items){const r=Math.round(it.getBoundingClientRect().top);(rows[r]=rows[r]||[]).push(it)}
       for(const [top,its] of Object.entries(rows)){const cs=its.map(ctl).filter(Boolean);if(cs.length<2)continue;
         const tops=cs.map(c=>Math.round(c.getBoundingClientRect().top)),bots=cs.map(c=>Math.round(c.getBoundingClientRect().bottom));
         if(Math.max(...tops)-Math.min(...tops)>2||Math.max(...bots)-Math.min(...bots)>2)out.push(its.map(i=>(i.firstChild?.textContent||'').trim().slice(0,30)).join(' | ')+' :: tops '+tops.join(','))}}
     return out})()'''
    pages=['home','standings','fixtures','teams','team-reds','roster-reds','games-reds','player-r0','playoffs','leaders','lists','league','members','profile','match-m1','pre-m2','live-m3','post-m4','news']
    acts=['editLeague','addTeam','editTeam','addPlayer','editPlayer','addAdv','addEv','addInj','addLedger','addMatch','editMatch','report','newsWrite','newSeason','loreAdd','forfeit','wxChange','preInd','editLogo','logo','addList','swiss','roundRobin','addBracket']
    found={}
    for w in [1280,900,600,390]:
        page.set_viewport_size({'width':w,'height':900})
        for pg in pages:
            go(page,pg); page.wait_for_timeout(150)
            for x in page.evaluate(AUDIT): found.setdefault(f'{pg}: {x}',[]).append(w)
            for a in acts:
                loc=page.locator(f'#app [data-act={a}]')
                if not loc.count(): continue
                try:
                    loc.first.click(timeout=2000); page.wait_for_timeout(200)
                except Exception as e: continue
                if page.evaluate('document.getElementById("dlg").open'):
                    for k in ['track','kind']:
                        pass
                    for x in page.evaluate(AUDIT): found.setdefault(f'{pg} [{a}]: {x}',[]).append(w)
                    if a=='addAdv':
                        for tr in ['cp','cs','rc']:
                            page.select_option('#dlgForm [name=track]',tr); page.wait_for_timeout(60)
                            for x in page.evaluate(AUDIT): found.setdefault(f'{pg} [{a}:{tr}]: {x}',[]).append(w)
                    page.keyboard.press('Escape'); page.wait_for_timeout(80)
                    if page.evaluate('document.getElementById("dlg").open'): page.click('#dlgForm [data-close] >> nth=0'); page.wait_for_timeout(60)
                if pg not in page.url: go(page,pg)

    # every row of boxes lines up, on every page and form, at four widths; no coloured dots left (team logos instead)
    assert not found, '\n'.join(f'{v} {k}' for k, v in found.items())
    for pg in ['standings', 'members', 'playoffs', 'match-m1', 'pre-m2', 'live-m3', 'leaders']:
        go(page, pg); assert page.locator('#app .dot').count() == 0, pg
    go(page, 'standings'); assert page.locator('#app table .tlink .crest').count() >= 2
    b.close()
print('ERRORS', errors)
