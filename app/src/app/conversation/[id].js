import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Empty, MeaningCard, Scroll, Screen, Section, SpeakButton, T, Toggle, TopBar } from '../../components/ui';
import { CONVERSATIONS } from '../../lib/n5';
import { CHAPTERS } from '../../lib/story';
import { say, sayAfter, useSavedWords } from '../../lib/speech';
import { useSession } from '../../lib/session';
import { addDone, answered, bump, dayKey } from '../../lib/journey';
import { c } from '../../lib/theme';

// A guided conversation: read the partner's line, say a reply out loud, tap it to hear the model, and the partner answers.
// Also plays each story chapter's scene (ids like ch3-scene).
const ALL = [...CONVERSATIONS, ...CHAPTERS.map((ch) => ch.scene)];
export default function Conversation() {
  const { id } = useLocalSearchParams();
  const cv = ALL.find((x) => x.id === id);
  const [log, setLog] = useState([]);           // [{ who: 'them' | 'you', ...line }]
  const [stepId, setStepId] = useState(cv?.start);
  const [showEn, setShowEn] = useState(true);
  const [msg, setMsg] = useState('');
  const { saved, save } = useSavedWords();
  const scroll = useRef(null);

  const begin = () => { setLog([{ who: 'them', ...cv.steps[cv.start] }]); setStepId(cv.start); setMsg(''); say(cv.steps[cv.start].jp); };
  useEffect(() => { if (cv) begin(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  const { track } = useSession();
  const finished = !!cv && !cv.steps[stepId]?.replies.length;
  useEffect(() => { if (finished) track((p) => bump(addDone(p, 'convos', cv.id), dayKey(), 'immersion')); }, [finished]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!cv) return <Screen><TopBar title="Conversation" /><Empty title="Conversation not found" /></Screen>;
  const step = cv.steps[stepId];
  const reply = (r) => {
    const next = cv.steps[r.next];
    setLog((l) => [...l, { who: 'you', ...r }, { who: 'them', ...next }]);
    setStepId(r.next);
    say(r.jp);           // your line, as a model to compare with what you just said
    sayAfter(next.jp);   // then the partner answers
  };
  const done = !step.replies.length;

  return (
    <Screen>
      <TopBar title={cv.title} sub={`${cv.en} · with ${cv.partner}`} right={<Toggle label="English" on={showEn} onPress={() => setShowEn(!showEn)} />} />
      <Scroll ref={scroll} onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}>
        {log.map((m, i) => (
          <View key={i} style={{ alignSelf: m.who === 'you' ? 'flex-end' : 'flex-start', maxWidth: '88%', flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
            <View style={{ flexShrink: 1, borderRadius: 18, padding: 12, gap: 2, backgroundColor: m.who === 'you' ? c.text : c.surface, borderWidth: 1, borderColor: m.who === 'you' ? c.text : c.border }}>
              <T jp size={18} weight={700} color={m.who === 'you' ? '#000000' : c.text}>{m.jp}</T>
              <T jp size={12} color={m.who === 'you' ? c.cardMuted : c.muted}>{m.reading}</T>
              {showEn ? <T size={13} color={m.who === 'you' ? c.cardMuted : c.lyricEn}>{m.en}</T> : null}
            </View>
            {m.who === 'them' ? <SpeakButton text={m.jp} size={36} label="Hear it again" /> : null}
          </View>
        ))}

        {done ? (
          <>
            <T size={18} weight={800} style={{ textAlign: 'center', marginTop: 8 }}>Well done!</T>
            {cv.takeaways.length ? (
              <Section title="Words to keep">
                <View style={{ marginHorizontal: -16 }}>
                  {cv.takeaways.map((t) => (
                    <MeaningCard key={t.t} word={{ ...t, note: `${t.line_jp} ${t.line_en}` }} saved={saved.has(t.t)}
                      onSave={async () => setMsg(await save(t, { line_jp: t.line_jp, line_en: t.line_en, booth_name: `Conversation · ${cv.en}` }))} />
                  ))}
                </View>
                {msg ? <T size={13} color={c.accentSoft}>{msg}</T> : null}
              </Section>
            ) : null}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button kind="ghost" label="Try again" onPress={begin} style={{ flex: 1 }} />
              <Button label={cv.chapter ? 'Back to the story' : 'More conversations'} onPress={() => router.back()} style={{ flex: 1 }} />
            </View>
          </>
        ) : (
          <Section title="Your turn · say it out loud, then tap">
            {step.tip ? <T size={12} color={c.muted}>{step.tip}</T> : null}
            {step.replies.map((r) => (
              <Pressable key={r.jp} onPress={() => reply(r)} accessibilityRole="button" accessibilityLabel={`${r.jp}, ${r.en}`}
                style={({ pressed }) => ({ borderRadius: 16, padding: 14, gap: 2, backgroundColor: c.surface, borderWidth: 1, borderColor: c.accent, opacity: pressed ? 0.8 : 1 })}>
                <T jp size={17} weight={700}>{r.jp}</T>
                <T jp size={12} color={c.muted}>{r.reading}</T>
                {showEn ? <T size={13} color={c.lyricEn}>{r.en}</T> : null}
              </Pressable>
            ))}
          </Section>
        )}
      </Scroll>
    </Screen>
  );
}
