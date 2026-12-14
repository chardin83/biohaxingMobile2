import { fireEvent, render } from '@testing-library/react-native';
import i18next from 'i18next';

import JournalProgressSummary from '@/components/journal/JournalProgressSummary';
import common from '@/locales/sv/common.json';
import journal from '@/locales/sv/journal.json';
import tips from '@/locales/sv/tips.json';
import { useStorage } from '@/src/context/StorageContext';
import { Colors } from '@/src/theme/Colors';

jest.mock('expo-router/react-navigation', () => ({
  useTheme: () => ({ colors: jest.requireActual('@/src/theme/Colors').Colors.light }),
}));
jest.mock('@/src/context/StorageContext', () => ({ useStorage: jest.fn() }));
jest.mock('@/components/ui/IconSymbol', () => ({
  IconSymbol: ({ name }: { name: string }) => jest.requireActual('react').createElement(jest.requireActual('react-native').View, { testID: name }),
}));
jest.mock('react-i18next', () => ({
  useTranslation: (namespace?: string) => {
    const i18n = jest.requireActual('i18next');
    return { t: i18n.getFixedT(null, namespace ?? 'journal'), i18n };
  },
}));

beforeAll(async () => {
  await i18next.init({ lng: 'sv', resources: { sv: { common, journal, tips } }, defaultNS: 'journal', interpolation: { escapeValue: false } });
});

it('marks the dashboard landing date once and keeps the intro until another date is shown', async () => {
  const markProgressSeen = jest.fn().mockResolvedValue(undefined);
  const remainingDay = { date: '2026-12-05', count: 2 };
  const storage = {
    markProgressSeen,
    plans: { other: [] },
    dailyHabitTracking: {},
    automaticHabitSummary: {
      isReady: true,
      newGoalsCount: 5,
      newHabitGoalsXP: 150,
      newHabitGoalsByDay: [{ date: '2026-12-06', count: 3 }, remainingDay],
    },
  } as unknown as ReturnType<typeof useStorage>;
  jest.mocked(useStorage).mockReturnValue(storage);
  const props = { active: true, journalFocused: true, onSelectDate: jest.fn(), onSelectGoal: jest.fn(), onCloseOlderDays: jest.fn() };
  const screen = await render(<JournalProgressSummary {...props} selectedDate="2026-12-06" entryRequestId="dashboard-entry" />);
  expect(markProgressSeen).toHaveBeenCalledWith('habits', '2026-12-06');
  const xpAmount = screen.getByText('+150 XP');
  expect(xpAmount).toHaveStyle({ color: Colors.light.dashboardSync.xpBadgeText });
  expect(screen.getByTestId('journal-xp-badge')).toHaveStyle({ backgroundColor: Colors.light.xp });

  jest.mocked(useStorage).mockReturnValue({
    ...storage,
    automaticHabitSummary: { isReady: true, newGoalsCount: 2, newHabitGoalsByDay: [remainingDay], newHabitGoalsXP: 50 },
  });
  await screen.rerender(<JournalProgressSummary {...props} selectedDate="2026-12-06" entryRequestId="dashboard-entry" />);
  expect(screen.getByText('5 nya måluppfyllelser')).toBeTruthy();
  expect(screen.getByText('+150 XP')).toBeTruthy();
  expect(screen.getByText('Automatiskt registrerade för fler dagar')).toBeTruthy();
  expect(screen.queryByText('2 återstår att granska')).toBeNull();
  expect(markProgressSeen).toHaveBeenCalledTimes(1);

  await screen.rerender(<JournalProgressSummary {...props} selectedDate="2026-12-05" />);
  expect(screen.getByText('2 återstår att granska')).toBeTruthy();
});

it('shows training completions with the running icon and opens the training goal', async () => {
  const onSelectGoal = jest.fn();
  const markProgressSeen = jest.fn().mockResolvedValue(undefined);
  jest.mocked(useStorage).mockReturnValue({
    markProgressSeen,
    plans: { training: [{ tipId: 'zone2_slow_running', startedAt: '2026-12-01T10:00:00' }] },
    automaticHabitSummary: {
      isReady: true,
      newGoalsCount: 5,
      newTrainingGoalsCount: 1,
      newHabitGoalsXP: 150,
      newTrainingGoalsXP: 25,
      newHabitGoalsByDay: [{ date: '2026-12-07', count: 4 }],
      newTrainingGoalsByDay: [{ date: '2026-12-07', count: 1 }],
      trainingGoalCompletions: [{ key: 'run-goal', tipId: 'zone2_slow_running', date: '2026-12-07', imported: true }],
    },
  } as unknown as ReturnType<typeof useStorage>);

  const screen = await render(
    <JournalProgressSummary
      active
      journalFocused
      category="training"
      selectedDate="2026-12-07"
      onSelectDate={jest.fn()}
      onSelectGoal={onSelectGoal}
      onCloseOlderDays={jest.fn()}
    />
  );
  expect(screen.getByTestId('trainingRunning')).toBeTruthy();
  expect(screen.queryByTestId('lotus')).toBeNull();
  expect(screen.getByText('1 ny måluppfyllelse')).toBeTruthy();
  expect(screen.getByText('+25 XP')).toBeTruthy();
  expect(screen.queryByText('+150 XP')).toBeNull();
  expect(screen.queryByText('+4 mål')).toBeNull();
  expect(screen.getByText('Automatiskt registrerade för fler dagar')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Zon 2 / långsam löpning' }));
  expect(onSelectGoal).toHaveBeenCalledWith('zone2_slow_running', undefined);
  await fireEvent.press(screen.getByRole('button', { name: 'Stäng' }));
  expect(markProgressSeen).toHaveBeenCalledWith('training');
  expect(screen.queryByText('1 ny måluppfyllelse')).toBeNull();
});

it('shows only habit completions by day and keeps the summary readable after acknowledgment', async () => {
  jest.useFakeTimers({ now: new Date(2026, 11, 7, 12) });
  const onSelectDate = jest.fn();
  const onSelectGoal = jest.fn();
  const onCloseOlderDays = jest.fn();
  const markProgressSeen = jest.fn().mockResolvedValue(undefined);
  const storage = {
    markProgressSeen,
    plans: { other: [{ tipId: 'hrv_recovery_monitoring', startedAt: '2026-12-01T10:00:00' }] },
    dailyHabitTracking: {
      '2026-12-07': {
        hrv_recorded: { value: 1, isFulfilled: true },
        hrv_recovery_review: { value: 1, isFulfilled: true },
      },
      '2026-12-06': { hrv_recorded: { value: 0, isFulfilled: false } },
    },
    automaticHabitSummary: {
      isReady: true,
      newGoalsCount: 11,
      newTrainingGoalsCount: 3,
      newHabitGoalsByDay: [
        { date: '2026-12-07', count: 2 },
        { date: '2026-12-06', count: 4 },
        { date: '2026-12-05', count: 2 },
      ],
    },
  } as unknown as ReturnType<typeof useStorage>;
  try {
    jest.mocked(useStorage).mockReturnValue(storage);
    const screen = await render(
      <JournalProgressSummary
        active
        journalFocused
        selectedDate="2026-12-07"
        onSelectDate={onSelectDate}
        onSelectGoal={onSelectGoal}
        onCloseOlderDays={onCloseOlderDays}
      />
    );
    expect(screen.getByText('8 nya måluppfyllelser')).toBeTruthy();
    expect(screen.getByText('Automatiskt registrerade för fler dagar')).toBeTruthy();
    expect(screen.queryByText('8 återstår att granska')).toBeNull();
    expect(screen.getByText('7 dec – Idag')).toBeTruthy();
    expect(screen.getByText('6 dec · Igår')).toBeTruthy();
    expect(screen.getByText('+4 mål')).toHaveStyle({ color: Colors.light.dashboardSync.journalGoalCount });
    expect(screen.getByText('Registrera dagens HRV.')).toBeTruthy();
    expect(screen.getByText('Granska din återhämtningsstatus varje dag')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Granska din återhämtningsstatus varje dag' }));
    expect(onSelectGoal).toHaveBeenCalledWith('hrv_recovery_monitoring', 'hrv_recovery_review');
    await fireEvent.press(screen.getByRole('button', { name: /7 dec – Idag/, expanded: true }));
    expect(screen.queryByText('Registrera dagens HRV.')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: /7 dec – Idag/, expanded: false }));
    expect(screen.getByText('Registrera dagens HRV.')).toBeTruthy();
    expect(screen.queryByText('5 dec')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: /6 dec · Igår/ }));
    expect(onSelectDate).toHaveBeenCalledWith('2026-12-06');
    expect(onCloseOlderDays).not.toHaveBeenCalled();

    jest.mocked(useStorage).mockReturnValue({
      ...storage,
      automaticHabitSummary: {
        ...storage.automaticHabitSummary,
        newGoalsCount: 7,
        newHabitGoalsByDay: [
          { date: '2026-12-07', count: 2 },
          { date: '2026-12-05', count: 2 },
        ],
      },
    });
    await screen.rerender(
      <JournalProgressSummary
        active
        journalFocused
        selectedDate="2026-12-06"
        onSelectDate={onSelectDate}
        onSelectGoal={onSelectGoal}
        onCloseOlderDays={onCloseOlderDays}
      />
    );
    expect(screen.getByRole('button', { name: /6 dec · Igår/, expanded: true, selected: true })).toBeTruthy();
    expect(screen.getByText('4 återstår att granska')).toBeTruthy();
    expect(screen.queryByText('Registrera dagens HRV.')).toBeNull();
    expect(screen.getByText('Inga uppnådda vanemål den här dagen.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Visa fler dagar' }));
    expect(screen.getByText('5 dec')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: /5 dec/ }));
    expect(onSelectDate).toHaveBeenLastCalledWith('2026-12-05');
    expect(onCloseOlderDays).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Visa färre dagar' }));
    expect(onCloseOlderDays).toHaveBeenCalledTimes(2);
    expect(screen.queryByText('5 dec')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Visa fler dagar' }));
    await screen.rerender(
      <JournalProgressSummary
        active
        journalFocused
        selectedDate="2026-12-07"
        onSelectDate={onSelectDate}
        onSelectGoal={onSelectGoal}
        onCloseOlderDays={onCloseOlderDays}
      />
    );
    expect(screen.getByRole('button', { name: 'Visa fler dagar', expanded: false })).toBeTruthy();
    expect(onCloseOlderDays).toHaveBeenCalledTimes(2);
    expect(screen.queryByText('5 dec')).toBeNull();
    expect(screen.getByRole('button', { name: /7 dec – Idag/, expanded: true, selected: true })).toBeTruthy();
    await screen.rerender(
      <JournalProgressSummary
        active
        journalFocused={false}
        selectedDate="2026-12-06"
        onSelectDate={onSelectDate}
        onSelectGoal={onSelectGoal}
        onCloseOlderDays={onCloseOlderDays}
      />
    );
    await screen.rerender(
      <JournalProgressSummary
        active
        journalFocused
        selectedDate="2026-12-06"
        onSelectDate={onSelectDate}
        onSelectGoal={onSelectGoal}
        onCloseOlderDays={onCloseOlderDays}
      />
    );
    expect(screen.getByText('4 nya måluppfyllelser')).toBeTruthy();
    expect(screen.getByText('Automatiskt registrerade för fler dagar')).toBeTruthy();
    expect(screen.queryByText('6 dec · Igår')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Stäng' }));
    expect(markProgressSeen).toHaveBeenCalledWith('habits');
    expect(screen.queryByText('4 nya måluppfyllelser')).toBeNull();
    expect(onCloseOlderDays).toHaveBeenCalledTimes(2);
  } finally {
    jest.useRealTimers();
  }
});
