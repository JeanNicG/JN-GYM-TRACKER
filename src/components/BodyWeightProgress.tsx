import { useSQLiteContext } from 'expo-sqlite';
import type { FC } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { deleteBodyWeight, getBodyWeights } from '../database/bodyWeightRepository';
import type { BodyWeight } from '../domain/bodyWeight';
import { useDatabaseQuery } from '../hooks/useDatabaseQuery';
import { useSave } from '../hooks/useSave';
import { formatInOtherUnit, formatShortDate, formatWeight } from '../i18n/formatters';
import { useSettings } from '../settings/SettingsContext';
import { ICON_ROW_STYLE } from '../theme/layout';
import { AppText } from './AppText';
import { BodyWeightForm } from './BodyWeightForm';
import { DeleteButton } from './DeleteButton';
import { LineChart } from './LineChart';
import { ListRow } from './ListRow';
import { Section } from './Section';
import { WeightText } from './WeightText';

export const BodyWeightProgress: FC<{ isVisible: boolean }> = ({ isVisible }) => {
  const database = useSQLiteContext();
  const { language, translations, weightUnit } = useSettings();
  const save = useSave();
  const bodyWeights = useDatabaseQuery(getBodyWeights) ?? [];
  const formatBodyWeight = (value: number) => formatWeight(value, weightUnit, language);

  const confirmDeletion = (bodyWeight: BodyWeight) => {
    Alert.alert(
      translations.deleteBodyWeightTitle,
      `${formatShortDate(bodyWeight.measuredOn, language)}${translations.labelSeparator}${formatBodyWeight(bodyWeight.weightKg)}`,
      [
        { text: translations.cancel, style: 'cancel' },
        {
          text: translations.delete,
          style: 'destructive',
          onPress: () => void save(() => deleteBodyWeight(database, bodyWeight.measuredOn)),
        },
      ],
    );
  };

  return (
    <>
      <BodyWeightForm bodyWeights={bodyWeights} isVisible={isVisible} />
      {bodyWeights.length > 0 && (
        <Section title={translations.bodyWeight}>
          <LineChart
            entries={bodyWeights.map((bodyWeight) => ({
              date: bodyWeight.measuredOn,
              value: bodyWeight.weightKg,
            }))}
            formatValue={formatBodyWeight}
          />
          <View>
            {bodyWeights.toReversed().map((bodyWeight) => {
              const date = formatShortDate(bodyWeight.measuredOn, language);
              return (
                <ListRow key={bodyWeight.measuredOn}>
                  <AppText color="mutedText" style={styles.date}>
                    {date}
                  </AppText>
                  <AppText size="small" color="mutedText" style={styles.weight}>
                    <WeightText weightKg={bodyWeight.weightKg} />
                    {`\n${formatInOtherUnit(bodyWeight.weightKg, weightUnit, language)}`}
                  </AppText>
                  <View style={ICON_ROW_STYLE}>
                    <DeleteButton
                      itemLabel={`${translations.bodyWeight}, ${date}`}
                      onPress={() => confirmDeletion(bodyWeight)}
                    />
                  </View>
                </ListRow>
              );
            })}
          </View>
        </Section>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  date: { flex: 1 },
  weight: { textAlign: 'right' },
});
