import { useCallback, useSyncExternalStore } from 'react';
import { BackHandler } from 'react-native';

/** Replaces what Android's Back does while enabled. The action has to be stable. */
export const useBackAction = (isEnabled: boolean, action: () => void): void => {
  const subscribe = useCallback(() => {
    if (!isEnabled) {
      return () => {};
    }
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      action();
      return true;
    });
    return () => subscription.remove();
  }, [isEnabled, action]);

  useSyncExternalStore(subscribe, () => null);
};
