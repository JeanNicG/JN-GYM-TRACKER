import type { FC } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import type { WeightUnit } from '../domain/weightUnit';
import { useSettings } from '../settings/SettingsContext';
import { MIN_TOUCH_SIZE, PRESSED_STYLE, SPACING } from '../theme/layout';
import { AppText } from './AppText';

type UnitSwitchProps = { unit: WeightUnit; isLarge: boolean; onSwitch: () => void };

export const UnitSwitch: FC<UnitSwitchProps> = ({ unit, isLarge, onSwitch }) => {
  const { translations } = useSettings();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${translations.weightUnit}${translations.labelSeparator}${unit}`}
      // Reaches over the empty end of the input, because the text alone is narrower than a finger.
      hitSlop={{ left: SPACING.lg }}
      onPress={onSwitch}
      style={({ pressed }) => [styles.switch, pressed && PRESSED_STYLE]}
    >
      <AppText
        bold
        size={isLarge ? 'heading' : 'body'}
        color="accent"
        maxFontSizeMultiplier={1.3}
        style={isLarge ? styles.largeUnit : styles.unit}
      >
        {unit}
      </AppText>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  switch: { minHeight: MIN_TOUCH_SIZE, alignSelf: 'stretch', justifyContent: 'flex-end' },
  unit: { paddingBottom: SPACING.sm },
  largeUnit: { paddingBottom: SPACING.md },
});
