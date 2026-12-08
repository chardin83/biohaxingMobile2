import type { TipProgressItem } from '@/src/context/storage/nutrition/nutritionTypes';

export const getTipProgressKey = (tip: TipProgressItem): string => `${tip.tipId}|${tip.period}`;