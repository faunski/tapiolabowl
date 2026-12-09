# Mobile UX overhaul & smooth visual animations:
# bottom tab bar (#bnav) + More sheet, bottom-sheet dialogs with backdrop dismiss,
# compact mobile Standings (Pts visible without horizontal scroll) + All-columns toggle,
# top-positioned mobile toasts, sliding segmented pills (.seghi), scrollable table edge cues,
# sticky team-list budget bar + stepper counter pops, and live match swipe / dice / TD / turnover feedback.
import os as _os
REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.path.join(REPO, 'tests', 'out'); _os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
import json, re
from playwright.sync_api import sync_playwright
PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []

def go(page, h): page.goto(PAGE + '#' + h); page.wait_for_timeout(280)
def dlg(page): return page.evaluate('document.getElementById("dlg").open')
def put(page, path, obj): page.evaluate("([p,o])=>window.claude.use('db').then(db=>db.doc(p).set(o))", [path, obj]); page.wait_for_timeout(30)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 390, 'height': 844})
    ctx.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx.add_init_script(path=REPO + '/tests/mock.js')
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.on('console', lambda m: errors.append('console.' + m.type + ': ' + m.text) if (m.type == 'error' and 'ERR_FAILED' not in m.text) or 'FSCHECK' in m.text else None)

    page.goto(PAGE + '#home'); page.wait_for_timeout(450)
    page.wait_for_function('!document.querySelector("#app").innerText.includes("Loading the league")')

    # Seed league, coach with 1 team, 3 teams for standings, 1 live match, 1 team list
    put(page, 'league/main', {'name': 'Tapiola Bowl', 'season': 'Season 1', 'started': True})
    put(page, 'members/u1', {'name': 'Mikko', 'owner': True})
    put(page, 'roles/u1', {'role': 'admin'})
    put(page, 'teams/t1', {'name': 'Tapiola Raiders', 'race': 'Human', 'raceKey': 'human', 'coach': 'Mikko', 'ownerId': 'u1', 'c1': '#1e6e43', 'c2': '#d9b44a', 'treasury': 120, 'rerolls': 3, 'fans': 2, 'createdAt': 1})
    put(page, 'teams/t2', {'name': 'Espoo Crushers', 'race': 'Orc', 'raceKey': 'orc', 'coach': 'Jari', 'ownerId': 'u2', 'c1': '#8c1d18', 'c2': '#f0d878', 'treasury': 80, 'rerolls': 3, 'fans': 1, 'createdAt': 2})
    put(page, 'teams/t3', {'name': 'Otaniemi Wardancers', 'race': 'Wood Elf', 'raceKey': 'wood_elf', 'coach': 'Sanna', 'ownerId': 'u3', 'c1': '#2f6d3a', 'c2': '#e5e0c5', 'treasury': 90, 'rerolls': 2, 'fans': 1, 'createdAt': 3})
    for i, (tid, nm, pos) in enumerate([('t1', 'Arto', 'Human Blitzer'), ('t1', 'Kalle', 'Human Thrower'), ('t2', 'Grog', 'Big Un Blocker')], 1):
        put(page, f'players/p{i}', {'teamId': tid, 'num': i, 'name': nm, 'pos': pos, 'posKey': pos, 'ma': 7, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'cost': 85, 'skills': 'Block', 'status': 'active', 'adv': [], **({'sppAdj': 6} if i == 1 else {})})
    # One played league match (so Standings has non-zero points) and one live match
    put(page, 'matches/m0', {'kind': 'league', 'round': 1, 'home': 't1', 'away': 't3', 'status': 'played', 'date': '2026-09-01', 'hs': 2, 'as': 1, 'hcas': 2, 'acas': 0, 'createdAt': 10})
    put(page, 'matches/m1', {'kind': 'league', 'round': 2, 'home': 't1', 'away': 't2', 'status': 'scheduled', 'date': '2026-09-10', 'phase': 'live',
        'live': {'on': True, 'half': 1, 'turnH': 2, 'turnA': 1, 'active': 'h', 'rrH': 3, 'rrMaxH': 3, 'rrUsedH': 0, 'rrA': 3, 'rrMaxA': 3, 'rrUsedA': 0, 'hs': 1, 'as': 0, 'hcas': 0, 'acas': 0},
        'pre': {'weather': 'Nice', 'stadium': 'Usual'}, 'createdAt': 20})
    put(page, 'lists/l1', {'name': 'Euro Raiders', 'race': 'human', 'rules': 'eb26', 'coach': 'Mikko', 'ownerId': 'u1', 'rr': 2, 'ac': 0, 'ch': 0, 'fans': 0, 'apo': False, 'ind': {},
        'players': [{'num': 1, 'name': 'Blitzer 1', 'pos': 'Human Blitzer', 'skills': []}, {'num': 2, 'name': 'Lineman 1', 'pos': 'Human Lineman', 'skills': []}], 'stars': [], 'createdAt': 30, 'updatedAt': 30})
    page.wait_for_timeout(300)

    # 1. Mobile Home: top header completely hidden + #bnav with My team (since owner has 1 team) + live dot on Matches
    go(page, 'home')
    assert page.evaluate('document.documentElement.scrollWidth') <= 390
    assert not page.is_visible('header.top') and not page.is_visible('#navToggle')
    assert page.is_visible('#bnav')
    assert page.inner_text('#bnTeamLbl').strip() == 'My team'
    assert page.get_attribute('#bnTeam', 'href') == '#team-t1'
    assert page.is_visible('#bnav .bnlive')
    assert page.evaluate("document.querySelector('#bnav .bnav-hi').classList.contains('on')")
    home_txt = page.inner_text('#app')
    assert 'Arto' in home_txt and '★ 6 SPP' in home_txt and 'can take an advancement' not in home_txt
    page.screenshot(path=OUT + '/r58-home-390-dark.png')
    page.evaluate('document.documentElement.dataset.theme="light"'); page.wait_for_timeout(120)
    page.screenshot(path=OUT + '/r58-home-390-light.png')
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(80)

    # 2. More sheet opens smoothly, displays Profile card, Tools (Quick reference, Odds calculator, Search, Season), and Sections
    page.click('#bnMore'); page.wait_for_timeout(300)
    assert 'open' in (page.get_attribute('#moreSheet', 'class') or '')
    assert page.locator('#moreSheet a.more-prof[href="#profile"]').count() == 1 and 'Mikko' in page.inner_text('#moreSheet .more-prof')
    assert page.locator('#moreSheet [data-act="passChart"]').count() == 1
    assert page.locator('#moreSheet [data-act="oddsCalc"]').count() == 1
    assert page.locator('#moreSheet [data-act="search"]').count() == 1
    assert page.locator('#moreSheet #moreSeasBtn').count() == 1
    assert page.locator('#moreSheet a[href="#teams"]').count() == 1   # Teams included since 4th tab is My team
    assert page.locator('#moreSheet a[href="#lists"]').count() == 1
    page.screenshot(path=OUT + '/r58-more-390-dark.png')
    page.evaluate('document.documentElement.dataset.theme="light"'); page.wait_for_timeout(100)
    page.screenshot(path=OUT + '/r58-more-390-light.png')
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(80)
    # Open My team sidebar from More sheet and verify compact Advancements list
    page.click('#moreSideBtn'); page.wait_for_timeout(300)
    st_side = page.inner_text('#side')
    assert 'advancements' in st_side.lower() and 'Arto' in st_side and '★ 6 SPP' in st_side and 'Advance' in st_side, st_side
    page.screenshot(path=OUT + '/r58-side-adv-390-dark.png')
    page.evaluate('document.documentElement.dataset.theme="light"'); page.wait_for_timeout(100)
    page.screenshot(path=OUT + '/r58-side-adv-390-light.png')
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(80)
    page.click('#sideX'); page.wait_for_timeout(250)
    # Tapping Profile opens #profile and closes More sheet
    page.click('#bnMore'); page.wait_for_timeout(250)
    page.click('#moreSheet a.more-prof'); page.wait_for_timeout(300)
    assert page.url.endswith('#profile') and 'open' not in (page.get_attribute('#moreSheet', 'class') or '')
    # Tapping Quick reference and Odds calculator from More sheet opens their bottom-sheet dialogs cleanly
    page.click('#bnMore'); page.wait_for_timeout(250)
    page.click('#moreSheet [data-act="passChart"]'); page.wait_for_timeout(300)
    assert dlg(page) and 'open' not in (page.get_attribute('#moreSheet', 'class') or '')
    page.click('#dlg [data-close]'); page.wait_for_timeout(220); assert not dlg(page)
    page.click('#bnMore'); page.wait_for_timeout(250)
    page.click('#moreSheet [data-act="oddsCalc"]'); page.wait_for_timeout(300)
    assert dlg(page) and 'open' not in (page.get_attribute('#moreSheet', 'class') or '')
    page.click('#dlg [data-close]'); page.wait_for_timeout(220); assert not dlg(page)
    # Reopen More sheet and verify backdrop dismiss
    page.click('#bnMore'); page.wait_for_timeout(250)
    page.click('#moreBack', position={'x': 195, 'y': 40}); page.wait_for_timeout(300)
    assert 'open' not in (page.get_attribute('#moreSheet', 'class') or '')

    # 3. Mobile Standings: Pts fits inside 390px without horizontal scroll; All columns toggle works
    page.click('#bnav a[data-bn="standings"]'); page.wait_for_timeout(320)
    assert page.url.endswith('#standings')
    assert page.evaluate('document.documentElement.scrollWidth') <= 390
    st_info = page.evaluate('''(()=>{
      const sc=document.querySelector('#app .scroll'), pts=document.querySelector('.stand-tbl th.st-pts');
      const r=pts.getBoundingClientRect();
      return {ptsRight:r.right, ptsVis:r.width>0, scOver:sc.scrollWidth-sc.clientWidth};
    })()''')
    assert st_info['ptsVis'] and st_info['ptsRight'] <= 390 and st_info['scOver'] <= 2, st_info
    page.screenshot(path=OUT + '/r58-standings-390-dark.png')
    page.evaluate('document.documentElement.dataset.theme="light"'); page.wait_for_timeout(120)
    page.screenshot(path=OUT + '/r58-standings-390-light.png')
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(80)
    # Toggle to All columns and back
    assert page.is_visible('.stand-tog')
    page.click('.stand-tog'); page.wait_for_timeout(200)
    assert 'stand-full' in (page.get_attribute('.stand-tbl', 'class') or '')
    page.click('.stand-tog'); page.wait_for_timeout(200)
    assert 'stand-full' not in (page.get_attribute('.stand-tbl', 'class') or '')

    # 4. Mobile Bottom-Sheet Dialog (Search opened via More sheet) + backdrop click dismiss
    page.click('#bnMore'); page.wait_for_timeout(250)
    page.click('#moreSheet [data-act="search"]'); page.wait_for_timeout(300)
    assert dlg(page)
    dbb = page.locator('#dlg').bounding_box()
    assert dbb and dbb['width'] >= 388 and abs((dbb['y'] + dbb['height']) - 844) <= 2, dbb
    page.screenshot(path=OUT + '/r58-sheet-390-dark.png')
    # Click on dimmed backdrop above the bottom sheet to dismiss
    page.mouse.click(195, max(10, dbb['y'] - 30)); page.wait_for_timeout(300)
    assert not dlg(page)

    # 5. Sliding Segmented Pills (.seghi) on Team Page (My team via #bnav)
    page.click('#bnTeam'); page.wait_for_timeout(320)
    assert page.url.endswith('#team-t1')
    assert page.evaluate("document.querySelector('.ttabs .seghi')?.classList.contains('on')")
    x0 = page.evaluate("document.querySelector('.ttabs .seghi').getBoundingClientRect().left")
    page.click('.ttabs a[href="#roster-t1"]'); page.wait_for_timeout(350)
    x1 = page.evaluate("document.querySelector('.ttabs .seghi').getBoundingClientRect().left")
    assert x1 > x0 + 20, (x0, x1)

    # 6. Mobile Team List: sticky Left-to-spend bar, roomier >=38px steppers, counter pop & bar transition
    go(page, 'list-l1')
    assert page.evaluate('document.documentElement.scrollWidth') <= 390
    linfo = page.evaluate('''(()=>{
      const lb=document.querySelector('.lleftbar'), btn=document.querySelector('.lpick-ctl .btn.sm');
      const b=btn.getBoundingClientRect();
      return {pos:getComputedStyle(lb).position, bw:b.width, bh:b.height};
    })()''')
    assert linfo['pos'] == 'sticky' and linfo['bw'] >= 38 and linfo['bh'] >= 38, linfo
    page.locator('.lleftbar').scroll_into_view_if_needed(); page.wait_for_timeout(150)
    page.click('[data-act=lStaff][data-k=ac][data-d="1"]'); page.wait_for_timeout(120)
    assert page.inner_text('#l-ac').strip() == '1'
    assert page.evaluate("document.querySelector('#l-ac').classList.contains('num-pop')")
    page.screenshot(path=OUT + '/r58-list-390-dark.png')

    # 7. Mobile Live Match: #bnav hidden, sliding team tabs, top-positioned toast, dice pop & turnover flash
    go(page, 'live-m1')
    assert page.evaluate('document.documentElement.scrollWidth') <= 390
    assert not page.is_visible('#bnav')
    assert page.evaluate("document.querySelector('.lv-mtabs .seghi')?.classList.contains('on')")
    # Switch team tab to Away and verify slide animation
    page.click('.lv-mtabs [data-act=lvTab][data-s=a]'); page.wait_for_timeout(120)
    assert page.evaluate("document.querySelector('.lv[data-side=a]').classList.contains('lv-slide-l')")
    # Switch back to Home and trigger Turnover -> top toast + to-flash!
    page.click('.lv-mtabs [data-act=lvTab][data-s=h]'); page.wait_for_timeout(200)
    page.click('[data-act=turnover][data-s=h]'); page.wait_for_timeout(150)
    tbb = page.locator('#toast').bounding_box()
    assert tbb and tbb['y'] < 140, f'Expected top mobile toast, got {tbb}'
    assert page.evaluate("document.querySelector('.big.live').classList.contains('to-flash')")
    page.screenshot(path=OUT + '/r58-live-390-dark.png')

    # 8. Desktop sanity (1280x900): header.top visible, #bnav hidden, Standings shows all columns, dialog centered
    page.set_viewport_size({'width': 1280, 'height': 900}); go(page, 'standings'); page.wait_for_timeout(250)
    assert page.is_visible('header.top') and not page.is_visible('#bnav') and not page.is_visible('.stand-tog')
    assert page.evaluate("getComputedStyle(document.querySelector('.stand-tbl th.st-ex')).display !== 'none'")
    page.evaluate('document.documentElement.dataset.theme="light"'); page.wait_for_timeout(100)
    page.screenshot(path=OUT + '/r58-desktop-standings-light.png')
    page.evaluate('document.documentElement.dataset.theme="dark"'); go(page, 'team-t1'); page.wait_for_timeout(250)
    page.screenshot(path=OUT + '/r58-desktop-team-dark.png')
    page.click('header.top [data-act="search"]'); page.wait_for_timeout(250)
    dbb_d = page.locator('#dlg').bounding_box()
    assert dbb_d and dbb_d['width'] < 700 and dbb_d['x'] > 100, dbb_d

    b.close()
print('ERRORS', errors)
assert not errors, errors
