import Storage from 'expo-sqlite/kv-store';

import type { LocalDate } from '../domain/localDate';
import { EMPTY_DRAFT, forgetIds, type SetDraft } from '../domain/setFormInput';
import type { WeightUnit } from '../domain/weightUnit';

const DRAFT_KEY = 'workoutDraft';

type StoredDraft = { workoutDate: LocalDate; weightUnit: WeightUnit; draft: SetDraft };

/** The draft survives the system closing the app, but not the day: a new workout starts empty. */
export const loadDraft = (workoutDate: LocalDate, weightUnit: WeightUnit): SetDraft => {
  const storedText = Storage.getItemSync(DRAFT_KEY);
  if (storedText === null) {
    return EMPTY_DRAFT;
  }
  const stored = JSON.parse(storedText) as StoredDraft;
  return stored.workoutDate === workoutDate && stored.weightUnit === weightUnit
    ? { ...EMPTY_DRAFT, ...stored.draft }
    : EMPTY_DRAFT;
};

export const saveDraft = (stored: StoredDraft): void => {
  Storage.setItemSync(DRAFT_KEY, JSON.stringify(stored));
};

export const forgetDraftIds = (): void => {
  const storedText = Storage.getItemSync(DRAFT_KEY);
  if (storedText !== null) {
    const stored = JSON.parse(storedText) as StoredDraft;
    saveDraft({ ...stored, draft: forgetIds(stored.draft) });
  }
};
