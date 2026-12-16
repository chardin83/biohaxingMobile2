import { tips } from '@/locales/tips';
import { hasNamedMicrobiomeSupport } from '@/types/microbiome';
import { FOOD_NUTRIENT_PROFILES } from '@/types/nutrition/foodProfiles';
import { FOOD_KEYS } from '@/utils/foodProduct';

export function getMicrobiomeTips(microbe: string) {
  return tips.filter(tip => tip.microbiomeIds?.includes(microbe));
}

export function getMicrobiomeFoods(microbe: string) {
  return FOOD_KEYS.flatMap(key => {
    const match = FOOD_NUTRIENT_PROFILES[key].microbiomeSupport?.find(
      entry => entry.microbe === microbe && hasNamedMicrobiomeSupport(entry)
    );
    return match ? [{ key, limited: match.supportLevel === 'low' }] : [];
  });
}

export function getTipsForFood(key: (typeof FOOD_KEYS)[number]) {
  return tips.flatMap(tip => {
    const food = tip.nutritionFoods?.find(item => item.key === key);
    if (!food) return [];
    return [{ tip, detailsKey: `${tip.id}.nutritionFoods.items.${food.detailsKey ?? key}.details` }];
  });
}
