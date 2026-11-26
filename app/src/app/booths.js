import { useCallback, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSession } from '../lib/session';
import { BoothCard, BottomNav, Button, Chip, Empty, Scroll, Screen, Section, T } from '../components/ui';
import { c, LEVELS } from '../lib/theme';

const FILTERS = ['All', ...LEVELS, 'Open to anyone'];

// Booths: saved booths stay listed (lamp on or off); the socket server says which are lit and who's inside.
export default function Booths() {
  const { rooms, room, booths, loadBooths } = useSession();
  const [filter, setFilter] = useState('All');
  useFocusEffect(useCallback(() => { loadBooths(); }, [loadBooths]));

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
      </View>
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingVertical: 14 }}>
          {FILTERS.map((f) => <Chip key={f} label={f} on={filter === f} onPress={() => setFilter(f)} />)}
        </ScrollView>
      </View>
      <Scroll contentContainerStyle={{ paddingTop: 0 }}>
        {mine.length ? (
          <Section title="Your booths">
            {mine.map((b) => <BoothCard key={b.id} room={b} onPress={() => open(b)} />)}
          </Section>
        ) : null}
        <Section title="Other booths">
          {others.length ? others.map((r) => <BoothCard key={r.id} room={r} onPress={() => open(r)} />)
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
