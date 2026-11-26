import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Button, Chip, Empty, Scroll, Screen, Section, Switch, T, TopBar } from '../components/ui';
import { askPermission, loadReminder, REMINDERS_SUPPORTED, reminderText, saveReminder, scheduleReminders, testReminder } from '../lib/reminders';
import { useJourney } from '../lib/useJourney';
import { useSession } from '../lib/session';
import { c } from '../lib/theme';

const DAYS = [[2, 'Mon'], [3, 'Tue'], [4, 'Wed'], [5, 'Thu'], [6, 'Fri'], [7, 'Sat'], [1, 'Sun']];   // expo-notifications: 1 = Sunday
const TIMES = [[7, 0], [12, 30], [19, 0], [21, 0]];
const hhmm = (h, m) => `${h}:${String(m).padStart(2, '0')}`;

// Daily reminder: one gentle notification a day at most. Permission is asked only when it's turned on.
export default function Reminders() {
  const [r, setR] = useState(null);
  const [msg, setMsg] = useState('');
  const { dueCount } = useSession();
  const { next } = useJourney();
  const text = reminderText({ dueCount, next });
  useEffect(() => { loadReminder().then(setR); }, []);

  const apply = async (patch) => {
    const nr = { ...r, ...patch };
    setR(nr); setMsg('');
    await saveReminder(nr);
    await scheduleReminders(nr, text).catch((e) => setMsg(`Couldn't schedule the reminder: ${e.message}`));
  };
  const toggle = async () => {
    if (r.on) return apply({ on: false });
    if (!(await askPermission())) return setMsg('Notifications are off for Tomoshibi. Turn them on in your phone\'s settings, then try again.');
    apply({ on: true });
  };
  const shift = (mins) => { const t = (r.hour * 60 + r.minute + mins + 1440) % 1440; apply({ hour: Math.floor(t / 60), minute: t % 60 }); };

  return (
    <Screen>
      <TopBar title="Daily reminder" sub="A nudge to keep your lamp lit" />
      <Scroll>
        {!REMINDERS_SUPPORTED ? (
          <Empty title="Reminders live in the phone app"
            sub="Browsers can't reliably wake a website at a set time, so we won't pretend. Install Tomoshibi on your phone for daily reminders. On the web, today's mission is waiting on the Learn tab whenever you open it." />
        ) : !r ? null : (
          <>
            <T size={13} color={c.muted}>Turn it on and your phone will ask once if Tomoshibi may send notifications. You'll get at most one a day, plus a single "we miss you" if you're away for 3 days. Never more.</T>
            <Switch label="Remind me to practise" sub={r.on ? `${hhmm(r.hour, r.minute)} · ${r.days.length === 7 ? 'every day' : `${r.days.length} days a week`}` : 'Off'} on={r.on} onPress={toggle} />
            {msg ? <T size={13} color={c.accentSoft}>{msg}</T> : null}
            {r.on ? (
              <>
                <Section title="Time">
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {TIMES.map(([h, m]) => <Chip key={`${h}${m}`} label={hhmm(h, m)} on={r.hour === h && r.minute === m} onPress={() => apply({ hour: h, minute: m })} />)}
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Button small kind="ghost" label="−15 min" onPress={() => shift(-15)} />
                    <T size={20} weight={900} style={{ minWidth: 72, textAlign: 'center' }} accessibilityLabel={`Reminder time ${hhmm(r.hour, r.minute)}`}>{hhmm(r.hour, r.minute)}</T>
                    <Button small kind="ghost" label="+15 min" onPress={() => shift(15)} />
                  </View>
                </Section>
                <Section title="Days">
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {DAYS.map(([d, label]) => (
                      <Chip key={d} label={label} on={r.days.includes(d)} disabled={r.days.length === 1 && r.days.includes(d)}
                        onPress={() => apply({ days: r.days.includes(d) ? r.days.filter((x) => x !== d) : [...r.days, d] })} />
                    ))}
                  </View>
                </Section>
                <Section title="What it will say">
                  <T size={14} color={c.lyricEn}>"{text}"</T>
                  <Button kind="ghost" icon="bell" label="Send a test notification" onPress={() => testReminder(text).then(() => setMsg('Sent: it arrives in a few seconds.'), (e) => setMsg(e.message))} />
                </Section>
              </>
            ) : null}
          </>
        )}
      </Scroll>
    </Screen>
  );
}
