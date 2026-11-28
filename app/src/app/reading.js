import { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Choices, Icon, LyricLine, MeaningCard, Scroll, Screen, Section, SpeakButton, T, Toggle, TopBar } from '../components/ui';
import { shuffle } from '../lib/n5';
import { CHAPTERS, lineFor, nextChapter, unlocked } from '../lib/story';
import { say, useSavedWords } from '../lib/speech';
import { api, useSession } from '../lib/session';
import { addDone, bump, dayKey } from '../lib/journey';
import { c } from '../lib/theme';

// The story: 20 chapters that unlock in order. Each one teaches a grammar point, saves its new words when finished,
// and leads to a scene to act out. /reading?ch=ch3 opens a chapter directly (from the Learn home).
export default function Story() {
  const { ch } = useLocalSearchParams();
  const { progress } = useSession();
  const [open, setOpen] = useState(() => CHAPTERS.find((x) => x.id === ch && unlocked(x.n - 1, progress.stories)) || null);
  if (open) return <Chapter key={open.id} ch={open} onBack={() => setOpen(null)} onNext={setOpen} />;

  const done = progress.stories;
  const next = nextChapter(done);
  return (
    <Screen>
      <TopBar title="The story" sub={next < 0 ? 'Finished · read any chapter again' : `ともしび · chapter ${next + 1} of ${CHAPTERS.length}`} />
      <Scroll>
        <T size={13} color={c.muted}>Mia arrives in a small Japanese town on a rainy night and finds an old lamp shop. Each chapter teaches one piece of N5 grammar.</T>
        {CHAPTERS.map((x, i) => {
          const canOpen = unlocked(i, done), finished = done.includes(x.id);
          return (
            <Pressable key={x.id} disabled={!canOpen} onPress={() => setOpen(x)} accessibilityRole="button"
              accessibilityLabel={`Chapter ${x.n}: ${x.en}. ${finished ? 'Finished' : canOpen ? x.grammar.point : 'Locked: finish the chapter before'}`}
              style={({ pressed }) => ({ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.surface, borderWidth: 1,
                borderColor: i === next ? c.accent : c.border, borderRadius: 16, padding: 14, opacity: !canOpen ? 0.45 : pressed ? 0.85 : 1 })}>
              <T size={13} weight={800} color={c.muted} style={{ width: 22, textAlign: 'center' }}>{x.n}</T>
              <View style={{ flex: 1, gap: 2 }}>
                <T jp size={19} weight={700}>{x.title}</T>
                <T size={12} color={c.muted}>{x.en} · {x.grammar.point}</T>
              </View>
              <Icon name={finished ? 'check' : canOpen ? 'learn' : 'lock'} size={20} color={finished ? c.accentSoft : c.muted} />
            </Pressable>
          );
        })}
      </Scroll>
    </Screen>
  );
}

function Chapter({ ch, onBack, onNext }) {
  const [showRuby, setShowRuby] = useState(true);
  const [showTr, setShowTr] = useState(false);
  const [sel, setSel] = useState(null);          // { key, word, line }
  const [answers, setAnswers] = useState({});
  const [msg, setMsg] = useState('');
  const { user, track, loadWords } = useSession();
  const { saved, save } = useSavedWords();
  // [question, right, ...wrong] → shuffled choices, fixed for this visit
  const qs = useMemo(() => ch.questions.map(([q, right, ...wrong]) => ({ q, right, choices: shuffle([right, ...wrong]) })), [ch]);
  const passed = qs.every((q, i) => answers[i] === q.right);
  const next = CHAPTERS[ch.n];   // the chapter after this one (n is 1-based)

  const guest = user?.role === 'guest';
  // Finishing: mark it done, and put its new words into My words (the review queue) in one go.
  useEffect(() => {
    if (!passed) return;
    track((p) => bump(addDone(p, 'stories', ch.id), dayKey(), 'immersion'));
    if (guest) return;
    const fresh = ch.words.filter((w) => !saved.has(w.t));
    if (!fresh.length) return;
    api('/words', { method: 'POST', body: { words: fresh.map((w) => {
      const l = lineFor(ch, w);
      return { word: w.t, reading: w.reading, romaji: w.romaji, meaning: w.meaning, line_jp: l?.jp || '', line_en: l?.en || '', booth_name: `Story · chapter ${ch.n}` };
    }) } })
      .then((r) => { loadWords(); track((p) => bump(p, dayKey(), 'newWords', fresh.length)); setMsg(`${r.saved} new word${r.saved === 1 ? '' : 's'} added to My words for review.`); })
      .catch((e) => setMsg(e.message));
  }, [passed]); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (li, wi) => { const w = ch.lines[li].words[wi]; setSel({ key: `${li}-${wi}`, word: w, line: ch.lines[li] }); say(w.say); };

  return (
    <Screen>
      <TopBar title={`${ch.n}. ${ch.title}`} sub={ch.en} onBack={onBack}
        right={<SpeakButton text={ch.lines.map((l) => l.jp).join('。')} label="Read the whole chapter aloud" />} />
      <Scroll>
        <View style={{ backgroundColor: c.surface, borderWidth: 1, borderColor: c.accent, borderRadius: 16, padding: 14, gap: 4 }}>
          <T size={12} weight={800} color={c.accentSoft}>GRAMMAR IN THIS CHAPTER</T>
          <T jp size={18} weight={800}>{ch.grammar.point}</T>
          <T size={13} color={c.lyricEn} style={{ lineHeight: 19 }}>{ch.grammar.explain}</T>
        </View>
        <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end' }}>
          <Toggle label="Furigana" on={showRuby} onPress={() => setShowRuby(!showRuby)} />
          <Toggle label="English" on={showTr} onPress={() => setShowTr(!showTr)} />
        </View>
        <View style={{ backgroundColor: c.lyricBg, borderWidth: 1, borderColor: c.border, borderRadius: 20, padding: 14, gap: 16 }}>
          {ch.lines.map((l, li) => (
            <View key={li} style={{ gap: 2 }}>
              {l.who ? <T size={11} weight={800} color={c.accentSoft}>{l.who}</T> : null}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <LyricLine line={l} state="read" showRuby={showRuby} showTr={showTr} isSelected={(wi) => sel?.key === `${li}-${wi}`} onPick={(wi) => pick(li, wi)} />
                </View>
                <SpeakButton text={l.jp} size={36} label="Read this sentence aloud" />
              </View>
            </View>
          ))}
        </View>
        <Section title={`New words (${ch.words.length}) · tap to hear`}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {ch.words.map((w) => (
              <Pressable key={w.t} onPress={() => say(w.reading)} accessibilityRole="button" accessibilityLabel={`${w.t}, ${w.romaji}, ${w.meaning}`}
                style={{ minHeight: 44, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, borderWidth: 1, borderColor: saved.has(w.t) ? c.accent : c.border, backgroundColor: c.surface, justifyContent: 'center' }}>
                <T jp size={16} weight={700}>{w.t}</T>
                <T size={11} color={c.muted}>{w.meaning}</T>
              </Pressable>
            ))}
          </View>
          <T size={12} color={c.muted}>Finish the chapter and these go to My words for review.</T>
        </Section>
        <Section title="Check your understanding">
          {qs.map((q, qi) => (
            <View key={qi} style={{ gap: 8 }}>
              <T size={15} weight={700}>{q.q}</T>
              <Choices choices={q.choices} right={q.right} picked={answers[qi]} onPick={(a) => setAnswers((s) => ({ ...s, [qi]: a }))} />
            </View>
          ))}
          {Object.keys(answers).length === qs.length && !passed
            ? <Button kind="ghost" label="Try the questions again" onPress={() => setAnswers({})} /> : null}
        </Section>
        {passed ? (
          <View style={{ backgroundColor: c.surface, borderWidth: 1, borderColor: c.accent, borderRadius: 20, padding: 16, gap: 10 }}>
            <T size={18} weight={900}>Chapter {ch.n} done!</T>
            {guest ? <T size={13} color={c.accentSoft}>Make a free account to keep this chapter’s words in My words.</T> : null}
            {msg ? <T size={13} color={c.accentSoft}>{msg}</T> : null}
            <Button icon="mic" label={`Act out the scene: ${ch.scene.en}`} onPress={() => router.push(`/conversation/${ch.scene.id}`)} />
            {next ? <Button kind="ghost" label={`Next: ${next.n}. ${next.title} · ${next.en}`} onPress={() => onNext(next)} />
              : <Button kind="ghost" label="Your turn: sing in a booth" onPress={() => router.push('/booths')} />}
          </View>
        ) : null}
      </Scroll>
      {sel ? (
        <View style={{ paddingBottom: 12 }}>
          <MeaningCard word={sel.word} saved={saved.has(sel.word.t)}
            onSave={async () => setMsg(await save(sel.word, { line_jp: sel.line.jp, line_en: sel.line.en, booth_name: `Story · chapter ${ch.n}` }))} />
          {msg && !passed ? <T size={13} color={c.accentSoft} style={{ marginHorizontal: 16, marginTop: 6 }}>{msg}</T> : null}
        </View>
      ) : null}
    </Screen>
  );
}
