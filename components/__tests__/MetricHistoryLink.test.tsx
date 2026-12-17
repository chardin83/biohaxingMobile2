import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';

import sv from '@/locales/sv/metrics.json';

import MetricHistoryLink from '../metrics/MetricHistoryLink';

const mockSleep = jest.fn();
const mockSave = jest.fn();
const mockUpdate = jest.fn();
const mockFinish = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('expo-router/react-navigation', () => ({ useTheme: () => ({ colors: {} }) }));
jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => require('@/locales/sv/metrics.json').history[key.split('.')[1]] ?? key }),
}));
jest.mock('@/constants/Premium', () => ({ PREMIUM: true }));
jest.mock('@/src/context/StorageContext', () => ({
  useStorage: () => ({ isReadyForHealthSync: true, metricEntries: [{ metricId: 'deep_sleep', recordedAt: '2021-01-02', origin: 'healthkit' }],
    addOlderMetricEntries: mockSave, updateExistingSleep: mockUpdate }),
}));
jest.mock('@/wearables/wearableProvider', () => ({
  useWearable: () => ({
    adapter: { source: 'healthkit', getSleep: mockSleep }, isSyncing: false, beginSync: () => true, finishSync: mockFinish,
  }),
}));
jest.mock('@/components/ThemedText', () => ({ ThemedText: require('react-native').Text }));
jest.mock('@/components/ui/IconSymbol', () => ({ IconSymbol: () => null }));
jest.mock('@/components/ui/PremiumBottomSheet', () => () => null);
jest.mock('@/components/ThemedModal', () => ({
  ThemedModal: ({ children, onSave, onClose, okLabel, onSaveDisabled }: React.ComponentProps<typeof import('@/components/ThemedModal').ThemedModal>) => {
    const { Button } = require('react-native');
    return (
      <>
        {children}
        <Button title="Avbryt" onPress={onClose} />
        <Button title={okLabel} onPress={onSave} disabled={onSaveDisabled} />
      </>
    );
  },
}));

it('shows five options and imports the sleep group only after confirmation', async () => {
  const screen = await render(<MetricHistoryLink metricId="deep_sleep" metricName="Djupsömn" />);
  const link = screen.getByRole('link', { name: sv.history.title });
  await fireEvent.press(link);
  expect(screen.getAllByRole('radio')).toHaveLength(5);
  expect(screen.getByText(sv.history.allSleep)).toBeTruthy();
  await fireEvent.press(screen.getByText('Avbryt'));
  expect(mockSleep).not.toHaveBeenCalled();
  await fireEvent.press(link);
  await fireEvent.press(screen.getByRole('radio', { name: sv.history.all }));
  mockSleep.mockResolvedValueOnce([{
    source: 'healthkit', date: '2019-01-02', durationMinutes: 400, stages: { deepMinutes: 50, remMinutes: 80 },
  }]);
  await fireEvent.press(screen.getByText(sv.history.fetch));
  await waitFor(() => expect(mockFinish).toHaveBeenCalled());
  expect(mockSleep).toHaveBeenCalledWith(expect.objectContaining({ start: new Date(0).toISOString() }));
  expect(mockSave.mock.calls[0][0].map((entry: { metricId: string }) => entry.metricId)).toEqual(['sleep_duration', 'deep_sleep', 'rem_sleep']);
  expect(screen.getByText(sv.history.done)).toBeTruthy();
});

it('recalculates only existing sleep values when selected and resets on reopen', async () => {
  jest.clearAllMocks();
  const screen = await render(<MetricHistoryLink metricId="deep_sleep" metricName="Djupsömn" />);
  const link = screen.getByRole('link', { name: sv.history.title });
  await fireEvent.press(link);
  await fireEvent.press(screen.getByRole('checkbox', { name: sv.history.recalculateSleep }));
  await fireEvent.press(screen.getByRole('radio', { name: sv.history.all }));
  expect(screen.getByText(sv.history.recalculateInfo)).toBeTruthy();
  mockSleep.mockResolvedValueOnce([{
    source: 'healthkit', date: '2021-01-02', durationMinutes: 400, stages: { deepMinutes: 73 },
  }]);
  await fireEvent.press(screen.getByText(sv.history.recalculate));
  await waitFor(() => expect(mockUpdate).toHaveBeenCalledWith([expect.objectContaining({ metricId: 'deep_sleep', value: 73 })]));
  expect(mockSave).not.toHaveBeenCalled();
  await fireEvent.press(link);
  expect(screen.getByText(sv.history.fetch)).toBeTruthy();
});
