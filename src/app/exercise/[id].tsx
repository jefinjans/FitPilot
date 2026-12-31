import { useLocalSearchParams, useRouter } from 'expo-router';

import { Chip, Row, useTask } from '@/components/forms';
import { Body, Card, Screen, SectionTitle } from '@/components/ui';
import { putProfile } from '@/db/workouts';
import { exerciseById } from '@/domain/catalog';
import { alternatives } from '@/domain/engine';
import { useWorkouts } from '@/features/WorkoutProvider';

export default function ExerciseDetails() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, mutate } = useWorkouts();
  const { run, busy, error } = useTask();
  const exercise = exerciseById(id);
  if (!exercise || !data.profile) return <Screen title="Exercise unavailable" back={() => router.back()} />;
  const profile = data.profile;
  return <Screen title={exercise.name} back={() => router.back()}>
    <Card>
      <Body>{exercise.description}</Body>
      <Body>{exercise.level} · {exercise.gear.join(', ') || 'Bodyweight'}</Body>
      <SectionTitle>How to do it</SectionTitle>
      {exercise.steps.map((step, index) => <Body key={step}>{index + 1}. {step}</Body>)}
      <Body>{exercise.safety}</Body>
      <Row>{(['preferred', 'avoided'] as const).map((key) => {
        const selected = profile[key].includes(id);
        const other = key === 'preferred' ? 'avoided' : 'preferred';
        return <Chip key={key} label={key === 'preferred' ? 'Favorite' : 'Avoid'} active={selected} disabled={busy}
          onPress={() => void run(() => mutate((db) => putProfile(db, { ...profile,
            [key]: selected ? profile[key].filter((item) => item !== id) : [...profile[key], id],
            [other]: profile[other].filter((item) => item !== id),
          })))} />;
      })}</Row>
      {error && <Body error>{error}</Body>}
    </Card>
    <Card>
      <SectionTitle>Alternatives</SectionTitle>
      {alternatives(id).length ? <Row>{alternatives(id).map((item) => <Chip key={item.id} label={item.name}
        onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: item.id } })} />)}</Row> : <Body>No similar movement in the library yet.</Body>}
    </Card>
  </Screen>;
}
