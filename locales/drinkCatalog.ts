import type { ImageSourcePropType } from 'react-native';

import type { NutritionData } from '@/app/context/storage/nutrition/nutritionTypes';
import type { MineralType } from '@/constants/minerals';
import type { PolyphenolType } from '@/constants/polyphenols';
import type { VitaminType } from '@/constants/vitamins';
import type { DrinkType } from '@/services/gptServices';
import type { BarcodeProduct } from '@/services/openFoodFacts';
import { hasCaffeine } from '@/utils/drinkCaffeine';
import { scaleBarcodeMicronutrients } from '@/utils/openFoodFactsMicronutrients';

const DRINK_IMAGES: Record<DrinkType, ImageSourcePropType> = {
  water: require('@/assets/images/drinks/water.png'),
  coffee: require('@/assets/images/drinks/coffee.png'),
  coffee_with_milk: require('@/assets/images/drinks/coffeeWithMilk.png'),
  tea: require('@/assets/images/drinks/tea.png'),
  tea_with_milk: require('@/assets/images/drinks/teaWithMilk.png'),
  soft_drink: require('@/assets/images/drinks/softDrink.png'),
  sugar_free_soft_drink: require('@/assets/images/drinks/softDrink.png'),
  energy_drink: require('@/assets/images/drinks/energyDrink.png'),
  sugar_free_energy_drink: require('@/assets/images/drinks/energyDrink.png'),
  juice: require('@/assets/images/drinks/juice.png'),
  milk: require('@/assets/images/drinks/milk.png'),
  oat_drink: require('@/assets/images/drinks/oatDrink.png'),
  almond_drink: require('@/assets/images/drinks/oatDrink.png'),
  red_wine: require('@/assets/images/drinks/redWine.png'),
  white_wine: require('@/assets/images/drinks/whiteWine.png'),
  beer: require('@/assets/images/drinks/beer.png'),
  spirits: require('@/assets/images/drinks/spirits.png'),
  oak_aged_spirits: require('@/assets/images/drinks/spirits.png'),
  drink: require('@/assets/images/drinks/drink.png'),
};

export const DRINK_TYPES = Object.keys(DRINK_IMAGES) as DrinkType[];

export const getDrinkImage = (type: DrinkType): ImageSourcePropType => DRINK_IMAGES[type];

type DrinkNutritionPer100ml = {
  calories: number;
  protein: number;
  carbohydrates: number;
  fat: number;
  fiber: number;
};

type DrinkDefaults = {
  glycemicIndex?: number;
  glycemicIndexIsEstimate?: boolean;
  amountMl: number;
  per100ml: DrinkNutritionPer100ml;
  polyphenolsMgPer100ml?: Partial<Record<PolyphenolType, number>>;
  caffeineMgPer100ml?: number;
  sugarsGramsPer100ml?: number;
  addedSugarGramsPer100ml?: number;
  vitaminsMgPer100ml?: Partial<Record<VitaminType, number>>;
  mineralsMgPer100ml?: Partial<Record<MineralType, number>>;
  alcoholPercent?: number;
};

const n = (calories: number, protein: number, carbohydrates: number, fat: number, fiber = 0): DrinkNutritionPer100ml => ({
  calories,
  protein,
  carbohydrates,
  fat,
  fiber,
});

// Approximate typical values per 100 ml and a common serving size.
// Caffeine estimates: https://www.efsa.europa.eu/en/topics/topic/caffeine
type DrinkWithMilk = 'coffee_with_milk' | 'tea_with_milk';

const DRINK_DEFAULTS: Record<Exclude<DrinkType, DrinkWithMilk>, DrinkDefaults> = {
  water: { amountMl: 250, per100ml: n(0, 0, 0, 0), sugarsGramsPer100ml: 0 },
  coffee: {
    amountMl: 200,
    per100ml: n(1, 0.1, 0, 0),
    sugarsGramsPer100ml: 0, // USDA FDC 171890, plain brewed coffee.
    caffeineMgPer100ml: 45,
    polyphenolsMgPer100ml: { polyphenols_total: 200, chlorogenic_acids: 150, phenolic_acids: 170 },
  },
  tea: {
    amountMl: 250,
    per100ml: n(1, 0, 0.2, 0),
    sugarsGramsPer100ml: 0, // USDA FDC 173227, plain brewed black tea.
    caffeineMgPer100ml: 50 / 2.2,
    polyphenolsMgPer100ml: { polyphenols_total: 110, flavonoids_total: 80, flavanols: 60, catechins: 40 },
  },
  // GI reference: soda mean, Atkinson et al. 2008, Table 1 (glucose = 100).
  // https://doi.org/10.2337/dc08-1239. Generic reference, not every brand/formulation.
  // Sugar reference: Coca-Cola Original Taste, 10.6 g per 100 ml.
  // https://www.coca-cola.com/se/sv/brands/coca-cola
  soft_drink: { amountMl: 330, per100ml: n(42, 0, 10.6, 0), sugarsGramsPer100ml: 10.6, glycemicIndex: 59, glycemicIndexIsEstimate: true },
  // Coca-Cola Zero Sugar label baseline: 0.3 kcal and 0 g carbs per 100 ml.
  // https://www.coca-cola.com/se/sv/brands/coca-cola
  // GI is not applicable to these zero-carb defaults; do not assign numeric zero.
  sugar_free_soft_drink: { amountMl: 330, per100ml: n(0.3, 0, 0, 0), sugarsGramsPer100ml: 0 },
  // Red Bull Original: 27 g sugars per 250 ml.
  // https://www.redbull.com/se-sv/energydrink/products/red-bull-energy-drink-ingredients-list
  energy_drink: { amountMl: 250, per100ml: n(45, 0, 11, 0), sugarsGramsPer100ml: 10.8, caffeineMgPer100ml: 32 },
  // Red Bull AG Sugarfree label baseline: 3 kcal, 0 g carbs, 32 mg caffeine/100 ml.
  // https://cdn-s1.lyreco.com/staticswebshop/sds/ITCH/1249411.pdf
  sugar_free_energy_drink: { amountMl: 250, per100ml: n(3, 0, 0, 0), sugarsGramsPer100ml: 0, caffeineMgPer100ml: 32 },
  // Orange juice GI mean, Atkinson 2008 Table 1; proxy for unspecified juice.
  juice: {
    glycemicIndex: 50,
    glycemicIndexIsEstimate: true,
    amountMl: 200,
    per100ml: n(45, 0.5, 10.5, 0.1, 0.2),
    sugarsGramsPer100ml: 8.4, // USDA FDC 169098, raw orange juice, 100 g ≈ 100 ml.
    polyphenolsMgPer100ml: { polyphenols_total: 70, flavonoids_total: 45 },
  },
  // Semi-skimmed Arla milk GI 34, Henry et al. 2005, listed at https://glycemicindex.com/gi-search/.
  // Micronutrient reference: fortified Swedish semi-skimmed milk.
  // https://kund.arla.se/sortiment/produkt/arla-ko/farsk-mellanmjolk-15-15pct-1500ml-580147/
  milk: {
    glycemicIndex: 34,
    glycemicIndexIsEstimate: true,
    amountMl: 200,
    per100ml: n(46, 3.4, 4.8, 1.5),
    sugarsGramsPer100ml: 4.7,
    vitaminsMgPer100ml: { vitamin_d: 0.001 },
    // Sodium is estimated from the label's 0.09 g salt per 100 ml.
    mineralsMgPer100ml: { calcium: 124, phosphorus: 139, potassium: 160, sodium: 36, iodine: 0.022 },
  },
  // Livsmedelsverkets Livsmedelsdatabas (2026-07-01), per 100 g.
  // Approximate 100 g as 100 ml for these water-based drinks.
  // Havredryck fett 1,5% berikad: https://soknaringsinnehall.livsmedelsverket.se/Home/FoodDetails/700
  // GI proxy: calcium-enriched Vitasoy oat milk (Sydney University GI Research Service).
  // https://glycemicindex.com/gi-search/
  oat_drink: {
    glycemicIndex: 69,
    glycemicIndexIsEstimate: true,
    amountMl: 200,
    per100ml: n(48, 1, 7.1, 1.5, 0.8),
    sugarsGramsPer100ml: 3.4,
    addedSugarGramsPer100ml: 0,
    vitaminsMgPer100ml: { vitamin_b1: 0.03, vitamin_b2: 0.29, vitamin_b3: 0.08, vitamin_b12: 0.00038, vitamin_d: 0.00132, vitamin_e: 0.6 },
    mineralsMgPer100ml: { calcium: 125, iodine: 0.02, phosphorus: 65, potassium: 102, sodium: 44, zinc: 0.1 },
  },
  // Mandeldryck osötad berikad: https://soknaringsinnehall.livsmedelsverket.se/Home/FoodDetails/6903
  almond_drink: {
    amountMl: 200,
    per100ml: n(15, 0, 1, 1.2, 0.3),
    sugarsGramsPer100ml: 0.1,
    addedSugarGramsPer100ml: 0,
    vitaminsMgPer100ml: { vitamin_b2: 0.24, vitamin_b9: 0.0017, vitamin_b12: 0.0003, vitamin_c: 0.1, vitamin_d: 0.00065, vitamin_e: 2.9 },
    mineralsMgPer100ml: { calcium: 150, iodine: 0.0002, iron: 0.1, magnesium: 9, phosphorus: 75, potassium: 16, selenium: 0.0001, sodium: 48, zinc: 0.1 },
  },
  red_wine: {
    alcoholPercent: 12.5,
    amountMl: 150,
    per100ml: n(85, 0.1, 2.6, 0),
    sugarsGramsPer100ml: 0.62, // USDA FDC 173190, red table wine, 100 g ≈ 100 ml.
    polyphenolsMgPer100ml: { polyphenols_total: 220, flavonoids_total: 90, anthocyanins: 25, flavanols: 30, phenolic_acids: 40, ellagitannins: 8 },
  },
  white_wine: {
    alcoholPercent: 12,
    amountMl: 150,
    per100ml: n(82, 0.1, 2.6, 0),
    sugarsGramsPer100ml: 0.96, // USDA FDC 174837, white table wine, 100 g ≈ 100 ml.
    polyphenolsMgPer100ml: { polyphenols_total: 25, phenolic_acids: 15, ellagitannins: 2 },
  },
  beer: {
    alcoholPercent: 5,
    amountMl: 330,
    per100ml: n(43, 0.5, 3.6, 0),
    sugarsGramsPer100ml: 0, // USDA FDC 168746, regular beer.
    polyphenolsMgPer100ml: { polyphenols_total: 40, phenolic_acids: 15, flavonoids_total: 10 },
  },
  spirits: { alcoholPercent: 40, amountMl: 40, per100ml: n(231, 0, 0, 0), sugarsGramsPer100ml: 0 }, // USDA FDC 174815.,
  // USDA FDC 174819, whiskey used as a reference, 100 g ≈ 100 ml.
  oak_aged_spirits: {
    alcoholPercent: 40,
    amountMl: 40,
    per100ml: n(235, 0, 0.1, 0),
    sugarsGramsPer100ml: 0.1,
    polyphenolsMgPer100ml: { polyphenols_total: 5, ellagitannins: 3 },
  },
  drink: { amountMl: 200, per100ml: n(40, 0, 10, 0) },
};

const scaleDrinkNutrients = <T extends string>(values: Partial<Record<T, number>> | undefined, fraction: number) =>
  values && Object.fromEntries(Object.entries(values).map(([key, value]) => [key, (value as number) * fraction]));

function getDrinkDefaults(type: DrinkType, amountMl?: number, milkAmountMl = 30): DrinkDefaults & { milkAmountMl?: number } {
  if (type !== 'coffee_with_milk' && type !== 'tea_with_milk') return DRINK_DEFAULTS[type];

  const base = DRINK_DEFAULTS[type === 'coffee_with_milk' ? 'coffee' : 'tea'];
  const milk = DRINK_DEFAULTS.milk;
  const total = amountMl ?? base.amountMl;
  const milkVolume = Math.min(Math.max(0, total), Math.max(0, milkAmountMl));
  const milkFraction = total > 0 ? milkVolume / total : 0;
  const baseFraction = 1 - milkFraction;
  const mix = (key: keyof DrinkNutritionPer100ml) => base.per100ml[key] * baseFraction + milk.per100ml[key] * milkFraction;

  return {
    amountMl: total,
    milkAmountMl: milkVolume,
    per100ml: n(mix('calories'), mix('protein'), mix('carbohydrates'), mix('fat'), mix('fiber')),
    caffeineMgPer100ml: (base.caffeineMgPer100ml ?? 0) * baseFraction,
    sugarsGramsPer100ml: (base.sugarsGramsPer100ml ?? 0) * baseFraction + (milk.sugarsGramsPer100ml ?? 0) * milkFraction,
    polyphenolsMgPer100ml: scaleDrinkNutrients(base.polyphenolsMgPer100ml, baseFraction),
    vitaminsMgPer100ml: milkVolume > 0 ? scaleDrinkNutrients(milk.vitaminsMgPer100ml, milkFraction) : undefined,
    mineralsMgPer100ml: milkVolume > 0 ? scaleDrinkNutrients(milk.mineralsMgPer100ml, milkFraction) : undefined,
  };
}

export const getDrinkProduct = (type: DrinkType, name: string, totalMl?: number, milkMl?: number): BarcodeProduct => {
  const {
    amountMl,
    milkAmountMl,
    per100ml,
    polyphenolsMgPer100ml,
    caffeineMgPer100ml,
    sugarsGramsPer100ml,
    addedSugarGramsPer100ml,
    vitaminsMgPer100ml,
    mineralsMgPer100ml,
    alcoholPercent,
    glycemicIndex,
    glycemicIndexIsEstimate,
  } = getDrinkDefaults(type, totalMl, milkMl);

  return {
    barcode: '',
    name,
    quantityValue: amountMl,
    quantityUnit: 'ml',
    productType: 'drink',
    drinkType: type,
    ...(milkAmountMl !== undefined && { milkAmountMl }),
    alcoholPercent,
    caffeinated: milkAmountMl === undefined ? hasCaffeine({ type }) : (caffeineMgPer100ml ?? 0) > 0,
    fromCatalog: true,
    nutrition: {
      glycemicIndex,
      glycemicIndexIsEstimate,
      caloriesPer100g: per100ml.calories,
      proteinPer100g: per100ml.protein,
      carbohydratesPer100g: per100ml.carbohydrates,
      fatPer100g: per100ml.fat,
      fiberPer100g: per100ml.fiber,
      alcoholGramsPer100g: (alcoholPercent ?? 0) * 0.789,
      caffeineMgPer100g: caffeineMgPer100ml ?? 0,
      polyphenolsMgPer100g: polyphenolsMgPer100ml,
      sugarsPer100g: sugarsGramsPer100ml,
      addedSugarsPer100g: addedSugarGramsPer100ml,
      ...(vitaminsMgPer100ml && { vitaminsMgPer100g: vitaminsMgPer100ml }),
      ...(mineralsMgPer100ml && { mineralsMgPer100g: mineralsMgPer100ml }),
    },
  };
};

export const getDrinkNutritionData = (type: DrinkType, name: string, amountMl?: number, milkAmountMl?: number): NutritionData => {
  const {
    amountMl: defaultAmountMl,
    per100ml,
    polyphenolsMgPer100ml,
    caffeineMgPer100ml,
    sugarsGramsPer100ml,
    addedSugarGramsPer100ml,
    vitaminsMgPer100ml,
    mineralsMgPer100ml,
    alcoholPercent,
    glycemicIndex,
    glycemicIndexIsEstimate,
  } = getDrinkDefaults(type, amountMl, milkAmountMl);
  const factor = (amountMl ?? defaultAmountMl) / 100;
  const round1 = (value: number) => Math.round(value * 10) / 10;

  return {
    name,
    ...scaleBarcodeMicronutrients({ vitaminsMgPer100g: vitaminsMgPer100ml, mineralsMgPer100g: mineralsMgPer100ml }, factor),
    glycemicIndex,
    glycemicIndexIsEstimate,
    calories: Math.round(per100ml.calories * factor),
    alcoholGrams: round1((alcoholPercent ?? 0) * 0.789 * factor),
    caffeineMg: Math.round((caffeineMgPer100ml ?? 0) * factor),
    protein: round1(per100ml.protein * factor),
    carbohydrates: round1(per100ml.carbohydrates * factor),
    sugarsGrams: sugarsGramsPer100ml === undefined ? undefined : sugarsGramsPer100ml * factor,
    addedSugarGrams: addedSugarGramsPer100ml === undefined ? undefined : addedSugarGramsPer100ml * factor,
    fat: round1(per100ml.fat * factor),
    fiber: round1(per100ml.fiber * factor),
    ...(polyphenolsMgPer100ml && {
      polyphenolByType: Object.fromEntries(Object.entries(polyphenolsMgPer100ml).map(([key, value]) => [key, value * factor])),
    }),
  };
};
