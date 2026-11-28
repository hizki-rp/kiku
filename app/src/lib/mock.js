// A short practice test in the JLPT N5 format: vocabulary (kanji reading, writing), grammar, reading and listening.
// Scored like the real exam: language knowledge + reading out of 120, listening out of 60, 180 in all. No React here.
import { KANJI, options, shuffle } from './n5.js';

// Real N5 pass marks: 80 of 180 overall, and at least 38 (knowledge + reading) and 19 (listening).
export const PASS = { total: 80, knowledge: 38, listening: 19 };

// [sentence with （　）, right, wrong, wrong, wrong]. Only one answer fits each blank.
const GRAMMAR = [
  ['これ（　）わたしの ほんです。', 'は', 'を', 'に', 'で'],
  ['あさごはんに パン（　）たべました。', 'を', 'が', 'に', 'へ'],
  ['まいにち ７じ（　）おきます。', 'に', 'を', 'が', 'の'],
  ['こうえん（　）こどもが たくさん います。', 'に', 'を', 'で', 'へ'],
  ['きのうは とても（　）。', 'さむかったです', 'さむいでした', 'さむいかったです', 'さむくでした'],
  ['この へやは（　）です。', 'しずか', 'しずかな', 'しずかに', 'しずかの'],
  ['ここは（　）こうえんですね。', 'きれいな', 'きれい', 'きれいに', 'きれいの'],
  ['わたしは にほんの うた（　）すきです。', 'が', 'を', 'に', 'で'],
  ['つめたい みずが（　）たいです。', 'のみ', 'のむ', 'のんで', 'のま'],
  ['ちょっと（　）ください。', 'まって', 'まち', 'まつ', 'まった'],
  ['いま、ギターを（　）います。', 'ひいて', 'ひく', 'ひき', 'ひいた'],
  ['ここで しゃしんを とって（　）いいですか。', 'も', 'は', 'が', 'を'],
  ['あたまが いたいです（　）、きょうは やすみます。', 'から', 'まで', 'より', 'の'],
  ['りんごより みかんの（　）が すきです。', 'ほう', 'もの', 'こと', 'ところ'],
  ['うたう（　）に、みずを のみます。', 'まえ', 'あと', 'ほう', 'より'],
];
// Short passages with one question each (question in Japanese, with an English gloss).
const READING = [
  ['わたしは まいあさ ６じに おきます。あさごはんを たべてから、えきまで あるきます。そして、でんしゃで かいしゃへ いきます。',
    'この 人は なにで かいしゃへ いきますか。', 'How does this person get to work?', 'でんしゃ', 'バス', 'じてんしゃ', 'あるいて'],
  ['きょうは ともだちの たんじょうびです。わたしは ケーキを かいました。ともだちは あまい ものが すきですが、くだものは あまり すきじゃ ありません。',
    'ともだちが あまり すきじゃない ものは どれですか。', 'What does the friend not like much?', 'くだもの', 'ケーキ', 'あまい もの', 'チョコレート'],
  ['としょかんは あさ ９じから ゆうがた ５じまで あいて います。げつようびは やすみです。どようびと にちようびも あいて います。',
    'としょかんが やすみの 日は いつですか。', 'When is the library closed?', 'げつようび', 'にちようび', 'どようび', 'かようび'],
];
// Quick response: hear a line, pick the natural reply (the real exam plays the replies too; here they're shown).
const LISTENING = [
  ['はじめまして。', 'はじめまして。よろしく おねがいします。', 'いただきます。', 'おやすみなさい。'],
  ['おなまえは なんですか。', 'ミアです。', 'にほんです。', 'げんきです。'],
  ['これは いくらですか。', '５００えんです。', 'わたしのです。', 'えきの まえです。'],
  ['いま なんじですか。', '３じです。', 'にちようびです。', '３にんです。'],
  ['ごはん、もう たべましたか。', 'いいえ、まだです。', 'はい、たべません。', 'いいえ、たべました。'],
  ['いって きます。', 'いって らっしゃい。', 'おかえりなさい。', 'いただきます。'],
  ['どうぞ、すわって ください。', 'ありがとうございます。', 'どういたしまして。', 'いらっしゃいませ。'],
];

// part: 'knowledge' (vocabulary, grammar, reading) or 'listening'. Each question: { part, section, ask, jp?, gloss?, say?, right, choices }
export function makeTest() {
  const kanji = shuffle(KANJI).slice(0, 5);
  const ex = KANJI.map((k) => k.ex);
  const vocab = (section, ask) => ({ part: 'knowledge', section, ask });
  return [
    ...kanji.slice(0, 3).map((k) => ({ ...vocab('文字・語彙 · Vocabulary', 'How is this word read?'), jp: k.ex.t, right: k.ex.reading, choices: options(ex, k.ex, (e) => e.reading) })),
    // homophones would make two answers right, so words read the same way never appear as wrong answers
    ...kanji.slice(3).map((k) => ({ ...vocab('文字・語彙 · Vocabulary', 'Which is the right way to write this word?'), jp: k.ex.reading, right: k.ex.t,
      choices: options(ex.filter((e) => e === k.ex || e.reading !== k.ex.reading), k.ex, (e) => e.t) })),
    ...shuffle(GRAMMAR).slice(0, 4).map(([jp, right, ...wrong]) => ({ part: 'knowledge', section: '文法 · Grammar', ask: 'Which word fits in （　）?', jp, right, choices: shuffle([right, ...wrong]) })),
    ...shuffle(READING).slice(0, 2).map(([passage, q, gloss, right, ...wrong]) => ({ part: 'knowledge', section: '読解 · Reading', ask: passage, jp: q, gloss, right, choices: shuffle([right, ...wrong]) })),
    ...shuffle(LISTENING).slice(0, 3).map(([line, right, ...wrong]) => ({ part: 'listening', section: '聴解 · Listening', ask: 'Listen, then pick the best reply.', say: line, right, choices: shuffle([right, ...wrong]) })),
  ];
}

// answers: { [question index]: chosen answer }. Unanswered questions count as wrong.
export function score(qs, answers) {
  const part = (p, max) => {
    const idx = qs.map((q, i) => (q.part === p ? i : -1)).filter((i) => i >= 0);
    return Math.round((idx.filter((i) => answers[i] === qs[i].right).length / Math.max(1, idx.length)) * max);
  };
  const knowledge = part('knowledge', 120), listening = part('listening', 60), total = knowledge + listening;
  return { knowledge, listening, total, pass: total >= PASS.total && knowledge >= PASS.knowledge && listening >= PASS.listening };
}
