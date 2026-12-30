import { useSQLiteContext } from 'expo-sqlite';
import { useState, type FC } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  addProgramExercise,
  deleteProgram,
  getProgramExerciseIds,
  renameProgram,
  setProgramExercises,
} from '../database/programRepository';
import type { Program } from '../domain/program';
import { findExerciseByName, searchExercises, type Exercise } from '../domain/workoutSet';
import { useConfirmDeletion } from '../hooks/useConfirmDeletion';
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
  const confirmDeletion = useConfirmDeletion();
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

  const pressAddExercise = () => {
    if (!isAddingExercise) {
      setIsAddingExercise(true);
      return;
    }
    const knownExercise = findExerciseByName(exercises, trimmedName);
    void addExercise(knownExercise?.name ?? trimmedName);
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

  const requestDeletion = () =>
    confirmDeletion({
      title: translations.deleteProgramTitle,
      itemLabel: program.name,
      onConfirm: () => void saveChange(() => deleteProgram(database, program.id)),
    });

  const undoRemoval = (previousIds: number[]) =>
    saveChange(() => setProgramExercises(database, program.id, previousIds));

  return (
    <Section>
      <View>
        <EditableName
          name={program.name}
          onRename={(name) => renameProgram(database, program.id, name)}
        >
          <DeleteButton itemLabel={program.name} onPress={requestDeletion} />
        </EditableName>
        {program.exercises.map((exercise, index) => (
          <ProgramExerciseRow
            key={exercise.id}
            programName={program.name}
            exerciseName={exercise.name}
            canMoveUp={index > 0}
            onMoveUp={() => void moveUp(exercise.id)}
            onRemove={() => void removeExercise(exercise)}
          />
        ))}
        {removal && (
          <ListRow>
            <AppText color="mutedText" accessibilityLiveRegion="polite" style={styles.name}>
              {`${translations.removed}${translations.labelSeparator}${removal.name}`}
            </AppText>
            <OptionChip
              label={translations.undo}
              isSelected={false}
              onPress={() => void undoRemoval(removal.previousIds)}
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
        onPress={pressAddExercise}
      />
      {isAddingExercise && (
        <PrimaryButton isQuiet label={translations.done} onPress={() => setIsAddingExercise(false)} />
      )}
    </Section>
  );
};

type ProgramExerciseRowProps = {
  programName: string;
  exerciseName: string;
  canMoveUp: boolean;
  onMoveUp: () => void;
  onRemove: () => void;
};

const ProgramExerciseRow: FC<ProgramExerciseRowProps> = ({
  programName,
  exerciseName,
  canMoveUp,
  onMoveUp,
  onRemove,
}) => {
  const { translations } = useSettings();
  const itemLabel = `${programName}, ${exerciseName}`;
  return (
    <ListRow>
      <AppText style={styles.name}>{exerciseName}</AppText>
      <View style={ICON_ROW_STYLE}>
        {canMoveUp && (
          <IconButton
            isMuted
            icon="moveUp"
            label={`${translations.moveUp}${translations.labelSeparator}${itemLabel}`}
            onPress={onMoveUp}
          />
        )}
        <DeleteButton itemLabel={itemLabel} onPress={onRemove} />
      </View>
    </ListRow>
  );
};

const styles = StyleSheet.create({
  name: { flex: 1 },
});
