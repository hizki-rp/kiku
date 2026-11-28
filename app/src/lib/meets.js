// Weekly booth times ("every Friday 20:00"). Stored as minutes into the week in UTC (0 = Sunday 00:00 UTC),
// so everyone sees the time in their own time zone. No React here, so `npm test` can load it.
// shortcut: a fixed UTC slot shifts by an hour in local time when daylight saving changes; store the owner's time zone if that matters.
export const WEEK = 7 * 24 * 60;
export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const pad = (n) => String(n).padStart(2, '0');
export const clock = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

// day: 0 = Sunday … 6 = Saturday, in the owner's local time
export function toMeets(day, hour, minute, now = new Date()) {
  const d = new Date(now);
  d.setHours(hour, minute, 0, 0);
  d.setDate(d.getDate() + ((day - d.getDay() + 7) % 7));
  return d.getUTCDay() * 24 * 60 + d.getUTCHours() * 60 + d.getUTCMinutes();
}
// "20:00" or "8:30" → [hour, minute], or null
export function parseClock(s) {
  const m = /^(\d{1,2})[:.](\d{2})$/.exec(String(s).trim());
  return m && +m[1] < 24 && +m[2] < 60 ? [+m[1], +m[2]] : null;
}
// The next session's start. A session that began under an hour ago still counts (it's on now).
export function nextMeet(meets, now = new Date()) {
  let t = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - now.getUTCDay()) + meets * 60000;
  while (t < now.getTime() - 60 * 60000) t += WEEK * 60000;
  return new Date(t);
}
// "Every Friday 20:00 · in 2 days" in the viewer's time zone
export function meetLabel(meets, now = new Date()) {
  const d = nextMeet(meets, now);
  const mins = Math.round((d - now) / 60000);
  const days = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / 86400000);
  const when = mins <= 0 ? 'on now' : mins < 60 ? `starts in ${mins} min` : days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`;
  return `Every ${DAY_NAMES[d.getDay()]} ${clock(d)} · ${when}`;
}
// The phone reminder 10 minutes before, as a weekly trigger in local time (expo-notifications weekday: 1 = Sunday).
export function reminderTime(meets, now = new Date()) {
  const d = new Date(nextMeet(meets, now).getTime() - 10 * 60000);
  return { weekday: d.getDay() + 1, hour: d.getHours(), minute: d.getMinutes() };
}
// A weekly calendar event (.ics) with a 10-minute alert, for browsers, where the app can't schedule reminders.
export function icsFor(booth, url, now = new Date()) {
  const z = (d) => d.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const esc = (s) => String(s).replace(/[\\;,]/g, (ch) => `\\${ch}`).replace(/\r?\n/g, ' ');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tomoshibi//Booths//EN', 'BEGIN:VEVENT',
    `UID:booth-${booth.id}@tomoshibi`, `DTSTAMP:${z(now)}`, `DTSTART:${z(nextMeet(booth.meets, now))}`, 'DURATION:PT1H', 'RRULE:FREQ=WEEKLY',
    `SUMMARY:${esc(booth.name)} · Tomoshibi booth`, `DESCRIPTION:${esc(url)}`, `URL:${url}`,
    'BEGIN:VALARM', 'TRIGGER:-PT10M', 'ACTION:DISPLAY', 'DESCRIPTION:Your booth starts in 10 minutes', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
