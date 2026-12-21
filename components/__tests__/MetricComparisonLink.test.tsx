import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import MetricComparisonLink from '../metrics/MetricComparisonLink';

jest.mock('expo-router/react-navigation', () => ({ useTheme: () => ({ colors: {} }) }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: require('react-native').View, SafeAreaProvider: require('react-native').View, useSafeAreaInsets: () => ({ top: 0 }) }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('@/constants/Premium', () => ({ PREMIUM: true }));
jest.mock('@/components/ThemedText', () => ({ ThemedText: require('react-native').Text }));
jest.mock('@/components/ui/IconSymbol', () => ({ IconSymbol: () => null }));
jest.mock('@/components/ui/PremiumBottomSheet', () => () => null);
jest.mock('@/components/ui/inputs/DateTimeInput', () => ({
  DateTimeInput: ({ onChange }: { onChange: (date: Date) => void }) => {
    const { Button } = require('react-native');
    return <Button title="Choose date" onPress={() => onChange(new Date(2024, 1, 28))} />;
  },
}));
jest.mock('@/components/ThemedModal', () => ({
  ThemedModal: ({ children, onSave, onClose }: React.ComponentProps<typeof import('@/components/ThemedModal').ThemedModal>) => {
    const { Button } = require('react-native');
    return <>{children}<Button title="Cancel" onPress={onClose} /><Button title="Apply" onPress={onSave} /></>;
  },
}));

it('previews equal periods and discards a cancelled selection', async () => {
  const change = jest.fn();
  const screen = await render(<MetricComparisonLink metricId="deep_sleep" end="2025-03-31" days={7} choice={{ mode: 'none' }} onChange={change} />);
  await fireEvent.press(screen.getByText('comparison.title'));
  await fireEvent.press(screen.getByText('comparison.month'));
  expect(screen.getByText(/2025-02-22 – 2025-02-28/)).toBeTruthy();
  await fireEvent.press(screen.getByText('Cancel'));
  expect(change).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText('comparison.title'));
  await fireEvent.press(screen.getByText('comparison.custom'));
  await fireEvent.press(screen.getByText('Choose date'));
  expect(screen.getByText(/2024-02-28 – 2024-03-05/)).toBeTruthy();
  await fireEvent.press(screen.getByText('Apply'));
  expect(change).toHaveBeenCalledWith({ mode: 'custom', start: '2024-02-28' });
});

it('opens the searchable list and applies a different metric', async () => {
  const change = jest.fn();
  const screen = await render(<MetricComparisonLink metricId="deep_sleep" end="2025-03-31" days={7} choice={{ mode: 'none' }} onChange={change} />);
  await fireEvent.press(screen.getByText('comparison.title'));
  await fireEvent.press(screen.getByText('comparison.other'));
  await fireEvent.changeText(screen.getByPlaceholderText('trendChart.compareMetrics'), 'rem_sleep');
  await fireEvent.press(screen.getByText('rem_sleep.name'));
  await fireEvent.press(screen.getByText('Apply'));
  expect(change).toHaveBeenCalledWith({ mode: 'metric', id: 'rem_sleep' });
});
