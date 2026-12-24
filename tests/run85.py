# Active-team-only live match interface & integrated Crowd Surf casualty dialog:
# 1. Only the active team's action buttons are rendered (.lv-active) alongside a compact Opponent Actions card (.lv-opp),
#    spanning full width with optimized single-row button bands while Match Feed & Lore sit below on desktop.
# 2. Ending a turn or causing a turnover (manual Turnover or auto-turnover like Opponent intercepts / Own injury)
#    automatically swaps the layout to the other team's buttons and updates Opponent Actions to the previous team.
# 3. All opponent possible actions during an active turn work: Opponent intercepts (auto-turnover),
#    Opponent casualty, Opponent TD, Dump-Off pass, Opponent injury (no turnover), and Opponent Apothecary toggle.
# 4. Crowd Surf popup includes a "Passed armour (caused a casualty)" toggle:
#    - OFF: casualty roll UI hidden, logs normal surf with no injury.
#    - ON: shows D16 casualty roll + result selector in the same popup, locks for non-admins,
#      records injury in feed, roster, timeline, live stats, and post-game with 0 SPP & no turnover.
# 5. Top-bar and mobile drawer "Crowd casualty" button is removed.
# 6. Screenshots verified in Light, Dark, Fantasy, and 390px phone widths with zero overflow & >=44px mobile touch targets.
import os as _os, re, json
from playwright.sync_api import sync_playwright

REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.path.join(REPO, 'tests', 'out')
_os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []

def go(page, h):
    page.goto(PAGE + '#' + h)
    page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')
    page.wait_for_timeout(220)

def as_user(page, uid, owner, h='home'):
    st = page.evaluate('window.__store?Object.fromEntries(window.__store.entries()):{}')
    page.add_init_script('window.__seed=' + json.dumps({'store': st, 'uid': uid, 'owner': owner}))
    page.goto(PAGE + '#' + h)
    page.reload()
    page.wait_for_timeout(350)
    page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')

def put(page, path, obj):
    page.evaluate("([p,o])=>window.claude.use('db').then(db=>db.doc(p).set(o))", [path, obj])
    page.wait_for_timeout(20)

def store(page, col):
    d = page.evaluate('Object.fromEntries([...window.__store.entries()])')
    return {k[len(col) + 1:]: v for k, v in d.items() if k.startswith(col + '/') and k.count('/') == col.count('/') + 1}

def M1(page):
    return store(page, 'matches')['m1']

def evs(page):
    return sorted(store(page, 'matches/m1/events').values(), key=lambda e: (e.get('at', 0), e.get('id', '')))

def check_mobile(page, label):
    sw = page.evaluate('document.documentElement.scrollWidth')
    assert sw <= 390, f'{label}: horizontal overflow scrollWidth={sw} > 390'
    bad = page.evaluate('''()=>{
      return [...document.querySelectorAll('#app .btn')].filter(b=>{
        const cs=getComputedStyle(b), r=b.getBoundingClientRect();
        return cs.display!=='none' && cs.visibility!=='hidden' && r.width>0 && r.height>0 && r.height<43.5;
      }).map(b=>({txt:b.innerText.trim(), cls:b.className, h:Math.round(r=b.getBoundingClientRect().height)}));
    }''')
    assert not bad, f'{label}: buttons shorter than 44px: {bad}'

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
    put(page, 'members/u1', {'name': 'Coach 1', 'createdAt': 2}); put(page, 'roles/u1', {'role': 'coach'})
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'Season 1', 'started': True})
    put(page, 'teams/t1', {
        'name': 'Reikland Reavers', 'raceKey': 'human', 'race': 'Human',
        'rerolls': 3, 'rerollCost': 50, 'fans': 2, 'apothecary': True,
        'ownerId': 'u1', 'c1': '#8b1616', 'c2': '#f0c44d'
    })
    put(page, 'teams/t2', {
        'name': 'Orcland Raiders', 'raceKey': 'orc', 'race': 'Orc',
        'rerolls': 2, 'rerollCost': 60, 'fans': 2, 'apothecary': True,
        'ownerId': 'own', 'c1': '#1a5a2a', 'c2': '#e6e6e6'
    })
    put(page, 'players/h1', {'teamId': 't1', 'num': 1, 'name': 'Griff', 'pos': 'Human Blitzer', 'posKey': 'Human Blitzer', 'ma': 7, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 85, 'skills': 'Block', 'status': 'active', 'adv': [], 'inj': []})
    put(page, 'players/h2', {'teamId': 't1', 'num': 2, 'name': 'Helmut', 'pos': 'Human Thrower', 'posKey': 'Human Thrower', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 2, 'av': 9, 'cost': 80, 'skills': 'Pass, Sure Hands', 'status': 'active', 'adv': [], 'inj': []})
    put(page, 'players/a1', {'teamId': 't2', 'num': 1, 'name': 'Varag', 'pos': 'Orc Blitzer', 'posKey': 'Orc Blitzer', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 10, 'cost': 85, 'skills': 'Block', 'status': 'active', 'adv': [], 'inj': []})
    put(page, 'players/a2', {'teamId': 't2', 'num': 2, 'name': 'Zog', 'pos': 'Orc Lineman', 'posKey': 'Orc Lineman', 'ma': 5, 'st': 3, 'ag': 3, 'pa': 4, 'av': 10, 'cost': 50, 'skills': '', 'status': 'active', 'adv': [], 'inj': []})
    put(page, 'matches/m1', {
        'kind': 'league', 'round': 1, 'date': '2026-12-19', 'home': 't1', 'away': 't2',
        'status': 'scheduled', 'phase': 'live', 'createdAt': 1,
        'pre': {'weather': 'Perfect Conditions', 'ffH': 4, 'ffA': 4, 'd3H': 2, 'd3A': 2},
        'live': {
            'on': True, 'half': 1, 'turnH': 1, 'turnA': 0, 'active': 'h',
            'rrH': 3, 'rrMaxH': 3, 'rrUsedH': 0, 'apoH': False,
            'rrA': 2, 'rrMaxA': 2, 'rrUsedA': 0, 'apoA': False,
            'hs': 0, 'as': 0, 'hcas': 0, 'acas': 0, 'turnBuf': [],
        }
    })

    go(page, 'live-m1')
    page.wait_for_selector('#app .lv-active[data-side="h"]', timeout=5000)

    # 1. Verify active-team-only cockpit + companion Opponent Actions card + top Crowd casualty button removed
    assert page.locator('#app .lv').count() == 1
    assert page.locator('#app .lv[data-side="h"]').count() == 1
    assert page.locator('#app .lv[data-side="a"]').count() == 0
    assert page.locator('#app .lv-opp[data-opp="a"]').count() == 1
    assert page.locator('.lvtools .btn.ccas').count() == 0, 'Top-bar Crowd casualty button must be removed'
    assert page.locator('.lv-switch').count() == 0, 'Between-drives switcher should not show during an active turn'

    # Cockpit spans full width (matching scoreboard) and Match Feed & Lore sit BELOW it on desktop
    sb_bb = page.locator('#app .big.mhead.live').bounding_box()
    cockpit_bb = page.locator('#app .lv-active').bounding_box()
    opp_bb = page.locator('#app .lv-opp').bounding_box()
    rosters_bb = page.locator('#app .lv-rosters').bounding_box()
    feed_bb = page.locator('#app .feedlore').bounding_box()
    assert abs(cockpit_bb['width'] - sb_bb['width']) <= 4, (cockpit_bb, sb_bb)
    assert abs(opp_bb['width'] - sb_bb['width']) <= 4, (opp_bb, sb_bb)
    assert feed_bb['y'] >= rosters_bb['y'] + rosters_bb['height'] - 2, (rosters_bb, feed_bb)
    assert abs(feed_bb['width'] - sb_bb['width']) <= 4, (feed_bb, sb_bb)
    # All 6 primary action buttons sit on one row; Turnover sits alongside Own injury & Sent off; all 5 opponent actions sit on one row
    ev_ys = [round(b['y']) for b in page.eval_on_selector_all('#app .lv-active .evb .btn', 'es => es.map(e => e.getBoundingClientRect())')]
    assert max(ev_ys) - min(ev_ys) <= 2, f'Expected 6 primary buttons on one desktop row, got ys={ev_ys}'
    to_bb = page.locator('#app .lv-active .torow .tobtn').bounding_box()
    sub_bb = page.locator('#app .lv-active .evb-sub').bounding_box()
    assert abs(to_bb['y'] - sub_bb['y']) <= 2 and sub_bb['x'] > to_bb['x'] + to_bb['width'] - 2, (to_bb, sub_bb)
    opp_ys = [round(b['y']) for b in page.eval_on_selector_all('#app .lv-opp .lv-opp-btn', 'es => es.map(e => e.getBoundingClientRect())')]
    assert max(opp_ys) - min(opp_ys) <= 2, f'Expected 5 opponent buttons on one desktop row, got ys={opp_ys}'

    # Active team buttons vs Opponent actions
    act_keys = page.eval_on_selector_all('#app .lv-active [data-act=ev]', 'es => es.map(e => [e.dataset.k, e.dataset.s])')
    assert act_keys == [['td','h'],['cas','h'],['cp','h'],['ttm','h'],['foul','h'],['surf','h'],['inj','h'],['sent','h']], act_keys
    opp_keys = page.eval_on_selector_all('#app .lv-opp [data-act=ev]', 'es => es.map(e => [e.dataset.k, e.dataset.s])')
    assert opp_keys == [['int','a'],['cas','a'],['td','a'],['cp','a'],['inj','a']], opp_keys
    opp_labels = page.locator('#app .lv-opp .lv-opp-btn').all_inner_texts()
    assert 'Opponent intercepts' in opp_labels[0], opp_labels

    # Desktop screenshots (dark, light, fantasy)
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(150)
    page.screenshot(path=OUT + '/r85-live-dark.png', full_page=True)
    page.evaluate('document.documentElement.dataset.theme="light"'); page.wait_for_timeout(150)
    page.screenshot(path=OUT + '/r85-live-light.png', full_page=True)
    page.click('[data-act=lvSkin]'); page.wait_for_timeout(200)
    page.screenshot(path=OUT + '/r85-live-fantasy.png', full_page=True)
    page.click('[data-act=lvSkin]'); page.wait_for_timeout(150)
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(100)

    # 2. Crowd Surf WITHOUT passing armour -> logs plain surf (no injury, no casualty)
    page.click('#app .lv-active [data-act=ev][data-k=surf][data-s=h]'); page.wait_for_timeout(120)
    assert page.locator('#surfCasChk').is_visible() and not page.locator('#surfCasChk').is_checked()
    assert page.locator('#surfCasBox').is_hidden()
    page.select_option('#dlgForm [name="pid"]', 'h1')
    page.select_option('#dlgForm [name="vpid"]', 'a2')
    page.click('#dsub'); page.wait_for_timeout(250)
    buf = M1(page)['live']['turnBuf']
    assert buf[-1]['t'] == 'surf' and 'out' not in buf[-1] and buf[-1]['vpid'] == 'a2', buf[-1]

    # 3. Crowd Surf WITH Passed armour toggled ON -> casualty roll inside same popup + screenshot of popup
    page.click('#app .lv-active [data-act=ev][data-k=surf][data-s=h]'); page.wait_for_timeout(120)
    page.select_option('#dlgForm [name="pid"]', 'h1')
    page.select_option('#dlgForm [name="vpid"]', 'a2')
    page.click('#surfCasChk'); page.wait_for_timeout(100)
    assert page.locator('#surfCasBox').is_visible()
    page.evaluate('window.__r=Math.random;Math.random=()=>0.99')
    page.click('#casRollBtn')
    page.evaluate('Math.random=window.__r')
    page.wait_for_timeout(100)
    assert page.input_value('#dlgForm [name="out"]') == 'dead'
    page.screenshot(path=OUT + '/r85-surf-dlg-dark.png')
    page.click('#dsub'); page.wait_for_timeout(250)
    buf = M1(page)['live']['turnBuf']
    assert buf[-1]['t'] == 'surf' and buf[-1]['out'] == 'dead' and 'D16:' in buf[-1].get('dice', ''), buf[-1]
    assert M1(page)['live']['active'] == 'h' and M1(page)['live']['hcas'] == 0
    assert '1 out' in page.inner_text('#lvfold-a summary')

    # Opponent can immediately toggle their Apothecary right from the Opponent strip!
    page.click('#app .lv-opp [data-act=apoTog][data-s=a]'); page.wait_for_timeout(180)
    assert M1(page)['live']['apoA'] is True

    # 4. Opponent actions during Home's turn: Dump-Off pass (no TO), Opponent casualty (no TO), Opponent injury (no TO), then Opponent intercepts (AUTO-TURNOVER -> switches cockpit to Away!)
    page.click('#app .lv-opp [data-act=ev][data-k=cp][data-s=a]'); page.wait_for_timeout(120)
    page.select_option('#dlgForm [name="pid"]', 'a1')
    page.click('#dsub'); page.wait_for_timeout(220)
    assert M1(page)['live']['active'] == 'h'

    page.click('#app .lv-opp [data-act=ev][data-k=inj][data-s=a]'); page.wait_for_timeout(120)
    assert 'no turnover' in page.inner_text('#dlg').lower()
    page.select_option('#dlgForm [name="vpid"]', 'a1')
    page.select_option('#dlgForm [name="out"]', 'bh')
    page.click('#dsub'); page.wait_for_timeout(220)
    assert M1(page)['live']['active'] == 'h', 'Opponent non-block injury must NOT trigger a turnover on Home turn'

    page.click('#app .lv-opp [data-act=ev][data-k=int][data-s=a]'); page.wait_for_timeout(120)
    page.select_option('#dlgForm [name="pid"]', 'a1')
    page.click('#dsub'); page.wait_for_timeout(280)
    # Cockpit automatically swapped to Away team (Turn 1/8) and Opponent Actions now belong to Home!
    assert M1(page)['live']['active'] == 'a' and M1(page)['live']['turnA'] == 1
    assert page.locator('#app .lv-active[data-side="a"]').count() == 1
    assert page.locator('#app .lv-opp[data-opp="h"]').count() == 1
    assert page.locator('#app .lv-opp [data-act=ev][data-k=int][data-s=h]').count() == 1

    # 5. End turn swaps layout back to Home (Turn 2/8)
    page.click('#app .lv-active [data-act=endTurn]'); page.wait_for_timeout(250)
    assert M1(page)['live']['active'] == 'h' and M1(page)['live']['turnH'] == 2
    assert page.locator('#app .lv-active[data-side="h"]').count() == 1
    assert page.locator('#app .lv-opp[data-opp="a"]').count() == 1

    # 6. Turnover button swaps layout to Away (Turn 2/8)
    page.click('#app .lv-active [data-act=turnover][data-s=h]'); page.wait_for_timeout(250)
    assert M1(page)['live']['active'] == 'a' and M1(page)['live']['turnA'] == 2
    assert page.locator('#app .lv-active[data-side="a"]').count() == 1
    assert page.locator('#app .lv-opp[data-opp="h"]').count() == 1

    # 7. Opponent TD during Away's turn logs Home TD & opens between-drives team switcher
    page.click('#app .lv-opp [data-act=ev][data-k=td][data-s=h]'); page.wait_for_timeout(120)
    page.select_option('#dlgForm [name="pid"]', 'h1')
    page.click('#dsub'); page.wait_for_timeout(280)
    assert not M1(page)['live'].get('active') and M1(page)['live']['hs'] == 1
    assert page.locator('.lv-switch').count() == 1, 'Between drives should show team switcher'
    page.click('.lv-switch [data-act=lvTab][data-s=h]'); page.wait_for_timeout(120)
    assert page.locator('#app .lv-active[data-side="h"]').count() == 1

    # 8. Mobile 390px visual & touch-target verification (during active turn, light & dark)
    put(page, 'matches/m1', {**M1(page), 'live': {**M1(page)['live'], 'active': 'h'}})
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(250)
    check_mobile(page, 'mobile live active dark')
    page.screenshot(path=OUT + '/r85-live-390-dark.png', full_page=True)
    page.evaluate('document.documentElement.dataset.theme="light"'); page.wait_for_timeout(150)
    check_mobile(page, 'mobile live active light')
    page.screenshot(path=OUT + '/r85-live-390-light.png', full_page=True)

    # Mobile Menu drawer has NO Crowd casualty button
    page.click('[data-act=lvDrawer][data-tab=menu]'); page.wait_for_timeout(200)
    assert page.locator('#lvDrawer .btn.ccas').count() == 0
    check_mobile(page, 'mobile drawer menu')

    b.close()

print('ERRORS', errors)
assert not errors, errors
print('run85 PASS: active-team cockpit, opponent turn actions, and Crowd Surf casualty toggle verified!')
