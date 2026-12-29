export type ScaleRange = { start: number; end: number; majorStep: number };

const EMPTY_RANGE: ScaleRange = { start: 0, end: 100, majorStep: 20 };
const MAX_MAJOR_STEPS = 5;

/** Picks the finest round step that shows every weight with some room on both sides. */
export const getScaleRange = (weights: number[]): ScaleRange => {
  if (weights.length === 0) {
    return EMPTY_RANGE;
  }
  const lowest = Math.min(...weights);
  const highest = Math.max(...weights);

  for (let magnitude = 10; ; magnitude *= 10) {
    for (const multiple of [1, 2, 5]) {
      const majorStep = magnitude * multiple;
      const start = Math.max(0, Math.floor(lowest / majorStep) - 1) * majorStep;
      const end = (Math.ceil(highest / majorStep) + 1) * majorStep;
      if ((end - start) / majorStep <= MAX_MAJOR_STEPS) {
        return { start, end, majorStep };
      }
    }
  }
};

/** The first label wins an overlap, so the most important ones have to come first. */
export const pickVisibleLabels = <Label extends { center: number; labelWidth: number }>(
  labels: Label[],
): Label[] => {
  const visibleLabels: Label[] = [];
  for (const label of labels) {
    const overlaps = visibleLabels.some(
      ({ center, labelWidth }) =>
        Math.abs(center - label.center) < (labelWidth + label.labelWidth) / 2,
    );
    if (!overlaps) {
      visibleLabels.push(label);
    }
  }
  return visibleLabels;
};
