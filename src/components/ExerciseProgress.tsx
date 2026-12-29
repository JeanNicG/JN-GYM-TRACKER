import type { FC } from 'react';
import { StyleSheet, View } from 'react-native';

import { getExerciseHistory } from '../database/workoutSetRepository';
import { summarizeSessions } from '../domain/exerciseProgress';
import { useDatabaseQuery } from '../hooks/useDatabaseQuery';
import { formatShortDate, formatWeight } from '../i18n/formatters';
import { useSettings } from '../settings/SettingsContext';
import { SPACING } from '../theme/layout';
import { AppText } from './AppText';
import { LineChart } from './LineChart';
import { ListRow } from './ListRow';
import { Section } from './Section';
import { SetPerformanceText } from './SetPerformanceText';

type ExerciseProgressProps = { exerciseId: number };

export const ExerciseProgress: FC<ExerciseProgressProps> = ({ exerciseId }) => {
  const { language, translations, weightUnit } = useSettings();
  const sessions = summarizeSessions(useDatabaseQuery(getExerciseHistory, exerciseId) ?? []);

  if (sessions.length === 0) {
    return null;
  }

  // Bodyweight sets have no 1RM, so they get their own chart instead of counting as 0 kg.
  const weightedSessions = sessions.filter(({ bestSet }) => bestSet.weightKg > 0);
  const bodyweightSessions = sessions.filter(({ bestSet }) => bestSet.weightKg === 0);
  // An estimate does not deserve more than one decimal.
  const formatEstimate = (weightKg: number) => formatWeight(weightKg, weightUnit, language, 1);

  return (
    <>
      {weightedSessions.length > 0 && (
        <Section title={translations.estimatedOneRepMax}>
          <LineChart
            entries={weightedSessions.map(({ workoutDate, estimatedOneRepMaxKg }) => ({
              date: workoutDate,
              value: estimatedOneRepMaxKg,
            }))}
            formatValue={formatEstimate}
          />
        </Section>
      )}
      {bodyweightSessions.length > 0 && (
        <Section title={translations.repsAtBodyweight}>
          <LineChart
            entries={bodyweightSessions.map(({ workoutDate, bestSet }) => ({
              date: workoutDate,
              value: bestSet.reps,
            }))}
            formatValue={(reps) => `${reps} ${translations.reps.toLowerCase()}`}
          />
        </Section>
      )}
      <Section title={translations.bestSetPerWorkout}>
        <View>
          {sessions.toReversed().map(({ workoutDate, bestSet, estimatedOneRepMaxKg }) => (
            <ListRow key={workoutDate}>
              <View style={styles.session}>
                <SetPerformanceText performance={bestSet} />
                <AppText size="small" color="mutedText">
                  {bestSet.weightKg > 0
                    ? `${formatShortDate(workoutDate, language)}, 1RM ≈ ${formatEstimate(estimatedOneRepMaxKg)}`
                    : formatShortDate(workoutDate, language)}
                </AppText>
              </View>
            </ListRow>
          ))}
        </View>
      </Section>
    </>
  );
};

const styles = StyleSheet.create({ session: { flex: 1, paddingVertical: SPACING.sm } });
