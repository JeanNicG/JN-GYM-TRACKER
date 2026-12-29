import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { beforeEach, test } from 'node:test';

import {
  deleteBodyWeight,
  getBodyWeights,
  saveBodyWeight,
} from '../src/database/bodyWeightRepository.ts';
import {
  getKnownExercises,
  getTrainedExercises,
  renameExercise,
} from '../src/database/exerciseRepository.ts';
import { MIGRATIONS } from '../src/database/migrations/index.ts';
import {
  addProgram,
  addProgramExercise,
  deleteProgram,
  getProgramExerciseIds,
  getPrograms,
  renameProgram,
  setProgramExercises,
} from '../src/database/programRepository.ts';
import { runExclusively } from '../src/database/runExclusively.ts';
import { initializeDatabase } from '../src/database/schema.ts';
import {
  addWorkoutSet,
  deleteWorkoutSet,
  getExerciseHistory,
  getWorkoutDates,
  getWorkoutSets,
  updateWorkoutSet,
} from '../src/database/workoutSetRepository.ts';

/** Exposes the few expo-sqlite methods the repositories use, on top of Node's SQLite. */
const openTestDatabase = (): any => {
  const database = new DatabaseSync(':memory:');
  return {
    execAsync: async (sql: string) => database.exec(sql),
    runAsync: async (sql: string, parameters: any[]) => database.prepare(sql).run(...parameters),
    getAllAsync: async (sql: string, parameters: any[] = []) =>
      database.prepare(sql).all(...parameters).map((row) => ({ ...row })),
    getFirstAsync: async (sql: string) => database.prepare(sql).get() ?? null,
    withTransactionAsync: async (task: () => Promise<void>) => {
      database.exec('BEGIN');
      try {
        await task();
        database.exec('COMMIT');
      } catch (error) {
        database.exec('ROLLBACK');
        throw error;
      }
    },
  };
};

const squat = { exerciseName: 'Squat', weightKg: 100, reps: 5, rir: 2 };
let database: any;

beforeEach(async () => {
  database = openTestDatabase();
  await initializeDatabase(database);
});

test('initializing twice keeps the data', async () => {
  await addWorkoutSet(database, '2026-01-01', squat);
  await initializeDatabase(database);
  assert.equal((await getWorkoutSets(database, '2026-01-01')).length, 1);
});

test('the same exercise in another case is reused', async () => {
  await addWorkoutSet(database, '2026-01-01', squat);
  await addWorkoutSet(database, '2026-01-03', { ...squat, exerciseName: 'squat', rir: null });
  const exercises = await getTrainedExercises(database);
  assert.deepEqual(exercises, [{ id: 1, name: 'Squat' }]);
  assert.deepEqual(await getExerciseHistory(database, 1), [
    { workoutDate: '2026-01-01', weightKg: 100, reps: 5, rir: 2 },
    { workoutDate: '2026-01-03', weightKg: 100, reps: 5, rir: null },
  ]);
  assert.deepEqual((await getWorkoutDates(database)).sort(), ['2026-01-01', '2026-01-03']);
});

test('deleting the only set removes the workout and its exercise from the lists', async () => {
  await addWorkoutSet(database, '2026-01-01', squat);
  const [workoutSet] = await getWorkoutSets(database, '2026-01-01');
  await deleteWorkoutSet(database, workoutSet.id);
  assert.deepEqual(await getWorkoutDates(database), []);
  assert.deepEqual(await getTrainedExercises(database), []);
});

test('a program keeps its exercises in order, without duplicates', async () => {
  await addWorkoutSet(database, '2026-01-01', squat);
  await addProgram(database, 'Legs');
  assert.deepEqual(await getPrograms(database), [{ id: 1, name: 'Legs', exercises: [] }]);

  await addProgramExercise(database, 1, 'Lunge');
  await addProgramExercise(database, 1, 'squat');
  await addProgramExercise(database, 1, 'lunge');
  const lunge = { id: 2, name: 'Lunge' };
  const trainedSquat = { id: 1, name: 'Squat' };
  assert.deepEqual((await getPrograms(database))[0].exercises, [lunge, trainedSquat]);
  assert.deepEqual(await getKnownExercises(database, '2026-01-01'), [trainedSquat, lunge]);
  assert.deepEqual(await getTrainedExercises(database), [trainedSquat]);

  await setProgramExercises(database, 1, [trainedSquat.id, lunge.id]);
  assert.deepEqual((await getPrograms(database))[0].exercises, [trainedSquat, lunge]);
  assert.deepEqual(await getProgramExerciseIds(database, 1), [trainedSquat.id, lunge.id]);
  await setProgramExercises(database, 1, [trainedSquat.id]);
  assert.deepEqual((await getPrograms(database))[0].exercises, [trainedSquat]);
});

test('exercises of the day keep their place while sets are logged', async () => {
  const log = (date: string, exerciseName: string) =>
    addWorkoutSet(database, date, { ...squat, exerciseName });
  const getNames = async () =>
    (await getKnownExercises(database, '2026-01-05')).map(({ name }) => name);
  await log('2026-01-01', 'Row');
  await log('2026-01-03', 'Dip');
  await log('2026-01-05', 'Squat');
  await log('2026-01-05', 'Row');
  assert.deepEqual(await getNames(), ['Squat', 'Row', 'Dip']);
  await log('2026-01-05', 'Squat');
  assert.deepEqual(await getNames(), ['Squat', 'Row', 'Dip']);
});

test('a logged set can be corrected', async () => {
  await addWorkoutSet(database, '2026-01-01', squat);
  await updateWorkoutSet(database, 1, { weightKg: 105, reps: 4, rir: null });
  const [{ weightKg, reps, rir }] = await getWorkoutSets(database, '2026-01-01');
  assert.deepEqual([weightKg, reps, rir], [105, 4, null]);
});

test('a name already in use is refused, but its case can change', async () => {
  await addWorkoutSet(database, '2026-01-01', squat);
  await addWorkoutSet(database, '2026-01-01', { ...squat, exerciseName: 'Row' });
  assert.equal(await renameExercise(database, 2, 'SQUAT'), false);
  assert.equal(await renameExercise(database, 1, 'squat'), true);
  assert.equal(await addProgram(database, 'Legs'), true);
  assert.equal(await addProgram(database, 'legs'), false);
  assert.equal(await addProgram(database, 'Push'), true);
  assert.equal(await renameProgram(database, 1, 'Push'), false);
  assert.equal(await renameProgram(database, 1, 'Leg day'), true);
});

test('a name that differs only by the case of an accent is refused', async () => {
  await addWorkoutSet(database, '2026-01-01', { ...squat, exerciseName: 'Élévation' });
  await addWorkoutSet(database, '2026-01-01', { ...squat, exerciseName: 'Row' });
  assert.equal(await renameExercise(database, 2, 'élévation'), false);
  assert.equal(await renameExercise(database, 1, 'élévation'), true);
  await addProgram(database, 'Épaules');
  assert.equal(await addProgram(database, 'épaules'), false);
  await addProgram(database, 'Legs');
  assert.equal(await renameProgram(database, 2, 'épaules'), false);
  assert.equal(await renameProgram(database, 1, 'épaules'), true);
});

test('an exercise without sets gives up its name, unless a program has it', async () => {
  await addWorkoutSet(database, '2026-01-01', { ...squat, exerciseName: 'Bench' });
  await deleteWorkoutSet(database, 1);
  await addWorkoutSet(database, '2026-01-01', { ...squat, exerciseName: 'Bench pres' });
  await addProgram(database, 'Legs');
  await addProgramExercise(database, 1, 'Lunge');
  assert.equal(await renameExercise(database, 2, 'Lunge'), false);
  assert.equal(await renameExercise(database, 2, 'Bench'), true);
  assert.deepEqual(await getTrainedExercises(database), [{ id: 2, name: 'Bench' }]);
});

test('a change is ignored while another one runs, even after a failure', async () => {
  const failing = runExclusively(() => Promise.reject(new Error('failed')));
  assert.equal(await runExclusively(() => Promise.resolve('ignored')), undefined);
  await assert.rejects(failing);
  assert.equal(await runExclusively(() => Promise.resolve('saved')), 'saved');
});

test('a day keeps only its latest body weight, and days come back in order', async () => {
  await saveBodyWeight(database, { measuredOn: '2026-01-03', weightKg: 80 });
  await saveBodyWeight(database, { measuredOn: '2026-01-01', weightKg: 81 });
  await saveBodyWeight(database, { measuredOn: '2026-01-03', weightKg: 79.5 });
  assert.deepEqual(await getBodyWeights(database), [
    { measuredOn: '2026-01-01', weightKg: 81 },
    { measuredOn: '2026-01-03', weightKg: 79.5 },
  ]);
  await deleteBodyWeight(database, '2026-01-01');
  assert.equal((await getBodyWeights(database)).length, 1);
});

test('deleting a program keeps the logged sets', async () => {
  await addWorkoutSet(database, '2026-01-01', squat);
  await addProgram(database, 'Legs');
  await addProgramExercise(database, 1, 'Squat');
  await deleteProgram(database, 1);
  assert.deepEqual(await getPrograms(database), []);
  assert.equal((await getWorkoutSets(database, '2026-01-01')).length, 1);
});

test('an install older than migrations is upgraded without losing data', async () => {
  const oldDatabase = openTestDatabase();
  await oldDatabase.execAsync(`
    CREATE TABLE exercises (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE);
    CREATE TABLE workout_sets (
      id INTEGER PRIMARY KEY,
      workout_date TEXT NOT NULL,
      exercise_id INTEGER NOT NULL REFERENCES exercises (id),
      weight_kg REAL NOT NULL CHECK (weight_kg >= 0),
      reps INTEGER NOT NULL CHECK (reps > 0),
      rir INTEGER CHECK (rir >= 0)
    );
    INSERT INTO exercises VALUES (1, 'Squat');
    INSERT INTO workout_sets VALUES (1, '2026-01-05', 1, 100, 5, 2);
  `);
  await initializeDatabase(oldDatabase);
  const [workoutSet] = await getWorkoutSets(oldDatabase, '2026-01-05');
  assert.equal(workoutSet.exerciseName, 'Squat');
  assert.equal(workoutSet.weightKg, 100);
});

test('only pending migrations run, and a failing one is rolled back', async () => {
  const testDatabase = openTestDatabase();
  const migrations = ['CREATE TABLE notes (id INTEGER)', 'ALTER TABLE notes ADD COLUMN body TEXT'];
  await initializeDatabase(testDatabase, migrations.slice(0, 1));
  await initializeDatabase(testDatabase, migrations);
  await initializeDatabase(testDatabase, migrations);

  const failing = 'ALTER TABLE notes ADD COLUMN extra TEXT; SELECT * FROM missing_table;';
  await assert.rejects(initializeDatabase(testDatabase, [...migrations, failing]));
  const columns = await testDatabase.getAllAsync('PRAGMA table_info(notes)');
  assert.deepEqual(columns.map((column: any) => column.name), ['id', 'body']);
  assert.equal((await testDatabase.getFirstAsync('PRAGMA user_version')).user_version, 2);
});

test('every migration file is registered in order', async () => {
  const folder = new URL('../src/database/migrations/', import.meta.url);
  const files = readdirSync(folder).filter((file) => file !== 'index.ts').sort();
  const modules = await Promise.all(files.map((file) => import(new URL(file, folder).href)));
  assert.deepEqual(MIGRATIONS, modules.map((module) => module.migration));
  assert.deepEqual(
    files.map((file) => Number(file.slice(0, 3))),
    files.map((_, index) => index + 1),
  );
});
