let isRunning = false;

/**
 * Resolves to undefined, without running the change, while another one is running.
 * All writes share one connection, where a second transaction cannot start before the first one ends.
 */
export const runExclusively = async <Result>(
  change: () => Promise<Result>,
): Promise<Result | undefined> => {
  if (isRunning) {
    return undefined;
  }
  isRunning = true;
  try {
    return await change();
  } finally {
    isRunning = false;
  }
};
