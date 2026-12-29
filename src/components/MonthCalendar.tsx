import type { FC } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  getMonthWeeks,
  parseLocalDate,
  shiftMonth,
  type CalendarMonth,
  type LocalDate,
} from '../domain/localDate';
import { formatLongDate, formatMonth, getWeekdayInitials } from '../i18n/formatters';
import { useSettings } from '../settings/SettingsContext';
import { CORNER_RADIUS, MIN_TOUCH_SIZE, PRESSED_STYLE, SPACING } from '../theme/layout';
import { AppText } from './AppText';
import { IconButton } from './IconButton';
import { Section } from './Section';

type MonthCalendarProps = {
  month: CalendarMonth;
  markedDates: LocalDate[];
  markerLabel: string;
  selectedDate: LocalDate;
  today: LocalDate;
  onMonthChange: (month: CalendarMonth) => void;
  onDateSelect: (date: LocalDate) => void;
};

export const MonthCalendar: FC<MonthCalendarProps> = ({
  month,
  markedDates,
  markerLabel,
  selectedDate,
  today,
  onMonthChange,
  onDateSelect,
}) => {
  const { language, translations } = useSettings();
  const markedDateSet = new Set(markedDates);

  return (
    <Section>
      <View style={styles.row}>
        <IconButton
          icon="previous"
          label={translations.previousMonth}
          onPress={() => onMonthChange(shiftMonth(month, -1))}
        />
        <AppText size="heading" bold style={styles.monthName}>
          {formatMonth(month, language)}
        </AppText>
        <IconButton
          icon="next"
          label={translations.nextMonth}
          onPress={() => onMonthChange(shiftMonth(month, 1))}
        />
      </View>
      <View style={styles.week}>
        {getWeekdayInitials(language).map((initial, weekdayIndex) => (
          <AppText key={weekdayIndex} size="small" color="mutedText" style={styles.weekday}>
            {initial}
          </AppText>
        ))}
      </View>
      {getMonthWeeks(month).map((week, weekIndex) => (
        <View key={weekIndex} style={styles.week}>
          {week.map((date, weekdayIndex) =>
            date === null ? (
              <View key={weekdayIndex} style={styles.day} />
            ) : (
              <CalendarDay
                key={weekdayIndex}
                date={date}
                markerLabel={markedDateSet.has(date) ? markerLabel : undefined}
                isSelected={date === selectedDate}
                isToday={date === today}
                // A future day that already has an entry stays reachable, to correct it.
                disabled={date > today && !markedDateSet.has(date)}
                onPress={() => onDateSelect(date)}
              />
            ),
          )}
        </View>
      ))}
    </Section>
  );
};

type CalendarDayProps = {
  date: LocalDate;
  markerLabel: string | undefined;
  isSelected: boolean;
  isToday: boolean;
  disabled: boolean;
  onPress: () => void;
};

const CalendarDay: FC<CalendarDayProps> = ({
  date,
  markerLabel,
  isSelected,
  isToday,
  disabled,
  onPress,
}) => {
  const { language, theme, translations } = useSettings();
  const spokenLabel = [isToday && translations.today, formatLongDate(date, language), markerLabel]
    .filter(Boolean)
    .join(', ');
  const markerColor = isSelected ? theme.onAccent : theme.accent;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spokenLabel}
      accessibilityState={{ selected: isSelected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.day,
        isSelected && { backgroundColor: theme.accent },
        pressed && PRESSED_STYLE,
        disabled && styles.disabledDay,
      ]}
    >
      <AppText
        color={isSelected ? 'onAccent' : 'text'}
        bold={markerLabel !== undefined}
        style={isToday && styles.today}
      >
        {parseLocalDate(date).getDate()}
      </AppText>
      <View style={[styles.marker, markerLabel !== undefined && { backgroundColor: markerColor }]} />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  // Wider than the text column, so a day is 48dp wide on a 360dp phone.
  week: { flexDirection: 'row', marginHorizontal: -SPACING.sm },
  monthName: { flex: 1, textAlign: 'center' },
  weekday: { flex: 1, textAlign: 'center' },
  day: {
    flex: 1,
    minHeight: MIN_TOUCH_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
    borderRadius: CORNER_RADIUS,
  },
  today: { textDecorationLine: 'underline' },
  disabledDay: { opacity: 0.4 },
  marker: { width: 4, height: 10 },
});
