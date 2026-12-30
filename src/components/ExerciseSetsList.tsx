import { useSQLiteContext } from 'expo-sqlite';
import { useState, type FC } from 'react';
import { StyleSheet, View } from 'react-native';

import { renameExercise } from '../database/exerciseRepository';
import { deleteWorkoutSet } from '../database/workoutSetRepository';
import type { ExerciseSets, WorkoutSet } from '../domain/workoutSet';
import { useConfirmDeletion } from '../hooks/useConfirmDeletion';
import { useSave } from '../hooks/useSave';
import { formatSetPerformance } from '../i18n/formatters';
import { useSettings } from '../settings/SettingsContext';
import { ICON_ROW_STYLE } from '../theme/layout';
import { AppText } from './AppText';
import { DeleteButton } from './DeleteButton';
import { EditableName } from './EditableName';
import { IconButton } from './IconButton';
import { ListRow } from './ListRow';
import { Section } from './Section';
import { SetEditor } from './SetEditor';
import { SetPerformanceText } from './SetPerformanceText';

type ExerciseSetsListProps = { exerciseSets: ExerciseSets };

export const ExerciseSetsList: FC<ExerciseSetsListProps> = ({ exerciseSets }) => {
  const database = useSQLiteContext();
  const { language, translations, weightUnit } = useSettings();
  const save = useSave();
  const confirmDeletion = useConfirmDeletion();
  const [editedSetId, setEditedSetId] = useState<number>();

  const requestDeletion = (workoutSet: WorkoutSet) => {
    confirmDeletion({
      title: translations.deleteSetTitle,
      itemLabel: `${workoutSet.exerciseName}${translations.labelSeparator}${formatSetPerformance(workoutSet, weightUnit, language)}`,
      onConfirm: () => void save(() => deleteWorkoutSet(database, workoutSet.id)),
    });
  };

  return (
    <Section>
      <View>
        <EditableName
          name={exerciseSets.exerciseName}
          onRename={(name) => renameExercise(database, exerciseSets.exerciseId, name)}
        />
        {exerciseSets.sets.map((workoutSet, index) => {
          const setLabel = `${translations.set} ${index + 1}`;
          const itemLabel = `${exerciseSets.exerciseName}, ${setLabel}`;
          if (workoutSet.id === editedSetId) {
            return (
              // The unit is in the key because a typed weight only makes sense in its own unit.
              <SetEditor
                key={`${workoutSet.id} ${weightUnit}`}
                workoutSet={workoutSet}
                onClose={() => setEditedSetId(undefined)}
              />
            );
          }
          return (
            <ListRow key={workoutSet.id}>
              <AppText size="small" color="mutedText">
                {setLabel}
              </AppText>
              <SetPerformanceText performance={workoutSet} style={styles.performance} />
              <View style={ICON_ROW_STYLE}>
                <IconButton
                  isMuted
                  icon="edit"
                  label={`${translations.edit}${translations.labelSeparator}${itemLabel}`}
                  onPress={() => setEditedSetId(workoutSet.id)}
                />
                <DeleteButton itemLabel={itemLabel} onPress={() => requestDeletion(workoutSet)} />
              </View>
            </ListRow>
          );
        })}
      </View>
    </Section>
  );
};

const styles = StyleSheet.create({
  performance: { flex: 1 },
});
