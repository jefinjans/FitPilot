import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';

import { migrateDatabase } from '../src/db/migrate.ts';
import {
  addSchedule, changeSchedule, clearData, discardSession, finishSession, loadWorkoutData,
  moveSchedule, putProfile, putRoutine, recordSet, startSession, updateNotes,
} from '../src/db/workouts.ts';
import { workoutStats } from '../src/domain/analytics.ts';
import { catalog, exerciseById } from '../src/domain/catalog.ts';
import { compatible, estimateSeconds, generateWorkout, progression, shorten } from '../src/domain/engine.ts';
import { workoutCsv } from '../src/domain/export.ts';
import { defaultPrescription, emptyProfile } from '../src/domain/model.ts';

const today = '2026-12-14';
const tomorrow = '2026-12-15';
const start = new Date(2026, 11, 14, 18);
const end = new Date(2026, 11, 14, 18, 20);
const profile = { ...emptyProfile(), name: 'Jefin' };
const routine = { name: 'Home workout', location: 'Home', exercises: [defaultPrescription(exerciseById('squat'))] };

function connect(path = ':memory:') {
  const sqlite = new DatabaseSync(path);
  const db = {
    execAsync: async (sql) => { sqlite.exec(sql); },
    getFirstAsync: async (sql, ...parameters) => sqlite.prepare(sql).get(...parameters) ?? null,
    getAllAsync: async (sql, ...parameters) => sqlite.prepare(sql).all(...parameters),
    runAsync: async (sql, ...parameters) => {
      const { changes, lastInsertRowid } = sqlite.prepare(sql).run(...parameters);
      return { changes, lastInsertRowId: lastInsertRowid };
    },
    close: () => sqlite.close(),
    transaction: async (callback) => {
      sqlite.exec('BEGIN');
      try {
        const result = await callback(db);
        sqlite.exec('COMMIT');
        return result;
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    },
  };
  return db;
}

test('upgrades the Phase 1 database while preserving its settings and check record', async (t) => {
  const db = connect();
  t.after(db.close);
  await db.execAsync(`
    CREATE TABLE app_settings (id INTEGER PRIMARY KEY, theme TEXT NOT NULL);
    CREATE TABLE persistence_check (id INTEGER PRIMARY KEY, save_count INTEGER NOT NULL, saved_at TEXT NOT NULL);
    INSERT INTO app_settings VALUES (1, 'dark');
    INSERT INTO persistence_check VALUES (1, 2, '2026-12-13T12:00:00Z');
    PRAGMA user_version = 1;
  `);
  await migrateDatabase(db);
  assert.equal((await db.getFirstAsync('SELECT theme FROM app_settings')).theme, 'dark');
  assert.equal((await db.getFirstAsync('SELECT save_count FROM persistence_check')).save_count, 2);
  assert.deepEqual({ ...(await loadWorkoutData(db)).settings }, { unit: 'kg', reminderTime: null });
  await putProfile(db, profile);
  assert.deepEqual((await loadWorkoutData(db)).profile, profile);
});

test('resume a scheduled workout across reopen and finish it exactly once', async (t) => {
  const directory = mkdtempSync(join(tmpdir(), 'fitpilot-workout-'));
  const path = join(directory, 'fitpilot.db');
  let db = connect(path);
  t.after(() => { db.close(); rmSync(directory, { recursive: true, force: true }); });
  await migrateDatabase(db);
  await db.transaction((tx) => addSchedule(tx, [{ date: today, routine }], true, today));
  const [scheduled] = (await loadWorkoutData(db)).schedule;
  const id = await db.transaction((tx) => startSession(tx, scheduled, scheduled, start));
  assert.equal(await db.transaction((tx) => startSession(tx, scheduled, scheduled, start)), id);
  await assert.rejects(db.transaction((tx) => moveSchedule(tx, scheduled, tomorrow, today)), /active workout/);
  await db.transaction((tx) => recordSet(tx, id, 0, { ordinal: 1, reps: 9, kg: 10 }, true));
  await updateNotes(db, id, 'Felt good.');
  db.close();
  db = connect(path);
  await migrateDatabase(db);

  const [active] = (await loadWorkoutData(db)).sessions;
  assert.equal(active.id, id);
  assert.equal(active.notes, 'Felt good.');
  assert.ok(active.restUntil > 0);
  assert.deepEqual(active.exercises[0].sets, [{ ordinal: 1, reps: 9, kg: 10 }]);
  await db.transaction((tx) => finishSession(tx, id, active.notes,
    { feeling: 'Good', readiness: 'Ready', difficulty: 'Moderate', completedAll: true }, end));
  await assert.rejects(db.transaction((tx) => finishSession(tx, id, '', null, end)), /no longer active/);
  const completed = await loadWorkoutData(db);
  assert.equal(completed.sessions[0].feedback.completedAll, false);
  assert.equal(completed.sessions[0].durationSeconds, 1200);
  assert.equal(completed.sessions[0].restUntil, null);
  assert.equal(completed.schedule[0].status, 'completed');
  assert.equal(workoutStats(completed.sessions, completed.schedule, today, 4).adherence, 1);
});

test('moves preserve history and a conflicting batch rolls back', async (t) => {
  const db = connect();
  t.after(db.close);
  await migrateDatabase(db);
  await db.transaction((tx) => addSchedule(tx, [{ date: today, routine }], false, today));
  const [scheduled] = (await loadWorkoutData(db)).schedule;
  await assert.rejects(db.transaction((tx) => addSchedule(tx,
    [{ date: tomorrow, routine }, { date: today, routine }], false, today)), /already scheduled/);
  assert.equal((await loadWorkoutData(db)).schedule.length, 1);
  await db.transaction((tx) => moveSchedule(tx, scheduled, tomorrow, today));
  await assert.rejects(db.transaction((tx) => changeSchedule(tx, scheduled, routine)), /workout changed/);
  assert.deepEqual((await loadWorkoutData(db)).schedule.map(({ status }) => status), ['moved', 'planned']);
});

test('discard clears active sets and reset removes all user data', async (t) => {
  const db = connect();
  t.after(db.close);
  await migrateDatabase(db);
  await putProfile(db, profile);
  await putRoutine(db, routine);
  const id = await db.transaction((tx) => startSession(tx, routine, undefined, start));
  await assert.rejects(db.transaction((tx) => finishSession(tx, id, '', null, end)), /Log at least one/);
  await db.transaction((tx) => recordSet(tx, id, 0, { ordinal: 1, reps: 8, kg: null }, false));
  await db.transaction((tx) => discardSession(tx, id));
  assert.equal((await db.getFirstAsync('SELECT count(*) AS total FROM logged_sets')).total, 0);
  await db.transaction(clearData);
  const result = await loadWorkoutData(db);
  assert.equal(result.profile, null);
  assert.deepEqual(result.routines, []);
  assert.deepEqual(result.sessions, []);
});

test('generated workouts use available gear, avoid excluded exercises and fit the time budget', () => {
  const preferences = { ...profile, minutes: 12, equipment: ['Dumbbells'], goals: ['Strength'], avoided: ['squat'] };
  const result = generateWorkout(preferences);
  assert.ok(result.routine.exercises.length);
  assert.ok(result.routine.exercises.every((entry) => compatible(exerciseById(entry.exerciseId), preferences)));
  assert.ok(!result.routine.exercises.some((entry) => entry.exerciseId === 'squat'));
  assert.ok(estimateSeconds(result.routine.exercises) <= 12 * 60);
  assert.equal(generateWorkout({ ...profile, avoided: catalog.map((entry) => entry.id) }), null);
  const tight = shorten([{ ...routine.exercises[0], reps: 30, sets: 5 }], 8);
  assert.ok(tight.length && estimateSeconds(tight) <= 8 * 60);
});

test('progression needs improving comparable sets and CSV escapes user-entered fields', () => {
  const item = routine.exercises[0];
  const feedback = { feeling: 'Good', readiness: 'Ready', difficulty: 'Moderate', completedAll: true };
  const sessions = [9, 8, 7].map((reps, index) => ({
    id: index + 1, name: '=WEIGHT()', date: today, startedAt: start.toISOString(), completedAt: end.toISOString(),
    feedback, durationSeconds: 1200, notes: 'A "quote", and\nnext line',
    exercises: [{ exerciseId: item.exerciseId, planned: item, sets: [1, 2].map((ordinal) => ({ ordinal, reps, kg: 10 })) }],
  }));
  assert.equal(progression(item, sessions).reps, item.reps + 1);
  assert.equal(progression(item, [{ ...sessions[0], feedback: { ...feedback, readiness: 'Need rest' } }, ...sessions.slice(1)]), null);
  assert.equal(workoutStats(sessions, [], today, 4).records[0].reps, 9);
  const csv = workoutCsv(sessions, 'lb');
  assert.ok(csv.includes('"\'=WEIGHT()"'));
  assert.ok(csv.includes('"A ""quote"", and\nnext line"'));
  assert.ok(csv.includes('"22.05"'));
});
