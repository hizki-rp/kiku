import { useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Chip, MeaningCard, Quiz, Screen, SpeakButton, T, TopBar } from '../components/ui';
import { KANJI } from '../lib/n5';
import { say, useSavedWords } from '../lib/speech';
import { useSession } from '../lib/session';
import { addDone, answered, bump, dayKey } from '../lib/journey';
import { c } from '../lib/theme';

const MODES = ['All kanji', 'Meaning quiz', 'Reading quiz'];

const Readings = ({ k }) => (
  <View style={{ alignItems: 'center', gap: 2 }}>
    <T size={13} color={c.muted}>on <T jp size={14}>{k.on}</T> · kun <T jp size={14}>{k.kun}</T></T>
    <T size={13} color={c.muted}><T jp size={14}>{k.ex.t}</T> ({k.ex.reading}) {k.ex.meaning}</T>
  </View>
);

// Kanji: browse the N5 set (tap for readings, an example word and its sound), then drill meanings and readings.
export default function Kanji() {
  const [mode, setMode] = useState('All kanji');
  const [sel, setSel] = useState(KANJI[0]);
  const [msg, setMsg] = useState('');
  const { saved, save } = useSavedWords();
  const { user, track } = useSession();
  const onAnswer = (k, right) => track((p) => bump(answered(p, k.k, right), dayKey(), 'answers'));
  const miss = user?.role === 'guest' ? undefined : (k) => save(k.ex, { missed: true, booth_name: 'Kanji quiz' });
  const scroll = useRef(null);

  const open = (k) => { setSel(k); setMsg(''); say(k.ex.reading); scroll.current?.scrollTo({ y: 0, animated: true }); };

  return (
    <Screen>
      <TopBar title="Kanji" sub={`${KANJI.length} JLPT N5 kanji`} />
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingTop: 6 }}>
          {MODES.map((m) => <Chip key={m} label={m} on={mode === m} onPress={() => setMode(m)} />)}
        </ScrollView>
      </View>
      <ScrollView ref={scroll} contentContainerStyle={{ paddingVertical: 16, gap: 16 }} keyboardShouldPersistTaps="handled">
        {mode === 'All kanji' ? (
          <>
            <View style={{ marginHorizontal: 16, borderRadius: 24, backgroundColor: c.lyricBg, borderWidth: 1, borderColor: c.border, padding: 20, alignItems: 'center', gap: 6 }}>
              <T jp size={80} weight={700}>{sel.k}</T>
              <T size={18} weight={800}>{sel.meaning}</T>
              <Readings k={sel} />
            </View>
            <View style={{ marginTop: -4 }}>
              <MeaningCard word={sel.ex} saved={saved.has(sel.ex.t)} onSave={async () => setMsg(await save(sel.ex))} />
              {msg ? <T size={13} color={c.accentSoft} style={{ marginHorizontal: 16, marginTop: 8 }}>{msg}</T> : null}
            </View>
            <View style={{ marginHorizontal: 16, flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {KANJI.map((k) => (
                <Pressable key={k.k} onPress={() => open(k)} accessibilityRole="button" accessibilityLabel={`${k.k}, ${k.meaning}`}
                  style={({ pressed }) => ({ width: 56, height: 56, borderRadius: 14, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.8 : 1,
                    backgroundColor: sel.k === k.k ? c.text : c.surface, borderWidth: 1, borderColor: sel.k === k.k ? c.text : c.border })}>
                  <T jp size={26} weight={700} color={sel.k === k.k ? '#000000' : c.text}>{k.k}</T>
                </Pressable>
              ))}
            </View>
          </>
        ) : (
          <View style={{ marginHorizontal: 16 }}>
            {mode === 'Meaning quiz' ? (
              <Quiz key="meaning" items={KANJI} answer={(k) => k.meaning} onMiss={miss} onAnswer={onAnswer}
                prompt={(k) => <><T jp size={80} weight={700}>{k.k}</T><T size={13} color={c.muted}>What does it mean?</T></>}
                reveal={(k) => <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, justifyContent: 'center' }}><SpeakButton text={k.ex.reading} /><Readings k={k} /></View>} />
            ) : (
              <Quiz key="reading" items={KANJI} answer={(k) => k.ex.reading} big onMiss={miss} onAnswer={onAnswer}
                prompt={(k) => <><T jp size={52} weight={700}>{k.ex.t}</T><T size={13} color={c.muted}>How is it read?</T></>}
                reveal={(k) => <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, justifyContent: 'center' }}><SpeakButton text={k.ex.reading} /><T size={14} color={c.muted}>{k.ex.romaji} · {k.ex.meaning}</T></View>} />
            )}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}
