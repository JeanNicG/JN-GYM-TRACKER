import { useState, type FC } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';

import { layOutChartPoints, type ChartEntry } from '../domain/lineChart';
import { formatShortDate } from '../i18n/formatters';
import { useSettings } from '../settings/SettingsContext';
import { RULE_WIDTH, SPACING } from '../theme/layout';
import { AppText } from './AppText';

type LineChartProps = {
  /** In chronological order. */
  entries: ChartEntry[];
  formatValue: (value: number) => string;
};

const PLOT_HEIGHT = 140;
const LINE_THICKNESS = 4;
const POINT_SIZE = 12;

const formatChange = (change: number, formatValue: (value: number) => string): string => {
  const changeText = formatValue(Math.abs(change));
  if (changeText === formatValue(0)) {
    return changeText;
  }
  return change > 0 ? `+${changeText}` : `−${changeText}`;
};

export const LineChart: FC<LineChartProps> = ({ entries, formatValue }) => {
  const { language, theme, translations } = useSettings();
  const [plotWidth, setPlotWidth] = useState(0);
  const points = layOutChartPoints(entries, plotWidth, PLOT_HEIGHT);
  // Dots that touch would hide the line, so a long history only marks the latest one.
  const isDense = points.length * POINT_SIZE > plotWidth;
  const values = entries.map(({ value }) => value);
  const highestValue = Math.max(...values);
  const lowestValue = Math.min(...values);
  const startLabel = formatShortDate(entries[0].date, language);
  const change = values[values.length - 1] - values[0];

  return (
    <View style={styles.chart}>
      {entries.length > 1 && (
        <AppText color="mutedText" style={styles.change}>
          <AppText size="heading" bold>
            {formatChange(change, formatValue)}
          </AppText>
          {` ${translations.since} ${startLabel}`}
        </AppText>
      )}
      <AppText size="small" color="mutedText">
        {formatValue(highestValue)}
      </AppText>
      <View style={[styles.plotFrame, { borderColor: theme.text }]}>
        <View
          style={styles.plot}
          onLayout={({ nativeEvent }) => setPlotWidth(nativeEvent.layout.width)}
        >
          <Svg
            width={plotWidth + POINT_SIZE}
            height={PLOT_HEIGHT + POINT_SIZE}
            viewBox={`${-POINT_SIZE / 2} ${-POINT_SIZE / 2} ${plotWidth + POINT_SIZE} ${PLOT_HEIGHT + POINT_SIZE}`}
            style={styles.drawing}
          >
            <Polyline
              points={points.map(({ x, y }) => `${x},${y}`).join(' ')}
              fill="none"
              stroke={theme.accent}
              strokeWidth={LINE_THICKNESS}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {(isDense ? points.slice(-1) : points).map(({ x, y }, index) => (
              <Circle key={index} cx={x} cy={y} r={POINT_SIZE / 2} fill={theme.accent} />
            ))}
          </Svg>
        </View>
      </View>
      {lowestValue !== highestValue && (
        <AppText size="small" color="mutedText">
          {formatValue(lowestValue)}
        </AppText>
      )}
      <View style={styles.dateLabels}>
        <AppText size="small" color="mutedText">
          {startLabel}
        </AppText>
        {values.length > 1 && (
          <AppText size="small" color="mutedText">
            {formatShortDate(entries[entries.length - 1].date, language)}
          </AppText>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  chart: { gap: SPACING.xs },
  change: { paddingBottom: SPACING.sm },
  plotFrame: {
    padding: SPACING.sm,
    borderBottomWidth: RULE_WIDTH,
  },
  plot: { height: PLOT_HEIGHT },
  // Reaches past the plot, so the dots on its edges are not cut.
  drawing: { position: 'absolute', left: -POINT_SIZE / 2, top: -POINT_SIZE / 2 },
  dateLabels: { flexDirection: 'row', justifyContent: 'space-between' },
});
