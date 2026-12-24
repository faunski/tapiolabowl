# Live match updates:
# 1. Prayers to Nuffle button removed from live match (.evb-sub has 3 buttons: Foul, Sent off, Crowd surf)
# 2. Throw Team-Mate button greyed out (disabled) for teams lacking both Throw Team-Mate & Right Stuff,
#    and enabled for teams with both (including via Star Player inducement)
# 3. Red-skull "Crowd casualty" button next to dice rolls (desktop dicebar + mobile Menu drawer):
#    opens dialog with Home/Away team switcher, dynamic player dropdown, D16 Casualty roll, logs injury
#    to feed, live roster Dead/Injured badge, and post-game injuries without awarding SPP or turnover.
import os as _os
import re, json
REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.path.join(REPO, 'tests', 'out'); _os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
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
    return sorted(store(page, 'matches/m1/events').values(), key=lambda e: e.get('at', 0))

def btns_ok_390(page):
    sw = page.evaluate('document.documentElement.scrollWidth')
    assert sw <= 390, f'Horizontal overflow at 390px: {sw}'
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
    put(page, 'members/u1', {'name': 'Coach 1', 'createdAt': 2}); put(page, 'roles/u1', {'role': 'coach'})
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'Season 1', 'started': True})

    # Home (Dwarfs): NO Throw Team-Mate, NO Right Stuff -> TTM button MUST be disabled
    put(page, 'teams/dwf', {
        'name': 'Karak Crushers', 'raceKey': 'dwarf', 'race': 'Dwarf',
        'rerolls': 3, 'rerollCost': 50, 'fans': 2, 'apothecary': True,
        'ownerId': 'u1', 'c1': '#885522', 'c2': '#ffffff'
    })
    # Away (Orcs): Has Untrained Troll (Throw Team-mate) + Goblin (Right Stuff) -> TTM button MUST be enabled
    put(page, 'teams/orc', {
        'name': 'Orcland Raiders', 'raceKey': 'orc', 'race': 'Orc',
        'rerolls': 2, 'rerollCost': 60, 'fans': 2, 'apothecary': False,
        'ownerId': 'own', 'c1': '#1b5a35', 'c2': '#ffffff'
    })
    put(page, 'ledger/l1', {'teamId': 'dwf', 'amount': 10, 'note': 'Start', 'date': '2026-12-01', 'at': 1})
    put(page, 'ledger/l2', {'teamId': 'orc', 'amount': 10, 'note': 'Start', 'date': '2026-12-01', 'at': 1})

    put(page, 'players/d1', {'teamId': 'dwf', 'ord': 0, 'num': 1, 'name': 'Grim', 'pos': 'Dwarf Blitzer', 'posKey': 'Dwarf Blitzer', 'ma': 5, 'st': 3, 'ag': 4, 'pa': 4, 'av': 10, 'cost': 80, 'skills': 'Block, Thick Skull', 'status': 'active', 'adv': [], 'inj': []})
    put(page, 'players/d2', {'teamId': 'dwf', 'ord': 1, 'num': 2, 'name': 'Thorin', 'pos': 'Troll Slayer', 'posKey': 'Troll Slayer', 'ma': 5, 'st': 3, 'ag': 4, 'pa': 5, 'av': 9, 'cost': 95, 'skills': 'Block, Dauntless, Frenzy, Thick Skull', 'status': 'active', 'adv': [], 'inj': []})

    put(page, 'players/o1', {'teamId': 'orc', 'ord': 0, 'num': 1, 'name': 'Lug', 'pos': 'Untrained Troll', 'posKey': 'Untrained Troll', 'ma': 4, 'st': 5, 'ag': 5, 'pa': 5, 'av': 10, 'cost': 115, 'skills': 'Always Hungry, Mighty Blow, Really Stupid, Regeneration, Throw Team-mate', 'status': 'active', 'adv': [], 'inj': []})
    put(page, 'players/o2', {'teamId': 'orc', 'ord': 1, 'num': 2, 'name': 'Skarsnik', 'pos': 'Goblin', 'posKey': 'Goblin', 'ma': 6, 'st': 2, 'ag': 3, 'pa': 4, 'av': 8, 'cost': 40, 'skills': 'Dodge, Right Stuff, Stunty', 'status': 'active', 'adv': [], 'inj': []})

    put(page, 'matches/m1', {
        'kind': 'league', 'round': 1, 'date': '2026-12-08', 'home': 'dwf', 'away': 'orc',
        'status': 'scheduled', 'createdAt': 1,
        'live': {'on': True, 'half': 1, 'turnH': 2, 'turnA': 1, 'active': 'h', 'rrH': 3, 'rrA': 2, 'startedAt': 10}
    })

    go(page, 'live-m1')
    page.locator('#app .lv').first.wait_for(state='visible', timeout=5000)

    # ---------- 1. Active-team cockpit buttons & Prayers button absent ----------
    assert page.locator('#app .lv [data-act=ev][data-k=prayer]').count() == 0
    assert page.locator('#app .lv').count() == 1
    assert page.locator('#app .lv').nth(0).locator('.evb-sub .btn').count() == 2
    sub_labels = page.locator('#app .lv').nth(0).locator('.evb-sub .btn').all_inner_texts()
    assert [x.strip() for x in sub_labels] == ['Own injury', 'Sent off'], sub_labels

    # ---------- 2. Throw Team-Mate disabled for Dwarfs, enabled for Orcs when active ----------
    ttm_h = page.locator('#app .lv [data-act=ev][data-k=ttm][data-s=h]')
    assert ttm_h.count() == 1 and ttm_h.is_disabled(), 'Dwarfs should have disabled TTM button'

    # Edge case: If Dwarfs hire Morg 'n' Thorg (Throw Team-mate) + Puggy Baconbreath (Right Stuff), TTM enables!
    put(page, 'teams/dwf', {
        **store(page, 'teams')['dwf'],
        'inducements': [
            {'id': 's1', 'k': 'star', 'name': "Morg 'n' Thorg", 'cost': 340, 'qty': 1, 'src': 'petty', 'mid': 'm1'},
            {'id': 's2', 'k': 'star', 'name': 'Puggy Baconbreath', 'cost': 130, 'qty': 1, 'src': 'petty', 'mid': 'm1'},
        ]
    })
    page.wait_for_timeout(200)
    assert not ttm_h.is_disabled(), 'Dwarfs with TTM + Right Stuff Star Players should have enabled TTM button'
    # Remove inducements -> back to disabled
    put(page, 'teams/dwf', {**store(page, 'teams')['dwf'], 'inducements': []})
    page.wait_for_timeout(200)
    assert ttm_h.is_disabled()

    # ---------- 3. Top-bar Crowd casualty button removed; Crowd surf popup has Passed armour toggle + casualty roll ----------
    assert page.locator('.lvtools .dicebar .btn.ccas').count() == 0, 'Top-bar Crowd casualty button should be removed'
    page.click('#app .lv [data-act=ev][data-k=surf][data-s=h]'); page.wait_for_timeout(150)
    assert page.evaluate('document.getElementById("dlg").open') is True
    assert 'Crowd surf' in page.inner_text('#dlg h3')
    assert page.locator('#surfCasChk').is_visible() and not page.locator('#surfCasChk').is_checked()
    assert page.locator('#surfCasBox').is_hidden(), 'Casualty roll UI should stay hidden until Passed armour is toggled on'

    # Toggle Passed armour ON -> casualty roll UI appears in the same popup!
    page.locator('#surfCasChk').click(); page.wait_for_timeout(100)
    assert page.locator('#surfCasBox').is_visible()
    page.locator('#dlgForm [name="pid"]').select_option('d1')
    page.locator('#dlgForm [name="vpid"]').select_option('o2')
    page.click('#casRollBtn'); page.wait_for_timeout(100)
    assert 'Rolled' in page.inner_text('#casOut')
    page.locator('#dlgForm [name="out"]').select_option('dead')
    page.click('#dsub'); page.wait_for_timeout(300)
    assert page.evaluate('document.getElementById("dlg").open') is False

    # Verify event staged mid-turn: no turnover (still Home T2), no casualty count inflation, Dead badge on Orc roster
    assert M1(page)['live']['active'] == 'h' and M1(page)['live']['turnH'] == 2
    assert page.locator('.to-prompt').count() == 0
    assert M1(page)['live'].get('hcas', 0) == 0 and M1(page)['live'].get('acas', 0) == 0
    assert not [e for e in evs(page) if e['t'] == 'surf'], 'Mid-turn crowd surf should wait for turn end to commit'
    ev_last = M1(page)['live']['turnBuf'][-1]
    assert ev_last['t'] == 'surf' and ev_last['team'] == 'h' and ev_last['pid'] == 'd1' and ev_last['vpid'] == 'o2' and ev_last['out'] == 'dead' and 'to' not in ev_last, ev_last
    assert 'Crowd surf' in page.inner_text('#app .feed') and 'Skarsnik' in page.inner_text('#app .feed') and 'Dead' in page.inner_text('#app .feed')
    assert '1 out' in page.inner_text('#lvfold-a summary')
    page.click('#lvfold-a summary'); page.wait_for_timeout(120)
    assert 'Dead' in page.inner_text('#lvfold-a .plr[data-pid=o2]')

    # Desktop screenshots (dark & light)
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(200)
    page.screenshot(path=OUT + '/lv49-live-dark.png', full_page=True)
    page.evaluate('document.documentElement.dataset.theme="light"'); page.wait_for_timeout(200)
    page.screenshot(path=OUT + '/lv49-live-light.png', full_page=True)

    # ---------- 4. Mobile 390x844: active cockpit, Crowd casualty absent from Menu drawer ----------
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(250)
    btns_ok_390(page)
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(200)
    page.screenshot(path=OUT + '/lv49-live-390.png', full_page=True)

    page.click('[data-act=lvDrawer][data-tab=menu]'); page.wait_for_timeout(200)
    btns_ok_390(page)
    assert page.locator('#lvDrawer .btn.ccas').count() == 0, 'Crowd casualty button should be removed from mobile drawer too'
    page.screenshot(path=OUT + '/lv49-drawer-390.png')

    # Verify non-admin coach roll lock works inside Crowd surf casualty roll (and locks toggle)
    as_user(page, 'u1', False, 'live-m1')
    page.set_viewport_size({'width': 1280, 'height': 900}); page.wait_for_timeout(250)
    page.click('#app .lv [data-act=ev][data-k=surf][data-s=h]'); page.wait_for_timeout(150)
    page.locator('#surfCasChk').click(); page.wait_for_timeout(100)
    # fixed dice (D16: 1, Badly Hurt): a random 15 or 16 killed the Orcs' last player and left no MVP to roll in step 5
    page.evaluate('window.__r=Math.random;Math.random=()=>0.0'); page.click('#casRollBtn'); page.evaluate('Math.random=window.__r'); page.wait_for_timeout(150)
    assert page.locator('#casRollBtn').is_disabled()
    assert page.locator('#dlgForm [name="out"]').is_disabled()
    assert page.locator('#surfCasChk').is_disabled()
    page.locator('#dlgForm [name="vpid"]').select_option('o1')
    page.click('#dsub'); page.wait_for_timeout(300)
    assert any(e['t'] == 'dice' and 'Crowd casualty roll' in e.get('text', '') for e in evs(page))

    # ---------- 5. End turn -> switches to Orcs (TTM enabled!) & verify post-game inherits Crowd surf casualty with 0 SPP ----------
    as_user(page, 'own', True, 'live-m1')
    page.click('[data-act=endTurn]'); page.wait_for_timeout(250)
    ttm_a = page.locator('#app .lv [data-act=ev][data-k=ttm][data-s=a]')
    assert ttm_a.count() == 1 and not ttm_a.is_disabled(), 'Orcs with Troll + Goblin should have enabled TTM button when active'
    assert any(e['t'] == 'surf' and e.get('vpid') == 'o2' and e.get('out') == 'dead' for e in evs(page)), 'Crowd surf casualty should commit on turn end'
    put(page, 'matches/m1', {**M1(page), 'phase': 'post', 'live': {**M1(page)['live'], 'on': False}})
    go(page, 'post-m1')
    page.wait_for_timeout(250)
    page.click('[data-act=poRoll][data-k=ffH]'); page.wait_for_timeout(200)
    page.click('[data-act=poRoll][data-k=ffA]'); page.wait_for_timeout(200)
    page.click('[data-act=mvpRoll][data-k=h]'); page.wait_for_timeout(250)
    page.click('[data-act=mvpRoll][data-k=a]'); page.wait_for_timeout(250)
    page.click('[data-act=postSave]'); page.wait_for_timeout(450)
    m_saved = M1(page)
    assert m_saved['status'] == 'played', m_saved
    assert any(j.get('pid') == 'o2' and j.get('kind') == 'dead' for j in m_saved.get('injuries', [])), m_saved.get('injuries')
    assert m_saved.get('hcas', 0) == 0 and m_saved.get('acas', 0) == 0, (m_saved.get('hcas'), m_saved.get('acas'))
    assert '#match-m1' in page.url
    m_txt = page.inner_text('#app')
    assert 'Skarsnik' in m_txt and 'Dead' in m_txt, m_txt
    tl_html = page.inner_html('#app .mtimeline')
    assert 'Crowd surf' in tl_html and 'Dead' in tl_html, tl_html

    b.close()

print('ERRORS', errors)
assert not errors, errors
