/* Calendar files (.ics) for the league's matches. Shared by the site (the "Download the file" button)
   and by the Cloudflare Worker in worker/index.js (the calendar feeds at /calendar/league.ics and /calendar/<team id>.ics,
   which phones and Google Calendar can subscribe to). build.py inlines this file into the page with the word "export" taken out.
   Matches only have a date, so every game is an all-day event. */
export function icsCalendar(o) {
  // o.name: calendar name · o.matches: [{id, home, away, date (YYYY-MM-DD), status, hs, as, round, kind, roundLabel}]
  // o.teamName(id) -> the team's name · o.base: the site address, e.g. https://tapiolabowl.org · o.now: a Date (for DTSTAMP)
  const tx = v => String(v == null ? '' : v).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const enc = new TextEncoder();
  const fold = line => {   // lines longer than 75 bytes continue on the next line after a space
    const out = []; let cur = '', len = 0;
    for (const ch of line) {
      const n = enc.encode(ch).length;
      if (len + n > (out.length ? 74 : 75)) { out.push(cur); cur = ch; len = n } else { cur += ch; len += n }
    }
    out.push(cur); return out.join('\r\n ');
  };
  const day = s => s.replace(/-/g, '');
  const next = s => { const [y, m, d] = s.split('-').map(Number); const t = new Date(Date.UTC(y, m - 1, d + 1)); return t.toISOString().slice(0, 10).replace(/-/g, '') };
  const now = (o.now || new Date()).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const host = String(o.base || '').replace(/^https?:\/\//, '').replace(/\/.*$/, '') || 'tapiolabowl.org';
  const label = m => (m.kind || 'league') === 'league' ? (m.round ? 'Round ' + m.round : 'League game') : m.kind === 'playoff' ? 'Playoff' + (m.roundLabel ? ' · ' + m.roundLabel : '') : 'Friendly';
  const L = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tapiola Blood Bowl//League site//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'X-WR-CALNAME:' + tx(o.name), 'REFRESH-INTERVAL;VALUE=DURATION:PT6H', 'X-PUBLISHED-TTL:PT6H',
  ];
  for (const m of o.matches) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(m.date || '')) continue;
    const h = o.teamName(m.home), a = o.teamName(m.away), played = m.status === 'played';
    const url = (o.base || '') + '/#match-' + m.id;
    const loc = String(m.venue || '').trim(), tm = String(m.time || '').trim();
    const desc = [label(m) + ' · ' + o.name, [tm, loc].filter(Boolean).join(' · '), url].filter(Boolean).join('\n');
    L.push('BEGIN:VEVENT', 'UID:match-' + m.id + '@' + host, 'DTSTAMP:' + now,
      'DTSTART;VALUE=DATE:' + day(m.date), 'DTEND;VALUE=DATE:' + next(m.date),
      'SUMMARY:' + tx('Blood Bowl: ' + (played ? `${h} ${Number(m.hs) || 0}–${Number(m.as) || 0} ${a}` : `${h} v ${a}`)),
      'DESCRIPTION:' + tx(desc), ...(loc ? ['LOCATION:' + tx(loc)] : []), 'URL:' + url, 'TRANSP:TRANSPARENT', 'END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.map(fold).join('\r\n') + '\r\n';
}
