import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Chip, Quiz, Scroll, Screen, SpeakButton, T, TopBar } from '../../components/ui';
import { KANA_SETS, toKata } from '../../lib/n5';
import { say } from '../../lib/speech';
import { useSession } from '../../lib/session';
import { addDone, answered, bump, dayKey } from '../../lib/journey';
import { c } from '../../lib/theme';

const MODES = ['Chart', 'Read quiz', 'Listen quiz'];

// Hiragana / Katakana: tap the chart to hear each sound, then drill reading (kana → romaji) and listening (sound → kana).
export default function Kana() {
  const { script } = useLocalSearchParams();
  const kata = script === 'katakana';
  const [set, setSet] = useState('Basic');
  const [mode, setMode] = useState('Chart');
  const [heard, setHeard] = useState(null);
  const { track } = useSession();
  const onAnswer = (k, right) => track((p) => bump(answered(p, k.k, right), dayKey(), 'answers'));

  const rows = useMemo(() => KANA_SETS[set].map((row) => row.map((k) => k && { k: kata ? toKata(k.h) : k.h, r: k.r })), [set, kata]);
  const cells = useMemo(() => rows.flat().filter(Boolean), [rows]);
  // ぢ/づ sound the same as じ/ず, so the listening drill keeps one of each sound.
  const sounds = useMemo(() => cells.filter((k, i) => cells.findIndex((x) => x.r === k.r) === i), [cells]);

  return (
    <Screen>
      <TopBar title={kata ? 'Katakana' : 'Hiragana'} sub={kata ? 'カタカナ · for loanwords and names' : 'ひらがな · the first alphabet to learn'} />
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingTop: 6 }}>
          {MODES.map((m) => <Chip key={m} label={m} on={mode === m} onPress={() => setMode(m)} />)}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingTop: 8 }}>
          {Object.keys(KANA_SETS).map((s) => <Chip key={s} label={s} on={set === s} onPress={() => setSet(s)} />)}
        </ScrollView>
      </View>
      <Scroll>
        {mode === 'Chart' ? (
          <>
            <T size={13} color={c.muted}>{heard ? `${heard.k} is read “${heard.r}”` : 'Tap a letter to hear it.'}</T>
            <View style={{ gap: 6 }}>
              {rows.map((row, ri) => (
                <View key={ri} style={{ flexDirection: 'row', gap: 6 }}>
                  {row.map((k, ci) => (k ? (
                    <Pressable key={ci} onPress={() => { say(k.k); setHeard(k); }} accessibilityRole="button" accessibilityLabel={`${k.k}, ${k.r}`}
                      style={({ pressed }) => ({ flex: 1, minHeight: 64, borderRadius: 14, alignItems: 'center', justifyContent: 'center',
                        backgroundColor: heard?.k === k.k ? c.text : c.surface, borderWidth: 1, borderColor: heard?.k === k.k ? c.text : c.border, opacity: pressed ? 0.8 : 1 })}>
                      <T jp size={26} weight={700} color={heard?.k === k.k ? '#000000' : c.text}>{k.k}</T>
                      <T size={11} color={heard?.k === k.k ? c.cardMuted : c.muted}>{k.r}</T>
                    </Pressable>
                  ) : <View key={ci} style={{ flex: 1 }} />))}
                </View>
              ))}
            </View>
          </>
        ) : mode === 'Read quiz' ? (
          <Quiz items={cells} answer={(k) => k.r} onAnswer={onAnswer}
            prompt={(k) => <T jp size={72} weight={700}>{k.k}</T>}
            reveal={(k) => <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><SpeakButton text={k.k} /><T size={14} color={c.muted}>{k.k} = {k.r}</T></View>} />
        ) : (
          <Quiz items={sounds} answer={(k) => k.k} big onAnswer={onAnswer} onCard={(k) => say(k.k)}
            prompt={(k) => <><SpeakButton text={k.k} size={72} label="Play the sound again" /><T size={13} color={c.muted}>Which letter is this sound?</T></>}
            reveal={(k) => <T size={14} color={c.muted}>{k.k} = {k.r}</T>} />
        )}
      </Scroll>
    </Screen>
  );
}
