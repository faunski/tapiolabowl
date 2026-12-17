# Match rows (Matches & Results, home, team pages) and the match page header: score at each edge, "vs" in the middle, bigger names and scores; the names open the teams, the rest of a row opens the match.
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

def rows(page): return page.eval_on_selector_all('#app .fx', '''es=>es.map(e=>({href:e.querySelector('a.fxm')?.getAttribute('href'),
    teams:[...e.querySelectorAll('a.fxt')].map(a=>a.getAttribute('href')),mid:e.querySelector('.score')?.innerText.trim(),
    nums:[...e.querySelectorAll('.fxs')].map(s=>s.classList.contains('none')?null:s.innerText.trim()),live:[...e.querySelectorAll('.fxs.lv')].length}))''')
def row(page, mid): return page.locator(f"#app .fx:has(a.fxm[href$='-{mid}'])").first
def edges_ok(page, sel, num_sel, pad_max):   # the two scores sit at the left and right ends of their box
    return page.eval_on_selector(sel, f'''(e)=>{{const r=e.getBoundingClientRect(),n=[...e.querySelectorAll('{num_sel}')].map(x=>x.getBoundingClientRect());
      return n.length===2&&n[0].left-r.left<={pad_max}&&r.right-n[1].right<={pad_max}&&n[0].width>20&&n[1].width>20&&Math.abs(n[0].top-n[1].top)<2}}''')
def no_overflow(page, sel):   # nothing inside sticks out of its box
    return page.eval_on_selector_all(sel, '''es=>es.every(e=>{const r=e.getBoundingClientRect();return [...e.querySelectorAll('*')].every(c=>{const b=c.getBoundingClientRect();
      return !b.width||(b.left>=r.left-1&&b.right<=r.right+1)})})''')
def apart(page, sel, parts):   # the given parts of each box never overlap, and every bit of text and every logo is drawn inside its own part
    return page.eval_on_selector_all(sel, f'''es=>es.map(e=>{{const P={json.dumps(parts)}.flatMap(q=>[...e.querySelectorAll(q)]).filter(x=>x.getBoundingClientRect().width>0),bad=[];
      const hit=(a,b)=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1,inside=(a,b)=>a.left>=b.left-1&&a.right<=b.right+1&&a.top>=b.top-1&&a.bottom<=b.bottom+1;
      // Range rectangles include unused font ascenders and descenders. Measure the ink of the score digits.
      const ctx=document.createElement('canvas').getContext('2d');
      const drawn=x=>{{const out=[],w=document.createTreeWalker(x,NodeFilter.SHOW_TEXT);let t;while(t=w.nextNode()){{if(!t.textContent.trim())continue;const r=document.createRange();r.selectNodeContents(t);
        if(x.matches('.dsc,.fxs')&&/^[0-9]+$/.test(t.textContent.trim())){{
          const b=r.getBoundingClientRect(),cs=getComputedStyle(t.parentElement);
          ctx.font=cs.fontWeight+' '+cs.fontSize+' '+cs.fontFamily;
          const m=ctx.measureText(t.textContent.trim()),base=b.top+m.fontBoundingBoxAscent;
          out.push({{left:b.left,right:b.right,top:base-m.actualBoundingBoxAscent,bottom:base+m.actualBoundingBoxDescent}});
        }}else out.push(...r.getClientRects())}}
        x.querySelectorAll('svg,img,.crest').forEach(c=>out.push(c.getBoundingClientRect()));return out}};
      for(let i=0;i<P.length;i++){{const a=P[i].getBoundingClientRect();
        for(const d of drawn(P[i]))if(!inside(d,a))bad.push('spills out of '+P[i].className+' '+JSON.stringify([d.left-a.left,d.right-a.right,d.top-a.top,d.bottom-a.bottom]));
        for(let j=0;j<P.length;j++){{if(i===j)continue;const b=P[j].getBoundingClientRect();if(j>i&&hit(a,b))bad.push(P[i].className+' / '+P[j].className);
          for(const d of drawn(P[i]))if(hit(d,b))bad.push(P[i].className+' text on '+P[j].className)}}}}
      return [...new Set(bad)]}}).flat()''')
def own_line(page, sel):   # every "(Race)" in sel sits on a line of its own, under the whole team name, lined up with it
    return page.eval_on_selector_all(sel, """es=>es.flatMap(e=>[...e.querySelectorAll('.trace')]).filter(t=>t.getBoundingClientRect().width>0).map(t=>{
      const n=t.parentElement,r=document.createRange();r.setStart(n,0);r.setEndBefore(t);const name=[...r.getClientRects()].filter(x=>x.width>0),tr=t.getBoundingClientRect();
      const nb=Math.max(...name.map(x=>x.bottom)),nl=Math.min(...name.map(x=>x.left)),nr=Math.max(...name.map(x=>x.right));
      const align=getComputedStyle(n).textAlign,lined=align==='center'?Math.abs((nl+nr)/2-(tr.left+tr.width/2))<2:align==='right'||align==='end'?Math.abs(nr-tr.right)<2:Math.abs(nl-tr.left)<2;
      return name.length&&tr.top>=nb-1&&lined?'':n.textContent+' '+align+' '+JSON.stringify([nb,tr.top,nl,nr,tr.left,tr.right])}).filter(Boolean)""")
def click_at(page, loc, fx, fy):
    loc.scroll_into_view_if_needed()
    b = loc.bounding_box(); page.mouse.click(b['x'] + b['width'] * fx, b['y'] + b['height'] * fy); page.wait_for_timeout(300)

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
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'Season 1'})
    T = {'vik': ('Vikings', 'norse', 'Norse'), 'gob': ('Gobbos', 'goblin', 'Goblin'), 'long': ('The Extraordinarily Bloodthirsty Reavers of Tapiola', 'orc', 'Orc'), 'red': ('Reds', 'human', 'Human')}
    for k, (n, rk, r) in T.items(): put(page, f'teams/{k}', {'name': n, 'raceKey': rk, 'race': r, 'rerolls': 0, 'rerollCost': 50, 'fans': 1, 'ownerId': 'own', 'c1': '#aa2222', 'c2': '#ffffff'})
    put(page, 'matches/m1', {'kind': 'league', 'round': 1, 'date': '2026-12-01', 'home': 'vik', 'away': 'gob', 'status': 'played', 'hs': 3, 'as': 1, 'hcas': 2, 'acas': 0, 'winH': 60, 'winA': 40, 'createdAt': 1})
    put(page, 'matches/m2', {'kind': 'league', 'round': 1, 'date': '2026-12-01', 'home': 'long', 'away': 'red', 'status': 'played', 'hs': 10, 'as': 12, 'createdAt': 2})
    put(page, 'matches/m3', {'kind': 'league', 'round': 2, 'date': '2026-12-20', 'home': 'gob', 'away': 'long', 'status': 'scheduled', 'createdAt': 3})
    put(page, 'matches/m4', {'kind': 'league', 'round': 2, 'date': '2026-12-20', 'home': 'red', 'away': 'vik', 'status': 'scheduled', 'createdAt': 4, 'live': {'on': True, 'hs': 1, 'as': 0, 'half': 1, 'turnH': 3, 'turnA': 2}})
    as_user(page, 'own', True, 'fixtures'); page.wait_for_timeout(300)

    # ---------- Matches & Results: every row is score | home | vs | away | score
    R = {r['href']: r for r in rows(page)}
    assert set(R) == {'#match-m1', '#match-m2', '#match-m3', '#live-m4'}, R   # a live match opens the live page, the others the match page
    assert all(r['mid'].lower() == 'vs' for r in R.values()), R   # the middle always reads "vs"
    assert R['#match-m1']['nums'] == ['3', '1'] and R['#match-m1']['teams'] == ['#team-vik', '#team-gob'], R['#match-m1']
    assert R['#match-m2']['nums'] == ['10', '12'], R['#match-m2']
    assert R['#match-m3']['nums'] == [None, None] and R['#match-m3']['teams'] == ['#team-gob', '#team-long'], R['#match-m3']   # not played: no numbers
    assert R['#live-m4']['nums'] == ['1', '0'] and R['#live-m4']['live'] == 2 and 'Live now' in row(page, 'm4').inner_text(), R['#live-m4']   # live: the running score, in red
    assert edges_ok(page, "#app .fx:has(a.fxm[href='#match-m1'])", '.fxs', 18)
    fs = page.eval_on_selector("#app .fx:has(a.fxm[href='#match-m1'])", "e=>[parseFloat(getComputedStyle(e.querySelector('.fxt')).fontSize),parseFloat(getComputedStyle(e.querySelector('.fxs')).fontSize),parseFloat(getComputedStyle(e.querySelector('.score')).fontSize)]")
    assert fs[0] >= 20 and fs[1] >= 32 and fs[2] >= 18, fs   # bigger names, scores and "vs"
    # vs lines up from row to row
    mids = page.eval_on_selector_all('#app .fx .score', 'es=>es.map(e=>{const b=e.getBoundingClientRect();return Math.round(b.left+b.width/2)})')
    assert max(mids) - min(mids) <= 1, mids
    level = page.eval_on_selector_all('#app .fx', "es=>es.map(e=>{const c=[...e.querySelectorAll('.fxt .crest')].map(x=>{const b=x.getBoundingClientRect();return b.top+b.height/2});return c.length===2?Math.abs(c[0]-c[1]):0})")
    assert max(level) < 1.5, level   # both teams' logos on one level
    assert no_overflow(page, '#app .fx') and not apart(page, '#app .fx', ['.fxs', '.fxt', '.score'])
    # the race is under each name, on a line of its own
    assert page.locator('#app .fx .trace').count() == 8 and own_line(page, '#app .fx') == [], own_line(page, '#app .fx')
    # what is under the pointer: the names are team links, everything else is the match link
    page.locator("#app .fx:has(a.fxm[href='#match-m1'])").scroll_into_view_if_needed(); hit = page.eval_on_selector("#app .fx:has(a.fxm[href='#match-m1'])", '''e=>{e.scrollIntoView({block:'center'});const at=el=>{const b=el.getBoundingClientRect();return document.elementFromPoint(b.left+b.width/2,b.top+b.height/2).closest('a')?.getAttribute('href')};
      return {name:at(e.querySelector('.h .fxn')),crest:at(e.querySelector('.a .crest')),score:at(e.querySelector('.fxs')),vs:at(e.querySelector('.score')),meta:at(e.querySelector('.meta'))}}''')
    assert hit == {'name': '#team-vik', 'crest': '#team-gob', 'score': '#match-m1', 'vs': '#match-m1', 'meta': '#match-m1'}, hit
    page.screenshot(path=OUT + '/fx-light.png')
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(150); page.screenshot(path=OUT + '/fx-dark.png')
    page.evaluate('document.documentElement.dataset.theme="light"')
    # real clicks: a name opens the team, the empty part of the row opens the match
    click_at(page, row(page, 'm1').locator('.a .fxn'), .5, .5); assert page.url.endswith('#team-gob'), page.url
    go(page, 'fixtures'); click_at(page, row(page, 'm1'), .5, .92); assert page.url.endswith('#match-m1'), page.url
    go(page, 'fixtures'); click_at(page, row(page, 'm1'), .01, .5); assert page.url.endswith('#match-m1'), page.url   # the left score
    go(page, 'fixtures'); click_at(page, row(page, 'm1').locator('.score'), .5, .5); assert page.url.endswith('#match-m1'), page.url
    go(page, 'fixtures'); click_at(page, row(page, 'm4'), .5, .92); assert page.url.endswith('#live-m4'), page.url
    # keyboard: the match link and both team links can be reached and opened
    go(page, 'fixtures'); page.focus("#app a.fxm[href='#match-m1']"); page.keyboard.press('Tab')
    assert page.evaluate("document.activeElement.getAttribute('href')") == '#team-vik'
    page.keyboard.press('Enter'); page.wait_for_timeout(300); assert page.url.endswith('#team-vik'), page.url
    go(page, 'fixtures'); assert 'Vikings v Gobbos, 3 – 1' in page.inner_text("#app a.fxm[href='#match-m1']")   # what a screen reader hears for the row

    # ---------- the same rows on the home page and on a team page
    go(page, 'home'); page.wait_for_timeout(200)
    hr = rows(page); assert hr and all(r['mid'].lower() == 'vs' and len(r['teams']) == 2 for r in hr), hr
    assert any(r['nums'] == ['3', '1'] for r in hr) and page.locator('#app .fx .trace').count() == 2 * len(hr) and own_line(page, '#app .fx') == []   # the home lists show the races too
    assert no_overflow(page, '#app .fx') and not apart(page, '#app .fx', ['.fxs', '.fxt', '.score']), apart(page, '#app .fx', ['.fxs', '.fxt', '.score'])
    page.locator('#app .fx').first.scroll_into_view_if_needed(); page.screenshot(path=OUT + '/fx-home.png')
    go(page, 'games-vik'); page.wait_for_timeout(200)   # the team's "Matches & treasury" tab
    tr = rows(page); assert len(tr) == 2 and all(r['mid'].lower() == 'vs' for r in tr) and no_overflow(page, '#app .fx') and not apart(page, '#app .fx', ['.fxs', '.fxt', '.score']), tr
    assert {r['href'] for r in tr} == {'#match-m1', '#live-m4'}, tr

    # ---------- match page: big scores at the two ends, "vs" between the teams, team names open the teams
    page.mouse.move(0, 0)  # measure without the crest hover animation
    go(page, 'match-m1'); page.wait_for_timeout(200)
    h = page.locator('#app .big.mhead')
    assert h.locator('.dsc:not(.none)').all_inner_texts() == ['3', '1'] and h.locator('.sc').inner_text().strip().lower() == 'vs'
    assert [a.get_attribute('href') for a in h.locator('a.tn').all()] == ['#team-vik', '#team-gob']
    assert edges_ok(page, '#app .big.mhead', '.dsc', 22)
    big = page.eval_on_selector('#app .big.mhead', "e=>[parseFloat(getComputedStyle(e.querySelector('.dsc')).fontSize),parseFloat(getComputedStyle(e.querySelector('.tn')).fontSize)]")
    assert big[0] >= 60 and big[1] >= 28, big
    assert h.locator('.trace').count() == 2 and own_line(page, '#app .big.mhead, #app .card h3') == [], own_line(page, '#app .big.mhead, #app .card h3')   # the race under each name
    assert no_overflow(page, '#app .big.mhead') and not apart(page, '#app .big.mhead', ['.dsc', '.tn', '.sc']), apart(page, '#app .big.mhead', ['.dsc', '.tn', '.sc'])
    h.screenshot(path=OUT + '/mhead-light.png'); page.screenshot(path=OUT + '/match-light.png')
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(150); page.screenshot(path=OUT + '/match-dark.png'); page.evaluate('document.documentElement.dataset.theme="light"')
    h.locator('a.tn').nth(1).click(); page.wait_for_timeout(300); assert page.url.endswith('#team-gob'), page.url
    page.mouse.move(0, 0)
    go(page, 'match-m2'); assert page.locator('#app .big.mhead .dsc:not(.none)').all_inner_texts() == ['10', '12'] and no_overflow(page, '#app .big.mhead') and not apart(page, '#app .big.mhead', ['.dsc', '.tn', '.sc'])
    assert own_line(page, '#app .big.mhead') == [], own_line(page, '#app .big.mhead')   # a long name wraps, then the race
    page.locator('#app .big.mhead').screenshot(path=OUT + '/mhead-long.png')
    go(page, 'match-m3'); page.wait_for_timeout(200)   # not played yet: no numbers, and it says so
    assert page.locator('#app .big.mhead .dsc:not(.none)').count() == 0 and 'Not played yet' in page.inner_text('#app .big.mhead .meta') and page.inner_text('#app .big.mhead .sc').strip().lower() == 'vs'
    assert no_overflow(page, '#app .big.mhead') and not apart(page, '#app .big.mhead', ['.dsc', '.tn', '.sc'])
    # ---------- home "Latest result": the same layout; the names open the teams, the rest of the box opens the match
    go(page, 'home'); page.wait_for_timeout(200)
    hb = page.locator('#app .big.hres')
    hb.scroll_into_view_if_needed(); page.wait_for_timeout(100)
    assert hb.locator('.dsc').all_inner_texts() == ['10', '12'] and hb.locator('.sc').inner_text().strip().lower() == 'vs', hb.inner_text()
    assert [a.get_attribute('href') for a in hb.locator('a.tn').all()] == ['#team-long', '#team-red'] and hb.locator('a.fxm').get_attribute('href') == '#match-m2'
    assert edges_ok(page, '#app .big.hres', '.dsc', 22) and no_overflow(page, '#app .big.hres') and not apart(page, '#app .big.hres', ['.dsc', '.tn', '.sc'])
    assert hb.locator('.trace .tr-r').all_inner_texts() == ['(Orc)', '(Human)'] and ['0-0-1', '1L'] == hb.locator('.trace').nth(0).locator('.tr-stat span').all_inner_texts() and ['1-0-0', '1W'] == hb.locator('.trace').nth(1).locator('.tr-stat span').all_inner_texts() and own_line(page, '#app .big.hres') == [], (hb.locator('.trace').all_inner_texts(), own_line(page, '#app .big.hres'))
    hit = page.eval_on_selector('#app .big.hres', '''e=>{const at=el=>{const b=el.getBoundingClientRect();return document.elementFromPoint(b.left+b.width/2,b.top+b.height/2).closest('a')?.getAttribute('href')};
      return [at(e.querySelector('.tn.r .tnn')),at(e.querySelector('.tn:not(.r) .crest')),at(e.querySelector('.dsc')),at(e.querySelector('.sc')),at(e.querySelector('.meta'))]}''')
    assert hit == ['#team-long', '#team-red', '#match-m2', '#match-m2', '#match-m2'], hit
    hb.screenshot(path=OUT + '/home-latest.png')
    click_at(page, hb, .5, .93); assert page.url.endswith('#match-m2'), page.url
    # ---------- live scoreboard: the running score at the two ends
    put(page, 'matches/m4/events/e1', {'t': 'td', 'team': 'a', 'at': 1, 'half': 1})
    put(page, 'matches/m4/events/e2', {'t': 'td', 'team': 'a', 'at': 2, 'half': 1})
    go(page, 'live-m4'); page.wait_for_timeout(400)
    lb = page.locator('#app .big.live')
    lb.scroll_into_view_if_needed()
    assert lb.locator('.dsc').all_inner_texts() == ['0', '2'] and lb.locator('.sc').inner_text().strip().lower() == 'vs', lb.inner_text()
    assert [a.get_attribute('href') for a in lb.locator('a.tn').all()] == ['#team-red', '#team-vik']
    assert edges_ok(page, '#app .big.live', '.dsc', 22) and no_overflow(page, '#app .big.live') and not apart(page, '#app .big.live', ['.dsc', '.tn', '.sc'])
    assert lb.locator('.trace').count() == 2 and own_line(page, '#app .big.live') == [], own_line(page, '#app .big.live')
    lb.screenshot(path=OUT + '/live-board.png')

    # ---------- phone
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(200)
    go(page, 'fixtures'); page.wait_for_timeout(200)
    assert page.evaluate('document.documentElement.scrollWidth') <= 390
    assert no_overflow(page, '#app .fx') and not apart(page, '#app .fx', ['.fxs', '.fxt', '.score']) and edges_ok(page, "#app .fx:has(a.fxm[href='#match-m1'])", '.fxs', 14) and edges_ok(page, "#app .fx:has(a.fxm[href='#match-m2'])", '.fxs', 14)
    page.locator("#app .fx:has(a.fxm[href='#match-m2'])").scroll_into_view_if_needed(); hit = page.eval_on_selector("#app .fx:has(a.fxm[href='#match-m2'])", '''e=>{e.scrollIntoView({block:'center'});const at=el=>{const b=el.getBoundingClientRect();return document.elementFromPoint(b.left+b.width/2,b.top+b.height/2).closest('a')?.getAttribute('href')};
      return [at(e.querySelector('.h .fxn')),at(e.querySelector('.a .crest')),at(e.querySelector('.meta'))]}''')
    assert hit == ['#team-long', '#team-red', '#match-m2'], hit
    assert own_line(page, '#app .fx') == [], own_line(page, '#app .fx')
    page.screenshot(path=OUT + '/fx-390.png', full_page=True)
    for mid in ['m1', 'm2', 'm3']:
        go(page, f'match-{mid}'); page.wait_for_timeout(150)
        assert page.evaluate('document.documentElement.scrollWidth') <= 390 and no_overflow(page, '#app .big.mhead') and not apart(page, '#app .big.mhead', ['.dsc', '.tn', '.sc']) and own_line(page, '#app .big.mhead, #app .card h3') == [], mid
        cols = page.eval_on_selector('#app .big.mhead', "e=>getComputedStyle(e).gridTemplateColumns.split(' ').length"); assert cols == 5, cols   # still side by side on a phone
    go(page, 'match-m1'); assert edges_ok(page, '#app .big.mhead', '.dsc', 14)
    go(page, 'home'); page.wait_for_timeout(200); assert edges_ok(page, '#app .big.hres', '.dsc', 14) and not apart(page, '#app .big.hres', ['.dsc', '.tn', '.sc'])
    assert own_line(page, '#app .big.hres, #app .fx') == [], own_line(page, '#app .big.hres, #app .fx')
    page.locator('#app .big.hres').screenshot(path=OUT + '/home-latest-390.png')
    go(page, 'live-m4'); page.wait_for_timeout(400)   # the phone match-flow layout
    assert page.evaluate('document.documentElement.dataset.flow') == 'live'
    assert page.eval_on_selector('#app .big.live', "e=>getComputedStyle(e).gridTemplateColumns.split(' ').length") == 5
    assert edges_ok(page, '#app .big.live', '.dsc', 14) and no_overflow(page, '#app .big.live') and not apart(page, '#app .big.live', ['.dsc', '.tn', '.sc'])
    assert page.evaluate('document.documentElement.scrollWidth') <= 390 and own_line(page, '#app .big.live') == []
    page.locator('#app .big.live').screenshot(path=OUT + '/live-board-390.png')
    page.locator('#app .big.mhead').screenshot(path=OUT + '/mhead-390.png')
    go(page, 'match-m2'); page.locator('#app .big.mhead').screenshot(path=OUT + '/mhead-long-390.png')
    page.evaluate('document.documentElement.dataset.theme="dark"'); go(page, 'fixtures'); page.wait_for_timeout(150); page.screenshot(path=OUT + '/fx-dark-390.png')
    b.close()
print('ERRORS', errors)
