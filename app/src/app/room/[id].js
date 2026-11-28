import { useEffect, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, Share, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SITE_URL, useSession } from '../../lib/session';
import { useBooth } from '../../lib/booth';
import { useSavedWords } from '../../lib/speech';
import { lyricAt, mmss } from '../../lib/lyrics';
import { AvatarStack, Button, Chip, DiscoLights, Empty, Field, Icon, LyricPanel, MeaningCard, Screen, T, Tag, TopBar } from '../../components/ui';
import { YouTubeKaraoke } from '../../components/YouTube';
import { youtubeId } from '../../lib/youtube';
import { c, font } from '../../lib/theme';

const ordinal = (n) => n + (['th', 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) || n % 10 > 3 ? 0 : n % 10]);
const REACTIONS = ['Nice!', 'Encore', 'Clap'];

// Room · in the booth. Matches design-export/Room.dc.html, plus voice chat and disco lights.
// Music and voice run in the booth engine (lib/booth.js), so the back arrow only minimizes: you stay in the booth while
// you use the rest of the app, and the bar at the bottom brings you back. Leaving is its own button.
// This screen never sends you into a booth by itself: only a tap on a booth (the door page) does that.
export default function Room() {
  const { id } = useLocalSearchParams();
  const { user, room, feed, knocks, songs, loadSongs, saveWord, emit, leaveRoom, notice, setNotice, serverNow } = useSession();
  const { t, duration, lyrics, blocked, play, voice, song, vocalsOn, setMyVocals, speaker, delay } = useBooth();
  const [gone, setGone] = useState(null);
  const [showTr, setShowTr] = useState(true);
  const [showRuby, setShowRuby] = useState(true);
  const [showRomaji, setShowRomaji] = useState(true);   // on by default so beginners can sing before they read kana
  const [sel, setSel] = useState(null);           // { key, word, line }
  const [msg, setMsg] = useState('');
  const [picking, setPicking] = useState(false);
  const [toast, setToast] = useState('');
  const [pickVocals, setPickVocals] = useState(true);         // picker choice: sing along with the original, or karaoke
  const [ytLink, setYtLink] = useState('');                    // picker: a pasted YouTube karaoke link

  const inside = room?.id === id;
  const now = inside ? room.now : null;
  const lines = lyrics?.lines || [];
  const { cur, sung, next } = lyricAt(lines, t);

  useEffect(() => {
    if (notice?.roomId === id && (notice.kind === 'closed' || notice.kind === 'removed')) { setGone(notice.kind); setNotice(null); }
  }, [notice, id, setNotice]);
  const { saved } = useSavedWords();
  useEffect(() => { if (voice.error) setToast(voice.error); }, [voice.error]);
  useEffect(() => { if (now?.songId) loadSongs(); }, [now?.songId]); // eslint-disable-line react-hooks/exhaustive-deps -- fresh lyrics URL if an admin re-synced the song
  useEffect(() => { if (!toast) return; const tm = setTimeout(() => setToast(''), 3000); return () => clearTimeout(tm); }, [toast]);

  if (gone) {
    return (
      <Screen>
        <Empty title={gone === 'removed' ? 'The host asked you to step out' : 'The lamp went out'} sub="This booth is closed to you now. Plenty of others are lit." />
        <View style={{ padding: 16 }}><Button label="Back to booths" onPress={() => router.replace('/booths')} /></View>
      </Screen>
    );
  }
  // Not inside this booth (a reloaded page, an old link, or you left): say so and let the person choose. No automatic entry.
  if (!inside) {
    return (
      <Screen>
        <Empty title="You're not in this booth" sub="Go to its door to come in: open booths let you straight in, private ones ask the host." />
        <View style={{ padding: 16, gap: 8 }}>
          <Button label="Go to the booth's door" icon="lamp" onPress={() => router.replace(`/knock/${id}`)} />
          <Button kind="ghost" label="Back to booths" onPress={() => router.replace('/booths')} />
        </View>
      </Screen>
    );
  }

  const me = String(user.id);
  const isHost = room.hostId === me;
  const qIdx = room.queue.findIndex((q) => q.userId === me);
  const onMic = now?.singerId === me;
  const raised = onMic || qIdx >= 0;
  const onVoice = room.members.filter((m) => m.voice).length;
  const word = sel || (cur >= 0 ? { key: `${cur}-0`, word: lines[cur].words[0], line: lines[cur] } : null);
  const progress = duration ? Math.min(1, t / duration) : 0;
  const partying = !!now && now.pausedAt == null;
  const hushed = !!speaker && speaker !== me;   // the host's "only the singer" mutes us

  const minimize = () => (router.canGoBack() ? router.back() : router.replace('/booths'));
  const leave = () => { voice.leave(); leaveRoom(); router.replace('/booths'); };
  const send = () => {
    const text = msg.trim();
    if (!text) return;
    setMsg('');
    emit('chat_message', { roomId: id, text }).catch((e) => { setMsg(text); setToast(e.message); });
  };
  const react = (kind) => emit('reaction', { roomId: id, kind }).catch((e) => setToast(e.message));
  const raise = () => {
    if (onMic) return;
    if (qIdx >= 0) return emit('leave_queue', { roomId: id }).catch((e) => setToast(e.message));
    loadSongs();   // songs added since login show up
    setPicking(true);
  };
  // Singing means being heard: queuing also opens your microphone (this tap is the user gesture browsers want).
  const micOn = () => { if (voice.state === 'off') voice.join(); else if (voice.muted) voice.toggleMute(); };
  const pickSong = (s) => {
    setPicking(false);
    micOn();
    emit('join_queue', { roomId: id, song: { id: s.id, title: s.title, duration_s: s.duration_s, vocals: pickVocals && !!s.vocal_url } }).catch((e) => setToast(e.message));
  };
  // Any karaoke video on YouTube: the server checks it with YouTube and everyone watches it in step (lyrics are in the video).
  const pickYouTube = () => {
    const yt = youtubeId(ytLink);
    if (!yt) return;
    setPicking(false); setYtLink('');
    micOn();
    setToast('Checking the video with YouTube…');
    emit('join_queue', { roomId: id, song: { youtube: yt } }).then(() => setToast(''), (e) => setToast(e.message));
  };
  // The booth learns a YouTube song's length from the singer's (or host's) player, so it can move on when it ends.
  const reportLength = (sec) => {
    if (sec > 0 && now && !now.durationS && (now.singerId === String(user.id) || isHost)) {
      emit('set_duration', { roomId: id, startedAt: now.startedAt, durationS: sec }).catch(() => {});
    }
  };
  // A link to this booth's door: open booths let people straight in, private ones still need the host to admit them.
  const share = async () => {
    const link = `${SITE_URL}/join/${id}`;
    const text = `Come sing with me in "${room.name}" on Tomoshibi`;
    try {
      if (Platform.OS !== 'web') return void (await Share.share({ message: `${text}: ${link}` }));
      if (navigator.share) return void (await navigator.share({ title: 'Tomoshibi', text, url: link }));
      await navigator.clipboard.writeText(link);
      setToast('Link copied — paste it to a friend');
    } catch { /* share sheet dismissed */ }
  };
  const voiceTap = () => {
    if (voice.state === 'off') return voice.join();   // you can always listen
    if (hushed) return setToast('The host has the room quiet: only the singer is heard');
    voice.toggleMute();
  };
  const spotlight = () => emit('set_spotlight', { roomId: id, on: !room.spotlight }).catch((e) => setToast(e.message));
  const save = async () => {
    if (!word) return;
    try {
      await saveWord({
        word: word.word.t, reading: word.word.reading, romaji: word.word.romaji, meaning: word.word.meaning,
        line_jp: word.line.jp, line_en: word.line.en, booth_name: room.name, song_id: now?.songId,
      });
      setToast(`Saved ${word.word.t} to My words`);
    } catch (e) { setToast(e.message); }
  };

  const upNext = room.queue[0];
  const voiceOn = voice.state === 'on';
  const micOpen = voiceOn && !voice.muted && !hushed;
  return (
    <Screen>
      <DiscoLights on={partying} />
      <KeyboardAvoidingView behavior={Platform.OS === 'web' ? undefined : 'padding'} style={{ flex: 1 }}>
        <TopBar title={room.name} sub={`${room.count} inside · host ${room.hostName}${onVoice ? ` · ${onVoice} on voice` : ''}`} onBack={minimize} backLabel="Minimize: stay in the booth while you use the app"
          right={
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
            <Pressable onPress={share} accessibilityRole="button" accessibilityLabel="Share a link to this booth"
              style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="share" size={20} />
            </Pressable>
            <Pressable onPress={isHost ? () => router.push(`/host/${id}`) : undefined} disabled={!isHost}
              accessibilityLabel={isHost ? `Host panel${knocks.length ? `, ${knocks.length} knocking` : ''}` : 'People inside'}
              style={{ minHeight: 44, justifyContent: 'center' }}>
              <AvatarStack members={room.members} hostId={room.hostId} />
              {isHost && knocks.length ? (
                <View style={{ position: 'absolute', top: 2, right: -4, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
                  <T size={11} weight={800}>{knocks.length}</T>
                </View>
              ) : null}
            </Pressable>
            <Pressable onPress={leave} accessibilityRole="button" accessibilityLabel="Leave the booth"
              style={{ minHeight: 44, paddingHorizontal: 10, justifyContent: 'center' }}>
              <T size={13} weight={800} color={c.accentSoft}>Leave</T>
            </Pressable>
            </View>
          } />

        {/* now playing */}
        <View style={{ marginTop: 4, marginHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          {blocked ? (
            <Pressable onPress={play} accessibilityRole="button"><Tag bg={c.accent}>Tap for sound</Tag></Pressable>
          ) : (
            <Tag bg={now ? c.accent : c.border} color={now ? c.text : c.muted}>{now ? (now.pausedAt != null ? 'Paused' : 'On mic') : 'Quiet'}</Tag>
          )}
          <T size={13} numberOfLines={1} style={{ flex: 1, minWidth: 0 }}>
            {now ? <>{now.singerName} · {song?.title || now.title} <T size={13} color={c.muted}>{song?.artist}</T></> : <T size={13} color={c.muted}>No one on the mic yet</T>}
          </T>
          <T size={12} weight={800} color={c.muted}>{now ? mmss(t) : ''}</T>
        </View>
        <View style={{ marginTop: 8, marginHorizontal: 16, height: 4, borderRadius: 2, backgroundColor: c.border }}>
          <View style={{ width: `${progress * 100}%`, height: 4, borderRadius: 2, backgroundColor: c.accent }} />
        </View>
        {isHost || room.spotlight ? (
          <View style={{ marginTop: 8, marginHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {isHost ? <Chip label={room.spotlight ? 'Only the singer: on' : 'Only the singer'} on={room.spotlight} onPress={spotlight} /> : null}
            <T size={12} color={c.muted} style={{ flex: 1 }}>
              {room.spotlight ? (now ? `Everyone is muted except ${now.singerName}` : 'Everyone is muted except the host') : 'Mute everyone but the singer'}
            </T>
          </View>
        ) : null}

        {now?.youtube ? <YouTubeKaraoke now={now} serverNow={serverNow} delay={delay} onDuration={reportLength} /> : <LyricPanel lines={lines} cur={cur} next={next} t={t} sung={sung} showRuby={showRuby} onRuby={() => setShowRuby(!showRuby)} showRomaji={showRomaji} onRomaji={() => setShowRomaji(!showRomaji)} showTr={showTr} onTr={() => setShowTr(!showTr)}
          selKey={word?.key} onPick={(li, wi) => setSel({ key: `${li}-${wi}`, word: lines[li].words[wi], line: lines[li] })}
          emptyText={now ? 'Warming up the words…' : 'Tap “Sing next”, pick a song, and the words will glow here.'}
          extra={song?.vocal_url ? [{ label: 'Vocals', on: vocalsOn, onPress: () => setMyVocals(!vocalsOn) }] : []} />}

        {word ? <MeaningCard word={word.word} saved={saved.has(word.word.t)} onSave={save} /> : null}

        {/* chat */}
        <View style={{ flex: 1, minHeight: 0, marginTop: 12, marginHorizontal: 16, gap: 8, overflow: 'hidden', justifyContent: 'flex-end' }}>
          <T size={13} color={toast ? c.accentSoft : c.muted} numberOfLines={2}>
            {toast || (upNext ? `Up next · ${upNext.name} — ${upNext.title}` : 'Up next · nobody yet')}
          </T>
          {voice.state === 'on' ? (
            <T size={12} color={c.muted} numberOfLines={2}>
              {Object.keys(voice.links).length
                ? 'Voice · ' + Object.entries(voice.links).map(([uid, how]) => `${room.members.find((m) => m.id === uid)?.name || 'someone'} ${how === 'direct' ? '(direct)' : how === 'relay' ? '(via relay)' : '(connecting…)'}`).join(' · ')
                : 'Voice · you are on, waiting for someone else to join voice'}
            </T>
          ) : null}
          {feed.slice(-6).map((m) => (m.system ? (
            <T key={m.id} size={13} color={c.muted} style={{ lineHeight: 18 }}>{m.text}</T>
          ) : (
            <T key={m.id} size={14} style={{ lineHeight: 20 }}>
              <T size={14} weight={700} color={c.accentSoft}>{m.name}</T> {m.reaction ? <T size={14} color={c.muted}>{m.text}</T> : m.text}
            </T>
          )))}
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {REACTIONS.map((r) => (
              <Pressable key={r} onPress={() => react(r)} accessibilityRole="button"
                style={{ height: 34, paddingHorizontal: 12, borderRadius: 17, borderWidth: 1, borderColor: c.border, backgroundColor: c.surface, justifyContent: 'center' }}>
                <T size={13}>{r}</T>
              </Pressable>
            ))}
          </View>
        </View>

        {/* composer: voice toggle · message · sing next */}
        <View style={{ paddingTop: 10, paddingHorizontal: 16, paddingBottom: 24, flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <Pressable onPress={voiceTap} onLongPress={voiceOn ? voice.leave : undefined} accessibilityRole="button"
            accessibilityLabel={!voiceOn ? 'Join voice chat' : hushed ? 'Muted by the host: only the singer is heard' : voice.muted ? 'Unmute microphone' : 'Mute microphone'}
            accessibilityHint={voiceOn ? 'Long press to leave voice chat' : undefined}
            style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', borderWidth: 1,
              backgroundColor: micOpen ? c.text : c.surface, borderColor: voiceOn ? c.text : c.border, opacity: voice.state === 'joining' || hushed ? 0.5 : 1 }}>
            <Icon name={!voiceOn ? 'headphones' : micOpen ? 'mic' : 'micOff'} size={20} color={micOpen ? '#000000' : c.text} />
          </Pressable>
          <View style={{ flex: 1, height: 48, borderRadius: 24, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, justifyContent: 'center', paddingHorizontal: 16 }}>
            <TextInput value={msg} onChangeText={setMsg} onSubmitEditing={send} returnKeyType="send" maxLength={200}
              placeholder="Say something kind…" placeholderTextColor={c.muted} accessibilityLabel="Message the booth"
              style={{ color: c.text, fontSize: 15, ...font(400), ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : null) }} />
          </View>
          <Button kind={raised ? 'outline' : 'accent'} icon="microphone" onPress={raise}
            label={onMic ? 'On mic' : qIdx >= 0 ? `${ordinal(qIdx + 1)} in line` : 'Sing next'} />
        </View>
      </KeyboardAvoidingView>

      <Modal visible={picking} transparent animationType="slide" onRequestClose={() => setPicking(false)}>
        <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' }} onPress={() => setPicking(false)} />
        <View style={{ maxHeight: '75%', flexShrink: 1, backgroundColor: c.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, borderColor: c.border, padding: 16, paddingBottom: 28, gap: 12, width: '100%', maxWidth: 480, alignSelf: 'center' }}>
          <T size={18} weight={800}>Pick your song</T>
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
            <View style={{ flex: 1 }}>
              <Field label="Any karaoke video from YouTube" value={ytLink} onChangeText={setYtLink} placeholder="Paste a YouTube link"
                autoCapitalize="none" autoCorrect={false} onSubmitEditing={pickYouTube} returnKeyType="go" />
            </View>
            <Button label="Sing it" icon="microphone" onPress={pickYouTube} disabled={!youtubeId(ytLink)} />
          </View>
          <T size={12} color={c.muted}>
            {ytLink && !youtubeId(ytLink) ? 'That doesn\'t look like a YouTube video link.' : 'Search YouTube for "song name karaoke": the lyrics are in the video. Or pick from the songbook:'}
          </T>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Chip label="With vocals · sing along" on={pickVocals} onPress={() => setPickVocals(true)} />
            <Chip label="Karaoke · no vocals" on={!pickVocals} onPress={() => setPickVocals(false)} />
          </View>
          <T size={12} color={c.muted}>
            {pickVocals ? 'Everyone hears the original singer with you: great for learning a new song.' : 'Just the backing track: you are the singer.'}
            {' '}Your microphone opens so the booth can hear you; headphones stop echo. Anyone can flip Vocals for themselves.
          </T>
          <FlatList data={songs} keyExtractor={(s) => String(s.id)} style={{ flexShrink: 1 }} contentContainerStyle={{ gap: 8 }}
            ListEmptyComponent={<Empty title="The songbook is empty" sub="An admin needs to add songs first." />}
            renderItem={({ item }) => (
              <Pressable onPress={() => pickSong(item)} accessibilityRole="button"
                style={{ minHeight: 56, borderRadius: 16, backgroundColor: c.surface2, borderWidth: 1, borderColor: c.border, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <T size={15} weight={700} numberOfLines={1}>{item.title}</T>
                  <T size={12} color={c.muted} numberOfLines={1}>{[item.artist, mmss(item.duration_s), pickVocals && !item.vocal_url ? 'karaoke only' : ''].filter(Boolean).join(" · ")}</T>
                </View>
                <Tag>{item.level}</Tag>
              </Pressable>
            )} />
        </View>
      </Modal>
    </Screen>
  );
}
