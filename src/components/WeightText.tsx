import type { FC } from 'react';

import { formatWeightValue } from '../i18n/formatters';
import { useSettings } from '../settings/SettingsContext';
import { AppText } from './AppText';

type WeightTextProps = { weightKg: number };

export const WeightText: FC<WeightTextProps> = ({ weightKg }) => {
  const { language, weightUnit } = useSettings();
  return (
    <AppText size="small" color="mutedText">
      <AppText size="heading" bold>
        {formatWeightValue(weightKg, weightUnit, language)}
      </AppText>
      {`\u00a0${weightUnit}`}
    </AppText>
  );
};
