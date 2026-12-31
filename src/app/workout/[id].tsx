import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';

import { Chip, Field, Row, useTask } from '@/components/forms';
import { Action, Body, Card, Screen, SectionTitle } from '@/components/ui';
import { changeSchedule, moveSchedule, skipSchedule, startSession } from '@/db/workouts';
import { dateKey, readableDate } from '@/domain/dates';
import { lighter, progression, readiness, relocationDate, shorten, substitutions } from '@/domain/engine';
import type { Prescription } from '@/domain/model';
import { RoutineForm } from '@/features/RoutineForm';
import { useWorkouts } from '@/features/WorkoutProvider';
import { WorkoutSummary } from '@/features/WorkoutSummary';

export default function PlannedWorkout() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { data, mutate } = useWorkouts();
  const workout = data.schedule.find((item) => item.id === Number(id));
  const [editing, setEditing] = useState(false);
  const [move, setMove] = useState(false);
  const [moveDate, setMoveDate] = useState(dateKey);
  const [budget, setBudget] = useState('15');
  const [proposal, setProposal] = useState<{ title: string; exercises: Prescription[] } | null>(null);
  const { run, busy, error } = useTask();
  const back = () => router.canGoBack() ? router.back() : router.replace('/planner');
  const profile = data.profile;
  if (!workout || !profile) return <Screen title="Workout unavailable" back={back} />;
  if (editing) return <RoutineForm title="Edit planned workout" initial={workout} onBack={() => setEditing(false)}
    onSave={async (input) => { await mutate((db) => changeSchedule(db, workout, input)); setEditing(false); setProposal(null); }} />;

  const session = data.sessions.find((item) => item.scheduleId === workout.id);
  const active = data.sessions.find((item) => !item.completedAt);
  const latest = data.sessions.find((item) => item.completedAt);
  const suggestedDate = relocationDate(workout, dateKey(), profile, data.schedule);
  const swap = substitutions(workout.exercises, profile);
  const progressionItems = workout.exercises.map((item) => progression(item, data.sessions) ?? item);
  const shorter = Number(budget) >= 5 && Number(budget) <= 120 && Number.isInteger(Number(budget))
    ? shorten(workout.exercises, Number(budget)) : [];
  const canEdit = workout.status === 'planned' && !session;
  const openSession = (sessionId: number) => router.push({ pathname: '/session/[id]', params: { id: sessionId } });

  return <Screen title={workout.name} back={back}>
    <Card>
      <SectionTitle>{readableDate(workout.date)} · {workout.status === 'planned' && workout.date < dateKey() ? 'Missed' : workout.status}</SectionTitle>
      <WorkoutSummary workout={workout} details />
      {(session || (canEdit && workout.date <= dateKey())) && <Action
        label={session?.completedAt ? 'View workout log' : active ? 'Resume active workout' : 'Start workout'} disabled={busy}
        onPress={() => void run(async () => openSession(session?.id ?? active?.id ?? await mutate((db) => startSession(db, workout, workout))))} />}
      {canEdit && <Row><Chip label="Edit" disabled={busy} onPress={() => setEditing(true)} />
        <Chip label="Move" disabled={busy} onPress={() => { setMove(!move); setMoveDate(suggestedDate ?? dateKey()); }} />
        <Chip label="Skip" disabled={busy} onPress={() => void run(async () => {
          await mutate((db) => skipSchedule(db, workout)); setProposal(null); setMove(false);
        })} /></Row>}
    </Card>
    {move && canEdit && <Card>
      {suggestedDate && <Body>Next open training day · {readableDate(suggestedDate)}</Body>}
      <Field label="Move to date (YYYY-MM-DD)" value={moveDate} onChangeText={setMoveDate} autoCapitalize="none" />
      <Action label="Confirm move" disabled={busy || moveDate.trim() === workout.date} onPress={() => void run(async () => {
        await mutate((db) => moveSchedule(db, workout, moveDate.trim())); setMove(false); setProposal(null);
      })} />
    </Card>}
    {canEdit && <Card>
      <SectionTitle>Adjust this workout</SectionTitle>
      <Body>Last check-in · {readiness(latest?.feedback ?? null)}</Body>
      <Field label="Minutes available" keyboardType="number-pad" maxLength={3} value={budget} onChangeText={setBudget} />
      <Row>
        <Chip label="Shorter session" disabled={busy || !shorter.length || shorter === workout.exercises}
          onPress={() => setProposal({ title: 'Shorter session', exercises: shorter })} />
        {latest?.feedback && readiness(latest.feedback) !== 'Ready' && <Chip label="Lighter session" disabled={busy}
          onPress={() => setProposal({ title: 'Lighter session', exercises: lighter(workout.exercises) })} />}
        {swap.changed && <Chip label="Match current equipment" disabled={busy}
          onPress={() => setProposal({ title: 'Equipment substitutions', exercises: swap.exercises })} />}
        {progressionItems.some((item, index) => item !== workout.exercises[index]) && <Chip label="Review progression" disabled={busy}
          onPress={() => setProposal({ title: 'Progression', exercises: progressionItems })} />}
      </Row>
      {swap.missing.length > 0 && <Body>Review these exercises for your current setup · {swap.missing.join(', ')}</Body>}
      {proposal && <>
        <SectionTitle>{proposal.title}</SectionTitle>
        <WorkoutSummary workout={{ ...workout, exercises: proposal.exercises }} details />
        <Action label="Apply changes" disabled={busy} onPress={() => void run(async () => {
          await mutate((db) => changeSchedule(db, workout, { ...workout, exercises: proposal.exercises })); setProposal(null);
        })} />
        <Row><Chip label="Cancel changes" onPress={() => setProposal(null)} /></Row>
      </>}
    </Card>}
    {error && <Body error>{error}</Body>}
  </Screen>;
}
