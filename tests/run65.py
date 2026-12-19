# Team-list friendly full live match layout (stats, lore log with photos, timeline, no SPP, no explanation text)
# + full-screen utilization and large touch-friendly controls across Pre-game, Live, and Post-game on desktop, tablet & mobile.
import os as _os
REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.path.join(REPO, 'tests', 'out'); _os.makedirs(OUT, exist_ok=True)
SCRATCH = _os.environ.get('SCRATCH_DIR', OUT); _os.makedirs(SCRATCH, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
import re, json, base64
from playwright.sync_api import sync_playwright

PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []

# Tiny 2x2 valid PNG for photo upload testing
TINY_PNG = base64.b64decode(
    'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAEklEQVR42mP8z8BQzwAEjDAGACcBA/+7X6oAAAAASUVORK5CYII='
)
TEST_IMG = _os.path.join(OUT, 'run65-test.png')
with open(TEST_IMG, 'wb') as f:
    f.write(TINY_PNG)

def go(page, h):
    page.goto(PAGE + '#' + h)
    page.wait_for_timeout(260)

def as_user(page, uid, owner, h='home'):
    st = page.evaluate('window.__store?Object.fromEntries(window.__store.entries()):{}')
    page.add_init_script('window.__seed=' + json.dumps({'store': st, 'uid': uid, 'owner': owner}))
    page.goto(PAGE + '#' + h)
    page.reload()
    page.wait_for_timeout(420)
    page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')

def put(page, path, obj):
    page.evaluate("([p,o])=>window.claude.use('db').then(db=>db.doc(p).set(o))", [path, obj])
    page.wait_for_timeout(25)

def store(page, col):
    d = page.evaluate('Object.fromEntries([...window.__store.entries()])')
    return {k[len(col) + 1:]: v for k, v in d.items() if k.startswith(col + '/') and k.count('/') == col.count('/') + 1}

def fill(page, values):
    for name, val in values.items():
        loc = page.locator(f'#dlgForm [name="{name}"]')
        t = loc.get_attribute('type')
        tag = loc.evaluate('e=>e.tagName')
        if t == 'checkbox':
            if bool(val) != loc.is_checked():
                loc.click()
        elif tag == 'SELECT':
            loc.select_option(val)
        else:
            loc.fill(str(val))

def submit(page):
    page.click('#dsub')
    page.wait_for_timeout(320)

def check_no_overflow(page, vw, label):
    sw = page.evaluate('document.documentElement.scrollWidth')
    assert sw <= vw + 1, f'{label}: horizontal overflow scrollWidth={sw} > {vw}'

def check_min_btns(page, min_h, label, ignore_sel=''):
    bad = page.evaluate('''([minH, ign])=>{
      return [...document.querySelectorAll('#app .btn')].filter(b=>{
        if(ign && b.matches(ign)) return false;
        const cs=getComputedStyle(b), r=b.getBoundingClientRect();
        return cs.display!=='none' && cs.visibility!=='hidden' && r.width>0 && r.height>0 && r.height < minH - 0.5;
      }).map(b=>({txt:b.innerText.trim(), cls:b.className, h:Math.round(b.getBoundingClientRect().height)}));
    }''', [min_h, ignore_sel])
    assert not bad, f'{label}: buttons smaller than {min_h}px: {bad}'

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 1440, 'height': 900})
    ctx.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx.add_init_script(path=REPO + '/tests/mock.js')
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.on('console', lambda m: errors.append('console: ' + m.text) if (m.type == 'error' and 'ERR_FAILED' not in m.text) or 'FSCHECK' in m.text else None)

    page.goto(PAGE); as_user(page, 'own', True)
    put(page, 'members/own', {'name': 'Boss', 'owner': True, 'createdAt': 1})
    put(page, 'members/u1', {'name': 'Kalle', 'createdAt': 2}); put(page, 'roles/u1', {'role': 'coach'})
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'Season 1', 'started': True})

    # League teams & match for Pre-game / Live / Post-game ergonomics checks
    put(page, 'teams/t1', {'name': 'Reikland Reavers', 'raceKey': 'human', 'race': 'Human', 'rerolls': 3, 'rerollCost': 50, 'fans': 2, 'apothecary': True, 'ownerId': 'own', 'c1': '#aa2222', 'c2': '#ffffff'})
    put(page, 'teams/t2', {'name': 'Orcland Raiders', 'raceKey': 'orc', 'race': 'Orc', 'rerolls': 2, 'rerollCost': 60, 'fans': 2, 'apothecary': False, 'ownerId': 'u1', 'c1': '#1f6e3c', 'c2': '#ffffff'})
    put(page, 'ledger/l1', {'teamId': 't1', 'amount': 100, 'note': 'Start', 'date': '2026-12-01', 'at': 1})
    put(page, 'ledger/l2', {'teamId': 't2', 'amount': 100, 'note': 'Start', 'date': '2026-12-01', 'at': 1})
    for i in range(11):
        put(page, f'players/h{i}', {'teamId': 't1', 'num': i+1, 'name': f'Hans {i+1}', 'pos': 'Human Lineman', 'posKey': 'Human Lineman', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 50, 'skills': '', 'status': 'active', 'adv': [], 'sppAdj': 0, 'createdAt': i})
        put(page, f'players/a{i}', {'teamId': 't2', 'num': i+1, 'name': f'Grom {i+1}', 'pos': 'Orc Lineman', 'posKey': 'Orc Lineman', 'ma': 5, 'st': 3, 'ag': 3, 'pa': 4, 'av': 10, 'cost': 50, 'skills': 'Animosity (Orc Linemen)', 'status': 'active', 'adv': [], 'sppAdj': 0, 'createdAt': i})
    put(page, 'matches/m1', {'kind': 'league', 'round': 1, 'date': '2026-12-10', 'home': 't1', 'away': 't2', 'status': 'scheduled', 'createdAt': 1})

    # Two rich team lists (with rerolls, apothecary, bribes, Throw Team-Mate + Right Stuff, and Star Player)
    put(page, 'lists/l1', {
        'name': 'Nordic Marauders', 'coach': 'Boss', 'race': 'human', 'rules': 'eb26',
        'rr': 3, 'apo': True, 'ind': {'bribes': 1},
        'players': [
            {'num': 1, 'pos': 'Ogre', 'name': 'Bork', 'skills': ['Guard']},
            {'num': 2, 'pos': 'Halfling Hopeful', 'name': 'Pip', 'skills': []},
            {'num': 3, 'pos': 'Human Thrower', 'name': 'Sven', 'skills': ['Leader']},
            {'num': 4, 'pos': 'Human Blitzer', 'name': 'Erik', 'skills': ['Mighty Blow']},
            {'num': 5, 'pos': 'Human Catcher', 'name': 'Loki', 'skills': ['Block']},
        ] + [{'num': i, 'pos': 'Human Lineman', 'name': f'Lineman {i}', 'skills': []} for i in range(6, 12)],
        'stars': [{'name': 'Griff Oberwald', 'cost': 280}],
        'ownerId': 'own', 'createdAt': 1, 'updatedAt': 1
    })
    put(page, 'lists/l2', {
        'name': 'Bog Gobbos', 'coach': 'Kalle', 'race': 'goblin', 'rules': 'wc27',
        'rr': 2, 'apo': False, 'ind': {'bribes': 2},
        'players': [
            {'num': 1, 'pos': 'Trained Troll', 'name': 'Smash', 'skills': []},
            {'num': 2, 'pos': 'Goblin Lineman', 'name': 'Zog', 'skills': ['Sneaky Git']},
        ] + [{'num': i, 'pos': 'Goblin Lineman', 'name': f'Gob {i}', 'skills': []} for i in range(3, 12)],
        'ownerId': 'u1', 'createdAt': 2, 'updatedAt': 2
    })
    put(page, 'matches/f1', {
        'kind': 'lists', 'date': '2026-12-10', 'home': 'l1', 'away': 'l2',
        'homeName': 'Nordic Marauders', 'awayName': 'Bog Gobbos',
        'homeRace': 'human', 'awayRace': 'goblin',
        'homeCoach': 'Boss', 'awayCoach': 'Kalle',
        'status': 'scheduled', 'by': 'own', 'createdAt': 10
    })

    # ========== 1. TEAM-LIST FRIENDLY: SCHEDULED -> LIVE -> EVENTS + LORE + PHOTO -> FINISHED ==========
    as_user(page, 'own', True, 'lfx-f1')
    t = page.inner_text('#app')
    assert "doesn't count for the league" not in t and 'no MVP, injuries' not in t, 'Explanation blurb must be gone'
    assert 'TEAM LIST ONE-OFF' in t and 'Nordic Marauders' in t and 'Bog Gobbos' in t
    assert '3 RR' in t and 'Apo' in t and '1 Bribe' in t

    # Start live match
    page.click('[data-act=lfxStart]'); page.wait_for_timeout(350)
    assert page.evaluate('document.documentElement.dataset.flow') == 'live'
    t = page.inner_text('#app')
    assert "doesn't count for the league" not in t and 'no MVP, injuries' not in t
    # Full screen utilization on desktop (1440px): main should be wide (>= 1350px)
    main_w = page.evaluate('document.querySelector("main").getBoundingClientRect().width')
    assert main_w >= 1350, f'Expected wide matchday layout on 1440px desktop, got {main_w}'
    # Scoreboard + weather + active team cockpit + opponent strip + Lore & photo tool button
    assert page.locator('#app .big.live .livepill').count() == 1
    assert page.locator('#app .lv').count() == 1 and page.locator('#app .lv-opp').count() == 1
    assert page.locator('#app .lv-tool-lore').is_visible()
    assert page.locator('#app .lvtools [data-act=lfxEnd]').is_visible()
    # Top utility bar: Lore & photo sits beside Back to Matches ABOVE the scoreboard
    bk_box = page.locator('#app .lvtop .back').bounding_box()
    lr_box = page.locator('#app .lvtop .lv-tool-lore').bounding_box()
    sb_box = page.locator('#app .big.mhead.live').bounding_box()
    assert abs(bk_box['y'] - lr_box['y']) <= 4, (bk_box, lr_box)
    assert lr_box['y'] + lr_box['height'] <= sb_box['y'] + 2, (lr_box, sb_box)
    # Both sides have their resources from the team list (3 RR + Apo + 1 Bribe vs 2 RR + 2 Bribes)
    assert 'Apo ready' in page.locator('#app .lv').first.inner_text()
    assert 'bribe' in page.locator('#app .lv').first.inner_text().lower()
    assert 'bribes' in page.locator('#app .lv-opp').first.inner_text().lower()
    # TTM button enabled for Nordic Marauders (has Ogre + Halfling)
    assert not page.locator('#app [data-act=ev][data-k=ttm][data-s=h]').is_disabled()
    # Check big buttons on desktop live match
    check_min_btns(page, 40, 'desktop live lfx', ignore_sel='.lv-obj-act .btn')

    # Kick-off (Away kicks -> Home receives Turn 1) + Re-roll use + Apothecary toggle
    page.click('[data-act=kickoff]'); page.wait_for_timeout(150); fill(page, {'kt': 'a'}); submit(page)
    page.click('#app .lv:first-child [data-act=rrUse]'); page.wait_for_timeout(200)
    assert store(page, 'matches')['f1']['live']['rrUsedH'] == 1
    page.click('#app .lv:first-child [data-act=apoTog]'); page.wait_for_timeout(200)
    assert store(page, 'matches')['f1']['live']['apoH'] is True

    # Log events: TD, Completed Pass, Interception, Throw Team-Mate (landed), Casualty (check NO SPP checkbox!), Foul, Crowd Surf
    page.click('[data-act=ev][data-k=cp][data-s=h]'); page.wait_for_timeout(150)
    fill(page, {'pid': '#3 Sven'}); submit(page)
    page.click('[data-act=ev][data-k=td][data-s=h]'); page.wait_for_timeout(150)
    # Star Player should appear in options!
    opts = page.eval_on_selector_all('#dlgForm [name=pid] option', 'os=>os.map(o=>o.value)')
    assert 'Griff Oberwald' in opts, opts
    fill(page, {'pid': 'Griff Oberwald'}); submit(page)
    page.click('[data-act=ev][data-k=cas][data-s=h]'); page.wait_for_timeout(150)
    assert page.locator('#dlgForm [name=spp]').count() == 0, 'Team-list friendly Casualty must NOT have SPP checkbox'
    fill(page, {'pid': '#4 Erik', 'vpid': '#2 Zog', 'out': 'dead'}); submit(page)
    page.click('[data-act=ev][data-k=ttm][data-s=h]'); page.wait_for_timeout(150)
    fill(page, {'pid': '#1 Bork', 'tpid': '#2 Pip', 'land': True}); submit(page)
    page.click('[data-act=ev][data-k=int][data-s=a]'); page.wait_for_timeout(150)
    fill(page, {'pid': '#3 Gob 3'}); submit(page)
    page.click('[data-act=ev][data-k=td][data-s=a]'); page.wait_for_timeout(150)
    fill(page, {'pid': '#3 Gob 3'}); submit(page)
    # Between drives (no active turn), switch cockpit to Away to log Foul, then back to Home for Crowd surf
    page.click('.lv-switch [data-act=lvTab][data-s=a]'); page.wait_for_timeout(120)
    page.click('[data-act=ev][data-k=foul][data-s=a]'); page.wait_for_timeout(150)
    fill(page, {'pid': '#4 Gob 4', 'vpid': '#5 Loki', 'sent': True}); submit(page)
    page.click('.lv-switch [data-act=lvTab][data-s=h]'); page.wait_for_timeout(120)
    page.click('[data-act=ev][data-k=surf][data-s=h]'); page.wait_for_timeout(150)
    fill(page, {'pid': '#1 Bork', 'vpid': '#5 Gob 5'}); submit(page)

    # Roster badges should show Dead on #2 Zog and Sent off on #4 Gob 4
    page.click('#lvfold-a summary'); page.wait_for_timeout(120)
    away_ros = page.locator('#lvfold-a').inner_text()
    assert 'Dead' in away_ros and 'Sent off' in away_ros, away_ros

    # Add Lore log entry WITH a photo during live team-list friendly!
    page.click('.lv-tool-lore'); page.wait_for_timeout(150)
    assert page.evaluate('document.getElementById("dlg").open')
    fill(page, {'text': 'Halfling Air Mail — Bork launched Pip clean over the troll!'})
    page.set_input_files('#lfFiles', TEST_IMG); page.wait_for_timeout(400)
    submit(page); page.wait_for_timeout(350)
    lore_txt = page.locator('#app .lorelist').inner_text()
    assert 'Halfling Air Mail' in lore_txt and 'Bork launched Pip' in lore_txt, lore_txt
    assert page.locator('#app .lorelist img').count() == 1, 'Photo should render in live lore log'

    # Capture live team-list friendly across Desktop (1440), Landscape Tablet (1024), Portrait Tablet (768), Mobile (390)
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(150)
    page.screenshot(path=_os.path.join(SCRATCH, 'run65_lfx_live_1440_dark.png'), full_page=True)
    check_no_overflow(page, 1440, 'lfx live 1440')

    page.set_viewport_size({'width': 1024, 'height': 768}); page.wait_for_timeout(200)
    check_no_overflow(page, 1024, 'lfx live 1024')
    assert page.locator('#app .lv:visible').count() == 1 and page.locator('#app .lv-opp:visible').count() == 1, 'Landscape tablet should show focused active cockpit + opponent actions'
    check_min_btns(page, 40, 'tablet landscape live lfx', ignore_sel='.lv-obj-act .btn')
    page.screenshot(path=_os.path.join(SCRATCH, 'run65_lfx_live_1024_dark.png'), full_page=True)

    page.set_viewport_size({'width': 768, 'height': 1024}); page.wait_for_timeout(200)
    check_no_overflow(page, 768, 'lfx live 768')
    assert page.locator('#app .lv:visible').count() == 1, 'Portrait tablet should use focused single-team cockpit'
    assert page.locator('#app .lv-mquick:visible').count() == 1, 'Quick Lore/Feed/End bar visible on portrait tablet'
    assert page.locator('#app .lv-mq-lore:visible').count() == 1
    check_min_btns(page, 44, 'tablet portrait live lfx', ignore_sel='.lv-obj-act .btn')
    page.screenshot(path=_os.path.join(SCRATCH, 'run65_lfx_live_768_dark.png'), full_page=True)

    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(200)
    check_no_overflow(page, 390, 'lfx live 390')
    assert page.locator('#app .lv-mq-lore:visible').count() == 1
    check_min_btns(page, 44, 'mobile live lfx', ignore_sel='.lv-obj-act .btn')
    page.screenshot(path=_os.path.join(SCRATCH, 'run65_lfx_live_390_dark.png'), full_page=True)

    # Back to desktop, end team-list friendly
    page.set_viewport_size({'width': 1440, 'height': 900}); page.wait_for_timeout(200)
    page.click('.lvtools [data-act=lfxEnd]'); page.wait_for_timeout(150); submit(page); page.wait_for_timeout(350)
    doc = store(page, 'matches')['f1']
    assert doc['status'] == 'played' and doc['hs'] == 1 and doc['as'] == 1 and doc['hcas'] == 1 and doc['acas'] == 0
    assert doc['lfxStats']['h']['Griff Oberwald']['td'] == 1
    assert doc['lfxStats']['h']['#4 Erik']['cas'] == 1
    assert doc['lfxStats']['h']['#3 Sven']['cp'] == 1
    assert doc['lfxStats']['h']['#1 Bork']['ttm'] == 1 and doc['lfxStats']['h']['#2 Pip']['land'] == 1
    assert doc['lfxStats']['a']['#3 Gob 3']['int'] == 1 and doc['lfxStats']['a']['#3 Gob 3']['td'] == 1
    assert doc['lfxInjs']['a'] == [{'p': '#2 Zog', 'kind': 'dead'}], doc['lfxInjs']
    # Verify NO SPP or MVP anywhere in the finished team-list friendly stats!
    ft = page.inner_text('#app')
    assert 'SPP' not in ft and 'MVP' not in ft, f'SPP/MVP must not appear on team-list friendly page: {ft[:1200]}'
    for want in ['Griff Oberwald', '#4 Erik', '#3 Sven', '#1 Bork', '#2 Pip', '#3 Gob 3', 'In-game injuries', 'Dead', 'Halfling Air Mail', 'Match timeline', 'Match feed']:
        assert want in ft, (want, ft[:1500])
    assert page.locator('#app .lorelist img').count() == 1
    assert page.locator('#app .mtl-pin.is-lore').count() == 1, 'Lore entry should appear on match timeline'
    # Add another lore entry AFTER match finished
    page.click('[data-act=loreAdd]'); page.wait_for_timeout(150)
    fill(page, {'text': 'Post-game pint — Great practice before EuroBowl.'})
    submit(page); page.wait_for_timeout(250)
    assert 'Post-game pint' in page.locator('#app .lorelist').inner_text()
    page.screenshot(path=_os.path.join(SCRATCH, 'run65_lfx_done_1440_dark.png'), full_page=True)
    page.evaluate('document.documentElement.dataset.theme="light"'); page.wait_for_timeout(150)
    page.screenshot(path=_os.path.join(SCRATCH, 'run65_lfx_done_1440_light.png'), full_page=True)
    page.evaluate('document.documentElement.dataset.theme="dark"')

    # Confirm zero league stats contamination
    go(page, 'standings')
    st_txt = page.inner_text('#app')
    assert 'Nordic Marauders' not in st_txt and 'Bog Gobbos' not in st_txt and 'Griff Oberwald' not in st_txt

    # ========== 2. PRE-GAME, LIVE & POST-GAME FULL-SCREEN + BIG BUTTONS CHECKS ==========
    # Pre-game
    go(page, 'pre-m1')
    assert page.evaluate('document.documentElement.dataset.flow') == 'pre'
    assert page.evaluate('document.querySelector("main").getBoundingClientRect().width') >= 1350
    check_min_btns(page, 40, 'desktop pre-game')
    page.screenshot(path=_os.path.join(SCRATCH, 'run65_pre_1440_dark.png'), full_page=True)
    page.set_viewport_size({'width': 768, 'height': 1024}); page.wait_for_timeout(200)
    check_no_overflow(page, 768, 'pre-game 768')
    check_min_btns(page, 44, 'tablet portrait pre-game')
    page.screenshot(path=_os.path.join(SCRATCH, 'run65_pre_768_dark.png'), full_page=True)
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(200)
    check_no_overflow(page, 390, 'pre-game 390')
    check_min_btns(page, 44, 'mobile pre-game')

    # Roll fans & kick off to Post-game
    page.set_viewport_size({'width': 1440, 'height': 900}); page.wait_for_timeout(200)
    page.click('[data-act=preRoll][data-k=d3H]'); page.wait_for_timeout(120)
    page.click('[data-act=preRoll][data-k=d3A]'); page.wait_for_timeout(120)
    page.click('[data-act=startLive]'); page.wait_for_timeout(350)
    assert '#live-m1' in page.url
    page.evaluate("window.claude.use('db').then(db=>db.doc('matches/m1').update({live:{half:2,turnH:8,turnA:8,active:''}}))"); page.wait_for_timeout(220)
    page.click('[data-act=endLive]'); page.wait_for_timeout(150); submit(page); page.wait_for_timeout(350)
    assert '#post-m1' in page.url
    assert page.evaluate('document.documentElement.dataset.flow') == 'post'
    assert page.evaluate('document.querySelector("main").getBoundingClientRect().width') >= 1350
    check_min_btns(page, 40, 'desktop post-game')
    page.screenshot(path=_os.path.join(SCRATCH, 'run65_post_1440_dark.png'), full_page=True)

    page.set_viewport_size({'width': 768, 'height': 1024}); page.wait_for_timeout(200)
    check_no_overflow(page, 768, 'post-game 768')
    check_min_btns(page, 44, 'tablet portrait post-game')
    page.screenshot(path=_os.path.join(SCRATCH, 'run65_post_768_dark.png'), full_page=True)

    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(200)
    check_no_overflow(page, 390, 'post-game 390')
    check_min_btns(page, 44, 'mobile post-game')
    page.screenshot(path=_os.path.join(SCRATCH, 'run65_post_390_dark.png'), full_page=True)

    b.close()

assert not errors, errors
print('run65 OK: team-list friendly live layout, stats, lore+photo, timeline, and full-screen responsive matchday verified!')
