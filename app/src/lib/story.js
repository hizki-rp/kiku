// The story: one N5 tale in 20 short chapters, and the spine of the course. Mia, a student, arrives in Hikari town and finds
// Tomoshibi, an old lamp shop. Each chapter teaches one grammar point, brings in new words (saved to My words when it's done),
// ends on a cliffhanger, and has a scene to act out on the conversation screen. No React here, so `npm test` can load it.
import { convo, romaji, sentence } from './n5.js';

const WA = 'は||topic marker: "as for…"', WO = 'を||object marker', GA = 'が||subject marker', NO = "の||'s, of", DESU = 'です||is, am, are', KA = 'か||question marker';
const ARU = 'あります||there is (things)', IRU = 'います||there is (people, animals)';
const said = (who) => (en, tokens) => ({ ...sentence(en, tokens), who });
const mia = said('ミア · Mia'), ogawa = said('小川さん · Mrs. Ogawa'), yuto = said('ユウト · Yuto'), tanaka = said('田中さん · Mr. Tanaka');
const letter = said("おじいさんの手紙 · Grandpa's letter"), host = said('司会 · Host');
const N = sentence;   // narration (Mia telling the story)

// words: "word|reading|meaning" per line, in dictionary form. scene: [title, English title, partner, steps] (see convo in n5.js)
const chapter = (n, title, en, grammar, words, lines, questions, [sTitle, sEn, partner, steps]) => ({
  id: `ch${n}`, n, title, en, grammar, lines, questions,
  words: words.trim().split('\n').map((l) => { const [t, reading, meaning] = l.trim().split('|'); return { t, reading, romaji: romaji(reading), meaning }; }),
  scene: { ...convo(`ch${n}-scene`, sTitle, sEn, partner, steps), chapter: n },
});

export const CHAPTERS = [
  chapter(1, '雨の夜', 'A rainy night',
    { point: 'は … です', explain: 'は (read "wa") marks what you are talking about; です ends a polite sentence. 私は学生です = I am a student.' }, `
    私|わたし|I, me
    日本語|にほんご|Japanese (language)
    学生|がくせい|student
    ここ|ここ|here
    駅|えき|station
    今|いま|now
    夜|よる|night
    外|そと|outside
    雨|あめ|rain
    あそこ|あそこ|over there
    光|ひかり|light
    あれ|あれ|that (over there)
    何|なに|what`, [
      N("I'm Mia.", ['私|わたし|I', WA, 'ミア||Mia (a name)', DESU]),
      N("I'm a student of Japanese.", ['日本語|にほんご|Japanese (language)', NO, '学生|がくせい|student', DESU]),
      N('This is Hikari Station.', ['ここ||here', WA, 'ひかり駅|ひかりえき|Hikari Station', DESU]),
      N("It's night now.", ['今|いま|now', WA, '夜|よる|night', DESU]),
      N("It's raining outside.", ['外|そと|outside', WA, '雨|あめ|rain', DESU]),
      N("There's a light over there.", ['あそこ||over there', 'に||at, in', '光|ひかり|light', GA, ARU]),
      N('What is that?', ['あれ||that (over there)', WA, '何|なん|what', DESU, KA]),
    ], [
      ['Who is telling the story?', 'Mia, a student of Japanese', 'A teacher', 'A shop owner'],
      ['What is the weather like?', 'It is raining', 'It is sunny', 'It is snowing'],
    ], ['はじめまして', 'Meet the lamp-shop owner', 'Mrs. Ogawa', {
      hello: ['こんばんは。雨ですね。', 'こんばんは。あめですね。', "Good evening. It's raining, isn't it?", 'ね asks you to agree. Answer そうですね (yes, it is).', [
        ['そうですね。', 'そうですね。', 'Yes, it is.', 'name'],
        ['こんばんは。そうですね。', 'こんばんは。そうですね。', 'Good evening. Yes, it is.', 'name']]],
      name: ['お名前は？', 'おなまえは？', 'Your name?', 'Say 私は＿です, then よろしくお願いします.', [
        ['私はミアです。よろしくお願いします。', 'わたしはミアです。よろしくおねがいします。', "I'm Mia. Nice to meet you.", 'student'],
        ['ミアです。はじめまして。', 'ミアです。はじめまして。', "I'm Mia. Nice to meet you.", 'student']]],
      student: ['ミアさんは学生ですか？', 'ミアさんはがくせいですか？', 'Are you a student, Mia?', 'はい = yes. Then say the noun with です.', [
        ['はい、日本語の学生です。', 'はい、にほんごのがくせいです。', "Yes, I'm a student of Japanese.", 'end'],
        ['はい、学生です。', 'はい、がくせいです。', "Yes, I'm a student.", 'end']]],
      end: ['私は小川です。ここは私の店です。どうぞ。', 'わたしはおがわです。ここはわたしのみせです。どうぞ。', "I'm Ogawa. This is my shop. Come in."],
    }]),

  chapter(2, 'ともしびの店', 'The lamp shop',
    { point: 'の · これ / それ / あれ', explain: 'の joins two nouns, like \'s in English: 私の本 = my book. これ = this (near me), それ = that (near you), あれ = that (over there).' }, `
    店|みせ|shop
    名前|なまえ|name
    これ|これ|this
    それ|それ|that (near you)
    ランプ|ランプ|lamp
    おじいさん|おじいさん|grandfather, old man
    新しい|あたらしい|new
    古い|ふるい|old
    いいえ|いいえ|no
    猫|ねこ|cat
    一つ|ひとつ|one (thing)
    暗い|くらい|dark`, [
      N("This is Mrs. Ogawa's shop.", ['ここ||here', WA, '小川さん|おがわさん|Mrs. Ogawa', NO, '店|みせ|shop', DESU]),
      N("The shop's name is Tomoshibi.", ['店|みせ|shop', NO, '名前|なまえ|name', WA, 'ともしび||lamplight (the shop\'s name)', DESU]),
      ogawa("These are Grandpa's lamps.", ['これ||this', WA, 'おじいさん||grandpa (her husband)', NO, 'ランプ||lamp', DESU]),
      mia('Is that a new lamp?', ['それ||that (near you)', WA, '新しい|あたらしい|new', 'ランプ||lamp', DESU, KA]),
      ogawa("No, it's an old lamp.", ['いいえ||no', '、', '古い|ふるい|old', 'ランプ||lamp', DESU]),
      ogawa("That's Kuro, the shop's cat.", ['あれ||that (over there)', WA, '店|みせ|shop', NO, '猫|ねこ|cat', NO, 'クロ||Kuro (a name: "Blacky")', DESU]),
      N('Only one lamp is dark.', ['一つ|ひとつ|one (thing)', 'だけ||only', '暗い|くらい|dark', 'ランプ||lamp', GA, ARU]),
    ], [
      ['Whose lamps fill the shop?', "Grandpa's (Mrs. Ogawa's husband)", "Mia's", "Kuro's"],
      ['Who is Kuro?', "The shop's cat", 'A student', 'A teacher'],
    ], ['店の中で', 'Look around the shop', 'Mrs. Ogawa', {
      a: ['これはおじいさんのランプです。', 'これはおじいさんのランプです。', "These are Grandpa's lamps.", 'Point at one near her with それ (that, near you).', [
        ['それは古いランプですか？', 'それはふるいランプですか？', 'Is that an old lamp?', 'b'],
        ['きれいですね。', 'きれいですね。', "They're beautiful.", 'b']]],
      b: ['ええ、古いランプです。でも、あれは新しいです。', 'ええ、ふるいランプです。でも、あれはあたらしいです。', "Yes, it's old. But that one over there is new.", 'Ask about the dark lamp with あの (that … over there).', [
        ['あのランプは何ですか？', 'あのランプはなんですか？', 'What is that lamp?', 'c'],
        ['あれは小川さんのランプですか？', 'あれはおがわさんのランプですか？', 'Is that your lamp, Mrs. Ogawa?', 'c']]],
      c: ['あれは…おじいさんの大切なランプです。', 'あれは…おじいさんのたいせつなランプです。', "That is… Grandpa's precious lamp."],
    }]),

  chapter(3, 'ユウトくん', 'Yuto',
    { point: 'か · だれ · も', explain: 'End with か to ask a question: 学生ですか？ = Are you a student? だれ = who. も in place of は means "too": 私も学生です = I am a student too.' }, `
    あの|あの|that … (over there)
    人|ひと|person
    だれ|だれ|who
    孫|まご|grandchild
    も|も|also, too
    はい|はい|yes
    高校生|こうこうせい|high school student
    僕|ぼく|I, me (used by boys)
    ギター|ギター|guitar
    つく|つく|to light up, come on
    どうして|どうして|why`, [
      mia('Who is that person?', ['あの||that … (over there)', '人|ひと|person', WA, 'だれ||who', DESU, KA]),
      ogawa("That's my grandson, Yuto.", ['孫|まご|grandchild', NO, 'ユウト||Yuto (a name)', DESU]),
      mia('Are you a student too, Yuto?', ['ユウトくん||Yuto (くん: for boys)', 'も||also, too', '学生|がくせい|student', DESU, KA]),
      yuto("Yes, I'm in high school.", ['はい||yes', '、', '高校生|こうこうせい|high school student', DESU]),
      yuto('This is my guitar.', ['これ||this', WA, '僕|ぼく|I, me (boys)', NO, 'ギター||guitar', DESU]),
      yuto("That lamp won't light.", ['あの||that … (over there)', 'ランプ||lamp', WA, '、', 'つきません||does not light up']),
      N('Why?', ['どうして||why', DESU, KA]),
    ], [
      ['Who is Yuto?', "Mrs. Ogawa's grandson", "Mia's friend", 'A teacher'],
      ['What does Yuto have?', 'A guitar', 'A cat', 'A lamp'],
    ], ['ユウトに会う', 'Meet Yuto', 'Yuto', {
      a: ['…だれですか？', '…だれですか？', '…Who are you?', 'Introduce yourself: 私は＿です.', [
        ['はじめまして。ミアです。', 'はじめまして。ミアです。', "Nice to meet you. I'm Mia.", 'b'],
        ['ミアです。日本語の学生です。', 'ミアです。にほんごのがくせいです。', "I'm Mia. A student of Japanese.", 'b']]],
      b: ['僕はユウトです。高校生です。', 'ぼくはユウトです。こうこうせいです。', "I'm Yuto. I'm in high school.", 'Ask about his guitar: それは何ですか？', [
        ['それは何ですか？', 'それはなんですか？', 'What is that?', 'c'],
        ['それはユウトくんのギターですか？', 'それはユウトくんのギターですか？', 'Is that your guitar, Yuto?', 'c']]],
      c: ['僕のギターです。…でも、今は弾きません。', 'ぼくのギターです。…でも、いまはひきません。', "It's my guitar. …But I don't play it now."],
    }]),

  chapter(4, '町を歩く', 'A walk around town',
    { point: 'あります · います', explain: 'あります = there is (things); います = there is (people and animals). The place takes に: 駅の前に公園があります = There is a park in front of the station.' }, `
    前|まえ|front, before
    公園|こうえん|park
    隣|となり|next to
    川|かわ|river
    近く|ちかく|near, nearby
    お寺|おてら|temple
    子ども|こども|child
    たくさん|たくさん|a lot, many
    木|き|tree
    下|した|under, below
    口|くち|mouth
    中|なか|inside
    鍵|かぎ|key
    ある|ある|to be, exist (things)
    いる|いる|to be, exist (people, animals)`, [
      N("There's a park in front of the station.", ['駅|えき|station', NO, '前|まえ|front', 'に||at, in', '公園|こうえん|park', GA, ARU]),
      N("There's a river next to the park.", ['公園|こうえん|park', NO, '隣|となり|next to', 'に||at, in', '川|かわ|river', GA, ARU]),
      N("There's also an old temple near the river.", ['川|かわ|river', NO, '近く|ちかく|near', 'に||at, in', '古い|ふるい|old', 'お寺|おてら|temple', 'も||also', ARU]),
      N('There are lots of children in the park.', ['公園|こうえん|park', 'に||at, in', '子ども|こども|child', GA, 'たくさん||a lot, many', IRU]),
      N('Kuro is under a tree.', ['木|き|tree', NO, '下|した|under', 'に||at, in', 'クロ||Kuro (the cat)', GA, IRU]),
      N("There's an old key in Kuro's mouth!", ['クロ||Kuro (the cat)', NO, '口|くち|mouth', NO, '中|なか|inside', 'に||at, in', '古い|ふるい|old', '鍵|かぎ|key', GA, ARU, '！']),
    ], [
      ['What is in front of the station?', 'A park', 'A temple', 'A school'],
      ['What does Kuro have?', 'An old key', 'A fish', 'A lamp'],
    ], ['どこですか', 'Ask where things are', 'Yuto', {
      a: ['ミアさん、どこに行きますか？', 'ミアさん、どこにいきますか？', 'Mia, where are you going?', 'Ask where something is: ＿はどこですか？', [
        ['公園はどこですか？', 'こうえんはどこですか？', 'Where is the park?', 'park'],
        ['お寺はどこにありますか？', 'おてらはどこにありますか？', 'Where is the temple?', 'temple']]],
      park: ['公園は駅の前にあります。', 'こうえんはえきのまえにあります。', 'The park is in front of the station.', 'Thank him: ありがとう.', [
        ['ありがとう！', 'ありがとう！', 'Thanks!', 'end']]],
      temple: ['お寺は川の近くにあります。', 'おてらはかわのちかくにあります。', 'The temple is near the river.', 'Thank him: ありがとう.', [
        ['ありがとう！', 'ありがとう！', 'Thanks!', 'end']]],
      end: ['あ、クロがいます！何か持っていますよ。', 'あ、クロがいます！なにかもっていますよ。', "Oh, there's Kuro! He's carrying something."],
    }]),

  chapter(5, '朝ご飯', 'Breakfast',
    { point: '〜ます · を', explain: 'Polite verbs end in ます: 食べます (eat), 飲みます (drink), 読みます (read). を (read "o") marks what the action is done to: パンを食べます = I eat bread.' }, `
    朝|あさ|morning
    と|と|with, and
    ご飯|ごはん|rice, meal
    食べる|たべる|to eat
    パン|パン|bread
    お茶|おちゃ|green tea
    飲む|のむ|to drink
    新聞|しんぶん|newspaper
    読む|よむ|to read
    見せる|みせる|to show
    この|この|this … (+ noun)`, [
      N('In the morning I eat with Mrs. Ogawa.', ['朝|あさ|morning', '、', '小川さん|おがわさん|Mrs. Ogawa', 'と||with', 'ご飯|ごはん|meal', WO, '食べます|たべます|eat']),
      N('I eat bread.', ['私|わたし|I', WA, 'パン||bread', WO, '食べます|たべます|eat']),
      N('Mrs. Ogawa drinks green tea.', ['小川さん|おがわさん|Mrs. Ogawa', WA, 'お茶|おちゃ|green tea', WO, '飲みます|のみます|drink']),
      N('Yuto reads the newspaper.', ['ユウトくん||Yuto', WA, '新聞|しんぶん|newspaper', WO, '読みます|よみます|read']),
      N('I show Mrs. Ogawa the key.', ['私|わたし|I', WA, '小川さん|おがわさん|Mrs. Ogawa', 'に||to (a person)', '鍵|かぎ|key', WO, '見せます|みせます|show']),
      ogawa("This key is Grandpa's!", ['この||this …', '鍵|かぎ|key', WA, '、', 'おじいさん||grandpa', NO, '鍵|かぎ|key', DESU, '！']),
    ], [
      ['What does Mrs. Ogawa drink?', 'Green tea', 'Coffee', 'Water'],
      ['Whose key is it?', "Grandpa's", "Yuto's", "Mia's"],
    ], ['朝ご飯', 'Breakfast talk', 'Mrs. Ogawa', {
      a: ['おはよう。ご飯を食べますか？', 'おはよう。ごはんをたべますか？', 'Morning. Will you have breakfast?', 'Answer with the verb: はい、食べます.', [
        ['はい、食べます。', 'はい、たべます。', 'Yes, I will.', 'b'],
        ['はい、パンを食べます。', 'はい、パンをたべます。', "Yes, I'll have bread.", 'b']]],
      b: ['お茶を飲みますか？コーヒーを飲みますか？', 'おちゃをのみますか？コーヒーをのみますか？', 'Will you drink tea? Or coffee?', 'Pick one and add を飲みます.', [
        ['お茶を飲みます。', 'おちゃをのみます。', "I'll drink tea.", 'c'],
        ['コーヒーをお願いします。', 'コーヒーをおねがいします。', 'Coffee, please.', 'c']]],
      c: ['はい、どうぞ。…あら？その鍵は何ですか？', 'はい、どうぞ。…あら？そのかぎはなんですか？', "Here you go. …Oh? What's that key?"],
    }]),

  chapter(6, '小さい箱', 'The small box',
    { point: 'に · へ · で', explain: 'に marks a time: 四時に = at four. へ (read "e") marks where you go: 学校へ行きます. で marks where something happens, or how: バスで帰ります = I go home by bus.' }, `
    四時|よじ|four o'clock
    学校|がっこう|school
    から|から|from
    帰る|かえる|to go home, return
    バス|バス|bus
    私たち|わたしたち|we
    二階|にかい|upstairs, second floor
    行く|いく|to go
    机|つくえ|desk
    小さい|ちいさい|small
    箱|はこ|box
    開ける|あける|to open
    手紙|てがみ|letter`, [
      N('Yuto comes home from school at four.', ['ユウトくん||Yuto', WA, '四時|よじ|four o\'clock', 'に||at (a time)', '学校|がっこう|school', 'から||from', '帰ります|かえります|go home']),
      N('He comes home by bus.', ['バス||bus', 'で||by (how)', '帰ります|かえります|go home']),
      N('We go upstairs in the shop.', ['私たち|わたしたち|we', WA, '店|みせ|shop', NO, '二階|にかい|upstairs', 'へ||to (a place)', '行きます|いきます|go']),
      N("Grandpa's desk is upstairs.", ['二階|にかい|upstairs', 'に||at, in', 'おじいさん||grandpa', NO, '机|つくえ|desk', GA, ARU]),
      N("There's a small box in the desk.", ['机|つくえ|desk', NO, '中|なか|inside', 'に||at, in', '小さい|ちいさい|small', '箱|はこ|box', GA, ARU]),
      N('Yuto opens the box with the key.', ['ユウトくん||Yuto', GA, '鍵|かぎ|key', 'で||with (a tool)', '箱|はこ|box', WO, '開けます|あけます|open']),
      mia("It's a letter to Yuto!", ['ユウトくん||Yuto', 'へ||to (on a letter)', NO, '手紙|てがみ|letter', DESU, '！']),
    ], [
      ['How does Yuto come home?', 'By bus', 'On foot', 'By train'],
      ['What is in the box?', 'A letter to Yuto', 'A lamp', 'Money'],
    ], ['ただいま', 'Welcome Yuto home', 'Yuto', {
      a: ['ただいま。', 'ただいま。', "I'm home.", 'Welcome him back with おかえりなさい.', [
        ['おかえりなさい！', 'おかえりなさい！', 'Welcome home!', 'b']]],
      b: ['あの鍵、どこにありますか？', 'あのかぎ、どこにありますか？', "Where's that key?", 'Say where it is with にあります, or suggest going upstairs: 二階へ行きましょう.', [
        ['ここにあります。二階へ行きましょう！', 'ここにあります。にかいへいきましょう！', "It's here. Let's go upstairs!", 'c'],
        ['小川さんの机の上にあります。', 'おがわさんのつくえのうえにあります。', "It's on Mrs. Ogawa's desk.", 'c']]],
      c: ['よし。おじいさんの机へ行きましょう。', 'よし。おじいさんのつくえへいきましょう。', "All right. Let's go to Grandpa's desk."],
    }]),

  chapter(7, 'おじいさんの手紙', "Grandpa's letter",
    { point: '〜ません · 〜ました · 〜ませんでした', explain: 'Change ます for the negative and the past: 歌います (sing) → 歌いません (don\'t sing) → 歌いました (sang) → 歌いませんでした (didn\'t sing).' }, `
    昔|むかし|long ago, in the old days
    毎日|まいにち|every day
    歌|うた|song
    歌う|うたう|to sing
    去年|きょねん|last year
    祭り|まつり|festival
    声|こえ|voice
    出る|でる|to come out, leave
    後ろ|うしろ|back, behind
    何か|なにか|something`, [
      N('Yuto read the letter.', ['ユウトくん||Yuto', WA, '手紙|てがみ|letter', WO, '読みました|よみました|read (past)']),
      letter("Yuto, long ago you sang songs every day, didn't you?", ['ユウト||Yuto', '、', '昔|むかし|long ago', '、', '毎日|まいにち|every day', '歌|うた|song', WO, '歌いました|うたいました|sang', 'ね||…didn\'t you?']),
      letter('That lamp lit up with your singing.', ['あの||that …', 'ランプ||lamp', WA, '、', 'ユウト||Yuto', NO, '歌|うた|song', 'で||by, with', 'つきました||lit up']),
      yuto("At last year's festival, I didn't sing.", ['去年|きょねん|last year', NO, '祭り|まつり|festival', 'で||at', '、', '僕|ぼく|I (boys)', WA, '歌いませんでした|うたいませんでした|didn\'t sing']),
      yuto("My voice wouldn't come out.", ['声|こえ|voice', GA, '出ませんでした|でませんでした|didn\'t come out']),
      N("There's something on the back of the letter, too.", ['手紙|てがみ|letter', NO, '後ろ|うしろ|back', 'に||on', 'も||also', '、', '何か|なにか|something', GA, ARU]),
    ], [
      ["What happened at last year's festival?", "Yuto didn't sing", 'Yuto won a prize', 'Mia sang a song'],
      ['How did the old lamp light up long ago?', "With Yuto's singing", 'With a key', 'With a match'],
    ], ['きのうのこと', 'Talk about yesterday', 'Mrs. Ogawa', {
      a: ['きのう、何をしましたか？', 'きのう、なにをしましたか？', 'What did you do yesterday?', 'Use ました for the past: 行きました, 見ました.', [
        ['公園へ行きました。', 'こうえんへいきました。', 'I went to the park.', 'b'],
        ['お寺を見ました。', 'おてらをみました。', 'I saw the temple.', 'b']]],
      b: ['そうですか。ユウトは何か言いましたか？', 'そうですか。ユウトはなにかいいましたか？', 'I see. Did Yuto say anything?', 'Past negative: ませんでした.', [
        ['いいえ、何も言いませんでした。', 'いいえ、なにもいいませんでした。', "No, he didn't say anything.", 'c'],
        ['手紙を読みました。でも、何も言いませんでした。', 'てがみをよみました。でも、なにもいいませんでした。', "He read the letter. But he didn't say anything.", 'c']]],
      c: ['そうですか…。あの子は、去年から歌いません。', 'そうですか…。あのこは、きょねんからうたいません。', "I see… He hasn't sung since last year."],
    }]),

  chapter(8, '夏祭り', 'The summer festival',
    { point: 'い-adjectives', explain: 'い-adjectives end in い: 暑い (hot). Not hot: 暑くない. Was hot: 暑かった. Was not: 暑くなかった. Add です to be polite.' }, `
    夏|なつ|summer
    今日|きょう|today
    とても|とても|very
    暑い|あつい|hot (weather)
    大きい|おおきい|big
    大会|たいかい|contest, competition
    楽しい|たのしい|fun, enjoyable
    でも|でも|but
    その|その|that … (+ noun)
    音|おと|sound
    聞く|きく|to listen, hear, ask`, [
      letter('On the night of the summer festival, please sing in front of the lamp.', ['夏祭り|なつまつり|summer festival', NO, '夜|よる|night', '、', 'ランプ||lamp', NO, '前|まえ|front', 'で||at (a place)', '歌ってください|うたってください|please sing']),
      N("It's very hot today.", ['今日|きょう|today', WA, 'とても||very', '暑い|あつい|hot (weather)', DESU]),
      N("There's a big poster in front of the shop.", ['店|みせ|shop', NO, '前|まえ|front', 'に||at, in', '大きい|おおきい|big', 'ポスター||poster', GA, ARU]),
      N("There's a singing contest at the summer festival.", ['夏祭り|なつまつり|summer festival', 'に||at', '歌|うた|song', NO, '大会|たいかい|contest', GA, ARU]),
      yuto("Singing isn't fun.", ['歌|うた|singing', WA, '楽しくない|たのしくない|not fun', DESU]),
      mia('But it used to be fun, right?', ['でも||but', '、', '昔|むかし|long ago', WA, '楽しかった|たのしかった|was fun', DESU, 'よね||…right?']),
      N('That night, I heard a guitar upstairs.', ['その||that …', '夜|よる|night', '、', '二階|にかい|upstairs', 'で||at, in', 'ギター||guitar', NO, '音|おと|sound', WO, '聞きました|ききました|heard']),
    ], [
      ['What does Grandpa ask in the letter?', 'To sing in front of the lamp at the summer festival', 'To sell the lamps', 'To move to Tokyo'],
      ['What did Mia hear that night?', 'A guitar upstairs', 'The cat', 'The rain'],
    ], ['暑いですね', 'Small talk on a hot day', 'Yuto', {
      a: ['今日は暑いですね。', 'きょうはあついですね。', "It's hot today, isn't it?", 'Agree: そうですね、暑いです. Or: あまり暑くないです (not that hot).', [
        ['そうですね。とても暑いです。', 'そうですね。とてもあついです。', 'Yes, very hot.', 'b'],
        ['え？あまり暑くないですよ。', 'え？あまりあつくないですよ。', "Huh? It's not that hot.", 'b']]],
      b: ['夏祭りは楽しいですよ。人が多いです。', 'なつまつりはたのしいですよ。ひとがおおいです。', 'The summer festival is fun. Lots of people.', 'Ask about the past with かった: 楽しかったですか？', [
        ['去年の祭りは楽しかったですか？', 'きょねんのまつりはたのしかったですか？', "Was last year's festival fun?", 'c'],
        ['ユウトくんも行きますか？', 'ユウトくんもいきますか？', 'Are you going too, Yuto?', 'c']]],
      c: ['…楽しくなかったです。', '…たのしくなかったです。', "…It wasn't fun."],
    }]),

  chapter(9, '静かな夜', 'A quiet night',
    { point: 'な-adjectives', explain: 'な-adjectives take な before a noun: 静かな夜 = a quiet night. Otherwise add です: 静かです. Not quiet: 静かじゃないです. Was quiet: 静かでした.' }, `
    静か|しずか|quiet
    きれい|きれい|beautiful, clean
    大丈夫|だいじょうぶ|all right, OK
    大切|たいせつ|precious, important
    町|まち|town
    有名|ゆうめい|famous
    少し|すこし|a little
    とき|とき|time, when
    光る|ひかる|to shine`, [
      N("It's a quiet night.", ['静か|しずか|quiet', 'な||(joins a な-adjective to a noun)', '夜|よる|night', DESU]),
      N("The sound of Yuto's guitar is beautiful.", ['ユウトくん||Yuto', NO, 'ギター||guitar', NO, '音|おと|sound', WA, 'きれい||beautiful', DESU]),
      mia('Yuto, are you OK?', ['ユウトくん||Yuto', '、', '大丈夫|だいじょうぶ|all right, OK', DESU, KA]),
      yuto("This lamp is Grandpa's precious lamp.", ['この||this …', 'ランプ||lamp', WA, '、', 'おじいさん||grandpa', NO, '大切|たいせつ|precious', 'な||(joins a な-adjective to a noun)', 'ランプ||lamp', DESU]),
      yuto("Grandpa's lamps were famous in this town.", ['おじいさん||grandpa', NO, 'ランプ||lamp', WA, '、', '町|まち|town', 'で||in', '有名|ゆうめい|famous', 'でした||was, were']),
      N('Yuto sang very quietly.', ['ユウトくん||Yuto', GA, '小さい|ちいさい|small, quiet', '声|こえ|voice', 'で||with, in', '歌いました|うたいました|sang']),
      N('At that moment, the lamp shone a little.', ['その||that …', 'とき||time, moment', '、', 'ランプ||lamp', GA, '少し|すこし|a little', '光りました|ひかりました|shone']),
    ], [
      ['What were Grandpa\'s lamps like?', 'Famous in the town', 'Very new', 'Very cheap'],
      ['What happened when Yuto sang quietly?', 'The lamp shone a little', 'Kuro ran away', 'The rain stopped'],
    ], ['静かな夜', 'Late-night talk', 'Yuto', {
      a: ['ミアさん…まだ起きていますか？', 'ミアさん…まだおきていますか？', 'Mia… are you still up?', 'Compliment his playing: きれいな音ですね.', [
        ['はい。きれいな音ですね。', 'はい。きれいなおとですね。', 'Yes. What a beautiful sound.', 'b'],
        ['はい。ギター、上手ですね。', 'はい。ギター、じょうずですね。', "Yes. You're good at guitar.", 'b']]],
      b: ['そうですか？…ここは静かですね。', 'そうですか？…ここはしずかですね。', "Really? …It's quiet here.", 'な-adjective before a noun: 静かな夜.', [
        ['はい、静かな夜ですね。', 'はい、しずかなよるですね。', "Yes, it's a quiet night.", 'c'],
        ['ユウトくん、大丈夫ですか？', 'ユウトくん、だいじょうぶですか？', 'Yuto, are you OK?', 'c']]],
      c: ['…今、ランプが光りましたね。見ましたか？', '…いま、ランプがひかりましたね。みましたか？', "…The lamp just shone, didn't it? Did you see?"],
    }]),

  chapter(10, '好きなこと', 'Things we like',
    { point: '〜が好き · 〜が上手', explain: 'Likes and skills take が: 歌が好きです = I like singing. ギターが上手です = good at guitar. The opposites are 嫌い (dislike) and 下手 (bad at).' }, `
    大好き|だいすき|to love, really like
    勉強|べんきょう|study
    好き|すき|to like
    上手|じょうず|good at, skilled
    下手|へた|bad at, unskilled
    じゃあ|じゃあ|well then
    一緒に|いっしょに|together`, [
      mia('I love Japanese songs.', ['私|わたし|I', WA, '日本|にほん|Japan', NO, '歌|うた|song', GA, '大好き|だいすき|love, really like', DESU]),
      mia('I study Japanese through songs.', ['歌|うた|song', 'で||through, by', '日本語|にほんご|Japanese', WO, '勉強します|べんきょうします|study']),
      yuto('I like the guitar.', ['僕|ぼく|I (boys)', WA, 'ギター||guitar', GA, '好き|すき|like', DESU]),
      mia("You're good at guitar, Yuto.", ['ユウトくん||Yuto', WA, 'ギター||guitar', GA, '上手|じょうず|good at', DESU, 'ね||…isn\'t it?']),
      yuto("But I'm bad at singing.", ['でも||but', '、', '歌|うた|singing', WA, '下手|へた|bad at', DESU]),
      mia("I'm bad at Japanese too.", ['私|わたし|I', 'も||also, too', '日本語|にほんご|Japanese', GA, '下手|へた|bad at', DESU]),
      mia('But I like it a lot.', ['でも||but', '、', 'とても||very', '好き|すき|like', DESU]),
      yuto('Well then… at the festival, together…', ['じゃあ||well then', '…', '祭り|まつり|festival', 'で||at', '一緒に|いっしょに|together', '…']),
    ], [
      ['How does Mia study Japanese?', 'Through songs', 'With a textbook only', 'At a school in Tokyo'],
      ['What is Yuto good at?', 'Guitar', 'Singing', 'Cooking'],
    ], ['好きな歌', 'Talk about what you like', 'Yuto', {
      a: ['ミアさんは、どんな歌が好きですか？', 'ミアさんは、どんなうたがすきですか？', 'What kind of songs do you like, Mia?', 'Say what you like with が好きです.', [
        ['日本の歌が好きです。', 'にほんのうたがすきです。', 'I like Japanese songs.', 'b'],
        ['静かな歌が好きです。', 'しずかなうたがすきです。', 'I like quiet songs.', 'b']]],
      b: ['日本語、分かりますか？', 'にほんご、わかりますか？', 'Do you understand Japanese?', '分かります also takes が. 少し = a little.', [
        ['少し分かります。', 'すこしわかります。', 'I understand a little.', 'c'],
        ['まだ下手です。でも、好きです。', 'まだへたです。でも、すきです。', "I'm still bad at it. But I like it.", 'c']]],
      c: ['僕も、昔は歌が好きでした。', 'ぼくも、むかしはうたがすきでした。', 'I used to like singing too.'],
    }]),

  chapter(11, '歌いたい', 'I want to sing',
    { point: '〜たい', explain: 'To say "want to", take the verb before ます and add たい: 歌います → 歌いたいです. Don\'t want to: 歌いたくないです.' }, `
    弾く|ひく|to play (an instrument)
    もう一度|もういちど|once more
    見る|みる|to see, look, watch
    紙|かみ|paper
    書く|かく|to write
    来週|らいしゅう|next week
    土曜日|どようび|Saturday`, [
      mia('I want to sing at the festival.', ['私|わたし|I', WA, '祭り|まつり|festival', 'で||at', '歌いたい|うたいたい|want to sing', DESU]),
      yuto("I don't want to sing.", ['僕|ぼく|I (boys)', WA, '歌いたくない|うたいたくない|don\'t want to sing', DESU]),
      yuto('But I want to play the guitar.', ['でも||but', '、', 'ギター||guitar', WA, '弾きたい|ひきたい|want to play', DESU]),
      mia("Then you're on guitar, and I'll sing.", ['じゃあ||well then', '、', 'ユウトくん||Yuto', GA, 'ギター||guitar', 'で||(is …) and', '、', '私|わたし|I', GA, '歌|うた|singing', DESU]),
      ogawa("I want to see that lamp's light once more, too.", ['私|わたし|I', 'も||also, too', '、', 'あの||that …', 'ランプ||lamp', NO, '光|ひかり|light', WO, 'もう一度|もういちど|once more', '見たい|みたい|want to see', DESU]),
      N('We write our names on the contest form.', ['大会|たいかい|contest', NO, '紙|かみ|paper, form', 'に||on', '名前|なまえ|name', WO, '書きます|かきます|write']),
      ogawa('Huh? The contest is next Saturday!', ['え||huh?', '？', '大会|たいかい|contest', WA, '来週|らいしゅう|next week', NO, '土曜日|どようび|Saturday', DESU, 'よ||(you know!)']),
    ], [
      ['What does Yuto want to do at the festival?', 'Play the guitar', 'Sing', 'Sell lamps'],
      ['When is the contest?', 'Next Saturday', 'Tomorrow', 'Next month'],
    ], ['何がしたい？', 'Say what you want to do', 'Mrs. Ogawa', {
      a: ['ミアさん、何がしたいですか？', 'ミアさん、なにがしたいですか？', 'Mia, what do you want to do?', 'Verb before ます + たいです: 歌いたいです.', [
        ['祭りで歌いたいです。', 'まつりでうたいたいです。', 'I want to sing at the festival.', 'b'],
        ['ユウトくんと歌いたいです。', 'ユウトくんとうたいたいです。', 'I want to sing with Yuto.', 'b']]],
      b: ['いいですね！何か食べたいですか？', 'いいですね！なにかたべたいですか？', 'Great! Do you want something to eat?', 'Want to eat: 食べたいです.', [
        ['ラーメンが食べたいです。', 'ラーメンがたべたいです。', 'I want to eat ramen.', 'c'],
        ['今は大丈夫です。', 'いまはだいじょうぶです。', "I'm fine for now.", 'c']]],
      c: ['ふふ。今日は、いい日ですね。', 'ふふ。きょうは、いいひですね。', 'Heh. Today is a good day.'],
    }]),

  chapter(12, '川で練習', 'Practice by the river',
    { point: '〜ましょう · 〜ませんか', explain: '〜ましょう = let\'s: 練習しましょう = let\'s practise. 〜ませんか politely invites: 一緒に歌いませんか = won\'t you sing with me?' }, `
    毎晩|まいばん|every night
    練習|れんしゅう|practice
    向こう|むこう|the other side, over there
    だれか|だれか|someone`, [
      N("Grandpa's song was in the box, too.", ['箱|はこ|box', NO, '中|なか|inside', 'に||in', '、', 'おじいさん||grandpa', NO, '歌|うた|song', 'も||also', 'ありました||there was']),
      N('The song is called "Tomoshibi".', ['歌|うた|song', NO, '名前|なまえ|name', WA, 'ともしび||"Lamplight"', DESU]),
      yuto("Let's practise near the river every night.", ['毎晩|まいばん|every night', '、', '川|かわ|river', NO, '近く|ちかく|near', 'で||at', '練習しましょう|れんしゅうしましょう|let\'s practise']),
      yuto("Mia, won't you sing Grandpa's song?", ['ミアさん||Mia', '、', 'おじいさん||grandpa', NO, '歌|うた|song', WO, '歌いませんか|うたいませんか|won\'t you sing?']),
      mia("Won't you sing with me too, Yuto?", ['ユウトくん||Yuto', 'も||also, too', '一緒に|いっしょに|together', '歌いませんか|うたいませんか|won\'t you sing?']),
      yuto("…I'll just play guitar.", ['…', '僕|ぼく|I (boys)', WA, 'ギター||guitar', 'だけ||only', DESU]),
      N('On the other side of the river, someone was listening.', ['川|かわ|river', NO, '向こう|むこう|other side', 'で||at', '、', 'だれか||someone', GA, '聞いていました|きいていました|was listening']),
    ], [
      ['Where do they practise?', 'Near the river', 'At school', 'In the temple'],
      ['What else was in the box?', "Grandpa's song", 'A photo', 'Money'],
    ], ['練習しませんか', 'Make plans to practise', 'Yuto', {
      a: ['今晩、練習しませんか？', 'こんばん、れんしゅうしませんか？', 'Shall we practise tonight?', 'Accept with ええ、〜ましょう！', [
        ['ええ、練習しましょう！', 'ええ、れんしゅうしましょう！', "Yes, let's practise!", 'b'],
        ['いいですね。何時に会いましょうか？', 'いいですね。なんじにあいましょうか？', 'Sounds good. What time shall we meet?', 'b']]],
      b: ['じゃあ、七時に川で会いましょう。', 'じゃあ、しちじにかわであいましょう。', "Then let's meet at the river at seven.", 'Invite him to sing: 一緒に歌いませんか？', [
        ['ユウトくんも一緒に歌いませんか？', 'ユウトくんもいっしょにうたいませんか？', "Won't you sing with me, Yuto?", 'c']]],
      c: ['…僕は、ギターだけです。', '…ぼくは、ギターだけです。', "…I'll just play guitar."],
    }]),

  chapter(13, '待ってください', 'Please wait',
    { point: '〜てください', explain: 'Ask for something with the て-form + ください: 待つ → 待ってください (please wait), 聞く → 聞いてください, 歌う → 歌ってください.' }, `
    ちょっと|ちょっと|a little, a moment
    待つ|まつ|to wait
    友だち|ともだち|friend
    ください|ください|please (do / give me)
    ゆっくり|ゆっくり|slowly
    よく|よく|well, carefully, often`, [
      tanaka('Please wait a moment!', ['ちょっと||a moment', '待ってください|まってください|please wait', '！']),
      N("It's Mr. Tanaka, Grandpa's friend.", ['おじいさん||grandpa', NO, '友だち|ともだち|friend', NO, '田中さん|たなかさん|Mr. Tanaka', DESU]),
      tanaka('Please sing that song once more.', ['その||that …', '歌|うた|song', WO, '、', 'もう一度|もういちど|once more', '歌ってください|うたってください|please sing']),
      tanaka('Yuto, please play the guitar.', ['ユウトくん||Yuto', '、', 'ギター||guitar', WO, '弾いてください|ひいてください|please play']),
      N('I sang slowly.', ['私|わたし|I', WA, 'ゆっくり||slowly', '歌いました|うたいました|sang']),
      tanaka('Listen carefully.', ['よく||carefully', '聞いてください|きいてください|please listen']),
      tanaka("That song is Yuto's song.", ['その||that …', '歌|うた|song', WA, '、', 'ユウトくん||Yuto', NO, '歌|うた|song', DESU, 'よ||(you know)']),
    ], [
      ['Who is Mr. Tanaka?', "Grandpa's friend", "Yuto's teacher", "Mia's father"],
      ['What does Mr. Tanaka say about the song?', "It's Yuto's song", "It's a new song", "It's a famous pop song"],
    ], ['もう一度', 'Ask and answer requests', 'Mr. Tanaka', {
      a: ['すみません、もう一度歌ってください。', 'すみません、もういちどうたってください。', 'Excuse me, please sing it once more.', 'Answer with a request of your own: 聞いてください / 待ってください.', [
        ['はい。聞いてください。', 'はい。きいてください。', 'Sure. Please listen.', 'b'],
        ['ちょっと待ってください。', 'ちょっとまってください。', 'Please wait a moment.', 'b']]],
      b: ['…いい歌ですね。もう少しゆっくり歌ってください。', '…いいうたですね。もうすこしゆっくりうたってください。', '…What a good song. Please sing a little slower.', "Didn't catch it? もう一度言ってください.", [
        ['すみません、もう一度言ってください。', 'すみません、もういちどいってください。', 'Sorry, please say that again.', 'c'],
        ['はい、ゆっくり歌います。', 'はい、ゆっくりうたいます。', "OK, I'll sing slowly.", 'c']]],
      c: ['この歌はね、ユウトくんの歌なんですよ。', 'このうたはね、ユウトくんのうたなんですよ。', "This song, you see, is Yuto's song."],
    }]),

  chapter(14, 'ユウトの歌', "Yuto's song",
    { point: '〜ています', explain: 'The て-form + います is an action going on (歌っています = is singing) or a lasting state (知っています = I know, 覚えています = I remember). Past: 〜ていました.' }, `
    知る|しる|to know
    いつも|いつも|always
    笑う|わらう|to laugh, smile
    泣く|なく|to cry
    覚える|おぼえる|to remember, memorize
    そして|そして|and then
    走る|はしる|to run`, [
      N('Mr. Tanaka knows this song well.', ['田中さん|たなかさん|Mr. Tanaka', WA, 'この||this …', '歌|うた|song', WO, 'よく||well', '知っています|しっています|knows']),
      tanaka('When he was little, Yuto sang this song every day.', ['小さい|ちいさい|little', 'とき||when', '、', 'ユウトくん||Yuto', WA, '毎日|まいにち|every day', 'この||this …', '歌|うた|song', WO, '歌っていました|うたっていました|was singing, used to sing']),
      tanaka('Grandpa was always smiling.', ['おじいさん||grandpa', WA, 'いつも||always', '笑っていました|わらっていました|was smiling']),
      N('Yuto is looking down.', ['ユウトくん||Yuto', WA, '下|した|down', WO, '見ています|みています|is looking at']),
      N('Yuto is crying.', ['ユウトくん||Yuto', WA, '泣いています|ないています|is crying']),
      yuto('I… remember this song.', ['僕|ぼく|I (boys)', WA, '…', 'この||this …', '歌|うた|song', WO, '覚えています|おぼえています|remember']),
      N('And then Yuto ran off.', ['そして||and then', '、', 'ユウトくん||Yuto', WA, '走って|はしって|running', '行きました|いきました|went']),
    ], [
      ['What did Yuto do every day when he was little?', 'Sang this song', 'Played soccer', 'Read books'],
      ['What did Yuto do at the end?', 'He ran off', 'He sang', 'He laughed'],
    ], ['ユウトはどこ？', 'Say what someone is doing', 'Mrs. Ogawa', {
      a: ['ミアさん、ユウトはどこにいますか？', 'ミアさん、ユウトはどこにいますか？', 'Mia, where is Yuto?', 'Say what he is doing with ています.', [
        ['お寺の前で座っています。', 'おてらのまえですわっています。', "He's sitting in front of the temple.", 'b'],
        ['分かりません。走って行きました。', 'わかりません。はしっていきました。', "I don't know. He ran off.", 'b']]],
      b: ['そうですか…。あの子は、おじいさんが大好きでした。', 'そうですか…。あのこは、おじいさんがだいすきでした。', 'I see… He loved his grandpa.', 'Offer to go: 私が行きます.', [
        ['私が行きます。待っていてください。', 'わたしがいきます。まっていてください。', "I'll go. Please wait here.", 'c'],
        ['ユウトくんは今、泣いています。', 'ユウトくんはいま、ないています。', 'Yuto is crying right now.', 'c']]],
      c: ['ありがとう、ミアさん。', 'ありがとう、ミアさん。', 'Thank you, Mia.'],
    }]),

  chapter(15, 'お寺で', 'At the temple',
    { point: '〜てもいいです · 〜てはいけません', explain: 'May I? The て-form + もいいですか: 座ってもいいですか. Must not: the て-form + はいけません: 走ってはいけません. For nouns: 下手でもいいです = it\'s fine to be bad at it.' }, `
    座る|すわる|to sit
    どうぞ|どうぞ|please, go ahead
    みんな|みんな|everyone
    いい|いい|good, fine
    やめる|やめる|to quit, stop`, [
      N('Yuto was at the temple.', ['ユウトくん||Yuto', WA, 'お寺|おてら|temple', 'に||at, in', 'いました||was (people)']),
      mia('May I sit next to you?', ['隣|となり|next to', 'に||at, in', '座っても|すわっても|(even if I) sit', 'いいですか||is it OK?']),
      yuto('Go ahead.', ['どうぞ||please, go ahead']),
      yuto("Last year, in front of everyone, my voice wouldn't come out.", ['去年|きょねん|last year', '、', 'みんな||everyone', NO, '前|まえ|front', 'で||in, at', '声|こえ|voice', GA, '出ませんでした|でませんでした|didn\'t come out']),
      mia("It's fine if you're not good.", ['下手|へた|bad at', 'でも||even if (it is)', 'いいです||is fine']),
      mia("But you mustn't give up singing.", ['でも||but', '、', '歌|うた|singing', WO, 'やめては||(if you) quit', 'いけません||must not']),
      yuto('Mia… may I sing with you?', ['ミアさん||Mia', '…', '一緒に|いっしょに|together', '歌っても|うたっても|(even if I) sing', 'いいですか||is it OK?']),
    ], [
      ['Where was Yuto?', 'At the temple', 'At the station', 'At school'],
      ['What does Yuto ask Mia at the end?', 'If he may sing with her', 'If she likes ramen', 'If she can play guitar'],
    ], ['いいですか', 'Ask permission at a temple', 'the temple keeper', {
      a: ['こんにちは。どうしましたか？', 'こんにちは。どうしましたか？', 'Hello. Can I help you?', 'Ask permission: 〜てもいいですか？', [
        ['ここに座ってもいいですか？', 'ここにすわってもいいですか？', 'May I sit here?', 'sit'],
        ['写真を撮ってもいいですか？', 'しゃしんをとってもいいですか？', 'May I take a photo?', 'photo']]],
      sit: ['ええ、どうぞ。でも、ここで食べてはいけません。', 'ええ、どうぞ。でも、ここでたべてはいけません。', "Yes, go ahead. But you can't eat here.", 'Show you understood: 分かりました.', [
        ['分かりました。ありがとうございます。', 'わかりました。ありがとうございます。', 'Understood. Thank you.', 'end']]],
      photo: ['はい、いいですよ。でも、中で撮ってはいけません。', 'はい、いいですよ。でも、なかでとってはいけません。', 'Sure. But no photos inside.', 'Show you understood: 分かりました.', [
        ['分かりました。ありがとうございます。', 'わかりました。ありがとうございます。', 'Understood. Thank you.', 'end']]],
      end: ['いいえ。ゆっくりしてください。', 'いいえ。ゆっくりしてください。', 'Not at all. Take your time.'],
    }]),

  chapter(16, '二人の練習', 'Practising together',
    { point: '〜て、〜 · 〜てから', explain: 'Join actions in order with the て-form: 起きて、顔を洗って、食べます. 〜てから = after doing: 食べてから、手伝います = after eating, I help.' }, `
    毎朝|まいあさ|every morning
    六時|ろくじ|six o'clock
    起きる|おきる|to get up, wake up
    顔|かお|face
    洗う|あらう|to wash
    朝ご飯|あさごはん|breakfast
    手伝う|てつだう|to help
    終わる|おわる|to end, finish
    来る|くる|to come
    二人|ふたり|two people
    また|また|again
    明るい|あかるい|bright
    金曜日|きんようび|Friday`, [
      N('Every morning I get up at six and wash my face.', ['毎朝|まいあさ|every morning', '、', '六時|ろくじ|six o\'clock', 'に||at', '起きて|おきて|get up, and', '、', '顔|かお|face', WO, '洗います|あらいます|wash']),
      N('After breakfast, I help in the shop.', ['朝ご飯|あさごはん|breakfast', WO, '食べてから|たべてから|after eating', '、', '店|みせ|shop', WO, '手伝います|てつだいます|help']),
      N('After school ends, Yuto comes to the river.', ['ユウトくん||Yuto', WA, '学校|がっこう|school', GA, '終わってから|おわってから|after (it) ends', '、', '川|かわ|river', 'へ||to', '来ます|きます|come']),
      N('The two of us sing, play guitar, and sing again.', ['二人|ふたり|two people', 'で||as (a group of)', '歌って|うたって|sing, and', '、', 'ギター||guitar', WO, '弾いて|ひいて|play, and', '、', 'また||again', '歌います|うたいます|sing']),
      N('Every night, the lamp gets a little brighter.', ['ランプ||lamp', WA, '毎晩|まいばん|every night', '、', '少しずつ|すこしずつ|little by little', '明るくなります|あかるくなります|gets brighter']),
      N("But on Friday morning, my voice won't come out.", ['でも||but', '、', '金曜日|きんようび|Friday', NO, '朝|あさ|morning', '、', '私|わたし|I', NO, '声|こえ|voice', GA, '出ません|でません|won\'t come out']),
    ], [
      ["What do they do after Yuto's school?", 'Practise at the river', 'Go to the temple', 'Eat ramen'],
      ['What happens on Friday morning?', "Mia's voice won't come out", 'The lamp breaks', 'Kuro runs away'],
    ], ['毎日のこと', 'Describe your day', 'Yuto', {
      a: ['ミアさんは毎朝、何をしますか？', 'ミアさんはまいあさ、なにをしますか？', 'What do you do every morning, Mia?', 'Link actions with the て-form: 起きて、洗って、食べます.', [
        ['起きて、顔を洗って、朝ご飯を食べます。', 'おきて、かおをあらって、あさごはんをたべます。', 'I get up, wash my face and eat breakfast.', 'b'],
        ['朝ご飯を食べてから、店を手伝います。', 'あさごはんをたべてから、みせをてつだいます。', 'After breakfast, I help in the shop.', 'b']]],
      b: ['僕は学校が終わってから、ここへ来ます。', 'ぼくはがっこうがおわってから、ここへきます。', 'After school, I come here.', 'Suggest a plan with 〜てから.', [
        ['じゃあ、少し休んでから、練習しましょう。', 'じゃあ、すこしやすんでから、れんしゅうしましょう。', "Then let's rest a bit, then practise.", 'c'],
        ['今日も一緒に歌って、ギターを弾きましょう。', 'きょうもいっしょにうたって、ギターをひきましょう。', "Let's sing and play guitar today too.", 'c']]],
      c: ['はい。…ランプ、毎晩明るくなっていますね。', 'はい。…ランプ、まいばんあかるくなっていますね。', "Yes. …The lamp is getting brighter every night, isn't it?"],
    }]),

  chapter(17, '声が出ない', 'No voice',
    { point: '〜から · 〜が', explain: '〜から gives a reason: 風邪ですから、休みます = I have a cold, so I\'ll rest. 〜が means "but": 出たいですが、声が出ません = I want to take part, but I have no voice.' }, `
    風邪|かぜ|a cold
    熱|ねつ|fever
    寝る|ねる|to sleep, go to bed
    持つ|もつ|to hold, carry, have
    部屋|へや|room
    休む|やすむ|to rest, take a day off
    怖い|こわい|scary, afraid
    明日|あした|tomorrow`, [
      mia("I have a cold, so my voice won't come out.", ['風邪|かぜ|a cold', DESU, 'から||so, because', '、', '声|こえ|voice', GA, '出ません|でません|won\'t come out']),
      ogawa('You have a fever, so please stay in bed today.', ['熱|ねつ|fever', GA, 'あります||have (things)', 'から||so, because', '、', '今日|きょう|today', WA, '寝てください|ねてください|please sleep']),
      mia("I want to be in the contest, but I have no voice.", ['大会|たいかい|contest', 'に||in', '出たい|でたい|want to take part', DESU, 'が||but', '、', '声|こえ|voice', GA, '出ません|でません|won\'t come out']),
      N('Yuto came to my room with his guitar.', ['ユウトくん||Yuto', WA, 'ギター||guitar', WO, '持って|もって|holding, and', '、', '私|わたし|I', NO, '部屋|へや|room', 'に||to', '来ました|きました|came']),
      yuto('Mia, please rest.', ['ミアさん||Mia', WA, '休んでください|やすんでください|please rest']),
      yuto("I'm scared, but tomorrow I'll sing.", ['怖い|こわい|scared', DESU, 'が||but', '、', '明日|あした|tomorrow', WA, '僕|ぼく|I (boys)', GA, '歌います|うたいます|will sing']),
    ], [
      ["Why can't Mia sing?", 'She has a cold', "She doesn't want to", 'She is busy'],
      ['Who will sing tomorrow?', 'Yuto', 'Mrs. Ogawa', 'Mr. Tanaka'],
    ], ['薬屋で', 'At the pharmacy', 'the pharmacist', {
      a: ['いらっしゃいませ。どうしましたか？', 'いらっしゃいませ。どうしましたか？', "Welcome. What's the matter?", 'Give a reason with から: 風邪ですから…', [
        ['風邪ですから、薬をください。', 'かぜですから、くすりをください。', "I have a cold, so some medicine, please.", 'b'],
        ['のどが痛いです。', 'のどがいたいです。', 'My throat hurts.', 'b']]],
      b: ['熱はありますか？', 'ねつはありますか？', 'Do you have a fever?', 'Use が for "but": 少しありますが、大丈夫です.', [
        ['少しありますが、大丈夫です。', 'すこしありますが、だいじょうぶです。', "A little, but I'm OK.", 'c'],
        ['いいえ、ありません。', 'いいえ、ありません。', "No, I don't.", 'c']]],
      c: ['この薬を飲んで、よく寝てくださいね。', 'このくすりをのんで、よくねてくださいね。', 'Take this medicine and get plenty of sleep.'],
    }]),

  chapter(18, '祭りの日', 'Festival day',
    { point: 'より · のほうが · 一番', explain: 'Compare two: 今年は去年より暑いです = this year is hotter than last year. Which one? AとBと、どちらが好きですか → Aのほうが好きです. The most: 一番.' }, `
    日|ひ|day
    今年|ことし|this year
    より|より|than
    多い|おおい|many, a lot
    どちら|どちら|which (of two)
    ほう|ほう|side, the one (comparing)
    置く|おく|to put, place
    一番|いちばん|the most, number one
    つぎ|つぎ|next`, [
      N("Saturday. It's festival day.", ['土曜日|どようび|Saturday', '、', '祭り|まつり|festival', NO, '日|ひ|day', DESU]),
      N("There are more people at this year's festival than last year.", ['今年|ことし|this year', NO, '祭り|まつり|festival', WA, '、', '去年|きょねん|last year', 'より||than', '人|ひと|people', GA, '多い|おおい|many', DESU]),
      mia('Takoyaki or shaved ice, which do you like?', ['たこ焼き|たこやき|takoyaki (octopus balls)', 'と||and', 'かき氷|かきごおり|shaved ice', 'と||and', '、', 'どちら||which (of two)', GA, '好き|すき|like', DESU, KA]),
      yuto('I like shaved ice better.', ['かき氷|かきごおり|shaved ice', NO, 'ほう||the one (comparing)', GA, '好き|すき|like', DESU]),
      N("Mrs. Ogawa put Grandpa's lamp on the stage.", ['小川さん|おがわさん|Mrs. Ogawa', WA, '、', 'おじいさん||grandpa', NO, 'ランプ||lamp', WO, 'ステージ||stage', 'に||on', '置きました|おきました|put, placed']),
      ogawa("It's the most precious lamp in the shop.", ['店|みせ|shop', 'で||in', '一番|いちばん|the most', '大切|たいせつ|precious', 'な||(joins a な-adjective to a noun)', 'ランプ||lamp', DESU]),
      host('Next up: Yuto!', ['つぎ||next', WA, '、', 'ユウトくん||Yuto', DESU, '！']),
    ], [
      ['Are there more people than last year?', 'Yes, more than last year', 'No, fewer', 'About the same'],
      ['Which does Yuto like better?', 'Shaved ice', 'Takoyaki', 'Ramen'],
    ], ['屋台で', 'At a festival stall', 'the stall keeper', {
      a: ['いらっしゃい！たこ焼きとかき氷、どちらがいいですか？', 'いらっしゃい！たこやきとかきごおり、どちらがいいですか？', 'Welcome! Takoyaki or shaved ice, which would you like?', 'Answer with 〜のほうがいいです.', [
        ['かき氷のほうがいいです。', 'かきごおりのほうがいいです。', 'Shaved ice, please.', 'b'],
        ['たこ焼きのほうがいいです。', 'たこやきのほうがいいです。', 'Takoyaki, please.', 'b']]],
      b: ['はい！今日は去年より暑いですね。', 'はい！きょうはきょねんよりあついですね。', "Here you go! It's hotter than last year today.", 'Agree with そうですね, or compare: 去年のほうが暑かったです.', [
        ['そうですね。去年より暑いです。', 'そうですね。きょねんよりあついです。', 'Yes, hotter than last year.', 'c'],
        ['いいえ、去年のほうが暑かったですよ。', 'いいえ、きょねんのほうがあつかったですよ。', 'No, last year was hotter.', 'c']]],
      c: ['祭りで一番人気は、歌の大会ですよ。楽しんでね！', 'まつりでいちばんにんきは、うたのたいかいですよ。たのしんでね！', 'The most popular thing at the festival is the song contest. Enjoy!'],
    }]),

  chapter(19, 'ともしびの歌', 'The lamplight song',
    { point: '〜前に · 〜後で · 〜とき', explain: 'Before: dictionary form + 前に (歌う前に). After: た-form + 後で (歌った後で). When: 〜とき (小さいとき = when I was little, 歌ったとき = when he sang).' }, `
    息|いき|breath
    する|する|to do
    全部|ぜんぶ|all, everything
    後で|あとで|after, later
    手|て|hand
    たたく|たたく|to hit, clap`, [
      N('Before singing, Yuto took a deep breath.', ['歌う|うたう|sing', '前に|まえに|before', '、', 'ユウトくん||Yuto', WA, '大きく|おおきく|big, deeply', '息|いき|breath', WO, 'しました||did, took']),
      yuto('When I was little, I liked this song the most.', ['小さい|ちいさい|little', 'とき||when', '、', 'この||this …', '歌|うた|song', GA, '一番|いちばん|the most', '好き|すき|like', 'でした||was']),
      N('When Yuto sang, the lamp shone brightly.', ['ユウトくん||Yuto', GA, '歌った|うたった|sang', 'とき||when', '、', 'ランプ||lamp', GA, '明るく|あかるく|brightly', '光りました|ひかりました|shone']),
      N('I sang along quietly too.', ['私|わたし|I', 'も||also, too', '小さい|ちいさい|small, quiet', '声|こえ|voice', 'で||with, in', '歌いました|うたいました|sang']),
      N('All the lamps in town lit up too.', ['町|まち|town', NO, 'ランプ||lamp', 'も||also', '、', '全部|ぜんぶ|all', 'つきました||lit up']),
      N('After the song, everyone clapped.', ['歌った|うたった|sang', '後で|あとで|after', '、', 'みんな||everyone', GA, '手|て|hand', WO, 'たたきました||clapped (hit)']),
      N('Mrs. Ogawa and Mr. Tanaka were both smiling.', ['小川さん|おがわさん|Mrs. Ogawa', 'も||also', '田中さん|たなかさん|Mr. Tanaka', 'も||also', '、', '笑っていました|わらっていました|were smiling']),
      host('And first place goes to…', ['一番|いちばん|first place', WA, '…']),
    ], [
      ['What happened when Yuto sang?', 'The lamp shone brightly', 'The lamp broke', 'It started to rain'],
      ['What did everyone do after the song?', 'Clapped', 'Went home', 'Left quietly'],
    ], ['歌った後で', 'After the performance', 'Yuto', {
      a: ['歌う前に、とても怖かったです。', 'うたうまえに、とてもこわかったです。', 'Before singing, I was really scared.', 'Praise him: 上手でした, or say what you felt with 〜とき.', [
        ['とても上手でしたよ！', 'とてもじょうずでしたよ！', 'You were really good!', 'b'],
        ['ランプが光ったとき、びっくりしました！', 'ランプがひかったとき、びっくりしました！', 'When the lamp lit up, I was amazed!', 'b']]],
      b: ['ありがとう。歌った後で、おじいさんの声が聞こえました。', 'ありがとう。うたったあとで、おじいさんのこえがきこえました。', "Thanks. After singing, I heard Grandpa's voice.", 'Share the feeling: よかったですね.', [
        ['よかったですね。', 'よかったですね。', "I'm so glad.", 'c'],
        ['おじいさんは、何と言いましたか？', 'おじいさんは、なんといいましたか？', 'What did Grandpa say?', 'c']]],
      c: ['「ありがとう」…と言いました。', '「ありがとう」…といいました。', 'He said… "Thank you."'],
    }]),

  chapter(20, 'これから', 'From now on',
    { point: '〜たり〜たりします · 〜つもりです', explain: 'List a few things you do: 歌ったり、弾いたりします = I sing, play and so on. A plan: dictionary form + つもりです: 来年も歌うつもりです = I plan to sing next year too.' }, `
    夏休み|なつやすみ|summer holidays
    お客さん|おきゃくさん|customer, guest
    来年|らいねん|next year
    つもり|つもり|plan, intention
    もっと|もっと|more
    あなた|あなた|you
    番|ばん|turn, number`, [
      N('First place went to Yuto.', ['一番|いちばん|first place', WA, 'ユウトくん||Yuto', 'でした||was']),
      N('Over the summer holidays, we sang, played guitar and more.', ['夏休み|なつやすみ|summer holidays', '、', '私たち|わたしたち|we', WA, '歌ったり|うたったり|singing (and so on)', '、', 'ギター||guitar', WO, '弾いたり|ひいたり|playing (and so on)', 'しました||did']),
      N('Lots of customers came to the shop.', ['店|みせ|shop', 'に||to', '、', 'お客さん|おきゃくさん|customer', GA, 'たくさん||a lot', '来ました|きました|came']),
      yuto('I plan to sing at the festival next year too.', ['来年|らいねん|next year', 'も||also, too', '祭り|まつり|festival', 'で||at', '歌う|うたう|sing', 'つもり||plan, intention', DESU]),
      mia('I plan to study more Japanese.', ['私|わたし|I', WA, 'もっと||more', '日本語|にほんご|Japanese', WO, '勉強する|べんきょうする|study', 'つもり||plan, intention', DESU]),
      N("Tomoshibi's lamps are still bright today.", ['ともしび||Tomoshibi', NO, 'ランプ||lamp', WA, '、', '今|いま|now', 'も||also, still', '明るい|あかるい|bright', DESU]),
      N("Next, it's your turn to sing.", ['つぎ||next', WA, '、', 'あなた||you', GA, '歌う|うたう|sing', '番|ばん|turn', DESU]),
    ], [
      ['Who came first in the contest?', 'Yuto', 'Mia', 'Nobody'],
      ['What does Mia plan to do?', 'Study more Japanese', 'Go back home', 'Open a shop'],
    ], ['これから', 'Talk about your plans', 'Mrs. Ogawa', {
      a: ['ミアさん、夏休みは何をしましたか？', 'ミアさん、なつやすみはなにをしましたか？', 'Mia, what did you do over the summer?', 'List a few things with 〜たり〜たりしました.', [
        ['歌ったり、ギターを聞いたりしました。', 'うたったり、ギターをきいたりしました。', 'I sang, listened to guitar and so on.', 'b'],
        ['店を手伝ったり、日本語を勉強したりしました。', 'みせをてつだったり、にほんごをべんきょうしたりしました。', 'I helped in the shop, studied Japanese and so on.', 'b']]],
      b: ['これから、どうするつもりですか？', 'これから、どうするつもりですか？', 'What do you plan to do from now on?', 'A plan: dictionary form + つもりです.', [
        ['もっと日本語を勉強するつもりです。', 'もっとにほんごをべんきょうするつもりです。', 'I plan to study more Japanese.', 'c'],
        ['来年も、祭りで歌うつもりです。', 'らいねんも、まつりでうたうつもりです。', 'I plan to sing at the festival next year too.', 'c']]],
      c: ['いいですね。ともしびのランプは、いつもミアさんを待っていますよ。', 'いいですね。ともしびのランプは、いつもミアさんをまっていますよ。', 'Wonderful. The lamps of Tomoshibi will always be waiting for you.'],
    }]),
];

// The chapter to read next: the first one not finished yet (-1 once the story is complete). Chapters unlock in order.
export const nextChapter = (done = []) => CHAPTERS.findIndex((ch) => !done.includes(ch.id));
export const unlocked = (i, done = []) => i === 0 || done.includes(CHAPTERS[i - 1].id);
// A saved word's example line: the first sentence of the chapter that uses it (dictionary forms may not appear as written).
export const lineFor = (ch, word) => ch.lines.find((l) => l.jp.includes(word.t));
