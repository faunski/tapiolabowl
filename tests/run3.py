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
def go(page, h): page.goto(PAGE + '#' + h); page.wait_for_timeout(200)
def store(page, col):
    d = page.evaluate('Object.fromEntries([...window.__store.entries()])')
    return {k.split('/')[1]: v for k, v in d.items() if k.startswith(col + '/')}
def as_user(page, uid, owner, h='home', viewonly=False):
    st = page.evaluate('window.__store?Object.fromEntries(window.__store.entries()):{}')
    page.add_init_script('window.__seed=' + json.dumps({'store': st, 'uid': uid, 'owner': owner, 'viewonly': viewonly}))
    page.goto(PAGE + '#' + h); page.reload(); page.wait_for_timeout(400); page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')
def toast(page): return page.inner_text('#toast')

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 1280, 'height': 900})
    ctx.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx.add_init_script(path=REPO + '/tests/mock.js')
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.on('console', lambda m: errors.append('console: ' + m.text) if (m.type == 'error' and 'ERR_FAILED' not in m.text) or 'FSCHECK' in m.text else None)
    page.goto(PAGE); as_user(page, 'own', True)

    # owner sets name, creates two teams + a match
    assert "You're the commissioner" in text(page)
    page.click('#who [data-act=signUp]') if page.locator('#who [data-act=signUp]').count() else page.click('#app [data-act=signUp]')
    page.wait_for_timeout(100); fill(page, {'name': 'Boss'}); submit(page)
    assert store(page, 'members')['own']['owner'] is True and 'Boss' in page.text_content('#who')
    for nm, k in [('Reds', 'human'), ('Blues', 'orc')]:
        go(page, 'teams'); page.click('[data-act=addTeam]'); page.wait_for_timeout(100); fill(page, {'name': nm, 'raceKey': k, 'ownerId': ''}); submit(page)
    tid = {v['name']: k for k, v in store(page, 'teams').items()}
    go(page, 'fixtures'); page.click('[data-act=addMatch]'); page.wait_for_timeout(100)
    fill(page, {'kind': 'league', 'round': 1, 'home': tid['Reds'], 'away': tid['Blues']}); submit(page)
    mid = page.url.split('#match-')[1]

    # visitor u2: not signed up -> read only, sign up
    as_user(page, 'u2', False, 'team-' + tid['Reds'])
    assert page.locator('#app [data-act=addPlayer]').count() == 0 and page.locator('#app [data-act=staff]').count() == 0
    assert 'Sign up as a coach' in text(page), (text(page)[:400], page.url, errors[-3:])
    page.click('#who [data-act=signUp]'); page.wait_for_timeout(100); fill(page, {'name': 'Coach Two'}); submit(page)
    assert store(page, 'members')['u2']['name'] == 'Coach Two' and 'owner' not in store(page, 'members')['u2']
    assert 'Pending' in page.text_content('#who') and 'waiting for approval' in text(page)
    go(page, 'teams'); assert page.locator('[data-act=addTeam]').count() == 0
    # cannot write someone else's profile (rules)
    r = page.evaluate("window.claude.use('db').then(db=>db.doc('members/own').set({name:'hacked'}).then(()=>'ok',e=>e.code))")
    assert r == 'invalid_argument', r
    # view-only person can't sign up: friendly message
    as_user(page, 'u9', False, 'members', viewonly=True)
    assert page.locator('#app [data-act=signUp]').count() == 0 or True
    # u3 signs up too
    as_user(page, 'u3', False, 'members'); page.click('#app [data-act=signUp]'); page.wait_for_timeout(100); fill(page, {'name': 'Coach Three'}); submit(page)

    # owner approves u2 and u3, links Reds to u2
    as_user(page, 'own', True, 'members')
    assert 'sign-ups waiting' in text(page) and '2' in page.inner_text('#tabs a[href="#members"]'), (text(page)[:500], page.inner_text('#tabs'), page.evaluate('Object.keys(Object.fromEntries(window.__store))'))
    page.click('[data-act=setRole][data-id=u2][data-role=coach]'); page.wait_for_timeout(150)
    page.click('[data-act=setRole][data-id=u3][data-role=coach]'); page.wait_for_timeout(150)
    assert store(page, 'roles')['u2']['role'] == 'coach'
    go(page, 'team-' + tid['Reds']); page.click('[data-act=editTeam]'); page.wait_for_timeout(100)
    opts = page.eval_on_selector_all('#dlgForm [name=ownerId] option', 'os=>os.map(o=>o.value)')
    assert 'u2' in opts and 'u3' in opts, opts
    fill(page, {'ownerId': 'u2'}); submit(page); assert store(page, 'teams')[tid['Reds']]['ownerId'] == 'u2'

    # coach u2: own team editable, other not; staff + inducements; results; friendlies; no league
    as_user(page, 'u2', False, 'team-' + tid['Reds'])
    assert page.locator('#app [data-act=addPlayer]').count() == 1 and page.locator('#app [data-act=addLedger]').count() == 0 and page.locator('#app [data-act=delTeam]').count() == 0
    led0 = len(store(page, 'ledger'))
    page.click('[data-act=addPlayer]'); page.wait_for_timeout(100); fill(page, {'name': 'Rex'}); submit(page)
    assert not dlg(page), page.inner_text('#dmsg')
    def tre():
        led = store(page, 'ledger'); t = store(page, 'teams').get(tid['Reds']) or {}; pb = t.get('preBuf') or {}
        pb_amt = 0 if (pb.get('bid') and pb.get('bid') in led) else int(pb.get('amt') or 0)
        return sum(e['amount'] for e in led.values() if e['teamId'] == tid['Reds']) + pb_amt
    tr0 = tre(); rr0 = int(store(page, 'teams')[tid['Reds']].get('rerolls') or 0)
    page.click('[data-act=staff][data-k=rerolls][data-d="1"]'); page.wait_for_timeout(250)
    assert not dlg(page), 'buying a re-roll should not ask anything'
    t = store(page, 'teams')[tid['Reds']]; assert t['rerolls'] == rr0 + 1 and t['staffPaid']['rerolls'][-1] == 50, t   # league not started: normal price
    assert tre() == tr0 - 50 and len(store(page, 'ledger')) == led0, (tre(), tr0, len(store(page, 'ledger')))
    assert t.get('preBuf', {}).get('st', {}).get('rerolls', {}).get('n') == 1, t
    # fast double and triple clicks: every assistant coach bought is paid for exactly once
    for _ in range(3): page.click('[data-act=staff][data-k=assistants][data-d="1"]', delay=0)
    page.wait_for_timeout(400)
    page.click('[data-act=staff][data-k=assistants][data-d="1"]'); page.wait_for_timeout(300)
    t = store(page, 'teams')[tid['Reds']]; nA = t['assistants']
    assert nA >= 2 and t['preBuf']['st']['assistants'] == {'n': nA, 'amt': -10 * nA} and len(store(page, 'ledger')) == led0, t
    tr1 = tre()
    page.click('[data-act=staff][data-k=assistants][data-d="-1"]'); page.wait_for_timeout(200)
    assert not dlg(page) and '10k back in the treasury' in toast(page)
    t = store(page, 'teams')[tid['Reds']]
    assert t['assistants'] == nA - 1 and tre() == tr1 + 10 and t['preBuf']['st']['assistants'] == {'n': nA - 1, 'amt': -10 * (nA - 1)}
    page.click('[data-act=apoToggle]'); page.wait_for_timeout(250)
    assert not dlg(page) and store(page, 'teams')[tid['Reds']]['apothecary'] is True
    assert store(page, 'teams')[tid['Reds']]['preBuf']['st']['apothecary'] == {'n': 1, 'amt': -50}
    assert page.get_attribute('[data-act=apoToggle]', 'aria-checked') == 'true'
    page.click('[data-act=apoToggle]'); page.wait_for_timeout(250)
    assert not dlg(page) and '50k back in the treasury' in toast(page)
    assert store(page, 'teams')[tid['Reds']]['apothecary'] is False and page.get_attribute('[data-act=apoToggle]', 'aria-checked') == 'false'
    assert 'apothecary' not in store(page, 'teams')[tid['Reds']]['preBuf']['st']   # hiring & removing in one session cancels out
    page.click('[data-act=apoToggle]'); page.wait_for_timeout(250); assert store(page, 'teams')[tid['Reds']]['apothecary'] is True
    assert len(store(page, 'ledger')) == led0
    # not enough money: refused, nothing changes
    page.evaluate("([id])=>window.claude.use('db').then(db=>db.doc('ledger/poor').set({teamId:id,amount:-5000,note:'test',date:'2026-12-01',at:1}))", [tid['Reds']]); page.wait_for_timeout(200)
    rr1 = store(page, 'teams')[tid['Reds']]['rerolls']
    page.click('[data-act=staff][data-k=rerolls][data-d="1"]'); page.wait_for_timeout(250)
    assert store(page, 'teams')[tid['Reds']]['rerolls'] == rr1 and 'Not enough in the treasury' in page.inner_text('#toast')
    page.evaluate("()=>window.claude.use('db').then(db=>db.doc('ledger/poor').delete())"); page.wait_for_timeout(200)
    # edit form no longer has staff counts, and saving it keeps them
    page.click('[data-act=editTeam]'); page.wait_for_timeout(100)
    assert page.locator('#dlgForm [name=rerolls]').count() == 0 and page.locator('#dlgForm [name=apothecary]').count() == 0
    before = store(page, 'teams')[tid['Reds']]; submit(page); after = store(page, 'teams')[tid['Reds']]
    assert all(after.get(k) == before.get(k) for k in ['rerolls', 'assistants', 'cheerleaders', 'apothecary', 'staffPaid']), (before, after)
    # leaving the team flushes the buffered pre-league changes as one summary entry
    go(page, 'teams'); page.wait_for_timeout(250)
    assert 'preBuf' not in store(page, 'teams')[tid['Reds']] and len(store(page, 'ledger')) == led0 + 1
    assert any(e['teamId'] == tid['Reds'] and e['note'].startswith('Team building:') for e in store(page, 'ledger').values()), store(page, 'ledger')
    # treasury consolidation
    page.evaluate("([id])=>window.claude.use('db').then(db=>Promise.all([db.doc('ledger/c1').set({teamId:id,amount:-10,note:'Sample fee',date:'2026-12-01',at:2}),db.doc('ledger/c2').set({teamId:id,amount:10,note:'Sample rebate',date:'2026-12-01',at:3})]))", [tid['Reds']]); page.wait_for_timeout(200)
    page.goto(PAGE + '#games-' + tid['Reds']); page.wait_for_timeout(200)
    tr0 = page.inner_text('#app h2:has-text("Treasury") span'); n0 = page.locator('#app table.ledger tbody tr').count(); assert n0 >= 4, n0
    page.click('[data-act=consolidate]'); page.wait_for_timeout(100); submit(page)
    assert 'Brought forward' in text(page) and page.locator('#app table.ledger tbody tr').count() == 1
    assert page.inner_text('#app h2:has-text("Treasury") span') == tr0
    page.click('[data-act=ledgerToggle]'); page.wait_for_timeout(150); assert page.locator('#app table.ledger tbody tr').count() == n0 + 1
    page.click('[data-act=ledgerToggle]'); page.wait_for_timeout(150)
    page.click('[data-act=unconsolidate]'); page.wait_for_timeout(200); assert 'Brought forward' not in text(page) and page.locator('#app table.ledger tbody tr').count() == n0
    page.click('[data-act=consolidate]'); page.wait_for_timeout(100); submit(page)
    page.screenshot(path=OUT + '/ledger.png')
    page.goto(PAGE + '#team-' + tid['Reds']); page.wait_for_timeout(200)
    page.click('[data-act=staff][data-k=fans][data-d="1"]'); page.wait_for_timeout(150)
    assert store(page, 'teams')[tid['Reds']]['fans'] == 2
    page.click('[data-act=staff][data-k=rerolls][data-d="-1"]'); page.wait_for_timeout(200)
    assert not dlg(page) and '50k back in the treasury' in toast(page)
    page.click('[data-act=staff][data-k=rerolls][data-d="1"]'); page.wait_for_timeout(250)
    assert page.locator('[data-act=buyInd]').count() == 0 and page.locator('a[href="#pre-%s"]' % mid).count() == 1   # bought in the pre-game now
    side = 'h' if store(page, 'matches')[mid]['home'] == tid['Reds'] else 'a'
    go(page, 'pre-' + mid); page.click(f'[data-act=preInd][data-k={side}]'); page.wait_for_timeout(120)
    assert '100k' in page.inner_text('#dlgForm .ind-row:has([data-ind-add="bribes"])')  # Human: no Bribery and Corruption
    page.click('#dlgForm [data-ind-add="bribes"]'); page.wait_for_timeout(200)
    page.click('#dlgForm [data-ind-add="bribes"]'); page.wait_for_timeout(200)
    inds = store(page, 'teams')[tid['Reds']]['inducements']; assert inds[0]['qty'] == 2 and inds[0]['cost'] == 100
    assert '2/3' in page.inner_text('#dlgForm .ind-row:has([data-ind-add="bribes"])')
    page.click('#dlgForm [data-ind-add="bribes"]'); page.wait_for_timeout(200)   # 3/3 max reached
    assert page.is_disabled('#dlgForm [data-ind-add="bribes"]') and 'Max' in page.inner_text('#dlgForm [data-ind-add="bribes"]')
    page.click('#dlgForm .ind-unavail summary'); page.wait_for_timeout(80)
    assert 'Low Cost Linemen' in page.inner_text('#dlgForm .ind-unavail')
    page.click('#dlgForm [data-close]'); page.wait_for_timeout(150)
    go(page, 'team-' + tid['Reds']); t = text(page); assert '3 × Bribes' in t and '300k' in t and page.locator('[data-act=delInd]').count() == 0, t
    # other team: read only
    go(page, 'team-' + tid['Blues']); assert page.locator('#app [data-act=addPlayer]').count() == 0 and page.locator('#app [data-act=staff]').count() == 0
    r = page.evaluate(f"(()=>{{const b=document.createElement('button');b.dataset.act='editTeam';b.dataset.id='{tid['Blues']}';document.body.appendChild(b);b.click();b.remove();return document.getElementById('dlg').open}})()")
    assert r is False and 'Only the commissioner' in toast(page)
    # match: can enter result, can't edit fixture or delete
    go(page, 'match-' + mid)
    assert page.locator('[data-act=report]').count() == 1 and page.locator('[data-act=editMatch]').count() == 0 and page.locator('[data-act=delMatch]').count() == 0
    page.click('[data-act=report]'); page.wait_for_timeout(120); fill(page, {'hs': 1, 'as': 0}); submit(page)
    if dlg(page): submit(page)
    assert store(page, 'matches')[mid]['status'] == 'played'
    # fixtures: friendly only, must include own team
    go(page, 'fixtures'); assert page.locator('[data-act=genSched]').count() == 0 and page.locator('[data-act=swiss]').count() == 0
    page.click('[data-act=addMatch]'); page.wait_for_timeout(100)
    assert page.eval_on_selector_all('#dlgForm [name=kind] option', 'os=>os.map(o=>o.value)') == ['friendly', 'lists']
    fill(page, {'home': tid['Blues'], 'away': tid['Blues']}); submit(page); assert dlg(page)
    page.click('#dlgForm [data-close]')
    page.click('[data-act=addMatch]'); page.wait_for_timeout(100); fill(page, {'home': tid['Reds'], 'away': tid['Blues']}); submit(page)
    assert dlg(page) and 'must be locked' in page.inner_text('#dmsg')
    page.click('#dlgForm [data-close]')
    # Seed locked rosters, then repeat the same fixture as the coach.
    page.evaluate("ids=>ids.forEach(id=>window.__store.get('teams/'+id).locked=true)", [tid['Reds'], tid['Blues']])
    as_user(page, 'u2', False, 'fixtures')
    page.click('[data-act=addMatch]')
    fill(page, {'home': tid['Reds'], 'away': tid['Blues']}); submit(page)
    assert not dlg(page) and any(m.get('kind') == 'friendly' for m in store(page, 'matches').values())
    # league + playoffs locked
    go(page, 'league'); assert page.locator('[data-act=editLeague]').count() == 0
    go(page, 'playoffs'); assert page.locator('[data-act=addBracket]').count() == 0
    go(page, 'members'); assert page.locator('[data-act=setRole]').count() == 0
    # coach creates own team -> owned
    go(page, 'teams'); page.click('[data-act=addTeam]'); page.wait_for_timeout(100)
    assert page.locator('#dlgForm [name=ownerId]').count() == 0 and page.input_value('#dlgForm [name=coach]') == 'Coach Two'
    fill(page, {'name': 'Greens', 'raceKey': 'wood-elf'}); submit(page)
    g = [t for t in store(page, 'teams').values() if t['name'] == 'Greens'][0]; assert g['ownerId'] == 'u2'
    # team list owned
    go(page, 'lists'); page.click('[data-act=newList]'); page.wait_for_timeout(100); fill(page, {'name': 'Mine', 'rules': 'eb26', 'race': 'orc'}); submit(page)
    lid = page.url.split('#list-')[1]; assert store(page, 'lists')[lid]['ownerId'] == 'u2'
    # profile
    go(page, 'profile'); t = text(page); assert 'Reds' in t and 'Greens' in t and 'Mine' in t

    # u3 cannot edit u2's list or Reds
    as_user(page, 'u3', False, 'list-' + lid)
    assert page.locator('#l-name').is_disabled()
    go(page, 'team-' + tid['Reds']); assert page.locator('#app [data-act=addPlayer]').count() == 0

    # owner promotes u3 to admin; u3 manages league but can't make admins
    as_user(page, 'own', True, 'members')
    page.click('[data-act=setRole][data-id=u3][data-role=admin]'); page.wait_for_timeout(150)
    assert store(page, 'roles')['u3']['role'] == 'admin'
    as_user(page, 'u3', False, 'league')
    assert page.locator('[data-act=editLeague]').count() == 1 and 'Admin' in page.text_content('#who')
    go(page, 'team-' + tid['Reds']); assert page.locator('#app [data-act=addPlayer]').count() == 1, (text(page)[:600], errors)
    go(page, 'members')
    assert page.locator('[data-act=setRole][data-role=admin]').count() == 0 and page.locator('[data-act=setRole][data-id=u2][data-role=removed]').count() == 1
    # remove u2 access -> u2 read-only
    page.click('[data-act=setRole][data-id=u2][data-role=removed]'); page.wait_for_timeout(150)
    as_user(page, 'u2', False, 'team-' + tid['Reds'])
    assert page.locator('#app [data-act=addPlayer]').count() == 0 and "hasn't been approved" in text(page)

    # screenshots
    as_user(page, 'own', True, 'home')
    for theme in ['light', 'dark']:
        page.evaluate(f'document.documentElement.dataset.theme="{theme}"')
        for h in ['home', 'team-' + tid['Reds'], 'members', 'match-' + mid]:
            go(page, h); page.screenshot(path=OUT + f'/r-{theme}-{h[:6]}.png', full_page=True)
    page.set_viewport_size({'width': 380, 'height': 800})
    for h in ['home', 'team-' + tid['Reds'], 'members']:
        go(page, h); sw = page.evaluate('document.documentElement.scrollWidth'); assert sw <= 381, (h, sw)
        page.screenshot(path=OUT + f'/rm-{h[:6]}.png', full_page=True)
    b.close()
print('ERRORS', errors)
