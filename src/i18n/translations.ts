import type { SetFormInput } from '../domain/setFormInput';
import en from './en.json';
import fr from './fr.json';

export const LANGUAGES = ['en', 'fr'] as const;
export type Language = (typeof LANGUAGES)[number];
export type Translations = typeof en;

// The type makes a key missing from fr.json fail the typecheck.
export const TRANSLATIONS: Record<Language, Translations> = { en, fr };

export const INVALID_FIELD_MESSAGES = {
  exerciseName: 'invalidExerciseName',
  weight: 'invalidWeight',
  reps: 'invalidReps',
  rir: 'invalidRir',
} as const satisfies Record<keyof SetFormInput, keyof Translations>;
