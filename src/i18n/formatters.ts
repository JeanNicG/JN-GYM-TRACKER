import { parseLocalDate, type CalendarMonth, type LocalDate } from '../domain/localDate';
import { fromKilograms, getOtherUnit, type WeightUnit } from '../domain/weightUnit';
import type { SetPerformance } from '../domain/workoutSet';
import type { Language } from './translations';

// January 1st, 2024 was a Monday.
const MONDAY_TO_SUNDAY = Array.from({ length: 7 }, (_, index) => new Date(2024, 0, 1 + index));

export const formatLongDate = (localDate: LocalDate, language: Language): string => {
  const date = parseLocalDate(localDate);
  const isCurrentYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString(language, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: isCurrentYear ? undefined : 'numeric',
  });
};

export const formatShortDate = (localDate: LocalDate, language: Language): string =>
  parseLocalDate(localDate).toLocaleDateString(language, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

export const formatMonth = ({ year, monthIndex }: CalendarMonth, language: Language): string =>
  new Date(year, monthIndex, 1).toLocaleDateString(language, { month: 'long', year: 'numeric' });

export const getWeekdayInitials = (language: Language): string[] =>
  MONDAY_TO_SUNDAY.map((date) => date.toLocaleDateString(language, { weekday: 'narrow' }));

export const formatWeightValue = (
  weightKg: number,
  unit: WeightUnit,
  language: Language,
  maximumFractionDigits = 2,
): string => fromKilograms(weightKg, unit).toLocaleString(language, { maximumFractionDigits });

export const formatWeight = (
  weightKg: number,
  unit: WeightUnit,
  language: Language,
  maximumFractionDigits?: number,
): string => `${formatWeightValue(weightKg, unit, language, maximumFractionDigits)} ${unit}`;

/** For reference next to the weight in the usual unit, so one decimal is enough. */
export const formatInOtherUnit = (weightKg: number, unit: WeightUnit, language: Language): string =>
  formatWeight(weightKg, getOtherUnit(unit), language, 1);

export const formatSetPerformance = (
  { weightKg, reps, rir }: SetPerformance,
  unit: WeightUnit,
  language: Language,
): string => {
  const weightAndReps = `${formatWeight(weightKg, unit, language)} × ${reps}`;
  return rir === null ? weightAndReps : `${weightAndReps} · RIR ${rir}`;
};

/** Sets in a row at the same weight share it: "60 kg × 12 · 100 kg × 8, 8, 7". */
export const formatSession = (
  sets: SetPerformance[],
  unit: WeightUnit,
  language: Language,
): string => {
  const groups: { weightKg: number; reps: number[] }[] = [];
  for (const { weightKg, reps } of sets) {
    const lastGroup = groups.at(-1);
    if (lastGroup?.weightKg === weightKg) {
      lastGroup.reps.push(reps);
    } else {
      groups.push({ weightKg, reps: [reps] });
    }
  }
  return groups
    .map(({ weightKg, reps }) => `${formatWeight(weightKg, unit, language)} × ${reps.join(', ')}`)
    .join(' · ');
};
