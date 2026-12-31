import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

import { Chip, Choice, Field, Row, useTask } from '@/components/forms';
import { Action, Body, Card, Screen, SectionTitle } from '@/components/ui';
import { discardSession, finishSession, recordSet, removeSet, updateNotes, updateRest } from '@/db/workouts';
import { exerciseById } from '@/domain/catalog';
import { readableDate } from '@/domain/dates';
import { formatWeight, toKilograms, type Feedback, type LoggedSet, type SessionExercise, type Unit } from '@/domain/model';
import { useWorkouts } from '@/features/WorkoutProvider';

const initialFeedback: Feedback = { difficulty: 'Moderate', feeling: 'Good', readiness: 'Ready', completedAll: false };

function elapsed(seconds: number) {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

function SetEditor({ entry, ordinal, unit, onSave, onRemove, busy }: {
  entry: SessionExercise; ordinal: number; unit: Unit; onSave: (set: LoggedSet, rest: boolean) => void;
  onRemove: () => void; busy: boolean;
}) {
  const saved = entry.sets.find((set) => set.ordinal === ordinal);
  const [reps, setReps] = useState(String(saved?.reps ?? entry.planned.reps));
  const [weight, setWeight] = useState(saved?.kg == null ? '' : formatWeight(saved.kg, unit));
  const timed = exerciseById(entry.exerciseId)?.timed;
  const parsedWeight = Number(weight.trim().replace(',', '.'));
  return <Card>
    <SectionTitle>Set {ordinal}</SectionTitle>
    <Field label={timed ? 'Seconds' : 'Reps'} keyboardType="number-pad" value={reps} onChangeText={setReps} maxLength={4} />
    {!timed && <Field label={`Weight (${unit}, optional)`} keyboardType="decimal-pad" value={weight} onChangeText={setWeight} maxLength={9} />}
    <Row>
      <Chip label={saved ? 'Update set' : 'Log set'} active={Boolean(saved)} disabled={busy}
        onPress={() => onSave({ ordinal, reps: Number(reps), kg: timed || !weight.trim() ? null : toKilograms(parsedWeight, unit) }, !saved)} />
      {saved && <Chip label="Remove set" onPress={onRemove} disabled={busy} />}
    </Row>
  </Card>;
}

export default function SessionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data, mutate } = useWorkouts();
  const session = data.sessions.find((item) => item.id === Number(id));
  const { run, busy, error } = useTask();
  const [now, setNow] = useState(Date.now);
  const [position, setPosition] = useState(() => {
    const first = session?.exercises.findIndex((entry) => entry.sets.length < entry.planned.sets) ?? 0;
    return Math.max(0, first);
  });
  const [notes, setNotes] = useState(session?.notes ?? '');
  const [finishing, setFinishing] = useState(false);
  const [feedback, setFeedback] = useState(initialFeedback);
  const isActive = Boolean(session && !session.completedAt);
  const back = () => router.canGoBack() ? router.back() : router.replace('/');

  useEffect(() => {
    if (!isActive) return;
    const handle = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(handle);
  }, [isActive]);

  if (!session) return <Screen title="Workout unavailable" back={back} />;
  const { unit } = data.settings;
  const entry = session.exercises[position];
  const logged = session.exercises.reduce((total, item) => total + item.sets.length, 0);
  const totalSets = session.exercises.reduce((total, item) => total + item.planned.sets, 0);
  const restSeconds = Math.ceil(((session.restUntil ?? 0) - now) / 1000);
  const completedAll = logged === totalSets;

  return <Screen title={session.name} back={back}>
    <Card>
      <Body>{readableDate(session.date)} · {logged}/{totalSets} sets logged · {elapsed(session.durationSeconds ?? (now - Date.parse(session.startedAt)) / 1000)}</Body>
      {isActive && restSeconds > 0 && <Row>
        <SectionTitle>Rest · {elapsed(restSeconds)}</SectionTitle>
        <Chip label="End rest" disabled={busy} onPress={() => void run(() => mutate((db) => updateRest(db, session.id, null)))} />
      </Row>}
    </Card>
    {isActive ? <>
      <Card>
        <SectionTitle>Exercises</SectionTitle>
        <Row>{session.exercises.map((item, index) => <Chip key={item.exerciseId}
          label={`${exerciseById(item.exerciseId)?.name ?? item.exerciseId} ${item.sets.length}/${item.planned.sets}`}
          active={index === position} onPress={() => setPosition(index)} />)}</Row>
      </Card>
      {entry && <Card>
        <SectionTitle>{exerciseById(entry.exerciseId)?.name ?? entry.exerciseId}</SectionTitle>
        <Body>Target · {entry.planned.reps} {exerciseById(entry.exerciseId)?.timed ? 'sec' : 'reps'} per set · {entry.planned.rest} sec rest</Body>
        {Array.from({ length: entry.planned.sets }, (_, index) => <SetEditor key={`${entry.exerciseId}:${index}:${unit}`}
          entry={entry} ordinal={index + 1} unit={unit} busy={busy}
          onSave={(set, rest) => void run(() => mutate((db) => recordSet(db, session.id, position, set, rest)))}
          onRemove={() => void run(() => mutate((db) => removeSet(db, session.id, position, index + 1)))} />)}
      </Card>}
      <Card>
        <Field label="Workout notes" value={notes} onChangeText={setNotes} multiline maxLength={1000} />
        <Row><Chip label="Save notes" disabled={busy || notes.trim() === session.notes}
          onPress={() => void run(() => mutate((db) => updateNotes(db, session.id, notes)))} /></Row>
        {finishing ? <>
          <SectionTitle>Workout check-in</SectionTitle>
          <Body>How difficult was it?</Body>
          <Choice choices={['Easy', 'Moderate', 'Hard'] as const} selected={feedback.difficulty}
            onChange={(difficulty) => setFeedback({ ...feedback, difficulty })} />
          <Body>How do you feel?</Body>
          <Choice choices={['Good', 'Okay', 'Poor'] as const} selected={feedback.feeling}
            onChange={(feeling) => setFeedback({ ...feedback, feeling })} />
          <Body>How ready do you feel for your next session?</Body>
          <Choice choices={['Ready', 'Unsure', 'Need rest'] as const} selected={feedback.readiness}
            onChange={(readiness) => setFeedback({ ...feedback, readiness })} />
          {error && <Body error>{error}</Body>}
          <Action label="Save completed workout" disabled={busy || !logged} onPress={() => void run(async () => {
            await mutate((db) => finishSession(db, session.id, notes, { ...feedback, completedAll })); setFinishing(false);
          })} />
          <Row><Chip label="Keep logging" onPress={() => setFinishing(false)} /></Row>
        </> : <>
          {error && <Body error>{error}</Body>}
          <Action label="Finish workout" disabled={busy || !logged} onPress={() => setFinishing(true)} />
          <Row><Chip label="Discard workout" disabled={busy} onPress={() => Alert.alert('Discard workout?', 'This deletes the sets in this session.', [
            { text: 'Cancel', style: 'cancel' }, { text: 'Discard', style: 'destructive', onPress: () => void run(async () => {
              await mutate((db) => discardSession(db, session.id)); back();
            }) },
          ])} /></Row>
        </>}
      </Card>
    </> : <>
      {session.exercises.map((item) => <Card key={item.exerciseId}>
        <SectionTitle>{exerciseById(item.exerciseId)?.name ?? item.exerciseId}</SectionTitle>
        {!item.sets.length && <Body>No sets logged</Body>}
        {item.sets.map((set) => <Body key={set.ordinal}>Set {set.ordinal} · {set.reps} {exerciseById(item.exerciseId)?.timed ? 'sec' : 'reps'}
          {set.kg === null ? '' : ` · ${formatWeight(set.kg, unit)} ${unit}`}</Body>)}
      </Card>)}
      {(session.feedback || session.notes) && <Card>
        <SectionTitle>Workout check-in</SectionTitle>
        {session.feedback && <Body>{session.feedback.difficulty} · {session.feedback.feeling} · {session.feedback.readiness}</Body>}
        {session.notes && <Body>{session.notes}</Body>}
      </Card>}
    </>}
  </Screen>;
}
