import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';

import { migrateDatabase, schemaVersion } from '../src/db/migrate.ts';
import { readPersistenceCheck, readTheme, savePersistenceCheck, saveTheme } from '../src/db/repository.ts';

function connect(path) {
  const db = new DatabaseSync(path);
  return {
    execAsync: async (sql) => { db.exec(sql); },
    getFirstAsync: async (sql, ...params) => db.prepare(sql).get(...params) ?? null,
    runAsync: async (sql, ...params) => db.prepare(sql).run(...params),
    close: () => db.close(),
  };
}

test('initial migration creates constrained settings and can run twice', async () => {
  const db = connect(':memory:');
  try {
    await migrateDatabase(db);
    assert.equal(await readTheme(db), 'system');
    assert.equal(await readPersistenceCheck(db), null);
    assert.equal((await db.getFirstAsync('PRAGMA foreign_keys')).foreign_keys, 1);
    await saveTheme(db, 'dark');
    await migrateDatabase(db);
    assert.equal(await readTheme(db), 'dark');
    assert.equal((await db.getFirstAsync('PRAGMA user_version')).user_version, schemaVersion);
    await assert.rejects(() => saveTheme(db, 'invalid'), /CHECK constraint/);
    assert.equal(await readTheme(db), 'dark');
  } finally {
    db.close();
  }
});

test('saves and updates the check record and theme across database reopen', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'fitpilot-'));
  const path = join(directory, 'fitpilot.db');
  const timestamp = '2026-12-13T06:00:00.000Z';
  let db = connect(path);
  try {
    await migrateDatabase(db);
    assert.equal((await db.getFirstAsync('PRAGMA journal_mode')).journal_mode, 'wal');
    await saveTheme(db, 'light');
    await savePersistenceCheck(db, '2026-12-13T05:00:00.000Z');
    const check = await savePersistenceCheck(db, timestamp);
    assert.deepEqual({ ...check }, { save_count: 2, saved_at: timestamp });
    db.close();
    db = connect(path);
    await migrateDatabase(db);
    assert.equal(await readTheme(db), 'light');
    assert.deepEqual({ ...await readPersistenceCheck(db) }, { save_count: 2, saved_at: timestamp });
  } finally {
    db.close();
    rmSync(directory, { recursive: true, force: true });
  }
});

test('a failed migration rolls back earlier statements and the schema version', async () => {
  const db = connect(':memory:');
  try {
    await db.execAsync('CREATE TABLE persistence_check (id INTEGER PRIMARY KEY)');
    await assert.rejects(() => migrateDatabase(db), /already exists/);
    assert.equal((await db.getFirstAsync('PRAGMA user_version')).user_version, 0);
    assert.equal(await db.getFirstAsync("SELECT name FROM sqlite_master WHERE name = 'app_settings'"), null);
    await db.execAsync('DROP TABLE persistence_check');
    await migrateDatabase(db);
    assert.equal(await readTheme(db), 'system');
  } finally {
    db.close();
  }
});

test('refuses a database created by a newer schema', async () => {
  const db = connect(':memory:');
  try {
    await db.execAsync(`PRAGMA user_version = ${schemaVersion + 1}`);
    await assert.rejects(() => migrateDatabase(db), /cannot open/);
    assert.equal((await db.getFirstAsync('PRAGMA user_version')).user_version, schemaVersion + 1);
  } finally {
    db.close();
  }
});
