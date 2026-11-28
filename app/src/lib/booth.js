import { createContext, createElement, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useSession } from './session';
import { usePlayback } from './usePlayback';
import { useVoice } from './useVoice';
import { addDone, bump, dayKey } from './journey';

// The booth you're in keeps going while you use the rest of the app (minimized): its music, lyric clock and voice
// live here, above every screen, instead of inside the room screen. Leaving the booth (or entering another) stops them.
const Ctx = createContext(null);
export const useBooth = () => useContext(Ctx);

export function BoothProvider({ children }) {
  const { user, room, songs, emit, subscribe, sendRaw, serverNow, track } = useSession();
  const me = user ? String(user.id) : null;
  const now = room?.now || null;
  const song = useMemo(() => songs.find((s) => s.id === now?.songId) || null, [songs, now?.songId]);
  const [myVocals, setMyVocals] = useState(null);   // a listener's own Vocals switch; null = follow the singer's choice
  useEffect(() => { setMyVocals(null); }, [now?.songId, now?.singerId]);
  const vocalsOn = !!song?.vocal_url && (myVocals ?? !!now?.vocals);

  // The host's "only the singer": only the singer is heard (with no song on, only the host); everyone else is muted.
  const speaker = room?.spotlight ? now?.singerId || room.hostId : null;
  const myVoice = room?.members.find((m) => m.id === me)?.voice;
  const voice = useVoice(room?.id || null, emit, subscribe, myVoice, sendRaw, { onlyHear: speaker, forceMute: !!speaker && speaker !== me, serverNow });
  // Listeners hear the singer's voice a moment late; holding their music back by the same amount keeps the two in step.
  const delay = now && now.singerId !== me && voice.state === 'on' ? voice.delays[now.singerId] || 0 : 0;
  const playback = usePlayback(now, song, serverNow, vocalsOn, delay);

  const sang = useRef(null);   // your song, sung to the end, counts toward the journey once (minimized or not)
  useEffect(() => {
    if (now?.songId && now.singerId === me && playback.duration && playback.t >= playback.duration - 1.5 && sang.current !== now.startedAt) {
      sang.current = now.startedAt;
      track((p) => bump(addDone(p, 'songs', now.songId), dayKey(), 'immersion'));
    }
  });

  const value = { song, vocalsOn, setMyVocals, voice, speaker, delay, ...playback };
  return createElement(Ctx.Provider, { value }, children);
}
