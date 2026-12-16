/* The Cloudflare Worker behind tapiolabowl.org. Almost everything is the static site in site/ (served before this code runs).
   This adds calendar feeds that phones and Google Calendar can subscribe to, so new and moved fixtures show up by themselves:
     /calendar/league.ics          every match of the current season
     /calendar/<team id>.ics       one team's matches
   The match list is read from Firestore's public REST API (the league's data can be read by anyone, see firebase/firestore.rules). */
import { icsCalendar } from '../src/ics.js';

const PROJECT = 'tapiola-blood-bowl';   // the Firebase project, as in firebase/fb-config.js
const FS = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/`;
const MATCH_FIELDS = ['home', 'away', 'date', 'time', 'venue', 'status', 'hs', 'as', 'round', 'kind', 'roundLabel', 'archived'];

function val(v) {   // a Firestore REST value as plain JavaScript
  if (!v) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('mapValue' in v) { const o = {}; for (const [k, x] of Object.entries(v.mapValue.fields || {})) o[k] = val(x); return o }
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(val);
  if ('timestampValue' in v) return v.timestampValue;
  return null;
}
const doc = d => { const o = { id: d.name.split('/').pop() }; for (const [k, x] of Object.entries(d.fields || {})) o[k] = val(x); return o };

async function list(col, fields) {
  const out = []; let token = '';
  for (let i = 0; i < 20; i++) {
    const u = new URL(FS + col);
    u.searchParams.set('pageSize', '300');
    for (const f of fields) u.searchParams.append('mask.fieldPaths', f);
    if (token) u.searchParams.set('pageToken', token);
    const r = await fetch(u);
    if (!r.ok) throw new Error(`Firestore ${col}: ${r.status}`);
    const j = await r.json();
    for (const d of j.documents || []) out.push(doc(d));
    token = j.nextPageToken;
    if (!token) return out;
  }
  // Never publish a truncated subscription. Clients may drop absent games.
  throw new Error('Incomplete Firestore calendar collection');
}

export async function calendar(url) {   // the calendar for a /calendar/… address, or null when there's no such calendar
  const m = url.pathname.match(/^\/calendar\/([A-Za-z0-9_-]{1,60})\.ics$/);
  if (!m) return null;
  const [lr, teams, matches] = await Promise.all([fetch(FS + 'league/main?mask.fieldPaths=name'), list('teams', ['name']), list('matches', MATCH_FIELDS)]);
  if (!lr.ok && lr.status !== 404) throw new Error('Cannot read league settings');
  const league = lr.ok ? doc(await lr.json()) : {};
  const name = league.name || 'Tapiola Blood Bowl', names = new Map(teams.map(t => [t.id, t.name || 'Team']));
  const team = m[1] === 'league' ? null : m[1];
  if (team && !names.has(team)) return { status: 404, body: 'There is no such team.' };
  const ms = matches.filter(x => !x.archived && x.kind !== 'lists' && x.home && x.away && (!team || x.home === team || x.away === team))
    .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')) || String(a.time || '').localeCompare(String(b.time || '')) || String(a.id || '').localeCompare(String(b.id || '')));
  return {
    status: 200, file: (team ? names.get(team) : name).replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'matches',
    body: icsCalendar({ name: team ? `${names.get(team)} · ${name}` : name, matches: ms, teamName: id => names.get(id) || 'Deleted team', base: url.origin }),
  };
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/calendar/')) return env.ASSETS.fetch(request);
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, HEAD' } });
    }
    const cache = caches.default, key = new Request(url.origin + url.pathname);
    const error = (status, message) => new Response(request.method === 'HEAD' ? null : message, { status });
    let res = await cache.match(key);
    if (!res) {
      let c;
      try { c = await calendar(url) } catch (e) { return error(502, 'The calendar is unavailable. Try again later.') }
      if (!c) return error(404, 'Not found');
      if (c.status !== 200) return error(c.status, c.body);
      const ascii = c.file.replace(/[^\x20-\x7e]/g, '').replace(/["\\]/g, '').trim() || 'matches';
      res = new Response(c.body, { headers: {
        'content-type': 'text/calendar; charset=utf-8', 'cache-control': 'public, max-age=900',
        'content-disposition': `inline; filename="${ascii}.ics"; filename*=UTF-8''${encodeURIComponent(c.file)}.ics`,
        'access-control-allow-origin': '*' } });
      ctx.waitUntil(cache.put(key, res.clone()));
    }
    return request.method === 'HEAD' ? new Response(null, { status: res.status, headers: res.headers }) : res;
  },
};
