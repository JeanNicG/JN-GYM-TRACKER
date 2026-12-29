import type { FC } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { useSettings } from '../settings/SettingsContext';
import { MIN_TOUCH_SIZE, PRESSED_STYLE } from '../theme/layout';
import { AppText } from './AppText';

type OptionChipProps = { label: string; isSelected: boolean; onPress: () => void };

export const OptionChip: FC<OptionChipProps> = ({ label, isSelected, onPress }) => {
  const { theme } = useSettings();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: isSelected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        { borderColor: isSelected ? theme.accent : 'transparent' },
        pressed && PRESSED_STYLE,
      ]}
    >
      <AppText color={isSelected ? 'accent' : 'text'} bold={isSelected}>
        {label}
      </AppText>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  chip: {
    minWidth: MIN_TOUCH_SIZE,
    minHeight: MIN_TOUCH_SIZE,
    justifyContent: 'center',
    borderBottomWidth: 3,
  },
});
