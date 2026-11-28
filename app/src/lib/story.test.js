// Run: npm test   (plain node, no framework). The story chapters and the practice test.
import assert from 'node:assert';
import { CHAPTERS, nextChapter, unlocked, lineFor } from './story.js';
import { makeTest, score, PASS } from './mock.js';

const kanaLeft = /[぀-ヿ]/;
const seen = new Map();
CHAPTERS.forEach((ch, i) => {
  assert.equal(ch.n, i + 1, `${ch.id}: chapters are numbered in order`);
  assert.ok(ch.title && ch.en && ch.grammar.point && ch.grammar.explain, `${ch.id}: title and grammar`);
  assert.ok(ch.lines.length >= 5 && ch.words.length >= 4, `${ch.id}: has a story and new words`);
  for (const l of ch.lines) {
    assert.ok(l.jp && l.en, `${ch.id}: ${l.jp}`);
    for (const w of l.words) assert.ok(w.punct || (w.meaning && !kanaLeft.test(w.romaji)), `${ch.id}: ${w.t} → ${w.romaji}`);
  }
  for (const w of ch.words) {
    assert.ok(w.t && w.meaning && !kanaLeft.test(w.romaji), `${ch.id} word ${w.t} → ${w.romaji}`);
    assert.ok(!seen.has(w.t), `${w.t} is new in both ${seen.get(w.t)} and ${ch.id}`);
    seen.set(w.t, ch.id);
  }
  assert.ok(ch.questions.length >= 2 && ch.questions.every((q) => q.length === 4 && new Set(q.slice(1)).size === 3), `${ch.id}: question + right + 2 different wrong`);
  const sc = ch.scene, steps = Object.values(sc.steps);   // every reply leads to a real step, and the scene ends
  assert.ok(sc.id === `${ch.id}-scene` && sc.steps[sc.start] && steps.some((s) => !s.replies.length), sc.id);
  for (const s of steps) for (const r of s.replies) assert.ok(sc.steps[r.next] && r.jp && r.reading && r.en, `${sc.id}: ${r.jp} → ${r.next}`);
});
assert.equal(CHAPTERS.length, 20);
assert.equal(new Set(CHAPTERS.map((c) => c.scene.id)).size, 20);

// chapters unlock in order; the next one is the first not finished
assert.equal(nextChapter([]), 0);
assert.equal(nextChapter(['ch1', 'ch2']), 2);
assert.equal(nextChapter(CHAPTERS.map((c) => c.id)), -1);
assert.ok(unlocked(0, []) && !unlocked(1, []) && unlocked(1, ['ch1']));
assert.equal(lineFor(CHAPTERS[0], { t: '雨' }).en, "It's raining outside.");

// practice test: JLPT parts, one right answer among unique choices, scored out of 180
for (let n = 0; n < 30; n++) {
  const qs = makeTest();
  assert.equal(qs.length, 14);
  assert.equal(qs.filter((q) => q.part === 'listening').length, 3);
  for (const q of qs) {
    assert.ok(q.choices.includes(q.right) && new Set(q.choices).size === q.choices.length && q.choices.length >= 3, `${q.section}: ${q.jp || q.say}`);
    assert.ok(q.jp || q.say, q.section);
  }
  const all = Object.fromEntries(qs.map((q, i) => [i, q.right]));
  assert.deepEqual(score(qs, all), { knowledge: 120, listening: 60, total: 180, pass: true });
  assert.deepEqual(score(qs, {}), { knowledge: 0, listening: 0, total: 0, pass: false });
  // listening alone can't pass: the knowledge part has its own minimum
  const listenOnly = Object.fromEntries(qs.map((q, i) => [i, q.part === 'listening' ? q.right : null]));
  assert.equal(score(qs, listenOnly).pass, false);
}
assert.equal(PASS.total, 80);
console.log('ok');
