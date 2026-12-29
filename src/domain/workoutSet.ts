import type { LocalDate } from './localDate';

export type Exercise = { id: number; name: string };

export type SetPerformance = {
  weightKg: number;
  reps: number;
  /** Reps in reserve. Null when the user did not record it. */
  rir: number | null;
};

export type WorkoutSet = SetPerformance & { id: number; exerciseId: number; exerciseName: string };

export type DatedSetPerformance = SetPerformance & { workoutDate: LocalDate };

export type ExerciseSets = { exerciseId: number; exerciseName: string; sets: WorkoutSet[] };

// SQLite's NOCASE only ignores case for ASCII letters, so "Élévation" and "élévation" are matched here.
export const findExerciseByName = (exercises: Exercise[], name: string): Exercise | undefined => {
  const searchedName = name.trim().toLowerCase();
  return exercises.find((exercise) => exercise.name.toLowerCase() === searchedName);
};

export const searchExercises = (exercises: Exercise[], search: string): Exercise[] => {
  const searchedText = search.trim().toLowerCase();
  return exercises.filter((exercise) => exercise.name.toLowerCase().includes(searchedText));
};

/** The history has to be in chronological order. */
export const getPreviousSession = (
  history: DatedSetPerformance[],
  workoutDate: LocalDate,
): DatedSetPerformance[] => {
  const previousDate = history.findLast((set) => set.workoutDate < workoutDate)?.workoutDate;
  return history.filter((set) => set.workoutDate === previousDate);
};

export const groupSetsByExercise = (workoutSets: WorkoutSet[]): ExerciseSets[] => {
  const groups = new Map<number, ExerciseSets>();
  for (const workoutSet of workoutSets) {
    const { exerciseId, exerciseName } = workoutSet;
    const group = groups.get(exerciseId) ?? { exerciseId, exerciseName, sets: [] };
    group.sets.push(workoutSet);
    groups.set(exerciseId, group);
  }
  return [...groups.values()];
};
