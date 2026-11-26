// Run: npm test   (plain node, no framework)
import assert from 'node:assert';
import { wordStarts, lyricAt, validateLyrics } from './lyrics.js';

const line = { start: 10, end: 14, words: [{ t: 'a' }, { t: 'b' }, { t: 'c', start: 11 }, { t: 'd' }] };
assert.deepEqual(wordStarts(line), [10, 11, 11, 13]);

const lines = [{ ...line }, { start: 20, end: 22, words: [{ t: 'x' }, { t: 'y' }] }];
assert.deepEqual(lyricAt(lines, 0), { cur: -1, sung: 0, next: 0 });    // intro: nothing sung yet
assert.deepEqual(lyricAt(lines, 10), { cur: 0, sung: 1, next: 1 });    // first word starts exactly on time
assert.deepEqual(lyricAt(lines, 11.5), { cur: 0, sung: 3, next: 1 });
assert.deepEqual(lyricAt(lines, 14), { cur: -1, sung: 0, next: 1 });   // line over: no stale text
assert.deepEqual(lyricAt(lines, 17), { cur: -1, sung: 0, next: 1 });   // instrumental break
assert.deepEqual(lyricAt(lines, 21), { cur: 1, sung: 2, next: -1 });
assert.deepEqual(lyricAt(lines, 30), { cur: -1, sung: 0, next: -1 });  // outro
assert.deepEqual(lyricAt([], 5), { cur: -1, sung: 0, next: -1 });

assert.deepEqual(validateLyrics({ lines: [{ start: 1, end: 2, jp: '夜', en: 'night', words: [{ t: '夜', reading: 'よる', romaji: 'yoru', meaning: 'night', start: 1.2 }] }] }), []);
assert.ok(validateLyrics({ lines: [] }).length);
assert.ok(validateLyrics({ lines: [{ start: 2, end: 1, jp: 'a', en: '', words: [] }] })[0].includes('start < end'));
assert.deepEqual(validateLyrics({ lines: [{ start: 1, end: 2, jp: 'a', en: '', words: [{ t: '夜' }] }] }), []);   // details can be filled in later
assert.ok(validateLyrics({ lines: [{ start: 1, end: 2, jp: 'a', en: '', words: [{ t: '夜', reading: 5 }] }] }).some((e) => e.includes('must be text')));
console.log('ok');
