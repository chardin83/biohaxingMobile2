import { fireEvent, render, within } from '@testing-library/react-native';

import { VerdictValue } from '@/types/verdict';

import TipsList from '../ui/TipsList';

const mockPush = jest.fn();
const mockStorage = { myLevel: 3, viewedTips: [] as any[], nutritionXpClaims: {} };
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('expo-router/react-navigation', () => ({ useTheme: () => ({ colors: {} }) }));
jest.mock('@/src/context/StorageContext', () => ({ useStorage: () => mockStorage }));
jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string, options?: any) => `${key}${options ? ':' + (options.level ?? options.count) : ''}` }),
}));
jest.mock('@/locales/tips', () => ({
  tips: [
    { id: 'lower', level: 1 },
    { id: 'current', level: 3 },
    { id: 'next', level: 4 },
    { id: 'future-a', level: 5 },
    { id: 'future-b', level: 5 },
    { id: 'future-c', level: 6 },
  ].map(tip => ({ ...tip, areas: [{ id: 'energy' }] })),
}));
jest.mock('../ThemedText', () => ({
  ThemedText: ({ children }: any) => {
    const mockReact = require('react');
    return mockReact.createElement(require('react-native').Text, null, children);
  },
}));
jest.mock('../ui/Card', () => ({
  Card: ({ title, children }: any) => {
    const mockReact = require('react');
    const { View, Text } = require('react-native');
    return mockReact.createElement(View, { testID: title }, mockReact.createElement(Text, null, title), children);
  },
}));
jest.mock('../ui/IconSymbol', () => ({ IconSymbol: () => null }));
jest.mock('../ui/TipCard', () => ({
  __esModule: true,
  default: ({ tip, locked, onPress }: any) => {
    const mockReact = require('react');
    const { Pressable, Text } = require('react-native');
    return mockReact.createElement(Pressable, { onPress }, mockReact.createElement(Text, null, `${locked ? '🔒 ' : ''}${tip.id}`));
  },
}));

beforeEach(() => {
  mockPush.mockClear();
  mockStorage.myLevel = 3;
  mockStorage.viewedTips = [];
});

it('shows unlocked tips and the next level, then counts higher levels without revealing their tips', async () => {
  const { getByRole, getByText, queryByText, rerender } = await render(<TipsList areaId="energy" />);
  await fireEvent.press(getByText('tipsList.levelTitle:1'));
  expect(getByText('lower')).toBeTruthy();
  expect(getByText('current')).toBeTruthy();
  const level4 = getByRole('button', { name: 'tipsList.levelTitle:4' });
  expect(within(level4).getByText('tipsList.exploreNextLevel')).toBeTruthy();
  await fireEvent.press(level4);
  expect(getByText('🔒 next')).toBeTruthy();
  expect(queryByText('🔒 future-a')).toBeNull();
  await fireEvent.press(getByText('tipsList.lockedLevels'));
  expect(getByText('🔒 tipsList.levelTitle:5')).toBeTruthy();
  expect(getByText('tipsList.lockedTips:2')).toBeTruthy();
  expect(getByText('🔒 tipsList.levelTitle:6')).toBeTruthy();
  expect(getByText('tipsList.lockedTips:1')).toBeTruthy();
  expect(queryByText(/future-/)).toBeNull();
  mockStorage.myLevel = 4;
  await rerender(<TipsList areaId="energy" />);
  expect(getByText('next')).toBeTruthy();
  const level5 = getByRole('button', { name: 'tipsList.levelTitle:5' });
  expect(within(level5).getByText('tipsList.exploreNextLevel')).toBeTruthy();
  await fireEvent.press(level5);
  expect(getByText('🔒 future-a')).toBeTruthy();
  expect(queryByText('🔒 tipsList.levelTitle:5')).toBeNull();
});

it('opens the selected tip after verdict filtering and keeps higher levels hidden when showing all', async () => {
  mockStorage.viewedTips = [{ tipId: 'lower', verdict: VerdictValue.NotInterested, askedQuestions: [], xpEarned: 0 }];
  const { getByText, queryByText } = await render(<TipsList areaId="energy" />);
  expect(queryByText('lower')).toBeNull();
  await fireEvent.press(getByText('current'));
  expect(mockPush).toHaveBeenCalledWith({ pathname: '/dashboard/area/[areaId]/details', params: { areaId: 'energy', tipId: 'current' } });
  await fireEvent.press(getByText('tipsList.showAll:1'));
  await fireEvent.press(getByText('tipsList.levelTitle:1'));
  expect(getByText('lower')).toBeTruthy();
  expect(queryByText('🔒 future-a')).toBeNull();
  await fireEvent.press(getByText('tipsList.lockedLevels'));
  expect(getByText('🔒 tipsList.levelTitle:5')).toBeTruthy();
  expect(queryByText(/future-/)).toBeNull();
});

it('starts with only the current level expanded and lets each level toggle', async () => {
  const { getByRole, getByText, queryByText } = await render(<TipsList areaId="energy" />);
  const currentLevel = getByRole('button', { name: 'tipsList.levelTitle:3' });
  expect(within(currentLevel).getByText('tipsList.yourLevel')).toBeTruthy();
  expect(currentLevel.props.accessibilityState.expanded).toBe(true);
  for (const title of ['tipsList.levelTitle:1', 'tipsList.levelTitle:4', 'tipsList.lockedLevels']) {
    expect(getByRole('button', { name: title }).props.accessibilityState.expanded).toBe(false);
  }
  expect(getByText('current')).toBeTruthy();
  expect(queryByText('lower')).toBeNull();
  expect(queryByText('🔒 next')).toBeNull();
  await fireEvent.press(getByText('tipsList.levelTitle:1'));
  expect(getByText('lower')).toBeTruthy();
  await fireEvent.press(getByText('tipsList.levelTitle:1'));
  expect(queryByText('lower')).toBeNull();
  await fireEvent.press(currentLevel);
  expect(queryByText('current')).toBeNull();
});
