import { useSQLiteContext } from 'expo-sqlite';
import { useRef, useState, type FC } from 'react';
import { AccessibilityInfo, Keyboard, StyleSheet, Vibration, View } from 'react-native';

import { getKnownExercises } from '../database/exerciseRepository';
import { getPrograms } from '../database/programRepository';
import { addWorkoutSet, getExerciseHistory } from '../database/workoutSetRepository';
import type { LocalDate } from '../domain/localDate';
import {
  changeExercise,
  convertWeightInput,
  findInvalidField,
  parseSetForm,
  parseWeight,
  stepInput,
  toFormInput,
  type SetFormInput,
} from '../domain/setFormInput';
import { fromKilograms, getOtherUnit, WEIGHT_STEPS, type WeightUnit } from '../domain/weightUnit';
import {
  findExerciseByName,
  getPreviousSession,
  searchExercises,
  type Exercise,
  type WorkoutSet,
} from '../domain/workoutSet';
import { useDatabaseQuery } from '../hooks/useDatabaseQuery';
import { useSave } from '../hooks/useSave';
import { useSetDraft } from '../hooks/useSetDraft';
import { formatSession } from '../i18n/formatters';
import { INVALID_FIELD_MESSAGES } from '../i18n/translations';
import { useSettings } from '../settings/SettingsContext';
import { SPACING } from '../theme/layout';
import { ErrorText } from './ErrorText';
import { ExerciseNameField } from './ExerciseNameField';
import { ExerciseSuggestions } from './ExerciseSuggestions';
import { FigureInput, WeightInput, type InputInstance } from './LabeledInput';
import { PrimaryButton } from './PrimaryButton';
import { WeightScale, type ScaleSet } from './WeightScale';

type AddSetFormProps = {
  workoutDate: LocalDate;
  dateLabel: string;
  loggedSets: WorkoutSet[];
  /** For today's workout: resumes a half-typed set after the app was closed. */
  keepsDraft: boolean;
};

const SAVED_VIBRATION_MS = 40;

// Rounded like the form, or a set logged in pounds would not match its own prefilled weight.
const toScaleWeight = (weightKg: number, unit: WeightUnit): number =>
  Math.round(fromKilograms(weightKg, unit) * 100) / 100;

// The typed name is out of date once its exercise was renamed.
const getCurrentName = (typedName: string, selectedExercise: Exercise | undefined): string => {
  const isRenamed = selectedExercise && !findExerciseByName([selectedExercise], typedName);
  return isRenamed ? selectedExercise.name : typedName;
};

export const AddSetForm: FC<AddSetFormProps> = ({
  workoutDate,
  dateLabel,
  loggedSets,
  keepsDraft,
}) => {
  const database = useSQLiteContext();
  const { language, translations, weightUnit: defaultUnit } = useSettings();
  const save = useSave();
  const { draft, latestDraftRef, updateDraft } = useSetDraft({
    workoutDate,
    defaultUnit,
    keepsDraft,
  });
  const weightUnit = draft.weightUnit ?? defaultUnit;
  const [invalidField, setInvalidField] = useState<keyof SetFormInput>();
  const nameInput = useRef<InputInstance>(null);
  const weightInput = useRef<InputInstance>(null);
  const repsInput = useRef<InputInstance>(null);
  const rirInput = useRef<InputInstance>(null);
  const exercises = useDatabaseQuery(getKnownExercises, workoutDate) ?? [];
  const programs = useDatabaseQuery(getPrograms) ?? [];

  const selectedExercise =
    exercises.find(({ id }) => id === draft.exerciseId) ??
    findExerciseByName(exercises, draft.exerciseName);
  const exerciseName = getCurrentName(draft.exerciseName, selectedExercise);
  const form = { ...draft, exerciseName };

  const selectedProgram = programs.find(({ id }) => id === draft.programId);
  const suggestedExercises =
    selectedExercise || exerciseName.trim() === ''
      ? (selectedProgram?.exercises ?? exercises)
      : searchExercises(exercises, exerciseName);

  // No exercise has id 0, so the history is empty until one is selected.
  const history = useDatabaseQuery(getExerciseHistory, selectedExercise?.id ?? 0) ?? [];
  const previousSession = getPreviousSession(history, workoutDate);
  const lastTime =
    selectedExercise && previousSession.length > 0
      ? `${translations.lastTime}${translations.labelSeparator}${formatSession(previousSession, weightUnit, language)}`
      : undefined;

  const exerciseSets = loggedSets
    .filter(({ exerciseId }) => exerciseId === selectedExercise?.id)
    .map(({ weightKg, reps }): ScaleSet => ({ weight: toScaleWeight(weightKg, weightUnit), reps }));
  const nextWeightKg = parseWeight(draft.weight, weightUnit);
  const nextSet: ScaleSet | undefined =
    nextWeightKg === null
      ? undefined
      : {
          weight: toScaleWeight(nextWeightKg, weightUnit),
          reps: Number.parseInt(draft.reps, 10) || 0,
        };
  const settledWeightKg = parseWeight(draft.settledWeight, weightUnit);
  const settledWeights =
    settledWeightKg === null ? [] : [toScaleWeight(settledWeightKg, weightUnit)];

  const fillFromLastSet = async (exercise: Exercise) => {
    const exerciseHistory = await getExerciseHistory(database, exercise.id);
    const lastSet = exerciseHistory.findLast((set) => set.workoutDate <= workoutDate);
    const {
      exerciseId,
      weight,
      reps,
      weightUnit: latestUnit = defaultUnit,
    } = latestDraftRef.current;
    const isStillEmpty = exerciseId === exercise.id && weight === '' && reps === '';
    if (!lastSet || !isStillEmpty) {
      return;
    }
    const filled = toFormInput(lastSet, latestUnit, language);
    updateDraft({
      ...filled,
      settledWeight: filled.weight,
      filledWeight: filled.weight,
      filledReps: filled.reps,
    });
  };

  const updateExercise = async (name: string, isPicked: boolean) => {
    const exercise = findExerciseByName(exercises, name);
    const { change, needsLastSet } = changeExercise(draft, {
      name,
      exercise,
      selectedExercise,
      isPicked,
    });
    updateDraft(change);
    if (exercise && needsLastSet) {
      await fillFromLastSet(exercise);
    }
  };

  const stepWeight = (direction: 1 | -1) => {
    const weight = stepInput(draft.weight, direction * WEIGHT_STEPS[weightUnit], 0, language);
    updateDraft({ weight, settledWeight: weight });
  };

  // Converts the number too, so the switch never changes how heavy the set is.
  const switchUnit = () => {
    const otherUnit = getOtherUnit(weightUnit);
    const convert = (weight: string) =>
      convertWeightInput(weight, weightUnit, otherUnit, language);
    const weight = convert(draft.weight);
    updateDraft({
      weightUnit: otherUnit,
      weight,
      settledWeight: weight,
      filledWeight: convert(draft.filledWeight),
    });
  };

  const showInvalidField = (field: keyof SetFormInput) => {
    setInvalidField(field);
    const inputs = {
      exerciseName: nameInput,
      weight: weightInput,
      reps: repsInput,
      rir: rirInput,
    };
    inputs[field].current?.focus();
  };

  const dismissKeyboardAndConfirmSave = () => {
    Keyboard.dismiss();
    Vibration.vibrate(SAVED_VIBRATION_MS);
    AccessibilityInfo.announceForAccessibility(
      translations.setSaved.replace('{number}', String(exerciseSets.length + 1)),
    );
  };

  // The weight and reps stay so the next set is one tap away. RIR describes how one set felt.
  const saveSet = async () => {
    const parsedSet = parseSetForm(form, weightUnit);
    if (!parsedSet) {
      showInvalidField(findInvalidField(form, weightUnit) ?? 'exerciseName');
      return;
    }
    const savedName = selectedExercise?.name ?? parsedSet.exerciseName;
    setInvalidField(undefined);
    let savedExercise = selectedExercise;
    const isSaved = await save(async () => {
      await addWorkoutSet(database, workoutDate, { ...parsedSet, exerciseName: savedName });
      savedExercise ??= findExerciseByName(
        await getKnownExercises(database, workoutDate),
        savedName,
      );
    });
    if (!isSaved) {
      return;
    }
    updateDraft({
      exerciseId: savedExercise?.id,
      rir: '',
      settledWeight: draft.weight,
      filledWeight: draft.weight,
      filledReps: draft.reps,
    });
    dismissKeyboardAndConfirmSave();
  };

  return (
    <View style={styles.form}>
      <ExerciseNameField
        ref={nameInput}
        name={exerciseName}
        // On Workout, the last session replaces the date so the button stays on screen.
        dateLabel={!keepsDraft || lastTime === undefined ? dateLabel : undefined}
        lastTime={lastTime}
        onNameChange={(name) => void updateExercise(name, false)}
        onSubmit={() => weightInput.current?.focus()}
      />
      <ExerciseSuggestions
        programs={programs}
        selectedProgramId={draft.programId}
        exercises={suggestedExercises}
        selectedExerciseId={selectedExercise?.id}
        onProgramChange={(programId) => updateDraft({ programId })}
        onExerciseSelect={({ name }) => void updateExercise(name, true)}
      />
      <WeightScale
        sets={exerciseSets}
        nextSet={nextSet}
        rangeWeights={[...exerciseSets.map(({ weight }) => weight), ...settledWeights]}
      />
      <View style={styles.figures}>
        <WeightInput
          ref={weightInput}
          isHero
          label={translations.weight}
          unit={weightUnit}
          onUnitSwitch={switchUnit}
          placeholder="–"
          value={draft.weight}
          onChangeText={(weight) => updateDraft({ weight })}
          onBlur={() => updateDraft({ settledWeight: latestDraftRef.current.weight })}
          onStep={stepWeight}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => repsInput.current?.focus()}
        />
        <View style={styles.figureRow}>
          <View style={styles.reps}>
            <FigureInput
              ref={repsInput}
              label={translations.reps}
              unit={translations.reps.toLowerCase()}
              placeholder="–"
              keyboardType="number-pad"
              value={draft.reps}
              onChangeText={(reps) => updateDraft({ reps })}
              onStep={(direction) =>
                updateDraft({ reps: stepInput(draft.reps, direction, 1, language) })
              }
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => rirInput.current?.focus()}
            />
          </View>
          <FigureInput
            ref={rirInput}
            label={`${translations.rir}, ${translations.optional}`}
            unit={translations.rir}
            placeholder="–"
            keyboardType="number-pad"
            value={draft.rir}
            onChangeText={(rir) => updateDraft({ rir })}
          />
        </View>
      </View>
      {invalidField && invalidField === findInvalidField(form, weightUnit) && (
        <ErrorText>{translations[INVALID_FIELD_MESSAGES[invalidField]]}</ErrorText>
      )}
      <PrimaryButton label={translations.addSet} onPress={() => void saveSet()} />
    </View>
  );
};

const styles = StyleSheet.create({
  form: { gap: SPACING.md },
  figures: { gap: SPACING.sm },
  // Room for the two buttons that RIR does not have.
  reps: { flex: 2, flexDirection: 'row' },
  figureRow: { flexDirection: 'row', gap: SPACING.lg },
});
