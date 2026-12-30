import Storage from 'expo-sqlite/kv-store';

import type { SyncConnection } from '../sync/syncData';

const SYNC_KEY = 'sync';

type StoredSync = SyncConnection & { lastSyncedText?: string };

export const loadSync = (): StoredSync => {
  const storedText = Storage.getItemSync(SYNC_KEY);
  return storedText === null ? { url: '', token: '' } : (JSON.parse(storedText) as StoredSync);
};

export const saveSync = (stored: StoredSync): void => {
  Storage.setItemSync(SYNC_KEY, JSON.stringify(stored));
};
