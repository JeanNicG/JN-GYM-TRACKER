import { useSQLiteContext } from 'expo-sqlite';
import { useState, type FC } from 'react';
import { StyleSheet, View } from 'react-native';

import { updateWorkoutSet } from '../database/workoutSetRepository';
import {
  convertWeightInput,
  findInvalidField,
  parseSetForm,
  toFormInput,
  type SetFormInput,
} from '../domain/setFormInput';
import { getOtherUnit, type WeightUnit } from '../domain/weightUnit';
import type { WorkoutSet } from '../domain/workoutSet';
import { useSave } from '../hooks/useSave';
import { INVALID_FIELD_MESSAGES } from '../i18n/translations';
import { useSettings } from '../settings/SettingsContext';
import { SPACING } from '../theme/layout';
import { ErrorText } from './ErrorText';
import { FigureInput, WeightInput } from './LabeledInput';
import { SaveCancelButtons } from './SaveCancelButtons';

type SetEditorProps = { workoutSet: WorkoutSet; onClose: () => void };

export const SetEditor: FC<SetEditorProps> = ({ workoutSet, onClose }) => {
  const database = useSQLiteContext();
  const { language, translations, weightUnit } = useSettings();
  const save = useSave();
  const [inputUnit, setInputUnit] = useState(weightUnit);
  const [input, setInput] = useState(
    (): SetFormInput => ({
      ...toFormInput(workoutSet, weightUnit, language),
      exerciseName: workoutSet.exerciseName,
      rir: workoutSet.rir === null ? '' : String(workoutSet.rir),
    }),
  );
  const invalidField = findInvalidField(input, inputUnit);

  // The input is rounded, so an untouched weight keeps its exact value.
  const getStoredWeight = (unit: WeightUnit) => toFormInput(workoutSet, unit, language).weight;
  const isWeightUntouched = input.weight === getStoredWeight(inputUnit);

  const switchUnit = () => {
    const otherUnit = getOtherUnit(inputUnit);
    const weight = isWeightUntouched
      ? getStoredWeight(otherUnit)
      : convertWeightInput(input.weight, inputUnit, otherUnit, language);
    setInput({ ...input, weight });
    setInputUnit(otherUnit);
  };

  const saveSet = async () => {
    const parsedSet = parseSetForm(input, inputUnit);
    if (!parsedSet) {
      return;
    }
    const weightKg = isWeightUntouched ? workoutSet.weightKg : parsedSet.weightKg;
    if (await save(() => updateWorkoutSet(database, workoutSet.id, { ...parsedSet, weightKg }))) {
      onClose();
    }
  };

  return (
    <View style={styles.editor}>
      <View style={styles.row}>
        <WeightInput
          label={translations.weight}
          unit={inputUnit}
          onUnitSwitch={switchUnit}
          value={input.weight}
          onChangeText={(weight) => setInput({ ...input, weight })}
        />
      </View>
      <View style={styles.row}>
        <FigureInput
          label={translations.reps}
          unit={translations.reps.toLowerCase()}
          keyboardType="number-pad"
          value={input.reps}
          onChangeText={(reps) => setInput({ ...input, reps })}
        />
        <FigureInput
          label={`${translations.rir}, ${translations.optional}`}
          unit={translations.rir}
          placeholder="–"
          keyboardType="number-pad"
          value={input.rir}
          onChangeText={(rir) => setInput({ ...input, rir })}
        />
      </View>
      {invalidField && <ErrorText>{translations[INVALID_FIELD_MESSAGES[invalidField]]}</ErrorText>}
      <SaveCancelButtons
        isSaveDisabled={invalidField !== undefined}
        onSave={() => void saveSet()}
        onCancel={onClose}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  editor: { gap: SPACING.md, paddingVertical: SPACING.md },
  row: { flexDirection: 'row', gap: SPACING.lg },
});
