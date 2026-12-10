import { useTheme } from 'expo-router/react-navigation';
import { useMemo } from 'react';

import type { NutritionDistribution, UserProfile } from '@/src/context/storage/userProfile/userProfileTypes';
import { Colors } from '@/src/theme/Colors';
import { fromDateKey, getAge } from '@/utils/dateUtils';

export function useMacros() {
  const { colors } = useTheme();
  const palette = colors.macros ?? Colors.light.macros;
  return useMemo(() => {
    const MACROS = [
      { key: 'protein', icon: 'protein', caloriesPerGram: 4 },
      { key: 'carbohydrates', icon: 'carbs', caloriesPerGram: 4 },
      { key: 'fat', icon: 'fat', caloriesPerGram: 9 },
    ] as const;

    const DEFAULT_GOALS = { protein: 75, carbohydrates: 275, fat: 67 };
    const MIN_PROTEIN_PER_KG = 0.83;
    const SENIOR_MIN_PROTEIN_PER_KG = 1.5;

    function hasSeniorProteinTargets(birthDate?: string, today = new Date()): boolean {
      if (!birthDate) return false;
      const birthday = fromDateKey(birthDate.slice(0, 10));
      return Number.isFinite(birthday.getTime()) && birthday <= today && getAge(birthday, today) >= 65;
    }

    function minimumProteinGoal(weightKg?: number, birthDate?: string, today = new Date()): number {
      const gramsPerKg = hasSeniorProteinTargets(birthDate, today) ? SENIOR_MIN_PROTEIN_PER_KG : MIN_PROTEIN_PER_KG;
      return typeof weightKg === 'number' && Number.isFinite(weightKg) && weightKg > 0 ? Math.ceil(weightKg * gramsPerKg) : 0;
    }
    function getCalorieGoal(goals: UserProfile['nutritionGoals']): number {
      return goals ? MACROS.reduce((total, macro) => total + goals[macro.key] * macro.caloriesPerGram, 0) : 0;
    }

    const DISTRIBUTIONS = {
      balanced: { protein: 15, carbohydrates: 55, fat: 30 },
      lowCarb: { protein: 15, carbohydrates: 20, fat: 65 },
      ketogenic: { protein: 15, carbohydrates: 5, fat: 80 },
      lowFat: { protein: 15, carbohydrates: 65, fat: 20 },
    };
    const DISTRIBUTION_CHOICES: NutritionDistribution[] = ['balanced', 'lowCarb', 'ketogenic', 'lowFat', 'custom'];

    function distributionForAge(distribution: Exclude<NutritionDistribution, 'custom'>, birthDate?: string, today = new Date()) {
      const percentages = DISTRIBUTIONS[distribution];
      if (!hasSeniorProteinTargets(birthDate, today)) return percentages;
      const reduceFat = distribution === 'lowCarb' || distribution === 'ketogenic';
      return {
        protein: 18,
        carbohydrates: percentages.carbohydrates - (reduceFat ? 0 : 3),
        fat: percentages.fat - (reduceFat ? 3 : 0),
      };
    }

    function goalsForDistribution(distribution: Exclude<NutritionDistribution, 'custom'>, energy: number, weightKg?: number, birthDate?: string, today = new Date()) {
      const percentages = distributionForAge(distribution, birthDate, today);
      const energyProtein = Math.round((energy * percentages.protein) / 100 / 4);
      const protein = Math.max(energyProtein, minimumProteinGoal(weightKg, birthDate, today));
      const energyCarbohydrates = Math.round((energy * percentages.carbohydrates) / 100 / 4);
      const extraProtein = protein - energyProtein;
      const remainingExtraEnergy = Math.max(0, extraProtein - energyCarbohydrates) * 4;
      return {
        protein,
        carbohydrates: Math.max(0, energyCarbohydrates - extraProtein),
        fat: Math.max(0, Math.round(((energy * percentages.fat) / 100 - remainingExtraEnergy) / 9)),
      };
    }

    return {
      macros: MACROS.map(macro => ({ ...macro, color: palette[macro.key] })),
      defaultGoals: DEFAULT_GOALS,
      distributions: DISTRIBUTIONS,
      distributionChoices: DISTRIBUTION_CHOICES,
      distributionForAge,
      minimumProteinGoal,
      goalsForDistribution,
      getCalorieGoal,
    };
  }, [palette]);
}
