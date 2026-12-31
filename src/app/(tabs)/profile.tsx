import { File, Paths } from 'expo-file-system';
import { useRouter } from 'expo-router';
import { isAvailableAsync, shareAsync } from 'expo-sharing';
import { useState } from 'react';
import { Alert } from 'react-native';

import { Chip, Choice, Field, Row, useTask } from '@/components/forms';
import { Action, Body, Card, Screen, SectionTitle } from '@/components/ui';
import { themePreferences } from '@/db/repository';
import { clearData, setReminderTime, setUnit } from '@/db/workouts';
import { dateKey } from '@/domain/dates';
import { workoutCsv } from '@/domain/export';
import { setWorkoutReminders } from '@/features/reminders';
import { useWorkouts } from '@/features/WorkoutProvider';
import { useAppTheme } from '@/theme/ThemeProvider';

const themeLabels = { system: 'System', light: 'Light', dark: 'Dark' };

export default function ProfileScreen() {
  const router = useRouter();
  const { data, mutate } = useWorkouts();
  const { preference, setPreference } = useAppTheme();
  const { run, busy, error } = useTask();
  const [time, setTime] = useState(data.settings.reminderTime ?? '18:00');
  const [message, setMessage] = useState('');
  const profile = data.profile;

  function saveReminder(value: string | null) {
    void run(async () => {
      setMessage('');
      await setWorkoutReminders(value, profile?.days ?? []);
      try {
        await mutate((db) => setReminderTime(db, value));
      } catch (error) {
        await setWorkoutReminders(data.settings.reminderTime, profile?.days ?? []);
        throw error;
      }
      setMessage(value === null ? 'Workout reminders turned off.' : 'Workout reminders saved.');
    });
  }

  function exportWorkouts() {
    void run(async () => {
      if (!await isAvailableAsync()) throw new Error('File sharing is unavailable on this device.');
      const file = new File(Paths.cache, `fitpilot-workouts-${dateKey()}.csv`);
      file.create({ overwrite: true });
      file.write(workoutCsv(data.sessions, data.settings.unit));
      await shareAsync(file.uri, { mimeType: 'text/csv', dialogTitle: 'Export workout history' });
    });
  }

  function reset() {
    Alert.alert('Delete all FitPilot data?', 'Your profile, workout plans, history, and settings will be deleted from this device.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete all data', style: 'destructive', onPress: () => void run(async () => {
        if (data.settings.reminderTime) await setWorkoutReminders(null, []);
        await setPreference('system');
        await mutate(clearData);
      }) },
    ]);
  }

  return <Screen title="Profile">
    <Card>
      <SectionTitle>{profile?.name}</SectionTitle>
      {profile && <>
        <Body>{profile.goals.join(', ')} · {profile.experience}</Body>
        <Body>{profile.location} · {profile.days.join(', ')} · {profile.minutes} min per workout</Body>
      </>}
      <Action label="Edit training preferences" onPress={() => router.push('/preferences')} />
    </Card>
    <Card>
      <SectionTitle>Appearance</SectionTitle>
      <Row>{themePreferences.map((value) => <Chip key={value} label={themeLabels[value]} active={value === preference}
        disabled={busy} onPress={() => void run(() => setPreference(value))} />)}</Row>
      <SectionTitle>Weight unit</SectionTitle>
      <Choice choices={['kg', 'lb'] as const} selected={data.settings.unit}
        onChange={(value) => void run(() => mutate((db) => setUnit(db, value)))} />
    </Card>
    <Card>
      <SectionTitle>Workout reminders</SectionTitle>
      <Body>{data.settings.reminderTime ? `Scheduled at ${data.settings.reminderTime} on ${profile?.days.join(', ')}.` : 'Off'}</Body>
      <Field label="Reminder time (HH:MM)" value={time} maxLength={5} onChangeText={(value) => { setTime(value); setMessage(''); }} />
      <Row>
        <Chip label="Save reminders" disabled={busy} onPress={() => saveReminder(time.trim())} />
        {data.settings.reminderTime && <Chip label="Turn off" disabled={busy} onPress={() => saveReminder(null)} />}
      </Row>
      {message ? <Body>{message}</Body> : null}
    </Card>
    <Card>
      <SectionTitle>Your data</SectionTitle>
      <Action label="Export workout history (CSV)" disabled={busy || !data.sessions.some((item) => item.completedAt)} onPress={exportWorkouts} />
      <Row><Chip label="Delete all data" disabled={busy} onPress={reset} /></Row>
    </Card>
    {error && <Body error>{error}</Body>}
  </Screen>;
}
