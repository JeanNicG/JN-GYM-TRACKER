import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';

import { createSyncServer } from '../server/server.mjs';
import { saveBodyWeight } from '../src/database/bodyWeightRepository.ts';
import { addProgram, addProgramExercise } from '../src/database/programRepository.ts';
import { initializeDatabase } from '../src/database/schema.ts';
import {
  exportSnapshot,
  importSnapshot,
  SNAPSHOT_COLUMNS,
} from '../src/database/snapshotRepository.ts';
import { addWorkoutSet, getWorkoutSets } from '../src/database/workoutSetRepository.ts';
import { syncData, type KeptCopy } from '../src/sync/syncData.ts';
import { parseSyncLink } from '../src/sync/syncLink.ts';
import { openTestDatabase } from './openTestDatabase.ts';

const TOKEN = 'secret';
const squat = { exerciseName: 'Squat', weightKg: 81.64662656, reps: 5, rir: null };

let dataFolder: string;
let server: ReturnType<typeof createSyncServer>;
let url: string;

const createPhone = async () => {
  const database = openTestDatabase();
  await initializeDatabase(database);
  let lastSyncedText: string | undefined;
  const sync = async (keptCopy?: KeptCopy) => {
    const connection = { url, token: TOKEN };
    const result = await syncData({ database, connection, lastSyncedText, keptCopy });
    if ('syncedText' in result) {
      lastSyncedText = result.syncedText;
    }
    return result.status;
  };
  const logSet = (date: string) => addWorkoutSet(database, date, squat);
  const countSets = async (date: string) => (await getWorkoutSets(database, date)).length;
  return { database, sync, logSet, countSets };
};

const put = (revision: string, body: string, token = TOKEN) =>
  fetch(`${url}/data`, {
    method: 'PUT',
    headers: { Authorization: `Bearer ${token}`, 'X-Revision': revision },
    body,
  });

beforeEach(async () => {
  dataFolder = mkdtempSync(join(tmpdir(), 'gymtracker-sync-'));
  server = createSyncServer({ token: TOKEN, dataFolder });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterEach(() => {
  server.closeAllConnections();
  server.close();
  rmSync(dataFolder, { recursive: true });
});

test('a snapshot covers every column and survives a round trip', async () => {
  const { database, logSet } = await createPhone();
  await logSet('2026-01-01');
  await addProgram(database, 'Épaules');
  await addProgramExercise(database, 1, 'Squat');
  await saveBodyWeight(database, { measuredOn: '2026-01-01', weightKg: 80.1 });

  const tables = await database.getAllAsync("SELECT name FROM sqlite_master WHERE type = 'table'");
  assert.deepEqual(tables.map(({ name }: any) => name).sort(), Object.keys(SNAPSHOT_COLUMNS).sort());
  for (const [table, columns] of Object.entries(SNAPSHOT_COLUMNS)) {
    const info = await database.getAllAsync(`PRAGMA table_info(${table})`);
    assert.deepEqual(info.map(({ name }: any) => name).sort(), columns.toSorted());
  }

  const snapshot = await exportSnapshot(database);
  const other = await createPhone();
  await importSnapshot(other.database, snapshot);
  assert.equal(await exportSnapshot(other.database), snapshot);
});

test('a large history is imported in several statements', async () => {
  const { database } = await createPhone();
  const body_weights = Array.from({ length: 1201 }, (_, index) => ({
    measured_on: String(index).padStart(5, '0'),
    weight_kg: 80,
  }));
  await importSnapshot(database, JSON.stringify({ schemaVersion: 3, tables: { body_weights } }));
  assert.equal((await database.getAllAsync('SELECT * FROM body_weights')).length, 1201);
});

test('a failed import keeps the data', async () => {
  const { database, logSet, countSets } = await createPhone();
  await logSet('2026-01-01');
  const tables = { exercises: [{ id: 1, name: null }] };
  await assert.rejects(importSnapshot(database, JSON.stringify({ schemaVersion: 3, tables })));
  assert.equal(await countSets('2026-01-01'), 1);
});

test('two phones exchange their changes', async () => {
  const [first, second] = [await createPhone(), await createPhone()];
  await first.logSet('2026-01-01');
  assert.equal(await first.sync(), 'sent');
  assert.equal(await first.sync(), 'upToDate');
  assert.equal(await second.sync(), 'received');
  assert.equal(await second.sync(), 'upToDate');
  await second.logSet('2026-01-02');
  assert.equal(await second.sync(), 'sent');
  assert.equal(await first.sync(), 'received');
  assert.equal(await first.countSets('2026-01-02'), 1);
});

test('an empty phone that syncs first does not threaten the data of another', async () => {
  const [empty, trained] = [await createPhone(), await createPhone()];
  assert.equal(await empty.sync(), 'sent');
  await trained.logSet('2026-01-01');
  assert.equal(await trained.sync(), 'sent');
  assert.equal(await trained.countSets('2026-01-01'), 1);
  assert.equal(await empty.sync(), 'received');
});

test('when both sides changed, nothing is replaced until the user chooses', async () => {
  const [first, second] = [await createPhone(), await createPhone()];
  await first.logSet('2026-01-01');
  await first.sync();
  await second.logSet('2026-01-02');
  assert.equal(await second.sync(), 'conflict');
  assert.equal(await second.countSets('2026-01-02'), 1);

  assert.equal(await second.sync('phone'), 'sent');
  assert.match(readFileSync(join(dataFolder, 'previous.json'), 'utf8'), /2026-01-01/);

  await first.logSet('2026-01-03');
  assert.equal(await first.sync('server'), 'received');
  assert.equal(await first.countSets('2026-01-03'), 0);
  assert.equal(await first.countSets('2026-01-02'), 1);
});

test('data from a newer app is left alone', async () => {
  const phone = await createPhone();
  await put('none', JSON.stringify({ schemaVersion: 99, tables: {} }));
  assert.equal(await phone.sync('phone'), 'appOutdated');
});

test('the server refuses a wrong token, a stale revision and invalid JSON', async () => {
  const { database } = await createPhone();
  const connection = { url, token: 'wrong' };
  const { status } = await syncData({ database, connection, lastSyncedText: undefined });
  assert.equal(status, 'wrongToken');
  assert.equal((await put('none', '{}', 'wrong')).status, 401);
  assert.equal((await put('none', '{"cut')).status, 400);
  assert.equal((await put('none', '{}')).status, 204);
  assert.equal((await put('none', '{}')).status, 409);
});

test('the setup link fills in the address and the token', async () => {
  const link = { url: 'https://gym.example.com', token: 'abc' };
  assert.deepEqual(parseSyncLink(' https://gym.example.com/#abc\n'), link);
  assert.deepEqual(parseSyncLink('https://gym.'), { url: 'https://gym.' });
  const page = await fetch(`${url}/`);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Copy link/);
});
