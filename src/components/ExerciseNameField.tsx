import type { FC, Ref } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { useSettings } from '../settings/SettingsContext';
import { FONT_FAMILY, FONT_SIZE, MIN_TOUCH_SIZE, RULE_WIDTH } from '../theme/layout';
import { AppText } from './AppText';
import { useFocusUnderline, type InputInstance } from './LabeledInput';

type ExerciseNameFieldProps = {
  ref: Ref<InputInstance>;
  name: string;
  dateLabel: string | undefined;
  lastTime: string | undefined;
  onNameChange: (name: string) => void;
  onSubmit: () => void;
};

const MINIMUM_NAME_SIZE = 20;
const NAME_LINE_WIDTH = 520;

// Shrinks long names so they stay on their single line.
const getNameSize = (characterCount: number): number =>
  Math.min(FONT_SIZE.title, Math.max(MINIMUM_NAME_SIZE, NAME_LINE_WIDTH / characterCount));

export const ExerciseNameField: FC<ExerciseNameFieldProps> = ({
  ref,
  name,
  dateLabel,
  lastTime,
  onNameChange,
  onSubmit,
}) => {
  const { theme, translations } = useSettings();
  const { borderColor, focusHandlers } = useFocusUnderline({});
  return (
    <View>
      <TextInput
        ref={ref}
        accessibilityLabel={translations.exercise}
        autoCorrect={false}
        placeholder={translations.exercise}
        placeholderTextColor={theme.mutedText}
        selectionColor={theme.accent}
        maxFontSizeMultiplier={1.2}
        value={name}
        onChangeText={onNameChange}
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={onSubmit}
        {...focusHandlers}
        style={[
          styles.name,
          { color: theme.text, borderColor, fontSize: getNameSize(name.length) },
        ]}
      />
      {dateLabel !== undefined && <AppText color="mutedText">{dateLabel}</AppText>}
      {lastTime !== undefined && (
        <AppText color="mutedText" numberOfLines={2}>
          {lastTime}
        </AppText>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  name: {
    minHeight: MIN_TOUCH_SIZE,
    padding: 0,
    borderBottomWidth: RULE_WIDTH,
    fontFamily: FONT_FAMILY.bold,
    includeFontPadding: false,
  },
});
