# Live match v2 & post-game secret objectives:
# 1. Secret objectives hidden during live match and revealed/marked achieved at post-game (before saving)
# 2. Single-line Turn + Re-rolls HUD on desktop & mobile (bribes/apo secondary strip only when present)
# 3. Collapsible roster on live match with live status badges (MNG, Dead, Injured, Sent off)
# 4. Focused mobile live screen (390x844) with team tabs and Roster/Menu/Feed sliding drawer
# 5. Failed Throw Team-Mate counts as a turnover and advances turn
# 6. Automatic (non-button) turnovers raise a prominent non-blocking turnover alert banner
import os as _os
REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.path.join(REPO, 'tests', 'out'); _os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
import re, json
from playwright.sync_api import sync_playwright
PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []

def go(page, h):
    page.goto(PAGE + '#' + h)
    page.wait_for_timeout(250)

def as_user(page, uid, owner, h='home'):
    st = page.evaluate('window.__store?Object.fromEntries(window.__store.entries()):{}')
    page.add_init_script('window.__seed=' + json.dumps({'store': st, 'uid': uid, 'owner': owner}))
    page.goto(PAGE + '#' + h)
    page.reload()
    page.wait_for_timeout(400)
    page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')

def put(page, path, obj):
    page.evaluate("([p,o])=>window.claude.use('db').then(db=>db.doc(p).set(o))", [path, obj])
    page.wait_for_timeout(25)

def store(page, col):
    d = page.evaluate('Object.fromEntries([...window.__store.entries()])')
    return {k[len(col) + 1:]: v for k, v in d.items() if k.startswith(col + '/') and k.count('/') == col.count('/') + 1}

def M1(page):
    return store(page, 'matches')['m1']

def evs(page):
    return sorted(store(page, 'matches/m1/events').values(), key=lambda e: e.get('at', 0))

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
    page.wait_for_timeout(300)

def dlg(page):
    return page.evaluate('document.getElementById("dlg").open')

def text(page):
    return page.inner_text('#app')

def same_row(box_a, box_b, tol=10):
    cy_a = box_a['y'] + box_a['height'] / 2
    cy_b = box_b['y'] + box_b['height'] / 2
    return abs(cy_a - cy_b) <= tol

def btns_ok_390(page):
    assert page.evaluate('document.documentElement.scrollWidth') <= 390, page.evaluate('document.documentElement.scrollWidth')
    bad = page.evaluate('''()=>{
      return [...document.querySelectorAll('#app .btn')].filter(b=>{
        const cs=getComputedStyle(b),r=b.getBoundingClientRect();
        return cs.display!=='none'&&cs.visibility!=='hidden'&&r.width>0&&r.height>0&&r.height<44;
      }).map(b=>({txt:b.innerText,cls:b.className,h:b.getBoundingClientRect().height}));
    }''')
    assert not bad, bad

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
    put(page, 'members/u1', {'name': 'Home Coach', 'createdAt': 2}); put(page, 'roles/u1', {'role': 'coach'})
    put(page, 'members/u2', {'name': 'Away Coach', 'createdAt': 3}); put(page, 'roles/u2', {'role': 'coach'})
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'Season 1', 'started': True})

    # Reds (home): has Apothecary + 1 Bribe inducement; 6 players incl. Ogre (r3) + Catcher (r2) + 1 MNG (r5)
    put(page, 'teams/reds', {
        'name': 'Reikland Reavers', 'raceKey': 'human', 'race': 'Human',
        'rerolls': 3, 'rerollCost': 50, 'fans': 2, 'apothecary': True,
        'inducements': [{'id': 'ind1', 'name': 'Bribe', 'cost': 100, 'qty': 1, 'src': 'petty', 'mid': 'm1'}],
        'ownerId': 'u1', 'c1': '#aa2222', 'c2': '#ffffff'
    })
    # Blues (away): NO Apothecary, NO Bribes; 6 players incl. Troll (b0) + Goblin (b2)
    put(page, 'teams/blues', {
        'name': 'Orcland Raiders', 'raceKey': 'orc', 'race': 'Orc',
        'rerolls': 2, 'rerollCost': 60, 'fans': 2, 'apothecary': False,
        'ownerId': 'u2', 'c1': '#2233aa', 'c2': '#ffffff'
    })
    put(page, 'ledger/l1', {'teamId': 'reds', 'amount': 50, 'note': 'Start', 'date': '2026-12-01', 'at': 1})
    put(page, 'ledger/l2', {'teamId': 'blues', 'amount': 50, 'note': 'Start', 'date': '2026-12-01', 'at': 1})

    humans = [
        ('r0', 1, 'Griff Jr', 'Blitzer', 7, 3, 3, 4, 9, 85, 'Block', []),
        ('r1', 2, 'Helmut', 'Thrower', 6, 3, 3, 2, 9, 80, 'Pass, Sure Hands', []),
        ('r2', 3, 'Sammy', 'Catcher', 8, 2, 3, 5, 8, 65, 'Catch, Dodge, Right Stuff', []),
        ('r3', 4, 'Grimm', 'Ogre', 5, 5, 4, 5, 10, 140, 'Throw Team-Mate, Mighty Blow', []),
        ('r4', 5, 'Hans', 'Human Lineman', 6, 3, 3, 4, 9, 50, '', []),
        ('r5', 6, 'Karl', 'Human Lineman', 6, 3, 3, 4, 9, 50, 'Wrestle', [{'kind': 'sh', 'date': '2026-11-25', 'gp': 0}]),
    ]
    for idx, (pid, num, name, pos, ma, st, ag, pa, av, cost, sk, inj) in enumerate(humans):
        put(page, 'players/' + pid, {'teamId': 'reds', 'ord': idx, 'num': num, 'name': name, 'pos': pos, 'posKey': pos, 'ma': ma, 'st': st, 'ag': ag, 'pa': pa, 'av': av, 'cost': cost, 'skills': sk, 'status': 'active', 'adv': [], 'inj': inj})

    orcs = [
        ('b0', 1, 'Lug', 'Untrained Troll', 4, 5, 5, 5, 10, 115, 'Throw Team-Mate, Mighty Blow', []),
        ('b1', 2, 'Varag', 'Big Un Blocker', 5, 4, 4, 6, 10, 95, 'Mighty Blow', []),
        ('b2', 3, 'Skarsnik', 'Goblin', 6, 2, 3, 4, 8, 40, 'Dodge, Right Stuff, Stunty', []),
        ('b3', 4, 'Gorgutz', 'Blitzer', 6, 3, 3, 4, 9, 85, 'Block', []),
        ('b4', 5, 'Morg', 'Orc Lineman', 5, 3, 3, 4, 10, 50, '', []),
        ('b5', 6, 'Zog', 'Orc Lineman', 5, 3, 3, 4, 10, 50, '', []),
    ]
    for idx, (pid, num, name, pos, ma, st, ag, pa, av, cost, sk, inj) in enumerate(orcs):
        put(page, 'players/' + pid, {'teamId': 'blues', 'ord': idx, 'num': num, 'name': name, 'pos': pos, 'posKey': pos, 'ma': ma, 'st': st, 'ag': ag, 'pa': pa, 'av': av, 'cost': cost, 'skills': sk, 'status': 'active', 'adv': [], 'inj': inj})

    put(page, 'matches/m1', {'kind': 'league', 'round': 1, 'date': '2026-12-08', 'home': 'reds', 'away': 'blues', 'status': 'scheduled', 'createdAt': 1})

    # ---------- 1. Draw Secret Objectives in Pre-game & verify hidden from Live match ----------
    as_user(page, 'u1', False, 'pre-m1')
    page.check('[data-pre=useObj]'); page.wait_for_timeout(200)
    page.click('[data-act=preObjRoll][data-k=h]'); page.wait_for_timeout(250)
    page.click('[data-act=preRoll][data-k=d3H]'); page.wait_for_timeout(200)
    home_obj = M1(page)['pre']['objH']['name']

    as_user(page, 'u2', False, 'pre-m1')
    page.click('[data-act=preObjRoll][data-k=a]'); page.wait_for_timeout(250)
    page.click('[data-act=preRoll][data-k=d3A]'); page.wait_for_timeout(200)
    away_obj = M1(page)['pre']['objA']['name']
    assert home_obj and away_obj

    page.click('[data-act=startLive]'); page.wait_for_timeout(350)
    assert '#live-m1' in page.url
    assert page.locator('.lv-obj').count() == 0 and page.locator('[data-act=objToggle]').count() == 0
    assert home_obj not in text(page) and away_obj not in text(page)

    as_user(page, 'own', True, 'live-m1')
    assert page.locator('.lv-obj').count() == 0 and page.locator('[data-act=objToggle]').count() == 0
    assert home_obj not in text(page) and away_obj not in text(page)

    # Kick off: Blues kick, so Reds (home) receive Turn 1/8
    page.click('.kickbar [data-act=kickoff]'); page.wait_for_timeout(150)
    fill(page, {'kt': 'a', 'kr': '7'}); submit(page); page.wait_for_timeout(250)
    assert M1(page)['live']['active'] == 'h' and M1(page)['live']['turnH'] == 1

    # ---------- 2. Single-line Turn + Re-rolls HUD & conditional extra resources ----------
    for idx in range(2):
        hud = page.locator('#app .lv').nth(idx)
        turn_bb = hud.locator('.lv-turn').bounding_box()
        rr_bb = hud.locator('.rrbox').bounding_box()
        assert same_row(turn_bb, rr_bb), (idx, turn_bb, rr_bb)
    apo_bb = page.locator('#app .lv').nth(0).locator('.lv-head [data-act=apoTog]').bounding_box()
    h3_bb = page.locator('#app .lv').nth(0).locator('.lv-head h3').bounding_box()
    assert apo_bb and same_row(apo_bb, h3_bb), (apo_bb, h3_bb)
    assert page.locator('#app .lv').nth(0).locator('.lv-res-ex').count() == 1
    assert page.locator('#app .lv').nth(0).locator('.lv-res-ex [data-act=apoTog]').count() == 0
    assert page.locator('#app .lv').nth(1).locator('[data-act=apoTog]').count() == 0
    assert page.locator('#app .lv').nth(1).locator('.lv-res-ex').count() == 0
    page.locator('#app .lv').nth(0).locator('[data-act=rrUse]').click(); page.wait_for_timeout(200)
    assert M1(page)['live']['rrH'] == 2

    # ---------- 3. Collapsible Roster on Live Match & Live Badges ----------
    assert page.evaluate('document.getElementById("lvfold-h").open') is False
    assert page.evaluate('document.getElementById("lvfold-a").open') is False
    sum_h = page.inner_text('#lvfold-h summary')
    assert '5 fit' in sum_h and '1 MNG' in sum_h, sum_h
    page.click('#lvfold-h summary'); page.wait_for_timeout(120)
    assert page.evaluate('document.getElementById("lvfold-h").open') is True
    plist_h = page.inner_text('#lvfold-h .plist')
    assert 'Grimm' in plist_h and 'Ogre' in plist_h and 'Throw Team-Mate' in plist_h
    assert 'MNG' in page.inner_text('#lvfold-h .plr[data-pid=r5]')

    # ---------- 4 & 5. Throw Team-Mate: landed (no turnover) vs failed (turnover + alert banner) ----------
    def log_ev(k, s, vals):
        page.click(f'#app .lv [data-act=ev][data-k={k}][data-s={s}]'); page.wait_for_timeout(120)
        fill(page, vals); submit(page); page.wait_for_timeout(250)
        assert not dlg(page), page.inner_text('#dmsg')

    # Safe landing -> NO turnover (staged in turnBuf until turn ends)
    log_ev('ttm', 'h', {'pid': 'r3', 'tpid': 'r2', 'land': True})
    ev_last = M1(page)['live']['turnBuf'][-1]
    assert ev_last['t'] == 'ttm' and ev_last['land'] is True and 'to' not in ev_last, ev_last
    assert not [e for e in evs(page) if e['t'] == 'ttm']
    assert M1(page)['live']['active'] == 'h' and page.locator('.to-prompt').count() == 0
    assert '(landed)' in page.inner_text('#app .feed') and '(turnover)' not in page.inner_text('#app .feed')
    assert page.evaluate('document.getElementById("lvfold-h").open') is True   # roster fold state persists across events!

    # Failed Throw Team-Mate -> TURNOVER, advances to Blues T1, shows non-blocking .to-prompt!
    log_ev('ttm', 'h', {'pid': 'r3', 'tpid': 'r2', 'land': False})
    ev_last = evs(page)[-1]
    assert ev_last['t'] == 'ttm' and ev_last['land'] is False and ev_last.get('to') is True, ev_last
    assert M1(page)['live']['active'] == 'a' and M1(page)['live']['turnA'] == 1
    assert page.locator('.to-prompt[role=alert]').count() == 1
    tp_txt = page.inner_text('.to-prompt')
    assert 'TURNOVER!' in tp_txt.upper() and 'Orcland Raiders' in tp_txt and 'Failed throw team-mate' in tp_txt and 'Turn 1/8' in tp_txt, tp_txt
    assert '(failed) (turnover)' in page.inner_text('#app .feed')

    # Dismissing banner works cleanly
    page.click('[data-act=toPromptOff]'); page.wait_for_timeout(120)
    assert page.locator('.to-prompt').count() == 0

    # Manual Turnover button advances turn AND does NOT raise the automatic turnover prompt
    page.click('#app .lv .tobtn'); page.wait_for_timeout(250)
    assert M1(page)['live']['active'] == 'h' and M1(page)['live']['turnH'] == 2
    assert page.locator('.to-prompt').count() == 0

    # Foul with ref sent-off triggers turnover prompt + live "Sent off" badge on roster!
    log_ev('foul', 'h', {'pid': 'r4', 'vpid': 'b5', 'sent': True})
    assert M1(page)['live']['active'] == 'a' and M1(page)['live']['turnA'] == 2
    assert page.locator('.to-prompt[role=alert]').count() == 1
    tp_foul = page.inner_text('.to-prompt')
    assert 'Sent off for fouling' in tp_foul and 'Reikland Reavers’ turn' in tp_foul, tp_foul
    assert 'Sent off' in page.inner_text('#lvfold-h .plr[data-pid=r4]')

    # Log opponent Casualty (kills r0) & Own injury/Dead on Blues? Check Dead/Injured badges in roster
    # First log Casualty by r1 on b4 (Dead) during Blues turn (no turnover from cas itself)
    log_ev('cas', 'h', {'pid': 'r1', 'vpid': 'b4', 'out': 'dead'})
    # Note: non-turnover event clears previous toPrompt!
    assert page.locator('.to-prompt').count() == 0
    # Interception by Reds during Blues' Turn 2 -> automatic turnover + advances to Reds Turn 3!
    log_ev('int', 'h', {'pid': 'r0'})
    assert M1(page)['live']['active'] == 'h' and M1(page)['live']['turnH'] == 3
    assert page.locator('.to-prompt[role=alert]').count() == 1
    assert 'Interception (Griff Jr)' in page.inner_text('.to-prompt')

    # Open Away roster too & check Dead badge on b4, Sent off & out counts in summary
    assert '1 out' in page.inner_text('#lvfold-h summary') and '1 out' in page.inner_text('#lvfold-a summary')
    page.click('#lvfold-a summary'); page.wait_for_timeout(120)
    assert 'Dead' in page.inner_text('#lvfold-a .plr[data-pid=b4]')

    # Desktop screenshots (dark & light) with turnover alert & expanded roster
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(250)
    page.screenshot(path=OUT + '/lv47-live-desktop-dark.png', full_page=True)
    page.evaluate('document.documentElement.dataset.theme="light"'); page.wait_for_timeout(250)
    page.screenshot(path=OUT + '/lv47-live-desktop-light.png', full_page=True)

    # ---------- 6. Mobile 390x844 focused view & sliding drawer ----------
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(250)
    assert page.evaluate('document.documentElement.dataset.flow') == 'live'
    assert page.locator('#app .fsteps').bounding_box()['height'] < 20, page.locator('#app .fsteps').bounding_box()
    btns_ok_390(page)
    # Only the focused (active: Home) card is visible; desktop tools/feedlore/wxChange/inline roster are hidden
    assert page.locator('#app .lv:visible').count() == 1
    assert page.locator('#app .lvtools:visible').count() == 0
    assert page.locator('#app .feedlore:visible').count() == 0
    assert page.locator('#app .lv .plfold:visible').count() == 0
    assert page.locator('#app .big.live [data-act=wxChange]:visible').count() == 0
    assert 'Reikland Reavers' in page.locator('#app .lv:visible h3').inner_text()
    # Active-turn HUD on 390px gives wide, easy-to-hit End turn and Use RR buttons with breathing room
    m_end = page.locator('#app .lv:visible [data-act=endTurn]').bounding_box()
    m_use = page.locator('#app .lv:visible [data-act=rrUse]').bounding_box()
    assert m_end['width'] >= 120 and m_use['width'] >= 100, (m_end, m_use)

    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(250)
    page.screenshot(path=OUT + '/lv47-live-mobile-390.png')

    # Mobile team tabs switch between Home and Away
    page.click('.lv-mtabs [data-act=lvTab][data-s=a]'); page.wait_for_timeout(150)
    assert 'Orcland Raiders' in page.locator('#app .lv:visible h3').inner_text()
    page.click('.lv-mtabs [data-act=lvTab][data-s=h]'); page.wait_for_timeout(150)
    assert 'Reikland Reavers' in page.locator('#app .lv:visible h3').inner_text()

    # Ending turn auto-focuses the newly active team (Blues)!
    page.click('#app .lv:visible [data-act=endTurn]'); page.wait_for_timeout(250)
    assert M1(page)['live']['active'] == 'a'
    assert 'Orcland Raiders' in page.locator('#app .lv:visible h3').inner_text()
    assert page.locator('.to-prompt').count() == 0

    # Open sliding drawer -> Roster tab
    page.click('.fbar [data-act=lvDrawer][data-tab=roster]'); page.wait_for_timeout(250)
    assert page.locator('#lvDrawer').count() == 1 and page.is_visible('#lvDrawer')
    assert page.evaluate('document.getElementById("lvdfold-a").open') is True
    assert page.evaluate('document.getElementById("lvdfold-h").open') is False
    btns_ok_390(page)
    page.screenshot(path=OUT + '/lv47-live-drawer-roster-390.png')

    # Switch to Menu tab inside drawer & roll a die (drawer stays open!)
    page.click('#lvDrawer [data-act=lvDrawer][data-tab=menu]'); page.wait_for_timeout(150)
    btns_ok_390(page)
    page.click('#lvDrawer [data-act=dice][data-k=d6]'); page.wait_for_timeout(200)
    assert page.is_visible('#lvDrawer') and 'D6:' in page.inner_text('#lvDrawer .dice')
    page.screenshot(path=OUT + '/lv47-live-drawer-menu-390.png')

    # Switch to Feed tab inside drawer & verify feed/lore visible
    page.click('#lvDrawer [data-act=lvDrawer][data-tab=feed]'); page.wait_for_timeout(150)
    btns_ok_390(page)
    assert 'Interception' in page.inner_text('#lvDrawer') and 'Lore log' in page.inner_text('#lvDrawer')

    # Switch back to Menu & click Add note -> drawer closes cleanly & dialog opens
    page.click('#lvDrawer [data-act=lvDrawer][data-tab=menu]'); page.wait_for_timeout(120)
    page.click('#lvDrawer [data-act=ev][data-k=note]'); page.wait_for_timeout(200)
    assert dlg(page) and page.locator('#lvDrawer').count() == 0
    page.click('#dlgForm [data-close]'); page.wait_for_timeout(120)

    # Open drawer again & Escape closes it cleanly
    page.click('.fbar [data-act=lvDrawer][data-tab=roster]'); page.wait_for_timeout(150)
    assert page.is_visible('#lvDrawer')
    page.keyboard.press('Escape'); page.wait_for_timeout(150)
    assert page.locator('#lvDrawer').count() == 0

    # ---------- 7. Post-Game Secret Objectives before saving ----------
    page.set_viewport_size({'width': 1280, 'height': 900}); page.wait_for_timeout(200)
    put(page, 'matches/m1', {**M1(page), 'live': {**M1(page)['live'], 'half': 2, 'turnH': 8, 'turnA': 8, 'active': ''}})
    page.wait_for_timeout(150)
    page.click('[data-act=endLive]'); page.wait_for_timeout(150); submit(page); page.wait_for_timeout(300)
    assert '#post-m1' in page.url

    # Home coach sees Home secret objective, NOT Away's hidden secret objective
    as_user(page, 'u1', False, 'post-m1')
    po_objs = page.inner_text('.po-objs')
    assert home_obj in po_objs and (away_obj==home_obj or away_obj not in po_objs) and 'Hidden until revealed by Orcland Raiders' in po_objs, po_objs
    page.click('.po-objs [data-act=objToggle][data-k=h][data-m=vis]'); page.wait_for_timeout(200)
    page.click('.po-objs [data-act=objToggle][data-k=h][data-m=done]'); page.wait_for_timeout(200)
    assert M1(page)['pre']['objH']['hidden'] is False and M1(page)['pre']['objH']['done'] is True

    # Away coach now sees Home's revealed objective + reveals & achieves Away's objective
    as_user(page, 'u2', False, 'post-m1')
    po_objs2 = page.inner_text('.po-objs')
    assert home_obj in po_objs2 and away_obj in po_objs2, po_objs2
    page.click('.po-objs [data-act=objToggle][data-k=a][data-m=vis]'); page.wait_for_timeout(200)
    page.click('.po-objs [data-act=objToggle][data-k=a][data-m=done]'); page.wait_for_timeout(200)
    assert M1(page)['pre']['objA']['hidden'] is False and M1(page)['pre']['objA']['done'] is True

    as_user(page, 'own', True, 'post-m1')
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(250)
    page.screenshot(path=OUT + '/lv47-post-objs-desktop.png')
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(250)
    btns_ok_390(page)
    page.locator('.po-objs').scroll_into_view_if_needed(); page.wait_for_timeout(120)
    page.screenshot(path=OUT + '/lv47-post-objs-390.png')
    page.set_viewport_size({'width': 1280, 'height': 900}); page.wait_for_timeout(150)

    # Complete remaining post-game rolls and save -> match page preserves achieved secret objectives
    for k in ['fanH', 'fanA', 'emH', 'emA', 'emSubH', 'emSubA', 'emMiH', 'emMiA', 'emCaH', 'emCaA']:
        if page.locator(f'[data-act=poRoll][data-k={k}]').count():
            page.click(f'[data-act=poRoll][data-k={k}]'); page.wait_for_timeout(200)
    for s in ['h', 'a']:
        page.click(f'[data-act=mvpRoll][data-k={s}]'); page.wait_for_timeout(200)
    page.click('[data-act=postSave]'); page.wait_for_timeout(500)
    assert '#match-m1' in page.url
    m1_txt = text(page)
    assert f'✓ Objective: {home_obj}' in m1_txt and f'✓ Objective: {away_obj}' in m1_txt, m1_txt
    b.close()

print('ERRORS', errors)
assert not errors, errors
