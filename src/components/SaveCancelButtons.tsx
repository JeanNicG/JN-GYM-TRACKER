import type { FC } from 'react';
import { StyleSheet, View } from 'react-native';

import { useSettings } from '../settings/SettingsContext';
import { SPACING } from '../theme/layout';
import { PrimaryButton } from './PrimaryButton';

type SaveCancelButtonsProps = { isSaveDisabled?: boolean; onSave: () => void; onCancel: () => void };

export const SaveCancelButtons: FC<SaveCancelButtonsProps> = ({
  isSaveDisabled,
  onSave,
  onCancel,
}) => {
  const { translations } = useSettings();
  return (
    <View style={styles.buttons}>
      <View style={styles.button}>
        <PrimaryButton isQuiet label={translations.cancel} onPress={onCancel} />
      </View>
      <View style={styles.button}>
        <PrimaryButton
          isQuiet
          disabled={isSaveDisabled}
          label={translations.save}
          onPress={onSave}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  buttons: { flexDirection: 'row', gap: SPACING.md },
  button: { flex: 1 },
});
