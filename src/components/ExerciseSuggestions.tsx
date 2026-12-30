import type { FC } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Program } from '../domain/program';
import type { Exercise } from '../domain/workoutSet';
import { SPACING } from '../theme/layout';
import { ExerciseChips } from './ExerciseChips';
import { OptionChip } from './OptionChip';

type ExerciseSuggestionsProps = {
  programs: Program[];
  selectedProgramId: number | undefined;
  exercises: Exercise[];
  selectedExerciseId: number | undefined;
  onProgramChange: (programId: number | undefined) => void;
  onExerciseSelect: (exercise: Exercise) => void;
};

export const ExerciseSuggestions: FC<ExerciseSuggestionsProps> = ({
  programs,
  selectedProgramId,
  exercises,
  selectedExerciseId,
  onProgramChange,
  onExerciseSelect,
}) => {
  if (programs.length === 0 && exercises.length === 0) {
    return null;
  }
  return (
    <View>
      {programs.length > 0 && (
        <View style={styles.programs}>
          {programs.map(({ id, name }) => {
            const isSelected = id === selectedProgramId;
            return (
              <OptionChip
                key={id}
                label={name}
                isSelected={isSelected}
                onPress={() => onProgramChange(isSelected ? undefined : id)}
              />
            );
          })}
        </View>
      )}
      {exercises.length > 0 && (
        <ExerciseChips
          exercises={exercises}
          selectedExerciseId={selectedExerciseId}
          onSelect={onExerciseSelect}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  programs: { flexDirection: 'row', flexWrap: 'wrap', columnGap: SPACING.lg },
});
