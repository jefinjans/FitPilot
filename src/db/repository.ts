import type { SQLiteDatabase } from 'expo-sqlite';

type Database = Pick<SQLiteDatabase, 'getFirstAsync' | 'runAsync'>;
export const themePreferences = ['system', 'light', 'dark'] as const;
export type ThemePreference = (typeof themePreferences)[number];

export type PersistenceCheck = {
  save_count: number;
  saved_at: string;
};

export async function readTheme(db: Database) {
  const row = await db.getFirstAsync<{ theme: ThemePreference }>(
    'SELECT theme FROM app_settings WHERE id = 1',
  );
  if (!row) throw new Error('FitPilot settings are missing.');
  return row.theme;
}

export async function saveTheme(db: Database, theme: ThemePreference) {
  await db.runAsync('UPDATE app_settings SET theme = ? WHERE id = 1', theme);
}

export function readPersistenceCheck(db: Database) {
  return db.getFirstAsync<PersistenceCheck>(
    'SELECT save_count, saved_at FROM persistence_check WHERE id = 1',
  );
}

export async function savePersistenceCheck(db: Database, savedAt = new Date().toISOString()) {
  const record = await db.getFirstAsync<PersistenceCheck>(
    `INSERT INTO persistence_check (id, save_count, saved_at) VALUES (1, 1, ?)
     ON CONFLICT (id) DO UPDATE SET save_count = save_count + 1, saved_at = excluded.saved_at
     RETURNING save_count, saved_at`,
    savedAt,
  );
  if (!record) throw new Error('FitPilot could not read the saved record.');
  return record;
}
