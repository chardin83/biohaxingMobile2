import { render, waitFor } from '@testing-library/react-native';
import React from 'react';

import { AllProviders } from '@/test-utils/Providers';

import BiohackerDashboard from '../../../../app/(tabs)/dashboard';
import * as StorageContext from '../../../context/StorageContext';

jest.mock('expo-router/react-navigation', () => ({
  ...jest.requireActual('expo-router/react-navigation'),
  useTheme: () => ({ colors: require('@/src/theme/Colors').Colors.light, dark: false }),
}));

// Mock expo-router
jest.mock('expo-router', () => ({
  useRouter: jest.fn(() => ({
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
  })),
}));

// Mock react-i18next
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

// Mock supplements
jest.mock('@/locales/supplements', () => ({
  useSupplements: jest.fn(() => [
    { id: 'supp1', name: 'Magnesium' },
    { id: 'supp2', name: 'Vitamin D3' },
  ]),
}));

// Mock tips
jest.mock('@/locales/tips', () => ({
  tips: [
    {
      id: 'tip1',
      //mainGoalIds: ['main1'],
      title: 'Goal Title',
      xp: 100,
      level: 1,
      supplements: [{ id: 'supp1' }],
      taskInfo: { instructions: 'Do something', duration: { amount: 7, unit: 'days' } },
      information: { text: 'info.text', author: 'info.author' },
      startPrompt: 'start',
      areas: [{ id: 'main1' }],
    },
  ],
}));

jest.mock('@/locales/areas', () => ({
  areas: [
    { id: 'improve_sleep', icon: 'moon', title: 'Sleep' },
    { id: 'boost_energy', icon: 'battery', title: 'Energy' },
  ],
}));

jest.mock('@/constants/XP', () => ({
  isMaxXpPreviewEnabled: () => false,
  levels: [
    { level: 1, requiredXP: 0, titleKey: 'biohacker' },
    { level: 2, requiredXP: 500, titleKey: 'advanced_biohacker' },
    { level: 3, requiredXP: 1500, titleKey: 'master_biohacker' },
  ],
}));

// Mock AppCard component
jest.mock('@/components/ui/AppCard', () => {
  return function MockAppCard({ title, description, onPress }: any) {
    const { Text, TouchableOpacity } = require('react-native');
    return (
      <TouchableOpacity onPress={onPress} testID="app-card">
        <Text testID="card-title">{title}</Text>
        <Text testID="card-description">{description}</Text>
      </TouchableOpacity>
    );
  };
});

// Mock ProgressBarWithLabel component
jest.mock('@/components/ui/ProgressbarWithLabel', () => {
  return function MockProgressBarWithLabel({ progress, label }: any) {
    const { Text, View } = require('react-native');
    return (
      <View testID="progress-bar">
        <Text testID="progress-label">{label}</Text>
        <Text testID="progress-value">{Math.round(progress * 100)}%</Text>
      </View>
    );
  };
});

const mockStorageContext = {
  plans: {
    supplements: [],
    training: [
      { mainGoalId: 'improve_sleep', tipId: 'goal1', startedAt: new Date().toISOString(), planCategory: 'training' as const, createdBy: 'test-user', editedAt: new Date().toISOString(), editedBy: 'test-user' },
    ],
    nutrition: [],
    other: [],
    reasonSummary: { text: '', createdAt: '' },
  },
  setPlans: jest.fn(),
  tempPlans: {
    supplements: [],
    training: [],
    nutrition: [],
    other: [],
    reasonSummary: { text: '', createdAt: '' },
  },
  setTempPlans: jest.fn(),
  hasVisitedChat: false,
  setHasVisitedChat: jest.fn(),
  shareHealthPlan: false,
  setShareHealthPlan: jest.fn(),
  takenDates: {},
  setTakenDates: jest.fn(),
  myAreas: ['improve_sleep', 'boost_energy'],
  setMyAreas: jest.fn(),
  errorMessage: null,
  setErrorMessage: jest.fn(),
  hasCompletedOnboarding: true,
  setHasCompletedOnboarding: jest.fn(),
  isInitialized: true,
  onboardingStep: 0,
  setOnboardingStep: jest.fn(),
  myXP: 250,
  setMyXP: jest.fn(),
  myLevel: 1,
  setMyLevel: jest.fn(),
  levelUpModalVisible: false,
  setLevelUpModalVisible: jest.fn(),
  newLevelReached: null,
  dailyNutritionSummaries: {},
  setDailyNutritionSummaries: jest.fn(),

  // Add missing StorageContextType properties (mock implementations)
  clearNewLevelReached: jest.fn(),
  viewedTips: [],
  setViewedTips: jest.fn(),
  recordTipView: jest.fn(),
  completedGoals: [],
  setCompletedGoals: jest.fn(),
  completedGoalDates: {},
  setCompletedGoalDates: jest.fn(),
  completedGoalXP: {},
  setCompletedGoalXP: jest.fn(),
  completedGoalStreaks: {},
  setCompletedGoalStreaks: jest.fn(),
  completedGoalStreakDates: {},
  setCompletedGoalStreakDates: jest.fn(),
  showMusic:false,
  setShowMusic: jest.fn(),

  // Add mocks for missing properties required by StorageContextType
  incrementTipChat: jest.fn(),
  addChatMessageXP: jest.fn(),
  setTipVerdict: jest.fn(),
  trainingPlanSettings: {},
  setTrainingPlanSettings: jest.fn(),
  tipVerdicts: {},
};

describe('BiohackerDashboard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(StorageContext, 'useStorage').mockReturnValue(mockStorageContext);
  });

   const renderWithProviders = async (ui: React.ReactElement) =>
      await render(ui, { wrapper: AllProviders });

  it('displays current level correctly', async () => {
    const { getByText } = await renderWithProviders(<BiohackerDashboard />);
    await waitFor(() => {
      // Use regex to match 'LEVEL 1' with possible whitespace
      expect(getByText(/LEVEL\s*1/)).toBeTruthy();
      expect(getByText('Biohacker')).toBeTruthy();
    });
  });

  it('shows XP progress correctly', async () => {
    const { findByTestId } = await renderWithProviders(<BiohackerDashboard />);
    const progressLabel = await findByTestId('progress-label');
    await waitFor(() => {
      expect(progressLabel.props.children).toBe('250 / 500 XP');
    });
  });

  it('shows goal titles correctly', async () => {
    const { getByText } = await renderWithProviders(<BiohackerDashboard />);
    await waitFor(() => {
      expect(getByText('Improve Sleep')).toBeTruthy();
      expect(getByText('Boost Energy')).toBeTruthy();
    });
  });
  // Remove this test if supplement names are not rendered directly in the description
  // it('displays supplement names in goal descriptions', () => {
  //   const { getByText } = render(<BiohackerDashboard />);
  //   expect(getByText('Magnesium')).toBeTruthy();
  //   expect(getByText('Vitamin D3')).toBeTruthy();
  // });

  // it('handles empty supplements gracefully', async () => {
  //   jest.spyOn(StorageContext, 'useStorage').mockReturnValue({
  //     ...mockStorageContext,
  //     activeGoals: [] as typeof mockStorageContext.activeGoals,
  //   });
  //   await waitFor(() => {
  //     const { getByTestId, getByText } = renderWithProviders(<BiohackerDashboard />);
  //     expect(await findByTestId('dashboard-image')).toBeTruthy();
  //     expect(getByText(/LEVEL\s*1/)).toBeTruthy();
  //     expect(getByText('Biohacker')).toBeTruthy();
  //    });
  // });

  it('calculates progress percentage correctly', async () => {
    const { findByTestId } = await renderWithProviders(<BiohackerDashboard />);
    const progressValue = await findByTestId('progress-value');
    // 250 XP out of 500 XP = 50%
    await waitFor(() => {
      expect(progressValue.props.children).toEqual([50, '%']);
    });
  });

  it('renders dashboard image correctly', async () => {
    const { findByTestId } = await renderWithProviders(<BiohackerDashboard />);
    expect(await findByTestId('dashboard-image')).toBeTruthy();
  });
});
