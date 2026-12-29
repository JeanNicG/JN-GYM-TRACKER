/** A calendar day in the user's time zone, formatted as YYYY-MM-DD. */
export type LocalDate = string;

export type CalendarMonth = { year: number; monthIndex: number };

const DAYS_PER_WEEK = 7;

export const toLocalDate = (date: Date): LocalDate => {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// `new Date('YYYY-MM-DD')` would parse as UTC and shift the day in western time zones.
export const parseLocalDate = (localDate: LocalDate): Date => {
  const [year, month, day] = localDate.split('-').map(Number);
  return new Date(year, month - 1, day);
};

export const getCalendarMonth = (localDate: LocalDate): CalendarMonth => {
  const date = parseLocalDate(localDate);
  return { year: date.getFullYear(), monthIndex: date.getMonth() };
};

export const shiftMonth = ({ year, monthIndex }: CalendarMonth, offset: number): CalendarMonth => {
  const shifted = new Date(year, monthIndex + offset, 1);
  return { year: shifted.getFullYear(), monthIndex: shifted.getMonth() };
};

export const getMonthWeeks = ({ year, monthIndex }: CalendarMonth): (LocalDate | null)[][] => {
  // getDay() counts from Sunday, but the calendar weeks start on Monday.
  const leadingEmptyDays = (new Date(year, monthIndex, 1).getDay() + 6) % DAYS_PER_WEEK;
  const dayCount = new Date(year, monthIndex + 1, 0).getDate();
  const weekCount = Math.ceil((leadingEmptyDays + dayCount) / DAYS_PER_WEEK);

  return Array.from({ length: weekCount }, (_, weekIndex) =>
    Array.from({ length: DAYS_PER_WEEK }, (_, weekdayIndex) => {
      const day = weekIndex * DAYS_PER_WEEK + weekdayIndex - leadingEmptyDays + 1;
      const isInMonth = day >= 1 && day <= dayCount;
      return isInMonth ? toLocalDate(new Date(year, monthIndex, day)) : null;
    }),
  );
};
