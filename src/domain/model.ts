export const goals = ['General fitness', 'Strength', 'Muscle development', 'Endurance', 'Mobility', 'Weight management', 'Consistency'] as const;
export const equipment = ['Dumbbells', 'Resistance band', 'Barbell', 'Bench', 'Cable machine', 'Pull-up bar', 'Treadmill'] as const;
export const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
export const ages = ['Under 18', '18–24', '25–34', '35–44', '45–54', '55+', 'Prefer not to say'] as const;
export const locations = ['Home', 'Gym', 'Both'] as const;
export const levels = ['Beginner', 'Intermediate', 'Advanced'] as const;
export const styles = ['Balanced', 'Strength training', 'Bodyweight', 'Cardio', 'Mobility'] as const;

export type Profile = {
  name: string;
  age: typeof ages[number];
  experience: typeof levels[number];
  location: typeof locations[number];
  equipment: string[];
  goals: string[];
  days: string[];
  minutes: number;
  style: typeof styles[number];
  preferred: string[];
  avoided: string[];
};

export type Exercise = {
  id: string;
  name: string;
  category: string;
  muscles: string;
  gear: string[];
  level: typeof levels[number];
  movement: string;
  description: string;
  steps: string[];
  safety: string;
  timed?: boolean;
};

export type Prescription = {
  exerciseId: string;
  sets: number;
  reps: number;
  rest: number;
  reason?: string;
};

export type RoutineInput = {
  name: string;
  location: 'Home' | 'Gym';
  exercises: Prescription[];
};
export type Routine = RoutineInput & { id: number; favorite: boolean };

export type ScheduledWorkout = RoutineInput & {
  id: number;
  date: string;
  status: 'planned' | 'completed' | 'skipped' | 'moved';
  revision: number;
  generated: boolean;
};

export type LoggedSet = { ordinal: number; reps: number; kg: number | null };
export type SessionExercise = { exerciseId: string; planned: Prescription; sets: LoggedSet[] };
export type Feedback = {
  difficulty: 'Easy' | 'Moderate' | 'Hard';
  feeling: 'Good' | 'Okay' | 'Poor';
  readiness: 'Ready' | 'Unsure' | 'Need rest';
  completedAll: boolean;
};

export type Session = {
  id: number;
  scheduleId: number | null;
  name: string;
  startedAt: string;
  date: string;
  completedAt: string | null;
  durationSeconds: number | null;
  feedback: Feedback | null;
  notes: string;
  restUntil: number | null;
  exercises: SessionExercise[];
};

export type Unit = 'kg' | 'lb';

export function emptyProfile(): Profile {
  return {
    name: '', age: 'Prefer not to say', experience: 'Beginner', location: 'Home',
    goals: ['General fitness'], equipment: [], days: ['Mon', 'Wed', 'Fri'], minutes: 30,
    style: 'Balanced', preferred: [], avoided: [],
  };
}

export function validInteger(value: number, min: number, max: number) {
  return Number.isInteger(value) && value >= min && value <= max;
}

export function validateProfile(profile: Profile) {
  if (!profile.name.trim() || profile.name.trim().length > 40) return 'Enter a display name with 1–40 characters.';
  if (!profile.goals.length || profile.goals.some((goal) => !(goals as readonly string[]).includes(goal))) return 'Choose at least one fitness goal.';
  if (!profile.days.length || profile.days.some((day) => !(days as readonly string[]).includes(day))) return 'Choose at least one workout day.';
  if (!validInteger(profile.minutes, 10, 120)) return 'Enter a session length from 10 to 120 minutes.';
  if (profile.preferred.some((id) => profile.avoided.includes(id))) return 'Remove exercises that appear in both preference lists.';
  return null;
}

export function defaultPrescription(exercise: Exercise): Prescription {
  return { exerciseId: exercise.id, sets: 2, reps: exercise.timed ? 30 : 8, rest: 60 };
}

export function toKilograms(weight: number, unit: Unit) {
  return unit === 'kg' ? weight : weight / 2.2046226218;
}

export function formatWeight(kg: number, unit: Unit) {
  return Number((unit === 'kg' ? kg : kg * 2.2046226218).toFixed(2)).toString();
}
