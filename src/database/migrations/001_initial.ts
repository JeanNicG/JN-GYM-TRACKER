// IF NOT EXISTS because installs older than migrations have these tables but are still at version 0.
export const migration = `
  CREATE TABLE IF NOT EXISTS exercises (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL UNIQUE COLLATE NOCASE
  );

  CREATE TABLE IF NOT EXISTS workout_sets (
    id INTEGER PRIMARY KEY,
    workout_date TEXT NOT NULL,
    exercise_id INTEGER NOT NULL REFERENCES exercises (id),
    weight_kg REAL NOT NULL CHECK (weight_kg >= 0),
    reps INTEGER NOT NULL CHECK (reps > 0),
    rir INTEGER CHECK (rir >= 0)
  );

  CREATE INDEX IF NOT EXISTS workout_sets_by_date ON workout_sets (workout_date);
  CREATE INDEX IF NOT EXISTS workout_sets_by_exercise ON workout_sets (exercise_id, workout_date);
`;
