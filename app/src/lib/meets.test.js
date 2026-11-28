// Run: npm test   (plain node, no framework). Weekly booth times across time zones.
import assert from 'node:assert';
import { WEEK, icsFor, meetLabel, nextMeet, parseClock, reminderTime, toMeets } from './meets.js';

const now = new Date(2026, 10, 27, 12, 0);   // Friday 27 Nov 2026, noon local
for (const [day, h, m] of [[5, 20, 0], [0, 0, 0], [6, 23, 59], [1, 7, 30], [5, 12, 30]]) {
  const meets = toMeets(day, h, m, now);
  assert.ok(Number.isInteger(meets) && meets >= 0 && meets < WEEK, `${day} ${h}:${m} → ${meets}`);
  const d = nextMeet(meets, now);   // back in local time: the same weekday and clock the owner picked
  assert.deepEqual([d.getDay(), d.getHours(), d.getMinutes()], [day, h, m]);
  assert.ok(d - now > -3600000 && d - now < WEEK * 60000, 'the next session is within a week');
}
assert.match(meetLabel(toMeets(5, 20, 0, now), now), /^Every Friday 20:00 · today$/);
assert.match(meetLabel(toMeets(6, 9, 0, now), now), /^Every Saturday 09:00 · tomorrow$/);
assert.match(meetLabel(toMeets(5, 12, 30, now), now), /starts in 30 min$/);
assert.match(meetLabel(toMeets(5, 11, 30, now), now), /on now$/);           // began half an hour ago
assert.match(meetLabel(toMeets(5, 10, 0, now), now), /in 7 days$/);         // over: next week
assert.deepEqual(reminderTime(toMeets(5, 20, 0, now), now), { weekday: 6, hour: 19, minute: 50 });   // expo weekday 6 = Friday
assert.deepEqual(reminderTime(toMeets(0, 0, 5, now), now), { weekday: 7, hour: 23, minute: 55 });   // crosses into Saturday
assert.deepEqual(parseClock('20:00'), [20, 0]);
assert.deepEqual(parseClock(' 8.30 '), [8, 30]);
assert.equal(parseClock('24:00'), null);
assert.equal(parseClock('8pm'), null);
const ics = icsFor({ id: 'ab12cd34', name: 'N5, karaoke; Fridays', meets: toMeets(5, 20, 0, now) }, 'https://x.test/knock/ab12cd34', now);
assert.match(ics, /RRULE:FREQ=WEEKLY/);
assert.match(ics, /SUMMARY:N5\\, karaoke\\; Fridays/);
assert.match(ics, /DTSTART:\d{8}T\d{6}Z/);
console.log('ok');
