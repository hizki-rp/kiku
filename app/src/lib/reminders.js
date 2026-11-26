// Daily practice reminders as local notifications on the phone (no server). The web can't schedule them reliably,
// so there the app says so instead of pretending. Settings are per device.
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { store } from './session';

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
// Called on every app open, so the text reflects where the learner is right now.
export async function scheduleReminders(r, text) {
  if (!REMINDERS_SUPPORTED) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!r.on || !(await Notifications.getPermissionsAsync()).granted) return;
  const channelId = Platform.OS === 'android' ? 'reminders' : undefined;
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
