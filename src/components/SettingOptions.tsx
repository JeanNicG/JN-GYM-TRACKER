import { StyleSheet, View } from 'react-native';

import { SPACING } from '../theme/layout';
import { OptionChip } from './OptionChip';
import { Section } from './Section';

type SettingOptionsProps<Option extends string> = {
  title: string;
  options: readonly Option[];
  selectedOption: Option;
  getLabel: (option: Option) => string;
  onSelect: (option: Option) => void;
};

export const SettingOptions = <Option extends string>({
  title,
  options,
  selectedOption,
  getLabel,
  onSelect,
}: SettingOptionsProps<Option>) => {
  return (
    <Section title={title}>
      <View style={styles.options}>
        {options.map((option) => (
          <OptionChip
            key={option}
            label={getLabel(option)}
            isSelected={option === selectedOption}
            onPress={() => onSelect(option)}
          />
        ))}
      </View>
    </Section>
  );
};

const styles = StyleSheet.create({
  options: { flexDirection: 'row', flexWrap: 'wrap', columnGap: SPACING.xl },
});
