// The JLPT N5 journey: what "done" means, the 7 milestones, today's mission, pace and gentle streaks.
// Pure functions over My words (server SRS) and the progress record. Every rule lives here and only here.
import { CONVERSATIONS, KANA_SETS, KANJI, PHRASES, toKata } from './n5.js';
import { CHAPTERS } from './story.js';

export const RULES = {
  learnedAfter: 2,    // a kana or kanji is learned once answered right this many times in a row (it stays learned)
  masteredDays: 7,    // a saved word is mastered when its next review is a week or more away (or it's marked learned)
  wordTarget: 100,    // core words to master on the way to N5
  testTarget: 120,    // best practice-test score out of 180: the real pass mark is 80, so 120 leaves a safe margin
};
const HIRA = Object.values(KANA_SETS).flat(2).filter(Boolean).map((k) => k.h);
const KATA = HIRA.map(toKata);
export const PLAN_MINUTES = { 3: { newWords: 2, reviews: 5 }, 10: { newWords: 5, reviews: 10 }, 20: { newWords: 8, reviews: 15 } };

// ---- dates: local calendar days as 'YYYY-MM-DD' ----
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const addDays = (key, n) => new Date(Date.parse(`${key}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const weekOf = (key) => addDays(key, -((new Date(`${key}T00:00:00Z`).getUTCDay() + 6) % 7));   // the Monday of that week
const daysBetween = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);

// ---- the progress record (synced to the server per account) ----
export const emptyProgress = () => ({ v: 1, learned: {}, stories: [], convos: [], phrases: [], songs: [], days: {}, plan: null, celebrated: [], test: 0 });
const union = (a = [], b = []) => [...new Set([...a, ...b])];
// Two devices can both have made progress. Progress only grows, so keep the most of everything.
export function mergeProgress(a, b) {
  const learned = { ...a.learned };
  for (const [k, n] of Object.entries(b.learned || {})) learned[k] = Math.max(learned[k] || 0, n);
  const days = { ...a.days };
  for (const [k, d] of Object.entries(b.days || {})) {
    const x = days[k] || {};
    days[k] = Object.fromEntries(union(Object.keys(x), Object.keys(d)).map((f) => [f, Math.max(x[f] || 0, d[f] || 0)]));
  }
  const plan = [a.plan, b.plan].filter(Boolean).sort((x, y) => (y.updated || 0) - (x.updated || 0))[0] || null;
  return { v: 1, learned, days, plan, stories: union(a.stories, b.stories), convos: union(a.convos, b.convos),
    phrases: union(a.phrases, b.phrases), songs: union(a.songs, b.songs), celebrated: union(a.celebrated, b.celebrated), test: Math.max(a.test || 0, b.test || 0) };
}
// A quiz answer: count right answers in a row; once learned it stays learned (a slip never takes progress away).
export function answered(p, key, right) {
  const n = p.learned[key] || 0;
  if (n >= RULES.learnedAfter) return p;
  return { ...p, learned: { ...p.learned, [key]: right ? n + 1 : 0 } };
}
export const bump = (p, today, field, by = 1) => ({ ...p, days: { ...p.days, [today]: { ...p.days[today], [field]: (p.days[today]?.[field] || 0) + by } } });
export const addDone = (p, list, id) => (p[list].includes(id) ? p : { ...p, [list]: [...p[list], id] });
const activeDay = (d) => !!d && ['reviews', 'newWords', 'immersion', 'speaking', 'answers'].some((f) => d[f] > 0);

// ---- the finish line: 8 parts of N5 ----
const mastered = (w) => !!w.known || (w.interval_days || 0) >= RULES.masteredDays;
export function checklist(p, words = [], songIds = []) {
  const learned = (k) => (p.learned[k] || 0) >= RULES.learnedAfter;
  const masteredWords = new Set(words.filter(mastered).map((w) => w.word));
  const items = [
    ['hiragana', 'Hiragana', HIRA.filter(learned).length, HIRA.length, 'Each letter right twice in a row in a quiz'],
    ['katakana', 'Katakana', KATA.filter(learned).length, KATA.length, 'Each letter right twice in a row in a quiz'],
    ['kanji', 'N5 kanji', KANJI.filter((k) => learned(k.k) || masteredWords.has(k.ex.t)).length, KANJI.length, 'Right twice in a row in a quiz, or its example word mastered'],
    ['words', 'Core words', Math.min(RULES.wordTarget, masteredWords.size), RULES.wordTarget, 'Saved words reviewed until the next review is a week away'],
    ['stories', 'Story chapters', CHAPTERS.filter((s) => p.stories.includes(s.id)).length, CHAPTERS.length, 'Every question in the chapter answered right'],
    ['convos', 'Conversations', CONVERSATIONS.filter((c) => p.convos.includes(c.id)).length, CONVERSATIONS.length, 'Played through to the end'],
    ['phrases', 'Speaking phrases', PHRASES.filter((_, i) => p.phrases.includes(i)).length, PHRASES.length, 'Recorded yourself saying it'],
    ['songs', 'Songs', songIds.filter((id) => p.songs.includes(id)).length, Math.max(1, songIds.length), 'Listened to the end, or sung in a booth'],
    ['test', 'Practice test', Math.min(RULES.testTarget, p.test || 0), RULES.testTarget, 'Best practice-test score (out of 180; the real N5 pass mark is 80)'],
  ].map(([id, label, current, target, rule]) => ({ id, label, current, target, rule, done: current >= target }));
  const pct = Math.floor((items.reduce((s, i) => s + Math.min(1, i.current / i.target), 0) / items.length) * 100);
  return { items, pct, by: Object.fromEntries(items.map((i) => [i.id, i])) };
}

// ---- 7 milestones on the way ----
export function milestones(c, savedCount) {
  const { by } = c;
  const part = (label, current, target) => ({ label, current: Math.min(current, target), target });
  return [
    { id: 'kana', title: 'Kana Starter', badge: 'あ', can: 'Read menus, signs and lyrics without romaji.',
      parts: [part('hiragana', by.hiragana.current, by.hiragana.target), part('katakana', by.katakana.current, by.katakana.target)] },
    { id: 'words25', title: 'First 25 Words', badge: '語', can: 'Recognise greetings, food, time and station words.',
      parts: [part('words saved', savedCount, 25)] },
    { id: 'kanji20', title: 'Kanji Foundations', badge: '日', can: 'Spot days of the week, prices, exits and shop signs.',
      parts: [part('kanji learned', by.kanji.current, 20)] },
    { id: 'explorer', title: 'Story & Song Explorer', badge: '歌', can: 'Follow short N5 stories and sing along to a song.',
      parts: [part('story chapters', by.stories.current, 2), part('song', by.songs.current, 1)] },
    { id: 'talk', title: 'Conversation Ready', badge: '話', can: 'Order ramen, pay at a konbini and ask the way.',
      parts: [part('conversations', by.convos.current, by.convos.target), part('phrases', by.phrases.current, 10)] },
    { id: 'words100', title: '100-Word Core', badge: '百', can: 'Understand everyday N5 listening and reading.',
      parts: [part('words mastered', by.words.current, by.words.target)] },
    { id: 'n5', title: 'N5 Complete', badge: '灯', can: 'Handle JLPT N5 reading, listening, speaking and songs.',
      parts: [part('parts of N5', c.items.filter((i) => i.done).length, c.items.length)] },
  ].map((m) => ({ ...m, done: m.parts.every((x) => x.current >= x.target), ratio: m.parts.reduce((s, x) => s + x.current / x.target, 0) / m.parts.length }));
}
// Rough days to a word milestone at the plan's pace (mastering a word takes about 12 days of reviews). null when unknown.
export function daysTo(m, plan) {
  const rate = PLAN_MINUTES[plan?.minutes || 10].newWords;
  const left = m.parts[0].target - m.parts[0].current;
  if (m.done || !['words25', 'words100'].includes(m.id)) return null;
  return Math.ceil(left / rate) + (m.id === 'words100' ? 12 : 0);
}

// ---- plan, pace and today's mission ----
export function pace(plan, pct, today) {
  if (!plan?.days) return { status: 'free', text: 'No deadline: go at your own pace.' };
  const elapsed = daysBetween(plan.start, today) + 1;
  const expected = Math.min(100, Math.round((elapsed / plan.days) * 100));
  const left = Math.max(0, plan.days - elapsed);
  if (pct >= expected + 5) return { status: 'ahead', text: `Ahead of plan: ${pct}% done with ${left} days to go.` };
  if (pct >= expected - 10) return { status: 'on-track', text: `On track: ${pct}% done with ${left} days to go.` };
  return { status: 'catch-up', text: `A little behind your ${plan.days}-day plan. That's fine: keep the short sessions going, or give yourself more time.` };
}
export function mission(p, plan, dueCount, today) {
  const d = p.days[today] || {};
  const m = PLAN_MINUTES[plan?.minutes || 10];
  const reviewGoal = Math.min(m.reviews, (d.reviews || 0) + dueCount);   // only what's actually due today
  return [
    { id: 'review', title: reviewGoal ? `Review ${reviewGoal} word${reviewGoal === 1 ? '' : 's'}` : 'No reviews due today', href: '/words', done: (d.reviews || 0) >= reviewGoal },
    { id: 'new', title: `Save ${m.newWords} new words from a song or story`, href: '/songbook', done: (d.newWords || 0) >= m.newWords },
    { id: 'immersion', title: 'One story chapter, song or conversation', href: '/reading', done: (d.immersion || 0) >= 1 },
    { id: 'speaking', title: 'Say one phrase out loud', href: '/speaking', done: (d.speaking || 0) >= 1 },
  ];
}

// ---- gentle streak ----
// Days in a row with any practice. One missed day a week is a free rest day; every 3rd active day earns a freeze
// (2 at most) that covers another missed day. If the streak does break, it simply restarts: nothing else is lost.
export function streak(days, today) {
  const active = new Set(Object.keys(days).filter((k) => activeDay(days[k])));
  const first = [...active].sort()[0];
  let count = 0, freezes = 0, total = 0, restWeek = null;
  for (let d = first; d && d <= today; d = addDays(d, 1)) {
    if (active.has(d)) { count++; total++; if (total % 3 === 0) freezes = Math.min(2, freezes + 1); continue; }
    if (d === today) break;   // today isn't over yet
    if (restWeek !== weekOf(d)) { restWeek = weekOf(d); continue; }
    if (freezes) { freezes--; continue; }
    count = 0;
  }
  return { days: count, freezes, practisedToday: active.has(today) };
}
export function week(days, today) {
  let words = 0, reviews = 0, active = 0;
  for (let i = 0; i < 7; i++) {
    const d = days[addDays(today, -i)];
    words += d?.newWords || 0; reviews += d?.reviews || 0; if (activeDay(d)) active++;
  }
  return { words, reviews, active };
}
