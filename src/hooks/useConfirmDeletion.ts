import { Alert } from 'react-native';

import { useSettings } from '../settings/SettingsContext';

type DeletionRequest = { title: string; itemLabel: string; onConfirm: () => void };

export const useConfirmDeletion = (): ((request: DeletionRequest) => void) => {
  const { translations } = useSettings();
  return ({ title, itemLabel, onConfirm }) => {
    Alert.alert(title, itemLabel, [
      { text: translations.cancel, style: 'cancel' },
      { text: translations.delete, style: 'destructive', onPress: onConfirm },
    ]);
  };
};
