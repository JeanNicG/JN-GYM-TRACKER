import { useState, type FC } from 'react';

import { AppText } from '../components/AppText';
import { MonthCalendar } from '../components/MonthCalendar';
import { Screen } from '../components/Screen';
import { WorkoutDay } from '../components/WorkoutDay';
import { getWorkoutDates } from '../database/workoutSetRepository';
import { getCalendarMonth, type CalendarMonth, type LocalDate } from '../domain/localDate';
import { useDatabaseQuery } from '../hooks/useDatabaseQuery';
import { useToday } from '../hooks/useToday';
import { formatLongDate } from '../i18n/formatters';
import { useSettings } from '../settings/SettingsContext';

export const CalendarScreen: FC = () => {
  const { language, translations } = useSettings();
  const today = useToday();
  // Undefined means today, so the screen follows the date when the app stays open overnight.
  const [chosenDate, setChosenDate] = useState<LocalDate>();
  const selectedDate = chosenDate ?? today;
  const [chosenMonth, setChosenMonth] = useState<CalendarMonth>();
  const dateLabel = formatLongDate(selectedDate, language);
  const workoutDates = useDatabaseQuery(getWorkoutDates) ?? [];

  return (
    <Screen title={translations.calendar}>
      <MonthCalendar
        month={chosenMonth ?? getCalendarMonth(selectedDate)}
        markedDates={workoutDates}
        markerLabel={translations.workoutLogged}
        selectedDate={selectedDate}
        today={today}
        onMonthChange={setChosenMonth}
        onDateSelect={(date) => {
          setChosenDate(date === today ? undefined : date);
          setChosenMonth(undefined);
        }}
      />
      <AppText size="heading" bold>
        {dateLabel}
      </AppText>
      <WorkoutDay workoutDate={selectedDate} dateLabel={dateLabel} setsFirst />
    </Screen>
  );
};
