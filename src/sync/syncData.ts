import type { SQLiteDatabase } from 'expo-sqlite';

import { runExclusively } from '../database/runExclusively.ts';
import {
  exportSnapshot,
  importSnapshot,
  isEmptySnapshot,
  isNewerSnapshot,
} from '../database/snapshotRepository.ts';

export type SyncConnection = { url: string; token: string };
export type KeptCopy = 'phone' | 'server';
export type SyncResult =
  | { status: 'upToDate' | 'sent' | 'received'; syncedText: string }
  | { status: 'conflict' | 'wrongToken' | 'appOutdated' };

type SyncOptions = {
  database: SQLiteDatabase;
  connection: SyncConnection;
  lastSyncedText: string | undefined;
  /** The user's answer to a conflict. */
  keptCopy?: KeptCopy;
};

const TIMEOUT_MS = 30_000;

const request = ({ url, token }: SyncConnection, options: RequestInit = {}): Promise<Response> =>
  fetch(`${url}/data`, {
    ...options,
    headers: { ...options.headers, Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

/** Never hold the lock during a request: what the user saves meanwhile would be ignored. */
const withDatabaseLock = async <Result>(task: () => Promise<Result>): Promise<Result> => {
  const outcome = await runExclusively(async () => ({ result: await task() }));
  if (!outcome) {
    throw new Error('The database is busy');
  }
  return outcome.result;
};

// shortcut: copies everything one way, merge row by row if two phones are often edited between syncs.
const chooseCopy = (
  phoneText: string,
  serverText: string | undefined,
  lastSyncedText: string | undefined,
): KeptCopy | undefined => {
  if (serverText === undefined || serverText === lastSyncedText) {
    return 'phone';
  }
  if (phoneText === lastSyncedText || isEmptySnapshot(phoneText)) {
    return 'server';
  }
  return isEmptySnapshot(serverText) ? 'phone' : undefined;
};

/** Rejects when the server cannot be reached or either copy changed in the meantime. */
export const syncData = async ({
  database,
  connection,
  lastSyncedText,
  keptCopy,
}: SyncOptions): Promise<SyncResult> => {
  const download = await request(connection);
  if (download.status === 401) {
    return { status: 'wrongToken' };
  }
  const revision = download.headers.get('X-Revision');
  if (!download.ok || revision === null) {
    throw new Error(`Unexpected answer from the server: ${download.status}`);
  }
  const serverText = download.status === 204 ? undefined : await download.text();
  if (serverText !== undefined && (await isNewerSnapshot(database, serverText))) {
    return { status: 'appOutdated' };
  }

  const phoneText = await withDatabaseLock(() => exportSnapshot(database));
  if (phoneText === serverText) {
    return { status: 'upToDate', syncedText: phoneText };
  }
  const copy = chooseCopy(phoneText, serverText, lastSyncedText) ?? keptCopy;
  if (copy === undefined) {
    return { status: 'conflict' };
  }

  if (copy === 'server' && serverText !== undefined) {
    await withDatabaseLock(async () => {
      if ((await exportSnapshot(database)) !== phoneText) {
        throw new Error('The data changed during the sync');
      }
      await importSnapshot(database, serverText);
    });
    return { status: 'received', syncedText: serverText };
  }

  const upload = await request(connection, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'X-Revision': revision },
    body: phoneText,
  });
  if (!upload.ok) {
    throw new Error(`The server refused the data: ${upload.status}`);
  }
  return { status: 'sent', syncedText: phoneText };
};
