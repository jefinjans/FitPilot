import { useState } from 'react';

import { Chip, Choice, Field, MultiChoice, Row, useTask } from '@/components/forms';
import { Action, Body, Card, Screen, SectionTitle } from '@/components/ui';
import { putProfile } from '@/db/workouts';
import { exerciseById } from '@/domain/catalog';
import { ages, days, emptyProfile, equipment, goals, levels, locations, styles, validateProfile, type Profile } from '@/domain/model';

import { ExercisePicker } from './ExercisePicker';
import { setWorkoutReminders } from './reminders';
import { useWorkouts } from './WorkoutProvider';

export function ProfileForm({ onboarding = false, onDone, onBack }: {
  onboarding?: boolean; onDone?: () => void; onBack?: () => void;
}) {
  const { data, mutate } = useWorkouts();
  const [profile, setProfile] = useState(data.profile ?? emptyProfile);
  const [minutes, setMinutes] = useState(String(profile.minutes));
  const [picker, setPicker] = useState<'preferred' | 'avoided' | null>(null);
  const { busy, error, run } = useTask();

  function update<K extends keyof Profile>(key: K, value: Profile[K]) {
    setProfile((current) => ({ ...current, [key]: value }));
  }

  return <Screen title={onboarding ? 'Set up FitPilot' : 'Training preferences'} back={onBack}>
    {onboarding && <Body>Set your goals and schedule to build your first workout plan.</Body>}
    <Card>
      <SectionTitle>About you</SectionTitle>
      <Field label="Display name" value={profile.name} maxLength={40} onChangeText={(value) => update('name', value)} />
      <Body>Age range (optional)</Body>
      <Choice choices={ages} selected={profile.age} onChange={(value) => update('age', value)} />
      <Body>Experience</Body>
      <Choice choices={levels} selected={profile.experience} onChange={(value) => update('experience', value)} />
    </Card>
    <Card>
      <SectionTitle>Goals and schedule</SectionTitle>
      <Body>Select your primary goal first. Current primary goal: {profile.goals[0] ?? 'None'}</Body>
      <MultiChoice choices={goals} selected={profile.goals} onChange={(value) => update('goals', value)} />
      <Body>Workout days</Body>
      <MultiChoice choices={days} selected={profile.days} onChange={(value) => update('days', value)} />
      <Field label="Minutes per session" value={minutes} keyboardType="number-pad" maxLength={3} onChangeText={setMinutes} />
    </Card>
    <Card>
      <SectionTitle>Training setup</SectionTitle>
      <Body>Location</Body>
      <Choice choices={locations} selected={profile.location} onChange={(value) => update('location', value)} />
      <Body>Equipment available</Body>
      <MultiChoice choices={equipment} selected={profile.equipment} onChange={(value) => update('equipment', value)} />
      <Body>Training style</Body>
      <Choice choices={styles} selected={profile.style} onChange={(value) => update('style', value)} />
    </Card>
    <Card>
      <SectionTitle>Exercise preferences</SectionTitle>
      {(['preferred', 'avoided'] as const).map((key) => <Row key={key}>
        <Chip label={key === 'preferred' ? 'Add favorite' : 'Add exercise to avoid'} onPress={() => setPicker(key)} />
        {profile[key].map((id) => <Chip key={id} label={`Remove ${exerciseById(id)?.name ?? id}`} active
          onPress={() => update(key, profile[key].filter((item) => item !== id))} />)}
      </Row>)}
    </Card>
    {error && <Body error>{error}</Body>}
    <Action label={onboarding ? 'Create profile' : 'Save preferences'} disabled={busy} onPress={() => {
      void run(async () => {
        const input = { ...profile, minutes: Number(minutes) };
        const validationError = validateProfile(input);
        if (validationError) throw new Error(validationError);
        const time = data.settings.reminderTime;
        const oldDays = data.profile?.days ?? [];
        const changedDays = oldDays.length !== input.days.length || oldDays.some((day) => !input.days.includes(day));
        if (time && changedDays) await setWorkoutReminders(time, input.days);
        try {
          await mutate((db) => putProfile(db, input));
        } catch (error) {
          if (time && changedDays) await setWorkoutReminders(time, oldDays);
          throw error;
        }
        onDone?.();
      });
    }} />
    {picker && <ExercisePicker title={picker === 'preferred' ? 'Favorite exercise' : 'Exercise to avoid'}
      onClose={() => setPicker(null)} onSelect={(exercise) => {
        const other = picker === 'preferred' ? 'avoided' : 'preferred';
        setProfile((current) => ({ ...current, [picker]: [...new Set([...current[picker], exercise.id])],
          [other]: current[other].filter((id) => id !== exercise.id) }));
        setPicker(null);
      }} />}
  </Screen>;
}
