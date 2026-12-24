# The change log ("Recent changes") is for admins only, and it is read from the database only
# when an admin opens one of its two boxes (home page and League page).
# Visitors and coaches get no box and never read it, and the database rules refuse them as well.
import os as _os, re, json, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright

REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.environ.get('SCRATCH_DIR') or _os.path.join(REPO, 'tests', 'out')
_os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []
bad = []

def expect(ok, what):
    if not ok: bad.append(what)

def entries(n):
    return {f'log/l{i:03d}': {'text': f'Change number {i}', 'href': '#team-reds', 'by': 'c1', 'name': 'Coach One', 'at': 1000 + i} for i in range(n)}

LEAGUE = {
    'league/main': {'name': 'Tapiola Bowl', 'season': 'Season 1', 'startTr': 1000},
    'members/own': {'name': 'Boss', 'owner': True, 'createdAt': 1},
    'members/adm': {'name': 'Second Admin', 'createdAt': 2},
    'roles/adm': {'role': 'admin'},
    'members/c1': {'name': 'Coach One', 'createdAt': 3},
    'roles/c1': {'role': 'coach'},
    'teams/reds': {'name': 'Reds', 'raceKey': 'human', 'race': 'Human', 'ownerId': 'c1', 'rerolls': 0, 'rerollCost': 50, 'fans': 1},
    'ledger/s': {'teamId': 'reds', 'amount': 1000, 'note': 'Starting treasury', 'date': '2026-12-01', 'at': 1},
}
SEED = {**LEAGUE, **entries(14)}

def watch(page):
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.on('console', lambda m: errors.append('console: ' + m.text) if (m.type == 'error' and 'ERR_FAILED' not in m.text and 'Failed to load resource' not in m.text) or 'FSCHECK' in m.text else None)

def ready(page):
    page.wait_for_function('!((document.querySelector("#app")||{}).innerText||"Loading the league").includes("Loading the league")')
    page.wait_for_timeout(250)

# ---------- helpers for the single-file build with the in-memory database
def open_as(b, uid, owner=False, viewonly=False, store=SEED, before=''):
    ctx = b.new_context(viewport={'width': 1280, 'height': 900})
    ctx.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx.add_init_script(path=REPO + '/tests/mock.js')
    ctx.add_init_script('window.__seed=' + json.dumps({'store': store, 'uid': uid, 'owner': owner, 'viewonly': viewonly}) + ';' + before)
    page = ctx.new_page(); watch(page); go(page, 'home')
    return page

def go(page, h): page.goto(PAGE + '#' + h); ready(page)
def subs(page): return page.evaluate("window.__subs('log')")   # listeners on the change log right now
def is_open(page, box): return page.evaluate('id=>!!(document.getElementById(id)||{}).open', box)
def in_page(page): return 'Change number' in page.content()   # any entry anywhere in the page, shown or folded away
def saved(page): return page.evaluate("[...window.__store.keys()].filter(k=>k.startsWith('log/')).map(k=>k.slice(4)).sort()")
def fold(page, box): page.click(f'#{box} > summary h3'); page.wait_for_timeout(150)
def top(page, box): return page.evaluate('id=>document.getElementById(id).getBoundingClientRect().top', box)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])

    # ---------- 1. visitors and coaches: no box anywhere, and the change log is never read
    for who, kw in [('a visitor', dict(uid=None, viewonly=True)), ('a coach', dict(uid='c1'))]:
        page = open_as(b, **kw)
        for h in ['home', 'league', 'team-reds']:
            go(page, h)
            expect(page.locator('#rcFold, #lgFold').count() == 0 and 'Recent changes' not in page.inner_text('#app'), f'{who} gets a Recent changes box on #{h}')
            expect(not in_page(page), f'{who} has change log entries in the page on #{h}')
        expect(subs(page) == 0, f'{who} reads the change log from the database')
        if who == 'a coach':   # what a coach does is still written to the log, in their own name
            page.click('[data-act=staff][data-k=rerolls][data-d="1"]'); page.wait_for_timeout(400)
            mine = page.evaluate("[...window.__store.entries()].filter(([k,v])=>k.startsWith('log/')&&v.by==='c1'&&/re-roll/.test(v.text)).length")
            expect(mine == 1, f"a coach's own action should still be logged once, found {mine}")
            expect(subs(page) == 0 and not in_page(page), 'logging an action made the coach read the change log')
        page.context.close()

    # ---------- 2. an admin: both boxes start folded and nothing is read until one is opened
    page = open_as(b, 'adm', before='window.__lag={log:500};')   # the log arrives half a second late, to see the wait
    expect(page.locator('#rcFold').count() == 1 and not is_open(page, 'rcFold'), 'home: the box should be there for an admin, folded')
    expect(subs(page) == 0 and not in_page(page), 'home: the change log was read before the box was opened')
    go(page, 'league')
    last = page.evaluate("(()=>{const c=[...document.querySelectorAll('#app .card')];return c[c.length-1].id})()")
    expect(last == 'lgFold' and not is_open(page, 'lgFold'), f'League page: Recent changes should be the last box, folded (last box: {last!r})')
    go(page, 'standings'); go(page, 'team-reds'); go(page, 'home')
    expect(subs(page) == 0 and not in_page(page), 'the change log was read while moving around with the boxes folded')
    # opening the home box reads it, once
    fold(page, 'rcFold')
    expect(is_open(page, 'rcFold') and subs(page) == 1, 'opening the home box should start reading the change log')
    expect('Loading' in page.inner_text('#rcFold') and not in_page(page), 'the open box should say it is loading until the entries arrive')
    page.wait_for_timeout(700)
    t = page.inner_text('#rcFold')
    expect('Change number 13' in t and 'Change number 6' in t and 'Change number 5' not in t and page.locator('#rcFold li').count() == 8, 'the home box should list the 8 newest changes: ' + t[:200])
    page.locator('#rcFold').screenshot(path=OUT + '/run90-home-open.png')
    go(page, 'standings'); go(page, 'home')
    expect(is_open(page, 'rcFold') and subs(page) == 1, 'the home box should stay open during the visit, with one listener')
    # the League box folds on its own; the entries are already here
    go(page, 'league')
    expect(not is_open(page, 'lgFold') and '14 saved' in page.inner_text('#lgFold > summary'), 'League page: the box should still be folded, showing the count')
    fold(page, 'lgFold'); t = page.inner_text('#lgFold')
    expect(is_open(page, 'lgFold') and 'Change number 13' in t and 'Show older changes (4)' in t, 'League page: the opened box should list the changes: ' + t[:200])
    page.locator('#lgFold').screenshot(path=OUT + '/run90-league-open.png')
    fold(page, 'lgFold'); go(page, 'standings'); go(page, 'league')
    expect(not is_open(page, 'lgFold'), 'League page: a box folded again should stay folded')
    page.locator('#lgFold').screenshot(path=OUT + '/run90-league-folded.png')
    go(page, 'home'); expect(is_open(page, 'rcFold'), 'the two boxes should fold separately')
    # "All changes" on the home box lands on the League box, opened
    page.click('#rcFold a[data-goto=lgFold]'); page.wait_for_timeout(400)
    expect(page.evaluate('location.hash') == '#league' and is_open(page, 'lgFold') and 0 <= top(page, 'lgFold') < 300, 'the All changes link should land on the League box, opened')
    expect(subs(page) == 1, f'there should never be more than one listener, found {subs(page)}')
    # a new visit starts folded again and reads nothing
    page.reload(); ready(page); go(page, 'home')
    expect(not is_open(page, 'rcFold') and subs(page) == 0 and not in_page(page), 'a new visit should start with the home box folded and nothing read')
    page.locator('#rcFold').screenshot(path=OUT + '/run90-home-folded.png')
    go(page, 'league'); expect(not is_open(page, 'lgFold') and subs(page) == 0, 'a new visit should start with the League box folded and nothing read')
    # ... and the link works from there too, before anything has been read
    go(page, 'home'); page.click('#rcFold a[data-goto=lgFold]'); page.wait_for_timeout(1000)
    expect(page.evaluate('location.hash') == '#league' and is_open(page, 'lgFold') and 'Change number 13' in page.inner_text('#lgFold') and 0 <= top(page, 'lgFold') < 300,
           'the All changes link should open the League box and load the list on a fresh visit')
    expect(subs(page) == 1, 'the All changes link should start exactly one listener')
    # an admin who is made a coach while looking at it loses the box and stops reading
    page.evaluate("window.claude.use('db').then(db=>db.doc('roles/adm').set({role:'coach'}))"); page.wait_for_timeout(500)
    expect(page.locator('#rcFold, #lgFold').count() == 0 and not in_page(page), 'someone who stops being an admin should lose the box at once')
    expect(subs(page) == 0, 'someone who stops being an admin should stop reading the change log')
    page.context.close()

    # ---------- 3. the commissioner is an admin too; "open" remembered by the old site doesn't reopen the boxes
    page = open_as(b, 'own', owner=True, before="try{localStorage.setItem('tbb-rc','open');localStorage.setItem('tbb-lgrc','open')}catch(e){}")
    expect(page.locator('#rcFold').count() == 1 and not is_open(page, 'rcFold') and subs(page) == 0, 'commissioner: the home box should start folded whatever the old site remembered')
    go(page, 'league'); expect(not is_open(page, 'lgFold') and subs(page) == 0 and not in_page(page), 'commissioner: the League box should start folded whatever the old site remembered')
    fold(page, 'lgFold'); page.wait_for_timeout(300)
    expect(is_open(page, 'lgFold') and 'Change number 13' in page.inner_text('#lgFold') and subs(page) == 1, 'commissioner: opening the League box should load the changes')
    for theme in ['light', 'dark']:
        page.evaluate(f'document.documentElement.dataset.theme="{theme}"'); page.wait_for_timeout(120)
        page.locator('#lgFold').screenshot(path=OUT + f'/run90-league-{theme}.png')
    page.set_viewport_size({'width': 390, 'height': 844}); go(page, 'home'); fold(page, 'rcFold'); page.wait_for_timeout(200)
    expect(page.evaluate('document.documentElement.scrollWidth') <= 390, 'phone: the open home box should not push the page sideways')
    page.locator('#rcFold').screenshot(path=OUT + '/run90-home-390.png')
    page.context.close()

    # ---------- 4. a long log is trimmed to 250 when an admin opens it, each old entry deleted once
    page = open_as(b, 'own', owner=True, store={**LEAGUE, **entries(310)})
    expect(len(saved(page)) == 310, 'nothing should be trimmed before the box is opened')
    w0 = page.evaluate('window.__writes'); fold(page, 'rcFold'); page.wait_for_timeout(900)
    left = saved(page)
    expect(len(left) == 250 and left[0] == 'l060', f'opening a 310-entry log should trim it to the newest 250, {len(left)} left starting at {left[:1]}')
    expect(page.evaluate('window.__writes') - w0 == 60, f"trimming should delete 60 entries once each, {page.evaluate('window.__writes') - w0} writes made")
    expect('Change number 309' in page.inner_text('#rcFold'), 'the newest change should still be listed after trimming')
    page.context.close()

    # ---------- 5. the database rules: only admins may read the change log; coaches can still add to it
    rules = open(REPO + '/firebase/firestore.rules', encoding='utf8').read()
    block = re.search(r'match /log/\{id\} \{(.*?)\}', rules, re.S).group(1)
    expect('allow read: if isAdmin();' in block, 'firestore.rules should let only admins read the change log, it says: ' + ' '.join(block.split()))
    expect('allow create: if isCoach() && request.resource.data.by == request.auth.uid;' in block, 'firestore.rules should still let coaches add entries in their own name')

    # the same rules on the live bundle, through the Firebase stand-in (which holds a copy of the rules)
    class Quiet(SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=REPO + '/site'))
    url = f'http://127.0.0.1:{server.server_port}/'
    threading.Thread(target=server.serve_forever, daemon=True).start()
    FAKE = open(REPO + '/tests/fakefb.js', encoding='utf8').read()
    CONFIG = 'window.FIREBASE_CONFIG={apiKey:"test"};window.LEAGUE_OWNER_EMAIL="boss@example.com";'
    def route(r):
        u = r.request.url
        if '/firebasejs/' in u or u.endswith('/fb-config.js'):
            r.fulfill(status=200, content_type='application/javascript', body=CONFIG if u.endswith('/fb-config.js') else FAKE)
        elif u.startswith(url): r.continue_()
        else: r.abort()
    TRY = """async () => {
      const F = await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js');
      const res = p => p.then(() => 'ok', e => e.code);
      return {
        list: await res(F.getDocs(F.collection({}, 'log'))),
        one: await res(F.getDoc(F.doc({}, 'log/l000'))),
        listen: await new Promise(done => { const off = F.onSnapshot(F.collection({}, 'log'), () => { setTimeout(() => off(), 0); done('ok') }, e => done(e.code)) }),
        add: await res(F.setDoc(F.doc({}, 'log/mine'), { text: 'Reds: test entry', href: '', by: (window.__FB.user || {}).uid || 'nobody', name: 'Test', at: 5000 })),
      } }"""
    NO, YES = 'permission-denied', 'ok'
    PEOPLE = [
        ('a visitor', None, dict(list=NO, one=NO, listen=NO, add=NO)),
        ('a coach', dict(uid='c1', email='coach@example.com', emailVerified=True), dict(list=NO, one=NO, listen=NO, add=YES)),
        ('an admin', dict(uid='adm', email='admin@example.com', emailVerified=True), dict(list=YES, one=YES, listen=YES, add=YES)),
        ('the commissioner', dict(uid='own', email='boss@example.com', emailVerified=True), dict(list=YES, one=YES, listen=YES, add=YES)),
    ]
    try:
        for who, user, want in PEOPLE:
            ctx = b.new_context(viewport={'width': 1280, 'height': 900}); ctx.route('**/*', route)
            ctx.add_init_script('localStorage.setItem("__fkUser", JSON.stringify(' + json.dumps(user) + '));localStorage.setItem("__fkStore", JSON.stringify(' + json.dumps(SEED) + '));')
            page = ctx.new_page(); watch(page)
            page.goto(url + '#league'); ready(page)
            admin = want['list'] == YES
            if admin:
                expect(page.locator('#lgFold').count() == 1 and not is_open(page, 'lgFold') and not in_page(page), f'live bundle: {who} should get the League box, folded and empty')
                fold(page, 'lgFold'); page.wait_for_timeout(400)
                expect('Change number 13' in page.inner_text('#lgFold'), f'live bundle: {who} should see the changes after opening the box: ' + page.inner_text('#lgFold')[:160])
            else:
                expect(page.locator('#lgFold').count() == 0 and 'Recent changes' not in page.inner_text('#app') and not in_page(page), f'live bundle: {who} gets the change log on the League page')
            expect("isn't switched on" not in page.inner_text('#app'), f'live bundle: {who} is told the change log is switched off')
            got = page.evaluate(TRY)
            expect(got == want, f'rules copy, {who}: expected {want}, got {got}')
            ctx.close()
    finally:
        server.shutdown(); server.server_close()
    b.close()

print('ERRORS', errors)
assert not errors, errors
assert not bad, '\n' + '\n'.join(bad)
print('run90 PASS: the change log is shown to admins only and read only when one of them opens it')
