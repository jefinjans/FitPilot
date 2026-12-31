import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Chip, Choice, Row } from '@/components/forms';
import { Body, Card, Screen, SectionTitle } from '@/components/ui';
import { workoutStats } from '@/domain/analytics';
import { exerciseById } from '@/domain/catalog';
import { dateKey, readableDate } from '@/domain/dates';
import { formatWeight } from '@/domain/model';
import { useWorkouts } from '@/features/WorkoutProvider';
import { useAppTheme } from '@/theme/ThemeProvider';

export default function Progress() {
  const router = useRouter();
  const { data } = useWorkouts();
  const { colors } = useAppTheme();
  const [range, setRange] = useState<'4 weeks' | '12 weeks'>('4 weeks');
  const [panel, setPanel] = useState<'History' | 'Records'>('History');
  const stats = workoutStats(data.sessions, data.schedule, dateKey(), range === '4 weeks' ? 4 : 12);
  const maximum = Math.max(1, ...stats.buckets.map((item) => item.count));
  const openSession = (id: number) => router.push({ pathname: '/session/[id]', params: { id } });

  return <Screen title="Progress">
    <Choice choices={['4 weeks', '12 weeks'] as const} selected={range} onChange={setRange} />
    <Card>
      <SectionTitle>Training overview</SectionTitle>
      <Body>{stats.history.length} workouts · {stats.minutes} min · {stats.streak} consecutive training weeks</Body>
      <Body>Plan completion · {stats.adherence === null ? 'No past workouts scheduled' : `${Math.round(stats.adherence * 100)}%`}</Body>
    </Card>
    <Card>
      <SectionTitle>Workouts by week</SectionTitle>
      {stats.buckets.map(({ week, count }) => <View key={week} accessibilityLabel={`Week of ${readableDate(week)}, ${count} workouts`}>
        <Body>{readableDate(week)} · {count}</Body>
        <View style={{ height: 7, borderRadius: 8, backgroundColor: colors.border }}>
          <View style={{ height: 7, borderRadius: 8, backgroundColor: colors.accent, width: `${100 * count / maximum}%` }} />
        </View>
      </View>)}
    </Card>
    <Choice choices={['History', 'Records'] as const} selected={panel} onChange={setPanel} />
    {panel === 'History' ? <>
      {!stats.history.length && <Body>No completed workouts in this period.</Body>}
      {stats.history.map((session) => <Card key={session.id}>
        <SectionTitle>{session.name}</SectionTitle>
        <Body>{readableDate(session.date)} · {Math.round((session.durationSeconds ?? 0) / 60)} min</Body>
        <Row><Chip label="View workout log" onPress={() => openSession(session.id)} /></Row>
      </Card>)}
    </> : <>
      <Body>Best sets across your complete workout history</Body>
      {!stats.records.length && <Body>Log a workout to see your records.</Body>}
      {stats.records.map((record) => {
        const exercise = exerciseById(record.exerciseId);
        const { unit } = data.settings;
        return <Card key={`${record.exerciseId}:${record.kg === null}`}>
          <SectionTitle>{exercise?.name ?? record.exerciseId}</SectionTitle>
          <Body>{record.kg === null ? `${record.reps} ${exercise?.timed ? 'sec' : 'reps'}`
            : `${formatWeight(record.kg, unit)} ${unit} × ${record.reps}`}</Body>
          <Row><Chip label="View record workout" onPress={() => openSession(record.sessionId)} /></Row>
        </Card>;
      })}
    </>}
  </Screen>;
}
