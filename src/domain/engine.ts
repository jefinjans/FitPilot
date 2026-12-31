import { catalog, exerciseById } from './catalog.ts';
import { addDays, weekday } from './dates.ts';
import { defaultPrescription, levels, type Exercise, type Feedback, type Prescription, type Profile, type RoutineInput, type ScheduledWorkout, type Session } from './model.ts';

const fullBodyMovements = ['knee dominant', 'horizontal push', 'horizontal pull', 'hip dominant', 'core stability', 'full body'];
const enduranceMovements = ['cardio', 'full body', 'knee dominant', 'core stability', 'hip mobility'];
const mobilityMovements = ['spine mobility', 'hip mobility', 'ankle mobility', 'shoulder control', 'core stability'];

export function compatible(exercise: Exercise, profile: Profile) {
  return !profile.avoided.includes(exercise.id)
    && exercise.gear.every((item) => profile.equipment.includes(item))
    && levels.indexOf(exercise.level) <= levels.indexOf(profile.experience);
}

export function alternatives(id: string, profile?: Profile) {
  const exercise = exerciseById(id);
  if (!exercise) return [];
  return catalog.filter((candidate) => candidate.id !== id && candidate.movement === exercise.movement
    && (!profile || compatible(candidate, profile)));
}

export function estimateSeconds(exercises: Prescription[]) {
  return 180 + exercises.reduce((total, item) => total + 35
    + item.sets * (exerciseById(item.exerciseId)?.timed ? item.reps : item.reps * 4)
    + (item.sets - 1) * item.rest, 0);
}

export function generateWorkout(
  profile: Profile, sessionIndex = 0, history: Session[] = [],
): { routine: RoutineInput; reasons: string[] } | null {
  const goal = profile.goals[0];
  const mobility = goal === 'Mobility' || profile.style === 'Mobility';
  const endurance = goal === 'Endurance' || goal === 'Weight management' || profile.style === 'Cardio';
  const preferredLocation = profile.location === 'Gym' ? 'Gym' : 'Home';
  const emphasis = mobility ? mobilityMovements : endurance ? enduranceMovements : fullBodyMovements;
  const ordered = sessionIndex % 2 === 1 && !mobility && !endurance
    ? ['hip dominant', 'horizontal pull', 'horizontal push', 'knee dominant', 'core stability', 'full body']
    : emphasis;
  const exercises: Prescription[] = [];
  const recentlyLogged = new Set(history.filter((session) => session.completedAt).slice(0, 3)
    .flatMap((session) => session.exercises.filter((entry) => entry.sets.length).map((entry) => entry.exerciseId)));
  const pool = catalog.filter((exercise) => compatible(exercise, profile)
    && (profile.style !== 'Bodyweight' || exercise.gear.length === 0));
  const score = (exercise: Exercise) => Number(profile.preferred.includes(exercise.id)) * 10
    + Number(recentlyLogged.has(exercise.id)) * 2
    + Number(exercise.gear.length > 0 && (goal === 'Strength' || goal === 'Muscle development'
      || profile.style === 'Strength training' || preferredLocation === 'Gym')) * 3;
  const ranked = [...pool].sort((a, b) => score(b) - score(a) || a.id.localeCompare(b.id));
  const movements = [...new Set([...ordered, ...ranked.map((exercise) => exercise.movement)])];
  const maximumExercises = profile.minutes < 20 ? 3 : profile.minutes < 40 ? 4 : 6;
  for (const movement of movements) {
    if (exercises.length >= maximumExercises) break;
    const candidate = ranked.find((exercise) => exercise.movement === movement);
    if (!candidate) continue;
    const item = defaultPrescription(candidate);
    const primaryStrength = !candidate.timed && goal === 'Strength' && profile.experience !== 'Beginner';
    item.sets = profile.experience !== 'Beginner' && profile.minutes >= 30 && !candidate.timed ? 3 : 2;
    item.reps = candidate.timed ? (movement === 'cardio' ? 120 : 30)
      : primaryStrength ? 6 : goal === 'Muscle development' ? 10 : 8;
    item.rest = primaryStrength ? 90 : candidate.timed ? 40 : 60;
    const preference = profile.preferred.includes(candidate.id) ? ' You marked it as preferred.'
      : recentlyLogged.has(candidate.id) ? ' You logged it recently.' : '';
    item.reason = `${movement[0].toUpperCase()}${movement.slice(1)} work suited to your equipment and experience.${preference}`;
    if (estimateSeconds([...exercises, item]) <= profile.minutes * 60) exercises.push(item);
  }
  if (!exercises.length) return null;
  return {
    routine: { name: mobility ? 'Mobility session' : endurance ? 'Endurance session' : 'Full-body session',
      location: preferredLocation, exercises },
    reasons: [`Prioritizes ${goal.toLowerCase()} within your ${profile.minutes}-minute target.`,
      'Uses your available equipment, experience, and exercise preferences.'],
  };
}

export function readiness(feedback: Feedback | null) {
  if (!feedback) return 'No feedback';
  if (feedback.readiness === 'Need rest' || feedback.feeling === 'Poor') return 'Low readiness';
  if (feedback.readiness === 'Unsure' || feedback.difficulty === 'Hard') return 'Take it easy';
  return 'Ready';
}

export function shorten(exercises: Prescription[], minutes: number) {
  if (estimateSeconds(exercises) <= minutes * 60) return exercises;
  const shorter = exercises.map((item) => ({ ...item, sets: Math.min(item.sets, 2) }));
  while (shorter.length > 1 && estimateSeconds(shorter) > minutes * 60) shorter.pop();
  if (shorter.length && estimateSeconds(shorter) > minutes * 60) shorter[0].sets = 1;
  return estimateSeconds(shorter) <= minutes * 60 ? shorter : [];
}

export function lighter(exercises: Prescription[]) {
  return exercises.map((item) => ({
    ...item,
    sets: Math.max(1, item.sets - 1),
    reps: Math.max(1, Math.floor(item.reps * 0.8)),
    reason: 'Fewer sets or reps following your readiness feedback.',
  }));
}

export function relocationDate(workout: ScheduledWorkout, date: string, profile: Profile, schedule: ScheduledWorkout[]) {
  const occupied = new Set(schedule.filter((item) => item.status === 'planned' || item.status === 'completed')
    .map((item) => item.date));
  for (let offset = 0; offset < 14; offset++) {
    const candidate = addDays(date, offset);
    if (candidate > workout.date && profile.days.includes(weekday(candidate)) && !occupied.has(candidate)) return candidate;
  }
  return null;
}

export function substitutions(exercises: Prescription[], profile: Profile) {
  const seen = new Set(exercises.map((item) => item.exerciseId));
  const missing: string[] = [];
  let changed = false;
  const replacements = exercises.map((item) => {
    const exercise = exerciseById(item.exerciseId);
    if (exercise && compatible(exercise, profile)) return item;
    const replacement = alternatives(item.exerciseId, profile).find((candidate) => !seen.has(candidate.id));
    if (!replacement) { missing.push(exercise?.name ?? item.exerciseId); return item; }
    changed = true;
    seen.add(replacement.id);
    return { ...defaultPrescription(replacement), reason: `Replaces ${exercise?.name ?? item.exerciseId} using your current preferences.` };
  });
  return { exercises: replacements, missing, changed };
}

export function progression(item: Prescription, history: Session[]) {
  if (item.reps >= 20 || exerciseById(item.exerciseId)?.timed) return null;
  const comparable = history.filter((session) => session.completedAt
    && session.exercises.some((entry) => entry.exerciseId === item.exerciseId && entry.sets.length)).slice(0, 3);
  if (comparable.length < 3 || readiness(comparable[0].feedback) !== 'Ready'
    || comparable[0].feedback?.completedAll !== true) return null;
  const sets = comparable.map((session) => session.exercises.find((entry) => entry.exerciseId === item.exerciseId)!.sets);
  const weight = sets[0][0].kg;
  if (sets.some((entries) => entries.length < item.sets || entries.some((entry) => entry.kg !== weight))) return null;
  const floor = sets.map((entries) => Math.min(...entries.map((entry) => entry.reps)));
  if (floor[0] < item.reps || floor[0] < floor[1] || floor[1] < floor[2] || floor[0] <= floor[2]) return null;
  return { ...item, reps: item.reps + 1, reason: 'Your minimum reps rose across three sessions at the same load. Consider one extra rep per set.' };
}
