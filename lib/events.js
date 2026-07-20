const ical = require('node-ical');
const moment = require('moment-timezone');

const HORIZON_DAYS = 14;

// node-ical + rrule quirk: recurrence dates come back with the event's local
// clock time stamped as UTC, so shift by the event timezone's offset.
function occurrenceStart(event, date) {
  const tzid = event.rrule.origOptions.tzid;
  if (tzid) {
    const zone = tzid === 'Etc/UTC' ? 'UTC' : tzid;
    const offset = moment.tz.zone(zone).utcOffset(date);
    return moment(date).add(offset, 'minutes').toDate();
  }
  const d = new Date(date);
  d.setHours(d.getHours() - d.getTimezoneOffset() / 60);
  return d;
}

async function fetchUpcoming(icsUrl) {
  const now = new Date();
  const data = await ical.async.fromURL(icsUrl);
  const horizon = new Date(now.getTime() + HORIZON_DAYS * 86400000);
  const results = [];

  for (const item of Object.values(data)) {
    if (item.type !== 'VEVENT') continue;
    const durationMs =
      ((item.end && item.end.getTime()) || item.start.getTime()) - item.start.getTime();

    // Past events are dropped right here and are never published.
    const pushIfUpcoming = (start, end, src) => {
      if (end < now || start > horizon) return;
      results.push({
        title: src.summary || '(busy)',
        start: start.toISOString(),
        end: end.toISOString(),
        location: src.location || null,
        allDay: src.datetype === 'date',
      });
    };

    if (item.rrule) {
      // Start the window one duration early so in-progress occurrences count.
      const windowStart = new Date(now.getTime() - durationMs);
      for (const date of item.rrule.between(windowStart, horizon, true)) {
        const key = date.toISOString().substring(0, 10);
        if (item.exdate && item.exdate[key]) continue;
        const override = item.recurrences && item.recurrences[key];
        if (override) {
          pushIfUpcoming(override.start, override.end || override.start, override);
        } else {
          const start = occurrenceStart(item, date);
          pushIfUpcoming(start, new Date(start.getTime() + durationMs), item);
        }
      }
    } else {
      pushIfUpcoming(item.start, item.end || item.start, item);
    }
  }

  results.sort((a, b) => new Date(a.start) - new Date(b.start));
  return results;
}

module.exports = { fetchUpcoming, HORIZON_DAYS };
