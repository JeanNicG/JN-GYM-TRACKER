import { useState, type FC, type PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { useSave } from '../hooks/useSave';
import { useSettings } from '../settings/SettingsContext';
import { ICON_ROW_STYLE, SPACING } from '../theme/layout';
import { AppText } from './AppText';
import { IconButton } from './IconButton';
import { LabeledInput } from './LabeledInput';
import { SaveCancelButtons } from './SaveCancelButtons';

type EditableNameProps = PropsWithChildren<{
  name: string;
  /** Resolves to false when the name is already used. */
  onRename: (name: string) => Promise<boolean>;
}>;

export const EditableName: FC<EditableNameProps> = ({ name, onRename, children }) => {
  const { translations } = useSettings();
  const save = useSave();
  const [newName, setNewName] = useState<string>();
  const [isTaken, setIsTaken] = useState(false);

  const changeName = (changedName: string | undefined) => {
    setNewName(changedName);
    setIsTaken(false);
  };

  const rename = async (trimmedName: string) => {
    const isRenamed = await save(() => onRename(trimmedName));
    if (isRenamed) {
      changeName(undefined);
    } else if (isRenamed === false) {
      setIsTaken(true);
    }
  };

  if (newName !== undefined) {
    const trimmedName = newName.trim();
    return (
      <View style={styles.form}>
        <LabeledInput
          autoFocus
          label={translations.name}
          value={newName}
          error={isTaken ? translations.nameTaken : undefined}
          onChangeText={changeName}
        />
        <SaveCancelButtons
          isSaveDisabled={trimmedName === ''}
          onSave={() => void rename(trimmedName)}
          onCancel={() => changeName(undefined)}
        />
      </View>
    );
  }

  return (
    <View style={styles.row}>
      <AppText size="heading" bold accessibilityRole="header" style={styles.name}>
        {name}
      </AppText>
      <IconButton
        isMuted
        icon="edit"
        label={`${translations.rename}${translations.labelSeparator}${name}`}
        onPress={() => setNewName(name)}
      />
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  form: { gap: SPACING.md, paddingBottom: SPACING.md },
  row: { ...ICON_ROW_STYLE, alignItems: 'center' },
  name: { flex: 1 },
});
