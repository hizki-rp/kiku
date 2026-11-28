import { useCallback, useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSession } from '../lib/session';
import { BoothCard, BottomNav, Button, Chip, Empty, Scroll, Screen, Section, T } from '../components/ui';
import { c, LEVELS } from '../lib/theme';
import { addToCalendar, loadBoothReminders, REMINDERS_SUPPORTED, toggleBoothReminder } from '../lib/reminders';

const FILTERS = ['All', ...LEVELS, 'Open to anyone'];

// Booths: saved booths stay listed (lamp on or off); the socket server says which are lit and who's inside.
export default function Booths() {
  const { rooms, room, booths, loadBooths } = useSession();
  const [filter, setFilter] = useState('All');
  useFocusEffect(useCallback(() => { loadBooths(); }, [loadBooths]));
  const [reminded, setReminded] = useState(new Set());   // booth ids with a weekly reminder on this phone
  const [msg, setMsg] = useState('');
  useEffect(() => { if (REMINDERS_SUPPORTED) loadBoothReminders().then((l) => setReminded(new Set(l.map((b) => b.id)))); }, []);
  // Weekly booths get a bell: a phone reminder 10 minutes before, or a calendar event in the browser.
  const remind = (b) => (b.meets == null ? undefined : {
    on: reminded.has(b.id),
    label: !REMINDERS_SUPPORTED ? `Add ${b.name} to my calendar` : reminded.has(b.id) ? `Stop reminding me about ${b.name}` : `Remind me before ${b.name} every week`,
    onPress: async () => {
      if (!REMINDERS_SUPPORTED) { addToCalendar(b); return setMsg(`Open the downloaded file to add ${b.name} to your calendar.`); }
      try {
        const on = await toggleBoothReminder(b);
        setReminded((s) => { const n = new Set(s); if (on) n.add(b.id); else n.delete(b.id); return n; });
        setMsg(on ? `We'll remind you 10 minutes before ${b.name}, every week.` : `Reminder for ${b.name} is off.`);
      } catch (e) { setMsg(e.message); }
    },
  });

  const live = new Map(rooms.map((r) => [r.id, r]));
  const saved = (booths || []).map((b) => ({ ...b, knock: b.private, lit: live.has(b.id), count: 0, ...live.get(b.id) }));
  const older = rooms.filter((r) => !saved.some((b) => b.id === r.id)).map((r) => ({ ...r, lit: true }));   // lit by older app versions
  const match = (r) => filter === 'All' || (filter === 'Open to anyone' ? !r.knock : r.level === filter);
  const mine = saved.filter((b) => b.mine);
  const others = [...saved.filter((b) => !b.mine), ...older].filter(match).sort((a, b) => (b.lit - a.lit) || (b.count - a.count));
  const open = (r) => router.push(room?.id === r.id ? `/room/${r.id}` : `/knock/${r.id}`);
  const lit = saved.filter((b) => b.lit).length + older.length;

  return (
    <Screen>
      <View style={{ paddingHorizontal: 16, paddingTop: 20, gap: 4 }}>
        <T size={28} weight={900}>Booths</T>
        <T size={14} color={c.muted}>{lit ? `${lit} lamp${lit === 1 ? '' : 's'} lit · pull up a stool` : 'Quiet right now. Light a lamp and friends will find it.'}</T>
        {msg ? <T size={13} color={c.accentSoft} accessibilityLiveRegion="polite">{msg}</T> : null}
      </View>
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingVertical: 14 }}>
          {FILTERS.map((f) => <Chip key={f} label={f} on={filter === f} onPress={() => setFilter(f)} />)}
        </ScrollView>
      </View>
      <Scroll contentContainerStyle={{ paddingTop: 0 }}>
        {mine.length ? (
          <Section title="Your booths">
            {mine.map((b) => <BoothCard key={b.id} room={b} onPress={() => open(b)} remind={remind(b)} />)}
          </Section>
        ) : null}
        <Section title="Other booths">
          {others.length ? others.map((r) => <BoothCard key={r.id} room={r} onPress={() => open(r)} remind={remind(r)} />)
            : <Empty title={filter === 'All' ? 'No other booths yet' : 'None match this filter'} sub="Open one and others will wander in." />}
        </Section>
      </Scroll>
      <View style={{ paddingVertical: 12, alignItems: 'center' }}>
        <Button label="Open a booth" icon="plus" onPress={() => router.push('/create')} style={{ paddingHorizontal: 24 }} />
      </View>
      <BottomNav />
    </Screen>
  );
}
