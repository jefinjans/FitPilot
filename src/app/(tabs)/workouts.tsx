import { useRouter } from 'expo-router';
import { useState } from 'react';

import { Chip, Choice, Field, Row } from '@/components/forms';
import { Action, Body, Card, Screen, SectionTitle } from '@/components/ui';
import { catalog } from '@/domain/catalog';
import { equipment, levels } from '@/domain/model';
import { useWorkouts } from '@/features/WorkoutProvider';
import { WorkoutSummary } from '@/features/WorkoutSummary';

const categories = ['All', ...new Set(catalog.map((item) => item.category))];

export default function Workouts() {
  const router = useRouter();
  const { data } = useWorkouts();
  const [tab, setTab] = useState<'Routines' | 'Exercise library'>('Routines');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [gear, setGear] = useState('Any equipment');
  const [level, setLevel] = useState('Any level');
  const exercises = catalog.filter((item) => (category === 'All' || item.category === category)
    && (level === 'Any level' || item.level === level)
    && (gear === 'Any equipment' || (gear === 'Bodyweight' ? !item.gear.length : item.gear.includes(gear)))
    && `${item.name} ${item.muscles} ${item.gear.join(' ')}`.toLowerCase().includes(query.trim().toLowerCase()));

  return <Screen title="Workouts">
    <Choice choices={['Routines', 'Exercise library'] as const} selected={tab} onChange={setTab} />
    {tab === 'Routines' ? <>
      <Action label="Create routine" onPress={() => router.push('/routine')} />
      {!data.routines.length && <Body>Save a routine to use again or add to your planner.</Body>}
      {data.routines.map((routine) => <Card key={routine.id}>
        <SectionTitle>{routine.favorite ? '★ ' : ''}{routine.name}</SectionTitle>
        <WorkoutSummary workout={routine} />
        <Row><Chip label="Open routine" onPress={() => router.push({ pathname: '/routine', params: { id: routine.id } })} /></Row>
      </Card>)}
    </> : <>
      <Field label="Search exercises" value={query} onChangeText={setQuery} />
      <Choice choices={categories} selected={category} onChange={setCategory} />
      <Choice choices={['Any equipment', 'Bodyweight', ...equipment]} selected={gear} onChange={setGear} />
      <Choice choices={['Any level', ...levels]} selected={level} onChange={setLevel} />
      {!exercises.length && <Body>No matching exercises.</Body>}
      {exercises.map((item) => <Card key={item.id}>
        <SectionTitle>{item.name}</SectionTitle>
        <Body>{item.muscles} · {item.gear.join(', ') || 'Bodyweight'} · {item.level}</Body>
        <Row><Chip label="View exercise" onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: item.id } })} /></Row>
      </Card>)}
    </>}
  </Screen>;
}
