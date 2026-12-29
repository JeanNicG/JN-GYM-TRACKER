import type { SQLiteDatabase } from 'expo-sqlite';

import type { Program } from '../domain/program';
import { findExerciseByName } from '../domain/workoutSet.ts';

type ProgramRow = {
  id: number;
  name: string;
  exerciseId: number | null;
  exerciseName: string | null;
};

export const getPrograms = async (database: SQLiteDatabase): Promise<Program[]> => {
  const rows = await database.getAllAsync<ProgramRow>(
    `SELECT programs.id, programs.name, exercises.id AS exerciseId, exercises.name AS exerciseName
     FROM programs
     LEFT JOIN program_exercises ON program_exercises.program_id = programs.id
     LEFT JOIN exercises ON exercises.id = program_exercises.exercise_id
     ORDER BY programs.id, program_exercises.id`,
  );
  const programs = new Map<number, Program>();
  for (const { id, name, exerciseId, exerciseName } of rows) {
    const program = programs.get(id) ?? { id, name, exercises: [] };
    if (exerciseId !== null && exerciseName !== null) {
      program.exercises.push({ id: exerciseId, name: exerciseName });
    }
    programs.set(id, program);
  }
  return [...programs.values()];
};

/** Resolves to false when another program already has the name. */
export const addProgram = async (database: SQLiteDatabase, name: string): Promise<boolean> => {
  if (findExerciseByName(await getPrograms(database), name)) {
    return false;
  }
  const { changes } = await database.runAsync('INSERT OR IGNORE INTO programs (name) VALUES (?)', [
    name,
  ]);
  return changes > 0;
};

/** Resolves to false when another program already has the name. */
export const renameProgram = async (
  database: SQLiteDatabase,
  programId: number,
  name: string,
): Promise<boolean> => {
  const otherPrograms = (await getPrograms(database)).filter(({ id }) => id !== programId);
  if (findExerciseByName(otherPrograms, name)) {
    return false;
  }
  const { changes } = await database.runAsync('UPDATE OR IGNORE programs SET name = ? WHERE id = ?', [
    name,
    programId,
  ]);
  return changes > 0;
};

export const deleteProgram = async (database: SQLiteDatabase, programId: number): Promise<void> => {
  await database.runAsync('DELETE FROM programs WHERE id = ?', [programId]);
};

export const addProgramExercise = async (
  database: SQLiteDatabase,
  programId: number,
  exerciseName: string,
): Promise<void> => {
  await database.runAsync('INSERT OR IGNORE INTO exercises (name) VALUES (?)', [exerciseName]);
  await database.runAsync(
    `INSERT OR IGNORE INTO program_exercises (program_id, exercise_id)
     SELECT ?, id FROM exercises WHERE name = ?`,
    [programId, exerciseName],
  );
};

export const getProgramExerciseIds = async (
  database: SQLiteDatabase,
  programId: number,
): Promise<number[]> => {
  const rows = await database.getAllAsync<{ exerciseId: number }>(
    'SELECT exercise_id AS exerciseId FROM program_exercises WHERE program_id = ? ORDER BY id',
    [programId],
  );
  return rows.map(({ exerciseId }) => exerciseId);
};

export const setProgramExercises = async (
  database: SQLiteDatabase,
  programId: number,
  exerciseIds: number[],
): Promise<void> => {
  await database.withTransactionAsync(async () => {
    await database.runAsync('DELETE FROM program_exercises WHERE program_id = ?', [programId]);
    for (const exerciseId of exerciseIds) {
      await database.runAsync(
        'INSERT INTO program_exercises (program_id, exercise_id) VALUES (?, ?)',
        [programId, exerciseId],
      );
    }
  });
};
