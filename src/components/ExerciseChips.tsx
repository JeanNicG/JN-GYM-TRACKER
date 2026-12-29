import type { FC } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import type { Exercise } from '../domain/workoutSet';
import { SPACING } from '../theme/layout';
import { OptionChip } from './OptionChip';

type ExerciseChipsProps = {
  exercises: Exercise[];
  selectedExerciseId: number | undefined;
  onSelect: (exercise: Exercise) => void;
};

export const ExerciseChips: FC<ExerciseChipsProps> = ({
  exercises,
  selectedExerciseId,
  onSelect,
}) => {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.chips}
    >
      {exercises.map((exercise) => (
        <OptionChip
          key={exercise.id}
          label={exercise.name}
          isSelected={exercise.id === selectedExerciseId}
          onPress={() => onSelect(exercise)}
        />
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  chips: { gap: SPACING.lg },
});
