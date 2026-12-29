import { useSQLiteContext } from 'expo-sqlite';
import { useRef, useState, type FC } from 'react';
import {
  AccessibilityInfo,
  Keyboard,
  StyleSheet,
  TextInput,
  Vibration,
  View,
} from 'react-native';

import { getKnownExercises } from '../database/exerciseRepository';
import { getPrograms } from '../database/programRepository';
import { addWorkoutSet, getExerciseHistory } from '../database/workoutSetRepository';
import type { LocalDate } from '../domain/localDate';
import {
  changeExercise,
  convertWeightInput,
  EMPTY_DRAFT,
  findInvalidField,
  parseSetForm,
  parseWeight,
  stepInput,
  toFormInput,
  type SetDraft,
  type SetFormInput,
} from '../domain/setFormInput';
import { fromKilograms, getOtherUnit, WEIGHT_STEPS } from '../domain/weightUnit';
import {
  findExerciseByName,
  getPreviousSession,
  searchExercises,
  type WorkoutSet,
} from '../domain/workoutSet';
import { useDatabaseQuery } from '../hooks/useDatabaseQuery';
import { useSave } from '../hooks/useSave';
import { formatSession } from '../i18n/formatters';
import { INVALID_FIELD_MESSAGES } from '../i18n/translations';
import { loadDraft, saveDraft } from '../settings/draftStorage';
import { useSettings } from '../settings/SettingsContext';
import { FONT_FAMILY, FONT_SIZE, MIN_TOUCH_SIZE, RULE_WIDTH, SPACING } from '../theme/layout';
import { AppText } from './AppText';
import { ErrorText } from './ErrorText';
import { ExerciseChips } from './ExerciseChips';
import { FigureInput, useFocusUnderline, WeightInput, type InputInstance } from './LabeledInput';
import { OptionChip } from './OptionChip';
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

// Shrinks long names so they stay on their single line.
const getNameSize = (characterCount: number): number =>
  Math.min(FONT_SIZE.title, Math.max(20, 520 / characterCount));

export const AddSetForm: FC<AddSetFormProps> = ({
  workoutDate,
  dateLabel,
  loggedSets,
  keepsDraft,
}) => {
  const database = useSQLiteContext();
  const { language, theme, translations, weightUnit: defaultUnit } = useSettings();
  const save = useSave();
  const [draft, setDraft] = useState(() =>
    keepsDraft ? loadDraft(workoutDate, defaultUnit) : EMPTY_DRAFT,
  );
  const weightUnit = draft.weightUnit ?? defaultUnit;
  // What was typed while a query was running is only visible here.
  const latestDraft = useRef(draft);
  const [invalidField, setInvalidField] = useState<keyof SetFormInput>();
  const nameInput = useRef<InputInstance>(null);
  const weightInput = useRef<InputInstance>(null);
  const repsInput = useRef<InputInstance>(null);
  const rirInput = useRef<InputInstance>(null);
  const nameUnderline = useFocusUnderline({});
  const exercises = useDatabaseQuery(getKnownExercises, workoutDate) ?? [];
  const programs = useDatabaseQuery(getPrograms) ?? [];

  const selectedExercise =
    exercises.find(({ id }) => id === draft.exerciseId) ??
    findExerciseByName(exercises, draft.exerciseName);
  // The typed name is out of date once its exercise was renamed.
  const exerciseName =
    selectedExercise && !findExerciseByName([selectedExercise], draft.exerciseName)
      ? selectedExercise.name
      : draft.exerciseName;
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

  // Rounded like the form, or a set logged in pounds would not match its own prefilled weight.
  const toScaleWeight = (weightKg: number) =>
    Math.round(fromKilograms(weightKg, weightUnit) * 100) / 100;
  const exerciseSets = loggedSets
    .filter(({ exerciseId }) => exerciseId === selectedExercise?.id)
    .map(({ weightKg, reps }): ScaleSet => ({ weight: toScaleWeight(weightKg), reps }));
  const nextWeightKg = parseWeight(draft.weight, weightUnit);
  const settledWeightKg = parseWeight(draft.settledWeight, weightUnit);

  const updateDraft = (change: Partial<SetDraft>) => {
    latestDraft.current = { ...latestDraft.current, ...change };
    setDraft(latestDraft.current);
    if (keepsDraft) {
      saveDraft({ workoutDate, weightUnit: defaultUnit, draft: latestDraft.current });
    }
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
    if (!exercise || !needsLastSet) {
      return;
    }

    const exerciseHistory = await getExerciseHistory(database, exercise.id);
    const lastSet = exerciseHistory.findLast((set) => set.workoutDate <= workoutDate);
    const { exerciseId, weight, reps, weightUnit: latestUnit = defaultUnit } = latestDraft.current;
    if (lastSet && exerciseId === exercise.id && weight === '' && reps === '') {
      const filled = toFormInput(lastSet, latestUnit, language);
      updateDraft({
        ...filled,
        settledWeight: filled.weight,
        filledWeight: filled.weight,
        filledReps: filled.reps,
      });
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
    Keyboard.dismiss();
    Vibration.vibrate(SAVED_VIBRATION_MS);
    AccessibilityInfo.announceForAccessibility(
      translations.setSaved.replace('{number}', String(exerciseSets.length + 1)),
    );
  };

  return (
    <View style={styles.form}>
      <View>
        <TextInput
          ref={nameInput}
          accessibilityLabel={translations.exercise}
          autoCorrect={false}
          placeholder={translations.exercise}
          placeholderTextColor={theme.mutedText}
          selectionColor={theme.accent}
          maxFontSizeMultiplier={1.2}
          value={exerciseName}
          onChangeText={(name) => void updateExercise(name, false)}
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => weightInput.current?.focus()}
          {...nameUnderline.focusHandlers}
          style={[
            styles.exerciseName,
            {
              color: theme.text,
              borderColor: nameUnderline.borderColor,
              fontSize: getNameSize(exerciseName.length),
            },
          ]}
        />
        {/* On Workout, the last session replaces the date so the button stays on screen. */}
        {(!keepsDraft || lastTime === undefined) && (
          <AppText color="mutedText">{dateLabel}</AppText>
        )}
        {lastTime !== undefined && (
          <AppText color="mutedText" numberOfLines={2}>
            {lastTime}
          </AppText>
        )}
      </View>
      {(programs.length > 0 || suggestedExercises.length > 0) && (
        <View>
          {programs.length > 0 && (
            <View style={styles.programs}>
              {programs.map(({ id, name }) => (
                <OptionChip
                  key={id}
                  label={name}
                  isSelected={id === draft.programId}
                  onPress={() =>
                    updateDraft({ programId: id === draft.programId ? undefined : id })
                  }
                />
              ))}
            </View>
          )}
          {suggestedExercises.length > 0 && (
            <ExerciseChips
              exercises={suggestedExercises}
              selectedExerciseId={selectedExercise?.id}
              onSelect={({ name }) => void updateExercise(name, true)}
            />
          )}
        </View>
      )}
      <WeightScale
        sets={exerciseSets}
        nextSet={
          nextWeightKg === null
            ? undefined
            : { weight: toScaleWeight(nextWeightKg), reps: Number.parseInt(draft.reps, 10) || 0 }
        }
        rangeWeights={[
          ...exerciseSets.map(({ weight }) => weight),
          ...(settledWeightKg === null ? [] : [toScaleWeight(settledWeightKg)]),
        ]}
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
          onBlur={() => updateDraft({ settledWeight: latestDraft.current.weight })}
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
  exerciseName: {
    minHeight: MIN_TOUCH_SIZE,
    padding: 0,
    borderBottomWidth: RULE_WIDTH,
    fontFamily: FONT_FAMILY.bold,
    includeFontPadding: false,
  },
  figures: { gap: SPACING.sm },
  // Room for the two buttons that RIR does not have.
  reps: { flex: 2, flexDirection: 'row' },
  figureRow: { flexDirection: 'row', gap: SPACING.lg },
  programs: { flexDirection: 'row', flexWrap: 'wrap', columnGap: SPACING.lg },
});
