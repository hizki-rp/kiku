// Daily practice reminders as local notifications on the phone (no server). The web can't schedule them reliably,
// so there the app says so instead of pretending. Settings are per device.
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { store } from './session';
import { icsFor, reminderTime } from './meets';

export const REMINDERS_SUPPORTED = Platform.OS !== 'web';
export const DEFAULT_REMINDER = { on: false, hour: 19, minute: 0, days: [1, 2, 3, 4, 5, 6, 7] };   // 1 = Sunday … 7 = Saturday (expo-notifications)
const KEY = 'reminders';

export async function loadReminder() {
  try { return { ...DEFAULT_REMINDER, ...JSON.parse(await store.get(KEY)) }; } catch { return DEFAULT_REMINDER; }
}
export const saveReminder = (r) => store.set(KEY, JSON.stringify(r));

if (REMINDERS_SUPPORTED) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

// Ask only when the learner turns reminders on. Android needs its channel before the permission prompt.
export async function askPermission() {
  if (!REMINDERS_SUPPORTED) return false;
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('reminders', { name: 'Practice reminders', importance: Notifications.AndroidImportance.DEFAULT });
  const now = await Notifications.getPermissionsAsync();
  if (now.granted) return true;
  return (await Notifications.requestPermissionsAsync()).granted;
}

// One reminder per chosen day at the chosen time, plus one gentle "we miss you" 3 days after this visit (it stops there).
// Called on every app open, so the text reflects where the learner is right now. Weekly booth reminders are rescheduled too.
const channelId = Platform.OS === 'android' ? 'reminders' : undefined;
export async function scheduleReminders(r, text) {
  if (!REMINDERS_SUPPORTED) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!(await Notifications.getPermissionsAsync()).granted) return;
  await scheduleBooths();
  if (!r.on) return;
  for (const weekday of r.days) {
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Tomoshibi', body: text },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday, hour: r.hour, minute: r.minute, channelId },
    });
  }
  const later = new Date(); later.setDate(later.getDate() + 3); later.setHours(r.hour, r.minute, 0, 0);
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Tomoshibi', body: 'We miss you! Your words are waiting, and 3 minutes is enough to pick up again.' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: later, channelId },
  });
}
// ---- weekly booths: a reminder 10 minutes before each booth the learner follows (per device) ----
const BOOTHS_KEY = 'boothReminders';   // [{ id, name, meets }]
export async function loadBoothReminders() {
  try { return JSON.parse(await store.get(BOOTHS_KEY)) || []; } catch { return []; }
}
async function scheduleBooths() {
  for (const b of await loadBoothReminders()) {
    await Notifications.scheduleNotificationAsync({
      identifier: `booth-${b.id}`,
      content: { title: b.name, body: 'Your booth starts in 10 minutes. Pull up a stool!' },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, ...reminderTime(b.meets), channelId },
    });
  }
}
// Turns the reminder for one booth on or off; resolves to whether it's now on.
export async function toggleBoothReminder(booth) {
  const list = await loadBoothReminders();
  const on = !list.some((b) => b.id === booth.id);
  if (on && !(await askPermission())) throw new Error('Allow notifications in your phone settings to get booth reminders');
  await Promise.all(list.map((b) => Notifications.cancelScheduledNotificationAsync(`booth-${b.id}`)));   // re-adding an id isn't documented, so clear first
  await store.set(BOOTHS_KEY, JSON.stringify(on ? [...list, { id: booth.id, name: booth.name, meets: booth.meets }] : list.filter((b) => b.id !== booth.id)));
  await scheduleBooths();
  return on;
}
// Browsers can't schedule reminders, so hand over a weekly calendar event with its own alert instead.
export function addToCalendar(booth) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([icsFor(booth, `${window.location.origin}/knock/${booth.id}`)], { type: 'text/calendar' }));
  a.download = 'tomoshibi-booth.ics';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

export const testReminder = (text) => Notifications.scheduleNotificationAsync({
  content: { title: 'Tomoshibi', body: text },
  trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 3, channelId: Platform.OS === 'android' ? 'reminders' : undefined },
});

// Short, encouraging, never guilt: the most useful thing to say right now.
export function reminderText({ dueCount, next }) {
  if (dueCount) return `${dueCount} word${dueCount === 1 ? ' is' : 's are'} ready for review. Keep them fresh.`;
  if (next) {
    const p = next.parts[0];
    return `3 minutes moves you closer to ${next.title} (${p.current}/${p.target} ${p.label}).`;
  }
  return 'Your 3-minute Japanese session is waiting.';
}
