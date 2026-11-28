import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { api, useSession } from '../lib/session';
import { Button, Chip, Field, Icon, Scroll, Screen, Section, T, TopBar } from '../components/ui';
import { c, COVERS, LEVELS } from '../lib/theme';
import { DAY_NAMES, parseClock, toMeets } from '../lib/meets';

// Create · open a booth. It's saved to your account (it stays after everyone leaves), then its lamp is lit.
export default function Create() {
  const { lightBooth, loadBooths, user } = useSession();
  const [name, setName] = useState('');
  const [color, setColor] = useState(COVERS[0]);
  const [level, setLevel] = useState('N5');
  const [knock, setKnock] = useState(false);   // private: people knock and the host lets them in
  const [day, setDay] = useState(null);          // weekly session: 0 = Sunday … 6 = Saturday (local), null = no set time
  const [time, setTime] = useState('20:00');
  const clock = parseClock(time);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function open() {
    setBusy(true); setErr('');
    try {
      const meets = day == null ? null : toMeets(day, ...clock);
      const booth = await api('/booths', { method: 'POST', body: { name, color, level, private: knock, meets } });
      loadBooths();
      const room = await lightBooth(booth.id);
      router.replace(`/room/${room.id}`);
    } catch (e) { setErr(e.message); setBusy(false); }
  }

  return (
    <Screen>
      <TopBar title="Open a booth" sub="Light a lamp, others will find it" />
      <Scroll>
        <Field label="Name" value={name} onChangeText={setName} maxLength={40} placeholder="Ramen-ya at 2am" />

        <Section title="Cover colour">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {COVERS.map((col) => (
              <Pressable key={col} onPress={() => setColor(col)} accessibilityLabel={`Cover ${col}`} accessibilityState={{ selected: color === col }}
                style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: col, alignItems: 'center', justifyContent: 'center',
                  borderWidth: 2, borderColor: color === col ? c.text : 'transparent' }}>
                {color === col ? <Icon name="check" size={20} /> : null}
              </Pressable>
            ))}
          </View>
        </Section>

        <Section title="Level">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {[...LEVELS, 'Any'].map((l) => <Chip key={l} label={l} on={level === l} onPress={() => setLevel(l)} />)}
          </View>
        </Section>

        <Section title="Language">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Chip label="Japanese" on />
            <Chip label="Korean · soon" disabled />
            <Chip label="Spanish · soon" disabled />
          </View>
        </Section>

        <Section title="Meet every week? (optional)">
          <T size={12} color={c.muted}>A set time brings people back, like “Fridays 20:00 · N5 karaoke”. Others can get a reminder.</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Chip label="No set time" on={day == null} onPress={() => setDay(null)} />
            {[1, 2, 3, 4, 5, 6, 0].map((d) => <Chip key={d} label={DAY_NAMES[d].slice(0, 3)} on={day === d} onPress={() => setDay(d)} />)}
          </View>
          {day != null ? (
            <>
              <Field label={`Time on ${DAY_NAMES[day]}s (24-hour)`} value={time} onChangeText={setTime} maxLength={5} placeholder="20:00" keyboardType="numbers-and-punctuation" />
              {!clock ? <T size={12} color={c.accentSoft}>Write the time like 20:00</T> : null}
            </>
          ) : null}
        </Section>

        <Section title="Who can come in?">
          {[[false, 'Open to anyone', "Anyone can walk in, even when you're not there to light it"], [true, 'Private', 'People knock and you decide who comes in. A shared link brings them to the door, not past it']].map(([v, label, sub]) => (
            <Pressable key={label} onPress={() => setKnock(v)} accessibilityRole="radio" accessibilityState={{ checked: knock === v }}
              style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, borderWidth: 1,
                borderColor: knock === v ? c.text : c.border, backgroundColor: c.surface }}>
              <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: knock === v ? c.text : c.muted, alignItems: 'center', justifyContent: 'center' }}>
                {knock === v ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.text }} /> : null}
              </View>
              <View style={{ flex: 1 }}>
                <T size={15} weight={700}>{label}</T>
                <T size={12} color={c.muted}>{sub}</T>
              </View>
              {v ? <Icon name="lock" size={18} color={c.muted} /> : null}
            </Pressable>
          ))}
        </Section>
        {user?.role === 'guest' ? <T size={13} color={c.muted}>Guests can join booths. Make a free account to keep your own.</T> : null}

        {err ? <T size={13} color={c.accentSoft}>{err}</T> : null}
        <Button label="Save and light the lamp" icon="lamp" onPress={open} disabled={busy || !name.trim() || user?.role === 'guest' || (day != null && !clock)} />
        <T size={12} color={c.muted} style={{ textAlign: 'center' }}>Your booth stays in Booths after everyone leaves. You can keep up to 5.</T>
      </Scroll>
    </Screen>
  );
}
