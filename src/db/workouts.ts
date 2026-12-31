import type { SQLiteDatabase } from 'expo-sqlite';

import { exerciseById } from '../domain/catalog.ts';
import { dateKey, validDate } from '../domain/dates.ts';
import {
  validateProfile, validInteger, type Feedback, type LoggedSet, type Prescription, type Profile,
  type Routine, type RoutineInput, type ScheduledWorkout, type Session, type Unit,
} from '../domain/model.ts';

export type WorkoutDatabase = Pick<SQLiteDatabase, 'execAsync' | 'getAllAsync' | 'getFirstAsync' | 'runAsync'>;
type RoutineRow = Omit<Routine, 'exercises' | 'favorite'> & { exercises: string; favorite: number };
type ScheduleRow = Omit<ScheduledWorkout, 'exercises' | 'generated'> & { exercises: string; generated: number };
type SessionRow = Omit<Session, 'exercises' | 'feedback'> & { feedback: string | null };
type SessionExerciseRow = { sessionId: number; position: number; exerciseId: string; prescription: string };
type SetRow = LoggedSet & { sessionId: number; position: number };

export function requireRoutine(input: RoutineInput) {
  if (!input.name.trim() || input.name.trim().length > 60) throw new Error('Enter a routine name with 1–60 characters.');
  if (!input.exercises.length || input.exercises.length > 20) throw new Error('Choose 1–20 exercises.');
  if (new Set(input.exercises.map((item) => item.exerciseId)).size !== input.exercises.length) throw new Error('Choose each exercise once.');
  if (input.exercises.some((item) => !exerciseById(item.exerciseId) || !validInteger(item.sets, 1, 10)
    || !validInteger(item.reps, 1, 1800) || !validInteger(item.rest, 0, 600))) {
    throw new Error('Use 1–10 sets, 1–1800 reps or seconds, and 0–600 seconds of rest.');
  }
}

function requireDate(date: string, today = dateKey()) {
  if (!validDate(date) || date < today) throw new Error('Choose today or a future date.');
}

type Settings = { unit: Unit; reminderTime: string | null };

export type WorkoutData = {
  profile: Profile | null;
  routines: Routine[];
  schedule: ScheduledWorkout[];
  sessions: Session[];
  settings: Settings;
};

export async function loadWorkoutData(db: WorkoutDatabase): Promise<WorkoutData> {
  const profile = await db.getFirstAsync<{ name: string; preferences: string }>('SELECT name, preferences FROM profile WHERE id = 1');
  const routines = await db.getAllAsync<RoutineRow>('SELECT id, name, location, exercises, favorite FROM routines ORDER BY favorite DESC, updated_at DESC, id DESC');
  const schedule = await db.getAllAsync<ScheduleRow>(
    'SELECT id, name, location, exercises, workout_date AS date, status, revision, generated FROM schedule ORDER BY workout_date, id',
  );
  const sessions = await db.getAllAsync<SessionRow>(
    `SELECT id, name, schedule_id AS scheduleId, workout_date AS date, started_at AS startedAt,
      completed_at AS completedAt, duration_seconds AS durationSeconds, feedback, notes, rest_until AS restUntil
      FROM sessions ORDER BY completed_at DESC, id DESC`,
  );
  const exercises = await db.getAllAsync<SessionExerciseRow>(
    'SELECT session_id AS sessionId, position, exercise_id AS exerciseId, prescription FROM session_exercises ORDER BY position',
  );
  const sets = await db.getAllAsync<SetRow>('SELECT session_id AS sessionId, position, ordinal, reps, kg FROM logged_sets ORDER BY ordinal');
  const settings = await db.getFirstAsync<Settings>('SELECT unit, reminder_time AS reminderTime FROM app_settings WHERE id = 1');
  if (!settings) throw new Error('FitPilot settings are missing.');

  const setsByExercise = new Map<string, LoggedSet[]>();
  for (const { sessionId, position, ...set } of sets) {
    const key = `${sessionId}:${position}`;
    const entries = setsByExercise.get(key) ?? [];
    entries.push(set);
    setsByExercise.set(key, entries);
  }
  const exercisesBySession = new Map<number, Session['exercises']>();
  for (const entry of exercises) {
    const entries = exercisesBySession.get(entry.sessionId) ?? [];
    entries.push({
      exerciseId: entry.exerciseId,
      planned: JSON.parse(entry.prescription) as Prescription,
      sets: setsByExercise.get(`${entry.sessionId}:${entry.position}`) ?? [],
    });
    exercisesBySession.set(entry.sessionId, entries);
  }
  return {
    profile: profile ? { ...JSON.parse(profile.preferences) as Profile, name: profile.name } : null,
    routines: routines.map((row) => ({ ...row, favorite: Boolean(row.favorite), exercises: JSON.parse(row.exercises) as Prescription[] })),
    schedule: schedule.map((row) => ({ ...row, generated: Boolean(row.generated), exercises: JSON.parse(row.exercises) as Prescription[] })),
    sessions: sessions.map((row) => ({ ...row, feedback: row.feedback ? JSON.parse(row.feedback) as Feedback : null,
      exercises: exercisesBySession.get(row.id) ?? [] })),
    settings,
  };
}

export async function putProfile(db: WorkoutDatabase, profile: Profile) {
  const error = validateProfile(profile);
  if (error) throw new Error(error);
  const { name, ...preferences } = profile;
  await db.runAsync(
    `INSERT INTO profile (id, name, preferences, updated_at) VALUES (1, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET name = excluded.name, preferences = excluded.preferences, updated_at = excluded.updated_at`,
    name.trim(), JSON.stringify(preferences), new Date().toISOString(),
  );
}

export async function putRoutine(db: WorkoutDatabase, input: RoutineInput, id?: number) {
  requireRoutine(input);
  const values = [input.name.trim(), input.location, JSON.stringify(input.exercises), new Date().toISOString()] as const;
  if (id !== undefined) {
    const result = await db.runAsync('UPDATE routines SET name = ?, location = ?, exercises = ?, updated_at = ? WHERE id = ?', ...values, id);
    if (!result.changes) throw new Error('That routine no longer exists.');
    return id;
  }
  const result = await db.runAsync('INSERT INTO routines (name, location, exercises, updated_at) VALUES (?, ?, ?, ?)', ...values);
  return result.lastInsertRowId;
}

export async function favoriteRoutine(db: WorkoutDatabase, id: number) {
  await db.runAsync('UPDATE routines SET favorite = 1 - favorite WHERE id = ?', id);
}

export async function deleteRoutine(db: WorkoutDatabase, id: number) {
  await db.runAsync('DELETE FROM routines WHERE id = ?', id);
}

export async function addSchedule(db: WorkoutDatabase, items: { date: string; routine: RoutineInput }[], generated = false, today = dateKey()) {
  if (!items.length || new Set(items.map((item) => item.date)).size !== items.length) throw new Error('Choose different dates for at least one workout.');
  for (const item of items) {
    requireRoutine(item.routine);
    requireDate(item.date, today);
    if (await db.getFirstAsync("SELECT id FROM schedule WHERE workout_date = ? AND status IN ('planned', 'completed')", item.date)) {
      throw new Error(`A workout is already scheduled on ${item.date}.`);
    }
    await db.runAsync('INSERT INTO schedule (name, location, exercises, workout_date, generated) VALUES (?, ?, ?, ?, ?)',
      item.routine.name.trim(), item.routine.location, JSON.stringify(item.routine.exercises), item.date, Number(generated));
  }
}

async function requireEditable(db: WorkoutDatabase, workout: ScheduledWorkout) {
  const row = await db.getFirstAsync<{ revision: number; status: string }>('SELECT revision, status FROM schedule WHERE id = ?', workout.id);
  if (row?.revision !== workout.revision || row.status !== 'planned') throw new Error('The workout changed. Reopen it to review the latest plan.');
  if (await db.getFirstAsync('SELECT id FROM sessions WHERE schedule_id = ?', workout.id)) throw new Error('Finish or discard the active workout first.');
}

export async function changeSchedule(db: WorkoutDatabase, workout: ScheduledWorkout, input: RoutineInput) {
  await requireEditable(db, workout);
  requireRoutine(input);
  await db.runAsync('UPDATE schedule SET name = ?, location = ?, exercises = ?, revision = revision + 1 WHERE id = ?',
    input.name.trim(), input.location, JSON.stringify(input.exercises), workout.id);
}

export async function skipSchedule(db: WorkoutDatabase, workout: ScheduledWorkout) {
  await requireEditable(db, workout);
  await db.runAsync("UPDATE schedule SET status = 'skipped', revision = revision + 1 WHERE id = ?", workout.id);
}

export async function moveSchedule(db: WorkoutDatabase, workout: ScheduledWorkout, date: string, today = dateKey()) {
  await requireEditable(db, workout);
  await addSchedule(db, [{ date, routine: workout }], workout.generated, today);
  await db.runAsync("UPDATE schedule SET status = 'moved', revision = revision + 1 WHERE id = ?", workout.id);
}

export async function startSession(db: WorkoutDatabase, input: RoutineInput, schedule?: ScheduledWorkout, now = new Date()) {
  if (schedule) {
    const existing = await db.getFirstAsync<{ id: number; completed: string | null }>(
      'SELECT id, completed_at AS completed FROM sessions WHERE schedule_id = ?', schedule.id,
    );
    if (existing && !existing.completed) return existing.id;
    await requireEditable(db, schedule);
  }
  if (await db.getFirstAsync('SELECT id FROM sessions WHERE completed_at IS NULL')) throw new Error('Resume or discard your current workout first.');
  requireRoutine(input);
  const result = await db.runAsync(
    'INSERT INTO sessions (schedule_id, name, workout_date, started_at) VALUES (?, ?, ?, ?)',
    schedule?.id ?? null, input.name.trim(), dateKey(now), now.toISOString(),
  );
  const id = result.lastInsertRowId;
  for (const [position, item] of input.exercises.entries()) {
    await db.runAsync('INSERT INTO session_exercises (session_id, position, exercise_id, prescription) VALUES (?, ?, ?, ?)',
      id, position, item.exerciseId, JSON.stringify(item));
  }
  return id;
}

async function requireActive(db: WorkoutDatabase, id: number) {
  const row = await db.getFirstAsync<{ startedAt: string; completedAt: string | null; scheduleId: number | null }>(
    'SELECT started_at AS startedAt, completed_at AS completedAt, schedule_id AS scheduleId FROM sessions WHERE id = ?', id,
  );
  if (!row || row.completedAt) throw new Error('This workout is no longer active.');
  return row;
}

export async function recordSet(db: WorkoutDatabase, sessionId: number, position: number, set: LoggedSet, startRest: boolean) {
  await requireActive(db, sessionId);
  if (!validInteger(set.reps, 1, 1800) || (set.kg !== null && (!Number.isFinite(set.kg) || set.kg < 0 || set.kg > 2000))) {
    throw new Error('Enter 1–1800 reps or seconds and a valid non-negative weight.');
  }
  const row = await db.getFirstAsync<{ prescription: string }>(
    'SELECT prescription FROM session_exercises WHERE session_id = ? AND position = ?', sessionId, position,
  );
  if (!row) throw new Error('That exercise is unavailable.');
  const prescription = JSON.parse(row.prescription) as Prescription;
  if (!validInteger(set.ordinal, 1, prescription.sets)) throw new Error('Choose a planned set.');
  await db.runAsync(
    `INSERT INTO logged_sets (session_id, position, ordinal, reps, kg) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (session_id, position, ordinal) DO UPDATE SET reps = excluded.reps, kg = excluded.kg`,
    sessionId, position, set.ordinal, set.reps, exerciseById(prescription.exerciseId)?.timed ? null : set.kg,
  );
  if (startRest && prescription.rest > 0) await updateRest(db, sessionId, Date.now() + prescription.rest * 1000);
}

export async function removeSet(db: WorkoutDatabase, sessionId: number, position: number, ordinal: number) {
  await requireActive(db, sessionId);
  await db.runAsync('DELETE FROM logged_sets WHERE session_id = ? AND position = ? AND ordinal = ?', sessionId, position, ordinal);
}

export async function updateRest(db: WorkoutDatabase, sessionId: number, restUntil: number | null) {
  await requireActive(db, sessionId);
  await db.runAsync('UPDATE sessions SET rest_until = ? WHERE id = ?', restUntil, sessionId);
}

export async function updateNotes(db: WorkoutDatabase, sessionId: number, notes: string) {
  await requireActive(db, sessionId);
  await db.runAsync('UPDATE sessions SET notes = ? WHERE id = ?', notes.trim().slice(0, 1000), sessionId);
}

export async function finishSession(db: WorkoutDatabase, id: number, notes: string, feedback: Feedback | null, now = new Date()) {
  const active = await requireActive(db, id);
  const counts = await db.getFirstAsync<{ actual: number; planned: number }>(
    `SELECT (SELECT count(*) FROM logged_sets WHERE session_id = ?) AS actual,
      (SELECT sum(json_extract(prescription, '$.sets')) FROM session_exercises WHERE session_id = ?) AS planned`, id, id,
  );
  if (!counts?.actual) throw new Error('Log at least one set before finishing.');
  await db.runAsync(
    'UPDATE sessions SET completed_at = ?, duration_seconds = ?, notes = ?, feedback = ?, rest_until = NULL WHERE id = ?',
    now.toISOString(), Math.max(0, Math.round((now.getTime() - new Date(active.startedAt).getTime()) / 1000)),
    notes.trim().slice(0, 1000), feedback ? JSON.stringify({ ...feedback, completedAll: counts.actual === counts.planned }) : null, id,
  );
  if (active.scheduleId !== null) {
    await db.runAsync("UPDATE schedule SET status = 'completed', revision = revision + 1 WHERE id = ?", active.scheduleId);
  }
}

export async function discardSession(db: WorkoutDatabase, id: number) {
  await requireActive(db, id);
  // Remove the dependent rows explicitly so this also works on test adapters without FK cascades.
  await db.runAsync('DELETE FROM logged_sets WHERE session_id = ?', id);
  await db.runAsync('DELETE FROM session_exercises WHERE session_id = ?', id);
  await db.runAsync('DELETE FROM sessions WHERE id = ?', id);
}

export async function setUnit(db: WorkoutDatabase, unit: Unit) {
  await db.runAsync('UPDATE app_settings SET unit = ? WHERE id = 1', unit);
}

export async function setReminderTime(db: WorkoutDatabase, time: string | null) {
  await db.runAsync('UPDATE app_settings SET reminder_time = ? WHERE id = 1', time);
}

export async function clearData(db: WorkoutDatabase) {
  await db.execAsync(`DELETE FROM logged_sets; DELETE FROM session_exercises; DELETE FROM sessions;
    DELETE FROM schedule; DELETE FROM routines; DELETE FROM profile; DELETE FROM persistence_check;
    UPDATE app_settings SET theme = 'system', unit = 'kg', reminder_time = NULL WHERE id = 1;`);
}
