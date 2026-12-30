import { Fragment, useState, type FC } from 'react';
import { StyleSheet, View } from 'react-native';

import { getScaleRange, pickVisibleLabels } from '../domain/weightScale';
import { useSettings } from '../settings/SettingsContext';
import { RULE_WIDTH, SPACING } from '../theme/layout';
import { AppText } from './AppText';

export type ScaleSet = { weight: number; reps: number };

type WeightScaleProps = {
  sets: ScaleSet[];
  nextSet: ScaleSet | undefined;
  /** Kept apart from the sets so the scale holds still while a weight is being typed. */
  rangeWeights: number[];
};

const PLOT_HEIGHT = 96;
const MINIMUM_MARK_HEIGHT = 12;
const MARK_WIDTH = 6;
const NEXT_MARK_WIDTH = 10;
const SIDE_MARGIN = SPACING.lg + SPACING.sm;
const REPS_CHARACTER_WIDTH = 9;
const REPS_PADDING = 8;
const LABEL_WIDTH = 48;
const DASH_HEIGHT = 10;
const DASH_GAP = 6;
const MINOR_STEPS_PER_MAJOR = 10;
const MAJOR_TICK_HEIGHT = 18;
const MINOR_TICK_HEIGHT = 9;

type ScaleMark = {
  weight: number;
  loggedReps: number[];
  /** 0 while the reps are not typed yet: the mark is drawn, but adds nothing to the label. */
  nextReps: number | undefined;
  highestReps: number;
  labelWidth: number;
  center: number;
};

type MarkLayout = {
  sets: ScaleSet[];
  nextSet: ScaleSet | undefined;
  plotWidth: number;
  toPosition: (weight: number) => number;
};

const layOutMarks = ({ sets, nextSet, plotWidth, toPosition }: MarkLayout): ScaleMark[] => {
  const allSets = nextSet ? [...sets, nextSet] : sets;
  const weights = new Set(allSets.map(({ weight }) => weight));
  return [...weights].map((weight) => {
    const loggedReps = sets.filter((set) => set.weight === weight).map(({ reps }) => reps);
    const nextReps = nextSet?.weight === weight ? nextSet.reps : undefined;
    const allReps = nextReps ? [...loggedReps, nextReps] : loggedReps;
    const labelWidth = allReps.join(', ').length * REPS_CHARACTER_WIDTH + REPS_PADDING;
    // Centered on the mark, except where that would leave the screen.
    const center = Math.min(
      Math.max(toPosition(weight), labelWidth / 2 - SIDE_MARGIN),
      plotWidth + SIDE_MARGIN - labelWidth / 2,
    );
    const highestReps = Math.max(0, ...allReps);
    return { weight, loggedReps, nextReps, highestReps, labelWidth, center };
  });
};

// The next set matters most, then the heaviest. The list of sets has the reps left out here.
const compareImportance = (first: ScaleMark, second: ScaleMark): number =>
  Number(second.nextReps !== undefined) - Number(first.nextReps !== undefined) ||
  second.weight - first.weight;

/** Hidden from screen readers: the list of sets says the same thing in words. */
export const WeightScale: FC<WeightScaleProps> = ({ sets, nextSet, rangeWeights }) => {
  const { theme } = useSettings();
  const [width, setWidth] = useState(0);
  const { start, end, majorStep } = getScaleRange(rangeWeights);
  const toPosition = (weight: number) =>
    Math.min(Math.max((weight - start) / (end - start), 0), 1) * width;

  const marks = layOutMarks({ sets, nextSet, plotWidth: width, toPosition });
  const highestReps = Math.max(1, ...marks.map((mark) => mark.highestReps));
  const toHeight = (reps: number) =>
    Math.max(MINIMUM_MARK_HEIGHT, (reps / highestReps) * PLOT_HEIGHT);
  const labels = pickVisibleLabels(
    marks.filter((mark) => mark.highestReps > 0).sort(compareImportance),
  );
  // A label wider than its mark may have to clear a taller neighbor.
  const getLabelBottom = (label: ScaleMark) =>
    Math.max(
      ...marks
        .filter(
          ({ weight }) =>
            Math.abs(toPosition(weight) - label.center) < (label.labelWidth + NEXT_MARK_WIDTH) / 2,
        )
        .map((mark) => toHeight(mark.highestReps)),
    );
  const tickCount = ((end - start) / majorStep) * MINOR_STEPS_PER_MAJOR;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.scale}
    >
      <View style={styles.plot} onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}>
        {Array.from({ length: tickCount + 1 }, (_, index) => (
          <View
            key={index}
            style={[
              styles.tick,
              {
                left: (index / tickCount) * width,
                height: index % MINOR_STEPS_PER_MAJOR === 0 ? MAJOR_TICK_HEIGHT : MINOR_TICK_HEIGHT,
                backgroundColor: theme.mutedText,
              },
            ]}
          />
        ))}
        {marks.map(({ weight, loggedReps, nextReps }) => (
          <Fragment key={weight}>
            {loggedReps.length > 0 && (
              <LoggedMark position={toPosition(weight)} height={toHeight(Math.max(...loggedReps))} />
            )}
            {nextReps !== undefined && (
              <NextMark position={toPosition(weight)} height={toHeight(nextReps)} />
            )}
          </Fragment>
        ))}
        {labels.map((label) => (
          <AppText
            key={label.weight}
            bold
            numberOfLines={1}
            maxFontSizeMultiplier={1}
            style={[
              styles.reps,
              {
                left: label.center - label.labelWidth / 2,
                bottom: getLabelBottom(label),
                width: label.labelWidth,
              },
            ]}
          >
            {label.loggedReps.join(', ')}
            {label.nextReps ? (
              <AppText bold color="accent" maxFontSizeMultiplier={1}>
                {label.loggedReps.length > 0 ? `, ${label.nextReps}` : label.nextReps}
              </AppText>
            ) : null}
          </AppText>
        ))}
      </View>
      <View style={[styles.baseline, { backgroundColor: theme.text }]} />
      <View style={styles.labels}>
        {Array.from({ length: (end - start) / majorStep + 1 }, (_, index) => (
          <AppText
            key={index}
            size="small"
            color="mutedText"
            maxFontSizeMultiplier={1.2}
            style={[styles.label, { left: toPosition(start + index * majorStep) - LABEL_WIDTH / 2 }]}
          >
            {start + index * majorStep}
          </AppText>
        ))}
      </View>
    </View>
  );
};

type MarkProps = { position: number; height: number };

const LoggedMark: FC<MarkProps> = ({ position, height }) => {
  const { theme } = useSettings();
  return (
    <View
      style={[
        styles.mark,
        {
          left: position - MARK_WIDTH / 2,
          width: MARK_WIDTH,
          height,
          backgroundColor: theme.text,
        },
      ]}
    />
  );
};

const NextMark: FC<MarkProps> = ({ position, height }) => {
  const { theme } = useSettings();
  const dashCount = Math.ceil(height / (DASH_HEIGHT + DASH_GAP));
  return (
    <View style={[styles.mark, styles.nextMark, { left: position - NEXT_MARK_WIDTH / 2, height }]}>
      {Array.from({ length: dashCount }, (_, index) => (
        <View key={index} style={[styles.dash, { backgroundColor: theme.accent }]} />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  scale: { marginHorizontal: -SPACING.lg },
  // Leaves room above the tallest mark for its label.
  plot: { height: PLOT_HEIGHT + SPACING.xl, marginHorizontal: SIDE_MARGIN },
  tick: { position: 'absolute', bottom: 0, width: 1 },
  mark: { position: 'absolute', bottom: 0 },
  // Cuts the top dash, or the mark would look like more reps than it stands for.
  nextMark: {
    width: NEXT_MARK_WIDTH,
    gap: DASH_GAP,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  reps: { position: 'absolute', textAlign: 'center' },
  dash: { height: DASH_HEIGHT },
  baseline: { height: RULE_WIDTH },
  labels: { height: 24, marginTop: SPACING.xs, marginHorizontal: SIDE_MARGIN },
  label: { position: 'absolute', width: LABEL_WIDTH, textAlign: 'center' },
});
