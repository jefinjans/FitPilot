import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';

import { Chip, Row, useTask } from '@/components/forms';
import { Action, Body, Card, Screen, SectionTitle } from '@/components/ui';
import { addSchedule } from '@/db/workouts';
import { addDays, dateKey, readableDate, validDate, weekDates, weekday } from '@/domain/dates';
import { generateWorkout } from '@/domain/engine';
import type { RoutineInput } from '@/domain/model';
import { useWorkouts } from '@/features/WorkoutProvider';
import { WorkoutSummary } from '@/features/WorkoutSummary';

type Preview = { date: string; routine: RoutineInput; reasons: string[] };

export default function Planner() {
  const router = useRouter();
  const { date } = useLocalSearchParams<{ date?: string }>();
  const { data, mutate } = useWorkouts();
  const today = dateKey();
  const [offset, setOffset] = useState(0);
  const [preview, setPreview] = useState<Preview[] | null>(null);
  const { run, busy, error } = useTask();
  const week = weekDates(addDays(date && validDate(date) ? date : today, offset * 7));

  function changeWeek(amount: number) {
    setOffset(offset + amount);
    setPreview(null);
  }

  function createPreview() {
    const profile = data.profile;
    if (!profile) return;
    const options = week.filter((day) => day >= today && profile.days.includes(weekday(day))
      && !data.schedule.some((item) => item.date === day && (item.status === 'planned' || item.status === 'completed')));
    setPreview(options.flatMap((day, index) => {
      const workout = generateWorkout(profile, index, data.sessions);
      return workout ? [{ date: day, ...workout }] : [];
    }));
  }

  return <Screen title="Planner">
    <Card>
      <SectionTitle>{readableDate(week[0])} – {readableDate(week[6])}</SectionTitle>
      <Row><Chip label="Previous week" onPress={() => changeWeek(-1)} />
        <Chip label="Next week" onPress={() => changeWeek(1)} />
        <Chip label="This week" onPress={() => { router.setParams({ date: today }); setOffset(0); setPreview(null); }} /></Row>
      <Action label="Preview weekly plan" onPress={createPreview} disabled={week[6] < today || busy} />
    </Card>
    {preview !== null && <Card>
      <SectionTitle>Plan preview</SectionTitle>
      {preview.length ? <>
        {preview.map(({ date: day, routine, reasons }, index) => <Card key={day}>
          <SectionTitle>{readableDate(day)} · {routine.name}</SectionTitle>
          <WorkoutSummary workout={routine} details />
          {reasons.map((reason) => <Body key={reason}>{reason}</Body>)}
          <Row><Chip label="Leave this day open" disabled={busy} onPress={() => setPreview(preview.filter((_, position) => position !== index))} /></Row>
        </Card>)}
        <Action label="Save weekly plan" disabled={busy} onPress={() => void run(async () => {
          await mutate((db) => addSchedule(db, preview, true));
          setPreview(null);
        })} />
      </> : <Body>No open workout days in this week. Check your selected days or exercise preferences.</Body>}
      <Row><Chip label="Close preview" disabled={busy} onPress={() => setPreview(null)} /></Row>
    </Card>}
    {error && <Body error>{error}</Body>}
    {week.map((day) => {
      const workouts = data.schedule.filter((item) => item.date === day);
      return <Card key={day}>
        <SectionTitle>{readableDate(day)}{day === today ? ' · Today' : ''}</SectionTitle>
        {!workouts.length && <Body>Open</Body>}
        {workouts.map((item) => <Row key={item.id}><Chip label={`${item.name} · ${item.status === 'planned' && day < today ? 'Missed' : item.status}`}
          onPress={() => router.push({ pathname: '/workout/[id]', params: { id: item.id } })} /></Row>)}
      </Card>;
    })}
  </Screen>;
}
