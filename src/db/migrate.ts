type SqlConnection = {
  execAsync(sql: string): Promise<void>;
  getFirstAsync<T>(sql: string): Promise<T | null>;
};

const migrations = [
  `CREATE TABLE app_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    theme TEXT NOT NULL CHECK (theme IN ('system', 'light', 'dark'))
  );
  INSERT INTO app_settings (id, theme) VALUES (1, 'system');

  CREATE TABLE persistence_check (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    save_count INTEGER NOT NULL CHECK (save_count > 0),
    saved_at TEXT NOT NULL
  );`,
  `ALTER TABLE app_settings ADD COLUMN unit TEXT NOT NULL DEFAULT 'kg' CHECK (unit IN ('kg', 'lb'));
  ALTER TABLE app_settings ADD COLUMN reminder_time TEXT;
  CREATE TABLE profile (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 40),
    preferences TEXT NOT NULL CHECK (json_valid(preferences)),
    updated_at TEXT NOT NULL
  );`,
  `CREATE TABLE routines (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 60),
    location TEXT NOT NULL CHECK (location IN ('Home', 'Gym')),
    exercises TEXT NOT NULL CHECK (json_valid(exercises)),
    favorite INTEGER NOT NULL DEFAULT 0 CHECK (favorite IN (0, 1)),
    updated_at TEXT NOT NULL
  );
  CREATE TABLE schedule (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    location TEXT NOT NULL CHECK (location IN ('Home', 'Gym')),
    exercises TEXT NOT NULL CHECK (json_valid(exercises)),
    workout_date TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'completed', 'skipped', 'moved')),
    generated INTEGER NOT NULL DEFAULT 0 CHECK (generated IN (0, 1)),
    revision INTEGER NOT NULL DEFAULT 0
  );
  CREATE UNIQUE INDEX schedule_open_date ON schedule (workout_date) WHERE status IN ('planned', 'completed');
  CREATE INDEX schedule_date ON schedule (workout_date);
  CREATE TABLE sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    schedule_id INTEGER UNIQUE REFERENCES schedule(id) ON DELETE RESTRICT,
    name TEXT NOT NULL,
    workout_date TEXT NOT NULL,
    started_at TEXT NOT NULL,
    completed_at TEXT,
    duration_seconds INTEGER CHECK (duration_seconds >= 0),
    notes TEXT NOT NULL DEFAULT '',
    feedback TEXT CHECK (feedback IS NULL OR json_valid(feedback)),
    rest_until INTEGER
  );
  CREATE INDEX sessions_date ON sessions (workout_date);
  CREATE UNIQUE INDEX session_one_draft ON sessions ((1)) WHERE completed_at IS NULL;
  CREATE TABLE session_exercises (
    session_id INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    position INTEGER NOT NULL CHECK (position >= 0),
    exercise_id TEXT NOT NULL,
    prescription TEXT NOT NULL CHECK (json_valid(prescription)),
    PRIMARY KEY (session_id, position)
  );
  CREATE TABLE logged_sets (
    session_id INTEGER NOT NULL,
    position INTEGER NOT NULL,
    ordinal INTEGER NOT NULL CHECK (ordinal > 0),
    reps INTEGER NOT NULL CHECK (reps > 0),
    kg REAL CHECK (kg >= 0),
    PRIMARY KEY (session_id, position, ordinal),
    FOREIGN KEY (session_id, position) REFERENCES session_exercises(session_id, position) ON DELETE CASCADE
  );`,
];

export const schemaVersion = migrations.length;

export async function migrateDatabase(db: SqlConnection) {
  await db.execAsync('PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON');
  await db.execAsync('BEGIN IMMEDIATE');
  try {
    const current = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
    if (!current || current.user_version > schemaVersion) {
      throw new Error('FitPilot cannot open this database version.');
    }
    for (let version = current.user_version; version < schemaVersion; version++) {
      await db.execAsync(migrations[version]);
      await db.execAsync(`PRAGMA user_version = ${version + 1}`);
    }
    await db.execAsync('COMMIT');
  } catch (error) {
    await db.execAsync('ROLLBACK');
    throw error;
  }
}
