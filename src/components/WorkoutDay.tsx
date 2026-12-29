import type { FC } from 'react';

import { getWorkoutSets } from '../database/workoutSetRepository';
import type { LocalDate } from '../domain/localDate';
import { groupSetsByExercise } from '../domain/workoutSet';
import { useDatabaseQuery } from '../hooks/useDatabaseQuery';
import { useSettings } from '../settings/SettingsContext';
import { AddSetForm } from './AddSetForm';
import { AppText } from './AppText';
import { ExerciseSetsList } from './ExerciseSetsList';

type WorkoutDayProps = { workoutDate: LocalDate; dateLabel: string; setsFirst?: boolean };

export const WorkoutDay: FC<WorkoutDayProps> = ({ workoutDate, dateLabel, setsFirst = false }) => {
  const { translations, weightUnit } = useSettings();
  const workoutSets = useDatabaseQuery(getWorkoutSets, workoutDate);

  // The key clears the form on a unit change: a typed weight only makes sense in its own unit.
  const addSetForm = (
    <AddSetForm
      key={weightUnit}
      workoutDate={workoutDate}
      dateLabel={dateLabel}
      loggedSets={workoutSets ?? []}
      keepsDraft={!setsFirst}
    />
  );

  return (
    <>
      {!setsFirst && addSetForm}
      {workoutSets?.length === 0 && (
        <AppText color="mutedText">{translations.noSetsLogged}</AppText>
      )}
      {groupSetsByExercise(workoutSets ?? []).map((exerciseSets) => (
        <ExerciseSetsList key={exerciseSets.exerciseId} exerciseSets={exerciseSets} />
      ))}
      {setsFirst && addSetForm}
    </>
  );
};
