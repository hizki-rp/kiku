import { useCallback, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSession } from '../lib/session';
import { dueIn, isDue, nowS } from '../lib/srs';
import { BottomNav, Button, Empty, Icon, Scroll, Screen, Section, SpeakButton, T } from '../components/ui';
import { c } from '../lib/theme';

// My words · spaced-repetition review of every word saved or missed anywhere in the app.
export default function Words() {
  const { user, signOut, words, loadWords, reviewWord, updateWord, dueCount } = useSession();
  const guest = user?.role === 'guest';
  const [deck, setDeck] = useState(null);       // ids for this sitting, oldest due first; "again" cards come back a few cards later
  const [flipped, setFlipped] = useState(false);

  useFocusEffect(useCallback(() => { loadWords(); }, [loadWords]));
  useEffect(() => {
    if (words && !deck?.length) setDeck(words.filter((w) => isDue(w)).sort((a, b) => (a.due_at || 0) - (b.due_at || 0)).map((w) => w.id));
  }, [words]); // eslint-disable-line react-hooks/exhaustive-deps

  const card = words?.find((w) => w.id === deck?.[0]);
  const grade = (rating) => {
    reviewWord(card, rating);
    setDeck(([h, ...rest]) => (rating === 'again' ? [...rest.slice(0, 3), h, ...rest.slice(3)] : rest));
    setFlipped(false);
  };
  const learned = words?.filter((w) => w.known).length || 0;
  const next = words?.length ? words.reduce((a, b) => ((a.due_at || 0) <= (b.due_at || 0) ? a : b)) : null;
  // Marking a word learned by hand parks it for a month; unmarking brings it back now.
  const toggleKnown = (w) => updateWord(w, w.known
    ? { known: false, due_at: 0, interval_days: 0, reps: 0 }
    : { known: true, interval_days: 30, reps: Math.max(w.reps || 0, 2), due_at: nowS() + 30 * 86400 });

  return (
    <Screen>
      <View style={{ paddingHorizontal: 16, paddingTop: 20, gap: 4 }}>
        <T size={28} weight={900}>My words</T>
        <T size={14} color={c.muted}>{words ? `${dueCount} to review · ${words.length} saved · ${learned} learned` : 'Opening your notebook…'}</T>
      </View>
      <Scroll>
        {guest ? (
          <>
            <Empty title="Keep the words you learn" sub="Make a free account to save words and review them at the right time." />
            <Button label="Create a free account" onPress={signOut} />
          </>
        ) : card ? (
          <>
            <Pressable onPress={() => setFlipped(true)} disabled={flipped} accessibilityRole="button" accessibilityHint="Show the answer"
              style={{ minHeight: 260, borderRadius: 24, padding: 24, alignItems: 'center', justifyContent: 'center', gap: 8,
                backgroundColor: flipped ? c.text : c.lyricBg, borderWidth: 1, borderColor: flipped ? c.text : c.border }}>
              {flipped ? (
                <>
                  <T jp size={40} weight={700} color="#000000">{card.word}</T>
                  <T size={14} color={c.cardMuted}>{card.reading} · {card.romaji}</T>
                  <T size={20} weight={800} color="#000000" style={{ textAlign: 'center' }}>{card.meaning}</T>
                  {card.line_jp ? <T jp size={14} color={c.cardMuted} style={{ textAlign: 'center', marginTop: 8 }}>{card.line_jp}</T> : null}
                  {card.line_en ? <T size={13} color={c.cardMuted} style={{ textAlign: 'center' }}>{card.line_en}</T> : null}
                  {card.booth_name ? <T size={11} color={c.cardMuted}>from {card.booth_name}</T> : null}
                </>
              ) : (
                <>
                  <T jp size={56} weight={700}>{card.word}</T>
                  <T size={13} color={c.muted}>Do you remember it? Tap to check · {deck.length} left</T>
                </>
              )}
            </Pressable>
            {flipped ? (
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                <SpeakButton text={card.reading || card.word} size={48} label="Hear the word" />
                <Button kind="ghost" label="Again" onPress={() => grade('again')} style={{ flex: 1 }} />
                <Button label="Good" onPress={() => grade('good')} style={{ flex: 1 }} />
                <Button kind="outline" label="Easy" onPress={() => grade('easy')} style={{ flex: 1 }} />
              </View>
            ) : <Button kind="white" label="Show answer" onPress={() => setFlipped(true)} />}
          </>
        ) : words?.length ? (
          <>
            <Empty title="All caught up" sub={`Your next word comes back ${dueIn(next)}. Learn something new meanwhile.`} />
            <Button kind="ghost" icon="learn" label="Back to Learn" onPress={() => router.replace('/')} />
          </>
        ) : words ? (
          <Empty title="Your notebook is empty" sub="Tap any word in a song, story or kanji card and press the bookmark. Words you miss in quizzes land here too." />
        ) : null}

        {words?.length ? (
          <Section title="Saved words">
            {words.map((w) => (
              <Pressable key={w.id} onPress={() => toggleKnown(w)} accessibilityRole="checkbox" accessibilityState={{ checked: !!w.known }}
                accessibilityHint="Mark as learned"
                style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 16, paddingVertical: 10, paddingHorizontal: 14 }}>
                <T jp size={22} weight={700} style={{ minWidth: 56 }}>{w.word}</T>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <T size={14} weight={700} numberOfLines={1}>{w.meaning}</T>
                  <T size={12} color={c.muted} numberOfLines={1}>{w.reading} · review {dueIn(w)}</T>
                </View>
                <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center',
                  backgroundColor: w.known ? c.accent : 'transparent', borderWidth: 1, borderColor: w.known ? c.accent : c.border }}>
                  {w.known ? <Icon name="check" size={16} /> : null}
                </View>
              </Pressable>
            ))}
          </Section>
        ) : null}
      </Scroll>
      <BottomNav />
    </Screen>
  );
}
