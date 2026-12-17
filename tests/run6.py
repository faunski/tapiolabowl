import os as _os
REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.path.join(REPO, 'tests', 'out'); _os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
import re, json, subprocess, sys, time, os
from playwright.sync_api import sync_playwright
ROOT = REPO + '/site'
PORT = 8765
BASE = f'http://127.0.0.1:{PORT}/'
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
errors = []
FAKE = open(REPO + '/tests/fakefb.js').read()
CONFIG = 'window.FIREBASE_CONFIG={apiKey:"test-key",authDomain:"x.firebaseapp.com",projectId:"x",appId:"1:1:web:1"};window.LEAGUE_OWNER_EMAIL="Boss@Example.com";'

def fill(page, values):
    for name, val in values.items():
        loc = page.locator(f'#dlgForm [name="{name}"]'); t = loc.get_attribute('type'); tag = loc.evaluate('e=>e.tagName')
        if t == 'checkbox':
            if bool(val) != loc.is_checked(): loc.click()
        elif tag == 'SELECT': loc.select_option(val)
        else: loc.fill(str(val))
def submit(page): page.click('#dsub'); page.wait_for_timeout(300)
def dlg(page): return page.evaluate('document.getElementById("dlg").open')
def text(page): return page.inner_text('#app')
def wait_ready(page):
    page.wait_for_function('!((document.querySelector("#app")||{}).innerText||"Loading the league").includes("Loading the league")', timeout=8000); page.wait_for_timeout(250)
def go(page, h): page.goto(BASE + '#' + h); wait_ready(page)
def store(page, col):
    d = page.evaluate('Object.fromEntries(window.__FB.store)')
    return {k[len(col) + 1:]: v for k, v in d.items() if k.startswith(col + '/') and k.count('/') == col.count('/') + 1}
def raw_write(page, path, obj):
    return page.evaluate("([p,o])=>window.claude.use('db').then(db=>db.doc(p).set(o).then(()=>'ok',e=>e.code))", [path, obj])
def after_auth(page):
    page.wait_for_load_state('load'); page.wait_for_timeout(400); wait_ready(page)

try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        # ---------- 1. not configured: friendly message ----------
        ctx = b.new_context(); ctx.route(re.compile(r'^https?://(?!127\.0\.0\.1)'), lambda r: r.abort())
        ctx.route('**/fb-config.js', lambda r: r.fulfill(status=200, content_type='application/javascript', body='window.FIREBASE_CONFIG={apiKey:"PASTE_API_KEY_HERE"};'))
        pg = ctx.new_page(); pg.goto(BASE); pg.wait_for_timeout(1500)
        assert "check the settings in fb-config.js" in pg.inner_text('#app'), pg.inner_text('#app')
        ctx.close()

        # ---------- configured ----------
        ctx = b.new_context(viewport={'width': 1280, 'height': 900}, accept_downloads=True)
        def route(r):
            u = r.request.url
            if '/firebasejs/10.14.1/' in u: return r.fulfill(status=200, content_type='application/javascript', body=FAKE)
            if u.endswith('/fb-config.js'): return r.fulfill(status=200, content_type='application/javascript', body=CONFIG)
            if u.startswith(BASE): return r.continue_()
            return r.abort()
        ctx.route('**/*', route)
        ctx.add_init_script("window.__fakeGoogle={email:'boss@example.com'}")
        page = ctx.new_page()
        page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
        page.on('console', lambda m: errors.append('console: ' + m.text) if m.type == 'error' and 'ERR_FAILED' not in m.text and 'Failed to load resource' not in m.text else None)

        # 2. anonymous visitor: can browse, sees Sign in, no edit controls
        go(page, 'home')
        assert page.locator('#who [data-act=authIn]').count() == 1, page.inner_html('#who')
        assert 'Coaches: sign in' in text(page)
        go(page, 'teams'); assert page.locator('[data-act=addTeam]').count() == 0
        assert raw_write(page, 'teams/x', {'name': 'hack'}) == 'invalid_argument'

        # 3. wrong password message, then owner signs in with Google
        page.click('#who [data-act=authIn]'); page.wait_for_timeout(150)
        fill(page, {'email': 'nobody@example.com', 'pw': 'secret1'}); submit(page)
        assert 'Wrong email or password' in page.inner_text('#dmsg'), page.inner_text('#dmsg')
        page.click('#gIn'); after_auth(page)
        assert "You're the commissioner" in text(page) and "send your coaches this site's address" in text(page), text(page)[:300]
        page.click('#app [data-act=signUp]'); page.wait_for_timeout(150); fill(page, {'name': 'Samu'}); submit(page)
        assert store(page, 'members')['g_bossexamplecom']['owner'] is True and 'Samu' in page.text_content('#who')
        go(page, 'league'); page.click('[data-act=editLeague]'); page.wait_for_timeout(150); fill(page, {'name': 'Tapiola Blood Bowl'}); submit(page)
        assert not dlg(page), page.inner_text('#dmsg')
        assert store(page, 'league')['main']['name'] == 'Tapiola Blood Bowl'
        for nm, k in [('Reds', 'human'), ('Blues', 'orc')]:
            go(page, 'teams'); page.click('[data-act=addTeam]'); page.wait_for_timeout(150); fill(page, {'name': nm, 'raceKey': k}); submit(page)
            assert not dlg(page), page.inner_text('#dmsg')
        tid = {v['name']: k for k, v in store(page, 'teams').items()}
        # backup download
        go(page, 'league')
        with page.expect_download() as dl: page.click('[data-act=export]')
        path = dl.value.path(); backup = json.load(open(path)); assert len(backup['teams']) == 2 and dl.value.suggested_filename.endswith('.json'), dl.value.suggested_filename
        # profile: signed in as + sign out
        go(page, 'profile'); assert 'Signed in as boss@example.com' in text(page)
        page.click('#app [data-act=authOut]'); after_auth(page)
        assert page.locator('#who [data-act=authIn]').count() == 1

        # 4. coach creates an email account, signs up, is pending and can't write
        page.click('#who [data-act=authIn]'); page.wait_for_timeout(150); page.click('#toUp'); page.wait_for_timeout(150)
        fill(page, {'email': 'coach@example.com', 'pw': 'abc'}); submit(page)
        assert 'at least 6' in page.inner_text('#dmsg') or dlg(page)
        fill(page, {'email': 'coach@example.com', 'pw': 'abcdef'}); submit(page); after_auth(page)
        assert page.evaluate("localStorage.getItem('__fkVerify')") == '1'
        page.wait_for_timeout(500); assert dlg(page) and 'Set up your coach' in page.inner_text('#dlg'), 'new account should be asked to set up a coach'
        fill(page, {'name': 'Coach Two'}); submit(page)
        assert store(page, 'members')['e_coachexamplecom']['name'] == 'Coach Two' and 'Pending' in page.text_content('#who')
        assert raw_write(page, 'teams/' + tid['Reds'], {'name': 'hack'}) == 'invalid_argument'
        assert raw_write(page, 'members/e_coachexamplecom', {'name': 'Coach Two', 'owner': True}) == 'invalid_argument'
        assert raw_write(page, 'roles/e_coachexamplecom', {'role': 'admin'}) == 'invalid_argument'
        assert raw_write(page, 'members/g_bossexamplecom', {'name': 'hacked'}) == 'invalid_argument'
        page.evaluate("window.__auth.call('out')"); after_auth(page)

        # 5. owner approves the coach and links Reds to them
        page.click('#who [data-act=authIn]'); page.wait_for_timeout(150); page.click('#gIn'); after_auth(page)
        go(page, 'members'); page.click('[data-act=setRole][data-id=e_coachexamplecom][data-role=coach]'); page.wait_for_timeout(250)
        assert store(page, 'roles')['e_coachexamplecom']['role'] == 'coach'
        go(page, 'team-' + tid['Reds']); page.click('[data-act=editTeam]'); page.wait_for_timeout(150); fill(page, {'ownerId': 'e_coachexamplecom'}); submit(page)
        assert store(page, 'teams')[tid['Reds']]['ownerId'] == 'e_coachexamplecom'
        go(page, 'fixtures'); page.click('[data-act=addMatch]'); page.wait_for_timeout(150)
        fill(page, {'kind': 'league', 'round': 1, 'home': tid['Reds'], 'away': tid['Blues']}); submit(page)
        mid = page.url.split('#match-')[1]
        page.click('#app [data-act=authOut]') if page.locator('#app [data-act=authOut]').count() else page.evaluate("window.__auth.call('out')"); after_auth(page)

        # 6. approved coach: email sign-in, hire with generated name, live match events, no league controls
        page.click('#who [data-act=authIn]'); page.wait_for_timeout(150)
        fill(page, {'email': 'coach@example.com', 'pw': 'abcdef'}); submit(page); after_auth(page)
        assert 'Coach Two' in page.text_content('#who') and 'Pending' not in page.text_content('#who')
        go(page, 'team-' + tid['Reds'])
        for _ in range(11):
            page.click('#app [data-act=addPlayer]'); page.wait_for_timeout(150); page.click('#nameGen'); page.wait_for_timeout(30)
            submit(page); assert not dlg(page), page.inner_text('#dmsg')
        reds = [v for v in store(page, 'players').values() if v['teamId'] == tid['Reds']]
        assert len(reds) == 11 and all(v['name'] for v in reds), reds
        go(page, 'league'); assert page.locator('[data-act=editLeague]').count() == 0 and page.locator('[data-act=importData]').count() == 0
        assert raw_write(page, 'league/main', {'name': 'hack'}) == 'invalid_argument'
        assert raw_write(page, 'roles/e_coachexamplecom', {'role': 'admin'}) == 'invalid_argument'
        # team list: own list ok
        go(page, 'lists'); page.click('[data-act=newList]'); page.wait_for_timeout(150); fill(page, {'name': 'Rats', 'rules': 'eb26', 'race': 'skaven'}); submit(page); page.wait_for_timeout(300)
        lid = page.url.split('#list-')[1]
        page.click('[data-act=lAdd][data-i="0"]'); page.wait_for_timeout(100); page.click('[data-act=lNameAll]'); page.wait_for_timeout(1600)
        L = store(page, 'lists')[lid]; assert L['ownerId'] == 'e_coachexamplecom' and L['players'][0]['name'], L
        # live match (Blues have no players: fine)
        go(page, 'match-' + mid); page.click(f'a[href="#pre-{mid}"]'); page.wait_for_timeout(300)
        page.select_option('#pre-wxsel', 'Perfect Conditions'); page.wait_for_timeout(100)
        page.click('[data-act=preRoll][data-k=d3H]'); page.wait_for_timeout(120)
        page.click('[data-act=preRoll][data-k=d3A]'); page.wait_for_timeout(120)
        page.click('[data-act=startLive]'); page.wait_for_timeout(500)
        assert '#live-' in page.url, page.url
        page.click('.kickbar [data-act=kickoff]'); page.wait_for_timeout(150); fill(page, {'kt': 'a', 'kr': '7'}); submit(page)
        assert not dlg(page), page.inner_text('#dmsg')
        page.click('[data-act=ev][data-k=td][data-s=h]'); page.wait_for_timeout(150); submit(page); page.wait_for_timeout(300)
        evs = store(page, 'matches/' + mid + '/events'); assert len(evs) == 2, evs
        assert store(page, 'matches')[mid]['live']['hs'] == 1, store(page, 'matches')[mid]['live']
        page.screenshot(path=OUT + '/fb-live.png')

        # 7. anonymous visitor sees the live score on the front page
        page.evaluate("window.__auth.call('out')"); after_auth(page)
        assert 'watching' in text(page) and page.locator('[data-act=ev]').count() == 0
        page.screenshot(path=OUT + '/fb-anon-live.png')
        go(page, 'home')
        banner = ' '.join(page.inner_text('#app .livebar').split())
        assert 'Reds 1 – 0 Blues' in banner or 'Reds 1–0 Blues' in banner, banner
        page.screenshot(path=OUT + '/fb-anon.png', full_page=False)

        # 7b. coach deletes their account (needs a fresh sign-in)
        page.click('#who [data-act=authIn]'); page.wait_for_timeout(150)
        page.evaluate("window.__fakeSignInAt=Date.now()-3600e3")
        fill(page, {'email': 'coach@example.com', 'pw': 'abcdef'}); submit(page); after_auth(page)
        go(page, 'profile'); page.click('[data-act=delAccount]'); page.wait_for_timeout(150); page.click('#dsub'); page.wait_for_timeout(300)
        assert 'Sign in again first' in page.inner_text('#dlgForm'), page.inner_text('#dlgForm')
        page.click('#dsub'); after_auth(page)
        page.click('#who [data-act=authIn]'); page.wait_for_timeout(150)
        fill(page, {'email': 'coach@example.com', 'pw': 'abcdef'}); submit(page); after_auth(page)
        go(page, 'profile'); page.click('[data-act=delAccount]'); page.wait_for_timeout(150); page.click('#dsub'); page.wait_for_timeout(300)
        page.fill('#dlgForm [name=confirm]', 'DELETE'); page.click('#dsub'); after_auth(page); page.wait_for_timeout(300)
        assert page.evaluate("localStorage.getItem('__fkDeleted')") == 'e_coachexamplecom'
        assert 'e_coachexamplecom' not in store(page, 'members') and 'e_coachexamplecom' not in store(page, 'roles')
        assert store(page, 'teams')[tid['Reds']]['ownerId'] == '' and page.locator('#who [data-act=authIn]').count() == 1
        page.click('#who [data-act=authIn]'); page.wait_for_timeout(150); fill(page, {'email': 'coach@example.com', 'pw': 'abcdef'}); submit(page)
        assert 'Wrong email or password' in page.inner_text('#dmsg'); page.click('#dlgForm [data-close]')

        # 7c. a new account can skip the coach set-up, see its profile and delete itself
        page.click('#who [data-act=authIn]'); page.wait_for_timeout(150); page.click('#toUp'); page.wait_for_timeout(150)
        fill(page, {'email': 'late@example.com', 'pw': 'abcdef'}); submit(page); after_auth(page); page.wait_for_timeout(500)
        assert dlg(page) and 'Set up your coach' in page.inner_text('#dlg'); page.click('#dlgForm [data-close]'); page.wait_for_timeout(150)
        assert 'My account' in page.text_content('#who')
        page.click('#who a[href="#profile"]'); wait_ready(page); page.wait_for_timeout(300); assert not dlg(page)   # asked only once
        t = text(page); assert 'Signed in as late@example.com' in t and 'set up my coach' in t.lower() and 'Delete my account' in t, t[:600]
        page.screenshot(path=OUT + '/fb-nocoach-profile.png')
        page.click('#app [data-act=delAccount]'); page.wait_for_timeout(150); page.click('#dsub'); after_auth(page); page.wait_for_timeout(300)
        assert page.evaluate("localStorage.getItem('__fkDeleted')") == 'e_lateexamplecom' and page.locator('#who [data-act=authIn]').count() == 1
        assert 'e_lateexamplecom' not in store(page, 'members')

        # 8. owner imports the backup into a fresh store
        page.evaluate("window.__FB.store.clear();window.__FB.save()")
        page.click('#who [data-act=authIn]'); page.wait_for_timeout(150); page.click('#gIn'); after_auth(page)
        go(page, 'league'); page.click('[data-act=importData]'); page.wait_for_timeout(150)
        page.set_input_files('#dlgForm [name=file]', path); submit(page); page.wait_for_timeout(500)
        assert not dlg(page), page.inner_text('#dmsg')
        assert len(store(page, 'teams')) == 2 and store(page, 'league')['main']['name'] == 'Tapiola Blood Bowl'
        b.close()
finally:
    srv.terminate()
print('ERRORS', errors)
