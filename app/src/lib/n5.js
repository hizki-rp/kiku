// JLPT N5 course content + the small pure helpers the drills use. No React here, so `npm test` can load it in plain node.

// ---- kana ----
// Each cell is "kana/romaji"; "-" is an empty slot in the chart. Katakana is derived from hiragana (same sounds, +0x60).
const grid = (s) => s.trim().split('\n').map((row) => row.trim().split(/\s+/).map((cell) => {
  if (cell === '-') return null;
  const [h, r] = cell.split('/');
  return { h, r };
}));
export const KANA_SETS = {
  Basic: grid(`
    あ/a い/i う/u え/e お/o
    か/ka き/ki く/ku け/ke こ/ko
    さ/sa し/shi す/su せ/se そ/so
    た/ta ち/chi つ/tsu て/te と/to
    な/na に/ni ぬ/nu ね/ne の/no
    は/ha ひ/hi ふ/fu へ/he ほ/ho
    ま/ma み/mi む/mu め/me も/mo
    や/ya - ゆ/yu - よ/yo
    ら/ra り/ri る/ru れ/re ろ/ro
    わ/wa - - - を/wo
    ん/n - - - -`),
  Dakuten: grid(`
    が/ga ぎ/gi ぐ/gu げ/ge ご/go
    ざ/za じ/ji ず/zu ぜ/ze ぞ/zo
    だ/da ぢ/ji づ/zu で/de ど/do
    ば/ba び/bi ぶ/bu べ/be ぼ/bo
    ぱ/pa ぴ/pi ぷ/pu ぺ/pe ぽ/po`),
  Combos: grid(`
    きゃ/kya きゅ/kyu きょ/kyo
    しゃ/sha しゅ/shu しょ/sho
    ちゃ/cha ちゅ/chu ちょ/cho
    にゃ/nya にゅ/nyu にょ/nyo
    ひゃ/hya ひゅ/hyu ひょ/hyo
    みゃ/mya みゅ/myu みょ/myo
    りゃ/rya りゅ/ryu りょ/ryo
    ぎゃ/gya ぎゅ/gyu ぎょ/gyo
    じゃ/ja じゅ/ju じょ/jo
    びゃ/bya びゅ/byu びょ/byo
    ぴゃ/pya ぴゅ/pyu ぴょ/pyo`),
};
export const toKata = (s) => s.replace(/[ぁ-ゖ]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) + 0x60));
export const toHira = (s) => s.replace(/[ァ-ヶ]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60));

const ROMA = new Map(Object.values(KANA_SETS).flat(2).filter(Boolean).map((k) => [k.h, k.r]));
ROMA.set('ぁ', 'a').set('ぃ', 'i').set('ぅ', 'u').set('ぇ', 'e').set('ぉ', 'o');
// Hepburn-ish romaji for any hiragana/katakana: combos, small っ (double consonant), ー (long vowel).
export function romaji(kana) {
  const s = toHira(kana);
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const two = ROMA.get(s.slice(i, i + 2));
    const r = two || ROMA.get(s[i]);
    if (two) i++;
    if (r) out += r;
    else if (s[i] === 'っ') out += '\0';
    else if (s[i] === 'ー') out += out.slice(-1);
    else out += s[i];
  }
  return out.replace(/\0([a-z])/g, (_, ch) => (ch === 'c' ? 't' : ch) + ch).replace(/\0/g, '');
}

// ---- kanji ----
// kanji | meaning | on'yomi | kun'yomi | example word | its reading | its meaning
export const KANJI = `
一|one|イチ・イツ|ひと(つ)|一つ|ひとつ|one (thing)
二|two|ニ|ふた(つ)|二人|ふたり|two people
三|three|サン|みっ(つ)|三月|さんがつ|March
四|four|シ|よん・よ(っつ)|四時|よじ|four o'clock
五|five|ゴ|いつ(つ)|五日|いつか|the fifth (day)
六|six|ロク|むっ(つ)|六百|ろっぴゃく|six hundred
七|seven|シチ|なな(つ)|七時|しちじ|seven o'clock
八|eight|ハチ|やっ(つ)|八月|はちがつ|August
九|nine|キュウ・ク|ここの(つ)|九時|くじ|nine o'clock
十|ten|ジュウ|とお|十分|じゅっぷん|ten minutes
百|hundred|ヒャク|—|三百|さんびゃく|three hundred
千|thousand|セン|ち|千円|せんえん|1,000 yen
万|ten thousand|マン|—|一万円|いちまんえん|10,000 yen
円|yen, circle|エン|まる(い)|百円|ひゃくえん|100 yen
日|day, sun|ニチ・ジツ|ひ・か|日本|にほん|Japan
月|month, moon|ゲツ・ガツ|つき|月曜日|げつようび|Monday
火|fire|カ|ひ|火曜日|かようび|Tuesday
水|water|スイ|みず|水曜日|すいようび|Wednesday
木|tree|モク・ボク|き|木曜日|もくようび|Thursday
金|gold, money|キン|かね|お金|おかね|money
土|earth, soil|ド・ト|つち|土曜日|どようび|Saturday
曜|day of the week|ヨウ|—|日曜日|にちようび|Sunday
年|year|ネン|とし|今年|ことし|this year
時|time, o'clock|ジ|とき|時計|とけい|clock, watch
分|minute, part|フン・ブン|わ(かる)|分かる|わかる|to understand
半|half|ハン|なか(ば)|三時半|さんじはん|half past three
週|week|シュウ|—|毎週|まいしゅう|every week
今|now|コン|いま|今日|きょう|today
午|noon|ゴ|—|午前|ごぜん|morning, a.m.
前|before, front|ゼン|まえ|名前|なまえ|name
後|after, behind|ゴ・コウ|あと・うし(ろ)|午後|ごご|afternoon, p.m.
上|up, above|ジョウ|うえ・あ(がる)|上手|じょうず|good at
下|down, below|カ・ゲ|した・さ(がる)|地下鉄|ちかてつ|subway
左|left|サ|ひだり|左手|ひだりて|left hand
右|right|ウ・ユウ|みぎ|右手|みぎて|right hand
中|middle, inside|チュウ|なか|中国|ちゅうごく|China
外|outside|ガイ|そと|外国|がいこく|foreign country
東|east|トウ|ひがし|東口|ひがしぐち|east exit
西|west|セイ・サイ|にし|西口|にしぐち|west exit
南|south|ナン|みなみ|南口|みなみぐち|south exit
北|north|ホク|きた|北口|きたぐち|north exit
京|capital|キョウ|—|東京|とうきょう|Tokyo
人|person|ジン・ニン|ひと|日本人|にほんじん|Japanese person
子|child|シ|こ|子ども|こども|child
女|woman|ジョ|おんな|女の子|おんなのこ|girl
男|man|ダン・ナン|おとこ|男の人|おとこのひと|man
父|father|フ|ちち|お父さん|おとうさん|(someone's) father
母|mother|ボ|はは|お母さん|おかあさん|(someone's) mother
友|friend|ユウ|とも|友だち|ともだち|friend
私|I, private|シ|わたし|私|わたし|I, me
名|name|メイ・ミョウ|な|有名|ゆうめい|famous
大|big|ダイ・タイ|おお(きい)|大学|だいがく|university
小|small|ショウ|ちい(さい)・こ|小学校|しょうがっこう|elementary school
長|long, chief|チョウ|なが(い)|社長|しゃちょう|company president
高|tall, expensive|コウ|たか(い)|高校|こうこう|high school
安|cheap, peaceful|アン|やす(い)|安い|やすい|cheap
新|new|シン|あたら(しい)|新聞|しんぶん|newspaper
古|old|コ|ふる(い)|古い|ふるい|old
多|many|タ|おお(い)|多い|おおい|many, a lot
少|few, a little|ショウ|すく(ない)・すこ(し)|少し|すこし|a little
白|white|ハク|しろ|白い|しろい|white
山|mountain|サン|やま|富士山|ふじさん|Mt. Fuji
川|river|セン|かわ|小川|おがわ|stream, brook
田|rice field|デン|た|田中|たなか|Tanaka (a name)
天|heaven, sky|テン|あま|天気|てんき|weather
気|spirit, energy|キ・ケ|—|元気|げんき|healthy, lively
雨|rain|ウ|あめ|大雨|おおあめ|heavy rain
花|flower|カ|はな|花火|はなび|fireworks
空|sky, empty|クウ|そら|空港|くうこう|airport
国|country|コク|くに|国語|こくご|national language
学|study|ガク|まな(ぶ)|学生|がくせい|student
校|school|コウ|—|学校|がっこう|school
生|life, birth|セイ・ショウ|い(きる)・う(まれる)|先生|せんせい|teacher
先|ahead, previous|セン|さき|先週|せんしゅう|last week
電|electricity|デン|—|電話|でんわ|telephone
車|car, vehicle|シャ|くるま|電車|でんしゃ|train
道|road, way|ドウ|みち|道|みち|road, street
駅|station|エキ|—|駅|えき|station
店|shop|テン|みせ|店員|てんいん|shop clerk
社|company, shrine|シャ|やしろ|会社|かいしゃ|company
書|write|ショ|か(く)|辞書|じしょ|dictionary
読|read|ドク|よ(む)|読む|よむ|to read
話|talk|ワ|はな(す)・はなし|話す|はなす|to speak
聞|hear, ask|ブン|き(く)|聞く|きく|to listen, to ask
見|see|ケン|み(る)|見る|みる|to see, to watch
言|say|ゲン・ゴン|い(う)|言う|いう|to say
行|go|コウ・ギョウ|い(く)|行く|いく|to go
来|come|ライ|く(る)|来週|らいしゅう|next week
出|exit, go out|シュツ|で(る)・だ(す)|出口|でぐち|exit
入|enter|ニュウ|はい(る)・い(れる)|入口|いりぐち|entrance
休|rest|キュウ|やす(む)|休み|やすみ|holiday, break
食|eat|ショク|た(べる)|食べる|たべる|to eat
飲|drink|イン|の(む)|飲み物|のみもの|a drink
買|buy|バイ|か(う)|買い物|かいもの|shopping
会|meet|カイ|あ(う)|会う|あう|to meet
本|book, origin|ホン|もと|本|ほん|book
語|language, word|ゴ|かた(る)|英語|えいご|English (language)
何|what|カ|なに・なん|何時|なんじ|what time
毎|every|マイ|—|毎日|まいにち|every day
間|between, interval|カン・ケン|あいだ・ま|時間|じかん|time, hours
口|mouth|コウ|くち|人口|じんこう|population
手|hand|シュ|て|手紙|てがみ|letter
目|eye|モク|め|目|め|eye
耳|ear|ジ|みみ|耳|みみ|ear
足|foot, leg|ソク|あし|足|あし|foot, leg
`.trim().split('\n').map((l) => {
  const [k, meaning, on, kun, word, reading, wordMeaning] = l.split('|');
  return { k, meaning, on, kun, ex: { t: word, reading, romaji: romaji(reading), meaning: wordMeaning } };
});

// ---- vocabulary (listening) ----
export const VOCAB = `
私|わたし|I, me
友だち|ともだち|friend
先生|せんせい|teacher
学生|がくせい|student
家族|かぞく|family
水|みず|water
お茶|おちゃ|green tea
コーヒー|コーヒー|coffee
ご飯|ごはん|rice, meal
パン|パン|bread
肉|にく|meat
魚|さかな|fish
野菜|やさい|vegetables
朝|あさ|morning
昼|ひる|noon, daytime
夜|よる|night
今日|きょう|today
明日|あした|tomorrow
昨日|きのう|yesterday
毎日|まいにち|every day
今|いま|now
時間|じかん|time
駅|えき|station
電車|でんしゃ|train
学校|がっこう|school
会社|かいしゃ|company
家|いえ|house, home
部屋|へや|room
店|みせ|shop
本|ほん|book
新聞|しんぶん|newspaper
テレビ|テレビ|TV
電話|でんわ|telephone
写真|しゃしん|photo
傘|かさ|umbrella
天気|てんき|weather
雨|あめ|rain
雪|ゆき|snow
山|やま|mountain
海|うみ|sea
花|はな|flower
犬|いぬ|dog
猫|ねこ|cat
歌|うた|song
音楽|おんがく|music
食べる|たべる|to eat
飲む|のむ|to drink
見る|みる|to see, to watch
聞く|きく|to listen, to ask
話す|はなす|to speak
読む|よむ|to read
書く|かく|to write
行く|いく|to go
来る|くる|to come
帰る|かえる|to go home
起きる|おきる|to get up
寝る|ねる|to sleep
買う|かう|to buy
歌う|うたう|to sing
大きい|おおきい|big
小さい|ちいさい|small
高い|たかい|expensive, tall
安い|やすい|cheap
新しい|あたらしい|new
古い|ふるい|old
暑い|あつい|hot (weather)
寒い|さむい|cold (weather)
おいしい|おいしい|tasty
楽しい|たのしい|fun
好き|すき|liked, favourite
きれい|きれい|pretty, clean
元気|げんき|healthy, lively
静か|しずか|quiet
ありがとう|ありがとう|thank you
すみません|すみません|excuse me, sorry
`.trim().split('\n').map((l) => {
  const [t, reading, meaning] = l.split('|');
  return { t, reading, romaji: romaji(reading), meaning };
});

// ---- speaking phrases ----
export const PHRASES = `
おはようございます。|おはようございます|Good morning.
こんにちは。|こんにちは|Hello.
こんばんは。|こんばんは|Good evening.
はじめまして。|はじめまして|Nice to meet you.
私は学生です。|わたしはがくせいです|I am a student.
よろしくお願いします。|よろしくおねがいします|Nice to meet you. (Please treat me well.)
お名前は何ですか。|おなまえはなんですか|What is your name?
日本語を勉強しています。|にほんごをべんきょうしています|I am studying Japanese.
これはいくらですか。|これはいくらですか|How much is this?
駅はどこですか。|えきはどこですか|Where is the station?
今何時ですか。|いまなんじですか|What time is it now?
水をください。|みずをください|Water, please.
もう一度お願いします。|もういちどおねがいします|Once more, please.
ゆっくり話してください。|ゆっくりはなしてください|Please speak slowly.
分かりません。|わかりません|I don't understand.
いただきます。|いただきます|Thank you for the food. (before eating)
ごちそうさまでした。|ごちそうさまでした|Thank you for the meal. (after eating)
この歌が好きです。|このうたがすきです|I like this song.
いっしょに歌いましょう。|いっしょにうたいましょう|Let's sing together.
また明日。|またあした|See you tomorrow.
`.trim().split('\n').map((l) => {
  const [jp, reading, en] = l.split('|');
  return { jp, reading, en };
});

// ---- reading ----
// Sentences use the lyric line shape ({ jp, en, words }) so the lyric components render them with furigana.
// Word tokens are "text|reading|meaning"; an empty reading means the text is already kana.
const PARTICLE = { は: ['wa', 'わ'], へ: ['e', 'え'], を: ['o', 'お'] };   // particles sound different from their letters
const sentence = (en, tokens) => {
  const words = tokens.map((tok) => {
    const [t, r, meaning] = tok.split('|');
    const reading = r || t;
    return { t, reading, meaning, romaji: PARTICLE[t]?.[0] ?? romaji(reading), say: PARTICLE[t]?.[1] ?? reading };
  });
  return { jp: words.map((w) => w.t).join(''), en, words };
};
const TOPIC = 'は||topic marker: "as for…"', OBJ = 'を||object marker';
export const STORIES = [
  {
    id: 'my-day', title: '私の一日', en: 'My day',
    lines: [
      sentence('I get up at seven every morning.', ['私|わたし|I', TOPIC, '毎朝|まいあさ|every morning', '七時|しちじ|seven o\'clock', 'に||at (a time)', '起きます|おきます|get up']),
      sentence('I eat bread for breakfast.', ['朝ご飯|あさごはん|breakfast', 'に||for', 'パン||bread', OBJ, '食べます|たべます|eat']),
      sentence('At eight I go to school by train.', ['八時|はちじ|eight o\'clock', 'に||at (a time)', '電車|でんしゃ|train', 'で||by (means)', '学校|がっこう|school', 'へ||to (direction)', '行きます|いきます|go']),
      sentence('I study Japanese at school.', ['学校|がっこう|school', 'で||at (a place)', '日本語|にほんご|Japanese (language)', OBJ, '勉強します|べんきょうします|study']),
      sentence('At night I sing songs with friends.', ['夜|よる|night', TOPIC, '友だち|ともだち|friend', 'と||with', '歌|うた|song', OBJ, '歌います|うたいます|sing']),
    ],
    questions: [
      ['What time does the writer get up?', 'Seven o\'clock', 'Eight o\'clock', 'Six o\'clock'],
      ['How does the writer get to school?', 'By train', 'By bus', 'On foot'],
    ],
  },
  {
    id: 'station-shop', title: '駅の店', en: 'The shop at the station',
    lines: [
      sentence('There is a small shop in front of the station.', ['駅|えき|station', 'の||\'s, of', '前|まえ|front', 'に||at, in', '小さい|ちいさい|small', '店|みせ|shop', 'が||subject marker', 'あります||there is (things)']),
      sentence('That shop\'s coffee is cheap and tasty.', ['その||that', '店|みせ|shop', 'の||\'s, of', 'コーヒー||coffee', TOPIC, '安くて|やすくて|cheap and…', 'おいしいです||is tasty']),
      sentence('I buy coffee there every day.', ['私|わたし|I', TOPIC, '毎日|まいにち|every day', 'そこ||there', 'で||at (a place)', 'コーヒー||coffee', OBJ, '買います|かいます|buy']),
      sentence('The people at the shop are very kind.', ['店|みせ|shop', 'の||\'s, of', '人|ひと|person', TOPIC, 'とても||very', 'やさしいです||are kind']),
    ],
    questions: [
      ['Where is the shop?', 'In front of the station', 'Behind the school', 'Next to the river'],
      ['What is the coffee like?', 'Cheap and tasty', 'Expensive', 'Cold'],
    ],
  },
  {
    id: 'weekend', title: '週末', en: 'The weekend',
    lines: [
      sentence('On Saturday I went to the mountains with a friend.', ['土曜日|どようび|Saturday', 'に||on (a day)', '友だち|ともだち|friend', 'と||with', '山|やま|mountain', 'へ||to (direction)', '行きました|いきました|went']),
      sentence('The weather was good and the sky was beautiful.', ['天気|てんき|weather', 'が||subject marker', 'よくて||good and…', '空|そら|sky', 'が||subject marker', 'きれいでした||was beautiful']),
      sentence('We ate packed lunches at the top of the mountain.', ['山|やま|mountain', 'の||\'s, of', '上|うえ|top, above', 'で||at (a place)', 'お弁当|おべんとう|packed lunch', OBJ, '食べました|たべました|ate']),
      sentence('On Sunday I read a book at home.', ['日曜日|にちようび|Sunday', TOPIC, '家|いえ|home', 'で||at (a place)', '本|ほん|book', OBJ, '読みました|よみました|read (past)']),
    ],
    questions: [
      ['When did the writer go to the mountains?', 'Saturday', 'Sunday', 'Friday'],
      ['What did the writer do on Sunday?', 'Read a book at home', 'Went shopping', 'Sang karaoke'],
    ],
  },
  {
    id: 'karaoke', title: 'カラオケ', en: 'Karaoke',
    lines: [
      sentence('On Friday night I go to karaoke.', ['金曜日|きんようび|Friday', 'の||\'s, of', '夜|よる|night', 'カラオケ||karaoke', 'に||to', '行きます|いきます|go']),
      sentence('I sing a lot of Japanese songs.', ['日本|にほん|Japan', 'の||\'s, of', '歌|うた|song', OBJ, 'たくさん||a lot', '歌います|うたいます|sing']),
      sentence('I learn new words through songs.', ['歌|うた|song', 'で||through, by', '新しい|あたらしい|new', '言葉|ことば|word', OBJ, '覚えます|おぼえます|memorize']),
      sentence('Singing with friends is a lot of fun.', ['友だち|ともだち|friend', 'と||with', '歌う|うたう|sing', 'の||turns the verb into "singing"', TOPIC, 'とても||very', '楽しいです|たのしいです|is fun']),
    ],
    questions: [
      ['When does the writer go to karaoke?', 'Friday night', 'Monday morning', 'Sunday afternoon'],
      ['What does the writer learn from songs?', 'New words', 'How to cook', 'How to drive'],
    ],
  },
];

// ---- drills ----
export function shuffle(a) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}
// The right answer plus up to n-1 different wrong ones from the same pool, in random order.
export function options(pool, item, answer, n = 4) {
  const right = answer(item);
  const wrong = [...new Set(shuffle(pool).map(answer))].filter((a) => a !== right).slice(0, n - 1);
  return shuffle([right, ...wrong]);
}

// ---- conversations (speaking role-play) ----
// The learner reads the partner's line, says one of the replies out loud, then taps it to hear the model.
// step: [partner jp, its reading, its English, coaching tip, replies: [jp, reading, en, next step id]]; a step without replies ends it.
// takeaways: [word, reading, meaning, example jp, example en]
const convo = (id, title, en, partner, steps, takeaways) => ({
  id, title, en, partner, start: Object.keys(steps)[0],
  steps: Object.fromEntries(Object.entries(steps).map(([k, [jp, reading, en, tip, replies = []]]) =>
    [k, { jp, reading, en, tip, replies: replies.map(([jp, reading, en, next]) => ({ jp, reading, en, next })) }])),
  takeaways: takeaways.map(([t, reading, meaning, line_jp, line_en]) => ({ t, reading, romaji: romaji(reading), meaning, line_jp, line_en })),
});
export const CONVERSATIONS = [
  convo('ramen', 'ラーメン屋で', 'Ordering at a ramen shop', 'Ken, the chef', {
    greet: ['いらっしゃいませ！何名様ですか？', 'いらっしゃいませ！なんめいさまですか？', 'Welcome! How many people?', 'Count people with 一人 (1), 二人 (2), 三人 (3).', [
      ['一人です。', 'ひとりです。', 'Just one.', 'order'],
      ['二人です。', 'ふたりです。', 'Two of us.', 'order']]],
    order: ['どうぞ。何にしますか？', 'どうぞ。なんにしますか？', 'Here you go. What will you have?', 'Name the dish, then add をお願いします (please) or をください.', [
      ['しょうゆラーメンをお願いします。', 'しょうゆらーめんをおねがいします。', 'Soy sauce ramen, please.', 'drink'],
      ['おすすめは何ですか？', 'おすすめはなんですか？', 'What do you recommend?', 'recommend']]],
    recommend: ['みそラーメンが人気ですよ。', 'みそらーめんがにんきですよ。', 'The miso ramen is popular.', 'じゃあ means "well then": use it to decide.', [
      ['じゃあ、みそラーメンをお願いします。', 'じゃあ、みそらーめんをおねがいします。', 'Then miso ramen, please.', 'drink']]],
    drink: ['お飲み物はいかがですか？', 'おのみものはいかがですか？', 'Anything to drink?', '大丈夫です politely means "I\'m fine, no thanks".', [
      ['お水で大丈夫です。', 'おみずでだいじょうぶです。', 'Water is fine, thanks.', 'served'],
      ['ビールをください。', 'びーるをください。', 'A beer, please.', 'served']]],
    served: ['お待たせしました。どうぞ。', 'おまたせしました。どうぞ。', 'Sorry for the wait. Here you are.', 'Say いただきます before you eat.', [
      ['いただきます！', 'いただきます！', 'Thank you for the food! (before eating)', 'pay'],
      ['わあ、おいしそうです！', 'わあ、おいしそうです！', 'Wow, it looks delicious!', 'pay']]],
    pay: ['いかがでしたか？', 'いかがでしたか？', 'How was it?', 'Past tense of おいしい is おいしかった. ごちそうさまでした thanks them for the meal.', [
      ['おいしかったです。お会計をお願いします。', 'おいしかったです。おかいけいをおねがいします。', 'It was delicious. The bill, please.', 'bye'],
      ['ごちそうさまでした。', 'ごちそうさまでした。', 'Thank you for the meal.', 'bye']]],
    bye: ['ありがとうございました！また来てくださいね。', 'ありがとうございました！またきてくださいね。', 'Thank you! Please come again.'],
  }, [
    ['一人', 'ひとり', 'one person', '一人です。', 'Just one.'],
    ['お願いします', 'おねがいします', 'please (when asking for something)', 'お会計をお願いします。', 'The bill, please.'],
    ['大丈夫', 'だいじょうぶ', 'fine, all right; no thanks', 'お水で大丈夫です。', 'Water is fine, thanks.'],
  ]),
  convo('konbini', 'コンビニで', 'Paying at a convenience store', 'Sora, the clerk', {
    warm: ['お弁当、温めますか？', 'おべんとう、あたためますか？', 'Shall I heat up your bento?', 'はい、お願いします = yes please. いいえ、大丈夫です = no thanks.', [
      ['はい、お願いします。', 'はい、おねがいします。', 'Yes, please.', 'bag'],
      ['いいえ、大丈夫です。', 'いいえ、だいじょうぶです。', 'No, I\'m fine.', 'bag']]],
    bag: ['レジ袋はご利用ですか？', 'れじぶくろはごりようですか？', 'Would you like a bag?', 'You\'ll hear polite shop Japanese: you only need to understand it. Answer simply.', [
      ['袋はいりません。', 'ふくろはいりません。', 'I don\'t need a bag.', 'pay'],
      ['一枚お願いします。', 'いちまいおねがいします。', 'One bag, please.', 'pay']]],
    pay: ['六百五十円です。', 'ろっぴゃくごじゅうえんです。', 'That\'s 650 yen.', 'で marks how you pay: カードで (by card), 現金で (in cash).', [
      ['カードでお願いします。', 'かーどでおねがいします。', 'By card, please.', 'done'],
      ['現金でお願いします。', 'げんきんでおねがいします。', 'Cash, please.', 'done']]],
    done: ['ありがとうございました！', 'ありがとうございました！', 'Thank you very much!'],
  }, [
    ['温める', 'あたためる', 'to heat up, to warm', 'お弁当を温めますか？', 'Shall I heat up your bento?'],
    ['いりません', 'いりません', 'I don\'t need (it)', '袋はいりません。', 'I don\'t need a bag.'],
    ['現金', 'げんきん', 'cash', '現金でお願いします。', 'Cash, please.'],
  ]),
  convo('directions', '駅はどこ？', 'Asking the way to the station', 'Hana, a local', {
    ask: ['はい、どうしましたか？', 'はい、どうしましたか？', 'Yes? Can I help?', 'Start with すみません (excuse me).', [
      ['すみません、駅はどこですか？', 'すみません、えきはどこですか？', 'Excuse me, where is the station?', 'walk'],
      ['すみません、駅まで歩いて何分ですか？', 'すみません、えきまであるいてなんぷんですか？', 'Excuse me, how many minutes on foot to the station?', 'walk']]],
    walk: ['この道をまっすぐ行って、次の角を右です。五分ぐらいですよ。', 'このみちをまっすぐいって、つぎのかどをみぎです。ごふんぐらいですよ。', 'Go straight down this road, then right at the next corner. About five minutes.', 'Repeat the key part with ね to check you understood.', [
      ['次の角を右ですね。ありがとうございます！', 'つぎのかどをみぎですね。ありがとうございます！', 'Right at the next corner. Thank you!', 'bye'],
      ['駅の近くにカフェはありますか？', 'えきのちかくにかふぇはありますか？', 'Is there a cafe near the station?', 'cafe']]],
    cafe: ['ええ、駅の前にありますよ。', 'ええ、えきのまえにありますよ。', 'Yes, there\'s one in front of the station.', 'Thank her to finish.', [
      ['助かりました。ありがとうございます！', 'たすかりました。ありがとうございます！', 'That really helps. Thank you!', 'bye']]],
    bye: ['いいえ、どういたしまして。気をつけて。', 'いいえ、どういたしまして。きをつけて。', 'You\'re welcome. Take care.'],
  }, [
    ['まっすぐ', 'まっすぐ', 'straight ahead', 'この道をまっすぐ行きます。', 'Go straight down this road.'],
    ['角', 'かど', 'street corner', '次の角を右です。', 'Right at the next corner.'],
    ['近く', 'ちかく', 'near, nearby', '駅の近くにあります。', 'It\'s near the station.'],
  ]),
];
