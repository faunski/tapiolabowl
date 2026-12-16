/* Calendar files (.ics) for the league's matches. Shared by the site (the "Download the file" button)
   and by the Cloudflare Worker in worker/index.js (the calendar feeds at /calendar/league.ics and /calendar/<team id>.ics,
   which phones and Google Calendar can subscribe to). build.py inlines this file into the page with the word "export" taken out.
   Kickoffs are Helsinki wall times, even on a phone in another time zone. */
export function validMatchDate(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date.startsWith('0000')) return false;
  const day = new Date(date + 'T00:00:00Z');
  return Number.isFinite(+day) && day.toISOString().slice(0, 10) === date;
}

const helsinkiClock = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Helsinki', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
});
export function kickoffMs(date, time) {
  const match = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(String(time || '').trim());
  if (!match || !validMatchDate(date)) return null;
  const local = date + ' ' + match[1].padStart(2, '0') + ':' + match[2];
  const wall = Date.parse(local.replace(' ', 'T') + ':00Z');
  // Check both Finnish offsets. Use the first occurrence of a repeated hour
  // in autumn. Neither matches a skipped spring hour.
  for (const hours of [3, 2]) {
    const ms = wall - hours * 3600000;
    if (helsinkiClock.format(ms) === local) return ms;
  }
  return null;
}

const calendarStamp = ms => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
const matchDurationMs = 2 * 60 * 60 * 1000;
export function calendarSlot(m) {
  if (!validMatchDate(m.date)) return null;
  const start = kickoffMs(m.date, m.time);
  if (start != null) return { start: calendarStamp(start), end: calendarStamp(start + matchDurationMs), timed: true };
  const day = Date.parse(m.date + 'T00:00:00Z');
  return { start: m.date.replace(/-/g, ''), end: calendarStamp(day + 86400000).slice(0, 8), timed: false };
}

export function icsCalendar(o) {
  // o.name: calendar name · o.matches: [{id, home, away, date (YYYY-MM-DD), time (HH:MM), venue, status, hs, as, round, kind, roundLabel}]
  // o.teamName(id) -> the team's name · o.base: the site address, e.g. https://tapiolabowl.org · o.now: a Date (for DTSTAMP)
  const tx = v => String(v == null ? '' : v).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r\n?|\n/g, '\\n');
  const enc = new TextEncoder();
  const fold = line => {   // lines longer than 75 bytes continue on the next line after a space
    const out = []; let cur = '', len = 0;
    for (const ch of line) {
      const n = enc.encode(ch).length;
      if (len + n > (out.length ? 74 : 75)) { out.push(cur); cur = ch; len = n } else { cur += ch; len += n }
    }
    out.push(cur); return out.join('\r\n ');
  };
  const now = calendarStamp(o.now || new Date());
  const host = String(o.base || '').replace(/^https?:\/\//, '').replace(/\/.*$/, '') || 'tapiolabowl.org';
  const label = m => (m.kind || 'league') === 'league' ? (m.round ? 'Round ' + m.round : 'League game') : m.kind === 'playoff' ? 'Playoff' + (m.roundLabel ? ' · ' + m.roundLabel : '') : 'Friendly';
  const L = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tapiola Blood Bowl//League site//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'X-WR-CALNAME:' + tx(o.name), 'X-WR-TIMEZONE:Europe/Helsinki', 'REFRESH-INTERVAL;VALUE=DURATION:PT6H', 'X-PUBLISHED-TTL:PT6H',
  ];
  for (const m of (o.matches || [])) {
    const slot = calendarSlot(m);
    if (!slot) continue;
    const type = slot.timed ? ':' : ';VALUE=DATE:';
    const h = o.teamName(m.home), a = o.teamName(m.away), played = m.status === 'played';
    const id = encodeURIComponent(m.id);
    const url = (o.base || '') + '/#match-' + id;
    const loc = String(m.venue || '').trim(), tm = String(m.time || '').trim();
    const desc = [label(m) + ' · ' + o.name, [tm, loc].filter(Boolean).join(' · '), url].filter(Boolean).join('\n');
    L.push('BEGIN:VEVENT', 'UID:match-' + id + '@' + host, 'DTSTAMP:' + now,
      'DTSTART' + type + slot.start, 'DTEND' + type + slot.end,
      'SUMMARY:' + tx('Blood Bowl: ' + (played ? `${h} ${Number(m.hs) || 0}–${Number(m.as) || 0} ${a}` : `${h} v ${a}`)),
      'DESCRIPTION:' + tx(desc), ...(loc ? ['LOCATION:' + tx(loc)] : []), 'URL:' + url, slot.timed ? 'TRANSP:OPAQUE' : 'TRANSP:TRANSPARENT', 'END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.map(fold).join('\r\n') + '\r\n';
}
