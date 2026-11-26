import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Modal, Platform, Pressable, Share, View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Circle } from 'react-native-svg';
import { Button, Chip, Icon, T } from './ui';
import { SITE_URL, useSession } from '../lib/session';
import { addDone, dayKey } from '../lib/journey';
import { useJourney } from '../lib/useJourney';
import { c } from '../lib/theme';

export const Bar = ({ ratio, color = c.accent }) => (
  <View style={{ height: 6, borderRadius: 3, backgroundColor: c.border, overflow: 'hidden' }}>
    <View style={{ width: `${Math.round(Math.min(1, ratio) * 100)}%`, height: 6, borderRadius: 3, backgroundColor: color }} />
  </View>
);

function Ring({ ratio, size = 44, label }) {
  const r = size / 2 - 4, len = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel={label}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={c.border} strokeWidth={4} fill="none" />
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={c.accent} strokeWidth={4} fill="none" strokeLinecap="round"
          strokeDasharray={`${len * Math.min(1, ratio)} ${len}`} />
      </Svg>
      <T size={11} weight={800}>{label}</T>
    </View>
  );
}

// Finish line and daily time. No deadline is a first-class choice.
export function GoalPicker({ plan, onPick }) {
  const pick = (patch) => onPick({ days: plan?.days ?? 60, minutes: plan?.minutes ?? 10, start: plan?.start ?? dayKey(), ...patch, updated: Date.now() });
  return (
    <View style={{ gap: 10 }}>
      <T size={12} color={c.muted}>Finish N5 in</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {[30, 60, 90, null].map((d) => <Chip key={String(d)} label={d ? `${d} days` : 'No deadline'} on={plan && plan.days === d} onPress={() => pick({ days: d, start: dayKey() })} />)}
      </View>
      <T size={12} color={c.muted}>Each day</T>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {[3, 10, 20].map((m) => <Chip key={m} label={`${m} min`} on={plan?.minutes === m} onPress={() => pick({ minutes: m })} />)}
      </View>
    </View>
  );
}

// Today's mission: 4 small tasks; finishing them fills the ring. Tapping a task opens where it's done.
export function MissionCard() {
  const { tasks, next } = useJourney();
  const done = tasks.filter((t) => t.done).length;
  return (
    <View style={{ backgroundColor: c.surface, borderWidth: 1, borderColor: done === tasks.length ? c.text : c.border, borderRadius: 20, padding: 14, gap: 10 }}
      accessibilityLabel={`Today's mission, ${done} of ${tasks.length} done`}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <T size={11} weight={800} color={c.muted} style={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>Today's mission</T>
          <T size={16} weight={800}>{done === tasks.length ? 'All done for today. お疲れさま!' : `${done} of ${tasks.length} done`}</T>
        </View>
        <Ring ratio={done / tasks.length} label={`${done}/${tasks.length}`} />
      </View>
      {tasks.map((t) => (
        <Pressable key={t.id} onPress={() => router.push(t.href)} accessibilityRole="button" accessibilityState={{ checked: t.done }}
          style={({ pressed }) => ({ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 12, paddingHorizontal: 10, backgroundColor: c.surface2, opacity: pressed ? 0.8 : 1 })}>
          <View style={{ width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: t.done ? c.accent : 'transparent', borderWidth: 1, borderColor: t.done ? c.accent : c.muted }}>
            {t.done ? <Icon name="check" size={14} /> : null}
          </View>
          <T size={13} weight={t.done ? 400 : 700} color={t.done ? c.muted : c.text} style={{ flex: 1, textDecorationLine: t.done ? 'line-through' : 'none' }}>{t.title}</T>
        </Pressable>
      ))}
      {next ? <T size={12} color={c.muted}>Moves you toward {next.title} · {next.parts.map((p) => `${p.current}/${p.target} ${p.label}`).join(' · ')}</T> : null}
    </View>
  );
}

// Falling confetti; nothing at all when the phone asks for reduced motion.
const PIECES = Array.from({ length: 18 }, (_, i) => ({ x: (i * 53) % 100, delay: (i * 137) % 900, color: ['#E11D2B', '#FFB020', '#FFFFFF', '#FF5A5F', '#7C5CFF'][i % 5] }));
function Confetti() {
  const native = Platform.OS !== 'web';
  const fall = useRef(PIECES.map(() => new Animated.Value(0))).current;
  const [on, setOn] = useState(false);
  useEffect(() => {
    let stop = false;
    AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then((reduce) => {
      if (reduce || stop) return;
      setOn(true);
      Animated.parallel(fall.map((v, i) => Animated.timing(v, { toValue: 1, duration: 2200, delay: PIECES[i].delay, useNativeDriver: native }))).start();
    });
    return () => { stop = true; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!on) return null;
  return PIECES.map((p, i) => (
    <Animated.View key={i} pointerEvents="none" style={{ position: 'absolute', top: 0, left: `${p.x}%`, width: 8, height: 12, borderRadius: 2, backgroundColor: p.color,
      opacity: fall[i].interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
      transform: [{ translateY: fall[i].interpolate({ inputRange: [0, 1], outputRange: [-20, 520] }) }, { rotate: fall[i].interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${(i % 2 ? 1 : -1) * 300}deg`] }) }] }} />
  ));
}

// Shown once per milestone, the first time it's reached (on any screen).
export function MilestoneCelebration() {
  const { progress, progressReady, words, track } = useSession();
  const { ms } = useJourney();
  const m = progressReady && words ? ms.find((x) => x.done && !progress.celebrated.includes(x.id)) : null;
  if (!m) return null;
  const close = () => track((p) => addDone(p, 'celebrated', m.id));
  const share = async () => {
    const text = `I reached "${m.title}" ${m.badge} on my way to JLPT N5 with Tomoshibi!`;
    try {
      if (Platform.OS !== 'web') return void (await Share.share({ message: `${text} ${SITE_URL}` }));
      if (navigator.share) return void (await navigator.share({ title: 'Tomoshibi', text, url: SITE_URL }));
      await navigator.clipboard.writeText(`${text} ${SITE_URL}`);
    } catch { /* share sheet dismissed */ }
  };
  return (
    <Modal visible transparent animationType="fade" onRequestClose={close}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <Confetti />
        <View accessibilityRole="alert" style={{ width: '100%', maxWidth: 380, backgroundColor: c.surface, borderRadius: 28, borderWidth: 1, borderColor: c.border, padding: 24, alignItems: 'center', gap: 10 }}>
          <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
            <T jp size={46} weight={700}>{m.badge}</T>
          </View>
          <T size={12} weight={800} color={c.muted} style={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>Milestone reached</T>
          <T size={24} weight={900} style={{ textAlign: 'center' }}>{m.title}</T>
          <T size={14} color={c.lyricEn} style={{ textAlign: 'center' }}>Now you can: {m.can}</T>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 8, alignSelf: 'stretch' }}>
            <Button kind="ghost" icon="share" label="Share" onPress={share} style={{ flex: 1 }} />
            <Button label="Keep going" onPress={close} style={{ flex: 1 }} />
          </View>
        </View>
      </View>
    </Modal>
  );
}
