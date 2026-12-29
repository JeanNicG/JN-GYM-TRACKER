import { addDatabaseChangeListener, useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { useCallback, useRef, useSyncExternalStore } from 'react';

type DatabaseQuery<Parameters extends (string | number)[], Result> = (
  database: SQLiteDatabase,
  ...parameters: Parameters
) => Promise<Result>;

// A list saved in one transaction sends one event per row.
const RELOAD_DELAY_MS = 16;

export const useDatabaseQuery = <Parameters extends (string | number)[], Result>(
  query: DatabaseQuery<Parameters, Result>,
  ...parameters: Parameters
): Result | undefined => {
  const database = useSQLiteContext();
  // Kept across parameter changes so the previous result stays visible while the next one loads.
  const snapshot = useRef<{ result?: Result; error?: unknown }>({});

  const subscribe = useCallback((onChange: () => void) => {
    let latestRequestId = 0;

    const loadResult = async () => {
      latestRequestId += 1;
      const requestId = latestRequestId;
      try {
        const loadedResult = await query(database, ...parameters);
        if (requestId === latestRequestId) {
          snapshot.current = { result: loadedResult };
          onChange();
        }
      } catch (queryError) {
        if (requestId === latestRequestId) {
          snapshot.current = { error: queryError };
          onChange();
        }
      }
    };

    void loadResult();
    let reloadTimer: ReturnType<typeof setTimeout> | undefined;
    const subscription = addDatabaseChangeListener(() => {
      clearTimeout(reloadTimer);
      reloadTimer = setTimeout(() => void loadResult(), RELOAD_DELAY_MS);
    });
    return () => {
      latestRequestId = -1;
      clearTimeout(reloadTimer);
      subscription.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps, react-hooks/use-memo -- `parameters` is a new array on every render, so its values are compared instead.
  }, [database, query, ...parameters]);

  const { result, error } = useSyncExternalStore(subscribe, () => snapshot.current);
  if (error) {
    // eslint-disable-next-line @typescript-eslint/only-throw-error -- rethrows what the query threw, unchanged.
    throw error;
  }
  return result;
};
