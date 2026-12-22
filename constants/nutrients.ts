export const NUTRIENT_TYPE_KEYS = [
  'caffeine',
  'spermidine',
  'ergothioneine',
  'coq10',
  'lutein_zeaxanthin',
  'lycopene',
] as const;

export type NutrientType = (typeof NUTRIENT_TYPE_KEYS)[number];

export const isNutrientTargetTag = (tag: string): tag is NutrientType =>
  NUTRIENT_TYPE_KEYS.includes(tag as NutrientType);
