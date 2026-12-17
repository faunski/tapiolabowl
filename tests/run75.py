# Admin coach profile viewer, name/email editing, and non-Google password reset flow.
import os as _os, re, json
from playwright.sync_api import sync_playwright

REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
SCRATCH = _os.environ.get('SCRATCH_DIR', _os.path.join(REPO, 'tests', 'out'))
_os.makedirs(SCRATCH, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
PAGE = 'file://' + REPO + '/build/claude/index.html'

SEED_STORE = {
    'league/main': {'name': 'Tapiola Blood Bowl', 'season': 'Season 1', 'started': True},
    'members/own': {'name': 'Boss', 'owner': True, 'createdAt': 1700000000000},
    'members/c1': {'name': 'Mikko', 'createdAt': 1700100000000},
    'members/c2': {'name': 'Sanna', 'createdAt': 1700200000000},
    'roles/c1': {'role': 'coach', 'by': 'own', 'at': 1700100000000},
    'roles/c2': {'role': 'coach', 'by': 'own', 'at': 1700200000000},
    'memberMeta/c1': {'email': 'mikko@example.com', 'provider': 'password', 'updatedAt': 1700100000000},
    'memberMeta/c2': {'email': 'sanna@gmail.com', 'provider': 'google', 'updatedAt': 1700200000000},
    'teams/t1': {'name': 'Nordic Marauders', 'raceKey': 'norse', 'race': 'Norse', 'coach': 'Mikko', 'ownerId': 'c1', 'rerolls': 2, 'rerollCost': 60, 'fans': 2, 'c1': '#225588', 'c2': '#ffffff'},
    'teams/t2': {'name': 'Woodland Spirits', 'raceKey': 'woodelf', 'race': 'Wood Elf', 'coach': 'Sanna', 'ownerId': 'c2', 'rerolls': 2, 'rerollCost': 50, 'fans': 1, 'c1': '#228844', 'c2': '#ffffff'},
    'lists/l1': {'name': 'Euro Norse', 'coach': 'Mikko', 'race': 'norse', 'rules': 'eb26', 'players': [], 'ownerId': 'c1', 'createdAt': 1, 'updatedAt': 1},
}

errors = []
def go(page, h):
    page.goto(PAGE + '#' + h)
    page.wait_for_timeout(300)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])

    # ===== PART A: ADMIN VIEW =====
    ctx = b.new_context(viewport={'width': 1440, 'height': 900})
    ctx.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx.add_init_script(path=REPO + '/tests/mock.js')
    ctx.add_init_script('''
      window.__resets = [];
      window.__auth = {
        standalone: true,
        email: 'boss@tapiolabowl.org',
        provider: 'password',
        call: async (m, ...args) => { if (m === 'reset') window.__resets.push(args[0]); return true; }
      };
    ''')
    ctx.add_init_script('window.__seed=' + json.dumps({'store': SEED_STORE, 'uid': 'own', 'owner': True}))
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('admin pageerror: ' + str(e)))
    page.on('console', lambda m: errors.append('admin console: ' + m.text) if (m.type == 'error' and 'ERR_FAILED' not in m.text) else None)

    go(page, 'members')
    page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')
    page.wait_for_timeout(300)
    txt = page.inner_text('#app')
    assert 'mikko@example.com' in txt and 'sanna@gmail.com' in txt
    assert page.locator('#app a[href="#coach-c1"]').count() == 1
    assert page.locator('#app a[href="#coach-c2"]').count() == 1
    assert page.locator('#app [data-act=resetCoachPw][data-id=c1]').count() == 1
    assert page.locator('#app [data-act=resetCoachPw][data-id=c2]').count() == 0, 'Google login should not have Reset pw button'
    page.screenshot(path=_os.path.join(SCRATCH, 'run67_admin_members_1440.png'), full_page=True)

    # Open email/password coach profile #coach-c1
    page.click('#app a[href="#coach-c1"]'); page.wait_for_timeout(300)
    c1_txt = page.inner_text('#app')
    assert 'mikko' in c1_txt.lower() and 'mikko@example.com' in c1_txt and 'Email & password' in c1_txt
    assert 'Nordic Marauders' in c1_txt and 'Euro Norse' in c1_txt
    assert page.locator('#app [data-act=resetCoachPw][data-id=c1]').count() == 1
    page.screenshot(path=_os.path.join(SCRATCH, 'run67_admin_coach_c1_1440.png'), full_page=True)

    # Edit Mikko's name and email (syncTeams checked by default)
    page.click('#app [data-act=editMember][data-id=c1]'); page.wait_for_timeout(200)
    page.fill('#dlgForm [name="name"]', 'Mikko the Great')
    page.fill('#dlgForm [name="email"]', 'mikko.new@example.com')
    page.click('#dsub'); page.wait_for_timeout(350)
    assert 'mikko the great' in page.inner_text('#app').lower() and 'mikko.new@example.com' in page.inner_text('#app')
    t1_coach = page.evaluate('window.__store.get("teams/t1").coach')
    assert t1_coach == 'Mikko the Great', f'Expected team coach name synced, got {t1_coach}'

    # Send password reset email to Mikko
    page.click('#app [data-act=resetCoachPw][data-id=c1]'); page.wait_for_timeout(200)
    page.click('#dsub'); page.wait_for_timeout(300)
    resets = page.evaluate('window.__resets')
    assert resets == ['mikko.new@example.com'], resets

    # Open Google coach profile #coach-c2
    go(page, 'coach-c2')
    c2_txt = page.inner_text('#app')
    assert 'sanna' in c2_txt.lower() and 'sanna@gmail.com' in c2_txt and 'managed by Google' in c2_txt
    assert page.locator('#app [data-act=resetCoachPw]').count() == 0, 'Google coach must not have password reset'
    # Admin can still rename Google coach (no email/provider input shown)
    page.click('#app [data-act=editMember][data-id=c2]'); page.wait_for_timeout(200)
    assert page.locator('#dlgForm [name="email"]').count() == 0
    page.fill('#dlgForm [name="name"]', 'Sanna B')
    page.click('#dsub'); page.wait_for_timeout(350)
    assert 'sanna b' in page.inner_text('#app').lower()

    # Mobile 390px check
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(200)
    assert page.evaluate('document.documentElement.scrollWidth') <= 391
    page.screenshot(path=_os.path.join(SCRATCH, 'run67_admin_coach_c2_390.png'), full_page=True)
    ctx.close()

    # ===== PART B: REGULAR COACH VIEW (NO EMAILS, NO ADMIN CONTROLS) =====
    ctx2 = b.new_context(viewport={'width': 1280, 'height': 900})
    ctx2.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx2.add_init_script(path=REPO + '/tests/mock.js')
    ctx2.add_init_script('window.__seed=' + json.dumps({'store': SEED_STORE, 'uid': 'c1', 'owner': False}))
    p2 = ctx2.new_page()
    p2.on('pageerror', lambda e: errors.append('coach pageerror: ' + str(e)))
    p2.on('console', lambda m: errors.append('coach console: ' + m.text) if (m.type == 'error' and 'ERR_FAILED' not in m.text) else None)

    go(p2, 'members')
    p2.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')
    p2.wait_for_timeout(300)
    m_txt = p2.inner_text('#app')
    assert 'mikko@example.com' not in m_txt and 'sanna@gmail.com' not in m_txt
    assert p2.locator('#app [data-act=editMember], #app [data-act=resetCoachPw]').count() == 0

    go(p2, 'coach-c2')
    c2_pub = p2.inner_text('#app')
    assert 'sanna' in c2_pub.lower() and 'Woodland Spirits' in c2_pub
    assert 'sanna@gmail.com' not in c2_pub and 'Account & admin controls' not in c2_pub
    assert p2.locator('#app [data-act=editMember], #app [data-act=resetCoachPw]').count() == 0
    ctx2.close()

    b.close()

assert not errors, 'Console/page errors:\n' + '\n'.join(errors)
print('run67 PASS: admin coach profiles, renaming, private email display, non-Google password reset, and coach/viewer privacy verified!')
