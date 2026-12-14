# One-off friendlies between team lists (added with Add match, played on their own page), the Flowing Funds pool, corrected inducements and the frosted roster tables.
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

def money(page, tid):   # the treasury as the team page shows it
    if not page.url.endswith('#team-' + tid): go(page, 'team-' + tid); page.wait_for_timeout(150)
    v = page.eval_on_selector_all('#app .tile', "ts=>ts.filter(t=>/Treasury/.test(t.querySelector('.k')?.innerText||'')).map(t=>t.querySelector('.v').innerText)")
    assert len(v) == 1, v
    return int(v[0].replace(',', '').replace('k', '').replace('−', '-').strip())
def head(page): return page.eval_on_selector('#app .teamhead', '''e=>{const r=e.querySelector('.thrank'),b=e.getBoundingClientRect(),rb=r?.getBoundingClientRect(),tr=r?.querySelector('.trophy path');
    return {rank:r?.querySelector('b').innerText||null,trophy:tr?tr.getAttribute('fill'):null,right:r?Math.round(b.right-rb.right):null,race:e.querySelector('.racelink')?.innerText.replace('›','').trim(),
      href:e.querySelector('a.racelink')?.getAttribute('href')||null,raceFs:parseFloat(getComputedStyle(e.querySelector('.racelink')).fontSize)}}''')


def txt(sel): return page.inner_text(sel)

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
    put(page, 'members/c1', {'name': 'Coach One', 'createdAt': 2}); put(page, 'roles/c1', {'role': 'coach'})
    put(page, 'members/c2', {'name': 'Coach Two', 'createdAt': 3}); put(page, 'roles/c2', {'role': 'coach'})
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'Season 1'})
    from datetime import date, timedelta
    D = lambda n: (date.today() + timedelta(days=n)).isoformat()
    for i, (k, n, rk, r, o) in enumerate([('t1', 'Vikings', 'norse', 'Norse', 'own'), ('t2', 'Gobbos', 'goblin', 'Goblin', 'c1')]):
        put(page, f'teams/{k}', {'name': n, 'raceKey': rk, 'race': r, 'rerolls': 0, 'rerollCost': 60, 'fans': 1, 'ownerId': o, 'c1': '#aa2222', 'c2': '#ffffff', 'createdAt': i})
    for i, (pid, tid, n) in enumerate([('p1', 't1', 'Bjorn'), ('p2', 't2', 'Snik')]):
        put(page, f'players/{pid}', {'teamId': tid, 'name': n, 'pos': 'Lineman', 'num': i + 1, 'cost': 50, 'createdAt': i})
    put(page, 'matches/m1', {'kind': 'league', 'round': 1, 'date': D(-5), 'home': 't1', 'away': 't2', 'status': 'played', 'hs': 2, 'as': 1, 'hcas': 0, 'acas': 0, 'createdAt': 1})
    put(page, 'matches/m2', {'kind': 'league', 'round': 2, 'date': D(4), 'home': 't2', 'away': 't1', 'status': 'scheduled', 'createdAt': 2})
    LP = lambda n: [{'pos': n, 'name': f'P{i}', 'skills': []} for i in range(11)]
    put(page, 'lists/l1', {'name': 'Euro Vikings', 'coach': 'Boss', 'race': 'norse', 'rules': 'eb26', 'players': LP('Norse Raider'), 'ownerId': 'own', 'createdAt': 1, 'updatedAt': 1})
    put(page, 'lists/l2', {'name': 'Cup Gobbos', 'coach': 'Coach One', 'race': 'goblin', 'rules': 'wc27', 'players': LP('Goblin Lineman'), 'ownerId': 'c1', 'createdAt': 2, 'updatedAt': 2})
    put(page, 'lists/l3', {'name': 'Rotters', 'coach': 'Coach Two', 'race': 'shambling-undead', 'rules': 'eb26', 'players': [], 'ownerId': 'c2', 'createdAt': 3, 'updatedAt': 3})
    as_user(page, 'own', True, 'fixtures'); page.wait_for_timeout(300)

    # ---------- one-off friendlies are added with "Add match", type "One-off friendly", and only team lists can be picked
    assert page.locator('#app .lfxbox').count() == 0   # nothing to show yet
    page.click('#app [data-act=addMatch]'); page.wait_for_timeout(200); assert dlg(page)
    kinds = page.eval_on_selector_all('#dlgForm [name=kind] option', 'os=>os.map(o=>o.value)'); assert kinds == ['league', 'friendly', 'lists'], kinds
    assert page.locator('#dlgForm [name=lhome]').is_hidden() and page.locator('#dlgForm [name=home]').is_visible()
    fill(page, {'kind': 'lists'})
    assert page.locator('#dlgForm [name=lhome]').is_visible() and page.locator('#dlgForm [name=home]').is_hidden() and page.locator('#dlgForm [name=round]').is_hidden()
    opts = page.eval_on_selector_all('#dlgForm [name=lhome] option', 'os=>os.map(o=>o.textContent)')
    assert opts[1].startswith('Euro Vikings — Norse, EuroBowl 2026 (Boss)') and len(opts) == 4 and not any('Vikings' == o or 'Gobbos' == o for o in opts), opts   # your own lists first, no league teams
    fill(page, {'lhome': 'l1', 'laway': 'l1'}); submit(page); assert dlg(page) and "A list can't play itself." in txt('#dmsg')
    fill(page, {'laway': 'l2', 'date': D(-2)}); submit(page); page.wait_for_timeout(300)
    assert not dlg(page) and '#lfx-' in page.url, page.url
    fid = page.url.split('#lfx-')[1]
    doc = store(page, 'matches')[fid]
    assert doc['kind'] == 'lists' and doc['home'] == 'l1' and doc['away'] == 'l2' and doc['status'] == 'scheduled' and doc['by'] == 'own' and doc['date'] == D(-2), doc
    assert doc['homeName'] == 'Euro Vikings' and doc['awayRace'] == 'goblin' and doc['awayCoach'] == 'Coach One', doc
    t = text(page)
    for want in ['TEAM LIST ONE-OFF', 'Euro Vikings', 'Cup Gobbos', '(Goblin)', 'Coach One', 'World Cup 2027', 'Not played yet']: assert want in t, (want, t[:900])
    assert "doesn't count for the league" not in t and 'no MVP, injuries' not in t
    assert page.locator('#app .lfxhead .dsc.none').count() == 2 and page.locator('#app [data-act=lfxStart]').count() == 1
    assert page.locator('#app .lfxcard a[href="#block-l1"]').count() == 1   # each side's stat block, one tap away
    assert 'pitch-bg.webp' in page.evaluate("getComputedStyle(document.querySelector('.bgart'),'::before').backgroundImage")
    assert page.locator('#tabs a[href="#fixtures"][aria-current=page]').count() == 1

    # ---------- play it: full live match layout (touchdowns, casualties, lore, HUD), then end it (no post-game / SPP)
    page.click('#app [data-act=lfxStart]'); page.wait_for_timeout(300)
    assert store(page, 'matches')[fid]['status'] == 'live' and page.locator('#app .big.live .livepill').count() >= 1
    assert "doesn't count for the league" not in text(page)
    page.click('#app [data-act=ev][data-k=td][data-s=h]'); page.wait_for_timeout(200)
    po = page.eval_on_selector_all('#dlgForm [name=pid] option', 'os=>os.map(o=>o.textContent)'); assert po[0].startswith('Unknown') and po[1] == '#1 P0' and len(po) == 12, po
    fill(page, {'pid': '#4 P3'}); submit(page); page.wait_for_timeout(250)
    page.click('#app [data-act=ev][data-k=td][data-s=h]'); page.wait_for_timeout(200); submit(page); page.wait_for_timeout(250)   # unknown scorer
    page.click('#app [data-act=ev][data-k=td][data-s=a]'); page.wait_for_timeout(200); submit(page); page.wait_for_timeout(250)
    page.click('#app [data-act=ev][data-k=cas][data-s=h]'); page.wait_for_timeout(200)
    assert page.locator('#dlgForm [name=spp]').count() == 0   # no SPP checkbox on team-list friendlies
    fill(page, {'pid': '#2 P1'}); submit(page); page.wait_for_timeout(250)
    page.click('#app [data-act=ev][data-k=cas][data-s=h]'); page.wait_for_timeout(200); submit(page); page.wait_for_timeout(250)
    doc = store(page, 'matches')[fid]; assert (doc['hs'], doc['as'], doc['hcas'], doc['acas']) == (2, 1, 2, 0) and len(doc['ev']) == 5, doc
    sc = page.eval_on_selector_all('#app .big.live .dsc', 'es=>es.map(e=>e.innerText)')
    assert sc == ['2', '1'], sc
    assert 'Touchdown Euro Vikings – #4 P3' in txt('#app .feed')
    page.screenshot(path=OUT + '/lfx-live.png', full_page=True)
    page.set_viewport_size({'width': 390, 'height': 844}); page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(200)
    assert page.evaluate('document.documentElement.scrollWidth') <= 390; page.screenshot(path=OUT + '/lfx-live-390-dark.png', full_page=True)
    page.set_viewport_size({'width': 1280, 'height': 900}); page.evaluate('document.documentElement.dataset.theme="light"')
    # a mistake: remove the last casualty from the feed (newest first)
    page.locator('#app .feed [data-act=evDel]').first.click(); page.wait_for_timeout(250)
    doc = store(page, 'matches')[fid]; assert doc['hcas'] == 1 and len(doc['ev']) == 4, doc
    # it's on the Matches page and the home page as being played
    go(page, 'fixtures'); assert 'being played' in ' '.join(page.locator('#app .lfxbox').all_inner_texts()) and page.locator('#app .lfxbox .livepill').count() == 1
    go(page, 'lfx-' + fid); page.click('#app [data-act=lfxEnd]'); page.wait_for_timeout(200); submit(page); page.wait_for_timeout(300)
    doc = store(page, 'matches')[fid]; assert doc['status'] == 'played' and doc['hs'] == 2 and doc['as'] == 1, doc
    t = text(page); assert 'FINAL' in t and 'Casualties' in t and '#4 P3' in t and '#2 P1' in t and page.locator('#app [data-act=ev]').count() == 0, t[:1200]
    page.screenshot(path=OUT + '/lfx-page.png', full_page=True)

    # ---------- in Past matches, grouped together with league results by date
    page.click('#app .back'); page.wait_for_timeout(300); assert page.url.endswith('#fixtures'), page.url
    rows = page.locator('#fxPast .round .fx.lfx'); assert rows.count() == 1
    r0 = rows.first.inner_text(); assert 'Euro Vikings' in r0 and 'Cup Gobbos' in r0 and 'team list one-off' in r0.lower(), r0
    assert page.locator('#fxPast .round').count() == 1 and page.locator('#fxPast [data-act=lfxAdd]').count() == 0
    assert page.locator('#fxPast .round .fx').count() == 2 and page.locator('#fxUp .fx').count() == 1
    bg = page.eval_on_selector('#app .lfx .fxs', 'e=>getComputedStyle(e).backgroundColor'); assert bg == 'rgb(179, 134, 20)', bg
    assert page.get_attribute('#app .lfx .fxt', 'href') == '#list-l1'
    page.locator('#fxPast .round').first.screenshot(path=OUT + '/lfx-matches.png')
    page.select_option('#fxStatus', 'scheduled'); page.wait_for_timeout(200); assert page.locator('#app .fx.lfx').count() == 0
    page.select_option('#fxStatus', 'all'); page.select_option('#fxTeam', 't1'); page.wait_for_timeout(200); assert page.locator('#app .fx.lfx').count() == 0   # a league team picked: league games only
    page.select_option('#fxTeam', ''); page.wait_for_timeout(200)

    # ---------- the league's numbers never see them; the home page lists the game among the latest results
    go(page, 'standings'); t = text(page); assert 'Euro Vikings' not in t and 'Cup Gobbos' not in t
    assert page.evaluate("[...document.querySelectorAll('#app table tbody tr')].map(r=>r.innerText).join('|')").count('Vikings') >= 1
    for h in ['records', 'leaders', 'team-t1', 'teams']:
        go(page, h); t = page.evaluate("(()=>{const a=document.querySelector('#app').cloneNode(true);a.querySelectorAll('.hblk').forEach(b=>{if(/Recent changes/.test(b.textContent))b.remove()});return a.textContent})()")   # the change log may name it
        assert 'Euro Vikings' not in t and 'Something went wrong' not in t, h
    go(page, 'home')   # the league's touchdown and casualty tiles count m1 only (2+1 and 0)
    assert page.evaluate("[...document.querySelectorAll('#app .hblk[data-k=stats] .tile')].find(t=>/Touchdowns/.test(t.textContent)).querySelector('.v').innerText") == '3'
    assert page.evaluate("[...document.querySelectorAll('#app .hblk[data-k=stats] .tile')].find(t=>/Casualties/.test(t.textContent)).querySelector('.v').innerText") == '0'
    assert page.locator('#app .fx.lfx').count() == 1 and 'Euro Vikings' in page.inner_text('#app .fx.lfx')
    nl = page.evaluate("document.querySelector('#tabs a[href=\"#fixtures\"]').textContent"); assert 'Matches' in nl

    # ---------- the list pages don't carry a friendlies section any more
    go(page, 'list-l1'); t = text(page); assert 'Friendlies played' not in t and 'friendl' not in t.lower() and page.locator('#app .lfxbox').count() == 0, t[-1500:]

    # ---------- a second one, entered straight as a final score from the match page
    go(page, 'fixtures'); page.click('#app [data-act=addMatch]'); page.wait_for_timeout(200)
    fill(page, {'kind': 'lists', 'lhome': 'l3', 'laway': 'l1', 'date': D(10)}); submit(page); page.wait_for_timeout(300)
    fid2 = page.url.split('#lfx-')[1]; assert store(page, 'matches')[fid2]['status'] == 'scheduled'
    go(page, 'home'); assert page.locator('#app .fx.lfx').count() == 2   # coming up and latest results
    go(page, 'lfx-' + fid2); page.click('#app [data-act=lfxEdit]'); page.wait_for_timeout(200)
    fill(page, {'hs': '2'}); submit(page); assert 'Fill in both scores' in txt('#dmsg')
    fill(page, {'as': '2', 'hcas': '1', 'notes': 'Warm-up for the EuroBowl.'}); submit(page); page.wait_for_timeout(300)
    doc = store(page, 'matches')[fid2]; assert doc['status'] == 'played' and (doc['hs'], doc['as'], doc['hcas']) == (2, 2, 1), doc
    assert 'Warm-up for the EuroBowl.' in text(page)
    # and back to "not played" by clearing the score
    page.click('#app [data-act=lfxEdit]'); page.wait_for_timeout(200); fill(page, {'hs': '', 'as': ''}); submit(page); page.wait_for_timeout(300)
    assert store(page, 'matches')[fid2]['status'] == 'scheduled' and page.locator('#app [data-act=lfxStart]').count() == 1

    # ---------- who can play and change them: the person who added it, either list's owner, admins
    as_user(page, 'c1', False, 'lfx-' + fid)   # owns Cup Gobbos
    assert page.locator('#app [data-act=lfxEdit]').count() == 1 and page.locator('#app [data-act=lfxDel]').count() == 1
    as_user(page, 'c2', False, 'lfx-' + fid)   # owns neither list
    assert page.locator('#app [data-act=lfxEdit]').count() == 0 and page.locator('#app [data-act=lfxDel]').count() == 0
    go(page, 'lfx-' + fid2); assert page.locator('#app [data-act=lfxStart]').count() == 1   # owns Rotters (home)
    go(page, 'fixtures'); page.click('#app [data-act=addMatch]'); page.wait_for_timeout(200)   # every coach can add one
    assert page.eval_on_selector_all('#dlgForm [name=kind] option', 'os=>os.map(o=>o.value)') == ['friendly', 'lists']; page.keyboard.press('Escape'); page.wait_for_timeout(200)
    as_user(page, 'own', True, 'lfx-' + fid)

    # ---------- delete, then undo
    page.click('#app [data-act=lfxDel]'); page.wait_for_timeout(200); submit(page); page.wait_for_timeout(300)
    assert fid not in store(page, 'matches') and page.url.endswith('#fixtures')
    page.click('#undoBtn'); page.wait_for_timeout(400); assert store(page, 'matches')[fid]['kind'] == 'lists'

    # ---------- a list that's deleted later still reads right in its games
    page.evaluate("window.claude.use('db').then(db=>db.doc('lists/l2').delete())"); page.wait_for_timeout(200)
    go(page, 'lfx-' + fid); t = text(page); assert 'Cup Gobbos' in t and 'This list has been deleted.' in t and '(Goblin)' in t, t[:900]
    go(page, 'fixtures'); assert 'Cup Gobbos' in page.locator('#fxPast .round').first.inner_text()

    # ---------- backups include them, the calendars don't
    go(page, 'league'); page.locator('#app [data-act=export]').first.click(); page.wait_for_timeout(400)
    bk = json.loads(page.evaluate('window.__saved[window.__saved.length-1].data'))
    assert {fid, fid2} <= {m['id'] for m in bk['matches']} and 'm1' in {m['id'] for m in bk['matches']}
    go(page, 'fixtures'); page.click('#app [data-act=calAdd][data-id="league"]'); page.wait_for_timeout(200)
    page.locator('#dlgForm [data-act=calFile]').first.click(); page.wait_for_timeout(300)
    ics = page.evaluate('window.__saved[window.__saved.length-1].data'); assert ics.count('BEGIN:VEVENT') == 2 and 'Euro Vikings' not in ics, ics
    page.keyboard.press('Escape')

    # ---------- dark mode and a phone
    page.evaluate('document.documentElement.dataset.theme="dark"'); go(page, 'lfx-' + fid); page.wait_for_timeout(200)
    page.screenshot(path=OUT + '/lfx-page-dark.png', full_page=True)
    go(page, 'fixtures'); page.locator('#fxPast .round').first.screenshot(path=OUT + '/lfx-matches-dark.png')
    page.evaluate('document.documentElement.dataset.theme="light"')
    page.set_viewport_size({'width': 390, 'height': 844}); go(page, 'fixtures'); page.wait_for_timeout(250)
    assert page.evaluate('document.documentElement.scrollWidth') <= 390
    page.locator('#fxPast .round').first.screenshot(path=OUT + '/lfx-matches-390.png')
    go(page, 'lfx-' + fid); page.wait_for_timeout(200); assert page.evaluate('document.documentElement.scrollWidth') <= 390
    page.screenshot(path=OUT + '/lfx-page-390.png', full_page=True)
    page.set_viewport_size({'width': 1280, 'height': 900})

    # ---------- inducements as checked against the rulesets
    go(page, 'list-l3'); t = text(page)   # Shambling Undead, EuroBowl: Mortuary Assistant, but no Wandering Apothecaries
    assert page.is_disabled('[data-act=lInd][data-k=wapo][data-d="1"]') and 'not for teams that can’t hire an Apothecary' in page.text_content('#app') and not page.is_disabled('[data-act=lInd][data-k=mortuary][data-d="1"]'), t[-1500:]
    for race, want in [('ogre', 'Riotous Rookies (150k, 0-1)'), ('halfling', 'Halfling Master Chef (100k, 0-1)'), ('gnome', 'Halfling Master Chef (300k, 0-1)'), ('snotling', 'Bribes (50k, 0-6)'), ('human', 'Dodgy League Rep (120k, 0-1)')]:
        put(page, 'lists/x', {'name': race, 'race': race, 'rules': 'eb26', 'players': [], 'ownerId': 'own', 'createdAt': 9, 'updatedAt': 9})
        go(page, 'lists'); go(page, 'list-x'); assert want in text(page), (race, want)
        if race == 'human': assert not page.is_disabled('[data-act=lInd][data-k=wapo][data-d="1"]')

    # ---------- Flowing Funds: one pool for both budgets (Norse: tier 4, 1100k + 190k Skill Gold + 30k)
    go(page, 'list-l1')
    def setstaff(k, target):
        while int(page.inner_text(f'#l-{k}')) < target:
            page.click(f'[data-act=lStaff][data-k={k}][data-d="1"]'); page.wait_for_timeout(80)
        while int(page.inner_text(f'#l-{k}')) > target:
            page.click(f'[data-act=lStaff][data-k={k}][data-d="-1"]'); page.wait_for_timeout(80)
    tiles = lambda: page.eval_on_selector_all('#app .tile .v', 'es=>es.map(e=>e.innerText.replace(/\\n/g,""))')
    assert tiles()[:3] == ['550/1100k', '0/190k', '0/30k'], tiles()
    assert page.locator('#l-ff').count() == 0
    setstaff('rr', 8); page.wait_for_timeout(120)                                               # Norse re-rolls 60k: +480 = 1030k (70k team + 30k FF = 100k avail)
    assert page.is_disabled('[data-act=lInd][data-k=chef][data-d="1"]')                         # 300k Chef > 100k avail
    page.click('[data-act=lAdd][data-i="5"]'); page.wait_for_timeout(150)                       # Yhetee +140 = 1170k (70k over, 40k past 30k FF)
    t = text(page); assert 'Over budget: 70k over the team budget, 70k in all, but Flowing Funds only cover 30k.' in t, t[:1500]
    assert page.is_disabled('[data-act=lInd][data-k=kegs][data-d="1"]') and page.is_disabled('[data-act=lStaff][data-k=ch][data-d="1"]')
    page.click('[data-act=lDel][data-i="11"]'); page.wait_for_timeout(150)                      # back to 1030k (100k avail)
    page.click('[data-act=lInd][data-k=kegs][data-d="1"]'); page.wait_for_timeout(150)          # +50 = 1080k (20k team + 30k FF = 50k avail)
    setstaff('ac', 4); setstaff('ch', 1); page.wait_for_timeout(120)                            # +50 = 1130k: 30 over (0k avail)
    assert page.is_disabled('[data-act=lInd][data-k=kegs][data-d="1"]')                         # out of gold: can't buy another keg
    v = tiles(); t = text(page); assert v[0] == '1130/1100k' and v[2] == '30/30k' and 'Over budget' not in t and '30k of the 30k Flowing Funds used (30k over the team budget).' in t, (v, t[:1200])
    page.wait_for_timeout(1300)
    page.click('[data-act=lPrint]'); page.wait_for_timeout(300)
    sh = page.evaluate('window.__saved[window.__saved.length-1].data'); assert '30k of 30k used' in sh
    page.evaluate("navigator.clipboard.writeText=async t=>{window.__clip=t}")
    page.click('[data-act=lCopy]'); page.wait_for_timeout(200); assert 'Flowing Funds 30/30k' in page.evaluate('window.__clip')

    # ---------- solid, flat panels behind the roster tables (the frosted glass look was retired for flat surfaces)
    page.locator('#app .ltab').scroll_into_view_if_needed()
    fr = page.eval_on_selector('#app .ltab', '''e=>{const f=e.closest(".frost"),s=getComputedStyle(f);let c=e;while(c&&/rgba\\(0, 0, 0, 0\\)|transparent/.test(getComputedStyle(c).backgroundColor))c=c.parentElement;
      return [s.backdropFilter,s.backgroundImage,c?getComputedStyle(c).backgroundColor:'',!!(c&&c.closest('#app')&&c.classList.contains('card'))]}''')
    assert fr[0] == 'none' and fr[1] == 'none' and fr[2].startswith('rgb(') and fr[3], fr   # an opaque card behind the table
    page.locator('#app .frost').screenshot(path=OUT + '/frost-list.png')
    page.evaluate("localStorage.setItem('bb.rosterMode','table')"); go(page, 'team-t1'); page.reload(); page.wait_for_timeout(500)
    assert page.locator('#app .frost table').count() >= 1 and page.eval_on_selector('#app .frost', 'e=>getComputedStyle(e).backdropFilter') == 'none'
    page.locator('#app .frost').first.screenshot(path=OUT + '/frost-team.png')
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(150); page.locator('#app .frost').first.screenshot(path=OUT + '/frost-team-dark.png'); page.evaluate('document.documentElement.dataset.theme="light"')
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(200); page.screenshot(path=OUT + '/frost-team-390.png', full_page=True)
    b.close()
print('ERRORS', errors)
