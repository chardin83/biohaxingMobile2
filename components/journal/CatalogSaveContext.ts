import { createContext } from 'react';

import type { useSaveNutritionProduct } from '@/hooks/nutrition/useSaveNutritionProduct';

export type SaveCatalogFood = ReturnType<typeof useSaveNutritionProduct>;
export const CatalogSaveContext = createContext<SaveCatalogFood | undefined>(undefined);
