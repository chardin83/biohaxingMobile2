import NutritionPersonalDetails from '@/components/NutritionPersonalDetails';
import NutritionSettings from '@/components/NutritionSettings';
import { useStorage } from '@/src/context/StorageContext';

export default function NutritionPage() {
  const { userProfile } = useStorage();
  return userProfile.nutritionGuideCompleted || userProfile.nutritionGuideSkipped ? <NutritionSettings /> : <NutritionPersonalDetails />;
}
