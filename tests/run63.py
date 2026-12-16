# December 9, 2026 GW Blood Bowl Errata & Designer's Commentary verification:
# 1. Race pages & team list builder:
#    - Bretonnian Knight Catcher: +Hit and Run, 90k
#    - Bretonnian Grail Knight: ST 4, 100k
#    - Dwarf Deathroller: 120k
#    - Orc Big Un Blocker: Primary S, Secondary GAD (General moved to Secondary)
# 2. Skill glossary (#skill-bullseye, #skill-steadyfooting, #skill-strongarm, #skill-grab, #skill-brawler, #skill-ballchain)
# 3. Rules guide (#rule-passing, #rule-league-play, #rule-turn-order, #rules-naf)
# 4. Quick reference popup Passing notes (<1 fumble)
# 5. Training ground UI: Grab on a Blitz cancels Sidestep (and cannot pick pushback square); Passing fumble text (<1)
import os as _os
REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
from playwright.sync_api import sync_playwright
PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []

def go(page, h):
    page.goto(PAGE + '#' + h)
    page.wait_for_timeout(260)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, headless=True)
    ctx = b.new_context(viewport={'width': 1280, 'height': 900})
    ctx.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(status=200, content_type='text/css', body=''))
    ctx.add_init_script(path=REPO + '/tests/mock.js')
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('PAGEERROR: ' + str(e)))
    page.on('console', lambda m: errors.append('CONSOLE: ' + m.text) if m.type == 'error' else None)

    page.goto(PAGE)
    page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')

    # 1. Race pages (table rows for Bretonnian, Dwarf, Orc, Night Goblins)
    go(page, 'race-bretonnian')
    kc_row = page.locator('tr', has_text='Knight Catcher').inner_text()
    gk_row = page.locator('tr', has_text='Grail Knight').inner_text()
    assert 'Hit and Run' in kc_row and '90k' in kc_row, f"Knight Catcher row wrong: {kc_row}"
    assert '\t4\t' in gk_row and '100k' in gk_row, f"Grail Knight row wrong: {gk_row}"

    go(page, 'race-dwarf')
    dr_row = page.locator('tr', has_text='Deathroller').inner_text()
    assert '120k' in dr_row and '170k' not in dr_row, f"Deathroller row wrong: {dr_row}"

    go(page, 'race-orc')
    bu_row = page.locator('tr', has_text='Big Un Blocker').inner_text()
    assert '\tS\t' in bu_row and 'GAD' in bu_row, f"Big Un Blocker row wrong: {bu_row}"

    go(page, 'race-night-goblins')
    assert 'Cave Squig' in page.locator('#app').inner_text()

    # 2. Skill glossary checks
    for slug, must in [
        ('bullseye', ['re-roll up to one Scatter', 'Scatters (2)', 'Kick Team-mate']),
        ('steadyfooting', ['during their own activation']),
        ('strongarm', ['Kick Team-mate']),
        ('grab', ['not a Blitz', 'including on a Blitz']),
        ('brawler', ['Once per activation', 'not a Blitz']),
        ('ballchain', ['Chomped']),
    ]:
        go(page, 'skill-' + slug)
        t = page.locator('#app').inner_text()
        for m in must:
            assert m in t, f"skill-{slug} missing {m!r}; got: {t[:400]}"

    # 3. Rules Guide & NAF Competitive checks
    go(page, 'rule-passing')
    t = page.locator('#app').inner_text()
    assert 'modified less than 1' in t and '2× D8 with Bullseye' in t, f"Passing chapter outdated: {t[:500]}"

    go(page, 'rule-league-play')
    t = page.locator('#app').inner_text()
    assert 'Prayers to Nuffle (25k)' in t, "League Play chapter still has old Prayers cost"

    go(page, 'rule-turn-order')
    t = page.locator('#app').inner_text()
    assert 'Grab still cancels Sidestep during a Blitz' in t, "Turn order chapter missing Grab/Blitz clarification"

    go(page, 'rules-naf')
    t = page.locator('#app').inner_text()
    for must in [
        'Fumbled Pass (< 1)',
        'Prayers to Nuffle Cost (25k)',
        'Team Captain (Free Pro Only)',
        'Grab on a Blitz (Cancels Sidestep)',
        'Steady Footing (Own Activation Only)',
        'Bullseye & Strong Arm (Kick Team-mate)',
    ]:
        assert must in t, f"NAF page missing {must!r}"
    assert 'Team Mascot & Team Captain' not in t, "Obsolete Team Mascot & Team Captain FAQ still present"

    # 4. Quick Reference popup Passing notes
    page.locator('button[data-act="passChart"]').first.click()
    page.wait_for_timeout(150)
    qt = page.locator('#dlg').inner_text()
    assert 'modified <1 (0 or less) = Fumble' in qt, f"Quick ref fumble text wrong: {qt}"
    page.keyboard.press('Escape')
    page.wait_for_timeout(120)

    # 5. Training Ground UI: Pushback (Grab + Sidestep on Blitz) & Passing fumble note
    go(page, 'training')
    page.select_option('#trScen', 'push')
    page.wait_for_timeout(180)
    # In push scenario, h1 is selected and target a1 already has Sidestep!
    # Toggle Grab on Red Blocker (h1), then check Blitz ON
    grab_cb = page.locator('.treditor input[data-trsk="Grab"]').first
    grab_cb.check()
    page.wait_for_timeout(140)
    blitz_cb = page.locator('#trBlitz')
    if not blitz_cb.is_checked():
        blitz_cb.check()
    page.wait_for_timeout(160)
    push_txt = page.locator('.trexp').inner_text()
    assert 'Grab on a Blitz' in push_txt and 'still cancels' in push_txt and 'Sidestep' in push_txt, f"Pushback Grab-on-Blitz text wrong: {push_txt}"
    assert 'Sidestep: target picks any empty square' not in push_txt, f"Sidestep should be cancelled by Grab on Blitz: {push_txt}"

    page.select_option('#trScen', 'pass')
    page.wait_for_timeout(180)
    pass_txt = page.locator('.trexp').inner_text()
    assert 'modified less than 1 (0 or less) is a fumble' in pass_txt, f"Training pass fumble text wrong: {pass_txt}"

    b.close()

assert not errors, 'Errors: ' + '; '.join(errors)
print('run63 OK: all December 9, 2026 Blood Bowl errata & FAQ updates verified!')
