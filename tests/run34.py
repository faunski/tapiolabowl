# (Gemini's run31.py, renamed when merged) Rules Guide (13 Third Season chapters + visual diagrams + search + cross-links; skills are in the skill glossary), NAF Competitive rules & rulings, and Downloads (printable cheat sheets & 1:1 34mm throw templates).
import os as _os
REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.path.join(REPO, 'tests', 'out'); _os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
import re, json
from playwright.sync_api import sync_playwright
PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []

def go(page, h): page.goto(PAGE + '#' + h); page.wait_for_timeout(250)
def text(page): return page.inner_text('#app')
def as_user(page, uid, owner, h='home'):
    st = page.evaluate('window.__store?Object.fromEntries(window.__store.entries()):{}')
    page.add_init_script('window.__seed=' + json.dumps({'store': st, 'uid': uid, 'owner': owner}))
    page.goto(PAGE + '#' + h); page.reload(); page.wait_for_timeout(400); page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')
def put(page, path, obj): page.evaluate("([p,o])=>window.claude.use('db').then(db=>db.doc(p).set(o))", [path, obj]); page.wait_for_timeout(30)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 1280, 'height': 900})
    ctx.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx.add_init_script(path=REPO + '/tests/mock.js')
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.on('console', lambda m: errors.append('console: ' + m.text) if (m.type == 'error' and 'ERR_FAILED' not in m.text) or 'FSCHECK' in m.text else None)
    page.goto(PAGE); as_user(page, 'guest', False)
    put(page, 'league/main', {'name': 'Tapiola Blood Bowl', 'season': 'Season 1'})
    as_user(page, 'guest', False, 'home'); page.wait_for_timeout(300)

    # ---------- 1. Top nav tab fits on desktop and navigates to Rules Guide
    assert page.locator('#tabs a[href="#rules"]').count() == 1
    assert 'mnav' not in (page.get_attribute('.top', 'class') or '')
    page.click('#tabs a[href="#rules"]'); page.wait_for_timeout(300)
    assert page.url.endswith('#rules')
    assert page.locator('#tabs a[href="#rules"][aria-current=page]').count() == 1
    assert page.locator('#app .rcard').count() == 13, page.locator('#app .rcard').count()
    page.screenshot(path=OUT + '/rules-guide-light.png')

    # Filter chapters by group
    page.click('#app button[data-act="rulesGrp"][data-g="Combat & Ball"]'); page.wait_for_timeout(150)
    assert page.locator('#app .rcard').count() == 6, page.locator('#app .rcard').count()
    page.click('#app button[data-act="rulesGrp"][data-g="all"]'); page.wait_for_timeout(150)
    assert page.locator('#app .rcard').count() == 13

    # Live search across chapters, skills, and NAF rulings
    page.fill('#rulesSearch', 'stalling'); page.wait_for_timeout(200)
    t = text(page)
    assert 'Scoring Touchdowns & The Stalling Rule' in t and 'Matching NAF rulings' in t, t[:500]
    page.fill('#rulesSearch', 'frenzy'); page.wait_for_timeout(200)
    assert 'Matching skills' in text(page) and 'Frenzy' in text(page)
    page.click('#app button[data-act="rulesClear"]'); page.wait_for_timeout(150)
    assert page.locator('#app .rcard').count() == 13

    # ---------- 2. Rule chapters, visual SVG diagrams, cross-links & back button
    for slug in ['pitch-setup', 'tackle-zones', 'kickoff-weather', 'moving-dodging', 'ball-handling', 'blocking', 'passing']:
        go(page, 'rule-' + slug)
        svgs = page.eval_on_selector_all('#app .rdiag svg', 'es=>es.map(e=>{const r=e.getBoundingClientRect();return [Math.round(r.width),Math.round(r.height)]})')
        assert len(svgs) >= 1 and all(w > 200 and h > 80 for w, h in svgs), (slug, svgs)
        assert page.locator('#tabs a[href="#rules"][aria-current=page]').count() == 1

    # Screenshot Blocking chapter (light & dark) showing pitch diagram + block dice + pushback
    go(page, 'rule-blocking')
    page.screenshot(path=OUT + '/rules-blocking-light.png', full_page=True)
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(200)
    page.screenshot(path=OUT + '/rules-blocking-dark.png')
    page.evaluate('delete document.documentElement.dataset.theme'); page.wait_for_timeout(150)

    # Cross-link navigation + back button
    page.click('#app .rlink[href="#rule-injuries"]'); page.wait_for_timeout(250)
    assert page.url.endswith('#rule-injuries')
    back_txt = page.inner_text('#app a.btn.back')
    assert 'Blocking' in back_txt, back_txt
    page.click('#app a.btn.back'); page.wait_for_timeout(250)
    assert page.url.endswith('#rule-blocking')

    # The old skills chapter (#rule-skills-traits) is now the skill glossary
    go(page, 'rule-skills-traits')
    assert page.locator('#app .gsk').count() == 110
    page.click('#app button[data-gcat="D"]'); page.wait_for_timeout(150)
    assert 'Dirty Player' in text(page) and 'Eye Gouge' in text(page) and 'Violent Innovator' in text(page)
    page.fill('#skq', 'eye gouge'); page.wait_for_timeout(150)
    assert page.locator('#app .gsk:visible').count() == 1 and 'Eye Gouge' in text(page)
    page.fill('#skq', ''); page.click('#app button[data-gcat=""]'); page.wait_for_timeout(150)

    # ---------- 3. NAF Competitive section
    go(page, 'rules-naf')
    assert page.locator('#tabs a[href="#rules"][aria-current=page]').count() == 1
    assert 'Resurrection Format' in text(page) and 'Multiple Block' in text(page)
    page.screenshot(path=OUT + '/rules-naf-light.png')
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(200)
    page.screenshot(path=OUT + '/rules-naf-dark.png')
    page.evaluate('delete document.documentElement.dataset.theme'); page.wait_for_timeout(150)

    n_all = page.locator('#app .rnaftable .rnafrow').count()
    assert n_all >= 35, n_all
    page.click('#app button[data-act="nafType"][data-t="errata"]'); page.wait_for_timeout(150)
    n_err = page.locator('#app .rnaftable .rnafrow').count()
    assert 0 < n_err < n_all, (n_err, n_all)
    page.fill('#nafSearch', 'strip ball'); page.wait_for_timeout(150)
    assert 'Strip Ball' in text(page)
    page.click('#app button[data-act="nafReset"]'); page.wait_for_timeout(150)
    assert page.locator('#app .rnaftable .rnafrow').count() == n_all

    # ---------- 4. Downloads section & generated printable files
    go(page, 'rules-downloads')
    assert page.locator('#tabs a[href="#rules"][aria-current=page]').count() == 1
    assert page.locator('#app .dcard').count() == 5
    page.screenshot(path=OUT + '/rules-downloads-light.png')

    # Verify all 5 printable packs generate valid HTML and trigger downloads cleanly
    page.evaluate('window.__dls=[];window.claude.use("downloads").then(d=>{const o=d.save;d.save=async a=>{window.__dls.push(a);return o?o(a):{status:"saved"}}})')
    # Re-trigger download via BBRules directly & via UI button
    for pid, must in [
        ('cheat-sheet', ['Kick-Off Event Table', 'Casualty Table', 'Secure Ball']),
        ('templates', ['100 mm check', '34 mm', 'QUICK PASS', 'LONG BOMB', 'Universal Passing Range Chart']),
        ('naf-summary', ['Resurrection Format', 'NAF Recommendations']),
        ('blank-roster', ['Blank Team Roster', 'Dedicated Fans']),
        ('skills', ['Skills &amp; Traits', 'Mighty Blow', 'Traits (', 'Elite']),
    ]:
        page.click(f'#app button[data-act="rulesDl"][data-id="{pid}"]'); page.wait_for_timeout(150)
        html = page.evaluate('id => BBRules.DOWNLOAD_PACKS.find(p=>p.id===id).gen()', pid)
        for m in must:
            assert m in html, (pid, m)
        if pid in ('cheat-sheet', 'templates'):
            p2 = ctx.new_page()
            p2.set_content(html)
            p2.wait_for_timeout(150)
            p2.screenshot(path=OUT + f'/print-{pid}.png', full_page=True)
            p2.close()

    # ---------- 5. Global '/' search finds Rules & NAF rulings
    go(page, 'home')
    page.keyboard.press('/'); page.wait_for_timeout(150)
    page.fill('#srchQ', 'stalling'); page.wait_for_timeout(150)
    sr = page.inner_text('#srchRes')
    assert 'Stalling' in sr, sr
    page.keyboard.press('Escape'); page.wait_for_timeout(100)

    # ---------- 6. Mobile 390px layout check (light & dark, zero horizontal overflow)
    page.set_viewport_size({'width': 390, 'height': 844})
    for h, nm in [('rules', 'guide'), ('rule-blocking', 'blocking'), ('rules-naf', 'naf'), ('rules-downloads', 'downloads')]:
        go(page, h)
        ov = page.evaluate('document.documentElement.scrollWidth - window.innerWidth')
        assert ov <= 1, (h, ov)
        page.screenshot(path=OUT + f'/rules-{nm}-390.png')
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(200)
    go(page, 'rules-naf')
    page.screenshot(path=OUT + '/rules-naf-390-dark.png')

    b.close()
print('ERRORS', errors)
