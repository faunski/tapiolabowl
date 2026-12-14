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
def go(page, h): page.goto(PAGE + '#' + h); page.wait_for_timeout(250)
def store(page, col):
    d = page.evaluate('Object.fromEntries([...window.__store.entries()])')
    return {k[len(col) + 1:]: v for k, v in d.items() if k.startswith(col + '/') and k.count('/') == col.count('/') + 1}
def as_user(page, uid, owner, h='home'):
    st = page.evaluate('window.__store?Object.fromEntries(window.__store.entries()):{}')
    page.add_init_script('window.__seed=' + json.dumps({'store': st, 'uid': uid, 'owner': owner}))
    page.goto(PAGE + '#' + h); page.reload(); page.wait_for_timeout(400); page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')
def put(page, path, obj): page.evaluate("([p,o])=>window.claude.use('db').then(db=>db.doc(p).set(o))", [path, obj]); page.wait_for_timeout(30)
def tiles(page): return page.eval_on_selector_all('#app .tile .v', 'es=>es.map(e=>e.innerText.replace(/\\n/g,""))')


with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 1280, 'height': 900})
    ctx.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx.add_init_script(path=REPO + '/tests/mock.js')
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.on('console', lambda m: errors.append('console: ' + m.text) if m.type == 'error' and 'ERR_FAILED' not in m.text else None)
    page.goto(PAGE); as_user(page, 'own', True)
    put(page, 'members/own', {'name': 'Boss', 'owner': True, 'createdAt': 1})
    put(page, 'members/u2', {'name': 'Coach Two', 'createdAt': 2}); put(page, 'roles/u2', {'role': 'coach'})
    put(page, 'members/u3', {'name': 'Coach Three', 'createdAt': 3}); put(page, 'roles/u3', {'role': 'coach'})
    put(page, 'teams/t2', {'name': 'Twos', 'raceKey': 'orc', 'race': 'Orc', 'ownerId': 'u2', 'c1': '#225522', 'c2': '#ffffff'})
    put(page, 'teams/t3', {'name': 'Threes', 'raceKey': 'dwarf', 'race': 'Dwarf', 'ownerId': 'u3', 'c1': '#553322', 'c2': '#ffffff'})
    put(page, 'lists/l2', {'name': 'My list', 'race': 'orc', 'rules': 'eb26', 'players': [], 'ownerId': 'u2', 'createdAt': 1, 'updatedAt': 1})
    # coach deletes own account
    as_user(page, 'u2', False, 'profile')
    assert 'Delete my account' in text(page)
    page.click('[data-act=delAccount]'); page.wait_for_timeout(150)
    assert 'Your 1 team stays in the league without a coach' in page.inner_text('#dlgForm') and 'Your 1 team list will be deleted' in page.inner_text('#dlgForm')
    page.click('#dlgForm [data-close]'); page.wait_for_timeout(150)
    assert store(page, 'members').get('u2')  # cancel keeps everything
    page.click('[data-act=delAccount]'); page.wait_for_timeout(150); page.click('#dsub'); page.wait_for_timeout(250)
    assert dlg(page) and 'Type DELETE' in page.inner_text('#dlgForm'), page.inner_text('#dlgForm')
    page.fill('#dlgForm [name=confirm]', 'delete me'); page.click('#dsub'); page.wait_for_timeout(200)
    assert 'Type DELETE' in page.inner_text('#dmsg') and store(page, 'members').get('u2')
    page.fill('#dlgForm [name=confirm]', 'DELETE'); page.click('#dsub'); page.wait_for_timeout(400)
    assert not dlg(page)
    assert 'u2' not in store(page, 'members') and 'u2' not in store(page, 'roles') and 'l2' not in store(page, 'lists'), store(page, 'members')
    assert store(page, 'teams')['t2']['ownerId'] == '' and store(page, 'teams')['t2']['name'] == 'Twos'
    assert '#home' in page.url and 'Sign up' in page.text_content('#who')
    # commissioner deletes another coach
    as_user(page, 'own', True, 'members')
    assert page.locator('[data-act=delMember]').count() == 1
    page.click('[data-act=delMember][data-id=u3]'); page.wait_for_timeout(150); page.click('#dsub'); page.wait_for_timeout(250)
    page.fill('#dlgForm [name=confirm]', 'DELETE'); page.click('#dsub'); page.wait_for_timeout(400)
    assert 'u3' not in store(page, 'members') and 'u3' not in store(page, 'roles') and store(page, 'teams')['t3']['ownerId'] == ''
    # the commissioner's own profile offers no account deletion at all (the league can't lose its owner by accident)
    go(page, 'profile'); assert 'Delete my account' not in text(page) and page.locator('#app section.danger').count() == 0
    page.screenshot(path=OUT + '/del-profile.png', full_page=True)
    b.close()
print('ERRORS', errors)
