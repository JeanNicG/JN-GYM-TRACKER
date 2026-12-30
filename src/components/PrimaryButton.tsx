import type { FC } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { useSettings } from '../settings/SettingsContext';
import { CORNER_RADIUS, PRESSED_STYLE } from '../theme/layout';
import { AppText } from './AppText';

type PrimaryButtonProps = { label: string; disabled?: boolean; isQuiet?: boolean; onPress: () => void };

const BUTTON_HEIGHT = 60;

const getLabelColor = (isDisabled: boolean, isQuiet: boolean): 'mutedText' | 'text' | 'onAccent' => {
  if (isDisabled) {
    return 'mutedText';
  }
  return isQuiet ? 'text' : 'onAccent';
};

export const PrimaryButton: FC<PrimaryButtonProps> = ({
  label,
  disabled = false,
  isQuiet = false,
  onPress,
}) => {
  const { theme } = useSettings();
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: disabled || isQuiet ? theme.surface : theme.accent },
        pressed && PRESSED_STYLE,
      ]}
    >
      <AppText size="heading" color={getLabelColor(disabled, isQuiet)} bold>
        {label}
      </AppText>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    minHeight: BUTTON_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: CORNER_RADIUS,
  },
});
