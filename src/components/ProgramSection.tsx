import { useSQLiteContext } from 'expo-sqlite';
import { useState, type FC } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import {
  addProgramExercise,
  deleteProgram,
  getProgramExerciseIds,
  renameProgram,
  setProgramExercises,
} from '../database/programRepository';
import type { Program } from '../domain/program';
import { findExerciseByName, searchExercises, type Exercise } from '../domain/workoutSet';
import { useSave } from '../hooks/useSave';
import { useSettings } from '../settings/SettingsContext';
import { ICON_ROW_STYLE } from '../theme/layout';
import { AppText } from './AppText';
import { DeleteButton } from './DeleteButton';
import { EditableName } from './EditableName';
import { ExerciseChips } from './ExerciseChips';
import { IconButton } from './IconButton';
import { LabeledInput } from './LabeledInput';
import { ListRow } from './ListRow';
import { OptionChip } from './OptionChip';
import { PrimaryButton } from './PrimaryButton';
import { Section } from './Section';

type ProgramSectionProps = { program: Program; exercises: Exercise[] };

export const ProgramSection: FC<ProgramSectionProps> = ({ program, exercises }) => {
  const database = useSQLiteContext();
  const { translations } = useSettings();
  const save = useSave();
  const [exerciseName, setExerciseName] = useState('');
  const [isAddingExercise, setIsAddingExercise] = useState(program.exercises.length === 0);
  const [removal, setRemoval] = useState<{ name: string; previousIds: number[] }>();
  const exerciseIds = program.exercises.map(({ id }) => id);

  const trimmedName = exerciseName.trim();
  const availableExercises = searchExercises(exercises, exerciseName).filter(
    ({ id }) => !exerciseIds.includes(id),
  );

  const saveChange = async (change: () => Promise<boolean | void>) => {
    const isSaved = await save(change);
    if (isSaved) {
      // An older removal could no longer be undone without losing this change.
      setRemoval(undefined);
    }
    return isSaved;
  };

  const addExercise = async (name: string) => {
    if (await saveChange(() => addProgramExercise(database, program.id, name))) {
      setExerciseName('');
    }
  };

  // Starts from the stored list, because the one on screen is out of date right after a change.
  const removeExercise = async ({ id, name }: Exercise) => {
    let previousIds: number[] = [];
    const isRemoved = await saveChange(async () => {
      previousIds = await getProgramExerciseIds(database, program.id);
      if (!previousIds.includes(id)) {
        return false;
      }
      await setProgramExercises(
        database,
        program.id,
        previousIds.filter((exerciseId) => exerciseId !== id),
      );
    });
    if (isRemoved) {
      setRemoval({ name, previousIds });
    }
  };

  const moveUp = (exerciseId: number) =>
    saveChange(async () => {
      const ids = await getProgramExerciseIds(database, program.id);
      const index = ids.indexOf(exerciseId);
      if (index < 1) {
        return false;
      }
      [ids[index - 1], ids[index]] = [ids[index], ids[index - 1]];
      await setProgramExercises(database, program.id, ids);
    });

  const confirmDeletion = () => {
    Alert.alert(translations.deleteProgramTitle, program.name, [
      { text: translations.cancel, style: 'cancel' },
      {
        text: translations.delete,
        style: 'destructive',
        onPress: () => void saveChange(() => deleteProgram(database, program.id)),
      },
    ]);
  };

  return (
    <Section>
      <View>
        <EditableName
          name={program.name}
          onRename={(name) => renameProgram(database, program.id, name)}
        >
          <DeleteButton itemLabel={program.name} onPress={confirmDeletion} />
        </EditableName>
        {program.exercises.map((exercise, index) => {
          const itemLabel = `${program.name}, ${exercise.name}`;
          return (
            <ListRow key={exercise.id}>
              <AppText style={styles.name}>{exercise.name}</AppText>
              <View style={ICON_ROW_STYLE}>
                {index > 0 && (
                  <IconButton
                    isMuted
                    icon="moveUp"
                    label={`${translations.moveUp}${translations.labelSeparator}${itemLabel}`}
                    onPress={() => void moveUp(exercise.id)}
                  />
                )}
                <DeleteButton itemLabel={itemLabel} onPress={() => void removeExercise(exercise)} />
              </View>
            </ListRow>
          );
        })}
        {removal && (
          <ListRow>
            <AppText color="mutedText" accessibilityLiveRegion="polite" style={styles.name}>
              {`${translations.removed}${translations.labelSeparator}${removal.name}`}
            </AppText>
            <OptionChip
              label={translations.undo}
              isSelected={false}
              onPress={() =>
                void saveChange(() =>
                  setProgramExercises(database, program.id, removal.previousIds),
                )
              }
            />
          </ListRow>
        )}
      </View>
      {isAddingExercise && (
        <>
          <LabeledInput
            label={translations.exercise}
            placeholder={translations.exercisePlaceholder}
            value={exerciseName}
            onChangeText={setExerciseName}
          />
          {availableExercises.length > 0 && (
            <ExerciseChips
              exercises={availableExercises}
              selectedExerciseId={undefined}
              onSelect={({ name }) => void addExercise(name)}
            />
          )}
        </>
      )}
      <PrimaryButton
        isQuiet
        label={translations.addExercise}
        disabled={isAddingExercise && trimmedName === ''}
        onPress={() => (isAddingExercise ? void addExercise(findExerciseByName(exercises, trimmedName)?.name ?? trimmedName) : setIsAddingExercise(true))}
      />
      {isAddingExercise && (
        <PrimaryButton isQuiet label={translations.done} onPress={() => setIsAddingExercise(false)} />
      )}
    </Section>
  );
};

const styles = StyleSheet.create({
  name: { flex: 1 },
});
