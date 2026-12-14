import { act, fireEvent, render } from '@testing-library/react-native';

import DashboardScreen from '@/app/(tabs)/dashboard';

const mockPush = jest.fn();
const mockStorage = {
  myAreas: ['energy'], myXP: 5, myLevel: 1, viewedTips: [] as any[], nutritionXpClaims: {} as Record<string, any>,
  plans: { training: [], nutrition: [], other: [], supplements: [] },
};
jest.mock('@/src/context/StorageContext', () => ({ useStorage: () => mockStorage }));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('expo-router/react-navigation', () => ({ useTheme: () => ({ colors: jest.requireActual('@/src/theme/Colors').Colors.light, dark: false }) }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('@/locales/tips', () => ({ tips: [{ id: 'example', areas: [{ id: 'energy' }, { id: 'sleepQuality' }] }] }));
jest.mock('../DashboardSyncSummary', () => ({
  DashboardSyncSummary: () => require('react').createElement(require('react-native').Text, null, 'Syncing in progress'),
}));
jest.mock('../ui/Container', () => ({ __esModule: true, default: require('react-native').View }));
jest.mock('../ui/InfoButtonWithText', () => ({ InfoButtonWithText: require('react-native').View }));
jest.mock('../ui/ProgressbarWithLabel', () => ({ __esModule: true, default: () => null }));
jest.mock('../ui/AppCard', () => ({ __esModule: true, default: ({ title, xp, onPress }: any) => {
  const mockReact = require('react');
  const { Pressable, Text } = require('react-native');
  return mockReact.createElement(Pressable, { onPress }, mockReact.createElement(Text, null, title), mockReact.createElement(Text, null, `${xp} XP`));
} }));
jest.mock('../ui/XPBadge', () => ({ __esModule: true, default: ({ amount }: any) => {
  return require('react').createElement(require('react-native').Text, null, `${amount} XP`);
} }));
jest.mock('../ui/InformationCardLink', () => ({ InformationCardLink: ({ title, onPress }: any) => {
  const mockReact = require('react');
  const { Text, Pressable } = require('react-native');
  return mockReact.createElement(Pressable, { onPress }, mockReact.createElement(Text, null, title));
} }));

beforeEach(() => {
  jest.useFakeTimers();
  mockPush.mockClear();
  mockStorage.myAreas = ['energy'];
  mockStorage.viewedTips = [];
  mockStorage.nutritionXpClaims = {};
});

afterEach(() => jest.useRealTimers());

async function renderDashboardContent() {
  await act(async () => jest.advanceTimersByTime(40));
}

it('shows the image and level before revealing hidden areas with earned XP', async () => {
  mockStorage.viewedTips = [{ tipId: 'example', xpEarned: 5 }];
  const screen = await render(<DashboardScreen />);
  expect(screen.getByTestId('dashboard-image')).toBeVisible();
  expect(screen.getByText('GENERAL.LEVEL 1')).toBeVisible();
  expect(screen.getByText('Syncing in progress')).toBeVisible();
  expect(screen.queryByText('areas:energy.title')).toBeNull();
  await renderDashboardContent();
  expect(await screen.findByText('common:dashboard.hiddenAreasXP')).toBeTruthy();
  expect(screen.queryByText('areas:sleepQuality.title')).toBeNull();
  await fireEvent.press(screen.getByText('common:dashboard.hiddenAreasXP'));
  expect(screen.queryByText('common:dashboard.hiddenAreasXP')).toBeNull();
  expect(screen.getByText('areas:energy.title')).toBeTruthy();
  expect(screen.getByText('areas:sleepQuality.title')).toBeTruthy();
  await fireEvent.press(screen.getByText('areas:sleepQuality.title'));
  expect(mockPush).toHaveBeenCalledWith({ pathname: '/dashboard/area/[areaId]', params: { areaId: 'sleepQuality' } });
});

it('also includes XP earned from goals', async () => {
  mockStorage.nutritionXpClaims = { example: { tipId: 'example', xp: 10 } };
  const screen = await render(<DashboardScreen />);
  await renderDashboardContent();
  expect(await screen.findByText('common:dashboard.hiddenAreasXP')).toBeTruthy();
  await fireEvent.press(screen.getByText('common:dashboard.hiddenAreasXP'));
  expect(screen.getByText('areas:sleepQuality.title')).toBeTruthy();
  expect(screen.getAllByText('10 XP')).toHaveLength(2);
});

it('hides the notice when hidden areas have no XP or all earned areas are selected', async () => {
  const screen = await render(<DashboardScreen />);
  await renderDashboardContent();
  expect(await screen.findByText('areas:energy.title')).toBeTruthy();
  expect(screen.queryByText('common:dashboard.hiddenAreasXP')).toBeNull();
  mockStorage.viewedTips = [{ tipId: 'example', xpEarned: 5 }];
  mockStorage.myAreas = ['energy', 'sleepQuality'];
  await screen.rerender(<DashboardScreen />);
  expect(screen.queryByText('common:dashboard.hiddenAreasXP')).toBeNull();
});
