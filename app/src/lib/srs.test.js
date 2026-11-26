// Run: npm test   (plain node, no framework)
import assert from 'node:assert';
import { review, isDue, dueIn } from './srs.js';

const T = 1_000_000;
const fresh = { due_at: 0 };
assert.ok(isDue(fresh, T));

// good, good, good: 1 day → 3 days → 8 days (3 × 2.5), learned once the gap reaches a week
let w = { ...fresh, ...review(fresh, 'good', T) };
assert.equal(w.interval_days, 1); assert.equal(w.due_at, T + 86400); assert.equal(w.known, false);
w = { ...w, ...review(w, 'good', T) };
assert.equal(w.interval_days, 3);
w = { ...w, ...review(w, 'good', T) };
assert.equal(w.interval_days, 8); assert.equal(w.known, true); assert.equal(w.reps, 3);
assert.ok(!isDue(w, T + 7 * 86400) && isDue(w, T + 8 * 86400));

// again: back in a minute, streak and "learned" reset, ease drops but never below 1.3
const lapsed = { ...w, ...review(w, 'again', T) };
assert.deepEqual([lapsed.interval_days, lapsed.reps, lapsed.lapses, lapsed.known, lapsed.due_at], [0, 0, 1, false, T + 60]);
assert.ok(Math.abs(lapsed.ease - 2.3) < 1e-9);
let hard = { ease: 1.35 };
for (let i = 0; i < 5; i++) hard = { ...hard, ...review(hard, 'again', T) };
assert.equal(hard.ease, 1.3);

// easy: a first easy answer jumps to 4 days and raises ease (capped at 3)
const e = review(fresh, 'easy', T);
assert.equal(e.interval_days, 4); assert.ok(Math.abs(e.ease - 2.65) < 1e-9);
assert.equal(review({ reps: 3, interval_days: 10, ease: 3 }, 'easy', T).ease, 3);

assert.equal(dueIn({ due_at: 0 }, T), 'now');
assert.equal(dueIn({ due_at: T + 90 }, T), 'in 2 min');
assert.equal(dueIn({ due_at: T + 3 * 86400 }, T), 'in 3 d');
console.log('ok');
