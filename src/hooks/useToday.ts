import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { toLocalDate, type LocalDate } from '../domain/localDate';

// Without this, an app left open overnight would log sets on the previous day.
const subscribeToAppState = (onChange: () => void) => {
  const subscription = AppState.addEventListener('change', onChange);
  return () => subscription.remove();
};

const getToday = (): LocalDate => toLocalDate(new Date());

export const useToday = (): LocalDate => useSyncExternalStore(subscribeToAppState, getToday);
