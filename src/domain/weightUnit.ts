export const WEIGHT_UNITS = ['kg', 'lb'] as const;
export type WeightUnit = (typeof WEIGHT_UNITS)[number];

export const getOtherUnit = (unit: WeightUnit): WeightUnit => (unit === 'kg' ? 'lb' : 'kg');

/** The smallest change most gyms allow: the lightest plate on both sides. */
export const WEIGHT_STEPS: Record<WeightUnit, number> = { kg: 2.5, lb: 5 };

const KILOGRAMS_PER_POUND = 0.45359237;

export const toKilograms = (weight: number, unit: WeightUnit): number =>
  unit === 'kg' ? weight : weight * KILOGRAMS_PER_POUND;

export const fromKilograms = (weightKg: number, unit: WeightUnit): number =>
  unit === 'kg' ? weightKg : weightKg / KILOGRAMS_PER_POUND;
