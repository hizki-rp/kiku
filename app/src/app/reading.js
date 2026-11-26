import { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Icon, LyricLine, MeaningCard, Scroll, Screen, Section, SpeakButton, T, Toggle, TopBar } from '../components/ui';
import { shuffle, STORIES } from '../lib/n5';
import { say, useSavedWords } from '../lib/speech';
import { useSession } from '../lib/session';
import { addDone, answered, bump, dayKey } from '../lib/journey';
import { c } from '../lib/theme';

// Reading: short N5 stories. Furigana and English can be hidden; tap any word for its meaning and sound.
export default function Reading() {
  const [story, setStory] = useState(null);
  if (!story) {
    return (
      <Screen>
        <TopBar title="Reading" sub="Short N5 stories" />
        <Scroll>
          {STORIES.map((s) => (
            <Pressable key={s.id} onPress={() => setStory(s)} accessibilityRole="button"
              style={({ pressed }) => ({ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 16, padding: 14, opacity: pressed ? 0.85 : 1 })}>
              <View style={{ flex: 1, gap: 2 }}>
                <T jp size={20} weight={700}>{s.title}</T>
                <T size={12} color={c.muted}>{s.en} · {s.lines.length} sentences · {s.questions.length} questions</T>
              </View>
              <Icon name="learn" size={20} color={c.muted} />
            </Pressable>
          ))}
        </Scroll>
      </Screen>
    );
  }
  return <Story story={story} onBack={() => setStory(null)} />;
}

function Story({ story, onBack }) {
  const [showRuby, setShowRuby] = useState(true);
  const [showTr, setShowTr] = useState(false);
  const [sel, setSel] = useState(null);          // { key, word }
  const [answers, setAnswers] = useState({});
  const { track } = useSession();
  const [msg, setMsg] = useState('');
  const { saved, save } = useSavedWords();
  // [question, right, ...wrong] → shuffled choices, fixed for this visit
  const qs = useMemo(() => story.questions.map(([q, right, ...wrong]) => ({ q, right, choices: shuffle([right, ...wrong]) })), [story]);

  const passed = qs.every((q, i) => answers[i] === q.right);
  useEffect(() => { if (passed) track((p) => bump(addDone(p, 'stories', story.id), dayKey(), 'immersion')); }, [passed]); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (li, wi) => { const w = story.lines[li].words[wi]; setSel({ key: `${li}-${wi}`, word: w, line: story.lines[li] }); setMsg(''); say(w.say); };

  return (
    <Screen>
      <TopBar title={story.title} sub={story.en} onBack={onBack}
        right={<SpeakButton text={story.lines.map((l) => l.jp).join('。')} label="Read the whole story aloud" />} />
      <Scroll>
        <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end' }}>
          <Toggle label="Furigana" on={showRuby} onPress={() => setShowRuby(!showRuby)} />
          <Toggle label="English" on={showTr} onPress={() => setShowTr(!showTr)} />
        </View>
        <View style={{ backgroundColor: c.lyricBg, borderWidth: 1, borderColor: c.border, borderRadius: 20, padding: 14, gap: 16 }}>
          {story.lines.map((l, li) => (
            <View key={li} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <LyricLine line={l} state="read" showRuby={showRuby} showTr={showTr} isSelected={(wi) => sel?.key === `${li}-${wi}`} onPick={(wi) => pick(li, wi)} />
              </View>
              <SpeakButton text={l.jp} size={36} label="Read this sentence aloud" />
            </View>
          ))}
        </View>
        <Section title="Check your understanding">
          {qs.map((q, qi) => (
            <View key={qi} style={{ gap: 8 }}>
              <T size={15} weight={700}>{q.q}</T>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {q.choices.map((ch) => {
                  const done = answers[qi] != null;
                  const state = !done ? null : ch === q.right ? 'right' : ch === answers[qi] ? 'wrong' : null;
                  return (
                    <Pressable key={ch} onPress={() => !done && setAnswers((a) => ({ ...a, [qi]: ch }))} accessibilityRole="button"
                      accessibilityLabel={state ? `${ch}, ${state === 'right' ? 'correct' : 'wrong'}` : ch}
                      style={{ minHeight: 44, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1, justifyContent: 'center',
                        backgroundColor: state === 'right' ? c.text : state === 'wrong' ? c.accent : c.surface,
                        borderColor: state === 'right' ? c.text : state === 'wrong' ? c.accent : c.border }}>
                      <T size={14} weight={state ? 700 : 400} color={state === 'right' ? '#000000' : c.text}>{ch}</T>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))}
        </Section>
      </Scroll>
      {sel ? (
        <View style={{ paddingBottom: 12 }}>
          <MeaningCard word={sel.word} saved={saved.has(sel.word.t)}
            onSave={async () => setMsg(await save(sel.word, { line_jp: sel.line.jp, line_en: sel.line.en, booth_name: 'Reading' }))} />
          {msg ? <T size={13} color={c.accentSoft} style={{ marginHorizontal: 16, marginTop: 6 }}>{msg}</T> : null}
        </View>
      ) : null}
    </Screen>
  );
}
