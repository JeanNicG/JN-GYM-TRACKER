import { useState, type ComponentRef, type FC, type ReactElement, type Ref } from 'react';
import {
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
  type TextInputProps,
} from 'react-native';

import type { WeightUnit } from '../domain/weightUnit';
import { useSettings } from '../settings/SettingsContext';
import { FONT_FAMILY, FONT_SIZE, MIN_TOUCH_SIZE, RULE_WIDTH, SPACING } from '../theme/layout';
import { AppText } from './AppText';
import { ErrorText } from './ErrorText';
import { IconButton } from './IconButton';
import { UnitSwitch } from './UnitSwitch';

export type InputInstance = ComponentRef<typeof TextInput>;

type InputProps = Omit<TextInputProps, 'style'> & { ref?: Ref<InputInstance>; label: string };

export const useFocusUnderline = ({ onFocus, onBlur }: Pick<TextInputProps, 'onFocus' | 'onBlur'>) => {
  const { theme } = useSettings();
  const [isFocused, setIsFocused] = useState(false);
  const focusHandlers: Pick<TextInputProps, 'onFocus' | 'onBlur'> = {
    onFocus: (event) => {
      setIsFocused(true);
      onFocus?.(event);
    },
    onBlur: (event) => {
      setIsFocused(false);
      onBlur?.(event);
    },
  };
  return { borderColor: isFocused ? theme.accent : theme.mutedText, focusHandlers };
};

type LabeledInputProps = InputProps & { error?: string };

/** For names: autocorrect would turn exercises into dictionary words. */
export const LabeledInput: FC<LabeledInputProps> = ({
  label,
  error,
  ...inputProps
}) => {
  const { theme } = useSettings();
  const { borderColor, focusHandlers } = useFocusUnderline(inputProps);
  return (
    <View>
      <AppText size="small" color="mutedText">
        {label}
      </AppText>
      <TextInput
        accessibilityLabel={label}
        autoCorrect={false}
        placeholderTextColor={theme.mutedText}
        selectionColor={theme.accent}
        style={[styles.input, { color: theme.text, borderColor }]}
        {...inputProps}
        {...focusHandlers}
      />
      {error !== undefined && <ErrorText>{error}</ErrorText>}
    </View>
  );
};

type FigureInputProps = InputProps & {
  unit: string | ReactElement;
  isHero?: boolean;
  onStep?: (direction: 1 | -1) => void;
};

const FIGURE_SIZE = 40;
// The hero sizes fit a 360dp screen, where the margins, the unit and the buttons take 112dp.
const REFERENCE_SCREEN_WIDTH = 360;
const HERO_SURROUNDINGS_WIDTH = 112;

// Android does not shrink an input to fit its text, so 225.97 has to be set smaller than 100.
const getFullHeroSize = (characterCount: number): number => {
  if (characterCount <= 5) {
    return 96;
  }
  return characterCount === 6 ? 80 : 60;
};

const getHeroSize = (characterCount: number, windowWidth: number): number => {
  const availableWidth = windowWidth - HERO_SURROUNDINGS_WIDTH;
  const referenceWidth = REFERENCE_SCREEN_WIDTH - HERO_SURROUNDINGS_WIDTH;
  return getFullHeroSize(characterCount) * Math.min(1, availableWidth / referenceWidth);
};

export const FigureInput: FC<FigureInputProps> = ({
  label,
  unit,
  isHero = false,
  onStep,
  ...inputProps
}) => {
  const { theme, translations } = useSettings();
  const { width } = useWindowDimensions();
  const { borderColor, focusHandlers } = useFocusUnderline(inputProps);
  const fontSize = isHero ? getHeroSize(inputProps.value?.length ?? 0, width) : FIGURE_SIZE;
  return (
    <View style={[styles.figure, { borderColor }]}>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={theme.mutedText}
        selectionColor={theme.accent}
        selectTextOnFocus
        // The size is fitted to the screen width, so larger system text would clip it.
        maxFontSizeMultiplier={1}
        style={[
          styles.figureText,
          isHero ? styles.heroHeight : styles.figureHeight,
          { fontSize, color: theme.text },
        ]}
        {...inputProps}
        {...focusHandlers}
      />
      {typeof unit === 'string' ? (
        <AppText color="mutedText" maxFontSizeMultiplier={1.3} style={styles.unit}>
          {unit}
        </AppText>
      ) : (
        unit
      )}
      {onStep && (
        <View style={isHero ? styles.heroSteps : styles.steps}>
          <IconButton
            icon="minus"
            label={`${translations.decrease}${translations.labelSeparator}${label}`}
            onPress={() => onStep(-1)}
          />
          <IconButton
            icon="plus"
            label={`${translations.increase}${translations.labelSeparator}${label}`}
            onPress={() => onStep(1)}
          />
        </View>
      )}
    </View>
  );
};

type WeightInputProps = Omit<FigureInputProps, 'unit'> & {
  unit: WeightUnit;
  onUnitSwitch: () => void;
};

export const WeightInput: FC<WeightInputProps> = ({ label, unit, onUnitSwitch, ...inputProps }) => (
  <FigureInput
    label={`${label} (${unit})`}
    unit={
      <UnitSwitch unit={unit} isLarge={inputProps.isHero ?? false} onSwitch={onUnitSwitch} />
    }
    keyboardType="decimal-pad"
    {...inputProps}
  />
);

const styles = StyleSheet.create({
  input: {
    minHeight: MIN_TOUCH_SIZE,
    paddingHorizontal: 0,
    fontSize: FONT_SIZE.heading,
    fontFamily: FONT_FAMILY.regular,
    borderBottomWidth: RULE_WIDTH,
  },
  figure: { flex: 1, flexDirection: 'row', alignItems: 'flex-end', borderBottomWidth: RULE_WIDTH },
  figureText: {
    flex: 1,
    padding: 0,
    fontFamily: FONT_FAMILY.bold,
    fontVariant: ['tabular-nums'],
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  heroHeight: { height: 88 },
  figureHeight: { height: 48 },
  unit: { paddingBottom: SPACING.sm },
  steps: { flexDirection: 'row' },
  // Stacked, because the widest weights leave room for one button only. Plus is on top.
  heroSteps: { flexDirection: 'column-reverse' },
});
