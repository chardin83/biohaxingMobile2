import enTips from '@/locales/en/tips.json';
import { microbiome } from '@/locales/microbiome';
import svTips from '@/locales/sv/tips.json';
import { tips } from '@/locales/tips';
import { hasNamedMicrobiomeSupport } from '@/types/microbiome';
import { USDA_FOOD_NUTRIENT_PROFILES, USDA_FOOD_SOURCES } from '@/types/nutrition/foodCatalog';
import { FOOD_SUPPLEMENTARY_PROFILES } from '@/types/nutrition/foodCatalogSupplementary';
import { FOOD_IMAGES, FOOD_NUTRIENT_PROFILES } from '@/types/nutrition/foodProfiles';
import { addNutritionServings } from '@/utils/addCatalogDrinkNutrition';
import { findCatalogFoodKey, getBarcodeFoodImage, getFoodProduct } from '@/utils/foodProduct';
import { getMicrobiomeFoods, getMicrobiomeTips, getTipsForFood } from '@/utils/microbiomeTips';
import { scaleNutritionComposition } from '@/utils/nutritionComposition';

it('keeps complementary estimates outside USDA records', () => {
  const allowed = new Set([
    'preparation',
    'calories',
    'protein',
    'carbohydrates',
    'sugarsGrams',
    'fat',
    'fiber',
    'carotenoidsByType',
    'vitaminsByType',
    'mineralsByType',
    'aminoAcidsByType',
    'fiberByType',
    'caffeineMg',
    'alcoholGrams',
  ]);
  for (const record of Object.values(USDA_FOOD_NUTRIENT_PROFILES)) {
    expect(Object.keys(record).every(key => allowed.has(key))).toBe(true);
  }
  expect(FOOD_SUPPLEMENTARY_PROFILES.garlic.fiberSubtypeTotals?.inulin_type_fructans).toBe(12.5);
  expect(USDA_FOOD_NUTRIENT_PROFILES.garlic).not.toHaveProperty('fiberSubtypeTotals');
  expect(USDA_FOOD_SOURCES.broccoli.ndbNumber).toBe(11090);
  expect(USDA_FOOD_NUTRIENT_PROFILES.broccoli.preparation).toBe('raw');
  expect(FOOD_SUPPLEMENTARY_PROFILES.broccoli).toBeDefined();
});
it('retains USDA nutrients and supplementary values when creating a catalog product', () => {
  const garlic = getFoodProduct('garlic', 'Garlic');
  expect(garlic.composition?.calories).toBe(USDA_FOOD_NUTRIENT_PROFILES.garlic.calories);
  expect(garlic.composition?.vitaminsByType).toEqual(USDA_FOOD_NUTRIENT_PROFILES.garlic.vitaminsByType);
  expect(garlic.composition?.fiberSubtypeTotals).toEqual(FOOD_SUPPLEMENTARY_PROFILES.garlic.fiberSubtypeTotals);
  expect(garlic.composition).not.toHaveProperty('sulfurRichVegetable');
  expect(garlic.servings).toEqual(FOOD_NUTRIENT_PROFILES.garlic.defaultServings);
});

it('uses imported USDA values and correct units for kale and chard', () => {
  expect(USDA_FOOD_SOURCES.kale.ndbNumber).toBe(11233);
  expect(USDA_FOOD_SOURCES.chard.ndbNumber).toBe(11147);
  expect(USDA_FOOD_NUTRIENT_PROFILES.kale.vitaminsByType.vitamin_c).toBe(93.4);
  expect(USDA_FOOD_NUTRIENT_PROFILES.chard.vitaminsByType.vitamin_c).toBe(30);
  expect(USDA_FOOD_NUTRIENT_PROFILES.chard.vitaminsByType.vitamin_k).toBe(0.83);
  expect(FOOD_NUTRIENT_PROFILES.kale.vitaminsByType?.vitamin_b7).toBe(FOOD_SUPPLEMENTARY_PROFILES.kale.vitaminsByType.vitamin_b7);
  expect(FOOD_NUTRIENT_PROFILES.kale.aminoAcidsByType?.glutamine).toBe(330);
});
it('keeps supplementary nutrients only where the matched USDA record has no value', () => {
  for (const [key, source] of Object.entries(USDA_FOOD_NUTRIENT_PROFILES)) {
    const extra = FOOD_SUPPLEMENTARY_PROFILES[key as keyof typeof FOOD_SUPPLEMENTARY_PROFILES] as Record<string, unknown>;
    for (const [field, amount] of Object.entries(source)) {
      if (typeof amount === 'object') {
        const remaining = (extra[field] ?? {}) as Record<string, unknown>;
        for (const nutrient of Object.keys(amount)) expect(remaining).not.toHaveProperty(nutrient);
      } else {
        expect(extra).not.toHaveProperty(field);
      }
    }
  }
});
it('deep-merges sourced nutrients while retaining the unverified missing groups', () => {
  expect(FOOD_NUTRIENT_PROFILES.kale.vitaminsByType).toMatchObject(USDA_FOOD_NUTRIENT_PROFILES.kale.vitaminsByType);
  expect(FOOD_NUTRIENT_PROFILES.kale.fiberByType?.fiber_total).toBe(4.1);
  expect(FOOD_NUTRIENT_PROFILES.kale.fiberByType?.fiber_fermentable).toBe(0.9);
  expect(USDA_FOOD_NUTRIENT_PROFILES.blackCurrants).not.toHaveProperty('fiber');
  expect(FOOD_NUTRIENT_PROFILES.blackCurrants.fiber).toBe(FOOD_SUPPLEMENTARY_PROFILES.blackCurrants.fiber);
});

it('makes cooked cooled pasta available as a catalog food with servings and its image', () => {
  const pasta = getFoodProduct('cookedCooledPasta', 'Cooked and cooled pasta');
  expect(FOOD_SUPPLEMENTARY_PROFILES.cookedCooledPasta).toBeDefined();
  expect(pasta.fromCatalog).toBe(true);
  expect(pasta.productType).toBe('food');
  expect(pasta.quantityValue).toBe(100);
  expect(pasta.quantityUnit).toBe('g');
  expect(pasta.servings?.map(serving => serving.grams)).toEqual([50, 100, 200]);
  expect(pasta.image).toBeTruthy();
  expect(pasta.composition?.calories).toBeGreaterThan(0);
  expect(pasta.composition?.fiberSubtypeTotals?.resistant_starch).toBe(1);
});

it('uses a boiled-potato baseline for cooled potatoes with an estimated chilled resistant-starch amount', () => {
  const potato = getFoodProduct('cookedCooledPotato', 'Cooked and cooled potato');
  expect(potato.composition).toMatchObject({
    calories: 87,
    protein: 1.9,
    carbohydrates: 20.1,
    fat: 0.1,
    fiber: 1.8,
    mineralsByType: { potassium: 379, magnesium: 22 },
  });
  expect(potato.composition?.fiberByType).toEqual({ fiber_total: 1.8, fiber_fermentable: 1.3 });
  expect(potato.composition?.fiberSubtypeTotals?.resistant_starch).toBe(1.3);
  expect(potato.image).toBeTruthy();
});

it('keeps jasmine and basmati as separate cooked baselines with a shared image', () => {
  const jasmine = getFoodProduct('cookedCooledJasmineRice', 'Jasmine');
  const basmati = getFoodProduct('cookedCooledBasmatiRice', 'Basmati');
  expect(jasmine.composition).toMatchObject({ calories: 115, protein: 2.4, carbohydrates: 25.7, fat: 0.2, fiber: 0 });
  expect(basmati.composition).toMatchObject({ calories: 115, protein: 3, carbohydrates: 25, fat: 0.3, fiber: 0.2 });
  expect(jasmine.image).toBeTruthy();
  expect(jasmine.image).toBe(basmati.image);
  for (const rice of [jasmine, basmati]) {
    expect(rice.fromCatalog).toBe(true);
    expect(rice.quantityValue).toBe(100);
    expect(rice.servings?.map(serving => serving.grams)).toEqual([50, 100, 200]);
    expect(rice.composition?.fiberSubtypeTotals?.resistant_starch).toBeGreaterThan(0);
  }
});

it.each([
  ['greenBanana', 2.8],
  ['cookedCooledPasta', 1],
  ['cookedCooledPotato', 1.3],
  ['cookedCooledJasmineRice', 0.74],
  ['cookedCooledBasmatiRice', 0.9],
] as const)('preserves resistant starch for %s through catalog product creation', (key, amount) => {
  const product = getFoodProduct(key, key);
  expect(product.composition?.fiberSubtypeTotals?.resistant_starch).toBe(amount);
  expect(product.composition?.fiberByType?.fiber_fermentable).toBeGreaterThanOrEqual(amount);
});

it('includes independent GI references without adding them to USDA data', () => {
  expect(FOOD_NUTRIENT_PROFILES.apples.glycemicIndex).toBe(36);
  expect(FOOD_NUTRIENT_PROFILES.orange.glycemicIndex).toBe(43);
  expect(FOOD_NUTRIENT_PROFILES.chickpeas.glycemicIndex).toBe(28);
  expect(FOOD_NUTRIENT_PROFILES.soybeans.glycemicIndex).toBe(16);
  expect(FOOD_NUTRIENT_PROFILES.kiwi.glycemicIndex).toBe(39);
  expect(FOOD_NUTRIENT_PROFILES.watermelon.glycemicIndex).toBe(76);
  expect(USDA_FOOD_NUTRIENT_PROFILES.apples).not.toHaveProperty('glycemicIndex');
  for (const key of ['beef', 'eggs', 'salmon', 'extraVirginOliveOil', 'potatoes'] as const) {
    expect(FOOD_NUTRIENT_PROFILES[key].glycemicIndex).toBeUndefined();
  }
});

it('preserves GI and preparation-proxy flags in catalog products and portions', () => {
  for (const [key, gi] of [
    ['cookedCooledJasmineRice', 89],
    ['cookedCooledBasmatiRice', 67],
    ['cookedCooledPasta', 49],
    ['cookedCooledPotato', 78],
  ] as const) {
    const product = getFoodProduct(key, key);
    expect(product.composition?.glycemicIndex).toBe(gi);
    expect(product.composition?.glycemicIndexIsEstimate).toBe(true);
    expect(scaleNutritionComposition(product.composition!, 2)).toMatchObject({ glycemicIndex: gi, glycemicIndexIsEstimate: true });
  }
});

it('matches branded barcode foods to catalog illustrations', () => {
  const product = { barcode: '1234567890123', nutrition: {} };
  expect(getBarcodeFoodImage({ ...product, name: 'Lazzat Basmati ris', brand: 'Lazzat' })).toBe(FOOD_IMAGES.cookedCooledBasmatiRice);
  expect(getBarcodeFoodImage({ ...product, name: 'Brand Extra virgin olive oil', brand: 'Brand' })).toBe(FOOD_IMAGES.extraVirginOliveOil);
  expect(getBarcodeFoodImage({ ...product, name: 'Okänd produkt' })).toBeUndefined();
});

it('exposes preparation on catalog profiles without assuming it for unspecified sources', () => {
  for (const key of ['potatoes', 'broccoli', 'blackCurrants', 'raspberries', 'strawberries', 'greenBanana', 'kingOysterMushrooms', 'oysterMushrooms'] as const) {
    expect(FOOD_NUTRIENT_PROFILES[key].preparation).toBe('raw');
  }
  expect(FOOD_NUTRIENT_PROFILES.chickpeas.preparation).toBe('boiled');
  expect(FOOD_NUTRIENT_PROFILES.chickenBreast.preparation).toBe('roasted');
  expect(FOOD_NUTRIENT_PROFILES.cookedCooledPotato.preparation).toBe('cooked_cooled');
  expect(FOOD_NUTRIENT_PROFILES.almonds.preparation).toBeUndefined();
});

it('matches grilled steak to the USDA whole-cut beef profile', () => {
  expect(USDA_FOOD_SOURCES.beef.ndbNumber).toBe(23278);
  expect(findCatalogFoodKey('Grillad biff', 'broiled', false)).toBe('beef');
  expect(findCatalogFoodKey('Steak', 'broiled', false)).toBe('beef');
  expect(findCatalogFoodKey('Biff', 'fried', false)).toBeUndefined();
  expect(findCatalogFoodKey('Nötfärsbiff', 'broiled', false)).toBeUndefined();
});

it('scales and combines the CoQ10 estimates from the tip portions', () => {
  const portions = [
    ['liver', 85, 12.5],
    ['sardines', 120, 6],
    ['mackerel', 120, 6],
    ['beef', 120, 3],
    ['boiledSpinach', 180, 2],
    ['boiledBroccoli', 150, 1],
  ] as const;
  const servings = portions.map(([key, grams, expected]) => {
    const composition = getFoodProduct(key, key).composition!;
    const serving = scaleNutritionComposition(composition, grams / 100);
    expect(serving.vitaminLikeByType?.coq10).toBeCloseTo(expected);
    return { ...serving, name: key };
  });
  const apple = { ...getFoodProduct('apples', 'Apple').composition!, name: 'Apple' };
  expect(addNutritionServings(apple, []).vitaminLikeByType).toBeUndefined();
  expect(addNutritionServings(apple, servings).vitaminLikeByType?.coq10).toBeCloseTo(30.5);
});

it('rematches broccoli using the corrected preparation', () => {
  expect(findCatalogFoodKey('Broccoli', 'boiled', false)).toBe('boiledBroccoli');
  expect(findCatalogFoodKey('Broccoli', 'boiled', true)).toBe('boiledBroccoli');
  expect(findCatalogFoodKey('Kokt broccoli', 'raw', false)).toBe('broccoli');
  expect(findCatalogFoodKey('Broccoli', 'steamed', false)).toBeUndefined();
  expect(findCatalogFoodKey('Broccolisoppa', 'boiled', false)).toBeUndefined();
  expect(findCatalogFoodKey('Jasminris', 'boiled', true)).toBe('cookedCooledJasmineRice');
});

it('tracks paprika colors separately while preserving one plant identity', () => {
  const profiles = FOOD_NUTRIENT_PROFILES;
  for (const [key, color, vitaminC] of [
    ['redBellPepper', 'red', 128],
    ['greenBellPepper', 'green', 80.4],
    ['yellowBellPepper', 'yellow', 184],
  ] as const) {
    expect(profiles[key]).toMatchObject({
      preparation: 'raw', plantName: 'bell pepper', vegetableColor: color,
      vitaminsByType: { vitamin_c: vitaminC },
    });
  }
  expect(findCatalogFoodKey('Gul paprika', 'raw', false)).toBe('yellowBellPepper');
  expect(findCatalogFoodKey('Paprika', 'raw', false)).toBeUndefined();
});

it('keeps bilberry micronutrients in mg and scales them to 150 g', () => {
  const product = getFoodProduct('bilberries', 'Skogsblåbär');
  expect(product.composition?.vitaminsByType).toMatchObject({ vitamin_a: 0.0085, vitamin_c: 8.1, vitamin_b9: 0.0102 });
  expect(product.composition?.mineralsByType).toMatchObject({ potassium: 86, iodine: 0.002, copper: 0.11 });
  const serving = scaleNutritionComposition(product.composition!, 1.5);
  expect(serving.vitaminsByType?.vitamin_b9).toBeCloseTo(0.0153, 6);
  expect(serving.mineralsByType?.iodine).toBeCloseTo(0.003, 6);
  expect(serving.mineralsByType?.potassium).toBe(129);
});

it('matches Swedish bilberries and scales each polyphenol independently for a 150 g serving', () => {
  for (const name of ['Blåbär', 'Skogsblåbär', 'Svenska blåbär', 'Bilberries']) {
    expect(findCatalogFoodKey(name, 'raw', false)).toBe('bilberries');
  }
  const product = getFoodProduct('bilberries', 'Skogsblåbär');
  expect(product.catalogTrackingGrams).toContain('blueberry_grams');
  expect(product.composition).toMatchObject({ calories: 53, fiber: 3.1 });
  const serving = scaleNutritionComposition(product.composition!, 1.5);
  expect(serving.polyphenolByType).toMatchObject({
    polyphenols_total: 1147.5,
    flavonoids_total: 1080,
    anthocyanins: 847.5,
    flavonols: 17.25,
    quercetin: 12,
    phenolic_acids: 67.5,
  });
  expect(serving.polyphenolByType?.chlorogenic_acids).toBeCloseTo(34.65);
});

it('keeps American blueberries separate while counting both berries towards the same goal', () => {
  for (const name of ['Amerikanska blåbär', 'Blueberries']) {
    expect(findCatalogFoodKey(name, 'raw', false)).toBe('blueberries');
  }
  expect(USDA_FOOD_SOURCES.blueberries.ndbNumber).toBe(9050);
  expect(Object.keys(FOOD_SUPPLEMENTARY_PROFILES.blueberries)).toEqual(
    expect.arrayContaining(['plantName', 'catalogTrackingGrams', 'polyphenolByType', 'defaultServings'])
  );
  for (const field of Object.keys(USDA_FOOD_NUTRIENT_PROFILES.blueberries)) {
    expect(FOOD_SUPPLEMENTARY_PROFILES.blueberries).not.toHaveProperty(field === 'fiberByType' ? 'fiberByType.fiber_total' : field);
  }
  const product = getFoodProduct('blueberries', 'Blueberries');
  expect(product.composition?.vitaminsByType?.vitamin_c).toBe(9.7);
  expect(product.composition).toMatchObject({ calories: 57, fiber: 2.4 });
  expect(product.catalogTrackingGrams).toContain('blueberry_grams');
  expect(product.plantName).not.toBe(FOOD_NUTRIENT_PROFILES.bilberries.plantName);
  expect(scaleNutritionComposition(product.composition!, 1.5).polyphenolByType).toMatchObject({
    polyphenols_total: 450,
    anthocyanins: 216.375,
    flavonols: 18.75,
    quercetin: 15,
    chlorogenic_acids: 105,
  });
});

it.each([
  { key: 'bilberries' as const, total: 4.65, pectin: 0.15 },
  { key: 'blueberries' as const, total: 3.6, pectin: 0.33 },
])('scales pectin for 150 g of $key without adding overlapping categories to total fiber', ({ key, total, pectin }) => {
  const serving = scaleNutritionComposition(getFoodProduct(key, key).composition!, 1.5);
  expect(serving.fiber).toBe(Math.round(total * 10) / 10);
  expect(serving.fiberByType?.fiber_total).toBeCloseTo(total);
  expect(serving.fiberSubtypeTotals?.pectin).toBeCloseTo(pectin);
  expect(serving.fiberByType?.fiber_gel_forming).toBeCloseTo(pectin);
  expect(serving.fiberByType?.fiber_fermentable).toBeCloseTo(pectin);
  if (key === 'bilberries') expect(serving.fiberSubtypeTotals?.cellulose).toBeCloseTo(1.365);
});

it('retains the named blueberry association once in a mixed meal without attributing it to bilberries', () => {
  const berries = getFoodProduct('blueberries', 'Blueberries');
  const serving = { ...scaleNutritionComposition(berries.composition!, 0.75), name: berries.name };
  const meal = addNutritionServings({ name: 'Meal', calories: 0, carbohydrates: 0, protein: 0, fat: 0, fiber: 0 }, [serving, serving]);
  expect(meal.microbiomeSupport).toHaveLength(3);
  expect(meal.microbiomeSupport).toContainEqual(expect.objectContaining({ microbe: 'Bifidobacterium', supportLevel: 'low' }));
  expect(meal.microbiomeSupport).toContainEqual(expect.objectContaining({ microbe: 'Akkermansia', supportLevel: 'low' }));
  expect(meal.microbiomeSupport?.filter(hasNamedMicrobiomeSupport)).toEqual([
    expect.objectContaining({ microbe: 'Faecalibacterium', supportLevel: 'medium', linkedNutrients: [] }),
    expect.objectContaining({ microbe: 'Bifidobacterium', supportLevel: 'low' }),
    expect.objectContaining({ microbe: 'Akkermansia', supportLevel: 'low' }),
  ]);
  expect(getFoodProduct('bilberries', 'Bilberries').composition?.microbiomeSupport).toEqual([
    expect.objectContaining({ microbe: 'Akkermansia', supportLevel: 'low', likelyFoods: ['bilberries'] }),
  ]);
});

it('shows Roseburia and Coprococcus for pomegranate', () => {
  const support = getFoodProduct('pomegranate', 'Pomegranate').composition?.microbiomeSupport;
  expect(support?.filter(hasNamedMicrobiomeSupport).map(entry => entry.microbe)).toEqual(
    expect.arrayContaining(['Roseburia', 'Coprococcus'])
  );
});

it('uses only registered microbiome IDs and sourced associations for the correct food', () => {
  const ids = new Set(microbiome.map(item => item.id));
  for (const [key, profile] of Object.entries(FOOD_NUTRIENT_PROFILES)) {
    for (const entry of profile.microbiomeSupport ?? []) {
      expect(entry.likelyFoods).toEqual([key]);
      expect(ids.has(entry.microbe)).toBe(true);
      expect(entry.rationale).toMatch(/https:\/\//);
    }
  }
});

it('provides pectin for every fruit counted by the pectin tip and keeps the goal in fruit grams', () => {
  const tip = tips.find(item => item.id === 'pectin_fruit_berries')!;
  const tracked = Object.entries(FOOD_NUTRIENT_PROFILES).filter(([, profile]) =>
    profile.catalogTrackingGrams?.includes('pectin_rich_fruit_grams')
  );
  expect(tip.nutritionFoods?.map(item => item.key).sort()).toEqual(tracked.map(([key]) => key).sort());
  for (const [, profile] of tracked) {
    expect(profile.fiberSubtypeTotals?.pectin).toBeGreaterThan(0);
    expect(profile.fiberSubtypeTotals?.pectin).toBeLessThanOrEqual(profile.fiber);
  }
  const apple = { ...getFoodProduct('apples', 'Apple').composition!, name: 'Apple' };
  const berries = scaleNutritionComposition(getFoodProduct('gooseberries', 'Gooseberries').composition!, 0.5);
  const meal = addNutritionServings(apple, [{ ...berries, name: 'Gooseberries' }]);
  expect(meal.fiberSubtypeTotals?.pectin).toBeCloseTo(1.69);
  expect(meal.fiberByType?.fiber_total).toBeCloseTo(4.55);
  expect(tip.trackingTargets?.[0]).toMatchObject({ trackingKey: 'pectin_rich_fruit_grams', amount: 150, unit: 'g' });
});

it('keeps direct tips separate from all matching foods, even foods outside tips', () => {
  const roseburia = getMicrobiomeTips('Roseburia').map(tip => tip.id);
  expect(roseburia).toContain('fiber_butyrate');
  expect(roseburia).not.toContain('psyllium_ldl');
  expect(getMicrobiomeFoods('Roseburia')).toContainEqual({ key: 'psylliumHusk', limited: false });
  expect(getMicrobiomeFoods('Coprococcus')).toEqual([{ key: 'pomegranate', limited: true }]);
  expect(getMicrobiomeTips('Coprococcus')).toEqual([]);
  expect(getMicrobiomeFoods('Bifidobacterium')).toContainEqual({ key: 'onions', limited: true });
  expect(getMicrobiomeFoods('unknown')).toEqual([]);
});

it('shows only food-specific descriptions in both languages for foods linked to gut bacteria', () => {
  const foods = new Set(microbiome.flatMap(({ id }) => getMicrobiomeFoods(id).map(food => food.key)));
  for (const key of foods) {
    for (const { detailsKey } of getTipsForFood(key)) {
      for (const locale of [svTips, enTips]) {
        expect(locale).toHaveProperty(detailsKey, expect.stringMatching(/\S/));
      }
    }
  }
  expect(getTipsForFood('apples').map(({ tip }) => tip.id)).toContain('pectin_fruit_berries');
});

it('matches boiled corn in both languages and uses the USDA profile and catalog image', () => {
  expect(findCatalogFoodKey('Majs', 'boiled', false)).toBe('corn');
  expect(findCatalogFoodKey('Corn', 'boiled', false)).toBe('corn');
  expect(FOOD_IMAGES.corn).toBeDefined();
  expect(getFoodProduct('corn', 'Majs').composition).toMatchObject({ calories: 96, fiber: 2.4 });
});

it('scales and sums the combined USDA lutein and zeaxanthin measurement in milligrams', () => {
  const corn = getFoodProduct('corn', 'Majs').composition!;
  expect(corn.carotenoidsByType).toEqual({
    lutein_zeaxanthin: 0.906, beta_carotene: 0.066, alpha_carotene: 0.023, lycopene: 0, beta_cryptoxanthin: 0.161,
  });
  const serving = scaleNutritionComposition(corn, 0.5);
  expect(serving.carotenoidsByType?.lutein_zeaxanthin).toBeCloseTo(0.453, 5);
  const meal = addNutritionServings({ ...serving, name: 'Majs' }, [{ ...serving, name: 'Majs' }]);
  expect(meal.carotenoidsByType).toEqual(corn.carotenoidsByType);
});

it('links the eye health tip to catalog foods with a measured lutein and zeaxanthin value', () => {
  const tip = tips.find(item => item.id === 'lutein_zeaxanthin_eye_health')!;
  const keys = tip.nutritionFoods!.map(food => food.key);
  expect(keys).toEqual(expect.arrayContaining(['corn', 'eggs', 'spinach', 'kale']));
  const profiles = new Map(Object.entries(FOOD_NUTRIENT_PROFILES));
  for (const key of keys) {
    expect(profiles.get(key)?.carotenoidsByType?.lutein_zeaxanthin).toBeGreaterThan(0);
  }
});

it('distinguishes drained canned corn from boiled corn and shares its image', () => {
  for (const name of ['Majs', 'Konserverad majs', 'Majs på burk', 'Burkmajs', 'Canned corn']) {
    expect(findCatalogFoodKey(name, 'canned', false)).toBe('cannedCorn');
  }
  expect(findCatalogFoodKey('Majs', 'boiled', false)).toBe('corn');
  expect(FOOD_IMAGES.cannedCorn).toBe(FOOD_IMAGES.corn);
  expect(getFoodProduct('cannedCorn', 'Konserverad majs').composition).toMatchObject({
    calories: 67, fiber: 2, mineralsByType: { sodium: 205 }, carotenoidsByType: { lutein_zeaxanthin: 0.695 },
  });
});

it('resolves localized aliases for catalog matching and barcode images without matching partial names', () => {
  expect(findCatalogFoodKey('Bilberry', 'raw', false)).toBe('bilberries');
  expect(findCatalogFoodKey('BLÅBÄR'.normalize('NFD'), 'raw', false)).toBe('bilberries');
  expect(findCatalogFoodKey('Majs på burk', 'boiled', false)).toBeUndefined();
  expect(findCatalogFoodKey('Burkmajs med chili', 'canned', false)).toBeUndefined();
  expect(getBarcodeFoodImage(getFoodProduct('cannedCorn', 'Burkmajs'))).toBe(FOOD_IMAGES.cannedCorn);
});

it('distinguishes raw and cooked tomatoes and scales their USDA lycopene amounts', () => {
  expect(findCatalogFoodKey('Rå tomat', 'raw', false)).toBe('tomato');
  expect(findCatalogFoodKey('Kokt tomat', 'boiled', false)).toBe('cookedTomato');
  expect(findCatalogFoodKey('Tillagad tomat', 'cooked', false)).toBe('cookedTomato');
  expect(findCatalogFoodKey('Cooked tomatoes', 'cooked', false)).toBe('cookedTomato');
  expect(findCatalogFoodKey('Tomat', 'canned', false)).toBeUndefined();
  const raw = getFoodProduct('tomato', 'Rå tomat');
  const cooked = getFoodProduct('cookedTomato', 'Kokt tomat');
  expect(raw.composition?.carotenoidsByType?.lycopene).toBe(2.57);
  expect(cooked.composition?.carotenoidsByType?.lycopene).toBe(3.04);
  expect(scaleNutritionComposition(cooked.composition!, 0.5).carotenoidsByType?.lycopene).toBe(1.52);
  expect(raw.plantName).toBe(cooked.plantName);
  expect(raw.image).toBeDefined();
  expect(cooked.image).toBeDefined();
});
