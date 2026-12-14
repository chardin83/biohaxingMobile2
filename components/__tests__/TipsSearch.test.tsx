import { act, fireEvent, render } from '@testing-library/react-native';

import TipsSearchScreen from '@/app/(tabs)/search';

const mockStorage = {
  userProfile: {} as { birthDate?: string },
  myLevel: 2,
  plans: { training: [{ tipId: 'current' }], nutrition: [], other: [], supplements: [] },
};
const mockTranslate = jest.fn((key: string, options?: any) => `${key}${options ? ':' + (options.level ?? options.count) : ''}`);
const mockPush = jest.fn();
const mockParams: { planCategories?: string; targetPeriods?: string; goalIntro?: string; fromPlan?: string; inPlan?: string; filterRequestId?: string } = {};
jest.mock('@/src/context/StorageContext', () => ({ useStorage: () => mockStorage }));
jest.mock('expo-router', () => ({ router: { push: (...args: unknown[]) => mockPush(...args) }, useLocalSearchParams: () => mockParams }));
jest.mock('expo-router/react-navigation', () => ({ useTheme: () => ({ colors: jest.requireActual('@/src/theme/Colors').Colors.light, dark: false }) }));
jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: mockTranslate }),
}));
jest.mock('@/locales/tips', () => ({
  tips: [
    { id: 'basic', level: 1, targetPeriod: 'daily', habitTargets: [{ trackingKey: 'example', amount: 5, unit: 'minutes' }] },
    { id: 'current', level: 2, minAge: 65 },
    { id: 'advanced', level: 3 },
    { id: 'hidden-a', level: 4 },
    { id: 'hidden-b', level: 4 },
    { id: 'hidden-c', level: 5 },
  ].map(tip => ({ ...tip, title: tip.id, description: { descriptionKey: `${tip.id}.description` }, areas: [{ id: 'energy' }] })),
}));
jest.mock('@/locales/bodyParts', () => ({ bodyParts: [] }));
jest.mock('../ui/Container', () => ({
  __esModule: true,
  default: ({ children }: any) => {
    const mockReact = require('react');
    return mockReact.createElement(require('react-native').View, null, children);
  },
}));
jest.mock('../ui/IconSymbol', () => ({ IconSymbol: () => null }));
jest.mock('../ui/inputs/TextInput', () => ({
  __esModule: true,
  default: ({ value, onChangeText }: any) => {
    const mockReact = require('react');
    return mockReact.createElement(require('react-native').TextInput, { testID: 'search-input', value, onChangeText });
  },
}));

beforeEach(() => {
  jest.useFakeTimers();
  mockStorage.myLevel = 2;
  mockStorage.userProfile = {};
  mockTranslate.mockClear();
  mockPush.mockClear();
  delete mockParams.planCategories;
  delete mockParams.targetPeriods;
  delete mockParams.goalIntro;
  delete mockParams.fromPlan;
  delete mockParams.inPlan;
  delete mockParams.filterRequestId;
});

afterEach(async () => {
  try {
    // Finish pending VirtualizedList batches inside React's update scope.
    await act(async () => {
      await jest.runOnlyPendingTimersAsync();
    });
  } finally {
    jest.useRealTimers();
  }
});

it('defaults add-goal searches to unplanned tips and reapplies it on a new add request', async () => {
  Object.assign(mockParams, { inPlan: 'no', filterRequestId: 'first' });
  const screen = await render(<TipsSearchScreen />);
  expect(screen.queryByText('tips:current')).toBeNull();
  expect(screen.getByText('tips:basic')).toBeTruthy();
  expect(screen.getByText('common:filter.inPlan: common:filter.no')).toBeTruthy();
  await fireEvent.press(screen.getByText('common:filter.clearAll'));
  expect(screen.getByText('tips:current')).toBeTruthy();
  mockParams.filterRequestId = 'second';
  await screen.rerender(<TipsSearchScreen />);
  expect(screen.queryByText('tips:current')).toBeNull();
});

it('preserves the plan origin when opening a tip from search', async () => {
  mockParams.fromPlan = '1';
  const screen = await render(<TipsSearchScreen />);
  await fireEvent.press(screen.getByText('tips:current'));
  expect(mockPush).toHaveBeenCalledWith(expect.objectContaining({ params: { tipId: 'current', expandAreas: '1', fromPlan: '1' } }));
});

it('filters planned and unplanned tips and clears the plan filter', async () => {
  const screen = await render(<TipsSearchScreen />);
  await fireEvent.press(screen.getByText('Filter'));
  await fireEvent.press(screen.getByText('common:filter.yes'));
  expect(screen.getByText('tips:current')).toBeTruthy();
  expect(screen.queryByText('tips:basic')).toBeNull();
  await fireEvent.press(screen.getByText('common:filter.no'));
  expect(screen.queryByText('tips:current')).toBeNull();
  expect(screen.getByText('tips:basic')).toBeTruthy();
  await fireEvent.press(screen.getByText('common:filter.clearAll'));
  expect(screen.getByText('tips:current')).toBeTruthy();
  expect(screen.getByText('tips:basic')).toBeTruthy();
});

it('groups results by level, previews the next level with a lock, and counts hidden tips per level', async () => {
  const { getByText, queryByText, getByRole, queryByRole } = await render(<TipsSearchScreen />);
  expect(getByText('tips:current')).toBeTruthy();
  expect(getByText('tips:basic')).toBeTruthy();
  expect(getByRole('button', { name: 'common:tipsList.levelTitle:2 · common:tipsList.yourLevel' }).props.accessibilityState.expanded).toBe(true);
  expect(getByText('tips:basic')).toBeTruthy();
  expect(getByRole('button', { name: 'common:tipsList.levelTitle:1' }).props.accessibilityState.expanded).toBe(true);
  expect(getByRole('button', { name: 'common:tipsList.levelTitle:3 · common:tipsList.exploreNextLevel' }).props.accessibilityState.expanded).toBe(true);
  expect(getByText('🔒 tips:advanced')).toBeTruthy();
  await fireEvent.press(getByText('🔒 tips:advanced'));
  expect(mockPush).toHaveBeenCalledWith(expect.objectContaining({ params: { tipId: 'advanced', expandAreas: '1' } }));
  expect(getByText('🔒 common:tipsList.lockedTips:2')).toBeTruthy();
  expect(getByText('🔒 common:tipsList.lockedTips:1')).toBeTruthy();
  expect(queryByRole('button', { name: 'common:tipsList.levelTitle:4' })).toBeNull();
  expect(queryByText('tips:hidden-a')).toBeNull();
  expect(queryByText('tips:hidden-b')).toBeNull();
});

it('renders individual tips in batches and keeps their level collapsible', async () => {
  const { tips } = jest.requireMock('@/locales/tips');
  const originalCount = tips.length;
  for (let index = 0; index < 40; index++) {
    const id = `extra-${String(index).padStart(2, '0')}`;
    tips.push({ id, title: id, level: 2, description: { descriptionKey: `${id}.description` }, areas: [{ id: 'energy' }] });
  }
  try {
    const screen = await render(<TipsSearchScreen />);
    const levelName = 'common:tipsList.levelTitle:2 · common:tipsList.yourLevel';
    expect(screen.getByText('tips:extra-00')).toBeVisible();
    expect(screen.queryByText('tips:extra-39')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: levelName }));
    expect(screen.getByRole('button', { name: levelName }).props.accessibilityState.expanded).toBe(false);
    expect(screen.queryByText('tips:extra-00')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: levelName }));
    expect(screen.getByText('tips:extra-00')).toBeVisible();
    await screen.unmount();
  } finally {
    tips.length = originalCount;
  }
});

it('shows the training introduction below filters when opened from a goal link', async () => {
  Object.assign(mockParams, { planCategories: 'training', targetPeriods: 'daily,weekly', goalIntro: 'training' });
  const screen = await render(<TipsSearchScreen />);
  expect(screen.getByText('common:search.goalIntro.training.title')).toBeTruthy();
  expect(screen.getByText('common:search.goalIntro.training.message')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'general.understood' }));
  expect(screen.queryByText('common:search.goalIntro.training.title')).toBeNull();
});

it('does not show a plan introduction for ordinary searches', async () => {
  mockParams.planCategories = 'training';
  const screen = await render(<TipsSearchScreen />);
  expect(screen.queryByText('common:search.goalIntro.training.title')).toBeNull();
});

it.each(['daily', 'weekly'])('shows the same introduction for a journal %s goal link', async period => {
  Object.assign(mockParams, { planCategories: 'training', targetPeriods: period, goalIntro: 'training' });
  const screen = await render(<TipsSearchScreen />);
  expect(screen.getByText('common:search.goalIntro.training.title')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'general.understood' })).toBeTruthy();
});

it('hides an outdated introduction when the category changes', async () => {
  Object.assign(mockParams, { planCategories: 'training', goalIntro: 'training' });
  const screen = await render(<TipsSearchScreen />);
  expect(screen.getByText('common:search.goalIntro.training.title')).toBeTruthy();
  mockParams.planCategories = 'nutrition';
  await screen.rerender(<TipsSearchScreen />);
  expect(screen.queryByText('common:search.goalIntro.training.title')).toBeNull();
});

it('counts hidden search matches without revealing their title or description', async () => {
  const { getByTestId, getByText, queryByText } = await render(<TipsSearchScreen />);
  await fireEvent.changeText(getByTestId('search-input'), 'hidden-a');
  expect(getByText('common:tipsList.levelTitle:4')).toBeTruthy();
  expect(getByText('🔒 common:tipsList.lockedTips:1')).toBeTruthy();
  expect(getByText('0 tips')).toBeTruthy();
  expect(queryByText('tips:hidden-a')).toBeNull();
  expect(queryByText('tips:hidden-a.description')).toBeNull();
  expect(queryByText('common:tipsList.levelTitle:5')).toBeNull();
});

it('updates level groups when the level changes and opens an unlocked tip', async () => {
  const { getByText, queryByText, rerender } = await render(<TipsSearchScreen />);
  await fireEvent.press(getByText('tips:current'));
  expect(mockPush).toHaveBeenCalledWith(
    expect.objectContaining({ pathname: '/dashboard/area/energy/details', params: { tipId: 'current', expandAreas: '1' } })
  );
  mockStorage.myLevel = 3;
  await rerender(<TipsSearchScreen />);
  expect(getByText('tips:advanced')).toBeTruthy();
  expect(getByText('tips:current')).toBeTruthy();
  expect(getByText('common:tipsList.levelTitle:4 · common:tipsList.exploreNextLevel')).toBeTruthy();
  mockStorage.myLevel = 1;
  await rerender(<TipsSearchScreen />);
  expect(getByText('tips:basic')).toBeTruthy();
  expect(queryByText('tips:advanced')).toBeNull();
  expect(getByText('🔒 tips:current')).toBeTruthy();
});

it('puts the current level first and all remaining levels in ascending order', async () => {
  const { getAllByText, rerender } = await render(<TipsSearchScreen />);
  const levelOrder = () => getAllByText(/^common:tipsList.levelTitle:/).map(node => node.props.children);
  expect(levelOrder()).toEqual([
    'common:tipsList.levelTitle:2 · common:tipsList.yourLevel',
    'common:tipsList.levelTitle:1',
    'common:tipsList.levelTitle:3 · common:tipsList.exploreNextLevel',
    'common:tipsList.levelTitle:4',
    'common:tipsList.levelTitle:5',
  ]);
  mockStorage.myLevel = 3;
  await rerender(<TipsSearchScreen />);
  expect(levelOrder()).toEqual([
    'common:tipsList.levelTitle:3 · common:tipsList.yourLevel',
    'common:tipsList.levelTitle:1',
    'common:tipsList.levelTitle:2',
    'common:tipsList.levelTitle:4 · common:tipsList.exploreNextLevel',
    'common:tipsList.levelTitle:5',
  ]);
});

it('opens an unlocked result through the real card after entering a search query', async () => {
  const screen = await render(<TipsSearchScreen />);
  await fireEvent.changeText(screen.getByTestId('search-input'), 'current');
  await fireEvent.press(screen.getByText('tips:current'));
  expect(mockPush).toHaveBeenCalledTimes(1);
  expect(mockPush).toHaveBeenCalledWith({
    pathname: '/dashboard/area/energy/details',
    params: { tipId: 'current', expandAreas: '1' },
  });
});

it('filters by age by default and allows turning the age filter off and on', async () => {
  mockStorage.userProfile = { birthDate: '1980-01-01' };
  const screen = await render(<TipsSearchScreen />);
  expect(screen.queryByText('tips:current')).toBeNull();
  expect(screen.getByText('tips:basic')).toBeTruthy();
  await fireEvent.press(screen.getByText('Filter'));
  const toggle = screen.getByRole('checkbox', { name: 'common:filter.ageMatching' });
  expect(toggle.props.accessibilityState.checked).toBe(true);
  await fireEvent.press(toggle);
  expect(screen.getByText('tips:current')).toBeTruthy();
  await fireEvent.press(screen.getByRole('checkbox', { name: 'common:filter.ageMatching' }));
  expect(screen.queryByText('tips:current')).toBeNull();
  await fireEvent.press(screen.getByText('common:filter.clearAll'));
  expect(screen.getByText('tips:current')).toBeTruthy();
});

it('shows age-targeted tips for older users and handles a missing birth date without guessing', async () => {
  mockStorage.userProfile = { birthDate: '1950-01-01' };
  const screen = await render(<TipsSearchScreen />);
  expect(screen.getByText('tips:current')).toBeTruthy();
  mockStorage.userProfile = {};
  await screen.rerender(<TipsSearchScreen />);
  expect(screen.getByText('tips:current')).toBeTruthy();
  await fireEvent.press(screen.getByText('Filter'));
  expect(screen.getByText('common:filter.ageUnknown')).toBeTruthy();
});

it('filters tips with and without targets and resets the filter', async () => {
  const screen = await render(<TipsSearchScreen />);
  await fireEvent.press(screen.getByText('Filter'));
  await fireEvent.press(screen.getByText('common:filter.withTargets'));
  expect(screen.getByText('tips:basic')).toBeTruthy();
  expect(screen.queryByText('tips:current')).toBeNull();
  await fireEvent.press(screen.getByText('common:filter.withoutTargets'));
  expect(screen.queryByText('tips:basic')).toBeNull();
  expect(screen.getByText('tips:current')).toBeTruthy();
  await fireEvent.press(screen.getByText('common:filter.allTips'));
  expect(screen.getByText('tips:basic')).toBeTruthy();
  expect(screen.getByText('tips:current')).toBeTruthy();
  await fireEvent.press(screen.getByText('common:filter.withTargets'));
  await fireEvent.press(screen.getByText('common:filter.clearAll'));
  expect(screen.getByText('tips:current')).toBeTruthy();
});
