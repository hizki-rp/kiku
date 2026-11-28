// Run: npm test   (plain node, no framework)
import assert from 'node:assert';
import { KANA_SETS, KANJI, VOCAB, PHRASES, CONVERSATIONS, romaji, toKata, toHira, options, sentence } from './n5.js';

// kana tables
const cells = (set) => KANA_SETS[set].flat().filter(Boolean);
assert.equal(cells('Basic').length, 46);
assert.equal(cells('Dakuten').length, 25);
assert.equal(cells('Combos').length, 33);
assert.equal(toKata('きゃ'), 'キャ');
assert.equal(toKata('ん'), 'ン');
assert.equal(toHira('コーヒー'), 'こーひー');

// romaji
assert.equal(romaji('がっこう'), 'gakkou');
assert.equal(romaji('まっちゃ'), 'matcha');
assert.equal(romaji('しゃしん'), 'shashin');
assert.equal(romaji('コーヒー'), 'koohii');
assert.equal(romaji('ちいさい'), 'chiisai');

// content is complete: every reading converts fully to romaji (a leftover kana means a typo in the data)
const kanaLeft = /[぀-ヿ]/;
for (const k of KANJI) {
  assert.ok(k.k && k.meaning && k.on && k.kun && k.ex.t && k.ex.meaning, `kanji ${k.k} has every field`);
  assert.ok(!kanaLeft.test(k.ex.romaji), `kanji ${k.k}: ${k.ex.reading} → ${k.ex.romaji}`);
}
assert.equal(new Set(KANJI.map((k) => k.k)).size, KANJI.length, 'no duplicate kanji');
for (const v of VOCAB) assert.ok(v.meaning && !kanaLeft.test(v.romaji), `vocab ${v.t}: ${v.romaji}`);
for (const p of PHRASES) assert.ok(p.jp && p.reading && p.en, `phrase ${p.jp}`);
const s1 = sentence('I am Mia.', ['私|わたし|I', 'は||topic', 'ミア||Mia', '、', 'です||is']);
assert.equal(s1.words[1].romaji, 'wa');   // particle は reads "wa"
assert.equal(s1.jp, '私はミア、です');
assert.ok(s1.words[3].punct && !s1.words[3].meaning);   // punctuation shows as text, not a word to tap
for (const cv of CONVERSATIONS) {   // every reply leads to a real step, every path ends, takeaways are complete
  const steps = Object.values(cv.steps);
  assert.ok(cv.steps[cv.start] && steps.filter((s) => !s.replies.length).length >= 1, cv.id);
  for (const s of steps) for (const r of s.replies) assert.ok(cv.steps[r.next] && r.jp && r.reading && r.en, `${cv.id}: ${r.jp} → ${r.next}`);
  for (const t of cv.takeaways) assert.ok(t.meaning && t.line_jp && !kanaLeft.test(t.romaji), `${cv.id}: ${t.t}`);
}

// options: right answer once, no duplicates, wrong ones from the pool
const pool = [{ a: 'x' }, { a: 'y' }, { a: 'y' }, { a: 'z' }, { a: 'w' }, { a: 'v' }];
for (let i = 0; i < 50; i++) {
  const o = options(pool, pool[0], (p) => p.a);
  assert.equal(o.length, 4);
  assert.equal(new Set(o).size, 4);
  assert.equal(o.filter((x) => x === 'x').length, 1);
}
assert.deepEqual(options([{ a: 'x' }], { a: 'x' }, (p) => p.a), ['x']);   // tiny pool: no padding
console.log('ok');
