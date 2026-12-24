// A daily reminder as a calendar event: the phone's own calendar does the reminding, so no server is needed.
const two = n => String(n).padStart(2, '0');
const stamp = d => `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}T${two(d.getHours())}${two(d.getMinutes())}00`;
const RULE = 'RRULE:FREQ=DAILY';

/** Start and end of the first reminder: today if "HH:MM" is still ahead, otherwise tomorrow. */
export function first(time, now = new Date()) {
  const [h, m] = time.split(':').map(Number), start = new Date(now);
  start.setHours(h, m, 0, 0);
  if (start <= now) { start.setDate(start.getDate() + 1); start.setHours(h, m, 0, 0); }
  const end = new Date(start); end.setMinutes(m + 5);
  return [stamp(start), stamp(end)];
}
/** Times carry no zone on purpose: 9:00 stays 9:00 when the person travels. */
export function ics(time, title, url, now = new Date()) {
  const [start, end] = first(time, now), text = title.replace(/[\\;,]/g, '\\$&');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tamyr//EN', 'BEGIN:VEVENT', `UID:daily-${start}@tamyr`, `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART:${start}`, `DTEND:${end}`, RULE, `SUMMARY:${text}`, `URL:${url}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0M', `DESCRIPTION:${text}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}
export function google(time, title, url, now = new Date()) {
  return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: title, details: url, dates: first(time, now).join('/'), recur: RULE });
}
