import { render } from '@testing-library/react-native';
import React from 'react';
import { ActivityIndicator } from 'react-native';

import IndexRedirector from '../../../../app/(tabs)/index';

const mockReplace = jest.fn();
let mockFocused = false;
let mockStep = 5;
let mockInitialized = true;
jest.mock('expo-router', () => ({ useRouter: () => ({ replace: mockReplace }) }));
jest.mock('expo-router/react-navigation', () => ({
  useIsFocused: () => mockFocused,
  useTheme: () => ({ colors: jest.requireActual('@/src/theme/Colors').Colors.light, dark: false }),
}));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('@/components/ui/Container', () => ({ __esModule: true, default: require('react-native').View }));
jest.mock('@/src/context/StorageContext', () => ({
  useStorage: () => ({ hasCompletedOnboarding: true, isInitialized: mockInitialized, myLevel: 1, onboardingStep: mockStep }),
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockFocused = false;
  mockStep = 5;
  mockInitialized = true;
});
it('shows the dashboard artwork without a spinner while startup storage loads', () => {
  mockInitialized = false;
  mockFocused = true;
  const screen = render(<IndexRedirector />);
  expect(screen.getByTestId('dashboard-image')).toBeVisible();
  expect(screen.UNSAFE_queryAllByType(ActivityIndicator)).toHaveLength(0);
  expect(screen.queryByText('GENERAL.LEVEL 1')).toBeNull();
  expect(mockReplace).not.toHaveBeenCalled();

  mockInitialized = true;
  screen.rerender(<IndexRedirector />);
  expect(screen.getByText('GENERAL.LEVEL 1')).toBeVisible();
  expect(mockReplace).toHaveBeenCalledWith('/dashboard');
});
it('does not override health configuration navigation when onboarding status changes offscreen', () => {
  const screen = render(<IndexRedirector />);
  mockStep = 7;
  screen.rerender(<IndexRedirector />);
  expect(mockReplace).not.toHaveBeenCalled();
});
it('redirects to the dashboard only when the entry screen is focused', () => {
  mockFocused = true;
  const screen = render(<IndexRedirector />);
  expect(mockReplace).toHaveBeenCalledWith('/dashboard');
  mockReplace.mockClear();
  mockFocused = false;
  mockStep = 7;
  screen.rerender(<IndexRedirector />);
  expect(mockReplace).not.toHaveBeenCalled();
});
