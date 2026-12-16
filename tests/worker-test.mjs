// Checks worker/index.js (the calendar feeds) against a fake Firestore REST API. Run: node tests/worker-test.mjs
import { calendarSlot } from '../src/ics.js';
import worker, { calendar } from '../worker/index.js';
const errors = [];
const ok = (c, msg) => { if (!c) errors.push(msg) };
const S = v => ({ stringValue: v }), I = v => ({ integerValue: String(v) });
const docs = {
  teams: [['t1', { name: S('Vikings') }], ['t2', { name: S('Gobbos, the; Great') }], ['t3', { name: S('Reds') }]],
  matches: [
    ['m1', { home: S('t1'), away: S('t2'), date: S('2026-12-01'), status: S('played'), hs: I(3), as: I(1), round: I(1), kind: S('league') }],
    ['m2', { home: S('t2'), away: S('t3'), date: S('2026-12-31'), status: S('scheduled'), round: I(2), kind: S('league') }],
    ['m3', { home: S('t3'), away: S('t1'), date: S('2027-01-10'), status: S('scheduled'), kind: S('playoff'), roundLabel: S('Final') }],
    ['m4', { home: S('t1'), away: S('t3'), date: S('2026-06-01'), status: S('played'), hs: I(0), as: I(0), archived: S('Season 0') }],
    ['m5', { home: S('t1'), away: S('t3'), status: S('scheduled') }],   // no date: left out
    ['m6', { home: S('l1'), away: S('l2'), date: S('2026-12-20'), status: S('scheduled'), kind: S('lists') }],   // a team-list friendly: left out
  ],
};
const calls = [];
const slot = (date, time) => calendarSlot({date, time});
ok(slot('2026-02-29') === null && slot('2026-13-01') === null, 'invalid dates skipped');
ok(slot('2028-02-29').end === '20280301', 'leap day is all day');
ok(slot('2026-12-22', '18:30').start === '20261222T163000Z', 'winter kickoff');
ok(slot('2026-07-12', '18:30').start === '20260712T153000Z', 'summer kickoff');
ok(slot('2026-03-29', '03:30').timed === false, 'skipped Finnish hour has no invented kickoff');
ok(slot('2026-10-25', '03:30').start === '20261025T003000Z', 'first occurrence in autumn');
ok(slot('2027-01-01', '01:15').start === '20261231T231500Z', 'kickoff crosses UTC year boundary');
ok(slot('2026-12-31', '23:45').end === '20261231T234500Z', 'two-hour game crosses local midnight');
ok(!slot('2026-12-31', '25:65').timed, 'invalid historical time falls back to all-day');
globalThis.fetch = async u => {
  u = String(u); calls.push(u);
  const base = 'https://firestore.googleapis.com/v1/projects/tapiola-blood-bowl/databases/(default)/documents/';
  if (!u.startsWith(base)) return new Response('no', { status: 500 });
  const path = u.slice(base.length).split('?')[0];
  if (path === 'league/main') return Response.json({ name: base + 'league/main', fields: { name: S('Tapiola Blood Bowl') } });
  const L = docs[path]; if (!L) return new Response('{}', { status: 404 });
  const q = new URL(u).searchParams, size = +q.get('pageSize'), start = +(q.get('pageToken') || 0);
  ok(q.getAll('mask.fieldPaths').length > 0, 'asks only for the fields it needs');
  const page = L.slice(start, start + 2);   // small pages, to check it follows nextPageToken
  return Response.json({ documents: page.map(([id, f]) => ({ name: base + path + '/' + id, fields: f })), ...(start + 2 < L.length ? { nextPageToken: String(start + 2) } : {}) });
};
const unfold = s => s.replace(/\r\n /g, '');
const lg = await calendar(new URL('https://tapiolabowl.org/calendar/league.ics'));
ok(lg.status === 200, 'league calendar made');
const t = unfold(lg.body); if (process.env.SHOW) console.log(t);
ok(lg.body.split('\r\n').every(l => new TextEncoder().encode(l).length <= 75), 'lines folded at 75 bytes');
ok(lg.body.endsWith('END:VCALENDAR\r\n') && lg.body.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0'), 'calendar wrapper');
ok((t.match(/BEGIN:VEVENT/g) || []).length === 3, 'three dated current-season matches: ' + (t.match(/BEGIN:VEVENT/g) || []).length);
ok(t.includes('X-WR-CALNAME:Tapiola Blood Bowl'), 'calendar name');
ok(t.includes('SUMMARY:Blood Bowl: Vikings 3–1 Gobbos\\, the\\; Great'), 'played: result, with , and ; escaped');
ok(t.includes('SUMMARY:Blood Bowl: Gobbos\\, the\\; Great v Reds'), 'upcoming: names');
ok(t.includes('DTSTART;VALUE=DATE:20261231') && t.includes('DTEND;VALUE=DATE:20270101'), 'all-day event over the new year');
ok(t.includes('UID:match-m2@tapiolabowl.org'), 'stable UID');
ok(t.includes('DESCRIPTION:Playoff · Final · Tapiola Blood Bowl\\nhttps://tapiolabowl.org/#match-m3'), 'description with the link');
ok(!t.includes('m4') && !t.includes('m5'), 'archived and undated matches left out');
const one = await calendar(new URL('https://tapiolabowl.org/calendar/t2.ics'));
ok(one.status === 200 && (unfold(one.body).match(/BEGIN:VEVENT/g) || []).length === 2 && !one.body.includes('match-m3'), 'team calendar: only its matches');
ok(unfold(one.body).includes('X-WR-CALNAME:Gobbos\\, the\\; Great · Tapiola Blood Bowl'), 'team calendar name');
ok((await calendar(new URL('https://tapiolabowl.org/calendar/nope.ics'))).status === 404, 'unknown team: 404');
ok((await calendar(new URL('https://tapiolabowl.org/calendar/../x.ics'))) === null, 'odd addresses: not a calendar');
docs.matches.push(['timed', {home:S('t1'), away:S('t2'), date:S('2026-07-12'), time:S('18:30'), venue:S('Espoo, Table 2\rHall')}]);
const timed = unfold((await calendar(new URL('https://tapiolabowl.org/calendar/t1.ics'))).body);
ok(timed.includes('DTSTART:20260712T153000Z\r\nDTEND:20260712T173000Z'), 'subscription carries actual kickoff and duration');
ok(timed.includes('LOCATION:Espoo\\, Table 2\\nHall'), 'venue escaped, including standalone CR');
ok(calls.some(url=>url.includes('/matches?') && new URL(url).searchParams.getAll('mask.fieldPaths').includes('time')), 'Worker fetches kickoff');
docs.matches.pop();
// the fetch handler: calendars from the worker, everything else from the static files
const store = new Map();
globalThis.caches = { default: { match: async k => store.get(k.url)?.clone(), put: async (k, r) => { store.set(k.url, r) } } };
const env = { ASSETS: { fetch: async r => new Response('asset ' + new URL(r.url).pathname) } }, waits = [], ctx = { waitUntil: p => waits.push(p) };
const r1 = await worker.fetch(new Request('https://tapiolabowl.org/calendar/t1.ics'), env, ctx); await Promise.all(waits);
ok(r1.status === 200 && r1.headers.get('content-type').startsWith('text/calendar') && /Vikings\.ics/.test(r1.headers.get('content-disposition')), 'served as a calendar file');
const n = calls.length, r2 = await worker.fetch(new Request('https://tapiolabowl.org/calendar/t1.ics?x=1'), env, ctx);
ok(r2.status === 200 && calls.length === n, 'second request comes from the cache');
const rHead = await worker.fetch(new Request('https://tapiolabowl.org/calendar/t1.ics', { method: 'HEAD' }), env, ctx);
ok(rHead.status === 200 && await rHead.text() === '', 'HEAD returns 200 with empty body');
const rPost = await worker.fetch(new Request('https://tapiolabowl.org/calendar/t1.ics', { method: 'POST' }), env, ctx);
ok(rPost.status === 405 && rPost.headers.get('allow') === 'GET, HEAD', 'POST returns 405 with Allow header');
docs.teams.push(['t4', { name: S('Örkki Äijät') }]);
const rUtf = await worker.fetch(new Request('https://tapiolabowl.org/calendar/t4.ics'), env, ctx);
ok(rUtf.status === 200 && /filename="[^"]+\.ics"; filename\*=UTF-8''/.test(rUtf.headers.get('content-disposition') || ''), 'UTF-8 team name emits RFC 5987 Content-Disposition');
docs.matches.push(['m7', { home: S('t1'), away: S('t4'), date: S('2026-12-18'), time: S('23:30'), venue: S('OMG Espoo'), status: S('scheduled'), round: I(3), kind: S('league') }]);
const lgTimed = await calendar(new URL('https://tapiolabowl.org/calendar/league.ics'));
const tt = unfold(lgTimed.body);
ok(lgTimed.body.split('\r\n').every(l => new TextEncoder().encode(l).length <= 75), 'timed calendar lines folded at 75 bytes');
ok(tt.includes('DTSTART:20261218T213000Z') && tt.includes('DTEND:20261218T233000Z'), '2-hour timed event converts Helsinki winter kickoff to UTC');
ok(tt.includes('LOCATION:OMG Espoo') && tt.includes('TRANSP:OPAQUE'), 'timed event includes LOCATION and TRANSP:OPAQUE');
docs.matches.pop();
ok(await (await worker.fetch(new Request('https://tapiolabowl.org/index.html'), env, ctx)).text() === 'asset /index.html', 'other addresses go to the site files');
ok((await worker.fetch(new Request('https://tapiolabowl.org/calendar/x/y'), env, ctx)).status === 404, 'not a calendar: 404');
const head = path => worker.fetch(new Request('https://tapiolabowl.org/calendar/' + path, { method: 'HEAD' }), env, ctx);
const missing = await head('x/y');
ok(missing.status === 404 && missing.body === null, 'HEAD on missing path is empty');
// Partial outage: league/main returning 503 must NOT cache a degraded calendar (502 instead), whereas 404 falls back to default name
const origFetch = globalThis.fetch;
globalThis.fetch = async u => String(u).includes('league/main') ? new Response('busy', { status: 503 }) : origFetch(u);
store.clear();
ok((await worker.fetch(new Request('https://tapiolabowl.org/calendar/league.ics'), env, ctx)).status === 502 && store.size === 0, 'league/main 503 returns 502 and is not cached');
globalThis.fetch = async u => String(u).includes('league/main') ? new Response('{}', { status: 404 }) : origFetch(u);
ok((await worker.fetch(new Request('https://tapiolabowl.org/calendar/league.ics'), env, ctx)).status === 200, 'league/main 404 falls back to default name');
globalThis.fetch = async () => Response.json({documents: [], nextPageToken: 'more'});
store.clear();
const incomplete = await head('league.ics');
ok(incomplete.status === 502 && incomplete.body === null && !store.size, 'never cache a partial feed');
globalThis.fetch = async () => new Response('down', { status: 503 });
store.clear();
ok((await worker.fetch(new Request('https://tapiolabowl.org/calendar/league.ics'), env, ctx)).status === 502, 'Firestore down: a clear error');
console.log('ERRORS', JSON.stringify(errors));
if (errors.length) process.exitCode = 1;
