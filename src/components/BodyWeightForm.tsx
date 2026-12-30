import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState, type FC } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';

import { saveBodyWeight } from '../database/bodyWeightRepository';
import type { BodyWeight } from '../domain/bodyWeight';
import { getCalendarMonth, type LocalDate } from '../domain/localDate';
import { convertWeightInput, parseWeight } from '../domain/setFormInput';
import { getOtherUnit } from '../domain/weightUnit';
import { useBackAction } from '../hooks/useBackAction';
import { useSave } from '../hooks/useSave';
import { useToday } from '../hooks/useToday';
import { formatShortDate, formatWeight } from '../i18n/formatters';
import { useSettings } from '../settings/SettingsContext';
import { AppText } from './AppText';
import { WeightInput } from './LabeledInput';
import { MonthCalendar } from './MonthCalendar';
import { OptionChip } from './OptionChip';
import { PrimaryButton } from './PrimaryButton';
import { Section } from './Section';

type BodyWeightFormProps = { bodyWeights: BodyWeight[]; isVisible: boolean };

/** Kept apart from the history, which is too long to render again on every typed character. */
export const BodyWeightForm: FC<BodyWeightFormProps> = ({ bodyWeights, isVisible }) => {
  const database = useSQLiteContext();
  const { language, translations, weightUnit } = useSettings();
  const save = useSave();
  const today = useToday();
  const [weight, setWeight] = useState('');
  const [inputUnit, setInputUnit] = useState(weightUnit);
  // Undefined means today, so the form follows the date when the app stays open overnight.
  const [chosenDate, setChosenDate] = useState<LocalDate>();
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(() => getCalendarMonth(today));

  const measuredOn = chosenDate ?? today;
  const loggedWeight = bodyWeights.find((bodyWeight) => bodyWeight.measuredOn === measuredOn);
  const weightKg = parseWeight(weight, inputUnit);
  const dateText = chosenDate ? formatShortDate(chosenDate, language) : translations.today;

  const closeCalendar = useCallback(() => setIsCalendarOpen(false), []);
  useBackAction(isVisible && isCalendarOpen, closeCalendar);

  const toggleCalendar = () => {
    Keyboard.dismiss();
    setVisibleMonth(getCalendarMonth(measuredOn));
    setIsCalendarOpen(!isCalendarOpen);
  };

  const selectDate = (date: LocalDate) => {
    setChosenDate(date === today ? undefined : date);
    closeCalendar();
  };

  const switchUnit = () => {
    const otherUnit = getOtherUnit(inputUnit);
    setWeight(convertWeightInput(weight, inputUnit, otherUnit, language));
    setInputUnit(otherUnit);
  };

  const saveWeight = async () => {
    if (!weightKg) {
      return;
    }
    if (await save(() => saveBodyWeight(database, { measuredOn, weightKg }))) {
      setWeight('');
      selectDate(today);
      Keyboard.dismiss();
    }
  };

  return (
    <>
      <Section>
        <View style={styles.fieldRow}>
          <OptionChip
            label={`${translations.date}${translations.labelSeparator}${dateText}`}
            isSelected={isCalendarOpen}
            onPress={toggleCalendar}
          />
        </View>
        <View style={styles.fieldRow}>
          <WeightInput
            isHero
            label={translations.bodyWeight}
            unit={inputUnit}
            onUnitSwitch={switchUnit}
            placeholder="–"
            value={weight}
            onChangeText={setWeight}
          />
        </View>
        {loggedWeight && (
          <AppText color="mutedText">
            {`${translations.alreadyLogged}${translations.labelSeparator}${formatWeight(loggedWeight.weightKg, weightUnit, language)}`}
          </AppText>
        )}
        <PrimaryButton
          label={loggedWeight ? translations.replace : translations.save}
          disabled={!weightKg}
          onPress={() => void saveWeight()}
        />
      </Section>
      {isCalendarOpen && (
        <MonthCalendar
          month={visibleMonth}
          markedDates={bodyWeights.map((bodyWeight) => bodyWeight.measuredOn)}
          markerLabel={translations.weightLogged}
          selectedDate={measuredOn}
          today={today}
          onMonthChange={setVisibleMonth}
          onDateSelect={selectDate}
        />
      )}
    </>
  );
};

const styles = StyleSheet.create({ fieldRow: { flexDirection: 'row' } });
