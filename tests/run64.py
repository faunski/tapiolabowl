# Live site/ production bundle verification:
# 1. Serves site/ over local HTTP and intercepts fb-shim/fb-boot with tests/mock.js
# 2. Verifies initial load ONLY downloads index.html + app.<hash>.css + data.<hash>.js + app.<hash>.js
#    (rules, training, and roster-pdf are NOT downloaded on initial load)
# 3. Verifies lazy loading of rules.<hash>.js (#rules), training.<hash>.js (#training + trMode),
#    and roster-pdf.<hash>.js (Roster PDF button -> valid %PDF-1.4 bytes)
# 4. Verifies WebP banners load with expected naturalWidth and site/_headers has immutable cache rules
import os as _os
import re, json, threading, functools
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler

REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
SITE = _os.path.join(REPO, 'site')
OUT = _os.path.join(REPO, 'tests', 'out'); _os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
from playwright.sync_api import sync_playwright

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, format, *args): pass

# Check _headers & hashed files exist
headers_txt = open(_os.path.join(SITE, '_headers'), encoding='utf-8').read()
assert 'max-age=31536000, immutable' in headers_txt and 'max-age=0, must-revalidate' in headers_txt, headers_txt
site_files = _os.listdir(SITE)
assert any(re.match(r'^app\.[0-9a-f]{10}\.css$', f) for f in site_files), site_files
assert any(re.match(r'^app\.[0-9a-f]{10}\.js$', f) for f in site_files), site_files
assert any(re.match(r'^data\.[0-9a-f]{10}\.js$', f) for f in site_files), site_files
assert any(re.match(r'^rules\.[0-9a-f]{10}\.js$', f) for f in site_files), site_files
assert any(re.match(r'^training\.[0-9a-f]{10}\.js$', f) for f in site_files), site_files
assert any(re.match(r'^roster-pdf\.[0-9a-f]{10}\.js$', f) for f in site_files), site_files
assert _os.path.getsize(_os.path.join(SITE, 'index.html')) < 15000, 'site/index.html should be a lean shell'

handler = functools.partial(QuietHandler, directory=SITE)
srv = ThreadingHTTPServer(('127.0.0.1', 0), handler)
port = srv.server_address[1]
t = threading.Thread(target=srv.serve_forever, daemon=True)
t.start()

errors = []
requested = []
mock_js = open(_os.path.join(REPO, 'tests', 'mock.js'), encoding='utf-8').read()
seed = {
    'uid': 'own', 'owner': True,
    'store': {
        'members/own': {'name': 'Boss', 'owner': True, 'createdAt': 1},
        'league/main': {'name': 'Tapiola Blood Bowl', 'season': 'Season 1', 'started': True},
        'teams/orcs': {'name': 'Ironjaw Crushers', 'raceKey': 'orc', 'race': 'Orc', 'coach': 'Kalle', 'rerolls': 2, 'rerollCost': 60, 'fans': 2, 'ownerId': 'own', 'c1': '#8b1616', 'c2': '#f0c44d'},
        'players/p1': {'teamId': 'orcs', 'num': 1, 'name': 'Grimfang', 'pos': 'Orc Blitzer', 'posKey': 'Orc Blitzer', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 10, 'cost': 80, 'skills': 'Block', 'adv': [], 'status': 'active', 'createdAt': 5},
    }
}

try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        ctx = b.new_context(viewport={'width': 1280, 'height': 900})
        # Abort external network (Google Fonts, Firebase CDN); intercept fb-boot/fb-shim so mock.js provides window.claude
        def route_handler(route):
            u = route.request.url
            if u.startswith(f'http://127.0.0.1:{port}/'):
                path = u.split(f'http://127.0.0.1:{port}', 1)[1].split('?')[0]
                if path in ('/fb-boot.js', '/fb-shim.js', '/fb-config.js'):
                    route.fulfill(status=200, content_type='application/javascript', body='/* mocked */')
                    return
                requested.append(path)
                route.continue_()
            else:
                route.abort()

        ctx.route('**/*', route_handler)
        ctx.add_init_script('window.__seed=' + json.dumps(seed) + ';\n' + mock_js)
        page = ctx.new_page()
        page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
        page.on('console', lambda m: errors.append('console: ' + m.text) if (m.type == 'error' and 'ERR_FAILED' not in m.text) else None)

        # 1. Initial load on Home
        page.goto(f'http://127.0.0.1:{port}/#home')
        page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')
        page.wait_for_timeout(300)

        # Verify hashed core bundles loaded, and NONE of the lazy bundles loaded yet
        assert any(re.match(r'^/app\.[0-9a-f]{10}\.css$', x) for x in requested), requested
        assert any(re.match(r'^/data\.[0-9a-f]{10}\.js$', x) for x in requested), requested
        assert any(re.match(r'^/app\.[0-9a-f]{10}\.js$', x) for x in requested), requested
        assert not any(re.match(r'^/(rules|training|roster-pdf)\.', x) for x in requested), f'Lazy module eagerly loaded! {requested}'

        # Verify WebP hero title banner loaded & dark theme computed text color is crisp light ink
        w = page.evaluate('(()=>new Promise(r=>{const i=new Image();i.onload=()=>r(i.naturalWidth);i.onerror=()=>r(0);i.src="banner-title.webp?v=2"}))()')
        assert w == 1177, w
        bcol = page.evaluate('getComputedStyle(document.body).color')
        assert bcol in ('rgb(239, 234, 224)', 'rgb(246, 247, 248)'), f'Expected dark-mode light text, got {bcol}'
        page.screenshot(path=OUT + '/site62-home-dark.png')

        # 2. Lazy-load Rules (#rules)
        page.goto(f'http://127.0.0.1:{port}/#rules')
        page.wait_for_selector('#rulesSearch', timeout=5000)
        assert any(re.match(r'^/rules\.[0-9a-f]{10}\.js$', x) for x in requested), requested
        assert not any(re.match(r'^/(training|roster-pdf)\.', x) for x in requested), requested
        assert 'Rules' in page.locator('#app').inner_text()

        # 3. Lazy-load Training (#training) + full interactive checks (player select, skill editor/skPlain, scenarios, all 8 modes, drag)
        page.goto(f'http://127.0.0.1:{port}/#training')
        page.wait_for_selector('#trBoard', timeout=5000)
        assert any(re.match(r'^/training\.[0-9a-f]{10}\.js$', x) for x in requested), requested
        page.click('.trpl[data-pid="a3"]')
        page.wait_for_selector('#app [data-tr="down"]', timeout=3000)
        assert page.locator('#app [data-trsk]').count() > 0, 'Skill checkboxes missing in player editor'
        page.uncheck('#app [data-tr="down"]')
        page.wait_for_timeout(150)
        assert 'Red 3 (by Blue 3)' in page.inner_text('#app .trexp')
        for scen in ('dodge', 'block', 'pass', 'jump', 'foul', 'pickup'):
            page.select_option('#trScen', scen)
            page.wait_for_timeout(120)
            assert page.locator('#trBoard .trpl').count() > 0 and page.locator('#app .trexp').count() == 1
        for mode in ('tz', 'dodge', 'jump', 'block', 'push', 'pass', 'foul', 'pickup'):
            page.click(f'[data-act="trMode"][data-id="{mode}"]')
            page.wait_for_timeout(100)
            assert page.locator(f'[data-act="trMode"][data-id="{mode}"][aria-selected="true"]').count() == 1
        page.select_option('#trScen', 'dodge')
        page.wait_for_timeout(150)
        page.click('[data-act="trAdd"][data-id="h"]')
        page.wait_for_timeout(150)
        page.screenshot(path=OUT + '/site62-training-dark.png')

        # 4. Lazy-load Roster PDF (teamPrint)
        page.goto(f'http://127.0.0.1:{port}/#team-orcs')
        page.wait_for_selector('[data-act="teamPrint"]', timeout=5000)
        assert not any(re.match(r'^/roster-pdf\.', x) for x in requested), requested
        page.evaluate('window.__savedPdf = null; const orig = window.claude.use; window.claude.use = async k => k==="downloads" ? { save: async o => { window.__savedPdf = { name: o.filename, head: new TextDecoder().decode(o.data.slice(0,8)), len: o.data.length }; return {status:"saved"}; } } : orig(k);')
        # Re-bind S.dl via download intercept on window.__dl or test BBRosterPDF after clicking teamPrint
        page.click('[data-act="teamPrint"]')
        page.wait_for_function('typeof BBRosterPDF !== "undefined"', timeout=5000)
        assert any(re.match(r'^/roster-pdf\.[0-9a-f]{10}\.js$', x) for x in requested), requested
        pdf_head = page.evaluate("""async () => {
            const bytes = await BBRosterPDF.build({
                title:'Ironjaw Crushers', subtitle:'Orc', meta:[['TV','700k']],
                players:[{num:1,name:'Grimfang',pos:'Blitzer',ma:6,st:3,ag:'3+',pa:'4+',av:'10+',skills:'Block',spp:0,val:'80k'}],
                c1:'#8b1616', c2:'#f0c44d', raceKey:'orc'
            });
            return { head: new TextDecoder().decode(bytes.slice(0, 8)), len: bytes.length };
        }""")
        assert pdf_head['head'].startswith('%PDF-1.4') and pdf_head['len'] > 2000, pdf_head

        # Light theme check on site/
        page.evaluate('document.documentElement.dataset.theme="light"'); page.wait_for_timeout(100)
        page.screenshot(path=OUT + '/site62-team-light.png')

        assert not errors, errors
        print('run62 OK: site/ split bundles, WebP banners, and lazy-loading (rules, training, roster-pdf) all verified!')
        b.close()
finally:
    srv.shutdown()
