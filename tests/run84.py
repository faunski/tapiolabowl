# Blood Bowl Third Season Edition (BB2025 + May/Nov 2026 Errata & FAQ) rules sweep verification:
# 1. D8 Characteristic Improvement table (1..8), +30k AG / +60k ST value increases, and Primary/Secondary
#    fallback (verifying 0-Secondary Vampire Blitzer can fall back to a Chosen Primary skill).
# 2. Low Cost Linemen (Ogre Gnoblars): base cost excluded from Current Team Value (CTV) and 0k Journeymen CTV,
#    while full TV counts base cost and expandable TV breakdown shows the Low Cost Linemen CTV deduction.
# 3. Multi-league Star Player conflict (Norse cannot mix Old World Classic + Chaos Clash stars), Star Player
#    Pairs (Dribl & Drull = 1 Star choice, 2 of 16 match-day spaces), and Josef Bugman staff vs Star exclusion.
# 4. BB2025 Prayers to Nuffle table + live "Roll prayer (N)" button when induced, Multi-Apothecary (Apo 2/2),
#    Superb vs Subpar TTM thrower SPP, and optional non-Turnover failed TTM landing.
# 5. Team Captain mid-season lock for non-admin coaches, Lasting Injury requirement to fire Captain mid-season,
#    Temporarily Retiring occupying 1 of 16 roster slots (0 TV/CTV), and pre-game replacement Captain & Undead Journeyman picker.
# 6. Training Pitch: Big Hand ignores Pouring Rain -1 on Secure the Ball (2+), and chain-pushed Sidestep.
import os as _os, re, json
from playwright.sync_api import sync_playwright

REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.environ.get('SCRATCH_DIR') or _os.path.join(REPO, 'tests', 'out')
_os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []

def go(page, h):
    page.goto(PAGE + '#' + h)
    page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')
    page.wait_for_timeout(200)

def store(page, col):
    d = page.evaluate('Object.fromEntries([...window.__store.entries()])')
    return {k[len(col) + 1:]: v for k, v in d.items() if k.startswith(col + '/') and k.count('/') == col.count('/') + 1}

def put(page, path, obj):
    page.evaluate("([p,o])=>window.claude.use('db').then(db=>db.doc(p).set(o))", [path, obj])
    page.wait_for_timeout(30)

seed = {
    'league/main': {
        'name': 'Tapiola Bowl', 'season': 'Season 1', 'started': True,
        'startTr': 1000, 'rosterMax': 16,
    },
    'members/own': {'name': 'Commissioner', 'owner': True, 'createdAt': 1},
    'members/c1': {'name': 'Coach Mikko', 'createdAt': 2},
    'roles/c1': {'role': 'coach'},
    # 1. Vampire team (Vampire Blitzer has pri='GAS', sec='')
    'teams/t_vamp': {
        'name': 'Sylvania Fang', 'raceKey': 'vampire', 'race': 'Vampire', 'coach': 'Coach Mikko', 'ownerId': 'c1',
        'c1': '#5a1220', 'c2': '#f0d8a8', 'rerolls': 2, 'rerollCost': 60, 'fans': 1, 'apothecary': True,
    },
    'players/vb1': {
        'teamId': 't_vamp', 'num': 1, 'name': 'Count Vorag', 'pos': 'Vampire Blitzer', 'posKey': 'Vampire Blitzer',
        'ma': 6, 'st': 4, 'ag': 2, 'pa': 4, 'av': 9, 'cost': 110, 'skills': 'Bloodlust (3+), Hypnotic Gaze, Juggernaut, Regeneration',
        'pri': 'GAS', 'sec': '', 'sppAdj': 40, 'adv': [], 'status': 'active', 'createdAt': 1,
    },
    # 2. Ogre team (Low Cost Linemen: Gnoblar Lineman base 15k excluded from CTV; Kick Team-mate enables TTM/KTM)
    'teams/t_ogre': {
        'name': 'Firebelly Gutbusters', 'raceKey': 'ogre', 'race': 'Ogre', 'coach': 'Coach Mikko', 'ownerId': 'c1',
        'c1': '#8c3b16', 'c2': '#e8dec5', 'rerolls': 2, 'rerollCost': 70, 'fans': 1, 'apothecary': True,
    },
    'players/og1': {
        'teamId': 't_ogre', 'num': 1, 'name': 'Brog', 'pos': 'Ogre Blocker', 'posKey': 'Ogre Blocker',
        'ma': 5, 'st': 5, 'ag': 4, 'pa': 5, 'av': 10, 'cost': 140,
        'skills': 'Bone Head, Mighty Blow, Thick Skull, Throw Team-mate', 'pri': 'S', 'sec': 'AGP', 'adv': [], 'status': 'active', 'createdAt': 1,
    },
    'players/og2': {
        'teamId': 't_ogre', 'num': 2, 'name': 'Krag Punt', 'pos': 'Ogre Runt Punter', 'posKey': 'Ogre Runt Punter',
        'ma': 5, 'st': 5, 'ag': 4, 'pa': 4, 'av': 10, 'cost': 145,
        'skills': 'Bone Head, Kick Team-mate, Mighty Blow, Thick Skull', 'pri': 'PS', 'sec': 'AG', 'sppAdj': 30, 'adv': [], 'status': 'active', 'createdAt': 2,
    },
    # 2 Gnoblar Linemen: gn1 has +20k skill (20k stays in CTV, 15k base excluded); gn2 base 15k (0k in CTV)
    'players/gn1': {
        'teamId': 't_ogre', 'num': 3, 'name': 'Nibbles', 'pos': 'Gnoblar Lineman', 'posKey': 'Gnoblar Lineman',
        'ma': 5, 'st': 1, 'ag': 3, 'pa': 5, 'av': 6, 'cost': 15,
        'skills': 'Dodge, Right Stuff, Sidestep, Stunty, Titchy', 'pri': 'A', 'sec': 'GD',
        'adv': [{'vt': 'pc', 'track': 'cp', 'skill': 'Diving Tackle', 'value': 20, 'spp': 6}], 'status': 'active', 'createdAt': 3,
    },
    'players/gn2': {
        'teamId': 't_ogre', 'num': 4, 'name': 'Snitch', 'pos': 'Gnoblar Lineman', 'posKey': 'Gnoblar Lineman',
        'ma': 5, 'st': 1, 'ag': 3, 'pa': 5, 'av': 6, 'cost': 15,
        'skills': 'Dodge, Right Stuff, Sidestep, Stunty, Titchy', 'pri': 'A', 'sec': 'GD', 'adv': [], 'status': 'active', 'createdAt': 4,
    },
    # 3. Norse team (Old World Classic OR Chaos Clash; Favoured of Khorne) & Lizardmen team (Lustrian Superleague -> Dribl & Drull)
    'teams/t_norse': {
        'name': 'Skeggi Marauders', 'raceKey': 'norse', 'race': 'Norse', 'coach': 'Coach Mikko', 'ownerId': 'c1',
        'c1': '#1f4e8c', 'c2': '#ffffff', 'rerolls': 3, 'rerollCost': 60, 'fans': 2, 'apothecary': True,
    },
    'teams/t_liz': {
        'name': 'Hexoatl Scales', 'raceKey': 'lizardmen', 'race': 'Lizardmen', 'coach': 'Commissioner', 'ownerId': 'own',
        'c1': '#127369', 'c2': '#f2c641', 'rerolls': 4, 'rerollCost': 70, 'fans': 3, 'apothecary': True,
    },
    # 4. Human team (Team Captain + 15 active + 1 retired = 16 roster slots) & Shambling Undead team (9 players -> 2 Journeymen choice)
    'teams/t_hum': {
        'name': 'Altdorf Eagles', 'raceKey': 'human', 'race': 'Human', 'coach': 'Coach Mikko', 'ownerId': 'c1',
        'c1': '#1c4480', 'c2': '#f4d35e', 'rerolls': 2, 'rerollCost': 50, 'fans': 2, 'apothecary': True,
        'captainId': 'hp1',
    },
    'teams/t_und': {
        'name': 'Sylvania Crypts', 'raceKey': 'shambling-undead', 'race': 'Shambling Undead', 'coach': 'Commissioner', 'ownerId': 'own',
        'c1': '#2d3a32', 'c2': '#c49a3a', 'rerolls': 2, 'rerollCost': 70, 'fans': 1, 'apothecary': False,
    },
    'ledger/l_norse': {'teamId': 't_norse', 'amount': 200, 'note': 'Start', 'date': '2026-12-01', 'at': 1},
    'ledger/l_liz': {'teamId': 't_liz', 'amount': 500, 'note': 'Start', 'date': '2026-12-01', 'at': 1},
    'ledger/l_hum': {'teamId': 't_hum', 'amount': 200, 'note': 'Start', 'date': '2026-12-01', 'at': 1},
}

# Add 15 active Human players (hp1..hp15) + 1 Temporarily Retired player with Lasting Injury (hp16) = 16 total slots!
for i in range(1, 16):
    seed[f'players/hp{i}'] = {
        'teamId': 't_hum', 'num': i, 'name': f'Eagle {i}', 'pos': 'Human Lineman', 'posKey': 'Human Lineman',
        'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 50, 'skills': '', 'pri': 'G', 'sec': 'APS',
        'adv': [], 'inj': [], 'status': 'active', 'createdAt': i,
    }
seed['players/hp16'] = {
    'teamId': 't_hum', 'num': 16, 'name': 'Old Vet', 'pos': 'Human Blitzer', 'posKey': 'Human Blitzer',
    'ma': 7, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 85, 'skills': 'Block, Tackle', 'pri': 'GS', 'sec': 'AP',
    'adv': [], 'inj': [{'kind': 'li-ma', 'date': '2026-12-01', 'gp': 0, 'mng': False}], 'status': 'retired', 'createdAt': 16,
}

# Add 11 Norse Raiders, 14 Lizardmen (so 14 + 2 Dribl & Drull = 16 max!), and 9 Undead players
for i in range(1, 12):
    seed[f'players/np{i}'] = {
        'teamId': 't_norse', 'num': i, 'name': f'Raider {i}', 'pos': 'Norse Raider Lineman', 'posKey': 'Norse Raider Lineman',
        'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 8, 'cost': 50, 'skills': 'Block, Drunkard, Thick Skull, Unsteady',
        'pri': 'G', 'sec': 'ASP', 'adv': [], 'status': 'active', 'createdAt': i,
    }
for i in range(1, 15):
    seed[f'players/lp{i}'] = {
        'teamId': 't_liz', 'num': i, 'name': f'Skink {i}', 'pos': 'Skink Runner Lineman', 'posKey': 'Skink Runner Lineman',
        'ma': 8, 'st': 2, 'ag': 3, 'pa': 4, 'av': 8, 'cost': 60, 'skills': 'Dodge, Stunty',
        'pri': 'A', 'sec': 'GPS', 'adv': [], 'status': 'active', 'createdAt': i,
    }
for i in range(1, 10):
    seed[f'players/up{i}'] = {
        'teamId': 't_und', 'num': i, 'name': f'Ghoul {i}', 'pos': 'Zombie Lineman', 'posKey': 'Zombie Lineman',
        'ma': 4, 'st': 3, 'ag': 4, 'pa': 6, 'av': 9, 'cost': 40, 'skills': 'Regeneration',
        'pri': 'G', 'sec': 'AS', 'adv': [], 'status': 'active', 'createdAt': i,
    }

seed['matches/m_norse'] = {
    'kind': 'league', 'round': 1, 'date': '2026-12-16', 'home': 't_norse', 'away': 't_liz', 'status': 'scheduled', 'createdAt': 1,
}
seed['matches/m_und'] = {
    'kind': 'league', 'round': 1, 'date': '2026-12-16', 'home': 't_hum', 'away': 't_und', 'status': 'scheduled', 'createdAt': 2,
}
seed['matches/m_ogre'] = {
    'kind': 'league', 'round': 1, 'date': '2026-12-16', 'home': 't_ogre', 'away': 't_vamp', 'status': 'scheduled', 'createdAt': 3,
    'live': {
        'on': True, 'half': 1, 'turnH': 1, 'turnA': 0, 'active': 'h',
        'rrH': 2, 'rrMaxH': 2, 'rrUsedH': 0, 'apoH': False,
        'rrA': 2, 'rrMaxA': 2, 'rrUsedA': 0, 'apoA': False,
        'startedAt': 100,
    },
}

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])

    # === PART A: Regular Coach (c1, non-admin) checks ===
    ctx_c = b.new_context(viewport={'width': 1280, 'height': 900})
    ctx_c.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx_c.add_init_script(path=REPO + '/tests/mock.js')
    ctx_c.add_init_script('window.__seed=' + json.dumps({'store': seed, 'uid': 'c1', 'owner': False}))
    pc = ctx_c.new_page()
    pc.on('pageerror', lambda e: errors.append('pc pageerror: ' + str(e)))
    pc.on('console', lambda m: errors.append('pc console: ' + m.text) if (m.type == 'error' and 'ERR_FAILED' not in m.text) or 'FSCHECK' in m.text else None)

    # 1. D8 Characteristic Improvement table (1..8), +30k AG / +60k ST, and Primary fallback on Vampire Blitzer (sec='')
    go(pc, 'player-vb1')
    pc.click('[data-act=addAdv]'); pc.wait_for_timeout(150)
    pc.select_option('#dlgForm [name=track]', 'rc'); pc.wait_for_timeout(100)
    rc_opts = pc.eval_on_selector_all('#dlgForm [name=rcRoll] option', 'os => os.map(o => o.value).filter(Boolean)')
    assert rc_opts == ['1', '2', '3', '4', '5', '6', '7', '8'], f'Expected BB2025 D8 rcRoll options 1..8, got {rc_opts}'
    pc.select_option('#dlgForm [name=rcRoll]', '7'); pc.wait_for_timeout(80)
    assert 'AG or ST' in pc.inner_text('#rcWhat')
    pc.select_option('#dlgForm [name=vt]', 'ag'); pc.wait_for_timeout(50)
    assert pc.input_value('#dlgForm [name=value]') == '30', f'BB2025 +1 AG should add 30k, got {pc.input_value("#dlgForm [name=value]")}'
    pc.select_option('#dlgForm [name=vt]', 'st'); pc.wait_for_timeout(50)
    assert pc.input_value('#dlgForm [name=value]') == '60', f'BB2025 +1 ST should add 60k, got {pc.input_value("#dlgForm [name=value]")}'
    # Roll 1 (AV only), then forego stat for Chosen Primary skill 'Block' (since Vampire Blitzer has 0 Secondary categories!)
    pc.select_option('#dlgForm [name=rcRoll]', '1'); pc.wait_for_timeout(80)
    vt_opts = pc.eval_on_selector_all('#dlgForm [name=vt] option:not([disabled])', 'os => os.map(o => o.value)')
    assert 'p' in vt_opts, f'Chosen Primary fallback should be available on Characteristic roll: {vt_opts}'
    pc.select_option('#dlgForm [name=vt]', 'p'); pc.wait_for_timeout(80)
    pc.fill('#dlgForm [name=skill]', 'Block'); pc.wait_for_timeout(80)
    pc.click('#dsub'); pc.wait_for_timeout(250)
    vb1 = store(pc, 'players')['vb1']
    assert vb1['adv'][0]['skill'] == 'Block' and vb1['adv'][0]['vt'] == 'pe' and vb1['adv'][0]['spp'] == 14 and vb1['adv'][0]['value'] == 30, vb1['adv']

    # 2. Low Cost Linemen CTV deduction on Ogre team (2 Gnoblars = -30k CTV, while +20k skill remains)
    # Full TV = 140 + 145 + (15+20) + 15 + 2*70 (140) + 50 (apo) = 525k; CTV = 525 - 30 = 495k!
    go(pc, 'team-t_ogre')
    pc.click('[data-act=tvToggle]'); pc.wait_for_timeout(150)
    tv_txt = pc.inner_text('#app .tvbd')
    assert '525k' in tv_txt and 'Low Cost Linemen' in tv_txt and '30k' in tv_txt and '495k' in tv_txt, f'Expected Low Cost Linemen CTV breakdown: {tv_txt}'

    # 3. Team Captain mid-season lock for non-admin coach + Lasting Injury firing restriction + 16-slot Retired check
    go(pc, 'team-t_hum')
    assert pc.locator('select[data-cap-team="t_hum"]').count() == 0, 'Mid-season active Team Captain dropdown should be locked for non-admin coach'
    assert 'locked for season' in pc.inner_text('#app .capbar')
    # Trying to hire a 17th player when 15 active + 1 Temporarily Retired = 16 slots must be blocked!
    pc.click('[data-act=addPlayer]'); pc.wait_for_timeout(120)
    assert '16 of 16 players' in pc.inner_text('#toast') and not pc.evaluate('document.getElementById("dlg").open'), pc.inner_text('#toast')
    # Trying to fire healthy Captain Eagle 1 mid-season must be blocked (requires Lasting Injury)
    go(pc, 'player-hp1')
    pc.click('[data-act=firePlayer]'); pc.wait_for_timeout(150)
    assert 'Lasting Injury' in pc.inner_text('#toast'), f'Expected Lasting Injury warning when firing healthy Captain, got: {pc.inner_text("#toast")}'
    assert store(pc, 'players')['hp1']['status'] == 'active'

    # 4. Multi-league Star Player conflict on Norse (Petty cash in #pre-m_norse)
    # Norse CTV = 550 + 180 + 50 = 780k; Lizardmen CTV = 14*60 (840) + 280 + 50 = 1170k -> Norse has 390k petty cash!
    go(pc, 'pre-m_norse')
    pc.click('[data-act=preInd][data-k=h]'); pc.wait_for_timeout(150)
    pc.click('#indModal [data-ind-tab="star"]'); pc.wait_for_timeout(120)
    # Hire Grombrindal (170k, Old World Classic / Halfling Thimble / Worlds Edge — NOT Chaos Clash)
    pc.locator('#indModal [data-ind-star="Grombrindal"]').click(); pc.wait_for_timeout(200)
    assert any(x['name'] == 'Grombrindal' for x in store(pc, 'teams')['t_norse'].get('inducements', []))
    # Now Max Spleenripper (130k, Favoured of Khorne -> Chaos Clash only for Norse) must be disabled with 'Conflicts'!
    max_btn = pc.locator('#indModal [data-ind-star="Max Spleenripper"]')
    assert max_btn.is_disabled() and max_btn.inner_text().strip() == 'Conflicts', max_btn.inner_text()
    # Coach can refund Grombrindal pre-game, and Josef Bugman Staff (100k) disables Josef Bugman Star Player!
    pc.locator('#indModal [data-ind-del]').first.click(); pc.wait_for_timeout(180)
    assert store(pc, 'teams')['t_norse'].get('inducements', []) == [], 'Coach should be able to remove pre-game inducement before match starts'
    pc.click('#indModal [data-ind-tab="std"]'); pc.wait_for_timeout(100)
    pc.click('#indModal [data-ind-add="bugman"]'); pc.wait_for_timeout(180)
    pc.click('#indModal [data-ind-tab="star"]'); pc.wait_for_timeout(100)
    bug_btn = pc.locator('#indModal [data-ind-star="Josef Bugman"]')
    assert bug_btn.is_disabled() and bug_btn.inner_text().strip() == 'Staff hired', bug_btn.inner_text()
    pc.locator('#indModal [data-ind-del]').first.click(); pc.wait_for_timeout(180)
    pc.click('#dlgForm [data-close]'); pc.wait_for_timeout(100)
    ctx_c.close()

    # === PART B: Commissioner / Live Match / Post-Game / Training checks ===
    ctx = b.new_context(viewport={'width': 1280, 'height': 900})
    ctx.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx.add_init_script(path=REPO + '/tests/mock.js')
    ctx.add_init_script('window.__seed=' + json.dumps({'store': seed, 'uid': 'own', 'owner': True}))
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.on('console', lambda m: errors.append('console: ' + m.text) if (m.type == 'error' and 'ERR_FAILED' not in m.text) or 'FSCHECK' in m.text else None)

    # 5. Star Player Pair (Dribl & Drull) = 2 Star Player slots & 2 of 16 match-day spaces on 14-player Lizardmen!
    go(page, 'pre-m_norse')
    page.click('[data-act=preInd][data-k=a]'); page.wait_for_timeout(150)
    page.click('#indModal [data-ind-tab="star"]'); page.wait_for_timeout(120)
    page.locator('#indModal [data-ind-star="Dribl & Drull"]').click(); page.wait_for_timeout(200)
    liz_inds = store(page, 'teams')['t_liz'].get('inducements', [])
    assert any(x['name'] == 'Dribl & Drull' for x in liz_inds), f'14-player Lizardmen should fit 2-player pair Dribl & Drull (16 total): {liz_inds}'
    assert '2/2 Stars' in page.inner_text('#indModal .sp-bar')
    # Pair uses both Star Player slots (2/2), so hiring another Star (Boa Kon'ssstriktr) is disabled with 'Max 2'!
    boa_btn = page.locator('#indModal [data-ind-star="Boa Kon\'ssstriktr"]')
    assert boa_btn.is_disabled() and boa_btn.inner_text().strip() == 'Max 2', boa_btn.inner_text()
    page.click('#dlgForm [data-close]'); page.wait_for_timeout(100)

    # 6. Pre-game Shambling Undead Journeyman picker (Skeleton vs Zombie) + Replacement Team Captain picker when Captain died
    put(page, 'players/hp1', {**store(page, 'players')['hp1'], 'status': 'dead', 'inj': [{'kind': 'dead', 'date': '2026-12-10', 'gp': 0}]})
    go(page, 'pre-m_und')
    assert page.locator('select[data-cap-team="t_hum"]').count() == 1, 'Pre-game should prompt for replacement Team Captain when previous Captain died!'
    page.select_option('select[data-cap-team="t_hum"]', 'hp2'); page.wait_for_timeout(200)
    assert store(page, 'teams')['t_hum']['captainId'] == 'hp2'
    # Undead Journeyman position selector: pick Zombie Lineman (overriding 1st-listed Skeleton Lineman)
    assert page.locator('#pre-jp-a').count() == 1, 'Shambling Undead should show Skeleton vs Zombie Journeyman selector'
    page.select_option('#pre-jp-a', 'Zombie Lineman'); page.wait_for_timeout(80)
    page.click('[data-act=addJourney][data-k=a]'); page.wait_for_timeout(250)
    und_jms = [q for q in store(page, 'players').values() if q.get('teamId') == 't_und' and q.get('journeyman')]
    assert len(und_jms) == 2 and all(q['posKey'] == 'Zombie Lineman' for q in und_jms), und_jms

    # 7. Live Match: Induced Prayers to Nuffle ("Roll prayer (2)" button & BB2025 table), Multi-Apothecary (2/2),
    #    Kick Team-mate enabling TTM/KTM button, Subpar TTM (0 thrower SPP, 1 lander SPP), and non-TO failed landing!
    put(page, 'teams/t_ogre', {
        **store(page, 'teams')['t_ogre'],
        'inducements': [
            {'id': 'ip1', 'k': 'prayers', 'name': 'Prayer to Nuffle', 'cost': 25, 'qty': 2, 'src': 'petty', 'mid': 'm_ogre'},
            {'id': 'ia1', 'k': 'wanderingApo', 'name': 'Wandering Apothecary', 'cost': 100, 'qty': 1, 'src': 'petty', 'mid': 'm_ogre'},
        ],
    })
    go(page, 'live-m_ogre')
    lv_h = page.locator('#app .lv').nth(0)
    # .evb-sub has 2 buttons (Own injury, Sent off), while .lv-res-ex has "Roll prayer (2)"!
    assert lv_h.locator('.evb-sub .btn').count() == 2
    pray_btn = lv_h.locator('.lv-res-ex [data-act=ev][data-k=prayer]')
    assert pray_btn.count() == 1 and 'Roll prayer (2)' in pray_btn.inner_text(), pray_btn.inner_text()
    pray_btn.click(); page.wait_for_timeout(150)
    dlg_txt = page.inner_text('#dlgForm')
    assert 'Blessing of Nuffle' in dlg_txt or 'Dazzling Catching' in dlg_txt or 'Roll D16' in dlg_txt, dlg_txt
    page.click('#prayRollBtn'); page.wait_for_timeout(100)
    page.click('#dsub'); page.wait_for_timeout(250)
    assert 'Roll prayer (1)' in lv_h.locator('.lv-res-ex [data-act=ev][data-k=prayer]').inner_text()

    # A second coach can change the turn or use the remaining prayer while the form is open.
    before = store(page, 'matches')['m_ogre']
    live = before['live']
    for change, message in [
        ({'active': 'a', 'turnA': 1}, 'The turn changed'),
        ({'turnBuf': live['turnBuf'] + [{'id': 'other', 't': 'prayer', 'team': 'h', 'name': 'Other coach'}]},
         'No prayers left'),
    ]:
        pray_btn.click()
        page.click('#prayRollBtn')
        updated = {**live, **change}
        put(page, 'matches/m_ogre', {**before, 'live': updated})
        page.click('#dsub')
        page.locator('#dmsg').filter(has_text=message).wait_for(timeout=4000)
        assert store(page, 'matches')['m_ogre']['live']['turnBuf'] == updated['turnBuf']
        page.keyboard.press('Escape')
        if 'turnBuf' in change:
            assert pray_btn.is_disabled()
        put(page, 'matches/m_ogre', before)
        page.wait_for_function("document.querySelector('.lv[data-side=h] [data-k=prayer]:enabled') !== null")

    # Multi-Apothecary: Ogre has team Apothecary + 1 Wandering Apothecary = Apo 2/2 -> click once -> Apo 1/2 (not fully used!) -> click twice -> Apo 0/2
    apo_btn = lv_h.locator('[data-act=apoTog]')
    assert 'Apo 2/2' in apo_btn.inner_text(), apo_btn.inner_text()
    apo_btn.click(); page.wait_for_timeout(200)
    assert 'Apo 1/2' in apo_btn.inner_text() and store(page, 'matches')['m_ogre']['live']['apoH'] is False
    apo_btn.click(); page.wait_for_timeout(200)
    assert 'Apo used (2/2)' in apo_btn.inner_text() and store(page, 'matches')['m_ogre']['live']['apoH'] is True

    # TTM: Subpar throw (superb unchecked) + safe landing -> 0 thrower SPP, 1 lander SPP!
    lv_h.locator('[data-act=ev][data-k=ttm]').click(); page.wait_for_timeout(150)
    page.select_option('#dlgForm [name=pid]', 'og2')   # Ogre Runt Punter (Kick Team-mate!)
    page.select_option('#dlgForm [name=tpid]', 'gn1')
    page.uncheck('#dlgForm [name=superb]')
    page.check('#dlgForm [name=land]')
    page.click('#dsub'); page.wait_for_timeout(250)
    # TTM failed landing WITHOUT ball carrier (ttmTo unchecked) -> NO Turnover prompt!
    lv_h.locator('[data-act=ev][data-k=ttm]').click(); page.wait_for_timeout(150)
    page.select_option('#dlgForm [name=pid]', 'og1')
    page.select_option('#dlgForm [name=tpid]', 'gn2')
    page.uncheck('#dlgForm [name=land]'); page.wait_for_timeout(60)
    assert page.locator('#dlgForm [name=ttmTo]').is_visible() and page.locator('#dlgForm [name=ttmTo]').is_checked()
    page.uncheck('#dlgForm [name=ttmTo]')
    page.click('#dsub'); page.wait_for_timeout(250)
    assert page.locator('.to-prompt').count() == 0, 'Non-ball-carrier failed TTM landing with ttmTo unchecked should NOT trigger turnover prompt'

    # Commit turn & check postSource SPP on #post-m_ogre (og2 has 0 TTM SPP, gn1 has 1 Land SPP)
    page.click('[data-act=endTurn]'); page.wait_for_timeout(250)
    put(page, 'matches/m_ogre', {**store(page, 'matches')['m_ogre'], 'phase': 'post', 'live': {**store(page, 'matches')['m_ogre']['live'], 'on': False}})
    go(page, 'post-m_ogre')
    page.click('#mvpfold-h summary'); page.wait_for_timeout(120)
    og2_row = page.locator('#mvpfold-h .plr[data-pid=og2]').inner_text()
    gn1_row = page.locator('#mvpfold-h .plr[data-pid=gn1]').inner_text()
    assert 'TTM' not in og2_row, f'Subpar TTM thrower should NOT earn 1 TTM SPP: {og2_row}'
    assert '1 Land' in gn1_row, f'Safe landing on Subpar TTM should still earn lander 1 SPP: {gn1_row}'

    # 8. Training Pitch: Big Hand ignores Pouring Rain -1 on Secure the Ball (2+), and chain-push Sidestep
    go(page, 'training')
    page.select_option('#trScen', 'pickup'); page.wait_for_timeout(180)
    page.click('.trc[data-x="6"][data-y="5"]'); page.wait_for_timeout(120)
    page.check('#trRain'); page.wait_for_timeout(120)
    assert 'Legal — 3+' in page.inner_text('#app .trexp'), page.inner_text('#app .trexp')
    page.check('#app [data-trsk="Big Hand"]'); page.wait_for_timeout(150)
    assert 'Legal — 2+' in page.inner_text('#app .trexp') and 'Big Hand ignores Pouring Rain' in page.inner_text('#app .trexp'), page.inner_text('#app .trexp')

    page.select_option('#trScen', 'chain'); page.wait_for_timeout(180)
    page.click('.trpl[data-pid="a2"]'); page.wait_for_timeout(120)
    page.check('#app [data-trsk="Sidestep"]'); page.wait_for_timeout(150)
    assert 'has Sidestep' in page.inner_text('#app .trexp'), f'Expected chain-pushed player Sidestep explanation, got: {page.inner_text("#app .trexp")}'

    page.screenshot(path=_os.path.join(OUT, 'run84_training_chain_sidestep.png'))
    ctx.close()
    b.close()

print('ERRORS', errors)
assert not errors, errors
print('run84 PASS: BB2025 Third Season Edition rules & edge-case sweep verified!')
