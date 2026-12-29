import { useSQLiteContext } from 'expo-sqlite';
import { useState, type FC } from 'react';

import { LabeledInput } from '../components/LabeledInput';
import { PrimaryButton } from '../components/PrimaryButton';
import { ProgramSection } from '../components/ProgramSection';
import { Screen } from '../components/Screen';
import { Section } from '../components/Section';
import { getKnownExercises } from '../database/exerciseRepository';
import { addProgram, getPrograms } from '../database/programRepository';
import { useDatabaseQuery } from '../hooks/useDatabaseQuery';
import { useSave } from '../hooks/useSave';
import { useToday } from '../hooks/useToday';
import { useSettings } from '../settings/SettingsContext';

export const ProgramsScreen: FC = () => {
  const database = useSQLiteContext();
  const { translations } = useSettings();
  const save = useSave();
  const [name, setName] = useState('');
  const [isTaken, setIsTaken] = useState(false);
  const programs = useDatabaseQuery(getPrograms) ?? [];
  const exercises = useDatabaseQuery(getKnownExercises, useToday()) ?? [];

  const trimmedName = name.trim();

  const createProgram = async () => {
    const isAdded = await save(() => addProgram(database, trimmedName));
    if (isAdded) {
      setName('');
    } else if (isAdded === false) {
      setIsTaken(true);
    }
  };

  return (
    <Screen title={translations.programs}>
      <Section>
        <LabeledInput
          label={translations.programName}
          placeholder={translations.programNamePlaceholder}
          value={name}
          error={isTaken ? translations.nameTaken : undefined}
          onChangeText={(changedName) => {
            setName(changedName);
            setIsTaken(false);
          }}
        />
        <PrimaryButton
          label={translations.createProgram}
          disabled={trimmedName === ''}
          onPress={() => void createProgram()}
        />
      </Section>
      {programs.map((program) => (
        <ProgramSection key={program.id} program={program} exercises={exercises} />
      ))}
    </Screen>
  );
};
