import { Body } from '@/components/ui';
import { exerciseById } from '@/domain/catalog';
import { estimateSeconds } from '@/domain/engine';
import type { RoutineInput } from '@/domain/model';

export function WorkoutSummary({ workout, details = false }: { workout: RoutineInput; details?: boolean }) {
  return <>
    <Body>{workout.location} · {workout.exercises.length} exercises · ~{Math.ceil(estimateSeconds(workout.exercises) / 60)} min</Body>
    {details && workout.exercises.map((item) => {
      const exercise = exerciseById(item.exerciseId);
      return <Body key={item.exerciseId}>{exercise?.name ?? item.exerciseId} · {item.sets} × {item.reps}{exercise?.timed ? ' sec' : ' reps'} · {item.rest} sec rest{item.reason ? `\n${item.reason}` : ''}</Body>;
    })}
  </>;
}
