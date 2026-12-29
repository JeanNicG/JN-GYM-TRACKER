import { Alert } from 'react-native';

import { runExclusively } from '../database/runExclusively';
import { useSettings } from '../settings/SettingsContext';

type Save = (change: () => Promise<boolean | void>) => Promise<boolean | undefined>;

/** Saving resolves to false when the change was refused, and to undefined when it failed or another one was running. */
export const useSave = (): Save => {
  const { translations } = useSettings();
  return async (change) => {
    try {
      return await runExclusively(async () => (await change()) !== false);
    } catch {
      Alert.alert(translations.saveFailedTitle, translations.saveFailedMessage);
      return undefined;
    }
  };
};
