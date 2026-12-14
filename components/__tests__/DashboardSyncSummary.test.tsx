import { act, fireEvent, render } from '@testing-library/react-native';
import i18next from 'i18next';
import { Platform } from 'react-native';

import { DashboardSyncSummary } from '@/components/DashboardSyncSummary';
import { isDashboardProgressPreviewEnabled } from '@/debugging/dashboardProgressPreview';
import common from '@/locales/sv/common.json';
import { tips } from '@/locales/tips';
import { GOAL_CATEGORIES, type GoalCategory } from '@/services/targetProgress/plannedGoalCategories';
import { EMPTY_PLANS, type PlansByCategory, type PlanTipEntry } from '@/src/context/storage/plans/planTypes';
import type { UserProfile } from '@/src/context/storage/userProfile/userProfileTypes';
import { useStorage } from '@/src/context/StorageContext';
import { toDateKey } from '@/utils/dateUtils';
import { useWearable } from '@/wearables/wearableProvider';

const completeProfile: UserProfile = {
  birthDate: '1990-01-01',
  weightKg: 70,
  heightCm: 170,
  biologicalSex: 'female',
  activityPal: 1.6,
  nutritionGuideCompleted: true,
  nutritionEnergySource: 'henry',
  nutritionDistribution: 'balanced',
  nutritionGoals: { protein: 140, carbohydrates: 220, fat: 65 },
};
let mockUserProfile: UserProfile = { ...completeProfile };
let mockNutritionEntries: Array<{ type: 'meal' | 'food' | 'drink' }> = [{ type: 'meal' }];
beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(isDashboardProgressPreviewEnabled).mockReturnValue(false);
  mockUserProfile = { ...completeProfile };
  mockNutritionEntries = [{ type: 'meal' }];
});
const mockPush = jest.fn();
const mockSetOnboardingStep = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@/src/context/StorageContext', () => ({ useStorage: jest.fn() }));
jest.mock('@/wearables/wearableProvider', () => ({ useWearable: jest.fn() }));
jest.mock('@/debugging/dashboardProgressPreview', () => ({ isDashboardProgressPreviewEnabled: jest.fn() }));
jest.mock('expo-router/react-navigation', () => ({
  useTheme: () => ({ colors: jest.requireActual('@/src/theme/Colors').Colors.light }),
}));
jest.mock('react-i18next', () => ({
  useTranslation: () => ({ t: jest.requireActual('i18next').t.bind(jest.requireActual('i18next')) }),
}));
jest.mock('@/components/ui/IconSymbol', () => ({ IconSymbol: () => null }));

beforeAll(async () => {
  await i18next.init({ lng: 'sv', resources: { sv: { common } }, defaultNS: 'common', interpolation: { escapeValue: false } });
});

function plansFor(categories: readonly GoalCategory[]): PlansByCategory {
  const plans = { ...EMPTY_PLANS };
  for (const category of categories) {
    const tip = tips.find(item => item.targetPeriod && item.planCategory?.includes(category));
    const entry: PlanTipEntry = {
      id: `plan-${tip!.id}`,
      tipId: tip!.id,
      startedAt: '2026-01-01',
      planCategory: category,
      createdBy: 'test',
      editedBy: 'test',
      editedAt: '2026-01-01',
    };
    plans[category] = [entry];
  }
  return plans;
}

function setSummary(
  isReady: boolean,
  count: number,
  error: string | null = null,
  plans = plansFor(GOAL_CATEGORIES),
  onboardingStep?: number,
  healthSyncEnabled = false,
  hideHealthSyncPrompt = false,
  newTrainingGoalsCount?: number
) {
  jest.mocked(useStorage).mockReturnValue({
    automaticHabitSummary: { isReady, newGoalsCount: count, newTrainingGoalsCount },
    dailyNutritionTracking: { '2026-01-01': { entries: mockNutritionEntries } },
    plans,
    userProfile: mockUserProfile,
    onboardingStep,
    setOnboardingStep: mockSetOnboardingStep,
    healthSyncEnabled,
    hideHealthSyncPrompt,
  } as unknown as ReturnType<typeof useStorage>);
  jest.mocked(useWearable).mockReturnValue({ syncError: error } as unknown as ReturnType<typeof useWearable>);
}

const mealTitle = 'Lägg in din första måltid';
const nutritionTitle = 'Lägg till ditt första näringsmål';
const habitsTitle = 'Lägg till ditt första mål för goda vanor';
const trainingTitle = 'Lägg till ditt första träningsmål';
const manualTitle = 'Kom ihåg att logga manuellt.';
const healthTitle = () => (Platform.OS === 'android' ? 'Koppla Health Connect' : 'Koppla Apple Hälsa');

function actionTitles(screen: Awaited<ReturnType<typeof render>>): string[] {
  return screen.queryAllByTestId('dashboard-summary-action').map(node => node.props.accessibilityLabel);
}

it('replaces suggestions with clickable progress information after sync', async () => {
  setSummary(false, 0);
  const screen = await render(<DashboardSyncSummary />);
  expect(actionTitles(screen)).toEqual([healthTitle()]);
  expect(screen.getByText('Synkar dina framsteg')).toBeTruthy();
  expect(screen.queryByTestId('dashboard-sync-spinner')).toBeNull();
  setSummary(true, 1);
  await screen.rerender(<DashboardSyncSummary />);
  expect(screen.queryByText('Synkar dina framsteg')).toBeNull();
  expect(screen.getByText('Nya framsteg!')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Goda vanor. 1 nytt mål.' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Träningsmål. Inga nya mål.' })).toBeTruthy();
  expect(actionTitles(screen)).toEqual([]);
  await fireEvent.press(screen.getByRole('button', { name: /Nya framsteg!/ }));
  expect(mockPush).toHaveBeenCalledWith(todayInJournal('other'));
  setSummary(true, 2);
  await screen.rerender(<DashboardSyncSummary />);
  expect(screen.getByRole('button', { name: 'Goda vanor. 2 nya mål.' })).toBeTruthy();
  expect(actionTitles(screen)).toEqual([]);
});

function todayInJournal(openTab: 'other' | 'training', selectedDate = toDateKey(new Date())) {
  return {
    pathname: '/(tabs)/journal',
    params: { openTab, selectedDate, progressRequestId: expect.any(String) },
  };
}

it('splits synced progress across both categories and opens the corresponding journal tabs for today', async () => {
  setSummary(true, 4, null, plansFor(GOAL_CATEGORIES), undefined, false, false, 3);
  const screen = await render(<DashboardSyncSummary />);
  expect(screen.getByText('1')).toBeTruthy();
  expect(screen.getByText('3')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Goda vanor. 1 nytt mål.' }));
  expect(mockPush).toHaveBeenLastCalledWith(todayInJournal('other'));
  await fireEvent.press(screen.getByRole('button', { name: 'Träningsmål. 3 nya mål.' }));
  expect(mockPush).toHaveBeenLastCalledWith(todayInJournal('training'));
});

it('opens the newest unread day in each category and skips reviewed completions', async () => {
  setSummary(true, 4, null, plansFor(GOAL_CATEGORIES), undefined, false, false, 2);
  const storage = useStorage();
  jest.mocked(useStorage).mockReturnValue({
    ...storage,
    dailyHabitTracking: {
      [toDateKey(new Date())]: { hrv_recovery_review: { value: 1, isFulfilled: true } },
      '2020-01-05': { hrv_recovery_review: { value: 1, isFulfilled: true } },
    },
    automaticHabitSummary: {
      ...storage.automaticHabitSummary,
      newHabitGoalsByDay: [{ date: '2020-01-03', count: 1 }, { date: '2020-01-01', count: 1 }],
      newTrainingGoalsByDay: [{ date: '2020-01-02', count: 2 }],
      trainingGoalCompletions: [{ key: 'run', tipId: 'zone2_slow_running', date: '2020-01-04', imported: false }],
    },
  });
  const screen = await render(<DashboardSyncSummary />);
  await fireEvent.press(screen.getByRole('button', { name: /Nya framsteg!/ }));
  expect(mockPush).toHaveBeenLastCalledWith(todayInJournal('other', '2020-01-03'));
  await fireEvent.press(screen.getByRole('button', { name: 'Goda vanor. 2 nya mål.' }));
  expect(mockPush).toHaveBeenLastCalledWith(todayInJournal('other', '2020-01-03'));
  await fireEvent.press(screen.getByRole('button', { name: 'Träningsmål. 2 nya mål.' }));
  expect(mockPush).toHaveBeenLastCalledWith(todayInJournal('training', '2020-01-02'));

  jest.mocked(useStorage).mockReturnValue({
    ...useStorage(),
    automaticHabitSummary: { ...useStorage().automaticHabitSummary, newGoalsCount: 3, newHabitGoalsByDay: [{ date: '2020-01-01', count: 1 }] },
  });
  await screen.rerender(<DashboardSyncSummary />);
  await fireEvent.press(screen.getByRole('button', { name: 'Goda vanor. 1 nytt mål.' }));
  expect(mockPush).toHaveBeenLastCalledWith(todayInJournal('other', '2020-01-01'));
});

it('shows sample progress after a fresh mount when the development preview is enabled', async () => {
  jest.mocked(isDashboardProgressPreviewEnabled).mockReturnValue(true);
  setSummary(false, 0);
  const firstMount = await render(<DashboardSyncSummary />);
  expect(firstMount.getByRole('button', { name: 'Goda vanor. 2 nya mål.' })).toBeTruthy();
  expect(firstMount.getByText('Intjänade XP')).toBeTruthy();
  expect(firstMount.getByText('+50 XP')).toBeTruthy();
  await firstMount.unmount();

  setSummary(true, 0);
  const nextMount = await render(<DashboardSyncSummary />);
  expect(nextMount.getByRole('button', { name: 'Träningsmål. 2 nya mål.' })).toBeTruthy();
});

it.each([false, true])('prioritizes meal and health above all missing goals, ready=%s', async ready => {
  mockNutritionEntries = [];
  setSummary(ready, 0, null, EMPTY_PLANS, 7);
  const screen = await render(<DashboardSyncSummary />);
  expect(actionTitles(screen)).toEqual([mealTitle, healthTitle()]);
});

it.each([
  { categories: [] as GoalCategory[], hidden: false, expected: () => [healthTitle(), nutritionTitle] },
  { categories: [] as GoalCategory[], hidden: true, expected: () => [nutritionTitle, habitsTitle] },
  { categories: ['nutrition'] as GoalCategory[], hidden: true, expected: () => [habitsTitle, trainingTitle] },
  { categories: ['nutrition', 'other'] as GoalCategory[], hidden: true, expected: () => [trainingTitle] },
  { categories: ['other'] as GoalCategory[], hidden: true, expected: () => [nutritionTitle, trainingTitle] },
  { categories: [...GOAL_CATEGORIES], hidden: true, expected: () => [manualTitle] },
])('selects at most two actions in priority order for $categories, health hidden=$hidden', async ({ categories, hidden, expected }) => {
  setSummary(false, 0, null, plansFor(categories), 7, true, hidden);
  const screen = await render(<DashboardSyncSummary />);
  expect(actionTitles(screen)).toEqual(expected());
  setSummary(true, 0, null, plansFor(categories), 7, true, hidden);
  await screen.rerender(<DashboardSyncSummary />);
  expect(actionTitles(screen)).toEqual(expected());
});

it.each([5, 6, 7])('uses the same priorities for onboarding state %s', async step => {
  mockNutritionEntries = [];
  setSummary(false, 0, null, EMPTY_PLANS, step);
  const screen = await render(<DashboardSyncSummary />);
  expect(actionTitles(screen)).toEqual([mealTitle, healthTitle()]);
  setSummary(true, 0, null, EMPTY_PLANS, step);
  await screen.rerender(<DashboardSyncSummary />);
  expect(actionTitles(screen)).toEqual([mealTitle, healthTitle()]);
  expect(screen.queryByText('Lägg till ditt första tips')).toBeNull();
});

it('shows missing habit goals before sync completes without adding any new actions at completion', async () => {
  setSummary(false, 0, null, plansFor(['nutrition']), 7, true, true);
  const screen = await render(<DashboardSyncSummary />);
  expect(actionTitles(screen)).toEqual([habitsTitle, trainingTitle]);
  setSummary(true, 0, null, plansFor(['nutrition']), 7, true, true);
  await screen.rerender(<DashboardSyncSummary />);
  expect(actionTitles(screen)).toEqual([habitsTitle, trainingTitle]);
});

it.each([
  ['training', trainingTitle],
  ['nutrition', nutritionTitle],
  ['other', habitsTitle],
] as const)('links the %s action to its specific search filters', async (missing, title) => {
  setSummary(false, 0, null, plansFor(GOAL_CATEGORIES.filter(category => category !== missing)), 7, false, true);
  const screen = await render(<DashboardSyncSummary />);
  await fireEvent.press(screen.getByRole('button', { name: title }));
  expect(mockPush).toHaveBeenCalledWith({ pathname: '/(tabs)/search', params: { planCategories: missing, targetPeriods: 'daily,weekly', goalIntro: missing } });
});

it.each(['ios', 'android'] as const)('links health configuration on %s even when sync is enabled', async platform => {
  const replacement = jest.replaceProperty(Platform, 'OS', platform);
  try {
    setSummary(false, 0, null, plansFor(GOAL_CATEGORIES), 7, true);
    const screen = await render(<DashboardSyncSummary />);
    await fireEvent.press(screen.getByRole('button', { name: healthTitle() }));
    expect(mockPush).toHaveBeenCalledWith('/(stack)/settings/health-sync');
  } finally {
    replacement.restore();
  }
});

it('respects hide health and promotes the next goal in the queue', async () => {
  mockNutritionEntries = [];
  setSummary(false, 0, null, EMPTY_PLANS, 7);
  const screen = await render(<DashboardSyncSummary />);
  expect(actionTitles(screen)).toEqual([mealTitle, healthTitle()]);
  setSummary(false, 0, null, EMPTY_PLANS, 7, false, true);
  await screen.rerender(<DashboardSyncSummary />);
  expect(actionTitles(screen)).toEqual([mealTitle, nutritionTitle]);
});

it.each(['meal', 'food'] as const)('removes the first-meal action after a %s entry but does not count drinks', async type => {
  mockNutritionEntries = [{ type: 'drink' }];
  setSummary(false, 0, null, EMPTY_PLANS, 7);
  const screen = await render(<DashboardSyncSummary />);
  expect(actionTitles(screen)).toEqual([mealTitle, healthTitle()]);
  await fireEvent.press(screen.getByRole('button', { name: mealTitle }));
  const today = new Date();
  const selectedDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  expect(mockPush).toHaveBeenCalledWith({ pathname: '/(tabs)/journal', params: { openTab: 'meal', selectedDate } });
  mockNutritionEntries = [{ type }];
  setSummary(false, 0, null, EMPTY_PLANS, 7);
  await screen.rerender(<DashboardSyncSummary />);
  expect(actionTitles(screen)).toEqual([healthTitle(), nutritionTitle]);
});

it('does not count unmeasurable tips as an existing goal', async () => {
  const plans = plansFor(GOAL_CATEGORIES);
  plans.other = [{ ...plans.other[0], tipId: tips.find(tip => !tip.targetPeriod)!.id }];
  setSummary(false, 0, null, plans, 7, false, true);
  const screen = await render(<DashboardSyncSummary />);
  expect(actionTitles(screen)).toEqual([habitsTitle]);
});

it('retains the welcome during its visit, consumes it once, and restores ordinary status on restart', async () => {
  setSummary(false, 0, null, plansFor(GOAL_CATEGORIES), 5);
  const firstVisit = await render(<DashboardSyncSummary />);
  expect(firstVisit.getByText('Välkommen!')).toBeTruthy();
  expect(firstVisit.getByText('Din AI-plan är redo. Utforska dagboken – logga måltider och vanor.')).toBeTruthy();
  expect(mockSetOnboardingStep).toHaveBeenCalledWith(7);
  mockSetOnboardingStep.mockClear();
  await fireEvent.press(firstVisit.getByRole('button', { name: healthTitle() }));
  expect(mockSetOnboardingStep).not.toHaveBeenCalled();
  setSummary(true, 0, null, plansFor(GOAL_CATEGORIES), 7);
  await firstVisit.rerender(<DashboardSyncSummary />);
  expect(firstVisit.getByText('Välkommen!')).toBeTruthy();
  await firstVisit.unmount();
  const nextVisit = await render(<DashboardSyncSummary />);
  expect(nextVisit.queryByText('Välkommen!')).toBeNull();
  expect(nextVisit.getByText('Allt är uppdaterat!')).toBeTruthy();
});

it('uses the non-AI welcome text when the AI plan was skipped', async () => {
  setSummary(false, 0, null, EMPTY_PLANS, 6);
  const screen = await render(<DashboardSyncSummary />);
  expect(screen.getByText('Välkommen!')).toBeTruthy();
  expect(screen.getByText('Kom igång med att välja ditt första mål.')).toBeTruthy();
});

it('only shows the manual action when there are no other suggestions, and counts down after sync', async () => {
  jest.useFakeTimers();
  try {
    setSummary(false, 0, null, plansFor(GOAL_CATEGORIES), 7, true, true);
    const screen = await render(<DashboardSyncSummary />);
    expect(actionTitles(screen)).toEqual([manualTitle]);
    await fireEvent.press(screen.getByRole('button', { name: manualTitle }));
    expect(mockPush).toHaveBeenCalledWith('/(tabs)/journal');
    await act(() => jest.advanceTimersByTime(6000));
    expect(screen.getByTestId('dashboard-sync-summary')).toBeTruthy();
    expect(screen.queryByText('5')).toBeNull();
    setSummary(true, 0, null, plansFor(GOAL_CATEGORIES), 7, true, true);
    await screen.rerender(<DashboardSyncSummary />);
    expect(screen.getByText('5')).toBeTruthy();
    await act(() => jest.advanceTimersByTime(1000));
    expect(screen.getByText('4')).toBeTruthy();
    await act(() => jest.advanceTimersByTime(4000));
    expect(screen.queryByTestId('dashboard-sync-summary')).toBeNull();
  } finally {
    jest.useRealTimers();
  }
});

it('cancels the closing timer when a higher-priority action becomes available', async () => {
  jest.useFakeTimers();
  try {
    setSummary(true, 0, null, plansFor(GOAL_CATEGORIES), 7, true, true);
    const screen = await render(<DashboardSyncSummary />);
    await act(() => jest.advanceTimersByTime(3000));
    setSummary(true, 0, null, plansFor(GOAL_CATEGORIES), 7, true, false);
    await screen.rerender(<DashboardSyncSummary />);
    expect(actionTitles(screen)).toEqual([healthTitle()]);
    expect(screen.queryByText('5')).toBeNull();
    await act(() => jest.advanceTimersByTime(6000));
    expect(screen.getByTestId('dashboard-sync-summary')).toBeTruthy();
  } finally {
    jest.useRealTimers();
  }
});

it('keeps sync failures in the heading and never auto-dismisses them', async () => {
  jest.useFakeTimers();
  try {
    setSummary(false, 0, null, plansFor(GOAL_CATEGORIES), 7, true, true);
    const screen = await render(<DashboardSyncSummary />);
    const initialActions = actionTitles(screen);
    setSummary(true, 0, 'offline', plansFor(GOAL_CATEGORIES), 7, true, true);
    await screen.rerender(<DashboardSyncSummary />);
    expect(screen.getByText('Synkningen kunde inte slutföras')).toBeTruthy();
    expect(screen.getByText('Vi visar framsteg från sparad data. Dra nedåt för att försöka synka igen.')).toBeTruthy();
    expect(actionTitles(screen)).toEqual(initialActions);
    expect(screen.queryByText('5')).toBeNull();
    await act(() => jest.advanceTimersByTime(6000));
    expect(screen.getByTestId('dashboard-sync-summary')).toBeTruthy();
  } finally {
    jest.useRealTimers();
  }
});

it('closes the whole summary with the close button', async () => {
  setSummary(false, 0);
  const screen = await render(<DashboardSyncSummary />);
  await fireEvent.press(screen.getByRole('button', { name: 'Stäng' }));
  expect(screen.queryByTestId('dashboard-sync-summary')).toBeNull();
  expect(mockPush).not.toHaveBeenCalled();
});

it('keeps progress visible without suggestion buttons or automatic dismissal even when only the manual fallback was eligible', async () => {
  jest.useFakeTimers();
  try {
    setSummary(true, 0, null, plansFor(GOAL_CATEGORIES), 7, true, true);
    const screen = await render(<DashboardSyncSummary />);
    expect(screen.getByText('5')).toBeTruthy();
    await act(() => jest.advanceTimersByTime(3000));
    setSummary(true, 2, null, plansFor(GOAL_CATEGORIES), 7, true, true);
    await screen.rerender(<DashboardSyncSummary />);
    expect(actionTitles(screen)).toEqual([]);
    expect(screen.queryByText('5')).toBeNull();
    await act(() => jest.advanceTimersByTime(6000));
    expect(screen.getByText('Nya framsteg!')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Stäng' }));
    expect(screen.queryByTestId('dashboard-sync-summary')).toBeNull();
    expect(mockPush).not.toHaveBeenCalled();
  } finally {
    jest.useRealTimers();
  }
});

it('prioritizes actual progress over the onboarding welcome and keeps a normal status noninteractive', async () => {
  mockNutritionEntries = [];
  setSummary(true, 1, null, EMPTY_PLANS, 5);
  const screen = await render(<DashboardSyncSummary />);
  expect(screen.getByRole('button', { name: /Nya framsteg!/ })).toBeTruthy();
  expect(actionTitles(screen)).toEqual([]);
  await screen.unmount();
  setSummary(false, 0);
  const loading = await render(<DashboardSyncSummary />);
  expect(loading.queryByRole('button', { name: /Synkar dina framsteg/ })).toBeNull();
});

function plansWithNutritionTip(tipId: string): PlansByCategory {
  const plans = plansFor(GOAL_CATEGORIES);
  return { ...plans, nutrition: [{ ...plans.nutrition[0], tipId }] };
}

it('puts missing personal setup before meals and health, and links to that untracked goal in the journal', async () => {
  mockUserProfile = {};
  mockNutritionEntries = [];
  const plans = plansWithNutritionTip('protein_rotation');
  setSummary(false, 0, null, plans, 7);
  const screen = await render(<DashboardSyncSummary />);
  expect(actionTitles(screen)).toEqual(['Slutför inställningar', mealTitle]);
  expect(screen.getByText('Ange uppgifter som behövs för personliga mål')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Slutför inställningar' }));
  expect(mockPush).toHaveBeenCalledWith({
    pathname: '/(tabs)/journal',
    params: {
      selectedDate: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      openTab: 'meal',
      focusTipId: 'protein_rotation',
      focusRequestId: expect.any(String),
    },
  });
  setSummary(true, 0, null, plans, 7);
  await screen.rerender(<DashboardSyncSummary />);
  expect(actionTitles(screen)).toEqual(['Slutför inställningar', mealTitle]);
  mockUserProfile = { ...completeProfile };
  setSummary(true, 0, null, plans, 7);
  await screen.rerender(<DashboardSyncSummary />);
  expect(actionTitles(screen)).toEqual([mealTitle, healthTitle()]);
});

it('does not promote goals that are untracked only because of Premium', async () => {
  const tip = tips.find(item => item.id === 'plant_diversity_30_week')!;
  mockUserProfile = {};
  setSummary(true, 0, null, plansWithNutritionTip(tip.id), 7, true, true);
  const screen = await render(<DashboardSyncSummary />);
  expect(screen.queryByText('Slutför inställningar')).toBeNull();
});

it('keeps required setup above other suggestions even when new progress is shown', async () => {
  mockUserProfile = {};
  setSummary(true, 1, null, plansWithNutritionTip('protein_rotation'), 7);
  const screen = await render(<DashboardSyncSummary />);
  expect(screen.getByText('Nya framsteg!')).toBeTruthy();
  expect(actionTitles(screen)).toEqual(['Slutför inställningar']);
});

it('restores a dismissed summary when a newly added goal needs setup', async () => {
  setSummary(true, 0);
  const screen = await render(<DashboardSyncSummary />);
  await fireEvent.press(screen.getByRole('button', { name: 'Stäng' }));
  expect(screen.queryByTestId('dashboard-sync-summary')).toBeNull();
  mockUserProfile = {};
  setSummary(true, 0, null, plansWithNutritionTip('protein_rotation'), 7);
  await screen.rerender(<DashboardSyncSummary />);
  expect(actionTitles(screen)[0]).toBe('Slutför inställningar');
});
