import { act, render } from '@testing-library/react-native';
import { AppState } from 'react-native';

import { tips } from '@/locales/tips';
import { withHRVGoalResults } from '@/services/targetProgress/habitResultStorage';
import type { PlanTipEntry } from '@/src/context/storage/plans/planTypes';

import TipGoalConfirmation from '../metrics/TipGoalConfirmation';

const tip = tips.find(item => item.id === 'hrv_recovery_monitoring')!;

const mockLog = jest.fn();
const makePlan = (tipId: string, startedAt: string, planCategory: PlanTipEntry['planCategory']): PlanTipEntry => ({
  id: `plan-${tipId}`,
  tipId,
  startedAt,
  planCategory,
  createdBy: 'user',
  editedAt: startedAt,
  editedBy: 'user',
});
const mockStorage = {
  plans: {
    other: [makePlan('hrv_recovery_monitoring', '2026-01-01', 'other')],
    nutrition: [] as PlanTipEntry[],
  },
  dailyHabitTracking: {} as Record<string, Record<string, { isFulfilled: boolean }>>,
};
jest.mock('@/src/context/StorageContext', () => ({ useStorage: () => mockStorage }));
jest.mock('@/hooks/useHabitTracking', () => ({ useHabitTracking: () => ({ logHabit: mockLog }) }));
jest.mock('expo-router/react-navigation', () => ({ useIsFocused: () => true, useTheme: () => ({ colors: jest.requireActual('@/src/theme/Colors').Colors.light }) }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('../ui/IconSymbol', () => ({ IconSymbol: () => null }));

beforeEach(() => {
  AppState.currentState = 'active';
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2026-10-11T12:00:00Z'));
  mockLog.mockClear();
  mockStorage.dailyHabitTracking = {};
  mockStorage.plans.nutrition = [];
  mockStorage.plans.other = [makePlan('hrv_recovery_monitoring', '2026-01-01', 'other')];
});
afterEach(() => jest.useRealTimers());

it('records today after five seconds and displays the persisted confirmation', async () => {
  const screen = await render(<TipGoalConfirmation tip={tip} />);
  await act(() => jest.advanceTimersByTime(4900));
  expect(mockLog).not.toHaveBeenCalled();
  await act(() => jest.advanceTimersByTime(100));
  expect(mockLog).toHaveBeenCalledWith({ trackingKey: 'hrv_recovery_review', selectedDate: '2026-10-11', value: 1, slot: 'daily' });
  mockStorage.dailyHabitTracking = { '2026-10-11': { hrv_recovery_review: { isFulfilled: true } } };
  await screen.rerender(<TipGoalConfirmation tip={tip} />);
  expect(screen.getByText('hrv_recovery_monitoring.goalReview.completedTitle')).toBeTruthy();
  expect(screen.queryByTestId('countdown-circle')).toBeNull();
});

it('does not start a countdown before the tip was added', async () => {
  mockStorage.plans.other = [makePlan('hrv_recovery_monitoring', '2026-10-12', 'other')];
  const screen = await render(<TipGoalConfirmation tip={tip} />);
  expect(screen.queryByTestId('countdown-circle')).toBeNull();
  await act(() => jest.advanceTimersByTime(5000));
  expect(mockLog).not.toHaveBeenCalled();
});

it('uses the tip configuration for the countdown and confirmation text', async () => {
  const configuredTip = {
    ...tip,
    goalConfirmation: { ...tip.goalConfirmation!, seconds: 2, pendingTitleKey: 'custom.pending', completedTitleKey: 'custom.completed' },
  };
  const screen = await render(<TipGoalConfirmation tip={configuredTip} />);
  expect(screen.getByText('custom.pending')).toBeTruthy();
  await act(() => jest.advanceTimersByTime(2000));
  expect(mockLog).toHaveBeenCalledTimes(1);
});

it('does not show a confirmation for a tip without that configuration', async () => {
  const screen = await render(<TipGoalConfirmation tip={{ ...tip, goalConfirmation: undefined }} />);
  expect(screen.queryByTestId('countdown-circle')).toBeNull();
});

it('records the GI review once after five seconds and keeps it separate from HRV', async () => {
  const gi = tips.find(item => item.id === 'glycemic_index')!;
  mockStorage.plans.other = [];
  mockStorage.plans.nutrition = [makePlan('glycemic_index', '2026-01-01', 'nutrition')];
  const screen = await render(<TipGoalConfirmation tip={gi} />);
  await act(() => jest.advanceTimersByTime(4900));
  expect(mockLog).not.toHaveBeenCalled();
  await act(() => jest.advanceTimersByTime(100));
  expect(mockLog).toHaveBeenCalledWith({ trackingKey: 'glycemic_index_review', selectedDate: '2026-10-11', value: 1, slot: 'daily' });
  mockStorage.dailyHabitTracking = { '2026-10-11': { glycemic_index_review: { isFulfilled: true } } };
  await screen.rerender(<TipGoalConfirmation tip={gi} />);
  expect(screen.getByText('glycemic_index.goalReview.completedTitle')).toBeTruthy();
  expect(screen.queryByTestId('countdown-circle')).toBeNull();
  await act(() => jest.advanceTimersByTime(10000));
  expect(mockLog).toHaveBeenCalledTimes(1);
});

it('links the GI goal directly to its metric page with the daily confirmation context', () => {
  const gi = tips.find(item => item.id === 'glycemic_index')!;
  expect(gi.goalLinks?.[0].href).toEqual({ pathname: '/(stack)/plan/[tipId]/metric/[metricId]', params: { tipId: 'glycemic_index', metricId: 'glycemic_index' } });
});

it('tracks the recovery visit separately from the dated HRV measurement', async () => {
  await render(<TipGoalConfirmation tip={tip} />);
  await act(() => jest.advanceTimersByTime(5000));
  expect(mockLog).toHaveBeenCalledTimes(1);
  const tracking = {
    '2026-10-11': { hrv_recovery_review: { value: 1, isFulfilled: true } },
  };
  const yesterday = { metricId: 'hrv_rmssd', value: 45, unit: 'ms', recordedAt: '2026-10-10T12:00:00Z' } as const;
  const today = { ...yesterday, metricId: 'hrv_sdnn', recordedAt: '2026-10-11T12:00:00Z' } as const;
  const plans = mockStorage.plans.other;
  expect(withHRVGoalResults(tracking, [yesterday], plans)['2026-10-11']).not.toHaveProperty('hrv_recorded');
  expect(withHRVGoalResults({}, [today], plans)['2026-10-11']).toEqual({
    hrv_recorded: { value: 1, isFulfilled: true, targetAmount: 1 },
  });
});
