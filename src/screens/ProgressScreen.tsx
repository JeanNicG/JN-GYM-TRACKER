import { useState, type FC } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '../components/AppText';
import { BodyWeightProgress } from '../components/BodyWeightProgress';
import { ExerciseChips } from '../components/ExerciseChips';
import { ExerciseProgress } from '../components/ExerciseProgress';
import { OptionChip } from '../components/OptionChip';
import { Screen } from '../components/Screen';
import { getTrainedExercises } from '../database/exerciseRepository';
import { useDatabaseQuery } from '../hooks/useDatabaseQuery';
import { useSettings } from '../settings/SettingsContext';
import { SPACING } from '../theme/layout';

type ProgressScreenProps = { isVisible: boolean };

export const ProgressScreen: FC<ProgressScreenProps> = ({ isVisible }) => {
  const { translations, weightUnit } = useSettings();
  const exercises = useDatabaseQuery(getTrainedExercises);
  const [showsBodyWeight, setShowsBodyWeight] = useState(false);
  const [chosenExerciseId, setChosenExerciseId] = useState<number>();
  // The chosen exercise disappears from the list when its last set is deleted.
  const selectedExerciseId = (exercises?.find(({ id }) => id === chosenExerciseId) ?? exercises?.[0])
    ?.id;

  return (
    <Screen title={translations.progress}>
      <View style={styles.views}>
        <OptionChip
          label={translations.exercises}
          isSelected={!showsBodyWeight}
          onPress={() => setShowsBodyWeight(false)}
        />
        <OptionChip
          label={translations.bodyWeight}
          isSelected={showsBodyWeight}
          onPress={() => setShowsBodyWeight(true)}
        />
      </View>
      {showsBodyWeight ? (
        // The key clears the typed weight, which only makes sense in its own unit.
        <BodyWeightProgress key={weightUnit} isVisible={isVisible} />
      ) : (
        <>
          {exercises?.length === 0 && (
            <AppText color="mutedText">{translations.noProgress}</AppText>
          )}
          <ExerciseChips
            exercises={exercises ?? []}
            selectedExerciseId={selectedExerciseId}
            onSelect={({ id }) => setChosenExerciseId(id)}
          />
          {selectedExerciseId !== undefined && <ExerciseProgress exerciseId={selectedExerciseId} />}
        </>
      )}
    </Screen>
  );
};

const styles = StyleSheet.create({
  views: { flexDirection: 'row', flexWrap: 'wrap', columnGap: SPACING.xl },
});
