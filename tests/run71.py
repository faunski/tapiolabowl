# Anti-loophole audit: mandatory hire payment, no custom race for coaches, no hand-added SPP/injuries/delAdv for coaches,
# no release->spend->reactivate exploit, no pre-start journeymen, and hard <= 1000k TV cap during team building.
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
        loc = page.locator(f'#dlgForm [name="{name}"]')
        t = loc.get_attribute('type'); tag = loc.evaluate('e=>e.tagName')
        if t == 'checkbox':
            if bool(val) != loc.is_checked(): loc.click()
        elif tag == 'SELECT': loc.select_option(val)
        else: loc.fill(str(val))

def submit(page): page.click('#dsub'); page.wait_for_timeout(300)
def dlg(page): return page.evaluate('document.getElementById("dlg").open')
def go(page, h): page.goto(PAGE + '#' + h); page.wait_for_timeout(250)
def store(page, col):
    d = page.evaluate('Object.fromEntries([...window.__store.entries()])')
    return {k[len(col) + 1:]: v for k, v in d.items() if k.startswith(col + '/') and k.count('/') == col.count('/') + 1}

def as_user(page, uid, owner, h='home'):
    st = page.evaluate('window.__store?Object.fromEntries(window.__store.entries()):{}')
    page.add_init_script('window.__seed=' + json.dumps({'store': st, 'uid': uid, 'owner': owner}))
    page.goto(PAGE + '#' + h); page.reload(); page.wait_for_timeout(400)
    page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')

def put(page, path, obj):
    page.evaluate("([p,o])=>window.claude.use('db').then(db=>db.doc(p).set(o))", [path, obj]); page.wait_for_timeout(30)

def treasury(page, tid):
    led = store(page, 'ledger'); t = store(page, 'teams').get(tid) or {}; pb = t.get('preBuf') or {}
    pb_amt = 0 if (pb.get('bid') and pb.get('bid') in led) else int(pb.get('amt') or 0)
    return sum(e['amount'] for e in led.values() if e['teamId'] == tid) + pb_amt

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
    put(page, 'members/u2', {'name': 'Coach Two', 'createdAt': 2}); put(page, 'roles/u2', {'role': 'coach'})
    put(page, 'league/main', {'name': 'Tapiola', 'season': 'S1', 'started': False})
    put(page, 'teams/foes', {'name': 'Foes', 'raceKey': 'orc', 'race': 'Orc', 'rerollCost': 60, 'fans': 1, 'ownerId': 'own'})

    # ---------- 1. Coach cannot pick "Other / custom" race in Add team
    as_user(page, 'u2', False, 'teams')
    page.click('[data-act=addTeam]'); page.wait_for_timeout(150)
    race_opts = page.eval_on_selector_all('#dlgForm [name=raceKey] option', 'os=>os.map(o=>o.value)')
    assert '' not in race_opts, race_opts
    # Even DOM injection of empty option is rejected
    page.evaluate("(()=>{const s=document.querySelector('#dlgForm [name=raceKey]');const o=document.createElement('option');o.value='';s.appendChild(o);s.value=''})()")
    fill(page, {'name': 'Cheaters'}); submit(page)
    assert dlg(page) and 'Choose a team roster' in page.inner_text('#dmsg'), page.inner_text('#dmsg')
    fill(page, {'raceKey': 'human', 'name': 'Honest Humans'}); submit(page); assert not dlg(page), page.inner_text('#dmsg')
    tid = [k for k, v in store(page, 'teams').items() if v['name'] == 'Honest Humans'][0]
    assert treasury(page, tid) == 1000

    # ---------- 2. No pay checkbox on Hire player; hiring always deducts treasury
    page.click('#app [data-act=addPlayer]'); page.wait_for_timeout(150)
    assert page.locator('#dlgForm [name=pay]').count() == 0
    fill(page, {'posKey': 'Ogre', 'name': 'Big O'}); submit(page); assert not dlg(page), page.inner_text('#dmsg')
    ogre = [k for k, v in store(page, 'players').items() if v['name'] == 'Big O'][0]
    assert store(page, 'players')[ogre]['paid'] == 140 and treasury(page, tid) == 860

    # ---------- 3. Coach cannot see Status in Edit player during team building, nor addEv / addInj / delAdv
    go(page, 'player-' + ogre)
    assert page.locator('[data-act=addEv]').count() == 0 and page.locator('[data-act=addInj]').count() == 0
    page.click('[data-act=editPlayer]'); page.wait_for_timeout(150)
    assert page.locator('#dlgForm [name=status]').count() == 0
    page.click('#dlgForm [data-close]')

    # ---------- 4. Hard <= 1000k TV cap during team building even if extra treasury / SPP existed
    # Seed 800k more in active players (total TV = 940k) + inject extra treasury + SPP on Big O
    for i in range(10):
        put(page, f'players/p{i}', {'teamId': tid, 'num': i + 2, 'name': f'Lino {i+1}', 'pos': 'Human Lineman', 'posKey': 'Human Lineman', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 50, 'skills': '', 'pri': 'G', 'sec': 'ASD', 'status': 'active', 'paid': 50, 'adv': []})
    for i in range(4):
        put(page, f'players/c{i}', {'teamId': tid, 'num': i + 12, 'name': f'Catch {i+1}', 'pos': 'Human Catcher', 'posKey': 'Human Catcher', 'ma': 8, 'st': 2, 'ag': 3, 'pa': 4, 'av': 8, 'cost': 75, 'skills': 'Catch, Dodge', 'pri': 'GA', 'sec': 'SPD', 'status': 'active', 'paid': 75, 'adv': []})
    # Current TV = 140 + 500 + 300 = 940k. Give bonus treasury so treasury alone wouldn't stop them!
    put(page, 'ledger/bonus', {'teamId': tid, 'amount': 500, 'note': 'Pre-season bonus', 'date': '2026-12-01', 'at': 100})
    go(page, 'team-' + tid)
    # Trying to hire a 75k Thrower (940 + 75 = 1015k > 1000k) must be blocked!
    page.click('#app [data-act=addPlayer]'); page.wait_for_timeout(150)
    fill(page, {'posKey': 'Human Thrower', 'name': 'Too Much'}); submit(page); page.wait_for_timeout(200)
    assert dlg(page) and "can't go above 1,000k" in page.inner_text('#dmsg'), page.inner_text('#dmsg')
    page.click('#dlgForm [data-close]')
    # Hiring a 50k Lineman (940 + 50 = 990k <= 1000k) succeeds!
    page.click('#app [data-act=addPlayer]'); page.wait_for_timeout(150)
    fill(page, {'posKey': 'Human Lineman', 'name': 'Just Fits'}); submit(page); assert not dlg(page), page.inner_text('#dmsg')
    # Now TV = 990k. Buying a 50k Re-roll (990 + 50 = 1040k > 1000k) must be blocked!
    page.click('[data-act=staff][data-k=rerolls][data-d="1"]'); page.wait_for_timeout(250)
    assert "can't go above 1,000k" in page.inner_text('#toast') and store(page, 'teams')[tid].get('rerolls', 0) == 0
    # Buying a 10k Assistant Coach (990 + 10 = 1000k) succeeds, and a second one (1010k) is blocked!
    page.click('[data-act=staff][data-k=assistants][data-d="1"]'); page.wait_for_timeout(250)
    assert store(page, 'teams')[tid].get('assistants', 0) == 1
    page.click('[data-act=staff][data-k=assistants][data-d="1"]'); page.wait_for_timeout(250)
    assert "can't go above 1,000k" in page.inner_text('#toast') and store(page, 'teams')[tid].get('assistants', 0) == 1
    # Trying to buy a +20k advancement on Big O at 1000k TV must be blocked during team building!
    put(page, 'players/' + ogre, {**store(page, 'players')[ogre], 'ev': [{'k': 'td', 'n': 10, 'date': '2026-12-01', 'at': 1}]})
    go(page, 'player-' + ogre); page.click('[data-act=addAdv]'); page.wait_for_timeout(150)
    fill(page, {'track': 'cp', 'skill': 'Guard'}); submit(page); page.wait_for_timeout(200)
    assert dlg(page) and "can't go above 1,000k" in page.inner_text('#dmsg'), page.inner_text('#dmsg')
    page.click('#dlgForm [data-close]')

    # ---------- 5. Pre-start journeymen blocked for coaches AND admins
    put(page, 'teams/short', {'name': 'Shorties', 'raceKey': 'human', 'race': 'Human', 'rerollCost': 50, 'fans': 1, 'ownerId': 'u2'})
    put(page, 'matches/mf1', {'kind': 'friendly', 'home': 'short', 'away': 'foes', 'status': 'scheduled', 'createdAt': 50})
    go(page, 'pre-mf1'); page.wait_for_timeout(250)
    assert page.locator('[data-act=addJourney]').count() == 0, 'Pre-start journeymen button must be hidden before league starts'
    assert 'Journeymen can only be added once the league has started' in page.inner_text('#app')
    assert len([v for v in store(page, 'players').values() if v['teamId'] == 'short']) == 0

    # ---------- 6. Admin is ALSO hard-capped at <= 1000k TV during team building (hire, staff, apo, adv, ovr cost edit, checklist)
    as_user(page, 'own', True, 'team-' + tid)
    # Remove one 50k Lineman so roster has 15/16 players and TV = 950k (with plenty of bonus treasury)
    page.evaluate("window.claude.use('db').then(db=>db.doc('players/p9').delete())"); page.wait_for_timeout(150)
    go(page, 'team-' + tid)
    # Admin cannot hire a 75k Thrower (950 + 75 = 1025k > 1000k TV)
    page.click('#app [data-act=addPlayer]'); page.wait_for_timeout(150)
    fill(page, {'posKey': 'Human Thrower', 'name': 'Admin Over Cap'}); submit(page); page.wait_for_timeout(200)
    assert dlg(page) and "can't go above 1,000k" in page.inner_text('#dmsg'), page.inner_text('#dmsg')
    page.click('#dlgForm [data-close]')
    # Admin CAN buy 1 Re-roll (50k -> 1000k TV), then CANNOT buy a 2nd Re-roll or Apothecary past 1000k TV
    page.click('[data-act=staff][data-k=rerolls][data-d="1"]'); page.wait_for_timeout(250)
    assert store(page, 'teams')[tid].get('rerolls', 0) == 1
    if not page.locator('.ckl').evaluate('e=>e.open'):
        page.click('.ckl summary'); page.wait_for_timeout(80)
    assert 'Team value: 1,000k / 1,000k' in page.inner_text('.ckl'), page.inner_text('.ckl')
    page.click('[data-act=staff][data-k=rerolls][data-d="1"]'); page.wait_for_timeout(250)
    assert "can't go above 1,000k" in page.inner_text('#toast') and store(page, 'teams')[tid].get('rerolls', 0) == 1
    page.click('[data-act=apoToggle]'); page.wait_for_timeout(250)
    assert "can't go above 1,000k" in page.inner_text('#toast') and not store(page, 'teams')[tid].get('apothecary')
    # Admin cannot add advancement past 1000k TV (even if attempting to zero out value)
    go(page, 'player-' + ogre); page.click('[data-act=addAdv]'); page.wait_for_timeout(150)
    fill(page, {'track': 'cp', 'skill': 'Guard', 'value': '0'}); submit(page); page.wait_for_timeout(200)
    assert dlg(page) and "can't go above 1,000k" in page.inner_text('#dmsg'), page.inner_text('#dmsg')
    page.click('#dlgForm [data-close]')
    # Admin cannot raise an existing player's cost via statOverride past 1000k TV
    page.click('[data-act=editPlayer]'); page.wait_for_timeout(150)
    page.check('#dlgForm [name=ovr]'); page.wait_for_timeout(80)
    fill(page, {'cost': '200'}); submit(page); page.wait_for_timeout(200)
    assert dlg(page) and "can't go above 1,000k" in page.inner_text('#dmsg'), page.inner_text('#dmsg')
    page.click('#dlgForm [data-close]')
    # Admin cannot re-activate a refunded player without enough treasury (and also blocked by 1000k TV cap)
    put(page, 'players/rel1', {'teamId': tid, 'num': 99, 'name': 'Rel Guy', 'pos': 'Ogre', 'posKey': 'Ogre', 'ma': 5, 'st': 5, 'ag': 4, 'pa': 5, 'av': 10, 'cost': 140, 'status': 'released', 'refunded': 140, 'paid': 140, 'adv': []})
    put(page, 'ledger/drain', {'teamId': tid, 'amount': -1300, 'note': 'Drain', 'date': '2026-12-01', 'at': 200})
    go(page, 'player-rel1'); page.click('[data-act=editPlayer]'); page.wait_for_timeout(150)
    fill(page, {'status': 'active'}); submit(page); page.wait_for_timeout(200)
    assert dlg(page) and 'treasury has' in page.inner_text('#dmsg') and "can't go above 1,000k" in page.inner_text('#dmsg'), page.inner_text('#dmsg')
    page.click('#dlgForm [data-close]')
    # Pre-start journeymen also hidden for admin
    go(page, 'pre-mf1'); page.wait_for_timeout(200)
    assert page.locator('[data-act=addJourney]').count() == 0
    # Checklist flags a team seeded over 1000k TV
    put(page, 'players/over1', {'teamId': tid, 'num': 98, 'name': 'Sneak', 'pos': 'Human Lineman', 'posKey': 'Human Lineman', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 50, 'skills': '', 'pri': 'G', 'sec': 'ASD', 'status': 'active', 'paid': 50, 'adv': []})
    go(page, 'team-' + tid); page.wait_for_timeout(200)
    assert '1,050k / 1,000k' in page.inner_text('.ckl') and 'to fix' in page.inner_text('.ckl'), page.inner_text('.ckl')

    # ---------- 6b. Admin-only pre-start over-budget alert (TV + treasury + extra dedicated fans > starting treasury)
    # Exact 1000k team (650k TV + 340k treasury + 2 extra DF [fans=3 -> 10k at BB2025 5k each] = 1000k): NO admin alert
    put(page, 'teams/auditok', {'name': 'Exact Budget', 'raceKey': 'human', 'race': 'Human', 'rerollCost': 50, 'rerolls': 2, 'fans': 3, 'ownerId': 'u2'})
    put(page, 'ledger/aok', {'teamId': 'auditok', 'amount': 70, 'note': 'Remaining', 'date': '2026-12-01', 'at': 1})
    for i in range(11):
        cost_i = 85 if i < 4 else (75 if i < 8 else (80 if i == 8 else 90))
        put(page, f'players/ao{i}', {'teamId': 'auditok', 'num': i + 1, 'name': f'Ok{i+1}', 'pos': 'Human Lineman', 'posKey': 'Human Lineman', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 50, 'skills': '', 'pri': 'G', 'sec': 'ASD', 'status': 'active', 'paid': 50, 'adv': []})
    # 11 * 50 = 550k players + 2 * 50 = 100k RR = 650k TV; set treasury = 340k + 10k extra DF = 1000k exact!
    put(page, 'ledger/aok', {'teamId': 'auditok', 'amount': 340, 'note': 'Remaining', 'date': '2026-12-01', 'at': 1})
    go(page, 'team-auditok'); page.wait_for_timeout(200)
    assert page.locator('.ckl-alert').count() == 0, page.inner_text('.ckl')
    # Now bump fans from 3 -> 7 (+20k extra DF -> 650 TV + 340 treasury + 30 extra DF = 1,020k, +20k over!):
    # Admin MUST see the alert (checklist auto-opened) AND see it in Start the league; coach must NOT see it!
    put(page, 'teams/auditok', {**store(page, 'teams')['auditok'], 'fans': 7})
    go(page, 'team-auditok'); page.wait_for_timeout(200)
    assert page.locator('.ckl-alert').count() == 1 and page.locator('.ckl').evaluate('e=>e.open') is True
    al_txt = page.locator('.ckl-alert').inner_text()
    assert 'Admin alert' in al_txt and '650k' in al_txt and '340k' in al_txt and '30k' in al_txt and '1,020k' in al_txt and '20k' in al_txt, al_txt
    go(page, 'league'); page.click('[data-act=startLeague]'); page.wait_for_timeout(150)
    assert 'Over starting budget by +20k' in page.inner_text('#dlgForm'), page.inner_text('#dlgForm')
    page.click('#dlgForm [data-close]')
    # Non-admin coach does NOT see the admin alert
    as_user(page, 'u2', False, 'team-auditok')
    assert page.locator('.ckl-alert').count() == 0 and 'Admin alert' not in page.inner_text('.ckl'), page.inner_text('.ckl')

    # ---------- 7. Once league starts, coach CAN grow above 1000k TV via advancements, and delAdv stays hidden for coaches
    put(page, 'league/main', {'name': 'Tapiola', 'season': 'S1', 'started': True})
    as_user(page, 'u2', False, 'player-' + ogre)
    page.click('[data-act=addAdv]'); page.wait_for_timeout(150)
    fill(page, {'track': 'cp', 'skill': 'Guard'}); submit(page); page.wait_for_timeout(250)
    assert not dlg(page), page.inner_text('#dmsg')
    assert len(store(page, 'players')[ogre]['adv']) == 1
    assert page.locator('[data-act=delAdv]').count() == 0   # coach cannot delete advancements to re-roll

    b.close()
print('ERRORS', errors)
assert not errors, errors
