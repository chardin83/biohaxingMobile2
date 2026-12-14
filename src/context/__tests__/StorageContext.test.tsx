import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, render, waitFor } from '@testing-library/react-native';
import React from 'react';

import * as habitResults from '@/services/targetProgress/habitResultStorage';
import { savePlans } from '@/src/context/storage/plans/planStorage';
import { EMPTY_PLANS } from '@/src/context/storage/plans/planTypes';
import { saveDailyValue } from '@/src/context/storage/shared/trackingStorage';
import { useWearable } from '@/wearables/wearableProvider';

import { StorageProvider, useStorage } from '../StorageContext';

jest.mock('@/constants/XP', () => ({
  ...jest.requireActual('@/constants/XP'),
  isMaxXpPreviewEnabled: () => false,
}));

jest.mock('expo-router/react-navigation', () => ({
  ...jest.requireActual('expo-router/react-navigation'),
  useTheme: () => jest.requireActual('@/src/theme/AppTheme').MyLightTheme,
}));

jest.mock('@/wearables/wearableProvider', () => ({
  useWearable: jest.fn(() => ({ isSyncing: false, hasCompletedInitialSync: true })),
}));

// Helper component to expose context values for testing
const TestComponent = ({ callback }: { callback: (ctx: ReturnType<typeof useStorage>) => void }) => {
  const ctx = useStorage();
  React.useEffect(() => {
    callback(ctx);
  }, [callback, ctx]);
  return null;
};

describe('StorageContext', () => {
  it('keeps new progress across reloads until each category is marked as seen', async () => {
    await AsyncStorage.clear();
    const date = '2020-01-09';
    const habit = { value: 1, sourceRevision: 'revision', isFulfilled: true };
    await saveDailyValue('dailyHabitTracking', '2020-01-07', { existing: habit });
    await savePlans({
      ...EMPTY_PLANS,
      training: [
        {
          id: 'plan-zone2_slow_running',
          tipId: 'zone2_slow_running',
          startedAt: '2020-01-07T09:00:00',
          editedAt: '2020-01-07T09:00:00',
          createdBy: 'user',
          editedBy: 'user',
          planCategory: 'training',
        },
      ],
    });

    let context!: ReturnType<typeof useStorage>;
    const capture = (value: ReturnType<typeof useStorage>) => {
      context = value;
    };
    const mount = async () => {
      const screen = await render(
        <StorageProvider>
          <TestComponent callback={capture} />
        </StorageProvider>
      );
      await waitFor(() => expect(context.automaticHabitSummary.isReady).toBe(true));
      return screen;
    };

    try {
      const initial = await mount();
      expect(context.automaticHabitSummary.newGoalsCount).toBe(0);
      await initial.unmount();

      await saveDailyValue('dailyHabitTracking', date, { newHabit: habit });
      await saveDailyValue('dailyHabitTracking', '2020-01-08', { newHabit: habit });
      await saveDailyValue('dailyHabitTracking', '2020-01-10', { newHabit: habit });
      for (const runDate of ['2020-01-08', date]) {
        await saveDailyValue('dailyTrainingTracking', runDate, [
          {
            id: runDate,
            date: runDate,
            origin: 'healthkit',
            activityType: 'running',
            durationMinutes: 30,
            createdAt: `${runDate}T12:00:00`,
          },
        ]);
      }

      const withProgress = await mount();
      expect(context.automaticHabitSummary).toMatchObject({ newGoalsCount: 4, newTrainingGoalsCount: 1, newTrainingGoalsByDay: [{ date, count: 1 }] });
      await waitFor(() => expect(context.automaticHabitSummary).toMatchObject({ newGoalsXP: 25, newHabitGoalsXP: 0, newTrainingGoalsXP: 25 }));
      await withProgress.unmount();

      const reopened = await mount();
      expect(context.automaticHabitSummary).toMatchObject({ newGoalsCount: 4, newTrainingGoalsCount: 1 });
      await act(() => context.markProgressSeen('habits', date));
      expect(context.automaticHabitSummary).toMatchObject({
        newGoalsCount: 3,
        newTrainingGoalsCount: 1,
        newHabitGoalsByDay: [
          { date: '2020-01-10', count: 1 },
          { date: '2020-01-08', count: 1 },
        ],
      });
      await reopened.unmount();

      const afterHabits = await mount();
      expect(context.automaticHabitSummary).toMatchObject({ newGoalsCount: 3, newTrainingGoalsCount: 1 });
      await act(() => context.markProgressSeen('training'));
      expect(context.automaticHabitSummary).toMatchObject({ newGoalsCount: 2, newTrainingGoalsCount: 0 });
      await act(async () => {
        await Promise.all([context.markProgressSeen('habits', '2020-01-08'), context.markProgressSeen('habits')]);
      });
      expect(context.automaticHabitSummary).toMatchObject({ newGoalsCount: 0, newTrainingGoalsCount: 0, newGoalsXP: 0 });
      await afterHabits.unmount();

      const afterTraining = await mount();
      expect(context.automaticHabitSummary).toMatchObject({ newGoalsCount: 0, newTrainingGoalsCount: 0 });
      await afterTraining.unmount();
    } finally {
      await AsyncStorage.clear();
    }
  });

  it('processes automatic habits only after the initial sync and pauses during later syncs', async () => {
    const wearable = { isSyncing: false, hasCompletedInitialSync: false };
    jest.mocked(useWearable).mockImplementation(() => wearable as unknown as ReturnType<typeof useWearable>);
    const assessment = jest.spyOn(habitResults, 'storeAutomaticSleepResults');
    let contextValues: ReturnType<typeof useStorage> | undefined;
    const capture = (context: ReturnType<typeof useStorage>) => {
      contextValues = context;
    };
    const content = () => (
      <StorageProvider>
        <TestComponent callback={capture} />
      </StorageProvider>
    );
    try {
      const { rerender } = await render(content());
      await waitFor(() => expect(contextValues?.isReadyForHealthSync).toBe(true));
      await act(() => {
        contextValues!.setMetricEntries([
          { metricId: 'sleep_duration', origin: 'healthconnect', value: 480, unit: 'min', recordedAt: new Date().toISOString() },
        ]);
      });
      expect(assessment).not.toHaveBeenCalled();
      expect(contextValues?.automaticHabitSummary.isReady).toBe(false);

      wearable.isSyncing = true;
      await rerender(content());
      expect(assessment).not.toHaveBeenCalled();

      wearable.isSyncing = false;
      wearable.hasCompletedInitialSync = true;
      await rerender(content());
      await waitFor(() => expect(assessment).toHaveBeenCalled());
      expect(contextValues?.automaticHabitSummary.isReady).toBe(true);
      assessment.mockClear();

      wearable.isSyncing = true;
      await rerender(content());
      expect(assessment).not.toHaveBeenCalled();
      expect(contextValues?.automaticHabitSummary.isReady).toBe(false);
      wearable.isSyncing = false;
      await rerender(content());
      await waitFor(() => expect(assessment).toHaveBeenCalled());
    } finally {
      assessment.mockRestore();
      jest.mocked(useWearable).mockImplementation(() => ({ isSyncing: false, hasCompletedInitialSync: true }) as unknown as ReturnType<typeof useWearable>);
    }
  });

  it('provides default values and allows updating plans', async () => {
    let contextValues: any = {};

    await render(
      <StorageProvider>
        <TestComponent
          callback={ctx => {
            contextValues = ctx;
          }}
        />
      </StorageProvider>
    );

    // Vänta på initialisering
    await waitFor(() => {
      expect(contextValues.plans).toBeDefined();
    });

    // Uppdatera plans
    await act(() => {
      contextValues.setPlans({
        supplements: [{ name: 'Plan 1', supplements: [], prefferedTime: '08:00', notify: false }],
        training: [],
        nutrition: [],
        other: [],
        reasonSummary: { text: '', createdAt: '' },
      });
    });

    // Vänta på uppdateringen
    await waitFor(() => {
      expect(contextValues.plans.supplements).toHaveLength(1);
    });
  });

  it('can set and get myAreas', async () => {
    let contextValues: any = {};

    await render(
      <StorageProvider>
        <TestComponent
          callback={ctx => {
            contextValues = ctx;
          }}
        />
      </StorageProvider>
    );

    // Vänta på initialisering
    await waitFor(() => {
      expect(contextValues.myAreas).toBeDefined();
    });

    // Uppdatera myAreas
    await act(() => {
      contextValues.setMyAreas(['area1', 'area2']);
    });

    // Vänta på uppdateringen
    await waitFor(() => {
      expect(contextValues.myAreas).toEqual(['area1', 'area2']);
    });
  });

  it('can set and get XP and level', async () => {
    let contextValues: any = {};

    await render(
      <StorageProvider>
        <TestComponent
          callback={ctx => {
            contextValues = ctx;
          }}
        />
      </StorageProvider>
    );

    // Vänta på initialisering
    await waitFor(() => {
      expect(contextValues.myXP).toBeDefined();
    });

    // Uppdatera XP och level
    await act(() => {
      contextValues.setMyXP(100);
      contextValues.setMyLevel(2);
    });

    // Vänta på uppdateringen
    await waitFor(() => {
      expect(contextValues.myXP).toBe(100);
      expect(contextValues.myLevel).toBe(2);
    });
  });

  it('throws error if useStorage is used outside provider', () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => useStorage()).toThrow();
    spy.mockRestore();
  });
});

it('records opening a tip without awarding XP and still rewards reading once', async () => {
  let context: ReturnType<typeof useStorage> | undefined;
  await render(
    <StorageProvider>
      <TestComponent
        callback={value => {
          context = value;
        }}
      />
    </StorageProvider>
  );
  await waitFor(() => expect(context?.isReadyForHealthSync).toBe(true));
  const initialXP = context!.myXP;
  await act(() => {
    context!.recordTipView('reading-reward-test');
  });
  expect(context!.myXP).toBe(initialXP);
  expect(context!.viewedTips.find(tip => tip.tipId === 'reading-reward-test')?.xpEarned).toBe(0);
  await act(() => {
    context!.claimTipReadingXP('reading-reward-test');
  });
  expect(context!.myXP).toBe(initialXP + 5);
  await act(() => {
    context!.claimTipReadingXP('reading-reward-test');
  });
  expect(context!.myXP).toBe(initialXP + 5);
  await act(() => {
    context!.claimTipReadingXP('reading-reward-test', 'timing');
  });
  expect(context!.myXP).toBe(initialXP + 10);
  expect(context!.viewedTips.find(tip => tip.tipId === 'reading-reward-test')?.timingRead).toBe(true);
  await act(() => {
    context!.claimTipReadingXP('reading-reward-test', 'timing');
  });
  expect(context!.myXP).toBe(initialXP + 10);
  await act(() => {
    context!.claimTipReadingXP('reading-reward-test', 'metrics');
  });
  expect(context!.myXP).toBe(initialXP + 15);
  expect(context!.viewedTips.find(tip => tip.tipId === 'reading-reward-test')?.metricsRead).toBe(true);
  await act(() => {
    context!.claimTipReadingXP('reading-reward-test', 'metrics');
  });
  expect(context!.myXP).toBe(initialXP + 15);
  await act(() => {
    context!.claimTipReadingXP('reading-reward-test', 'foods');
  });
  expect(context!.myXP).toBe(initialXP + 20);
  expect(context!.viewedTips.find(tip => tip.tipId === 'reading-reward-test')?.foodsRead).toBe(true);
  await act(() => {
    context!.claimTipReadingXP('reading-reward-test', 'foods');
  });
  expect(context!.myXP).toBe(initialXP + 20);
});
