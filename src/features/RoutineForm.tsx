import { useState } from 'react';

import { Chip, Choice, Field, Row, useTask } from '@/components/forms';
import { Action, Body, Card, Screen, SectionTitle } from '@/components/ui';
import { exerciseById } from '@/domain/catalog';
import { alternatives, estimateSeconds } from '@/domain/engine';
import { defaultPrescription, type Exercise, type RoutineInput } from '@/domain/model';
import { ExercisePicker } from './ExercisePicker';

export function RoutineForm({ initial, title, onBack, onSave }: {
  initial: RoutineInput; title: string; onBack: () => void; onSave: (routine: RoutineInput) => Promise<void>;
}) {
  const [name, setName] = useState(initial.name);
  const [location, setLocation] = useState(initial.location);
  const [entries, setEntries] = useState(initial.exercises.map((item) => ({
    ...item, sets: String(item.sets), reps: String(item.reps), rest: String(item.rest),
  })));
  const [picker, setPicker] = useState<number | null>(null);
  const { run, busy, error } = useTask();
  const exercises = entries.map((item) => ({ ...item, sets: Number(item.sets), reps: Number(item.reps), rest: Number(item.rest) }));
  const options = picker !== null && picker >= 0 ? alternatives(entries[picker].exerciseId) : undefined;
  const selected = new Set(entries.map((entry) => entry.exerciseId));

  function select(exercise: Exercise) {
    const item = defaultPrescription(exercise);
    const entry = { ...item, sets: String(item.sets), reps: String(item.reps), rest: String(item.rest) };
    setEntries((items) => picker === -1 ? [...items, entry] : items.map((old, index) => index === picker ? entry : old));
    setPicker(null);
  }

  return <Screen title={title} back={onBack}>
    <Card>
      <Field label="Workout name" value={name} maxLength={60} onChangeText={setName} />
      <Choice choices={['Home', 'Gym'] as const} selected={location} onChange={setLocation} />
      {entries.length > 0 && <Body>Estimated time · {Math.ceil(estimateSeconds(exercises) / 60)} min</Body>}
    </Card>
    {entries.map((entry, index) => {
      const exercise = exerciseById(entry.exerciseId);
      const fields = [['sets', 'Sets'], ['reps', exercise?.timed ? 'Seconds per set' : 'Reps per set'], ['rest', 'Rest (seconds)']] as const;
      return <Card key={entry.exerciseId}>
        <SectionTitle>{exercise?.name ?? entry.exerciseId}</SectionTitle>
        {fields.map(([key, label]) => <Field key={key} label={label} value={entry[key]} keyboardType="number-pad" maxLength={4}
          onChangeText={(value) => setEntries((items) => items.map((item, position) => position === index ? { ...item, [key]: value, reason: undefined } : item))} />)}
        <Row>
          <Chip label="Swap exercise" onPress={() => setPicker(index)} />
          <Chip label="Remove" onPress={() => setEntries((items) => items.filter((_, position) => position !== index))} />
        </Row>
      </Card>;
    })}
    <Row><Chip label="Add exercise" disabled={entries.length >= 20} onPress={() => setPicker(-1)} /></Row>
    {error && <Body error>{error}</Body>}
    <Action label="Save workout" disabled={busy} onPress={() => void run(() => onSave({ name, location, exercises }))} />
    {picker !== null && <ExercisePicker title={picker < 0 ? 'Add exercise' : 'Swap exercise'} onClose={() => setPicker(null)}
      options={options?.filter((exercise) => !selected.has(exercise.id))} onSelect={select} excluded={selected} />}
  </Screen>;
}
