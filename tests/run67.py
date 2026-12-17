# Turn-staged live match logging, turn-end resource summarization, turn-rollback cleanup, and Undo button (desktop & mobile)
import os as _os, re, json
from playwright.sync_api import sync_playwright

REPO = _os.path.dirname(_os.path.dirname(_os.path.abspath(__file__)))
OUT = _os.path.join(REPO, 'tests', 'out'); _os.makedirs(OUT, exist_ok=True)
CHROME = _os.environ.get('CHROME', '/usr/bin/google-chrome')
PAGE = 'file://' + REPO + '/build/claude/index.html'
errors = []

def put(page, path, obj):
    page.evaluate("([p,o])=>window.claude.use('db').then(db=>db.doc(p).set(o))", [path, obj])
    page.wait_for_timeout(25)
def store(page, col):
    d = page.evaluate('Object.fromEntries([...window.__store.entries()])')
    return {k[len(col) + 1:]: v for k, v in d.items() if k.startswith(col + '/') and k.count('/') == col.count('/') + 1}
def M1(page): return store(page, 'matches')['m1']
def evs(page): return sorted(store(page, 'matches/m1/events').values(), key=lambda e: (e.get('at', 0), e.get('id', '')))
def go(page, h): page.goto(PAGE + '#' + h); page.wait_for_timeout(250)
def submit(page): page.click('#dsub'); page.wait_for_timeout(260)

def fill(page, vals):
    for k, v in vals.items():
        el = page.locator(f'#dlgForm [name="{k}"]')
        t = el.evaluate('e => e.tagName + ":" + (e.type || "")')
        if t.startswith('SELECT'): el.select_option(str(v))
        elif t == 'INPUT:checkbox':
            if v: el.check()
            else: el.uncheck()
        else: el.fill(str(v))

def log_ev(page, k, s, vals):
    page.click(f'#app .lv [data-act=ev][data-k={k}][data-s={s}]'); page.wait_for_timeout(120)
    fill(page, vals); submit(page)
    assert not page.evaluate('document.getElementById("dlg").open'), page.inner_text('#dmsg')

def add_rr(page, s, why='Leader skill'):
    page.locator(f'#app .lv[data-side="{s}"] [data-act=rrAdd]').click(); page.wait_for_timeout(120)
    fill(page, {'why': why, 'sure': True}); submit(page)
    assert not page.evaluate('document.getElementById("dlg").open'), page.inner_text('#dmsg')

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': 1280, 'height': 920})
    ctx.route(re.compile(r'^https?://'), lambda r: r.abort())
    ctx.add_init_script(path=REPO + '/tests/mock.js')
    ctx.add_init_script("""window.locks = [];
      Object.defineProperty(navigator, 'wakeLock', {value: {request: () => new Promise(resolve => {
        const lock = new EventTarget();
        lock.release = async () => { lock.released = true; lock.dispatchEvent(new Event('release')); };
        lock.grant = () => resolve(lock);
        window.locks.push(lock);
      })}});""")
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    page.on('console', lambda m: errors.append('console: ' + m.text) if (m.type == 'error' and 'ERR_FAILED' not in m.text) or 'FSCHECK' in m.text else None)

    page.goto(PAGE); page.wait_for_timeout(500)
    # Seed a clean live match (Reds 3 RR + Apo, Blues 3 RR + Apo) at Half 1, Reds Turn 1
    seed = {
        'teams': {
            'h1': {'name': 'Reikland Reavers', 'race': 'Human', 'raceKey': 'human', 'c1': '#8b1616', 'c2': '#f0c44d', 'rerolls': 3, 'apothecary': True, 'fans': 2, 'treasury': 100},
            'a1': {'name': 'Orcland Raiders', 'race': 'Orc', 'raceKey': 'orc', 'c1': '#1a5a2a', 'c2': '#e6e6e6', 'rerolls': 3, 'apothecary': True, 'fans': 2, 'treasury': 100},
        },
        'players': {
            'p1': {'teamId': 'h1', 'num': 1, 'name': 'Griff', 'pos': 'Blitzer', 'ma': 7, 'st': 3, 'ag': 3, 'pa': 4, 'av': 9, 'skills': 'Block, Leader', 'cost': 85, 'status': 'active'},
            'p2': {'teamId': 'h1', 'num': 2, 'name': 'Hans', 'pos': 'Thrower', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 2, 'av': 9, 'skills': 'Pass, Sure Hands', 'cost': 80, 'status': 'active'},
            'q1': {'teamId': 'a1', 'num': 1, 'name': 'Varag', 'pos': 'Blitzer', 'ma': 6, 'st': 3, 'ag': 3, 'pa': 4, 'av': 10, 'skills': 'Block', 'cost': 80, 'status': 'active'},
            'q2': {'teamId': 'a1', 'num': 2, 'name': 'Grim', 'pos': 'Lineman', 'ma': 5, 'st': 3, 'ag': 3, 'pa': 4, 'av': 10, 'skills': '', 'cost': 50, 'status': 'active'},
        },
        'matches': {
            'm1': {
                'home': 'h1', 'away': 'a1', 'kind': 'league', 'round': 1, 'date': '2026-12-10', 'status': 'scheduled', 'phase': 'live',
                'pre': {'weather': 'Perfect Conditions', 'ffH': 4, 'ffA': 4, 'd3H': 2, 'd3A': 2},
                'live': {
                    'on': True, 'half': 1, 'turnH': 1, 'turnA': 0, 'active': 'h',
                    'rrH': 3, 'rrMaxH': 3, 'rrUsedH': 0, 'apoH': False,
                    'rrA': 3, 'rrMaxA': 3, 'rrUsedA': 0, 'apoA': False,
                    'hs': 0, 'as': 0, 'hcas': 0, 'acas': 0, 'turnBuf': [],
                    'turnSnap': {'half': 1, 'side': 'h', 'turn': 1, 'rrH': 3, 'rrUsedH': 0, 'apoH': False, 'bribeH': 0, 'rrA': 3, 'rrUsedA': 0, 'apoA': False, 'bribeA': 0},
                },
            },
        },
    }
    for col, docs in seed.items():
        for did, doc in docs.items():
            put(page, f'{col}/{did}', doc)
    go(page, 'live-m1')
    page.wait_for_selector('.lvtools [data-act=lvUndo]', timeout=4000)

    # A pending wake request can resolve while a page is in the back-forward cache.
    page.wait_for_function('window.locks.length === 1', timeout=3000)
    page.evaluate("window.dispatchEvent(new Event('pagehide')); locks[0].grant()")
    assert page.evaluate('!!locks[0].released'), 'Late wake lock retained on hidden page'
    page.evaluate("window.dispatchEvent(new Event('pageshow')); locks[1].grant()")
    assert page.evaluate('locks.length === 2 && !locks[1].released')

    # Older matches can have staged resource use without a start-of-turn snapshot.
    legacy = {**seed['matches']['m1'], 'live': dict(seed['matches']['m1']['live'])}
    legacy['live'].pop('turnSnap')
    legacy['live'].update(turnH=2, turnA=1, rrH=2, rrUsedH=1, apoH=True,
                          turnBuf=[{'t': 'rr', 'kind': 'use', 'team': 'h'}, {'t': 'apo', 'team': 'h'}])
    put(page, 'matches/legacy', legacy)
    go(page, 'live-legacy')
    page.click('[data-act=turnBack]')
    page.wait_for_timeout(300)
    restored = store(page, 'matches')['legacy']['live']
    assert restored['rrH'] == 3 and restored['rrUsedH'] == 0 and not restored['apoH'], restored
    go(page, 'live-m1')

    # Initially Undo button is disabled (nothing to undo yet)
    assert page.locator('.lvtools [data-act=lvUndo]').is_disabled()

    # ---------- 1. Misclicked Leader reroll + fix during Turn 1: NEVER hits events until turn ends, and net result is 1 clean event ----------
    # Started at 3 RR: add Leader (+1 -> 4), misclick Leader again (+1 -> 5), click Use to try fixing it (-> 4)
    add_rr(page, 'h', 'Leader skill')
    add_rr(page, 'h', 'Leader skill')
    page.locator('#app .lv[data-side="h"] [data-act=rrUse]').click(); page.wait_for_timeout(200)
    # Also toggle Apothecary ON by mistake, then toggle OFF before turn ends
    page.locator('#app .lv[data-side="h"] [data-act=apoTog]').click(); page.wait_for_timeout(150)
    page.locator('#app .lv[data-side="h"] [data-act=apoTog]').click(); page.wait_for_timeout(150)
    # Also log a Completed Pass mid-turn
    log_ev(page, 'cp', 'h', {'pid': 'p2'})

    # Mid-turn checks: NOTHING written to matches/m1/events yet!
    assert len(evs(page)) == 0, f'Expected 0 committed events mid-turn, got {evs(page)}'
    assert M1(page)['live']['rrH'] == 4
    assert page.locator('#app .feed .fe-turn').count() == 1
    assert 'logs to timeline when turn ends' in page.inner_text('#app .feed .fe-turn').lower()
    assert not page.locator('.lvtools [data-act=lvUndo]').is_disabled()

    # Capture desktop screenshots (dark & light) showing Undo button + staged current-turn pending group
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(120)
    page.screenshot(path=OUT + '/live66-pending-dark.png', full_page=True)
    page.evaluate('document.documentElement.dataset.theme="light"'); page.wait_for_timeout(120)
    page.screenshot(path=OUT + '/live66-pending-light.png', full_page=True)
    page.evaluate('document.documentElement.dataset.theme="dark"'); page.wait_for_timeout(80)

    # End Reds Turn 1 -> commits ONLY the completed pass + ONE clean "+1 Leader skill" reroll (and 0 apo events, rrUsedH stays 0!)
    page.click('[data-act=endTurn]'); page.wait_for_timeout(300)
    e1 = evs(page)
    assert len(e1) == 2, f'Expected exactly 2 committed events (pass + 1 net Leader RR), got {e1}'
    rr_evs = [x for x in e1 if x['t'] == 'rr']
    assert len(rr_evs) == 1 and rr_evs[0]['kind'] == 'add' and rr_evs[0]['count'] == 1 and rr_evs[0]['left'] == 4 and 'Leader' in rr_evs[0].get('reason', ''), rr_evs
    assert not [x for x in e1 if x['t'] == 'apo'], 'Toggled-off apothecary should not be logged'
    assert M1(page)['live']['rrUsedH'] == 0, f'rrUsedH should be restored to 0 after net +1 gain, got {M1(page)["live"]}'
    assert M1(page)['live']['active'] == 'a' and M1(page)['live']['turnA'] == 1
    assert len(M1(page)['live'].get('turnBuf', [])) == 0

    # ---------- 2. Away Turn 1: spend 2 re-rolls + cause casualty, then end by Turnover -> summarizes into 1 "2 re-rolls" event + cas + turnover ----------
    page.locator('#app .lv[data-side="a"] [data-act=rrUse]').click(); page.wait_for_timeout(180)
    page.locator('#app .lv[data-side="a"] [data-act=rrUse]').click(); page.wait_for_timeout(180)
    log_ev(page, 'cas', 'a', {'pid': 'q1', 'vpid': 'p1', 'out': 'bh'})
    # Still NOT in committed events yet!
    assert len(evs(page)) == 2, evs(page)
    # Live casualty score IS updated immediately for coaches
    assert M1(page)['live']['acas'] == 1
    # End Away Turn 1 via Turnover button
    page.locator('#app .lv[data-side="a"] [data-act=turnover]').click(); page.wait_for_timeout(300)
    e2 = evs(page)
    assert len(e2) == 5, f'Expected 5 total events (2 + cas + 1 summarized RR + turnover), got {e2}'
    a_rr = [x for x in e2 if x['t'] == 'rr' and x['team'] == 'a']
    assert len(a_rr) == 1 and a_rr[0]['kind'] == 'use' and a_rr[0]['count'] == 2 and a_rr[0]['left'] == 1, a_rr
    assert 'used 2 team re-rolls' in page.inner_text('#app .feed')
    assert M1(page)['live']['active'] == 'h' and M1(page)['live']['turnH'] == 2

    # ---------- 3. Undo button turns back accidental Turnover AND restores previous turn! ----------
    page.locator('.lvtools [data-act=lvUndo]').click(); page.wait_for_timeout(300)
    assert M1(page)['live']['active'] == 'a' and M1(page)['live']['turnA'] == 1 and M1(page)['live']['turnH'] == 1, M1(page)['live']
    assert not [x for x in evs(page) if x['t'] == 'to'], 'Turnover should be undone'
    # End Away Turn 1 cleanly now -> advances to Reds Turn 2
    page.click('[data-act=endTurn]'); page.wait_for_timeout(250)
    assert M1(page)['live']['active'] == 'h' and M1(page)['live']['turnH'] == 2
    cnt_before_t2 = len(evs(page))

    # ---------- 4. Roll back turn (turnBack): discards ALL events & restores ALL resources from rolled-back turn ----------
    page.locator('#app .lv[data-side="h"] [data-act=rrUse]').click(); page.wait_for_timeout(180)
    page.locator('#app .lv[data-side="h"] [data-act=apoTog]').click(); page.wait_for_timeout(180)
    log_ev(page, 'cas', 'h', {'pid': 'p1', 'vpid': 'q2', 'out': 'dead'})
    assert M1(page)['live']['rrH'] == 3 and M1(page)['live']['apoH'] is True and M1(page)['live']['hcas'] == 1
    assert len(evs(page)) == cnt_before_t2   # still nothing committed!
    # Roll back Reds Turn 2!
    page.click('[data-act=turnBack]'); page.wait_for_timeout(300)
    L_after = M1(page)['live']
    assert L_after['active'] == 'a' and L_after['turnH'] == 1 and L_after['turnA'] == 1, L_after
    assert L_after['rrH'] == 4 and L_after['rrUsedH'] == 0 and L_after['apoH'] is False and L_after['hcas'] == 0, L_after
    assert len(L_after.get('turnBuf', [])) == 0
    assert len(evs(page)) == cnt_before_t2, f'Rolled-back turn must NOT log any events! {evs(page)}'

    # ---------- 5. Undo button during active turn removes last staged event cleanly ----------
    page.click('[data-act=endTurn]'); page.wait_for_timeout(250)   # back to Reds Turn 2
    assert M1(page)['live']['active'] == 'h' and M1(page)['live']['turnH'] == 2
    add_rr(page, 'h', 'Leader skill')   # mistake! rrH 4 -> 5
    assert M1(page)['live']['rrH'] == 5
    page.locator('.lvtools [data-act=lvUndo]').click(); page.wait_for_timeout(250)
    assert M1(page)['live']['rrH'] == 4 and len(M1(page)['live'].get('turnBuf', [])) == 0

    # ---------- 6. Mobile 390px: Undo button visible in lv-mquick and works cleanly ----------
    page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(220)
    mob_undo = page.locator('#app .lv[data-side="h"] .lv-mquick [data-act=lvUndo]')
    assert mob_undo.is_visible() and not mob_undo.is_disabled()
    page.locator('#app .lv[data-side="h"] [data-act=rrUse]').click(); page.wait_for_timeout(180)
    assert M1(page)['live']['rrH'] == 3
    page.screenshot(path=OUT + '/live66-mobile-390.png')
    mob_undo.click(); page.wait_for_timeout(250)
    assert M1(page)['live']['rrH'] == 4

    # Verify net-zero RR misclick (+1 then Use) logs ZERO events on End turn
    add_rr(page, 'h', 'Other') if False else None
    page.locator('#app .lv[data-side="h"] [data-act=rrAdd]').click(); page.wait_for_timeout(120)
    fill(page, {'why': 'Leader skill', 'sure': True}); submit(page)
    page.locator('#app .lv[data-side="h"] [data-act=rrUse]').click(); page.wait_for_timeout(180)
    before_zero = len(evs(page))
    page.locator('#app .lv[data-side="h"] [data-act=endTurn]').click(); page.wait_for_timeout(250)
    assert len(evs(page)) == before_zero, f'Net-zero RR turn should commit 0 events, got {evs(page)[before_zero:]}'

    assert not errors, errors
    print('ERRORS', errors)
    print('run67 OK: wake lock lifecycle, staged events, resource rollback and desktop/mobile Undo verified!')
    b.close()
