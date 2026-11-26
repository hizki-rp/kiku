import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import * as Speech from 'expo-speech';
import { RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioPlayer, useAudioRecorder, useAudioRecorderState } from 'expo-audio';
import { Button, Chip, Icon, Scroll, Screen, T, TopBar } from '../components/ui';
import { CONVERSATIONS, PHRASES } from '../lib/n5';
import { say } from '../lib/speech';
import { useSession } from '../lib/session';
import { addDone, answered, bump, dayKey } from '../lib/journey';
import { c } from '../lib/theme';

// Speaking: Phrases (shadowing one line at a time) or Conversations (guided role-play).
export default function Speaking() {
  const [mode, setMode] = useState('Phrases');
  return (
    <Screen>
      <TopBar title="Speaking" sub={mode === 'Phrases' ? 'Listen, record yourself, compare' : 'Real situations, one reply at a time'} />
      <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingTop: 6 }}>
        {['Phrases', 'Conversations'].map((m) => <Chip key={m} label={m} on={mode === m} onPress={() => setMode(m)} />)}
      </View>
      {mode === 'Phrases' ? <Phrases /> : (
        <Scroll>
          {CONVERSATIONS.map((cv) => (
            <Pressable key={cv.id} onPress={() => router.push(`/conversation/${cv.id}`)} accessibilityRole="button"
              style={({ pressed }) => ({ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 16, padding: 14, opacity: pressed ? 0.85 : 1 })}>
              <View style={{ flex: 1, gap: 2 }}>
                <T jp size={20} weight={700}>{cv.title}</T>
                <T size={12} color={c.muted}>{cv.en} · with {cv.partner}</T>
              </View>
              <Icon name="mic" size={20} color={c.muted} />
            </Pressable>
          ))}
        </Scroll>
      )}
    </Screen>
  );
}

// Shadowing: hear the phrase, record yourself saying it, play both back and compare.
function Phrases() {
  const [i, setI] = useState(0);
  const [slow, setSlow] = useState(false);
  const [mine, setMine] = useState(null);       // uri of your recording of the current phrase
  const [err, setErr] = useState('');
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const rec = useAudioRecorderState(recorder);
  const player = useAudioPlayer(null);
  const p = PHRASES[i];
  const { track } = useSession();

  const stop = async () => {
    await recorder.stop();
    await setAudioModeAsync({ allowsRecording: false }).catch(() => {});   // iOS: back to the loudspeaker for playback
    setMine(recorder.uri);
    track((pr) => bump(addDone(pr, 'phrases', i), dayKey(), 'speaking'));
  };
  const record = async () => {
    setErr('');
    try {
      if (rec.isRecording) return await stop();
      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted) return setErr('Allow the microphone to record yourself.');
      Speech.stop(); player.pause();
      await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
    } catch (e) { setErr(`Could not record: ${e.message}`); }
  };
  const playMine = () => { if (!mine) return; Speech.stop(); player.replace(mine); player.play(); };
  const go = async (d) => {
    if (rec.isRecording) await stop().catch(() => {});
    setMine(null); setErr('');
    setI((n) => (n + d + PHRASES.length) % PHRASES.length);
  };

  return (
      <Scroll>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <T size={13} color={c.muted}>Phrase {i + 1} of {PHRASES.length}</T>
          <Chip label="Slow" on={slow} onPress={() => setSlow(!slow)} />
        </View>
        <View style={{ minHeight: 200, borderRadius: 24, backgroundColor: c.lyricBg, borderWidth: 1, borderColor: c.border, padding: 24, alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <T jp size={30} weight={700} style={{ textAlign: 'center' }}>{p.jp}</T>
          <T jp size={15} color={c.muted} style={{ textAlign: 'center' }}>{p.reading}</T>
          <T size={15} color={c.lyricEn} style={{ textAlign: 'center' }}>{p.en}</T>
        </View>
        <T size={13} color={c.muted}>1. Listen. 2. Record yourself saying it. 3. Play yours and compare. Repeat until they sound alike.</T>
        <Button kind="white" icon="speaker" label="Listen" onPress={() => say(p.jp, slow)} />
        <Button icon={rec.isRecording ? 'stop' : 'mic'} label={rec.isRecording ? `Stop · ${Math.floor((rec.durationMillis || 0) / 1000)}s` : mine ? 'Record again' : 'Record yourself'} onPress={record} />
        <Button kind="ghost" icon="play" label="Play my recording" onPress={playMine} disabled={!mine || rec.isRecording} />
        {err ? <T size={13} color={c.accentSoft}>{err}</T> : null}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Button kind="ghost" label="Previous" onPress={() => go(-1)} style={{ flex: 1 }} />
          <Button kind="ghost" label="Next phrase" onPress={() => go(1)} style={{ flex: 1 }} />
        </View>
        <T size={13} color={c.muted} style={{ textAlign: 'center' }}>Singing is speaking practice too.</T>
        <Button kind="outline" icon="songbook" label="Sing along in the Songbook" onPress={() => router.push('/songbook')} />
      </Scroll>
  );
}
