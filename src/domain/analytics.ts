import { exerciseById } from './catalog.ts';
import { addDays, startOfWeek } from './dates.ts';
import type { ScheduledWorkout, Session } from './model.ts';

export function workoutStats(sessions: Session[], schedule: ScheduledWorkout[], today: string, weeks: number) {
  const thisWeek = startOfWeek(today);
  const from = addDays(thisWeek, -7 * (weeks - 1));
  const history = sessions.filter((session) => session.completedAt && session.date >= from && session.date <= today);
  const buckets = Array.from({ length: weeks }, (_, index) => ({ week: addDays(from, index * 7), count: 0 }));
  const byWeek = new Map(buckets.map((entry) => [entry.week, entry]));
  const records = new Map<string, { exerciseId: string; value: number; reps: number; kg: number | null; sessionId: number }>();
  const scheduled = schedule.filter((item) => item.date >= from && item.date <= today
    && (item.status === 'completed' || item.status === 'skipped' || (item.status === 'planned' && item.date < today)));

  for (const session of history) byWeek.get(startOfWeek(session.date))!.count++;
  for (const session of sessions) {
    if (!session.completedAt) continue;
    for (const exercise of session.exercises) {
      for (const set of exercise.sets) {
        const key = `${exercise.exerciseId}:${set.kg === null ? 'unweighted' : 'weighted'}`;
        const value = set.kg ?? set.reps;
        const previous = records.get(key);
        if (previous && (previous.value > value || (previous.value === value && previous.reps >= set.reps))) continue;
        records.set(key, { exerciseId: exercise.exerciseId, value, reps: set.reps, kg: set.kg, sessionId: session.id });
      }
    }
  }
  let streak = 0;
  let week = thisWeek;
  const trainedWeeks = new Set(sessions.filter((session) => session.completedAt && session.date <= today)
    .map((session) => startOfWeek(session.date)));
  if (!trainedWeeks.has(week)) week = addDays(week, -7);
  while (trainedWeeks.has(week)) {
    streak++;
    week = addDays(week, -7);
  }
  return {
    history, buckets, streak, records: [...records.values()].sort((a, b) =>
      (exerciseById(a.exerciseId)?.name ?? a.exerciseId).localeCompare(exerciseById(b.exerciseId)?.name ?? b.exerciseId)),
    adherence: scheduled.length ? scheduled.filter((item) => item.status === 'completed').length / scheduled.length : null,
    minutes: Math.round(history.reduce((total, session) => total + (session.durationSeconds ?? 0), 0) / 60),
  };
}
