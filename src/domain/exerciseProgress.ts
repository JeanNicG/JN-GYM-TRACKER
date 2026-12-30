import type { LocalDate } from './localDate';
import type { DatedSetPerformance, SetPerformance } from './workoutSet';

export type SessionProgress = {
  workoutDate: LocalDate;
  bestSet: SetPerformance;
  estimatedOneRepMaxKg: number;
};

const EPLEY_REPS_DIVISOR = 30;

/** Epley formula, counting reps in reserve as reps the lifter could have done. */
export const estimateOneRepMaxKg = ({ weightKg, reps, rir }: SetPerformance): number => {
  const repsToFailure = reps + (rir ?? 0);
  return repsToFailure === 1 ? weightKg : weightKg * (1 + repsToFailure / EPLEY_REPS_DIVISOR);
};

// Bodyweight sets are always estimated at 0, so reps break the tie.
const isBetterSession = (candidate: SessionProgress, current: SessionProgress): boolean =>
  candidate.estimatedOneRepMaxKg === current.estimatedOneRepMaxKg
    ? candidate.bestSet.reps > current.bestSet.reps
    : candidate.estimatedOneRepMaxKg > current.estimatedOneRepMaxKg;

export const summarizeSessions = (sets: DatedSetPerformance[]): SessionProgress[] => {
  const sessions = new Map<LocalDate, SessionProgress>();
  for (const { workoutDate, ...bestSet } of sets) {
    const session = { workoutDate, bestSet, estimatedOneRepMaxKg: estimateOneRepMaxKg(bestSet) };
    const currentBest = sessions.get(workoutDate);
    if (!currentBest || isBetterSession(session, currentBest)) {
      sessions.set(workoutDate, session);
    }
  }
  return [...sessions.values()];
};
