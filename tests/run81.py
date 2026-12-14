"""Scheduling, result preservation and competing edits on the production bundle.
Use the local Firebase double. No test data leaves the browser.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'tests' / 'out'
OUT.mkdir(exist_ok=True)
FAKE = (ROOT / 'tests/fakefb.js').read_text('utf8')
CONFIG = 'window.FIREBASE_CONFIG={apiKey:"test"};window.LEAGUE_OWNER_EMAIL="boss@example.com";'
USER = dict(uid='owner', email='boss@example.com', emailVerified=True)
MATCH = dict(home='red', away='blue', date='2026-12-22', status='scheduled', kind='league', round=1)
PLAYER = dict(status='active', num=1, ma=6, st=3, ag=3, pa=4, av=9, cost=50, pos='Lineman')
SEED = {
    'members/owner': dict(name='Boss', owner=True),
    'league/main': dict(name='Tapiola', started=True),
    'teams/red': dict(name='Reds', ownerId='owner', raceKey='human', fans=1, ledgerSince=dict(mids=['past'])),
    'teams/blue': dict(name='Blues', raceKey='orc', fans=1),
    'teams/green': dict(name='Greens & Friends', raceKey='orc', fans=1),
    'players/r': dict(PLAYER, teamId='red', name='Red One'),
    'players/b': dict(PLAYER, teamId='blue', name='Blue One'),
    'players/j': dict(PLAYER, teamId='blue', num=2, name='Blue Two', journeyman=True,
                      jmMatch='draw', posKey='Orc Lineman', skills='Loner (4+)'),
    'ledger/start': dict(teamId='blue', amount=35, at=1, note='Opening treasury', date='2026-12-01'),
    'matches/m': MATCH,
    'matches/pre': dict(MATCH, phase='pre', pre={'startedAt': 1}),
    'matches/live': dict(MATCH, phase='live', live=dict(on=True, half=1, active='h', turnH=1,
                                                       turnA=0, hs=0, hcas=0, acas=0, startedAt=1)),
    'matches/post': dict(MATCH, phase='post', live={'on': False}, pre=dict(plH=['r'], plA=['b'])),
    'matches/other': dict(MATCH, away='green', time='19:30', round=2),
    'matches/old': dict(MATCH, away='green', time='18:00', archived='Season 1'),
    'matches/past': dict(MATCH, status='played', hs=1, **{'as': 0}, winH=30, winA=20,
                         stats={'r': {'td': 1}, 'former': {'cp': 2}},
                         injuries=[dict(pid='r', kind='bh'), dict(pid='r', kind='si', note='second'),
                                   dict(pid='former', kind='li-ma')]),
    'matches/draw': dict(MATCH, phase='post', live={'on': False}, kind='friendly',
                         pre=dict(plH=['r'], plA=['b', 'j']), postState=dict(keepJ=['j']), postRolls={'winD3': {'v': '1'}}),
    'matches/manual': dict(MATCH, status='played', hs=2, **{'as': 1}, stats={'r': {'td': 2}}),
    'matches/manual/events/first': dict(t='td', team='h', pid='r', at=1),
}

class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=str(ROOT / 'site')))
url = f'http://127.0.0.1:{server.server_port}/'
threading.Thread(target=server.serve_forever, daemon=True).start()

def route(r):
    u = r.request.url
    if '/firebasejs/' in u or u.endswith('/fb-config.js'):
        r.fulfill(status=200, content_type='application/javascript', body=CONFIG if u.endswith('/fb-config.js') else FAKE)
    elif u.startswith(url):
        r.continue_()
    else:
        r.abort()

errors = []
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'))
        ctx = browser.new_context(viewport={'width': 1280, 'height': 850}, timezone_id='America/New_York')
        ctx.route('**/*', route)
        ctx.add_init_script('localStorage.setItem("__fkUser", JSON.stringify('+json.dumps(USER)+'));'
                            'localStorage.setItem("__fkStore", JSON.stringify('+json.dumps(SEED)+'));')
        page = ctx.new_page()
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text) if 'FSCHECK' in m.text else None)
        def go(target):
            page.goto(url + '#' + target)
            page.wait_for_function('document.querySelector("#app").innerText.length > 10 && !document.querySelector("#app").innerText.includes("Loading the league")')
            page.wait_for_timeout(160)
        def act(name):
            page.locator('#app [data-act="'+name+'"]').first.click()
        def match(mid):
            return page.evaluate('id => window.__FB.store.get("matches/"+id)', mid)
        def save():
            page.click('#dsub')
            page.wait_for_selector('#dlg', state='hidden')
        def close():
            page.click('#dlg [data-close]')
        def field(name):
            return page.locator('#dlg [name="'+name+'"]')

        go('fixtures')
        act('addMatch')
        field('home').select_option('red')
        field('away').select_option('blue')
        field('date').fill('2026-12-22')
        field('time').fill('17:30')
        assert page.is_hidden('#scheduleWarning')  # exact boundary, archived match ignored
        field('time').fill('18:30')
        assert 'Greens & Friends' in page.inner_text('#scheduleWarning')
        field('venue').fill('Tapiola, table 2')
        for theme, width in [('light', 1280), ('dark', 1280), ('light', 390), ('dark', 390)]:
            page.evaluate('t => document.documentElement.dataset.theme=t', theme)
            page.set_viewport_size({'width': width, 'height': 844})
            page.wait_for_timeout(150)
            assert page.evaluate('document.querySelector("#dlg .db").scrollWidth <= document.querySelector("#dlg .db").clientWidth + 1')
            page.screenshot(path=str(OUT / f'fixture-{theme}-{width}.png'))
        page.set_viewport_size({'width': 1280, 'height': 850})
        field('kind').select_option('lists')
        assert field('time').is_disabled() and page.is_hidden('#scheduleWarning')
        field('kind').select_option('friendly')
        assert field('round').is_disabled()
        save()
        page.wait_for_function('location.hash.startsWith("#match-")')
        added_id = page.url.split('#match-')[1]
        added = match(added_id)
        assert added['time'] == '18:30' and added['venue'] == 'Tapiola, table 2'
        act('calAdd')
        assert '20261222T163000Z%2F20261222T183000Z' in page.get_attribute('#dlg .calopts a', 'href')
        close()

        go('match-m')
        act('schedMatch')
        field('time').fill('12:00')
        # A competing edit on the server has not reached our snapshot listener yet.
        page.evaluate('window.__FB.store.get("matches/m").venue="Other table"')
        page.click('#dsub')
        page.wait_for_selector('#dmsg .err')
        assert 'changed' in page.inner_text('#dmsg') and match('m')['venue'] == 'Other table'
        close()
        page.evaluate('delete window.__FB.store.get("matches/m").venue')
        act('schedMatch')
        field('time').fill('12:00')
        save()
        assert match('m')['time'] == '12:00'
        go('fixtures')
        assert page.evaluate("""() => [...document.querySelectorAll('#fxUp a.fxm')].map(a=>a.hash).indexOf('#match-m')===0""")

        go('match-past')
        act('report')
        assert field('inj_r').count() == 2
        field('winH').fill('40')
        field('notes').fill('Corrected winnings')
        save()
        past = match('past')
        assert past['injuries'] == SEED['matches/past']['injuries']
        assert past['stats']['former'] == {'cp': 2}
        assert page.evaluate("""[...window.__FB.store].filter(([k,v])=>k.startsWith('ledger/')&&v.teamId==='red'&&v.amount===10).length""") == 1
        act('editMatch')
        field('away').select_option('green')
        page.click('#dsub')
        assert 'Clear the result' in page.inner_text('#dmsg') and match('past')['away'] == 'blue'
        close()
        act('report')
        page.evaluate('window.__FB.store.delete("matches/past")')
        page.click('#dsub')
        page.wait_for_selector('#dmsg .err')
        assert 'deleted' in page.inner_text('#dmsg') and match('past') is None
        close()

        go('post-manual')
        assert page.input_value('#po-hs') == '2' and page.input_value('#po-as') == '1'
        # A roll cannot use nominations that another device just replaced.
        go('post-post')
        page.wait_for_selector('[data-act=mvpRoll][data-k=h]')
        page.evaluate('window.__FB.store.get("matches/post").postState={nomH:[]}')
        page.click('[data-act=mvpRoll][data-k=h]')
        page.wait_for_function('document.querySelector("#toast").innerText.includes("Another coach")')
        assert not match('post').get('mvpRoll')
        page.click('[data-act=mvpRoll][data-k=a]')
        page.wait_for_function('window.__FB.store.get("matches/post").mvpRoll?.a')
        assert match('post')['mvpRoll']['a']['picked'] == ['b']
        assert match('post')['postState']['nomH'] == []
        go('post-draw')
        page.wait_for_selector('[data-act=postSave]')
        # A simultaneous roster change must also cancel the result and both team writes.
        page.evaluate('window.__FB.store.get("teams/blue").fans=4')
        act('postSave')
        page.wait_for_function('document.querySelector("#toast").innerText.includes("A team changed")')
        assert not match('draw').get('post')
        assert page.evaluate('window.__FB.store.get("teams/blue").fans') == 4
        assert page.evaluate('window.__FB.store.get("teams/red").inducements') is None
        page.evaluate('window.__FB.store.get("teams/blue").fans=1')
        page.evaluate('window.__FB.store.get("players/j").num=3')
        act('postSave')
        page.wait_for_function('document.querySelector("#toast").innerText.includes("A journeyman changed")')
        assert not match('draw').get('post')
        hires = '''[...window.__FB.store].filter(([k,v])=>k.startsWith('ledger/')&&v.teamId==='blue'&&v.amount===-50).length'''
        assert page.evaluate(hires) == 0
        page.evaluate('window.__FB.store.get("players/j").num=2')
        page.evaluate("""() => {const button=document.querySelector('[data-act=postSave]');button.click();button.click()}""")
        page.wait_for_function('window.__FB.store.get("matches/draw").post?.done')
        assert set(match('draw')['stats']) == {'r', 'b', 'j'}
        assert page.evaluate(hires) == 1
        assert page.evaluate('window.__FB.store.get("players/j").journeyman') is False
        assert page.evaluate("""[...window.__FB.store].filter(([k,v])=>k.startsWith('log/')&&v.href==='#match-draw').length""") == 1
        # Two devices try to record the same fan roll. Only the first may stand.
        go('pre-pre')
        page.evaluate('Object.assign(window.__FB.store.get("matches/pre").pre,{d3H:3,d3HLock:{by:"other"}})')
        page.click('[data-act=preRoll][data-k=d3H]')
        page.wait_for_function('document.querySelector("#toast").innerText.includes("Another coach")')
        assert match('pre')['pre']['d3HLock']['by'] == 'other'
        page.click('[data-act=preRoll][data-k=d3A]')
        page.wait_for_function('window.__FB.store.get("matches/pre").pre.d3ALock')
        assert match('pre')['pre']['d3HLock']['by'] == 'other'

        # A stale turnover must leave neither an event nor a partial score.
        go('live-live')
        page.evaluate('window.__FB.store.get("matches/live").live.turnH=2')
        page.click('#app .tobtn')
        page.wait_for_timeout(200)
        events = '[...window.__FB.store.keys()].filter(k=>k.startsWith("matches/live/events/")).length'
        assert page.evaluate(events) == 0 and match('live')['live']['active'] == 'h'
        page.evaluate('window.__FB.store.get("matches/live").live.turnH=1')
        page.click('#app .tobtn')
        page.wait_for_function('window.__FB.store.get("matches/live").live.active==="a"')
        assert page.evaluate(events) == 1

        # A game starting between confirmation and deletion must survive.
        go('fixtures')
        act('clearSched')
        page.evaluate('window.__FB.store.get("matches/other").phase="pre"')
        save()
        page.wait_for_function('!window.__FB.store.has("matches/m")')
        for mid in ['pre', 'post', 'live', 'old', 'other', 'draw', 'manual']:
            assert match(mid), mid
        assert match(added_id)['kind'] == 'friendly'
        go('league')
        # Merely displaying the JSON for manual copying must leave reminders untouched.
        page.evaluate("""async () => {
            const downloads=await window.claude.use('downloads');
            window.restoreDownload=downloads.save;
            downloads.save=async()=>{throw new Error('declined')};
            Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{throw new Error('blocked')}}});
        }""")
        act('export')
        page.wait_for_selector('#dlg textarea')
        assert not page.evaluate('window.__FB.store.get("league/main").lastBackup')
        assert not page.evaluate('localStorage.getItem("tbb-backup-at")')
        close()
        page.evaluate("async () => { (await window.claude.use('downloads')).save=window.restoreDownload; }")
        with page.expect_download() as downloaded:
            act('export')
        path = downloaded.value.path()
        backup = json.loads(Path(path).read_text('utf8'))
        logs = {item['mid']: item['events'] for item in backup['matchEvents']}
        assert logs['manual'][0]['id'] == 'first' and logs['live'][0]['t'] == 'to'
        page.wait_for_function('window.__FB.store.get("league/main").lastBackup > 0')

        # On an empty instance even a malformed reference must fail before any writes.
        page.evaluate('window.__FB.store.clear()')
        act('importData')
        invalid = dict(backup, matchEvents=[{'mid': 'unknown', 'events': []}])
        field('file').set_input_files({'name': 'broken.json', 'mimeType': 'application/json',
                                      'buffer': json.dumps(invalid).encode()})
        page.click('#dsub')
        page.wait_for_selector('#dmsg .err')
        assert page.evaluate('window.__FB.store.size') == 0
        field('file').set_input_files(str(path))
        save()
        assert page.evaluate('window.__FB.store.get("matches/manual/events/first").pid') == 'r'
        assert page.evaluate(events) == 1 and match('live')['live']['active'] == 'a'
        assert not page.evaluate('window.__FB.store.has("members/owner")')
        browser.close()
finally:
    server.shutdown()
    server.server_close()
print('ERRORS', errors)
assert not errors, errors
