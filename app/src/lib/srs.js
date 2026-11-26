// Spaced repetition for My words (SM-2, simplified to three buttons beginners understand).
// Times are unix seconds; due_at 0 means due now. Pure functions: the server only stores what these return.
const DAY = 86400;
export const nowS = () => Math.floor(Date.now() / 1000);
export const isDue = (w, t = nowS()) => (w.due_at || 0) <= t;

// rating: 'again' (forgot) | 'good' (remembered) | 'easy' (instant). Returns the fields to save.
export function review(w, rating, t = nowS()) {
  let iv = w.interval_days || 0, ease = w.ease || 2.5;
  const reps = w.reps || 0, lapses = w.lapses || 0;
  if (rating === 'again') return { interval_days: 0, ease: Math.max(1.3, ease - 0.2), reps: 0, lapses: lapses + 1, due_at: t + 60, known: false };
  if (rating === 'good') iv = reps === 0 ? 1 : reps === 1 ? 3 : Math.round(iv * ease);
  else { iv = reps === 0 ? 4 : Math.round(Math.max(iv, 1) * ease * 1.3); ease = Math.min(3, ease + 0.15); }
  return { interval_days: iv, ease, reps: reps + 1, lapses, due_at: t + iv * DAY, known: iv >= 7 };
}

// When a word comes back: "now", "in 3 h", "in 4 d".
export function dueIn(w, t = nowS()) {
  const s = (w.due_at || 0) - t;
  if (s <= 0) return 'now';
  if (s < 3600) return `in ${Math.ceil(s / 60)} min`;
  if (s < DAY) return `in ${Math.round(s / 3600)} h`;
  return `in ${Math.round(s / DAY)} d`;
}
