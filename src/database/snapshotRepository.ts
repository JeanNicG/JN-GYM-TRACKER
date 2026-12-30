import type { SQLiteDatabase } from 'expo-sqlite';

type Row = Record<string, string | number | null>;
type Snapshot = { schemaVersion: number; tables: Record<string, Row[]> };

/** Parents come before the tables that reference them. The first column is the primary key. */
export const SNAPSHOT_COLUMNS = {
  exercises: ['id', 'name'],
  workout_sets: ['id', 'workout_date', 'exercise_id', 'weight_kg', 'reps', 'rir'],
  programs: ['id', 'name'],
  program_exercises: ['id', 'program_id', 'exercise_id'],
  body_weights: ['measured_on', 'weight_kg'],
};

const TABLES = Object.entries(SNAPSHOT_COLUMNS);
// Keeps each statement below SQLite's limit of 32766 parameters.
const ROWS_PER_INSERT = 500;

const getSchemaVersion = async (database: SQLiteDatabase): Promise<number> =>
  (await database.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))?.user_version ?? 0;

/** The same data always gives the same text, so two snapshots can be compared. */
export const exportSnapshot = async (database: SQLiteDatabase): Promise<string> => {
  const snapshot: Snapshot = { schemaVersion: await getSchemaVersion(database), tables: {} };
  for (const [table, columns] of TABLES) {
    snapshot.tables[table] = await database.getAllAsync<Row>(
      `SELECT ${columns.join(', ')} FROM ${table} ORDER BY ${columns[0]}`,
    );
  }
  return JSON.stringify(snapshot);
};

export const isEmptySnapshot = (text: string): boolean =>
  Object.values((JSON.parse(text) as Snapshot).tables).every((rows) => rows.length === 0);

export const isNewerSnapshot = async (database: SQLiteDatabase, text: string): Promise<boolean> =>
  (JSON.parse(text) as Snapshot).schemaVersion > (await getSchemaVersion(database));

/** Replaces all the data. A column missing from an older snapshot gets its default value. */
export const importSnapshot = async (database: SQLiteDatabase, text: string): Promise<void> => {
  const { tables } = JSON.parse(text) as Snapshot;
  await database.withTransactionAsync(async () => {
    for (const [table] of [...TABLES].reverse()) {
      await database.execAsync(`DELETE FROM ${table}`);
    }
    for (const [table, knownColumns] of TABLES) {
      const rows = tables[table] ?? [];
      const columns = knownColumns.filter((column) => rows.some((row) => column in row));
      const rowPlaceholders = `(${columns.map(() => '?').join(', ')})`;
      for (let start = 0; start < rows.length; start += ROWS_PER_INSERT) {
        const chunk = rows.slice(start, start + ROWS_PER_INSERT);
        await database.runAsync(
          `INSERT INTO ${table} (${columns.join(', ')})
           VALUES ${chunk.map(() => rowPlaceholders).join(', ')}`,
          chunk.flatMap((row) => columns.map((column) => row[column])),
        );
      }
    }
  });
};
