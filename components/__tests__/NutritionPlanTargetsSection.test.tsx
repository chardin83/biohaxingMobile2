import { fireEvent, render } from '@testing-library/react-native';
import { Animated } from 'react-native';

import NutritionPlanTargetsSection from '@/components/journal/NutritionPlanTargetsSection';
import { type Tip, tips } from '@/locales/tips';
import type { TipProgressItem } from '@/src/context/storage/nutrition/nutritionTypes';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: (...args: unknown[]) => mockPush(...args) }) }));
jest.mock('expo-router/react-navigation', () => ({ useTheme: () => ({ colors: jest.requireActual('@/src/theme/Colors').Colors.light }) }));
jest.mock('@/src/i18n', () => ({ t: (_key: string, options: { defaultValue: string }) => options.defaultValue }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string, options?: { count?: number }) =>
  key === 'journal:nutritionLogger.startsTomorrow' ? `${key} • ${options?.count} mål` : key, i18n: { language: 'sv' } }) }));
jest.mock('react-native-paper', () => ({ Icon: () => null }));
jest.mock('../ui/IconSymbol', () => ({ IconSymbol: () => null }));
jest.mock('../journal/ProgressButton', () => ({ __esModule: true, default: () => null }));
const tip = tips.find(item => item.id === 'protein_rotation')!;
const props = {
  untrackedTips: [tip],
  onDiscoverPremium: jest.fn(),
  fulfilledTipsSectionYRef: { current: 0 },
  periodSectionYRef: { current: { daily: 0, weekly: 0 } },
  nutritionPlanTipProgressByPeriod: { daily: [], weekly: [] },
  getCompletionAnimValue: () => new Animated.Value(0),
  tipRowLocalYByKeyRef: { current: {} },
  tipRowPeriodByKeyRef: { current: {} },
};

beforeEach(() => mockPush.mockClear());

it('groups a goal with missing weight and protein under untracked and shows both setup links', async () => {
  const { getByText, queryByText } = await render(<NutritionPlanTargetsSection {...props} userProfile={{}} />);
  expect(getByText('journal:nutritionLogger.untrackedTargets')).toBeTruthy();
  expect(getByText('tips:protein_rotation.title')).toBeTruthy();
  expect(queryByText('journal:nutritionLogger.untrackedTargetsExplainer')).toBeNull();
  await fireEvent.press(getByText('common:nutritionTargetSection.enterWeight'));
  expect(mockPush).toHaveBeenLastCalledWith('/(stack)/settings/person');
  await fireEvent.press(getByText('common:nutritionTargetSection.setProteinGoal'));
  expect(mockPush).toHaveBeenLastCalledWith('/settings/nutrition');
});

it('shows only the link for the setting that is missing', async () => {
  const { getByText, queryByText, rerender } = await render(<NutritionPlanTargetsSection {...props} userProfile={{ weightKg: 70 }} />);
  expect(queryByText('common:nutritionTargetSection.enterWeight')).toBeNull();
  expect(getByText('common:nutritionTargetSection.setProteinGoal')).toBeTruthy();
  await rerender(<NutritionPlanTargetsSection {...props} userProfile={{ nutritionGoals: { protein: 140, carbohydrates: 250, fat: 67 } }} />);
  expect(getByText('common:nutritionTargetSection.enterWeight')).toBeTruthy();
  expect(queryByText('common:nutritionTargetSection.setProteinGoal')).toBeNull();
});

it('shows all targets for a premium-blocked tip', async () => {
  const sulfurTip: Tip = { ...tip, targetPeriod: 'daily', trackingTargets: [{ trackingKey: 'sulfur_rich_vegetables', amount: 1, unit: 'items', aiInstruction: 'Detect visible vegetables' }] };
  const progress: TipProgressItem = {
    tipId: sulfurTip.id, title: sulfurTip.title, period: 'daily',
    targets: [
      { tag: 'methionine', unit: 'mg', period: 'daily', amount: 1050, actual: 100, isMet: false, label: 'Metionin + cystein' },
      { tag: 'sulfur_rich_vegetables', unit: 'items', period: 'daily', amount: 1, actual: 0, isMet: false, label: 'Svavelrika grönsaker' },
    ],
    metCount: 0, totalCount: 2, isFulfilled: false, progress: 0,
  };
  const screen = await render(<NutritionPlanTargetsSection {...props} untrackedTips={[sulfurTip]} userProfile={{ weightKg: 70, nutritionGoals: { protein: 140, carbohydrates: 250, fat: 67 } }} nutritionPlanTipProgressByPeriod={{ daily: [progress], weekly: [] }} />);
  expect(screen.getByText('Metionin + cystein')).toBeTruthy();
  expect(screen.getByText('Svavelrika grönsaker')).toBeTruthy();
  expect(screen.getByText('journal:nutritionLogger.untrackedTargetsExplainer')).toBeTruthy();
});

it('offers the GI follow-up link inside the single nutrition goal card', async () => {
  const screen = await render(<NutritionPlanTargetsSection {...props} untrackedTips={[]} nutritionPlanTipProgressByPeriod={{ daily: [{
    tipId: 'glycemic_index', title: 'GI', period: 'daily', targets: [], metCount: 0, totalCount: 2, progress: 0, isFulfilled: false,
  }], weekly: [] }} />);
  const link = screen.getByText('tips:glycemic_index.goalReview.link');
  expect(link).toBeTruthy();
  await fireEvent.press(link);
  expect(mockPush).toHaveBeenCalledWith({ pathname: '/(stack)/plan/[tipId]/metric/[metricId]', params: { tipId: 'glycemic_index', metricId: 'glycemic_index' } });
});

it('links disabled macro tracking to the macro card instead of restarting setup', async () => {
  const macroTip = tips.find(item => item.id === 'profile_macro_goals')!;
  const screen = await render(<NutritionPlanTargetsSection {...props} untrackedTips={[macroTip]} userProfile={{ trackMacros: false, nutritionGoals: { protein: 140, carbohydrates: 250, fat: 67 } }} />);
  expect(screen.queryByText('common:nutritionTargetSection.setMacroGoals')).toBeNull();
  await fireEvent.press(screen.getByText('common:nutritionGoals.logger.track'));
  expect(mockPush).toHaveBeenCalledWith({ pathname: '/(tabs)/journal', params: { openTab: 'meal', focusTipId: 'macro-goals-settings', focusRequestId: expect.any(String) } });
});

it('shows tomorrow’s fruit goal instead of an empty journal and lets the user start it today', async () => {
  const start = jest.fn();
  const screen = await render(
    <NutritionPlanTargetsSection
      {...props}
      untrackedTips={[]}
      upcomingDailyGoals={[{ id: 'plan-pectin', tipId: 'pectin_fruit_berries' }]}
      onStartToday={start}
    />
  );
  expect(screen.getByText('tips:pectin_fruit_berries.title')).toBeTruthy();
  expect(screen.getByText('journal:nutritionLogger.weeklyTrackingLabels.pectin_rich_fruit_grams')).toBeTruthy();
  expect(screen.getByText(/^150\s*g$/)).toBeTruthy();
  expect(screen.getByText('journal:nutritionLogger.startsTomorrow • 1 mål')).toBeTruthy();
  expect(screen.queryByText('journal:nutritionLogger.targetsEmptyDescription')).toBeNull();
  await fireEvent.press(screen.getByText('common:plan.startToday'));
  expect(start).toHaveBeenCalledWith(['plan-pectin']);
  expect(screen.queryByText('journal:nutritionLogger.startAllToday')).toBeNull();
});

it('groups upcoming daily goals inside one dashed border', async () => {
  const start = jest.fn();
  const screen = await render(
    <NutritionPlanTargetsSection
      {...props}
      untrackedTips={[]}
      onStartToday={start}
      upcomingDailyGoals={[
        { id: 'berries', tipId: 'fiber_total_intake' },
        { id: 'fruit', tipId: 'pectin_fruit_berries' },
      ]}
    />
  );
  const group = screen.getByTestId('upcoming-daily-goals');
  expect(screen.getByText('journal:nutritionLogger.startsTomorrow • 2 mål')).toBeTruthy();
  expect(group).toHaveStyle({ borderStyle: 'dashed', borderWidth: 1 });
  expect(group).toHaveTextContent(/tips:fiber_total_intake[.]title/);
  expect(group).toHaveTextContent(/tips:pectin_fruit_berries[.]title/);
  const buttons = screen.getAllByText('common:plan.startToday');
  expect(buttons).toHaveLength(2);
  await fireEvent.press(buttons[1]);
  expect(start).toHaveBeenLastCalledWith(['fruit']);
  await fireEvent.press(screen.getByText('journal:nutritionLogger.startAllToday'));
  expect(start).toHaveBeenLastCalledWith(['berries', 'fruit']);
});
