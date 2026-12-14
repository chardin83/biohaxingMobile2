import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';

import LifeStylePage from '@/app/(stack)/lifestyle';
import { toDateKey } from '@/utils/dateUtils';

const mockSave = jest.fn().mockResolvedValue(undefined);
jest.mock('@/components/ui/IconSymbol', () => ({ IconSymbol: () => null }));
jest.mock('@/components/ui/AppButton', () => () => null);
jest.mock('expo-router/react-navigation', () => ({ useTheme: () => ({ colors: jest.requireActual('@/src/theme/Colors').Colors.dark, dark: true }) }));
jest.mock('@gorhom/bottom-sheet', () => {
  const mockReact = require('react');
  const { View } = require('react-native');
  return {
    BottomSheetModal: mockReact.forwardRef(({ children }: React.PropsWithChildren, ref: React.Ref<unknown>) => {
      const [visible, setVisible] = mockReact.useState(false);
      mockReact.useImperativeHandle(ref, () => ({ present: () => setVisible(true) }));
      return visible ? mockReact.createElement(View, null, children) : null;
    }),
    BottomSheetScrollView: View,
  };
});
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: { factor: string }) => key === 'lifeStyle.aboutFactor' ? `About ${options?.factor}` : key,
    i18n: { language: 'sv' },
  }),
}));
jest.mock('@/components/ui/Container', () => {
  const { View } = require('react-native');
  return ({ children }: any) => <View>{children}</View>;
});
jest.mock('@/src/context/StorageContext', () => ({ useStorage: () => ({
  lifeStyleLog: {}, lifeStyleLoading: false, logLifeStyleEntry: mockSave,
}) }));

beforeEach(() => mockSave.mockReset().mockResolvedValue(undefined));

it('opens a lifestyle factor’s information without recording an answer', async () => {
  const screen = await render(<LifeStylePage />);
  await fireEvent.press(screen.getByRole('button', { name: 'About common:lifeStyle.items.caffeine.name' }), { stopPropagation: jest.fn() });
  expect(screen.getByText('lifeStyle.items.caffeine.description')).toBeTruthy();
  expect(screen.getByText('lifeStyle.items.caffeine.loggingReason')).toBeTruthy();
  expect(mockSave).not.toHaveBeenCalled();
});

it.each(['caffeine', 'caffeineBeforeSleep', 'intenseExerciseBeforeSleep'])('logs %s as a lifestyle entry', async id => {
  const screen = await render(<LifeStylePage />);
  await fireEvent.press(screen.getByLabelText(`common:lifeStyle.items.${id}.name: common:filter.yes`));
  await waitFor(() => expect(mockSave).toHaveBeenCalledWith(toDateKey(new Date()), id, true));
});

it('saves yes and no for the selected day and navigates back to today', async () => {
  const screen = await render(<LifeStylePage />);
  await fireEvent.press(screen.getByLabelText('common:lifeStyle.items.dimmedLights.name: common:filter.no'));
  await waitFor(() => expect(mockSave).toHaveBeenCalledWith(toDateKey(new Date()), 'dimmedLights', false));
  await waitFor(() => expect(screen.getByLabelText('common:lifeStyle.items.dimmedLights.name: common:filter.no').props.accessibilityState.disabled).toBe(false));
  await fireEvent.press(screen.getByRole('button', { name: 'general.previousPeriod' }));
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  await fireEvent.press(screen.getByLabelText('common:lifeStyle.items.calmActivity.name: common:filter.yes'));
  await waitFor(() => expect(mockSave).toHaveBeenCalledWith(toDateKey(yesterday), 'calmActivity', true));
  await fireEvent.press(screen.getByRole('button', { name: 'general.nextPeriod' }));
  await waitFor(() => expect(screen.getByLabelText('common:lifeStyle.items.calmActivity.name: common:filter.no').props.accessibilityState.disabled).toBe(false));
  await fireEvent.press(screen.getByRole('button', { name: 'general.nextPeriod' }));
  await fireEvent.press(screen.getByLabelText('common:lifeStyle.items.calmActivity.name: common:filter.no'));
  await waitFor(() => expect(mockSave).toHaveBeenLastCalledWith(toDateKey(new Date()), 'calmActivity', false));
});

it('shows a save error and lets the user retry', async () => {
  mockSave.mockRejectedValueOnce(new Error('Storage failed'));
  const screen = await render(<LifeStylePage />);
  await fireEvent.press(screen.getByLabelText('common:lifeStyle.items.reducedScreens.name: common:filter.yes'));
  await waitFor(() => expect(screen.getByText('common:lifeStyle.saveError')).toBeTruthy());
  await fireEvent.press(screen.getByLabelText('common:lifeStyle.items.reducedScreens.name: common:filter.no'));
  await waitFor(() => expect(screen.queryByText('common:lifeStyle.saveError')).toBeNull());
  expect(mockSave).toHaveBeenLastCalledWith(toDateKey(new Date()), 'reducedScreens', false);
});
