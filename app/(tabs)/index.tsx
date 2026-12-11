import { useRouter } from 'expo-router';
import { useIsFocused, useTheme } from 'expo-router/react-navigation';
import { useEffect } from 'react';

import { DashboardBodyPlaceholder, DashboardHeader, DashboardXPPlaceholder } from '@/components/dashboard/DashboardPlaceholders';
import Container from '@/components/ui/Container';

import { useStorage } from '../../src/context/StorageContext';

export default function IndexRedirector() {
  const { hasCompletedOnboarding, isInitialized, myLevel, onboardingStep } = useStorage();
  const router = useRouter();
  const isFocused = useIsFocused();
  const { colors } = useTheme();

  useEffect(() => {
    if (!isInitialized || !isFocused) return;

    if (hasCompletedOnboarding) {
      router.replace('/dashboard');
    } else {
      switch (onboardingStep) {
        case 0:
          router.replace('/(onboarding)/onboardingwelcome');
          break;
        case 1:
          router.replace('/(onboarding)/onboardingareas');
          break;
        case 2:
          router.replace('/(onboarding)/onboardingareas');
          break;
        case 4:
          router.replace('/(onboarding)/onboardingplan');
          break;
        default:
          router.replace('/(onboarding)/onboardingsupplements');
          break;
      }
    }
  }, [isInitialized, isFocused, hasCompletedOnboarding, onboardingStep, router]);

  if (!isFocused || (isInitialized && !hasCompletedOnboarding)) return null;

  return (
    <Container background="gradient" gradientKey="sunrise" gradientLocations={colors.gradients?.sunrise?.locations3 as any} centerContent>
      <DashboardHeader level={isInitialized ? myLevel : undefined} />
      <DashboardXPPlaceholder />
      <DashboardBodyPlaceholder />
    </Container>
  );
}
