import type { FC } from 'react';

import { Screen } from '../components/Screen';
import { WorkoutDay } from '../components/WorkoutDay';
import { useToday } from '../hooks/useToday';
import { formatLongDate } from '../i18n/formatters';
import { useSettings } from '../settings/SettingsContext';

export const WorkoutScreen: FC = () => {
  const { language } = useSettings();
  const today = useToday();
  return (
    <Screen>
      <WorkoutDay workoutDate={today} dateLabel={formatLongDate(today, language)} />
    </Screen>
  );
};
