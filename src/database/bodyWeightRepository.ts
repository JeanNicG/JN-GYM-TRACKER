import type { SQLiteDatabase } from 'expo-sqlite';

import type { BodyWeight } from '../domain/bodyWeight';
import type { LocalDate } from '../domain/localDate';

export const saveBodyWeight = async (
  database: SQLiteDatabase,
  { measuredOn, weightKg }: BodyWeight,
): Promise<void> => {
  await database.runAsync(
    `INSERT INTO body_weights (measured_on, weight_kg) VALUES (?, ?)
     ON CONFLICT (measured_on) DO UPDATE SET weight_kg = excluded.weight_kg`,
    [measuredOn, weightKg],
  );
};

export const deleteBodyWeight = async (
  database: SQLiteDatabase,
  measuredOn: LocalDate,
): Promise<void> => {
  await database.runAsync('DELETE FROM body_weights WHERE measured_on = ?', [measuredOn]);
};

export const getBodyWeights = (database: SQLiteDatabase): Promise<BodyWeight[]> =>
  database.getAllAsync<BodyWeight>(
    `SELECT measured_on AS measuredOn, weight_kg AS weightKg
     FROM body_weights
     ORDER BY measured_on`,
  );
