# Admin ownership transfer for team lists (including variants and creating a list for a specific coach).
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
    put(page, 'members/u3', {'name': 'Coach Three', 'createdAt': 3}); put(page, 'roles/u3', {'role': 'coach'})
    put(page, 'league/main', {'name': 'Tapiola', 'season': 'S1'})

    # ---------- 1. Admin creates a new team list directly assigned to Coach Two
    go(page, 'lists'); page.click('[data-act=newList]'); page.wait_for_timeout(150)
    assert page.locator('#dlgForm [name=ownerId]').count() == 1 and page.locator('#dlgForm [name=coach]').count() == 0
    fill(page, {'name': 'Nordic Raiders', 'ownerId': 'u2', 'rules': 'eb26', 'race': 'norse'})
    submit(page); assert not dlg(page), page.inner_text('#dmsg')
    lid = page.url.split('#list-')[1]
    L = store(page, 'lists')[lid]
    assert L['ownerId'] == 'u2' and L['coach'] == 'Coach Two', L

    # ---------- 2. On the list page, admin sees Coach (owner) dropdown (replacing text Coach field) and can create a variant keeping owner
    assert page.locator('#l-owner').count() == 1 and page.locator('#l-coach').count() == 0
    assert page.input_value('#l-owner') == 'u2'
    page.click('[data-act=lVariant]'); page.wait_for_timeout(150)
    fill(page, {'vname': 'World Cup', 'rules': 'wc27'}); submit(page); assert not dlg(page), page.inner_text('#dmsg')
    vid = page.url.split('#list-')[1]
    assert store(page, 'lists')[vid]['ownerId'] == 'u2', store(page, 'lists')[vid]

    # ---------- 3. Admin transfers ownership from Coach Two to Coach Three -> updates BOTH variants & coach name
    page.select_option('#l-owner', 'u3'); page.wait_for_timeout(400)
    assert 'Ownership transferred to Coach Three' in page.inner_text('#toast'), page.inner_text('#toast')
    all_l = store(page, 'lists')
    assert all_l[lid]['ownerId'] == 'u3' and all_l[lid]['coach'] == 'Coach Three', all_l[lid]
    assert all_l[vid]['ownerId'] == 'u3' and all_l[vid]['coach'] == 'Coach Three', all_l[vid]

    # ---------- 4. Coach Three now owns & can edit the list (and sees text Coach input, NOT owner dropdown); Coach Two is read-only
    as_user(page, 'u3', False, 'list-' + lid)
    assert page.locator('#l-owner').count() == 0 and page.locator('#l-coach').count() == 1
    assert not page.locator('#l-name').is_disabled()
    go(page, 'profile'); assert 'Nordic Raiders' in page.inner_text('#app')

    as_user(page, 'u2', False, 'list-' + lid)
    assert page.locator('#l-name').is_disabled()

    b.close()
print('ERRORS', errors)
assert not errors, errors
