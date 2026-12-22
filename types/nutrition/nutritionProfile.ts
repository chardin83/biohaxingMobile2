import { type AminoAcidType } from '@/constants/aminoAcids';
import { type FiberSubtype, type FiberType } from '@/constants/fiber';
import { type MineralType } from '@/constants/minerals';
import { type PolyphenolType } from '@/constants/polyphenols';
import { type VitaminType } from '@/constants/vitamins';
import { type MicrobiomeSupportEntry } from '@/types/microbiome';

export type SaltIngredient = 'mineral_salt' | 'potassium_chloride' | 'iodized_salt';

export type NutritionComposition = {
  // Stored per 100g edible portion.
  // Unit conventions:
  // - calories: kcal
  // - protein/carbohydrates/fat/fiber/fiberByType/fiberSubtypeTotals: grams
  // - vitaminsByType/mineralsByType/aminoAcidsByType: milligrams (mg)
  //   Example: vitamin_a: 0.0035 means 0.0035 mg (= 3.5 mcg)
  // - polyphenolByType: milligrams (mg)
  // - caffeineMg: milligrams (mg), for foods as well as drinks
  protein: number;
  calories: number;
  carbohydrates: number;
  sugarsGrams?: number;
  addedSugarGrams?: number;
  saltGrams?: number;
  saltIngredients?: SaltIngredient[];
  fat: number;
  fiber: number;
  // Dimensionless index (glucose = 100); never scale by portion size.
  glycemicIndex?: number;
  // Percentage of logged carbohydrates with known GI, for aggregate summaries.
  glycemicIndexCoverage?: number;
  // True when the catalog GI uses a related preparation/product as a proxy.
  glycemicIndexIsEstimate?: boolean;
  caffeineMg?: number;
  spermidineMg?: number;
  ergothioneineMg?: number;
  alcoholGrams?: number;
  fiberByType?: Partial<Record<FiberType, number>>;
  fiberSubtypeTotals?: Partial<Record<FiberSubtype, number>>;
  polyphenolByType?: Partial<Record<PolyphenolType, number>>;
  // Milligrams. USDA reports lutein and zeaxanthin together.
  carotenoidsByType?: Partial<Record<'lutein_zeaxanthin' | 'beta_carotene' | 'alpha_carotene' | 'lycopene' | 'beta_cryptoxanthin', number>>;
  vitaminsByType?: Partial<Record<VitaminType, number>>;
  vitaminLikeByType?: Partial<Record<'coq10', number>>; // Milligrams.
  aminoAcidsByType?: Partial<Record<AminoAcidType, number>>;
  mineralsByType?: Partial<Record<MineralType, number>>;
  microbiomeSupport?: MicrobiomeSupportEntry[];
};
