// Run: npm test   (plain node, no framework)
import assert from 'node:assert';
import { KANJI } from './n5.js';
import { CHAPTERS } from './story.js';
import { RULES, addDays, answered, bump, addDone, checklist, emptyProgress, mergeProgress, milestones, mission, pace, streak, week, daysTo } from './journey.js';

const T = '2026-11-26';   // a Thursday

// learned: right twice in a row; a miss before that resets the count; once learned, a slip never takes it away
let p = emptyProgress();
p = answered(p, 'あ', true); p = answered(p, 'あ', false); p = answered(p, 'あ', true);
assert.equal(p.learned['あ'], 1);
p = answered(p, 'あ', true);
assert.equal(p.learned['あ'], RULES.learnedAfter);
assert.equal(answered(p, 'あ', false), p);

// checklist: kana/kanji from quiz answers, words from the review schedule, songs only count published ones
const words = [
  { word: '駅', interval_days: 8 }, { word: '水', interval_days: 3 }, { word: '山', interval_days: 1, known: true },
  { word: KANJI[0].ex.t, interval_days: 30 },
];
p = addDone(addDone(p, 'stories', CHAPTERS[0].id), 'songs', 10);
p = addDone(p, 'songs', 999);   // a deleted song doesn't count
let c = checklist(p, words, [10, 4]);
assert.equal(c.by.hiragana.current, 1); assert.equal(c.by.hiragana.target, 104); assert.equal(c.by.katakana.target, 104);
assert.equal(c.by.words.current, 3);                      // 8 days, marked known, 30 days; not the 3-day one
assert.equal(c.by.kanji.current, 2);                      // KANJI[0] and 駅, via their mastered example words
assert.deepEqual([c.by.stories.current, c.by.stories.target, c.by.songs.current, c.by.songs.target], [1, CHAPTERS.length, 1, 2]);
assert.deepEqual([c.by.test.current, checklist({ ...p, test: 150 }, words, [10, 4]).by.test.done], [0, true]);   // best score, capped at the target
assert.ok(c.pct >= 0 && c.pct < 100 && !c.items.every((i) => i.done));

// milestones unlock from their parts; N5 Complete needs everything
let ms = milestones(c, 26);
assert.equal(ms.find((m) => m.id === 'words25').done, true);
assert.equal(ms.find((m) => m.id === 'kana').done, false);
assert.equal(ms.at(-1).done, false);
assert.equal(daysTo(ms.find((m) => m.id === 'words100'), { minutes: 10 }), Math.ceil(97 / 5) + 12);
assert.equal(daysTo(ms.find((m) => m.id === 'kana'), { minutes: 10 }), null);

// two devices: keep the most of everything
const a = bump(addDone(emptyProgress(), 'convos', 'ramen'), T, 'reviews', 3);
const b = { ...bump(addDone(emptyProgress(), 'convos', 'konbini'), T, 'reviews', 5), learned: { 'ア': 2 }, plan: { days: 60, minutes: 10, start: T, updated: 2 } };
const m = mergeProgress({ ...a, learned: { 'ア': 1, 'イ': 2 }, plan: { days: 30, minutes: 3, start: T, updated: 1 } }, b);
assert.deepEqual(m.convos.sort(), ['konbini', 'ramen']);
assert.deepEqual(m.learned, { 'ア': 2, 'イ': 2 });
assert.equal(m.days[T].reviews, 5);
assert.equal(m.plan.days, 60);   // the newer plan wins
assert.equal(mergeProgress({ ...a, test: 90 }, { ...b, test: 60 }).test, 90);   // best practice-test score wins

// pace: gentle words, never a guilt message
assert.equal(pace(null, 10, T).status, 'free');
const plan = { days: 30, minutes: 10, start: addDays(T, -14) };   // day 15 of 30 → 50% expected
assert.equal(pace(plan, 60, T).status, 'ahead');
assert.equal(pace(plan, 45, T).status, 'on-track');
const behind = pace(plan, 20, T);
assert.equal(behind.status, 'catch-up'); assert.ok(!/fail|lost|lazy/i.test(behind.text));

// today's mission: review goal is what's actually due; tasks tick off from today's counters
let day = bump(bump(emptyProgress(), T, 'reviews', 2), T, 'speaking');
let tasks = mission(day, { minutes: 10 }, 3, T);
assert.equal(tasks[0].title, 'Review 5 words'); assert.equal(tasks[0].done, false);
assert.equal(tasks[3].done, true);
day = bump(day, T, 'reviews', 3);
assert.equal(mission(day, { minutes: 10 }, 0, T)[0].done, true);
assert.equal(mission(emptyProgress(), null, 0, T)[0].title, 'No reviews due today');

// streak: one rest day a week is free, freezes (earned every 3rd active day) cover more, a break restarts but never goes negative
const on = (...keys) => Object.fromEntries(keys.map((k) => [k, { reviews: 1 }]));
assert.deepEqual(streak({}, T), { days: 0, freezes: 0, practisedToday: false });
assert.equal(streak(on(addDays(T, -2), addDays(T, -1), T), T).days, 3);
assert.equal(streak(on(addDays(T, -1)), T).days, 1);                                          // today not over yet
assert.equal(streak(on(addDays(T, -3), addDays(T, -2), T), T).days, 3);                      // Tue missed: rest day
const twoGaps = on('2026-11-16', '2026-11-17', '2026-11-18', '2026-11-20', '2026-11-22');  // Thu + Sat missed, same week
assert.equal(streak(twoGaps, '2026-11-22').days, 5);                                         // rest day + 1 earned freeze
assert.equal(streak(on('2026-11-16', '2026-11-18', '2026-11-20'), '2026-11-20').days, 1);  // 2 gaps, no freeze yet: restarts
assert.equal(streak(on(addDays(T, -1), T), T).practisedToday, true);

// weekly recap
const wk = week({ [T]: { newWords: 3, reviews: 4 }, [addDays(T, -6)]: { newWords: 1 }, [addDays(T, -7)]: { newWords: 50 } }, T);
assert.deepEqual(wk, { words: 4, reviews: 4, active: 2 });
console.log('ok');
