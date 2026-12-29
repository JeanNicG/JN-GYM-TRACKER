import type { SQLiteDatabase } from 'expo-sqlite';

import type { LocalDate } from '../domain/localDate';
import { findExerciseByName, type Exercise } from '../domain/workoutSet.ts';

export const getTrainedExercises = (database: SQLiteDatabase): Promise<Exercise[]> =>
  database.getAllAsync<Exercise>(
    `SELECT exercises.id, exercises.name
     FROM exercises
     JOIN workout_sets ON workout_sets.exercise_id = exercises.id
     GROUP BY exercises.id
     ORDER BY MAX(workout_date) DESC, MAX(workout_sets.id) DESC`,
  );

/**
 * The exercises of the day stay in the order they were started, so they hold their place while sets are logged.
 * SQLite sorts NULL dates last in descending order, so exercises never logged come at the end.
 */
export const getKnownExercises = (
  database: SQLiteDatabase,
  workoutDate: LocalDate,
): Promise<Exercise[]> =>
  database.getAllAsync<Exercise>(
    `SELECT exercises.id, exercises.name
     FROM exercises
     LEFT JOIN workout_sets ON workout_sets.exercise_id = exercises.id
     WHERE workout_sets.id IS NOT NULL
        OR exercises.id IN (SELECT exercise_id FROM program_exercises)
     GROUP BY exercises.id
     ORDER BY MIN(CASE WHEN workout_date = ? THEN workout_sets.id END) NULLS LAST,
              MAX(workout_date) DESC, MAX(workout_sets.id) DESC, exercises.id`,
    [workoutDate],
  );

// An exercise that is neither logged nor in a program appears nowhere in the app.
const IS_USED = `(id IN (SELECT exercise_id FROM workout_sets)
                  OR id IN (SELECT exercise_id FROM program_exercises))`;

/** Resolves to false when another exercise already has the name. */
export const renameExercise = async (
  database: SQLiteDatabase,
  exerciseId: number,
  name: string,
): Promise<boolean> => {
  const otherExercises = await database.getAllAsync<Exercise>(
    `SELECT id, name FROM exercises WHERE id <> ? AND ${IS_USED}`,
    [exerciseId],
  );
  if (findExerciseByName(otherExercises, name)) {
    return false;
  }
  // An exercise that is no longer used still holds its unique name.
  await database.runAsync(`DELETE FROM exercises WHERE name = ? AND id <> ? AND NOT ${IS_USED}`, [
    name,
    exerciseId,
  ]);
  const { changes } = await database.runAsync(
    'UPDATE OR IGNORE exercises SET name = ? WHERE id = ?',
    [name, exerciseId],
  );
  return changes > 0;
};
