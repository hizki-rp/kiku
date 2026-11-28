import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { T } from './ui';
import { c } from '../lib/theme';

// YouTube's IFrame player API, loaded once.
let api = null;
const loadYT = () => api || (api = new Promise((resolve) => {
  if (window.YT?.Player) return resolve(window.YT);
  const prev = window.onYouTubeIframeAPIReady;
  window.onYouTubeIframeAPIReady = () => { prev?.(); resolve(window.YT); };
  const s = document.createElement('script');
  s.src = 'https://www.youtube.com/iframe_api';
  document.head.appendChild(s);
}));

// A YouTube karaoke video (its lyrics are in the video), kept in step with the booth by the server's clock, like our own
// songs. It plays only while the booth screen is open: YouTube doesn't allow a hidden player, so minimizing pauses it here.
// onDuration(seconds): the video's length, once known (the booth needs it to move on to the next singer).
export function YouTubeKaraoke({ now, serverNow, delay = 0, onDuration }) {
  const box = useRef(null);
  const player = useRef(null);
  const [ready, setReady] = useState(false);
  const [err, setErr] = useState('');
  const [stuck, setStuck] = useState(false);   // the browser wants a tap before it plays sound
  const expected = () => (now.pausedAt != null ? now.pausedAt : (serverNow() - now.startedAt) / 1000 - delay);

  useEffect(() => {
    let p = null, gone = false;
    setErr(''); setReady(false); setStuck(false);
    loadYT().then((YT) => {
      if (gone || !box.current) return;
      const el = document.createElement('div');   // YouTube replaces this element with its iframe
      box.current.appendChild(el);
      p = new YT.Player(el, {
        videoId: now.youtube, width: '100%', height: '100%',
        playerVars: { playsinline: 1, controls: 0, disablekb: 1, rel: 0, fs: 0, iv_load_policy: 3 },
        events: {
          onReady: () => { if (gone) return; player.current = p; setReady(true); onDuration?.(p.getDuration()); },
          onError: (e) => setErr([101, 150].includes(e.data) ? "This video can't be played outside YouTube. Try another karaoke version." : "This video won't play. Try another link."),
        },
      });
    });
    return () => { gone = true; player.current = null; try { p?.destroy(); } catch {} if (box.current) box.current.innerHTML = ''; };
  }, [now.youtube, now.startedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!ready) return;
    const sync = (tight) => {
      const p = player.current;
      if (!p?.getPlayerState) return;
      const e = expected(), st = p.getPlayerState();
      if (now.pausedAt != null || e < 0 || e >= (p.getDuration() || Infinity)) {
        if (st === 1) p.pauseVideo();
        if (now.pausedAt != null && Math.abs(p.getCurrentTime() - e) > 0.5) p.seekTo(Math.max(0, e), true);
        return setStuck(false);
      }
      if (Math.abs(p.getCurrentTime() - e) > (tight ? 0.15 : 0.6)) p.seekTo(e, true);   // drift correction
      if (st !== 1) p.playVideo();
      setStuck(st !== 1 && st !== 3 && e > 2);   // still not playing a moment after we asked: autoplay was blocked
    };
    sync(true);
    const iv = setInterval(() => sync(false), 1000);
    return () => clearInterval(iv);
  }, [ready, now.startedAt, now.pausedAt, delay]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <View style={{ marginTop: 14, marginHorizontal: 16, borderRadius: 20, overflow: 'hidden', backgroundColor: '#000000', borderWidth: 1, borderColor: c.border }}>
      <View style={{ width: '100%', aspectRatio: 16 / 9 }}>
        <div ref={box} style={{ width: '100%', height: '100%' }} />
        {stuck || err ? (
          <Pressable onPress={() => { if (!err) { player.current?.playVideo(); setStuck(false); } }} accessibilityRole="button"
            style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.65)', padding: 16 }]}>
            <T size={15} weight={800} style={{ textAlign: 'center' }}>{err || 'Tap to start the video'}</T>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}
