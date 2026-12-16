import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, waitFor } from '@testing-library/react-native';
import React from 'react';

import { getNutritionStorage } from '../src/context/storage/nutrition/nutritionStorage';
import { useStorage } from '../src/context/StorageContext';
import { SupplementPlan } from '../src/domain/SupplementPlan';
import { AllProviders } from '../test-utils/Providers';

jest.mock('@/constants/XP', () => ({
  ...jest.requireActual('@/constants/XP'),
  isMaxXpPreviewEnabled: () => false,
}));

jest.mock('expo-router/react-navigation', () => ({
  ...jest.requireActual('expo-router/react-navigation'),
  useTheme: () => jest.requireActual('@/src/theme/AppTheme').MyLightTheme,
}));

// This is an integration test that uses real AsyncStorage and real context
describe('StorageContext Integration', () => {
  let contextValuesRef: { current: any };

  // Definiera TestComponent EN gång
  const TestComponent = () => {
    const ctx = useStorage();
    React.useEffect(() => {
      contextValuesRef.current = ctx;
    });
    return null;
  };

  beforeEach(async () => {
    await AsyncStorage.clear();
    contextValuesRef = { current: {} };
  });

  afterEach(async () => {
    await AsyncStorage.clear();
  });

  it('should persist and load plans from real AsyncStorage', async () => {
    const testPlan: SupplementPlan = {
      id: 'test-plan',
      name: 'Test Health Plan',
      prefferedTime: 'morning',
      notify: false,
      supplements: [
        {
          supplement: {
            id: 'vitamin-d',
            name: 'Vitamin D',
            quantity: "1000",
            unit: 'IU',
          },
          startedAt: '2024-01-01T00:00:00Z',
          createdBy: 'test-user',
          planName: 'Test Health Plan',
          prefferedTime: 'morning',
          notify: false,
          reason: '',
        },
      ],
      reason: '',
    };

    await render(
      <AllProviders>
        <TestComponent />
      </AllProviders>
    );

    await waitFor(() => {
      expect(contextValuesRef.current.isInitialized).toBe(true);
    });

    await act(() => {
      contextValuesRef.current.setPlans({
        supplements: [testPlan],
        training: [],
        nutrition: [],
        other: [],
      });
    });

    await waitFor(() => {
      expect(contextValuesRef.current.plans).toEqual({
        supplements: [testPlan],
        training: [],
        nutrition: [],
        other: [],
        reasonSummary: { text: '', createdAt: '' },
      });
    });

    await new Promise(resolve => setTimeout(resolve, 100));

    const storedPlans = await AsyncStorage.getItem('plans');
    expect(JSON.parse(storedPlans || '[]')).toEqual({
      supplements: [testPlan],
      training: [],
      nutrition: [],
      other: [],
      reasonSummary: { text: '', createdAt: '' },
    });
  });

  it('should persist and load goals from real AsyncStorage', async () => {
    const testAreas = ['area1', 'area2'];
    const planEntry = {
      mainGoalId: 'main1',
      tipId: 'tip1',
      startedAt: new Date().toISOString(),
      planCategory: 'training' as const,
    };

    await render(
      <AllProviders>
        <TestComponent />
      </AllProviders>
    );

    await waitFor(() => {
      expect(contextValuesRef.current.isInitialized).toBe(true);
    });

    await act(() => {
      contextValuesRef.current.setMyAreas(testAreas);
      contextValuesRef.current.setPlans({ supplements: [], training: [planEntry], nutrition: [], other: [] });
    });

    await waitFor(() => {
      expect(contextValuesRef.current.myAreas).toEqual(testAreas);
      expect(contextValuesRef.current.plans.training).toEqual([planEntry]);
    });

    await new Promise(resolve => setTimeout(resolve, 100));

    const storedGoals = await AsyncStorage.getItem('myAreas');
    const storedPlans = await AsyncStorage.getItem('plans');

    expect(JSON.parse(storedGoals || '[]')).toEqual(testAreas);
    expect(JSON.parse(storedPlans || '[]')).toEqual({
      supplements: [],
      training: [planEntry],
      nutrition: [],
      other: [],
      reasonSummary: { text: '', createdAt: '' },
    });
  });

  it('should handle XP and level progression with real persistence', async () => {
    await render(
      <AllProviders>
        <TestComponent />
      </AllProviders>
    );

    await waitFor(() => {
      expect(contextValuesRef.current.isInitialized).toBe(true);
    });

    await act(() => {
      contextValuesRef.current.setMyXP(150);
      contextValuesRef.current.setMyLevel(2);
    });

    await waitFor(() => {
      expect(contextValuesRef.current.myXP).toBe(150);
      expect(contextValuesRef.current.myLevel).toBe(2);
    });

    await new Promise(resolve => setTimeout(resolve, 100));

    const storedXP = await AsyncStorage.getItem('myXP');
    const storedLevel = await AsyncStorage.getItem('myLevel');

    expect(storedXP).toBe('150');
    expect(storedLevel).toBe('2');
  });

  it('should load existing data on initialization', async () => {
    const existingPlans = {
      supplements: [{ id: 'existing-plan', name: 'Existing Plan', supplements: [], prefferedTime: 'evening' }],
      training: [],
      nutrition: [],
      other: [],
      reasonSummary: { text: '', createdAt: '' },
    };
    const existingAreas = ['existing-area'];

    await AsyncStorage.setItem('plans', JSON.stringify(existingPlans));
    await AsyncStorage.setItem('myAreas', JSON.stringify(existingAreas));
    await AsyncStorage.setItem('myXP', '50');

    await render(
      <AllProviders>
        <TestComponent />
      </AllProviders>
    );

    // Wait for initialization and data loading
    await waitFor(() => {
      expect(contextValuesRef.current.isInitialized).toBe(true);
      expect(contextValuesRef.current.plans).toEqual(existingPlans);
      expect(contextValuesRef.current.myAreas).toEqual(existingAreas);
      expect(contextValuesRef.current.myXP).toBe(50);
    });
  });

  it('should handle nutrition summaries persistence', async () => {
    const date = '2024-01-01';
    const totals = { protein: 50, calories: 1500, carbohydrates: 200, fat: 50, fiber: 25 };
    await render(<TestComponent />, { wrapper: AllProviders });
    await waitFor(() => expect(contextValuesRef.current.isInitialized).toBe(true));

    await act(() => {
      contextValuesRef.current.addNutritionEntry(date, {
        type: 'meal',
        name: 'Lunch',
        recordedAt: date + 'T12:00:00Z',
        ...totals,
      });
    });

    const summary = contextValuesRef.current.dailyNutritionTracking[date];
    expect(summary).toMatchObject({ date, totals, entries: [{ name: 'Lunch' }] });
    await waitFor(async () => {
      const { dailyNutritionTracking } = await getNutritionStorage();
      expect(dailyNutritionTracking[date]).toEqual(summary);
    });
  });
});
