import { useMemo } from 'react';
import { useSession } from './session';
import { checklist, dayKey, milestones, mission, pace, streak, week } from './journey';

// Everything the journey screens show, computed from My words + the progress record (nothing tracked twice).
export function useJourney() {
  const { words, progress, songs, dueCount } = useSession();
  const today = dayKey();
  return useMemo(() => {
    const c = checklist(progress, words || [], songs.map((s) => s.id));
    const ms = milestones(c, (words || []).length);
    return {
      today, c, ms, next: ms.find((m) => !m.done) || null, plan: progress.plan,
      tasks: mission(progress, progress.plan, dueCount, today),
      streak: streak(progress.days, today), week: week(progress.days, today), pace: pace(progress.plan, c.pct, today),
    };
  }, [words, progress, songs, dueCount, today]);
}
