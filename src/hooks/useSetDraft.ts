import { useRef, useState, type RefObject } from 'react';

import type { LocalDate } from '../domain/localDate';
import { EMPTY_DRAFT, type SetDraft } from '../domain/setFormInput';
import type { WeightUnit } from '../domain/weightUnit';
import { loadDraft, saveDraft } from '../settings/draftStorage';

type SetDraftOptions = { workoutDate: LocalDate; defaultUnit: WeightUnit; keepsDraft: boolean };

type SetDraftState = {
  draft: SetDraft;
  /** What was typed while a query was running is only visible here. */
  latestDraftRef: Readonly<RefObject<SetDraft>>;
  updateDraft: (change: Partial<SetDraft>) => void;
};

export const useSetDraft = ({
  workoutDate,
  defaultUnit,
  keepsDraft,
}: SetDraftOptions): SetDraftState => {
  const [draft, setDraft] = useState(() =>
    keepsDraft ? loadDraft(workoutDate, defaultUnit) : EMPTY_DRAFT,
  );
  const latestDraftRef = useRef(draft);

  const updateDraft = (change: Partial<SetDraft>) => {
    latestDraftRef.current = { ...latestDraftRef.current, ...change };
    setDraft(latestDraftRef.current);
    if (keepsDraft) {
      saveDraft({ workoutDate, weightUnit: defaultUnit, draft: latestDraftRef.current });
    }
  };

  return { draft, latestDraftRef, updateDraft };
};
