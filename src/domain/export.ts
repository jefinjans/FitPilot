import { exerciseById } from './catalog.ts';
import { formatWeight, type Session, type Unit } from './model.ts';

function cell(value: string | number) {
  const text = String(value);
  const safe = typeof value === 'string' && /^\s*[=+@-]|^[\t\r\n]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function workoutCsv(sessions: Session[], unit: Unit) {
  const columns = ['date', 'workout', 'started_at', 'completed_at', 'duration_seconds', 'exercise', 'set',
    'reps', 'seconds', `weight_${unit}`, 'difficulty', 'feeling', 'readiness', 'notes'];
  const rows = sessions.filter((session) => session.completedAt).flatMap((session) =>
    session.exercises.flatMap((exercise) => {
      const details = exerciseById(exercise.exerciseId);
      return exercise.sets.map((set) => [
        session.date, session.name, session.startedAt, session.completedAt ?? '', session.durationSeconds ?? '',
        details?.name ?? exercise.exerciseId, set.ordinal, details?.timed ? '' : set.reps, details?.timed ? set.reps : '',
        set.kg === null ? '' : formatWeight(set.kg, unit), session.feedback?.difficulty ?? '',
        session.feedback?.feeling ?? '', session.feedback?.readiness ?? '', session.notes,
      ]);
    }));
  return [columns, ...rows].map((row) => row.map(cell).join(',')).join('\r\n') + '\r\n';
}
