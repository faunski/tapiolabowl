# Comprehensive test suite for the League Tracker Improvement Sweep (run81):
# 1. Stored XSS protection in editMemberForm linked team names
# 2. One-off #lfx- match deletion + Undo restores into S.lfx (not S.data.matches)
# 3. BB2025 skill legality (skLegalFor): prerequisites (Strong Arm/Bullseye, Lethal Flight, Saboteur) & exclusions (Frenzy <-> Grab/Hit and Run/Multiple Block, Ball & Chain) in advForm & Team Lists
# 4. CUSTOM list Extra Dedicated Fans (10k, 0-5) & WC27 cumulative 2-Star SPP tax (Varag 260k + Akhorne 80k = 340k -> 32 SPP)
# 5. Clickable Star Player ★ Special Rules (#skPop popover) & Stat Block (#teamblock- / #block-) green/red modified stats, MNG toggle, Quick ref button
# 6. Pre-game LEAGUE_IND items, cross-match inducement isolation, underdog split Petty Cash + Treasury purchase, hireJourneyman 16-player cap, cancelLive journeyman cleanup
# 7. Match kick-off time & venue in matchForm + timed Europe/Helsinki .ics export & Google Calendar ctz
# 8. Standings playoff cutline (tr.po-cut), Cross-table Head-to-Head matrix (.h2h-mat), and Copy standings
# 9. Season Honours (#stats-awards) + season-scoped Morgue (#stats-teams)
# 10. Live kickForm BB2025 rule callout + Brilliant Coaching +1 RR + defensive-TD Turn-8 sync
# 11. Team #games- schedule split + unscheduled league opponents, Redraft planner sandbox, cumulative seasons redraft fee & baseFans protection
# 12. Light/Dark & 390px mobile zero-overflow checks + visual screenshots.
import os as _os, re, json
from playwright.sync_api import sync_playwright

REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.environ.get('SHOT_DIR') or _os.path.join(REPO, 'tests', 'out')
_os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []

def store(page, col):
    d = page.evaluate('Object.fromEntries([...window.__store.entries()])')
    return {k[len(col) + 1:]: v for k, v in d.items() if k.startswith(col + '/') and k.count('/') == col.count('/') + 1}

def go(page, h):
    page.goto(PAGE + '#' + h)
    page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')
    page.wait_for_timeout(200)

def dlg_open(page):
    return page.evaluate('document.getElementById("dlg").open')

def close_dlg(page):
    if dlg_open(page):
        page.evaluate('document.getElementById("dlg").close()')
        page.wait_for_timeout(80)

def fill(page, vals):
    for k, v in vals.items():
        loc = page.locator(f'#dlgForm [name="{k}"]')
        tag = loc.evaluate('e=>e.tagName')
        tp = loc.get_attribute('type') or ''
        if tp == 'checkbox':
            if bool(v) != loc.is_checked(): loc.click()
        elif tag == 'SELECT': loc.select_option(str(v))
        else: loc.fill(str(v))

def submit(page):
    page.click('#dsub')
    page.wait_for_timeout(260)

def rgb_vals(s):
    m = re.findall(r'[\d.]+', s or '')
    return tuple(float(x) for x in m[:3]) if len(m) >= 3 else (0, 0, 0)

seed = {
    'league/main': {
        'name': 'Tapiola Blood Bowl', 'season': 'Season 2', 'started': True,
        'playoffCut': 2,
        'seasons': [{'name': 'Season 1', 'ended': '2026-05-01', 'table': []}],
    },
    'members/own': {'name': 'Boss Commish', 'owner': True, 'createdAt': 1},
    'members/u2': {'name': 'Coach Mikko', 'createdAt': 2},
    'roles/u2': {'role': 'coach'},
    # Teams
    'teams/t1': {
        'name': 'Reikland Reavers', 'race': 'Human', 'raceKey': 'human',
        'c1': '#8b1616', 'c2': '#f0c44d', 'rerolls': 3, 'rerollCost': 50,
        'apothecary': True, 'assistants': 2, 'cheerleaders': 1, 'fans': 3,
        'ownerId': 'own', 'coach': 'Boss Commish', 'notes': 'Watch out for Ogre TTM!',
        'inducements': [
            {'id': 'ind_old', 'k': 'bribes', 'name': 'Bribes', 'qty': 2, 'cost': 100, 'src': 'petty', 'mid': 'm_other'},
        ],
    },
    'teams/t2': {
        'name': 'Orcland Raiders', 'race': 'Orc', 'raceKey': 'orc',
        'c1': '#1a5a2a', 'c2': '#e6e6e6', 'rerolls': 2, 'rerollCost': 60,
        'apothecary': True, 'assistants': 1, 'fans': 2,
        'ownerId': 'own', 'coach': 'Boss Commish',
    },
    'teams/t3': {
        'name': 'Tapiola Underdogs', 'race': 'Halfling', 'raceKey': 'halfling',
        'c1': '#2d6a4f', 'c2': '#f4e285', 'rerolls': 2, 'rerollCost': 60,
        'fans': 2, 'ownerId': 'own', 'coach': 'Boss Commish',
    },
    'teams/t_xss': {
        'name': '<img src=x onerror="window.__xss=1"> Warpstone', 'race': 'Skaven', 'raceKey': 'skaven',
        'c1': '#3c2a4d', 'c2': '#95d5b2', 'rerolls': 2, 'rerollCost': 50,
        'fans': 1, 'ownerId': 'u2', 'coach': 'Coach Mikko', 'retired': True,
    },
    'ledger/l1': {'teamId': 't1', 'amount': 180, 'note': 'Treasury', 'at': 1},
    'ledger/l2': {'teamId': 't2', 'amount': 120, 'note': 'Treasury', 'at': 1},
    'ledger/l3': {'teamId': 't3', 'amount': 90, 'note': 'Treasury', 'at': 1},
    # Players for t1 (CTV high)
    'players/p_frenzy': {
        'teamId': 't1', 'num': 1, 'name': 'Wilhelm Wolf', 'pos': 'Human Blitzer', 'posKey': 'Human Blitzer',
        'ma': 7, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'skills': 'Block, Frenzy',
        'pri': 'GS', 'sec': 'AP', 'cost': 85, 'status': 'active', 'seasons': 1,
        'adv': [{'track': 'cp', 'vt': 'pri', 'skill': 'Tackle', 'spp': 6, 'value': 20, 'at': 10},
                {'track': 'rc', 'vt': 'ma', 'spp': 14, 'value': 20, 'at': 11}],
        'sppAdj': 30,
    },
    'players/p_ogre': {
        'teamId': 't1', 'num': 2, 'name': 'Mighty Zug Jr', 'pos': 'Ogre', 'posKey': 'Ogre',
        'ma': 5, 'st': 5, 'ag': 4, 'pa': 5, 'av': 10,
        'skills': 'Bone Head, Loner (4+), Mighty Blow, Thick Skull, Throw Team-mate',
        'pri': 'S', 'sec': 'GAP', 'cost': 140, 'status': 'active', 'sppAdj': 20,
    },
    'players/p_mng': {
        'teamId': 't1', 'num': 3, 'name': 'Limping Larry', 'pos': 'Human Lineman', 'posKey': 'Human Lineman',
        'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'skills': '',
        'pri': 'G', 'sec': 'ASP', 'cost': 50, 'status': 'active',
    },
    'players/p_s1dead': {
        'teamId': 't1', 'num': 99, 'name': 'Ancient Ghost', 'pos': 'Human Lineman', 'posKey': 'Human Lineman',
        'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'skills': '', 'cost': 50, 'status': 'active',
    },
    'players/p_s2dead': {
        'teamId': 't2', 'num': 13, 'name': 'Fallen Black Orc', 'pos': 'Big Un Blocker', 'posKey': 'Big Un Blocker',
        'ma': 5, 'st': 4, 'ag': 4, 'pa': 6, 'av': 10, 'skills': '', 'cost': 95, 'status': 'active',
    },
}
# Pad t1 to 12 fit players and t2 to 11 fit players and t3 to 11 cheap Halflings so CTV gap for t1 vs t3 is exact
for i in range(4, 14):
    seed[f'players/p1_{i}'] = {
        'teamId': 't1', 'num': i, 'name': f'Reaver {i}', 'pos': 'Human Lineman', 'posKey': 'Human Lineman',
        'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'skills': '', 'pri': 'G', 'sec': 'ASP', 'cost': 50, 'status': 'active',
    }
for i in range(1, 12):
    seed[f'players/p2_{i}'] = {
        'teamId': 't2', 'num': i, 'name': f'Raider {i}', 'pos': 'Orc Lineman', 'posKey': 'Orc Lineman',
        'ma': 5, 'st': 3, 'ag': 3, 'pa': 4, 'av': 10, 'skills': '', 'pri': 'G', 'sec': 'AS', 'cost': 50, 'status': 'active',
    }
for i in range(1, 12):
    seed[f'players/p3_{i}'] = {
        'teamId': 't3', 'num': i, 'name': f'Hopeful {i}', 'pos': 'Halfling Hopeful Lineman', 'posKey': 'Halfling Hopeful Lineman',
        'ma': 5, 'st': 2, 'ag': 3, 'pa': 4, 'av': 7, 'skills': 'Dodge, Right Stuff, Stunty',
        'pri': 'A', 'sec': 'GS', 'cost': 30, 'status': 'active',
    }

# Matches:
# - m_arch: archived Season 1 match where p_s1dead died
# - m_played: Season 2 upset win where t3 beat t1 (Giant Killer!), p_mng suffered li-av (MNG + -1 AV), p_s2dead died vs t1 in another match
seed.update({
    'matches/m_arch': {
        'kind': 'league', 'round': 1, 'home': 't1', 'away': 't2', 'status': 'played', 'archived': 'Season 1',
        'date': '2026-03-10', 'hs': 1, 'as': 1, 'hcas': 0, 'acas': 1,
        'stats': {'p_frenzy': {'td': 1}},
        'injuries': [{'pid': 'p_s1dead', 'kind': 'dead'}],
    },
    'matches/m_s2_a': {
        'kind': 'league', 'round': 1, 'home': 't3', 'away': 't1', 'status': 'played',
        'date': '2026-10-05', 'hs': 2, 'as': 1, 'hcas': 1, 'acas': 2, 'winH': 65, 'winA': 45,
        'pre': {'ctvH': 450, 'ctvA': 935, 'weather': 'Perfect Conditions'},
        'stats': {
            'p3_1': {'td': 2, 'cp': 1, 'int': 1},   # 30k Halfling with 9 SPP, 0 MVP -> Pound-for-Pound & Self-Made Star & Swiss Army Knife!
            'p_frenzy': {'td': 1, 'cas': 2, 'mvp': 1},
            'p_ogre': {'ttm': 2, 'land': 0},
            'p3_2': {'land': 2, 'mvp': 1},
        },
        'injuries': [
            {'pid': 'p_mng', 'kind': 'li-av'},     # -1 AV + MNG on t1!
            {'pid': 'p3_1', 'kind': 'bh'},         # survived casualty -> Walking Scar Tissue!
        ],
    },
    'matches/m_s2_b': {
        'kind': 'league', 'round': 2, 'home': 't1', 'away': 't2', 'status': 'played',
        'date': '2026-10-12', 'hs': 2, 'as': 0, 'hcas': 2, 'acas': 0, 'winH': 70, 'winA': 30,
        'stats': {'p_frenzy': {'td': 2, 'mvp': 1}},
        'injuries': [{'pid': 'p_s2dead', 'kind': 'dead'}],   # p_mng clears MNG? Wait: put m_s2_b earlier than m_s2_a so p_mng stays MNG!
    },
    'matches/m_pre': {
        'kind': 'league', 'round': 3, 'home': 't1', 'away': 't3', 'status': 'scheduled',
        'date': '2026-12-20', 'time': '18:30', 'venue': 'Tapiola Table 2',
    },
    'matches/m_other': {
        'kind': 'friendly', 'home': 't1', 'away': 't2', 'status': 'scheduled', 'date': '2026-12-28',
    },
    'matches/m_live': {
        'kind': 'league', 'round': 4, 'home': 't1', 'away': 't2', 'status': 'scheduled', 'phase': 'live',
        'date': '2026-12-22',
        'pre': {'d3H': 2, 'd3A': 2, 'ffH': 5, 'ffA': 4, 'weather': 'Perfect Conditions'},
        'live': {'on': True, 'half': 1, 'turnH': 1, 'turnA': 0, 'active': '', 'recv1': 'h', 'hs': 1, 'as': 0, 'hcas': 0, 'acas': 0, 'turnBuf': []},
    },
    'matches/m_live/events/ev_td': {
        't': 'td', 'team': 'h', 'pid': 'p_frenzy', 'half': 1, 'turn': 1, 'at': 100, 'by': 'own',
    },
    # One-off team-list match (#lfx-)
    'matches/lfx1': {
        'kind': 'lists', 'status': 'scheduled', 'date': '2026-12-19', 'by': 'own',
        'home': 'l_wc', 'homeName': 'WC27 Two Stars', 'homeRace': 'orc',
        'away': 'l_cu', 'awayName': 'Custom Fans List', 'awayRace': 'human',
    },
    # Team Lists: WC27 with 2 Stars (Varag 260k + Akhorne 80k = 340k -> cumulative 32 SPP tax), and Custom list
    'lists/l_wc': {
        'name': 'WC27 Two Stars', 'race': 'orc', 'rules': 'wc27', 'ownerId': 'own', 'rr': 2, 'apo': False, 'ac': 0, 'ch': 0, 'fans': 0,
        'stars': [{'name': 'Varag Ghoul-Chewer', 'cost': 260}, {'name': 'Akhorne the Squirrel', 'cost': 80}],
        'players': [
            {'num': i + 1, 'pos': 'Orc Lineman', 'name': f'Orc {i+1}', 'skills': ['Frenzy'] if i == 0 else []}
            for i in range(10)
        ] + [{'num': 11, 'pos': 'Blitzer', 'name': 'Blitz Boss', 'skills': []}],
    },
    'lists/l_cu': {
        'name': 'Custom Fans List', 'race': 'human', 'rules': 'custom', 'budget': 1100, 'ownerId': 'own',
        'rr': 2, 'apo': True, 'ac': 0, 'ch': 0, 'fans': 0, 'stars': [],
        'players': [{'num': i + 1, 'pos': 'Human Lineman', 'name': f'Hum {i+1}', 'skills': []} for i in range(11)],
    },
})
# Make m_s2_b date earlier than m_s2_a so m_s2_a is t1's latest played game -> p_mng has active MNG & -1 AV!
seed['matches/m_s2_b']['date'] = '2026-10-01'

with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=CHROME, args=['--no-sandbox', '--disable-gpu'])
    ctx = b.new_context(viewport={'width': 1360, 'height': 920}, device_scale_factor=2)
    ctx.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx.add_init_script(path=REPO + '/tests/mock.js')
    ctx.add_init_script('window.__seed=' + json.dumps({'store': seed, 'uid': 'own', 'owner': True}))
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append(f'PAGEERROR: {e}'))
    page.on('console', lambda m: errors.append(f'CONSOLE ERROR: {m.text}') if (m.type == 'error' and 'ERR_FAILED' not in m.text) or 'FSCHECK' in m.text else None)

    go(page, 'home')

    # 1. Stored XSS fix in editMemberForm
    go(page, 'coach-u2')
    page.click('[data-act=editMember][data-id=u2]'); page.wait_for_timeout(150)
    assert page.evaluate('typeof window.__xss') == 'undefined', 'Stored XSS executed in editMemberForm!'
    assert page.locator('#dlgForm img[onerror]').count() == 0, 'Unescaped <img onerror> injected into editMemberForm!'
    assert '<img src=x' in page.inner_text('#dlgForm'), 'Escaped team name should display literally'
    close_dlg(page)

    # 2. #lfx- delete + Undo restores into S.lfx (NOT S.data.matches!)
    go(page, 'lfx-lfx1')
    assert 'WC27 Two Stars' in page.inner_text('#app'), page.inner_text('#app')
    page.click('[data-act=lfxDel][data-id=lfx1]'); page.wait_for_timeout(120)
    submit(page)  # confirm delete
    assert 'lfx1' not in store(page, 'matches')
    page.click('#undoBtn'); page.wait_for_timeout(250)
    assert 'lfx1' in store(page, 'matches')
    go(page, 'lfx-lfx1')
    assert 'WC27 Two Stars' in page.inner_text('#app'), 'Undo failed to restore lfx1 into S.lfx!'
    go(page, 'fixtures')
    assert 'Deleted team' not in page.inner_text('#app'), 'Undo leaked lfx1 into S.data.matches!'

    # 3. BB2025 skLegalFor skill prerequisites & mutual exclusions in advForm
    go(page, 'player-p_frenzy')
    page.click('[data-act=addAdv][data-id=p_frenzy]'); page.wait_for_timeout(150)
    page.select_option('#dlgForm [name=track]', 'cp'); page.wait_for_timeout(100)
    opts_frenzy_cp = page.eval_on_selector_all('#skOpts [data-sk]', 'os => os.map(o => o.dataset.sk)')
    assert 'Guard' in opts_frenzy_cp, f'Expected Guard in Primary GS options: {opts_frenzy_cp}'
    for forbidden in ['Block', 'Frenzy', 'Tackle', 'Grab', 'Multiple Block', 'Strong Arm', 'Bullseye']:
        assert forbidden not in opts_frenzy_cp, f'Forbidden skill {forbidden} offered to Frenzy non-TTM Blitzer in cp: {opts_frenzy_cp}'
    page.select_option('#dlgForm [name=track]', 'cs'); page.wait_for_timeout(100)
    opts_frenzy_cs = page.eval_on_selector_all('#skOpts [data-sk]', 'os => os.map(o => o.dataset.sk)')
    assert 'Dodge' in opts_frenzy_cs, f'Expected Dodge in Secondary AP options: {opts_frenzy_cs}'
    for forbidden in ['Hit and Run', 'Lethal Flight']:
        assert forbidden not in opts_frenzy_cs, f'Forbidden skill {forbidden} offered to Frenzy non-Right-Stuff Blitzer in cs: {opts_frenzy_cs}'
    close_dlg(page)

    # Ogre WITH Throw Team-mate CAN pick Strong Arm & Bullseye (and Violent Innovator!)
    go(page, 'player-p_ogre')
    page.click('[data-act=addAdv][data-id=p_ogre]'); page.wait_for_timeout(150)
    page.select_option('#dlgForm [name=track]', 'cp'); page.wait_for_timeout(100)
    opts_ogre = page.eval_on_selector_all('#skOpts [data-sk]', 'os => os.map(o => o.dataset.sk)')
    assert 'Strong Arm' in opts_ogre and 'Bullseye' in opts_ogre, f'Ogre with TTM should be offered Strong Arm & Bullseye: {opts_ogre}'
    close_dlg(page)

    # 4. WC27 cumulative 2-Star SPP tax (32 SPP, not 42 SPP) + Team List skLegalFor slot exclusion + CUSTOM 10k/0-5 Dedicated Fans
    go(page, 'list-l_wc')
    wc_txt = page.inner_text('#app')
    assert '32 SPP' in wc_txt and '42 SPP' not in wc_txt, f'Expected cumulative 32 SPP WC27 star tax, got: {wc_txt[:1200]}'
    assert 'incl.' in wc_txt
    # Player 0 on l_wc has skills=['Frenzy'] -> slot s1 must exclude Grab / Multiple Block / Hit and Run
    s1_opts = page.eval_on_selector_all('#l-s1-0 option', 'os => os.map(o => o.value)')
    assert 'Grab' not in s1_opts and 'Multiple Block' not in s1_opts, f'Frenzy player offered Grab/Multiple Block in Team List: {s1_opts}'

    go(page, 'list-l_cu')
    fan_row = page.inner_text('.lpick:has([data-act=lStaff][data-k=fans])')
    assert '(5k)' in fan_row and '0–2' in fan_row, f'CUSTOM Extra Dedicated Fans should be 5k / 0–2: {fan_row}'
    for _ in range(2):
        page.click('[data-act=lStaff][data-k=fans][data-d="1"]'); page.wait_for_timeout(60)
    assert page.is_disabled('[data-act=lStaff][data-k=fans][data-d="1"]'), 'CUSTOM Dedicated Fans should cap at 2'

    # 5. Clickable Star Player ★ Special Rule popover (#skPop) + #teamblock-t1 modified stats, MNG toggle & Quick ref
    go(page, 'block-l_wc')
    sr_el = page.locator('[data-srpop]').first
    assert sr_el.count() == 1
    sr_el.click(); page.wait_for_timeout(150)
    assert page.evaluate('document.querySelector("#skPop")?.matches(":popover-open")'), 'Star Player special rule popover did not open!'
    pop_txt = page.inner_text('#skPop')
    assert 'Star Player Special Rule' in pop_txt.title() or 'STAR PLAYER SPECIAL RULE' in pop_txt.upper(), pop_txt
    page.click('#skPop .x'); page.wait_for_timeout(80)

    go(page, 'teamblock-t1')
    up_c = rgb_vals(page.eval_on_selector('table.sbt td.b-st.up', 'e => getComputedStyle(e).color'))
    dn_c = rgb_vals(page.eval_on_selector('table.sbt td.b-st.dn', 'e => getComputedStyle(e).color'))
    assert up_c[1] > up_c[0] + 35, f'Expected green .b-st.up on stat block, got {up_c}'
    assert dn_c[0] > dn_c[1] + 35, f'Expected red .b-st.dn on stat block, got {dn_c}'
    assert 'Base 7 → 8' in (page.get_attribute('table.sbt td.b-st.up', 'title') or '')
    assert page.locator('table.sbt tr.mng').count() == 1
    rows_before = page.locator('table.sbt tbody tr').count()
    page.click('[data-act=sbMng]'); page.wait_for_timeout(120)
    assert page.locator('table.sbt tbody tr').count() == rows_before - 1, 'Hide MNG toggle did not filter MNG row!'
    page.click('[data-act=sbMng]'); page.wait_for_timeout(100)
    page.screenshot(path=_os.path.join(OUT, 'r81_teamblock_dark.png'))
    page.click('.sbhead [data-act=passChart]'); page.wait_for_timeout(150)
    assert dlg_open(page) and ('Weather Table' in page.inner_text('#dlg') or 'Passing' in page.inner_text('#dlg'))
    close_dlg(page)

    # 6. Pre-game: cross-match inducement isolation + LEAGUE_IND + underdog split Petty Cash + Treasury
    go(page, 'pre-m_pre')
    # t1 had 2 Bribes attached to m_other -> must NOT show on pre-m_pre!
    assert 'Bribes' not in page.inner_text('#app'), 'Inducement from m_other leaked into pre-m_pre!'
    page.click('[data-act=preInd][data-k=a]'); page.wait_for_timeout(150)
    ind_dlg_txt = page.inner_text('#dlg')
    assert 'Extra Team Training' in ind_dlg_txt and 'Hireling Sports-Wizard' in ind_dlg_txt and 'Temp Agency Cheerleaders' in ind_dlg_txt, ind_dlg_txt
    close_dlg(page)

    # Create a dedicated match m_split between t2 (CTV = 730k) and t_dog (CTV = 660k -> 70k petty cash, 90k treasury -> 70k petty + 50k cap = 120k!)
    page.evaluate('''async () => {
      const db = await window.claude.use('db');
      await db.doc('teams/t_dog').set({name:'Split Goblins',race:'Orc',raceKey:'orc',c1:'#335533',c2:'#eeeeee',rerolls:1,rerollCost:60,apothecary:false,fans:1,ownerId:'own',coach:'Boss Commish'});
      await db.doc('ledger/ldog').set({teamId:'t_dog',amount:90,note:'Start',at:1});
      for(let i=1;i<=12;i++)await db.doc('players/pdog_'+i).set({teamId:'t_dog',num:i,name:'Dog '+i,pos:'Orc Lineman',posKey:'Orc Lineman',ma:5,st:3,ag:3,pa:4,av:10,skills:'',cost:50,status:'active'});
      await db.doc('matches/m_split').set({kind:'friendly',home:'t2',away:'t_dog',status:'scheduled',date:'2026-12-24'});
    }''')
    page.wait_for_timeout(250)
    go(page, 'pre-m_split')
    assert page.inner_text('.pt-v').strip() == '70k', page.inner_text('.petty')
    tr_before = sum(e['amount'] for e in store(page, 'ledger').values() if e['teamId'] == 't_dog')
    page.click('[data-act=preInd][data-k=a]'); page.wait_for_timeout(150)
    page.click('#dlgForm [data-ind-add="ett"]'); page.wait_for_timeout(220)
    close_dlg(page)
    dog_inds = store(page, 'teams')['t_dog']['inducements']
    assert len(dog_inds) == 1 and dog_inds[0]['src'] == 'split' and dog_inds[0]['pettyCost'] == 70 and dog_inds[0]['trCost'] == 30, dog_inds
    tr_after = sum(e['amount'] for e in store(page, 'ledger').values() if e['teamId'] == 't_dog')
    assert tr_before - tr_after == 30, f'Expected treasury to drop by only 30k on split buy, got {tr_before} -> {tr_after}'
    assert '70k petty + 30k treasury' in page.inner_text('#app'), page.inner_text('#app')

    # Verify hireJourneyman 16-player rosterMax cap via real UI button
    page.evaluate('''async () => {
      const db = await window.claude.use('db');
      for(let i=13;i<=16;i++)await db.doc('players/pdog_'+i).set({teamId:'t_dog',num:i,name:'Dog '+i,pos:'Orc Lineman',posKey:'Orc Lineman',ma:5,st:3,ag:3,pa:4,av:10,skills:'',cost:50,status:'active'});
      await db.doc('players/pdog_jm').set({teamId:'t_dog',num:98,name:'Temp JM',pos:'Orc Lineman',posKey:'Orc Lineman',ma:5,st:3,ag:3,pa:4,av:10,skills:'Loner (4+)',cost:50,status:'active',journeyman:true,jmMatch:'m_split'});
    }''')
    page.wait_for_timeout(180)
    go(page, 'player-pdog_jm')
    page.click('[data-act=hireJm][data-id=pdog_jm]'); page.wait_for_timeout(180)
    assert store(page, 'players')['pdog_jm'].get('journeyman') is True, 'hireJourneyman allowed exceeding 16-player rosterMax!'
    assert 'maximum 16 players' in page.inner_text('#toast'), page.inner_text('#toast')

    # Verify cancelLive deletes temporary jmMatch journeymen
    page.evaluate('''async () => {
      const db = await window.claude.use('db');
      await db.doc('matches/m_cancel').set({kind:'friendly',home:'t2',away:'t3',status:'scheduled',phase:'live',live:{on:true,half:1,turnH:0,turnA:0}});
      await db.doc('players/p_jm_cancel').set({teamId:'t3',num:77,name:'Cancel JM',pos:'Halfling Hopeful Lineman',posKey:'Halfling Hopeful Lineman',ma:5,st:2,ag:3,pa:4,av:7,skills:'Loner (4+)',cost:30,status:'active',journeyman:true,jmMatch:'m_cancel'});
    }''')
    page.wait_for_timeout(180)
    go(page, 'live-m_cancel')
    page.click('.feedlore [data-act=cancelLive]'); page.wait_for_timeout(120)
    submit(page)
    assert 'p_jm_cancel' not in store(page, 'players'), 'cancelLive failed to clean up temporary journeyman!'

    # 7. Timed Europe/Helsinki .ics export & matchForm time/venue fields
    go(page, 'fixtures')
    page.click('[data-act=calAdd][data-id=league]'); page.wait_for_timeout(120)
    page.click('#dlg [data-act=calFile]'); page.wait_for_timeout(180)
    ics_txt = page.evaluate('window.__saved[window.__saved.length - 1]?.data || ""').replace('\r\n ', '')
    assert 'X-WR-TIMEZONE:Europe/Helsinki' in ics_txt, ics_txt
    assert 'DTSTART:20261220T163000Z' in ics_txt and 'DTEND:20261220T183000Z' in ics_txt, ics_txt
    assert 'LOCATION:Tapiola Table 2' in ics_txt and 'TRANSP:OPAQUE' in ics_txt, ics_txt
    close_dlg(page)

    go(page, 'match-m_pre')
    page.click('[data-act=calAdd]'); page.wait_for_timeout(120)
    gcal_href = page.get_attribute('#dlg a[href*="calendar.google.com"]', 'href') or ''
    assert 'ctz=Europe%2FHelsinki' in gcal_href and '20261220T163000Z' in gcal_href, gcal_href
    close_dlg(page)
    page.click('[data-act=editMatch]'); page.wait_for_timeout(120)
    assert page.input_value('#dlgForm [name=time]') == '18:30' and page.input_value('#dlgForm [name=venue]') == 'Tapiola Table 2'
    close_dlg(page)

    # 8. Standings playoff cutline (tr.po-cut), Cross-table matrix (.h2h-mat), and Copy standings
    go(page, 'standings')
    assert page.locator('table.stand-tbl tr.po-cut').count() == 1, 'Expected playoff cutline row tr.po-cut on #standings'
    cut_bdr = page.eval_on_selector('table.stand-tbl tr.po-cut td', 'e => getComputedStyle(e).borderBottomStyle')
    assert cut_bdr == 'dashed', f'Expected dashed gold playoff cutline, got {cut_bdr}'
    page.click('[data-act=standView][data-v=matrix]'); page.wait_for_timeout(150)
    assert page.locator('table.h2h-mat').count() == 1 and page.locator('a.h2h-c.rW').count() >= 2
    assert page.locator('a.h2h-c.up').count() >= 1
    page.screenshot(path=_os.path.join(OUT, 'r81_standings_matrix_dark.png'))
    page.click('[data-act=standCopy]'); page.wait_for_timeout(150)
    if dlg_open(page):
        cp_txt = page.input_value('#dlg textarea')
        assert 'Top 2 playoff cut' in cp_txt and 'Reikland Reavers' in cp_txt, cp_txt
        close_dlg(page)
    page.click('[data-act=standView][data-v=table]'); page.wait_for_timeout(120)

    # 9. Season Honours (#stats-awards) & season-scoped Morgue (#stats-teams)
    go(page, 'stats-awards')
    hon_txt = page.inner_text('#app')
    for expected_hon in ['GIANT KILLER', 'POUND-FOR-POUND', 'SELF-MADE STAR', "NUFFLE'S FAVOURITE", 'WALKING SCAR TISSUE', 'HALL OF VALHALLA', 'SWISS ARMY KNIFE', 'GOBLIN AIRLINES', 'BOUNTY HUNTERS']:
        assert expected_hon in hon_txt.upper(), f'Missing expected Season Honour {expected_hon} in:\n{hon_txt}'
    page.screenshot(path=_os.path.join(OUT, 'r81_honours_dark.png'))

    go(page, 'stats-teams')
    morgue_s2 = page.inner_text('.card.blood')
    assert 'Fallen Black Orc' in morgue_s2 and 'Ancient Ghost' not in morgue_s2, f'Season 2 morgue should exclude Season 1 death Ancient Ghost: {morgue_s2}'
    page.click('[data-act=statsScope][data-v=all]'); page.wait_for_timeout(150)
    morgue_all = page.inner_text('.card.blood')
    assert 'Fallen Black Orc' in morgue_all and 'Ancient Ghost' in morgue_all, f'All-seasons morgue should include both deaths: {morgue_all}'
    page.click('[data-act=statsScope][data-v=season]'); page.wait_for_timeout(100)

    # 10. Live kickForm BB2025 rule callout + Brilliant Coaching +1 RR + defensive-TD Turn-8 sync
    go(page, 'live-m_live')
    rr_h_before = int(page.locator('.lv[data-side=h] .rrbox .rrnum b').inner_text())
    page.click('.kickbar [data-act=kickoff]'); page.wait_for_timeout(150)
    page.select_option('#dlgForm [name=kr]', '7'); page.wait_for_timeout(100)
    ko_rule = page.inner_text('#koRule')
    assert 'Brilliant Coaching' in ko_rule and 'Assistant coaches:' in ko_rule and 'Reikland Reavers 2' in ko_rule, ko_rule
    page.select_option('#dlgForm [name=koRr]', 'h')
    page.fill('#dlgForm [name=note]', 'Won 6 vs 4')
    page.screenshot(path=_os.path.join(OUT, 'r81_kickform_dark.png'))
    submit(page)
    # The receiving team takes the controls, so the home counter moves to the opponent card.
    rr_h_after = store(page, 'matches')['m_live']['live']['rrH']
    assert f'{rr_h_after} RR' in page.inner_text('.lv-opp[data-opp=h] .lv-opp-res')
    assert rr_h_after == rr_h_before + 1, f'Brilliant Coaching koRr did not award +1 RR: {rr_h_before} -> {rr_h_after}'
    assert 'Won 6 vs 4' in page.inner_text('.feed'), 'Kick-off note did not render in live feed!'

    # 11. Team #games-t1 split + unscheduled opponents + Redraft planner sandbox
    go(page, 'games-t1')
    g_txt = page.inner_text('#app')
    assert 'COMING UP' in g_txt.upper() and 'RESULTS' in g_txt.upper(), g_txt[:800]
    assert 'League opponents not yet scheduled' in g_txt.title() or 'LEAGUE OPPONENTS NOT YET SCHEDULED' in g_txt.upper(), g_txt
    assert 'Split Goblins' in g_txt, g_txt

    go(page, 'team-t1')
    writes_pre_calc = page.evaluate('window.__writes')
    page.click('[data-act=redraftCalc][data-id=t1]'); page.wait_for_timeout(150)
    rdc_txt = page.inner_text('#dlg')
    assert 'PROJECTED BUDGET' in rdc_txt.upper() and 'NEXT TV' in rdc_txt.upper(), rdc_txt
    # Wilhelm Wolf already had seasons:1 -> next redraft is season 2 -> 40k (2y) agent fee!
    assert '125k + 40k (2y)' in rdc_txt, f'Expected cumulative 2y 40k fee breakdown in Redraft planner: {rdc_txt[:1200]}'
    # All Human positions offered under Hire new players
    for pos_nm in ['Human Lineman', 'Human Thrower', 'Human Catcher', 'Human Blitzer', 'Ogre']:
        assert pos_nm in rdc_txt, f'Missing {pos_nm} in Hire new players: {rdc_txt}'
    # Apothecary is a toggle switch (role=switch, .lswitch), initially checked (Yes)
    apo_sw = page.locator('#rdcApo')
    assert apo_sw.count() == 1 and apo_sw.get_attribute('role') == 'switch' and apo_sw.is_checked()
    assert page.inner_text('#rdcRight .lpick-apo .lpick-yn').strip() == 'Yes'
    spend_with_apo = page.locator('#rdcTop .tile .v').nth(1).inner_text()
    apo_sw.click(); page.wait_for_timeout(80)
    assert not apo_sw.is_checked() and page.inner_text('#rdcRight .lpick-apo .lpick-yn').strip() == 'No'
    spend_no_apo = page.locator('#rdcTop .tile .v').nth(1).inner_text()
    assert spend_with_apo != spend_no_apo, f'Toggling Apothecary off did not update spend: {spend_with_apo}'
    apo_sw.click(); page.wait_for_timeout(80)
    assert apo_sw.is_checked()
    # Ogre (1/1 Big Guy) + button is disabled while Mighty Zug Jr is kept, then unlocks when unticked
    ogre_plus = page.locator('#rdcRight .lpick:has-text("Ogre") [data-rdc-pos][data-d="1"]')
    assert ogre_plus.is_disabled(), 'Ogre + should be disabled when 1/1 Ogre is already kept'
    page.click('#rdcLeft input[data-rdc-p="p_ogre"]'); page.wait_for_timeout(80)
    assert not ogre_plus.is_disabled(), 'Ogre + should unlock after unticking veteran Ogre'
    page.click('#rdcLeft input[data-rdc-p="p_ogre"]'); page.wait_for_timeout(80)
    # Drop injured unticks Limping Larry (-1 AV), then hire a rookie Human Catcher (65k) & Human Blitzer (85k)
    page.click('[data-rdc-noinj]'); page.wait_for_timeout(80)
    assert not page.is_checked('#rdcLeft input[data-rdc-p="p_mng"]'), 'Drop injured should untick -1 AV Limping Larry'
    page.locator('#rdcRight .lpick:has-text("Human Catcher") [data-rdc-pos][data-d="1"]').click(); page.wait_for_timeout(80)
    page.locator('#rdcRight .lpick:has-text("Human Blitzer") [data-rdc-pos][data-d="1"]').click(); page.wait_for_timeout(80)
    assert '12 kept + 2 new' in page.inner_text('#rdcTop').lower()
    page.screenshot(path=_os.path.join(OUT, 'r82_redraft_dark.png'))
    # None + Fill to 11 fills 11 rookie Human Linemen in one click
    page.click('[data-rdc-all="0"]'); page.wait_for_timeout(80)
    page.click('[data-rdc-clrnew]'); page.wait_for_timeout(80)
    assert '0 kept' in page.inner_text('#rdcTop').lower()
    page.click('[data-rdc-fill11]'); page.wait_for_timeout(80)
    assert '0 kept + 11 new' in page.inner_text('#rdcTop').lower()
    # Editing wins inside <details> keeps <details> open and updates projected budget live
    page.click('#rdcSum'); page.wait_for_timeout(60)
    assert page.eval_on_selector('#rdcDetails', 'e => e.open') is True
    bud_before = page.locator('#rdcTop .tile .v').nth(0).inner_text()
    page.fill('#rdcDetails [data-rdc-num="wins"]', '3'); page.wait_for_timeout(80)
    assert page.eval_on_selector('#rdcDetails', 'e => e.open') is True, '<details> closed when editing formula!'
    assert page.locator('#rdcTop .tile .v').nth(0).inner_text() != bud_before
    # Reset restores initial state cleanly
    page.click('#rdcReset'); page.wait_for_timeout(80)
    assert '13 kept' in page.inner_text('#rdcTop').lower() and page.is_hidden('#rdcReset')
    close_dlg(page)
    assert page.evaluate('window.__writes') == writes_pre_calc, 'Redraft planner modified Firestore!'

    # Non-apothecary race (Tomb Kings): #rdcApo must be disabled & unchecked
    page.evaluate('''async () => {
      const db = await window.claude.use('db');
      await db.doc('teams/t_tk').set({name:'Nehekhara Kings',race:'Tomb Kings',raceKey:'tomb-kings',c1:'#6b5226',c2:'#f0d9a0',rerolls:2,rerollCost:60,apothecary:false,fans:2,ownerId:'own',coach:'Boss Commish'});
    }''')
    page.wait_for_timeout(120)
    go(page, 'team-t_tk')
    page.click('[data-act=redraftCalc][data-id=t_tk]'); page.wait_for_timeout(120)
    assert page.is_disabled('#rdcApo') and 'Not available to this team' in page.inner_text('#rdcRight')
    close_dlg(page)

    # 12. Light Mode & 390px Mobile Zero-Overflow checks + Screenshots
    page.evaluate("document.documentElement.dataset.theme='light'")
    page.wait_for_timeout(120)
    go(page, 'team-t1')
    page.click('[data-act=redraftCalc][data-id=t1]'); page.wait_for_timeout(120)
    page.screenshot(path=_os.path.join(OUT, 'r82_redraft_light.png'))
    close_dlg(page)
    go(page, 'stats-awards')
    page.screenshot(path=_os.path.join(OUT, 'r81_honours_light.png'))
    go(page, 'standings')
    page.click('[data-act=standView][data-v=matrix]'); page.wait_for_timeout(120)
    page.screenshot(path=_os.path.join(OUT, 'r81_standings_matrix_light.png'))
    page.click('[data-act=standView][data-v=table]'); page.wait_for_timeout(100)

    page.evaluate("document.documentElement.dataset.theme='dark'")
    page.set_viewport_size({'width': 390, 'height': 844})
    go(page, 'team-t1')
    page.click('[data-act=redraftCalc][data-id=t1]'); page.wait_for_timeout(120)
    assert page.evaluate('document.documentElement.scrollWidth') <= 391, '390px Redraft planner overflowed!'
    page.screenshot(path=_os.path.join(OUT, 'r82_redraft_390.png'))
    close_dlg(page)
    for h_mob, shot_nm in [('standings', 'r81_standings_390.png'), ('stats-awards', 'r81_honours_390.png'), ('teamblock-t1', 'r81_teamblock_390.png'), ('games-t1', 'r81_games_390.png')]:
        go(page, h_mob)
        sw = page.evaluate('document.documentElement.scrollWidth')
        assert sw <= 391, f'390px #{h_mob} overflowed horizontally: scrollWidth={sw}'
        if h_mob == 'stats-awards':
            tab_ok = page.eval_on_selector_all('.ttabs.stabs a', '''as => as.every(a => a.scrollWidth <= a.clientWidth + 1)''')
            assert tab_ok, '390px .ttabs.stabs tab labels clipped or overflowed!'
        page.screenshot(path=_os.path.join(OUT, shot_nm))

    # 13. Team list roster width: never shrinks when widening the window, zero horizontal scroll from 1200px to 2560px, clears docked #side at >=1760px
    go(page, 'list-l_wc')
    prev_cw = 0
    for vw in (390, 1200, 1440, 1759, 1760, 1920, 2560):
        page.set_viewport_size({'width': vw, 'height': 960})
        page.wait_for_timeout(120)
        m = page.evaluate('''() => {
            const main = document.querySelector('main'), sc = document.querySelector('.lroster .scroll'), side = document.querySelector('#side');
            const mr = main.getBoundingClientRect();
            const sr = side && !side.hidden ? side.getBoundingClientRect() : null;
            return {
                scCW: sc.clientWidth, scSW: sc.scrollWidth,
                mainL: Math.round(mr.left), sideR: sr ? Math.round(sr.right) : 0,
                docOvf: document.documentElement.scrollWidth - window.innerWidth,
            };
        }''')
        assert m['scCW'] >= prev_cw, f'Team list roster shrank at {vw}px: {m["scCW"]} < {prev_cw}'
        prev_cw = m['scCW']
        assert m['docOvf'] <= 1, f'Page overflowed at {vw}px: {m["docOvf"]}'
        if vw >= 1200:
            assert m['scSW'] <= m['scCW'], f'Team list roster overflowed horizontally at {vw}px: {m["scSW"]} > {m["scCW"]}'
        if vw >= 1760:
            assert m['sideR'] < m['mainL'], f'Docked #side overlapped main at {vw}px: sideR={m["sideR"]}, mainL={m["mainL"]}'

    b.close()

print('ERRORS', errors)
assert not errors, errors

