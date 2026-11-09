import type { DrinkType } from '@/services/gptServices';

export function hasCaffeine(drink: { type?: DrinkType; caffeinated?: boolean }): boolean {
  if (typeof drink.caffeinated === 'boolean') return drink.caffeinated;
  return drink.type === 'coffee' || drink.type === 'tea' || drink.type === 'coffee_with_milk' || drink.type === 'tea_with_milk' || drink.type === 'energy_drink' || drink.type === 'sugar_free_energy_drink';
}
