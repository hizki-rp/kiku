import { useState } from 'react';
import { View } from 'react-native';
import { Button, Choices, Scroll, Screen, SpeakButton, T, TopBar } from '../components/ui';
import { Bar } from '../components/journey';
import { makeTest, PASS, score } from '../lib/mock';
import { useSession } from '../lib/session';
import { bump, dayKey, RULES } from '../lib/journey';
import { c } from '../lib/theme';

// Practice test in the JLPT N5 format: 14 questions, a fresh mix every time, scored out of 180 like the real exam.
// The best score feeds the "ready for the N5" number.
export default function Practice() {
  const { progress, track } = useSession();
  const [qs, setQs] = useState(makeTest);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const left = qs.length - Object.keys(answers).length;

  const finish = () => {
    const r = score(qs, answers);
    setResult(r);
    track((p) => bump({ ...p, test: Math.max(p.test || 0, r.total) }, dayKey(), 'answers', qs.length));
  };
  const again = () => { setQs(makeTest()); setAnswers({}); setResult(null); };

  return (
    <Screen>
      <TopBar title="Practice test" sub={`JLPT N5 style · ${qs.length} questions · about 5 minutes`} />
      <Scroll>
        <T size={13} color={c.muted} style={{ lineHeight: 19 }}>
          Same parts as the real exam: vocabulary, grammar, reading and listening. Scored out of 180; the real pass mark is {PASS.total}.
          {progress.test ? ` Your best so far: ${progress.test}.` : ''}
        </T>
        {qs.map((q, i) => (
          <View key={`${q.section}-${i}`} style={{ gap: 8 }}>
            {i === 0 || qs[i - 1].section !== q.section ? <T jp size={13} weight={800} color={c.accentSoft} style={{ marginTop: 8 }}>{q.section}</T> : null}
            <View style={{ backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 16, padding: 14, gap: 10 }}>
              <T size={12} color={c.muted}>{i + 1}.</T>
              {q.section.startsWith('読解') ? <T jp size={16} style={{ lineHeight: 26 }}>{q.ask}</T> : <T size={14} weight={700}>{q.ask}</T>}
              {q.say ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <SpeakButton text={q.say} label="Play the question" />
                  <T size={13} color={c.muted}>{answers[i] != null ? q.say : 'Tap to listen (as many times as you like)'}</T>
                </View>
              ) : null}
              {q.jp ? <T jp size={q.section.startsWith('文字') ? 26 : 18} weight={700}>{q.jp}</T> : null}
              {q.gloss ? <T size={12} color={c.muted}>{q.gloss}</T> : null}
              <Choices jp choices={q.choices} right={q.right} picked={answers[i]} onPick={(a) => setAnswers((s) => ({ ...s, [i]: a }))} />
            </View>
          </View>
        ))}
        {result ? <Result r={result} best={Math.max(progress.test || 0, result.total)} onAgain={again} /> : (
          <Button label={left ? `See my score (${left} left unanswered)` : 'See my score'} onPress={finish} />
        )}
      </Scroll>
    </Screen>
  );
}

function Result({ r, best, onAgain }) {
  return (
    <View style={{ backgroundColor: c.lyricBg, borderWidth: 1, borderColor: r.pass ? c.accent : c.border, borderRadius: 24, padding: 18, gap: 10 }}>
      <T size={13} color={c.muted}>Your score</T>
      <T size={40} weight={900}>{r.total} <T size={18} color={c.muted}>/ 180</T></T>
      <Bar ratio={r.total / 180} />
      <T size={14} weight={700}>{r.pass ? 'That would pass the N5.' : 'Not a pass yet. Every chapter and review moves this up.'}</T>
      <T size={12} color={c.muted}>Vocabulary, grammar and reading {r.knowledge}/120 (need {PASS.knowledge}) · Listening {r.listening}/60 (need {PASS.listening}) · Pass mark {PASS.total}</T>
      <T size={12} color={c.muted}>Best so far: {best}. Reaching {RULES.testTarget} counts this part of your N5 journey as done.</T>
      <Button label="Take a new test" onPress={onAgain} />
    </View>
  );
}
