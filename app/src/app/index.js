import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { BottomNav, Button, Icon, Scroll, Screen, Section, T } from '../components/ui';
import { Bar, GoalPicker, MissionCard } from '../components/journey';
import { useJourney } from '../lib/useJourney';
import { KANJI } from '../lib/n5';
import { CHAPTERS, nextChapter } from '../lib/story';
import { useSession } from '../lib/session';
import { c } from '../lib/theme';

// Learn · JLPT N5 home. Study here, learn songs in the Songbook, sing them with friends in Booths.
const STUDY = [
  { href: '/kana/hiragana', glyph: 'あ', title: 'Hiragana', sub: 'The 46 basic sounds, plus dakuten and combos' },
  { href: '/kana/katakana', glyph: 'ア', title: 'Katakana', sub: 'The same sounds, used for words from other languages' },
  { href: '/kanji', glyph: '日', title: 'Kanji', sub: `${KANJI.length} N5 kanji with their readings` },
  { href: '/listening', icon: 'headphones', title: 'Listening', sub: 'Hear a word or sentence, then pick what it means' },
  { href: '/speaking', icon: 'mic', title: 'Speaking', sub: 'Listen, record yourself, then compare' },
  { href: '/practice', icon: 'flag', title: 'Practice test', sub: 'JLPT N5 style, about 5 minutes' },
];
const PRACTISE = [
  { href: '/songbook', icon: 'songbook', title: 'Learn a song', sub: 'Tap any lyric to see what it means, and save its words' },
  { href: '/booths', icon: 'booths', title: 'Sing with friends', sub: 'Karaoke booths with voice and chat' },
];

function Card({ item, wide }) {
  return (
    <Pressable onPress={() => router.push(item.href)} accessibilityRole="button" accessibilityLabel={`${item.title}. ${item.sub}`}
      style={({ pressed }) => ({ ...(wide ? null : { flexBasis: '45%', flexGrow: 1 }), minHeight: wide ? 72 : 150, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border,
        borderRadius: 20, padding: 14, gap: 10, flexDirection: wide ? 'row' : 'column', alignItems: wide ? 'center' : 'flex-start', opacity: pressed ? 0.85 : 1 })}>
      <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: wide ? c.surface2 : c.accent, alignItems: 'center', justifyContent: 'center' }}>
        {item.glyph ? <T jp size={26} weight={700}>{item.glyph}</T> : <Icon name={item.icon} size={22} color={wide ? c.accentSoft : c.text} />}
      </View>
      <View style={{ flex: wide ? 1 : undefined, gap: 2 }}>
        <T size={16} weight={800}>{item.title}</T>
        <T size={12} color={c.muted}>{item.sub}</T>
      </View>
    </Pressable>
  );
}

// Until there's a plan: one small card to choose a finish line and daily time (skippable: the mission works without it).
function GoalSetup() {
  const { progress, progressReady, track } = useSession();
  const [plan, setPlan] = useState(null);
  if (!progressReady || progress.plan) return null;
  return (
    <View style={{ backgroundColor: c.surface, borderWidth: 1, borderColor: c.accent, borderRadius: 20, padding: 16, gap: 12 }}>
      <View style={{ gap: 2 }}>
        <T size={17} weight={800}>Set your N5 goal</T>
        <T size={12} color={c.muted}>We'll size each day's mission to fit. You can change it any time.</T>
      </View>
      <GoalPicker plan={plan} onPick={setPlan} />
      <Button label="Start my plan" disabled={!plan} onPress={() => track((p) => ({ ...p, plan }))} />
    </View>
  );
}

function JourneyCard() {
  const { c: list, ms, next } = useJourney();
  const stage = next ? ms.indexOf(next) + 1 : ms.length;
  return (
    <Pressable onPress={() => router.push('/journey')} accessibilityRole="button" accessibilityLabel={`You're ${list.pct} percent ready for the JLPT N5`}
      style={({ pressed }) => ({ backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 20, padding: 14, gap: 8, opacity: pressed ? 0.85 : 1 })}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <T size={15} weight={800}>{`You're ${list.pct}% ready for the N5`}</T>
        <Icon name="flag" size={18} color={c.muted} />
      </View>
      <Bar ratio={list.pct / 100} />
      <T size={12} color={c.muted}>{next ? `Stage ${stage} of ${ms.length}: ${next.title} · ${Math.round(next.ratio * 100)}%` : 'N5 complete! Next: the N4 bridge'}</T>
    </Pressable>
  );
}

// The story is the main path: the next chapter, one tap away.
function StoryCard() {
  const { progress } = useSession();
  const i = nextChapter(progress.stories);
  const ch = CHAPTERS[i < 0 ? 0 : i];
  return (
    <Pressable onPress={() => router.push(i < 0 ? '/reading' : `/reading?ch=${ch.id}`)} accessibilityRole="button"
      accessibilityLabel={i < 0 ? 'The story: finished. Read it again' : `The story, chapter ${ch.n}: ${ch.en}`}
      style={({ pressed }) => ({ backgroundColor: c.surface, borderWidth: 1, borderColor: c.accent, borderRadius: 20, padding: 16, gap: 6, opacity: pressed ? 0.85 : 1 })}>
      <T size={12} weight={800} color={c.accentSoft}>{i < 0 ? 'THE STORY · FINISHED' : `THE STORY · CHAPTER ${ch.n} OF ${CHAPTERS.length}`}</T>
      <T jp size={22} weight={800}>{i < 0 ? 'ともしび' : ch.title}</T>
      <T size={13} color={c.muted}>{i < 0 ? 'Read any chapter again, or sing in a booth.' : `${ch.en} · learn ${ch.grammar.point}`}</T>
      <Bar ratio={(i < 0 ? CHAPTERS.length : i) / CHAPTERS.length} />
      <T size={14} weight={800} style={{ marginTop: 4 }}>{i < 0 ? 'Open the story' : i === 0 ? 'Start the story →' : 'Continue →'}</T>
    </Pressable>
  );
}

// The lamp stays lit while you keep practising (rest days and freezes keep it going through a missed day).
function Streak() {
  const { streak } = useJourney();
  if (!streak.days) return null;
  return (
    <View accessibilityLabel={`${streak.days}-day streak${streak.freezes ? `, ${streak.freezes} freeze${streak.freezes > 1 ? 's' : ''} saved` : ''}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 4, height: 32, paddingHorizontal: 10, borderRadius: 16, backgroundColor: c.surface, borderWidth: 1, borderColor: streak.practisedToday ? c.accent : c.border }}>
      <Icon name="lamp" size={16} color={streak.practisedToday ? c.accentSoft : c.muted} />
      <T size={13} weight={800}>{streak.days}</T>
    </View>
  );
}

export default function Learn() {
  return (
    <Screen>
      <View style={{ paddingHorizontal: 16, paddingTop: 20, gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <T size={28} weight={900} style={{ flex: 1 }}>Learn Japanese</T>
          <Streak />
          <Pressable onPress={() => router.push('/reminders')} accessibilityRole="button" accessibilityLabel="Daily reminder settings"
            style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="bell" size={22} />
          </Pressable>
        </View>
        <T size={14} color={c.muted}>JLPT N5 · follow the story, learn songs, then sing them with friends.</T>
      </View>
      <Scroll>
        <GoalSetup />
        <StoryCard />
        <MissionCard />
        <JourneyCard />
        <Section title="Study">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {STUDY.map((s) => <Card key={s.href} item={s} />)}
          </View>
        </Section>
        <Section title="Practise with music">
          {PRACTISE.map((s) => <Card key={s.href} item={s} wide />)}
        </Section>
      </Scroll>
      <BottomNav />
    </Screen>
  );
}
