import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { Chip, Field, Row, useTask } from '@/components/forms';
import { Action, Body, Card, Screen } from '@/components/ui';
import { addSchedule, deleteRoutine, favoriteRoutine, putRoutine, startSession } from '@/db/workouts';
import { dateKey } from '@/domain/dates';
import { RoutineForm } from '@/features/RoutineForm';
import { useWorkouts } from '@/features/WorkoutProvider';
import { WorkoutSummary } from '@/features/WorkoutSummary';

export default function RoutineScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { data, mutate } = useWorkouts();
  const routine = data.routines.find((item) => item.id === Number(id));
  const [editing, setEditing] = useState(false);
  const [scheduleDate, setScheduleDate] = useState(dateKey);
  const { run, busy, error } = useTask();
  const back = () => router.canGoBack() ? router.back() : router.replace('/workouts');
  const active = data.sessions.find((session) => !session.completedAt);

  if (id && !routine) return <Screen title="Routine unavailable" back={back} />;
  if (!routine || editing) return <RoutineForm title={routine ? 'Edit routine' : 'Create routine'} onBack={routine ? () => setEditing(false) : back}
    initial={routine ?? { name: '', location: data.profile?.location === 'Gym' ? 'Gym' : 'Home', exercises: [] }} onSave={async (input) => {
      const saved = await mutate((db) => putRoutine(db, input, routine?.id));
      if (routine) setEditing(false);
      else router.setParams({ id: String(saved) });
    }} />;

  function openSession(sessionId: number) {
    router.push({ pathname: '/session/[id]', params: { id: sessionId } });
  }

  return <Screen title={routine.name} back={back}>
    <Card>
      <WorkoutSummary workout={routine} details />
      <Action label={active ? 'Resume active workout' : 'Start workout'} disabled={busy}
        onPress={() => void run(async () => openSession(active?.id ?? await mutate((db) => startSession(db, routine))))} />
      <Row>
        <Chip label="Edit" onPress={() => setEditing(true)} />
        <Chip label="Favorite" active={routine.favorite} disabled={busy} onPress={() => void run(() => mutate((db) => favoriteRoutine(db, routine.id)))} />
        <Chip label="Delete routine" disabled={busy} onPress={() => Alert.alert('Delete routine?', routine.name, [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Delete', style: 'destructive', onPress: () => void run(async () => {
            await mutate((db) => deleteRoutine(db, routine.id)); back();
          }) },
        ])} />
      </Row>
    </Card>
    <Card>
      <Field label="Planner date (YYYY-MM-DD)" value={scheduleDate} onChangeText={setScheduleDate} autoCapitalize="none" />
      <Action label="Add to planner" disabled={busy} onPress={() => void run(async () => {
        await mutate((db) => addSchedule(db, [{ date: scheduleDate.trim(), routine }]));
        router.push({ pathname: '/planner', params: { date: scheduleDate.trim() } });
      })} />
      {error && <Body error>{error}</Body>}
    </Card>
  </Screen>;
}
