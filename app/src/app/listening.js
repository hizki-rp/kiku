import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Chip, MeaningCard, Quiz, Scroll, Screen, SpeakButton, T, TopBar } from '../components/ui';
import { PHRASES, VOCAB } from '../lib/n5';
import { CHAPTERS } from '../lib/story';
import { say, useSavedWords } from '../lib/speech';
import { useSession } from '../lib/session';
import { bump, dayKey } from '../lib/journey';
import { c } from '../lib/theme';

// Listening: hear a word or sentence (no text shown), pick what it means. Words you saved from songs join the word drill.
export default function Listening() {
  const [mode, setMode] = useState('Words');
  const [slow, setSlow] = useState(false);
  const [msg, setMsg] = useState('');
  const { saved, list, save } = useSavedWords();
  const { user, track } = useSession();
  const onAnswer = () => track((p) => bump(p, dayKey(), 'answers'));

  const words = useMemo(() => {
    const mine = list.filter((w) => w.reading && w.meaning).map((w) => ({ t: w.word, reading: w.reading, romaji: w.romaji, meaning: w.meaning }));
    const byWord = new Map([...VOCAB, ...mine].map((w) => [w.t, w]));
    return [...byWord.values()];
  }, [list.length > 0]); // eslint-disable-line react-hooks/exhaustive-deps -- built once My words arrive; saving a missed word must not restart the drill
  const sentences = useMemo(() => [...PHRASES, ...CHAPTERS.flatMap((s) => s.lines)], []);

  return (
    <Screen>
      <TopBar title="Listening" sub={mode === 'Words' ? `${words.length} words · your saved song words included` : `${sentences.length} sentences`} />
      <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 6 }}>
        <Chip label="Words" on={mode === 'Words'} onPress={() => setMode('Words')} />
        <Chip label="Sentences" on={mode === 'Sentences'} onPress={() => setMode('Sentences')} />
        <View style={{ flex: 1 }} />
        <Chip label="Slow" on={slow} onPress={() => setSlow(!slow)} />
      </View>
      <Scroll>
        {mode === 'Words' ? (
          <Quiz key="words" items={words} answer={(w) => w.meaning} onAnswer={onAnswer} onCard={(w) => { setMsg(''); say(w.reading, slow); }}
            onMiss={user?.role === 'guest' ? undefined : (w) => save(w, { missed: true, booth_name: 'Listening' })}
            prompt={(w) => <><SpeakButton text={w.reading} slow={slow} size={72} label="Play the word again" /><T size={13} color={c.muted}>What does this word mean?</T></>}
            reveal={(w) => (
              <View style={{ marginHorizontal: -16 }}>
                <MeaningCard word={w} saved={saved.has(w.t)} onSave={async () => setMsg(await save(w, { booth_name: 'Listening' }))} />
                {msg ? <T size={13} color={c.accentSoft} style={{ marginHorizontal: 16, marginTop: 8 }}>{msg}</T> : null}
              </View>
            )} />
        ) : (
          <Quiz key="sentences" items={sentences} answer={(s) => s.en} onAnswer={onAnswer} onCard={(s) => say(s.jp, slow)}
            prompt={(s) => <><SpeakButton text={s.jp} slow={slow} size={72} label="Play the sentence again" /><T size={13} color={c.muted}>What did you hear?</T></>}
            reveal={(s) => (
              <View style={{ alignItems: 'center', gap: 4 }}>
                <T jp size={22} weight={700} style={{ textAlign: 'center' }}>{s.jp}</T>
                {s.reading ? <T jp size={14} color={c.muted} style={{ textAlign: 'center' }}>{s.reading}</T> : null}
              </View>
            )} />
        )}
      </Scroll>
    </Screen>
  );
}
