import { parseLocalDate, type LocalDate } from './localDate.ts';

export type ChartEntry = { date: LocalDate; value: number };
type ChartPoint = { x: number; y: number };

// Entries are placed by date, so a month without training keeps its width on the chart.
// Screen y grows downward, so the highest value gets y = 0.
export const layOutChartPoints = (
  entries: ChartEntry[],
  width: number,
  height: number,
): ChartPoint[] => {
  const values = entries.map(({ value }) => value);
  const minimum = Math.min(...values);
  const range = Math.max(...values) - minimum;
  const times = entries.map(({ date }) => parseLocalDate(date).getTime());
  const duration = times[times.length - 1] - times[0];

  return entries.map(({ value }, index) => ({
    x: duration === 0 ? width / 2 : ((times[index] - times[0]) / duration) * width,
    y: range === 0 ? height / 2 : (1 - (value - minimum) / range) * height,
  }));
};
