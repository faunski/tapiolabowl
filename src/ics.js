/* Calendar files (.ics) for the league's matches. Shared by the site (the "Download the file" button)
   and by the Cloudflare Worker in worker/index.js (the calendar feeds at /calendar/league.ics and /calendar/<team id>.ics,
   which phones and Google Calendar can subscribe to). build.py inlines this file into the page with the word "export" taken out.
   Matches with a kick-off time (HH:MM) become 2-hour events in Europe/Helsinki; matches with only a date are all-day events. */
export function icsCalendar(o) {
  // o.name: calendar name · o.matches: [{id, home, away, date (YYYY-MM-DD), time (HH:MM), venue, status, hs, as, round, kind, roundLabel}]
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
  const pad = n => String(n).padStart(2, '0');
  const day = s => s.replace(/-/g, '');
  const next = s => { const [y, m, d] = s.split('-').map(Number); const t = new Date(Date.UTC(y, m - 1, d + 1)); return t.toISOString().slice(0, 10).replace(/-/g, '') };
  const parseTm = s => {
    const m = String(s || '').trim().match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return null;
    const hh = Number(m[1]), mm = Number(m[2]);
    return hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59 ? [hh, mm] : null;
  };
  const dtLocal = (dateStr, hh, mm, addMin = 0) => {
    const [y, mo, d] = dateStr.split('-').map(Number);
    const t = new Date(Date.UTC(y, mo - 1, d, hh, mm + addMin, 0));
    return `${t.getUTCFullYear()}${pad(t.getUTCMonth() + 1)}${pad(t.getUTCDate())}T${pad(t.getUTCHours())}${pad(t.getUTCMinutes())}00`;
  };
  const now = (o.now || new Date()).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const host = String(o.base || '').replace(/^https?:\/\//, '').replace(/\/.*$/, '') || 'tapiolabowl.org';
  const label = m => (m.kind || 'league') === 'league' ? (m.round ? 'Round ' + m.round : 'League game') : m.kind === 'playoff' ? 'Playoff' + (m.roundLabel ? ' · ' + m.roundLabel : '') : 'Friendly';
  const valid = (o.matches || []).filter(m => /^\d{4}-\d{2}-\d{2}$/.test(m.date || ''));
  const hasTimed = valid.some(m => parseTm(m.time));
  const L = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tapiola Blood Bowl//League site//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'X-WR-CALNAME:' + tx(o.name), 'X-WR-TIMEZONE:Europe/Helsinki', 'REFRESH-INTERVAL;VALUE=DURATION:PT6H', 'X-PUBLISHED-TTL:PT6H',
  ];
  if (hasTimed) {
    L.push(
      'BEGIN:VTIMEZONE', 'TZID:Europe/Helsinki',
      'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0300', 'TZNAME:EEST', 'DTSTART:19700329T030000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT',
      'BEGIN:STANDARD', 'TZOFFSETFROM:+0300', 'TZOFFSETTO:+0200', 'TZNAME:EET', 'DTSTART:19701025T040000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD',
      'END:VTIMEZONE'
    );
  }
  for (const m of valid) {
    const h = o.teamName(m.home), a = o.teamName(m.away), played = m.status === 'played';
    const url = (o.base || '') + '/#match-' + m.id;
    const loc = String(m.venue || '').trim(), tmRaw = String(m.time || '').trim(), tm = parseTm(tmRaw);
    const desc = [label(m) + ' · ' + o.name, [tm ? `${pad(tm[0])}:${pad(tm[1])}` : tmRaw, loc].filter(Boolean).join(' · '), url].filter(Boolean).join('\n');
    const dtLines = tm
      ? [`DTSTART;TZID=Europe/Helsinki:${dtLocal(m.date, tm[0], tm[1], 0)}`, `DTEND;TZID=Europe/Helsinki:${dtLocal(m.date, tm[0], tm[1], 120)}`]
      : ['DTSTART;VALUE=DATE:' + day(m.date), 'DTEND;VALUE=DATE:' + next(m.date)];
    L.push('BEGIN:VEVENT', 'UID:match-' + m.id + '@' + host, 'DTSTAMP:' + now,
      ...dtLines,
      'SUMMARY:' + tx('Blood Bowl: ' + (played ? `${h} ${Number(m.hs) || 0}–${Number(m.as) || 0} ${a}` : `${h} v ${a}`)),
      'DESCRIPTION:' + tx(desc), ...(loc ? ['LOCATION:' + tx(loc)] : []), 'URL:' + url, tm ? 'TRANSP:OPAQUE' : 'TRANSP:TRANSPARENT', 'END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.map(fold).join('\r\n') + '\r\n';
}
