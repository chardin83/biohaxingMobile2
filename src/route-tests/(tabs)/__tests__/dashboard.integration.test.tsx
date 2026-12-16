// Load the deferred module before Jest starts timing the render.
import '@/components/dashboard/DashboardContent';

import { act, render } from '@testing-library/react-native';
import React from 'react';

import { AllProviders } from '@/test-utils/Providers';

import Dashboard from '../../../../app/(tabs)/dashboard';

jest.mock('@/constants/XP', () => ({
  ...jest.requireActual('@/constants/XP'),
  isMaxXpPreviewEnabled: () => false,
}));

jest.mock('expo-router/react-navigation', () => ({
  ...jest.requireActual('expo-router/react-navigation'),
  useTheme: () => jest.requireActual('@/src/theme/AppTheme').MyLightTheme,
}));

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => {
      const translations: { [key: string]: string } = {
        'general.level': 'Level',
        'common:dashboard.appTitle': 'BIOHAXING',
        'common:dashboard.level': 'Level',
        'common:dashboard.xp': 'XP',
        'common:dashboard.goals': 'Goals',
        'common:dashboard.completedGoals': 'Completed Goals',
        'levels:biohacker': 'Biohacker',
        'levels:advanced_biohacker': 'Advanced Biohacker',
        'levels:master_biohacker': 'Master Biohacker',
        'areas:improve_sleep.title': 'Improve Sleep',
        'areas:boost_energy.title': 'Boost Energy',
        'areas:enhance_focus.title': 'Enhance Focus',
        'common:areas.selectAreas': 'Select Areas',
        'common:dashboard.level1': 'Level 1',
      };
      if (key === 'common:dashboard.level' || key === 'common:dashboard.level1') return 'Level 1';
      return translations[key] || key;
    },
  }),
}));

// Mock external dependencies
jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: jest.fn(),
  }),
}));

describe('Dashboard Integration Tests', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('renders dashboard with StorageProvider and displays main dashboard elements', async () => {
    const { getByText } = await render(<Dashboard />, { wrapper: AllProviders });
    // The XP and body sections mount after two animation frames.
    await act(() => {
      jest.advanceTimersToNextFrame();
      jest.advanceTimersToNextFrame();
    });
    expect(getByText(/LEVEL\s*1/)).toBeTruthy();
    expect(getByText(/\d+ \/ \d+ XP/)).toBeTruthy();
  }, 15_000);

  it('displays the initial level from storage', async () => {
    const { getByText } = await render(<Dashboard />, { wrapper: AllProviders });
    expect(getByText(/LEVEL\s*1/)).toBeTruthy();
  });
});
