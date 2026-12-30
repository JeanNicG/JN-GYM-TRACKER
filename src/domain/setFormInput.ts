import type { Language } from '../i18n/translations';
import { fromKilograms, toKilograms, type WeightUnit } from './weightUnit.ts';
import type { Exercise, SetPerformance } from './workoutSet';

export type SetFormInput = { exerciseName: string; weight: string; reps: string; rir: string };

export type SetDraft = SetFormInput & {
  /** Finds the exercise again after it was renamed. */
  exerciseId?: number;
  programId?: number;
  /** Undefined means the default unit from the settings. */
  weightUnit?: WeightUnit;
  /** The weight the scale is fitted to. It only follows the form once typing is over. */
  settledWeight: string;
  /** The numbers last filled in or saved: replacing those loses nothing. */
  filledWeight: string;
  filledReps: string;
};

export const EMPTY_NUMBERS = {
  weight: '',
  reps: '',
  rir: '',
  settledWeight: '',
  filledWeight: '',
  filledReps: '',
};

export const EMPTY_DRAFT: SetDraft = { exerciseName: '', ...EMPTY_NUMBERS };

/** Ids mean something else once the data was replaced. The exercise is found again by its name. */
export const forgetIds = (draft: SetDraft): SetDraft => ({
  ...draft,
  exerciseId: undefined,
  programId: undefined,
});

export const hasUnsavedNumbers = (draft: SetDraft): boolean =>
  draft.rir !== '' ||
  (draft.weight !== '' && draft.weight !== draft.filledWeight) ||
  (draft.reps !== '' && draft.reps !== draft.filledReps);

type ExerciseChange = {
  name: string;
  /** The known exercise with that name. */
  exercise: Exercise | undefined;
  selectedExercise: Exercise | undefined;
  isPicked: boolean;
};

export const changeExercise = (
  draft: SetDraft,
  { name, exercise, selectedExercise, isPicked }: ExerciseChange,
): { change: Partial<SetDraft>; needsLastSet: boolean } => {
  // Typing "Squat jump" passes through "Squat", so only picking an exercise may drop typed numbers.
  const keepsNumbers = hasUnsavedNumbers(draft) && !(isPicked && selectedExercise);
  // Numbers filled in for one exercise mean nothing for the next.
  const dropsNumbers = !keepsNumbers && exercise?.id !== selectedExercise?.id;
  return {
    change: {
      ...(dropsNumbers ? EMPTY_NUMBERS : {}),
      exerciseName: name,
      exerciseId: exercise?.id,
    },
    needsLastSet: dropsNumbers && exercise !== undefined,
  };
};

export type ParsedSetForm = SetPerformance & { exerciseName: string };

// French keyboards type a decimal comma.
const DECIMAL_PATTERN = /^(\d+([.,]\d*)?|[.,]\d+)$/;
const INTEGER_PATTERN = /^\d+$/;

export const parseWeight = (input: string, unit: WeightUnit): number | null => {
  const weight = input.trim();
  return DECIMAL_PATTERN.test(weight) ? toKilograms(Number(weight.replace(',', '.')), unit) : null;
};

export const findInvalidField = (
  input: SetFormInput,
  unit: WeightUnit,
): keyof SetFormInput | undefined => {
  const reps = input.reps.trim();
  const rir = input.rir.trim();

  if (input.exerciseName.trim() === '') {
    return 'exerciseName';
  }
  if (parseWeight(input.weight, unit) === null) {
    return 'weight';
  }
  if (!INTEGER_PATTERN.test(reps) || Number(reps) === 0) {
    return 'reps';
  }
  return rir !== '' && !INTEGER_PATTERN.test(rir) ? 'rir' : undefined;
};

export const parseSetForm = (input: SetFormInput, unit: WeightUnit): ParsedSetForm | null => {
  const weightKg = parseWeight(input.weight, unit);
  if (weightKg === null || findInvalidField(input, unit)) {
    return null;
  }
  const rir = input.rir.trim();
  return {
    exerciseName: input.exerciseName.trim(),
    weightKg,
    reps: Number(input.reps),
    rir: rir === '' ? null : Number(rir),
  };
};

const formatInputNumber = (value: number, language: Language): string =>
  value.toLocaleString(language, { maximumFractionDigits: 2, useGrouping: false });

/** Uses the fewest decimals that convert back to the same input, so 102.5 lb survives a detour through kilograms. */
export const convertWeightInput = (
  input: string,
  from: WeightUnit,
  to: WeightUnit,
  language: Language,
): string => {
  const weightKg = parseWeight(input, from);
  if (weightKg === null) {
    return input;
  }
  const toInput = (kilograms: number, unit: WeightUnit) =>
    formatInputNumber(fromKilograms(kilograms, unit), language);
  const converted = fromKilograms(weightKg, to);
  const shortest = [0, 1]
    .map((decimals) => Number(converted.toFixed(decimals)))
    .find((weight) => toInput(toKilograms(weight, to), from) === toInput(weightKg, from));
  return formatInputNumber(shortest ?? converted, language);
};

export const stepInput = (
  input: string,
  step: number,
  minimum: number,
  language: Language,
): string =>
  formatInputNumber(Math.max(minimum, (parseWeight(input, 'kg') ?? 0) + step), language);

/** RIR is left out because it describes how one particular set felt. */
export const toFormInput = (
  { weightKg, reps }: SetPerformance,
  unit: WeightUnit,
  language: Language,
): Pick<SetFormInput, 'weight' | 'reps'> => ({
  weight: formatInputNumber(fromKilograms(weightKg, unit), language),
  reps: String(reps),
});
