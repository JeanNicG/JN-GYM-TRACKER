import type { SQLiteDatabase } from 'expo-sqlite';

import { MIGRATIONS } from './migrations/index.ts';

export const DATABASE_NAME = 'gymTracker.db';

/**
 * To change the schema, run `npm run migration <name>`. Never edit or reorder released migrations: devices skip those they already ran.
 * All sets logged on the same date form one workout. Weights are always stored in kilograms.
 */
export const initializeDatabase = async (
  database: SQLiteDatabase,
  migrations: string[] = MIGRATIONS,
): Promise<void> => {
  await database.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

  const row = await database.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  for (let version = row?.user_version ?? 0; version < migrations.length; version += 1) {
    await database.withTransactionAsync(async () => {
      await database.execAsync(migrations[version]);
      await database.execAsync(`PRAGMA user_version = ${version + 1}`);
    });
  }
};
