import type { SQLiteDatabase } from 'expo-sqlite';

import type { LocalDate } from '../domain/localDate';
import type { ParsedSetForm } from '../domain/setFormInput';
import type { DatedSetPerformance, SetPerformance, WorkoutSet } from '../domain/workoutSet';

export const addWorkoutSet = async (
  database: SQLiteDatabase,
  workoutDate: LocalDate,
  { exerciseName, weightKg, reps, rir }: ParsedSetForm,
): Promise<void> => {
  await database.runAsync('INSERT OR IGNORE INTO exercises (name) VALUES (?)', [exerciseName]);
  await database.runAsync(
    `INSERT INTO workout_sets (workout_date, exercise_id, weight_kg, reps, rir)
     SELECT ?, id, ?, ?, ? FROM exercises WHERE name = ?`,
    [workoutDate, weightKg, reps, rir, exerciseName],
  );
};

export const updateWorkoutSet = async (
  database: SQLiteDatabase,
  setId: number,
  { weightKg, reps, rir }: SetPerformance,
): Promise<void> => {
  await database.runAsync('UPDATE workout_sets SET weight_kg = ?, reps = ?, rir = ? WHERE id = ?', [
    weightKg,
    reps,
    rir,
    setId,
  ]);
};

export const deleteWorkoutSet = async (database: SQLiteDatabase, setId: number): Promise<void> => {
  await database.runAsync('DELETE FROM workout_sets WHERE id = ?', [setId]);
};

export const getWorkoutSets = (
  database: SQLiteDatabase,
  workoutDate: LocalDate,
): Promise<WorkoutSet[]> =>
  database.getAllAsync<WorkoutSet>(
    `SELECT workout_sets.id, exercise_id AS exerciseId, exercises.name AS exerciseName,
            weight_kg AS weightKg, reps, rir
     FROM workout_sets
     JOIN exercises ON exercises.id = exercise_id
     WHERE workout_date = ?
     ORDER BY workout_sets.id`,
    [workoutDate],
  );

export const getWorkoutDates = async (database: SQLiteDatabase): Promise<LocalDate[]> => {
  const rows = await database.getAllAsync<{ workoutDate: LocalDate }>(
    'SELECT DISTINCT workout_date AS workoutDate FROM workout_sets',
  );
  return rows.map((row) => row.workoutDate);
};

export const getExerciseHistory = (
  database: SQLiteDatabase,
  exerciseId: number,
): Promise<DatedSetPerformance[]> =>
  database.getAllAsync<DatedSetPerformance>(
    `SELECT workout_date AS workoutDate, weight_kg AS weightKg, reps, rir
     FROM workout_sets
     WHERE exercise_id = ?
     ORDER BY workout_date, id`,
    [exerciseId],
  );
