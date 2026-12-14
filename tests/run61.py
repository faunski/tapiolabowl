# Section 3 features test:
# 1. Team photos, team banner background photo overlay (with framing & 1-click toggle off), gallery lightbox, & player portrait
# 2. Team identity bars (Speed/Strength/Agility/Armour) & opponent scouting threat skills (vMatch + collapsible vPre)
# 3. Roster group-by-position toggle & batch edit modal (numbers, names, renumber, randomise)
# 4. Quick match date, time & venue picker (displayed in vMatch, fixtures, and ICS LOCATION)
# 5. Shareable 1200x675 match recap PNG graphic
import os as _os
import re, json, base64
REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.path.join(REPO, 'tests', 'out'); _os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
from playwright.sync_api import sync_playwright
PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []

def go(page, h):
    page.goto(PAGE + '#' + h)
    page.wait_for_timeout(300)

def as_user(page, uid, owner, h='home'):
    st = page.evaluate('window.__store?Object.fromEntries(window.__store.entries()):{}')
    page.add_init_script('window.__seed=' + json.dumps({'store': st, 'uid': uid, 'owner': owner}))
    page.goto(PAGE + '#' + h)
    page.reload()
    page.wait_for_timeout(350)
    page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')

def put(page, path, obj):
    page.evaluate("([p,o])=>window.claude.use('db').then(db=>db.doc(p).set(o))", [path, obj])
    page.wait_for_timeout(15)

def store(page, col):
    return page.evaluate("c=>Object.fromEntries([...window.__store.entries()].filter(([k])=>k.startsWith(c+'/')).map(([k,v])=>[k.slice(c.length+1),v]))", col)

def make_mini_png(page, variant=0):
    """Render a colourful painterly tabletop-miniatures squad image via canvas and return PNG bytes."""
    b64 = page.evaluate("""(v) => {
        const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 680;
        const c = cv.getContext('2d');
        // Stadium twilight backdrop
        const bg = c.createLinearGradient(0, 0, 0, 680);
        if (v === 0) { bg.addColorStop(0, '#182b1d'); bg.addColorStop(0.55, '#2b4d2b'); bg.addColorStop(1, '#1c3318'); }
        else { bg.addColorStop(0, '#2a1814'); bg.addColorStop(0.5, '#592519'); bg.addColorStop(1, '#261c16'); }
        c.fillStyle = bg; c.fillRect(0, 0, 1200, 680);
        // Pitch chalk lines
        c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = 4;
        for (let x = 80; x < 1200; x += 140) { c.beginPath(); c.moveTo(x, 280); c.lineTo(x + (x - 600)*0.35, 680); c.stroke(); }
        c.beginPath(); c.moveTo(0, 340); c.lineTo(1200, 340); c.stroke();
        // Warm stadium spotlights
        for (const [sx, sy, r, col] of [[240, 100, 260, 'rgba(255,215,120,0.28)'], [940, 110, 300, 'rgba(255,140,80,0.24)']]) {
            const g = c.createRadialGradient(sx, sy, 10, sx, sy, r); g.addColorStop(0, col); g.addColorStop(1, 'transparent');
            c.fillStyle = g; c.fillRect(0, 0, 1200, 680);
        }
        // Stylized painted miniatures on round black bases
        const minis = v === 0
            ? [[260,470,1.0,'#b51c1c','#e8b84b'],[440,440,1.15,'#8e1616','#f0c85b'],[610,490,1.25,'#c4221d','#f5d068'],[790,445,1.1,'#961919','#e0aa3a'],[960,480,1.0,'#b51c1c','#e8b84b']]
            : [[600,450,1.55,'#9e1818','#f2c85c']];
        for (const [mx, my, sc, armor, trim] of minis) {
            c.save(); c.translate(mx, my); c.scale(sc, sc);
            // Shadow + base
            c.fillStyle = 'rgba(0,0,0,0.55)'; c.beginPath(); c.ellipse(0, 88, 66, 22, 0, 0, Math.PI*2); c.fill();
            c.fillStyle = '#1b1d1b'; c.beginPath(); c.ellipse(0, 82, 58, 18, 0, 0, Math.PI*2); c.fill();
            c.fillStyle = '#4c6e34'; c.beginPath(); c.ellipse(0, 77, 50, 14, 0, 0, Math.PI*2); c.fill();
            // Legs & torso
            c.fillStyle = '#3d6b2c'; c.fillRect(-26, 20, 18, 55); c.fillRect(8, 20, 18, 55);
            c.fillStyle = armor; c.beginPath(); c.roundRect(-42, -55, 84, 85, 16); c.fill();
            // Gold shoulder pauldrons & spikes
            c.fillStyle = trim; c.beginPath(); c.arc(-44, -38, 26, 0, Math.PI*2); c.arc(44, -38, 26, 0, Math.PI*2); c.fill();
            c.fillStyle = armor; c.beginPath(); c.arc(-44, -38, 19, 0, Math.PI*2); c.arc(44, -38, 19, 0, Math.PI*2); c.fill();
            // Head + helmet
            c.fillStyle = '#4c8036'; c.beginPath(); c.arc(0, -76, 24, 0, Math.PI*2); c.fill();
            c.fillStyle = trim; c.beginPath(); c.arc(0, -82, 24, Math.PI, Math.PI*2); c.fill();
            // Highlight sheen
            c.fillStyle = 'rgba(255,255,255,0.22)'; c.beginPath(); c.ellipse(-12, -32, 12, 24, -0.2, 0, Math.PI*2); c.fill();
            c.restore();
        }
        return cv.toDataURL('image/png').split(',')[1];
    }""", variant)
    return base64.b64decode(b64)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 1280, 'height': 900})
    ctx.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx.add_init_script(path=REPO + '/tests/mock.js')
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.on('console', lambda m: errors.append('console: ' + m.text) if (m.type == 'error' and 'ERR_FAILED' not in m.text) or 'FSCHECK' in m.text else None)

    page.goto(PAGE); as_user(page, 'own', True)
    put(page, 'members/own', {'name': 'Commissioner', 'owner': True, 'createdAt': 1})
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'Season 1', 'started': True})

    # Seed two teams with varied threat skills
    put(page, 'teams/orcs', {
        'name': 'Ironjaw Crushers', 'raceKey': 'orc', 'race': 'Orc', 'coach': 'Kalle',
        'rerolls': 3, 'rerollCost': 60, 'fans': 3, 'ownerId': 'own',
        'c1': '#8b1616', 'c2': '#f0c44d', 'motto': 'Krump first, score later!', 'mottoFont': 'orcish'
    })
    put(page, 'teams/skaven', {
        'name': 'Under-City Runners', 'raceKey': 'skaven', 'race': 'Skaven', 'coach': 'Mikko',
        'rerolls': 3, 'rerollCost': 50, 'fans': 2, 'ownerId': 'own',
        'c1': '#2d5c2a', 'c2': '#d8e8a8'
    })
    put(page, 'ledger/l1', {'teamId': 'orcs', 'amount': 110, 'note': 'Start', 'date': '2026-12-01', 'at': 1})
    put(page, 'ledger/l2', {'teamId': 'skaven', 'amount': 90, 'note': 'Start', 'date': '2026-12-01', 'at': 1})

    # Orc players
    orc_players = [
        ('p1', 1, 'Grimfang', 'Blitzer', 'Blitzer', 6, 3, 3, 4, 10, 80, 'Block, Animosity (Orc Linemen)', [{'track': 'cp', 'vt': 'pri', 'skill': 'Mighty Blow (+1)', 'spp': 6, 'value': 20, 'at': 10}]),
        ('p2', 2, 'Skullbash', 'Blitzer', 'Blitzer', 6, 3, 3, 4, 10, 80, 'Block, Animosity (Orc Linemen)', [{'track': 'cp', 'vt': 'pri', 'skill': 'Guard', 'spp': 6, 'value': 20, 'at': 11}]),
        ('p3', 3, 'Big Mek', 'Big Un Blocker', 'Big Un Blocker', 4, 4, 4, 6, 10, 90, 'Animosity (Orc Linemen), Mighty Blow (+1)', []),
        ('p4', 4, 'Gorgutz', 'Big Un Blocker', 'Big Un Blocker', 4, 4, 4, 6, 10, 90, 'Animosity (Orc Linemen), Mighty Blow (+1)', [{'track': 'cp', 'vt': 'pri', 'skill': 'Guard', 'spp': 6, 'value': 20, 'at': 12}]),
        ('p5', 5, 'Snaggit', 'Orc Lineman', 'Orc Lineman', 5, 3, 3, 4, 10, 50, 'Animosity (Orc Linemen)', [{'track': 'cp', 'vt': 'pri', 'skill': 'Dirty Player (+1)', 'spp': 6, 'value': 20, 'at': 13}]),
        ('p6', 6, 'Zog', 'Orc Lineman', 'Orc Lineman', 5, 3, 3, 4, 10, 50, 'Animosity (Orc Linemen)', []),
    ]
    for pid, num, nm, pos, pk, ma, st, ag, pa, av, cost, sk, adv in orc_players:
        put(page, 'players/' + pid, {'teamId': 'orcs', 'num': num, 'name': nm, 'pos': pos, 'posKey': pk, 'ma': ma, 'st': st, 'ag': ag, 'pa': pa, 'av': av, 'cost': cost, 'skills': sk, 'adv': adv, 'status': 'active', 'createdAt': 5})

    # Skaven players
    skaven_players = [
        ('s1', 1, 'Squeak Lightning', 'Gutter Runner', 'Gutter Runner', 9, 2, 2, 4, 8, 85, 'Dodge', [{'track': 'cp', 'vt': 'pri', 'skill': 'Strip Ball', 'spp': 6, 'value': 20, 'at': 10}]),
        ('s2', 2, 'Verminclaw', 'Blitzer', 'Blitzer', 7, 3, 3, 5, 9, 90, 'Block', [{'track': 'cp', 'vt': 'sec', 'skill': 'Claw', 'spp': 12, 'value': 40, 'at': 11}]),
        ('s3', 3, 'Gnawtooth', 'Rat Ogre', 'Rat Ogre', 6, 5, 4, 6, 9, 150, 'Animal Savagery, Frenzy, Loner (4+), Mighty Blow (+1), Prehensile Tail', []),
        ('s4', 4, 'Skitter', 'Skaven Clanrat Lineman', 'Skaven Clanrat Lineman', 7, 3, 3, 4, 8, 50, '', []),
    ]
    for pid, num, nm, pos, pk, ma, st, ag, pa, av, cost, sk, adv in skaven_players:
        put(page, 'players/' + pid, {'teamId': 'skaven', 'num': num, 'name': nm, 'pos': pos, 'posKey': pk, 'ma': ma, 'st': st, 'ag': ag, 'pa': pa, 'av': av, 'cost': cost, 'skills': sk, 'adv': adv, 'status': 'active', 'createdAt': 5})

    # Upcoming match & Played match
    put(page, 'matches/m1', {'kind': 'league', 'round': 2, 'date': '2026-12-20', 'home': 'orcs', 'away': 'skaven', 'status': 'scheduled'})
    put(page, 'matches/m2', {
        'kind': 'league', 'round': 1, 'date': '2026-12-10', 'home': 'orcs', 'away': 'skaven', 'status': 'played',
        'hs': 2, 'as': 1, 'hcas': 3, 'acas': 1, 'winH': 65, 'winA': 45,
        'pre': {'weather': 'Nice'},
        'stats': {
            'p1': {'td': 2, 'cas': 1, 'mvp': 1},
            'p3': {'cas': 2},
            's1': {'td': 1, 'mvp': 1},
            's3': {'cas': 1}
        },
        'injuries': [{'pid': 's4', 'kind': 'si', 'mng': True}]
    })

    img_squad = make_mini_png(page, 0)
    img_hero = make_mini_png(page, 1)

    # ===== 1. Team Photos + Team Banner Background Overlay =====
    go(page, 'team-orcs')
    # Verify team identity bars on team Overview
    tid_labels = page.eval_on_selector_all('.tid-bars .tid-h span', 'es=>es.map(e=>e.textContent.trim())')
    assert tid_labels == ['Speed', 'Strength', 'Agility', 'Armour'], tid_labels

    # Open Photos manager
    page.click('[data-act="teamPhotos"]')
    page.wait_for_selector('dialog[open] #tpGrid')
    page.set_input_files('#tpFiles', [
        {'name': 'orc-squad.png', 'mimeType': 'image/png', 'buffer': img_squad},
        {'name': 'orc-captain.png', 'mimeType': 'image/png', 'buffer': img_hero},
    ])
    page.wait_for_timeout(700)
    assert page.locator('dialog[open] .tp-card').count() == 2
    # Set photo #1 as banner background & test interactive alignment editor (drag, sliders, zoom, presets)
    page.locator('dialog[open] .tp-card').first.locator('[data-ban]').click()
    page.wait_for_timeout(120)
    assert 'on team banner' in page.locator('dialog[open] .tp-card').first.inner_text().lower()
    assert page.locator('dialog[open] #tpBanPrev').is_visible()
    # Test Top preset then pointer drag + Zoom slider
    page.click('dialog[open] [data-bp="top"]'); page.wait_for_timeout(60)
    assert page.input_value('#tpBy') == '0'
    page.click('dialog[open] [data-bp="reset"]'); page.wait_for_timeout(60)
    assert page.input_value('#tpBx') == '50' and page.input_value('#tpBy') == '50' and page.input_value('#tpBz') == '100'
    bb = page.locator('#tpBanPrev').bounding_box()
    page.mouse.move(bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2)
    page.mouse.down()
    page.mouse.move(bb['x'] + bb['width'] / 2 - 40, bb['y'] + bb['height'] / 2 + 25, steps=6)
    page.mouse.up()
    page.wait_for_timeout(80)
    bx_after = int(page.input_value('#tpBx'))
    by_after = int(page.input_value('#tpBy'))
    assert bx_after > 50 and by_after < 50, (bx_after, by_after)
    page.evaluate("""() => {
      const z = document.getElementById('tpBz');
      z.value = '125'; z.dispatchEvent(new Event('input', {bubbles:true}));
    }""")
    page.wait_for_timeout(80)
    assert page.inner_text('#tpBzVal') == '125%'
    page.locator('dialog[open]').screenshot(path=OUT + '/s3-team-photos-dlg.png')
    page.click('#dsub')
    page.wait_for_timeout(450)

    t_orcs = store(page, 'teams')['orcs']
    assert len(t_orcs['photos']) == 2 and t_orcs['bannerPic'] == t_orcs['photos'][0], t_orcs
    assert t_orcs['bannerX'] == bx_after and t_orcs['bannerY'] == by_after and t_orcs['bannerZoom'] == 125, t_orcs
    pics = store(page, 'pics')
    for pid in t_orcs['photos']:
        assert pid in pics and pics[pid]['team'] == 'orcs' and pics[pid]['by'] == 'own' and pics[pid]['data'].startswith('data:image/jpeg;base64,')

    # Verify banner overlay loaded with saved --bx/--by/--bz & gallery rendered
    page.wait_for_function('document.querySelector(".teamhead.has-bpic .thbg-img")?.src?.startsWith("data:image/")')
    thbg_style = page.get_attribute('.teamhead.has-bpic .thbg', 'style') or ''
    assert f'--bx:{bx_after}%' in thbg_style and f'--by:{by_after}%' in thbg_style and '--bz:1.25' in thbg_style, thbg_style
    assert page.locator('.tgal .tgal-it').count() == 2
    assert 'banner' in page.locator('.tgal .tgal-it').first.inner_text().lower()

    # Screenshot team page with banner background photo (dark, light, 390px)
    page.screenshot(path=OUT + '/s3-team-banner-dark.png')
    page.evaluate('document.documentElement.dataset.theme="light"'); page.wait_for_timeout(80)
    page.screenshot(path=OUT + '/s3-team-banner-light.png')
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(80)

    # Test gallery lightbox click
    page.locator('.tgal .tgal-it').first.click()
    page.wait_for_selector('dialog[open] img.lbimg')
    page.click('dialog[open] .df [data-close]')
    page.wait_for_timeout(120)

    # Test 1-click toggle OFF of banner background (confirming easy discard)
    page.click('[data-act="teamPhotos"]')
    page.wait_for_selector('dialog[open] .tp-card.is-ban')
    page.locator('dialog[open] .tp-card.is-ban [data-ban]').click()
    page.wait_for_timeout(80)
    assert page.locator('dialog[open] .tp-card.is-ban').count() == 0
    page.click('#dsub'); page.wait_for_timeout(350)
    assert store(page, 'teams')['orcs']['bannerPic'] == ''
    assert page.locator('.teamhead.has-bpic').count() == 0

    # Turn banner photo back ON so subsequent views/shots keep it active
    page.click('[data-act="teamPhotos"]')
    page.wait_for_selector('dialog[open] .tp-card')
    page.locator('dialog[open] .tp-card').first.locator('[data-ban]').click()
    page.click('#dsub'); page.wait_for_timeout(350)
    page.wait_for_function('document.querySelector(".teamhead.has-bpic .thbg-img")?.src?.startsWith("data:image/")')

    # Verify banner photo also displays on Teams page, Stat block, Profile, and My Team sidebar
    go(page, 'teams')
    page.wait_for_function('document.querySelector(".tcard.has-bpic .thbg-img")?.src?.startsWith("data:image/")')
    page.screenshot(path=OUT + '/s3-teams-banner-dark.png')
    page.evaluate('document.documentElement.dataset.theme="light"'); page.wait_for_timeout(80)
    page.screenshot(path=OUT + '/s3-teams-banner-light.png')
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(80)
    assert page.locator('#side .steam.has-bpic .thbg-img').count() >= 1
    go(page, 'teamblock-orcs')
    page.wait_for_function('document.querySelector(".sbhead.has-bpic .thbg-img")?.src?.startsWith("data:image/")')
    go(page, 'profile')
    page.wait_for_function('document.querySelector(".tbanner-row.has-bpic .thbg-img")?.src?.startsWith("data:image/")')

    # Player portrait photo + team banner background on player header
    go(page, 'player-p1')
    page.wait_for_function('document.querySelector(".teamhead.has-bpic .thbg-img")?.src?.startsWith("data:image/")')
    page.click('[data-act="playerPhoto"]')
    page.wait_for_selector('dialog[open] #ppPrev')
    page.set_input_files('#ppFile', [{'name': 'grimfang.png', 'mimeType': 'image/png', 'buffer': img_hero}])
    page.wait_for_timeout(600)
    page.click('#dsub'); page.wait_for_timeout(400)
    p1 = store(page, 'players')['p1']
    assert p1.get('pic') and p1['pic'] in store(page, 'pics'), p1
    page.wait_for_function('document.querySelector(".ppic-btn img")?.src?.startsWith("data:image/")')
    page.locator('.teamhead').screenshot(path=OUT + '/s3-player-portrait.png')

    # ===== 2 & 3. Opponent Scouting + Match Date & Venue Picker + ICS =====
    go(page, 'match-m1')
    scout_txt = page.locator('.scout-sec').inner_text()
    assert 'opponent scouting' in scout_txt.lower() and 'Mighty Blow' in scout_txt and 'Claw' in scout_txt and 'Strip Ball' in scout_txt, scout_txt
    # Schedule date, time & venue
    page.click('[data-act="schedMatch"]')
    page.wait_for_selector('dialog[open] input[name="venue"]')
    page.fill('dialog[open] input[name="date"]', '2026-12-22')
    page.fill('dialog[open] input[name="time"]', '18:30')
    page.fill('dialog[open] input[name="venue"]', 'Tapiola Hobby Club, Table 3')
    page.click('#dsub'); page.wait_for_timeout(350)
    m1 = store(page, 'matches')['m1']
    assert m1['date'] == '2026-12-22' and m1['time'] == '18:30' and m1['venue'] == 'Tapiola Hobby Club, Table 3', m1
    meta_txt = page.locator('.mhead .meta').inner_text()
    assert '18:30' in meta_txt and 'Tapiola Hobby Club, Table 3' in meta_txt, meta_txt
    page.screenshot(path=OUT + '/s3-match-scouting-dark.png')
    page.locator('.scout-sec').scroll_into_view_if_needed()
    page.wait_for_timeout(100)
    page.locator('.scout-sec').screenshot(path=OUT + '/s3-scouting-card-dark.png')

    # Check fixture list shows time & venue
    go(page, 'fixtures')
    fx_txt = page.locator('#app').inner_text()
    assert '18:30' in fx_txt and 'Tapiola Hobby Club, Table 3' in fx_txt, fx_txt

    # Check ICS export includes LOCATION and uses the scheduled Finnish time
    ics = page.evaluate("""() => icsCalendar({
        name: 'Tapiola Blood Bowl',
        matches: [{ id:'m1', home:'orcs', away:'skaven', date:'2026-12-22', time:'18:30', venue:'Tapiola Hobby Club, Table 3', round:2, kind:'league', status:'scheduled' }],
        teamName: id => ({orcs:'Ironjaw Crushers', skaven:'Under-City Runners'}[id] || id),
        base: 'https://tapiolabowl.org'
    })""")
    assert 'DTSTART:20261222T163000Z' in ics and 'DTEND:20261222T183000Z' in ics, ics
    assert 'LOCATION:Tapiola Hobby Club\\, Table 3' in ics, ics
    assert '18:30' in ics, ics

    # Check collapsible scouting in Pre-game
    go(page, 'pre-m1')
    assert page.locator('details.scout-fold').count() == 1
    page.click('details.scout-fold summary')
    page.wait_for_timeout(120)
    assert page.locator('details.scout-fold .scout-box').count() == 2

    # ===== 4. Roster Group-by-Positional & Batch Edit =====
    go(page, 'roster-orcs')
    page.click('[data-act="rGroup"]')
    page.wait_for_timeout(200)
    grp_heads = page.eval_on_selector_all('.rgrp-h', 'es=>es.map(e=>e.textContent.trim())')
    assert len(grp_heads) == 3 and any('Blitzer' in h for h in grp_heads) and any('Big Un Blocker' in h for h in grp_heads), grp_heads
    page.screenshot(path=OUT + '/s3-roster-grouped-dark.png')

    # Batch edit modal
    page.click('[data-act="rBatch"]')
    page.wait_for_selector('dialog[open] .batch-tbl')
    page.click('#batchRenum')
    page.fill('dialog[open] input[name="num_p1"]', '99')
    page.fill('dialog[open] input[name="name_p1"]', 'Grimfang the Mighty')
    old_p6 = page.input_value('dialog[open] input[name="name_p6"]')
    page.locator('dialog[open] .bgen[data-pid="p6"]').click()
    page.wait_for_timeout(60)
    new_p6 = page.input_value('dialog[open] input[name="name_p6"]')
    assert new_p6 and new_p6 != old_p6, (old_p6, new_p6)
    page.locator('dialog[open]').screenshot(path=OUT + '/s3-roster-batch-dlg.png')
    page.click('#dsub'); page.wait_for_timeout(450)
    pls = store(page, 'players')
    assert pls['p1']['num'] == 99 and pls['p1']['name'] == 'Grimfang the Mighty', pls['p1']
    assert pls['p6']['name'] == new_p6, pls['p6']

    # ===== 5. Shareable Match Recap PNG =====
    go(page, 'match-m2')
    page.click('[data-act="recapPng"]')
    page.wait_for_selector('dialog[open] img.recap-img')
    recap = page.evaluate("""() => {
        const im = document.querySelector('dialog[open] img.recap-img');
        const sub = document.querySelector('dialog[open] #dsub');
        return { src: im.src.slice(0, 32), w: im.naturalWidth, h: im.naturalHeight, btn: sub?.textContent?.trim() };
    }""")
    assert recap['src'].startswith('data:image/png;base64,') and recap['w'] == 1200 and recap['h'] == 675, recap
    assert recap['btn'] == 'Download PNG', recap
    page.locator('dialog[open]').screenshot(path=OUT + '/s3-recap-png-dlg.png')
    page.click('dialog[open] .df [data-close]'); page.wait_for_timeout(100)

    # ===== Mobile 390px check on Team banner with photo =====
    page.set_viewport_size({'width': 390, 'height': 844})
    go(page, 'team-orcs')
    page.wait_for_function('document.querySelector(".teamhead.has-bpic .thbg-img")?.src?.startsWith("data:image/")')
    overflow = page.evaluate('document.documentElement.scrollWidth - window.innerWidth')
    assert overflow <= 2, f'Mobile overflow {overflow}px'
    page.screenshot(path=OUT + '/s3-team-banner-390.png')

    assert not errors, errors
    print('run55 OK: photos/banner overlay, player portrait, scouting, schedule+ICS, roster group+batch edit, recap PNG')
    b.close()
