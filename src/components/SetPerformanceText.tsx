import type { FC } from 'react';
import type { TextProps } from 'react-native';

import type { SetPerformance } from '../domain/workoutSet';
import { formatInOtherUnit } from '../i18n/formatters';
import { useSettings } from '../settings/SettingsContext';
import { AppText } from './AppText';
import { WeightText } from './WeightText';

type SetPerformanceTextProps = { performance: SetPerformance; style?: TextProps['style'] };

export const SetPerformanceText: FC<SetPerformanceTextProps> = ({ performance, style }) => {
  const { language, translations, weightUnit } = useSettings();
  const { weightKg, reps, rir } = performance;
  return (
    <AppText size="small" color="mutedText" style={style}>
      <WeightText weightKg={weightKg} />
      {' × '}
      <AppText size="heading" bold>
        {reps}
      </AppText>
      {/* Non-breaking space so a narrow row wraps the whole RIR group. */}
      {rir !== null && `  ${translations.rir}\u00a0${rir}`}
      {weightKg > 0 && `\n${formatInOtherUnit(weightKg, weightUnit, language)}`}
    </AppText>
  );
};
