import { useRouter } from 'expo-router';

import { Chip, Row } from '@/components/forms';
import { Action, Body, Card, Screen, SectionTitle } from '@/components/ui';
import { dateKey, readableDate } from '@/domain/dates';
import { useWorkouts } from '@/features/WorkoutProvider';
import { WorkoutSummary } from '@/features/WorkoutSummary';

export default function Home() {
  const router = useRouter();
  const { data } = useWorkouts();
  const today = dateKey();
  const active = data.sessions.find((item) => !item.completedAt);
  const upcoming = data.schedule.find((item) => item.status === 'planned' && item.date >= today);
  const last = data.sessions.find((item) => item.completedAt);

  return <Screen title={`Hi, ${data.profile?.name ?? 'there'}`}>
    {active && <Card>
      <SectionTitle>Workout in progress</SectionTitle>
      <Body>{active.name}</Body>
      <Action label="Resume workout" onPress={() => router.push({ pathname: '/session/[id]', params: { id: active.id } })} />
    </Card>}
    <Card>
      <SectionTitle>{upcoming?.date === today ? 'Today’s workout' : 'Next workout'}</SectionTitle>
      {upcoming ? <>
        <Body>{upcoming.name} · {readableDate(upcoming.date)}</Body>
        <WorkoutSummary workout={upcoming} />
        <Action label="View workout" onPress={() => router.push({ pathname: '/workout/[id]', params: { id: upcoming.id } })} />
      </> : <>
        <Body>Set up your next training week in Planner.</Body>
        <Action label="Open planner" onPress={() => router.push('/planner')} />
      </>}
    </Card>
    {last && <Card>
      <SectionTitle>Last completed workout</SectionTitle>
      <Body>{last.name} · {readableDate(last.date)}</Body>
      <Row><Chip label="View progress" onPress={() => router.push('/progress')} /></Row>
    </Card>}
  </Screen>;
}
