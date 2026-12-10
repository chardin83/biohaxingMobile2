import { act, fireEvent, render, within } from '@testing-library/react-native';
import React from 'react';

import Journal from '@/app/(tabs)/journal';

const mockParams: Record<string, string> = {};
const mockScrollToElement = jest.fn();
const mockScrollTo = jest.fn();
const mockMarkProgressSeen = jest.fn().mockResolvedValue(undefined);
const mockTarget = {};
let mockIsFocused = true;
let mockNextFrame: (() => void) | undefined;
jest.mock('expo-router', () => ({ useLocalSearchParams: () => mockParams, useRouter: () => ({ setParams: jest.fn() }) }));
jest.mock('expo-router/react-navigation', () => ({ useIsFocused: () => mockIsFocused, useTheme: () => ({ colors: jest.requireActual('@/src/theme/Colors').Colors.light }) }));
jest.mock('@/src/context/StorageContext', () => ({ useStorage: () => ({ markProgressSeen: mockMarkProgressSeen }) }));
jest.mock('../JournalComponent', () => {
  const mockReact = require('react');
  const { Text, TouchableOpacity } = require('react-native');
  return {
    __esModule: true,
    default: ({ onDayPress }: { onDayPress: (date: string) => void }) =>
      mockReact.createElement(TouchableOpacity, { onPress: () => onDayPress('2026-10-11') },
        mockReact.createElement(Text, null, 'Välj 11 oktober')),
  };
});
jest.mock('../journal/JournalProgressSummary', () => {
  const mockReact = require('react');
  const { Text, TouchableOpacity } = require('react-native');
  return {
    __esModule: true,
    default: ({ active, category, onSelectGoal }: { active: boolean; category: string; onSelectGoal: (tipId: string, trackingKey?: string) => void }) =>
      !active ? null : category === 'training'
        ? mockReact.createElement(TouchableOpacity, { onPress: () => onSelectGoal('zone2_slow_running') }, mockReact.createElement(Text, null, 'Sök träningsmål'))
        : mockReact.createElement(TouchableOpacity, { onPress: () => onSelectGoal('hrv_recovery_monitoring', 'hrv_recovery_review') },
          mockReact.createElement(Text, null, 'Granska återhämtning')),
  };
});
jest.mock('../ui/Container', () => {
  const mockReact = require('react');
  return {
    __esModule: true,
    default: mockReact.forwardRef(({ children, onScroll }: any, ref: any) => {
      mockReact.useImperativeHandle(ref, () => ({ scrollToElement: mockScrollToElement, scrollTo: mockScrollTo }));
      return mockReact.createElement(require('react-native').View, { testID: 'journal-scroll', onScroll }, children);
    }),
  };
});
jest.mock('../journal/DayEdit', () => {
  const mockReact = require('react');
  const { Text, TouchableOpacity } = require('react-native');
  function MockDayEdit({ selectedDate, activeTab, renderLayout }: any) {
    const focus = mockReact.useContext(require('../journal/JournalGoalAnchor').JournalGoalFocusContext);
    const goal = mockReact.createElement(TouchableOpacity, { onPress: () => focus.onFocus(mockTarget) },
      mockReact.createElement(Text, null, `${selectedDate}|${activeTab}|${focus.tipId}${focus.trackingKey ? `|${focus.trackingKey}` : ''}`));
    return renderLayout ? renderLayout(null, goal, mockReact.createElement(Text, null, 'Logga mat och dryck')) : goal;
  }
  return { __esModule: true, default: MockDayEdit };
});

beforeEach(() => {
  Object.keys(mockParams).forEach(key => delete mockParams[key]);
  mockScrollToElement.mockClear();
  mockScrollTo.mockClear();
  mockMarkProgressSeen.mockClear();
  mockIsFocused = true;
  mockNextFrame = undefined;
  jest.spyOn(globalThis, 'requestAnimationFrame').mockImplementation(callback => {
    mockNextFrame = () => callback(0);
    return 1;
  });
  jest.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(() => {});
});

it('opens the requested date and training tab and centers a goal once per navigation', () => {
  Object.assign(mockParams, { selectedDate: '2026-10-09', openTab: 'training', focusTipId: 'zone2_slow_running', focusRequestId: 'first' });
  const screen = render(<Journal />);
  act(() => mockNextFrame?.());
  const goal = screen.getByText('2026-10-09|training|zone2_slow_running');
  fireEvent.press(goal);
  fireEvent.press(goal);
  expect(mockScrollToElement).toHaveBeenCalledTimes(1);
  expect(mockScrollToElement).toHaveBeenCalledWith(mockTarget);

  Object.assign(mockParams, { selectedDate: '2026-10-10', openTab: 'other', focusTipId: 'box_breathing', focusRequestId: 'second' });
  screen.rerender(<Journal />);
  act(() => mockNextFrame?.());
  fireEvent.press(screen.getByText('2026-10-10|other|box_breathing'));
  expect(mockScrollToElement).toHaveBeenCalledTimes(2);
});

it('does not scroll to a goal on ordinary journal visits', () => {
  const screen = render(<Journal />);
  fireEvent.press(screen.getByText(/\|meal\|/));
  expect(mockScrollToElement).not.toHaveBeenCalled();
});

it('shows a divider under the sticky tabs only while scrolled', () => {
  const screen = render(<Journal />);
  const header = screen.getByTestId('journal-sticky-header');
  expect(screen.getByText('Logga mat och dryck')).toBeTruthy();
  expect(within(header).queryByText('Logga mat och dryck')).toBeNull();
  const scroll = screen.getByTestId('journal-scroll');
  expect(header).toHaveStyle({ borderBottomColor: 'transparent' });
  fireEvent.scroll(scroll, { nativeEvent: { contentOffset: { y: 30 } } });
  expect(header).not.toHaveStyle({ borderBottomColor: 'transparent' });
  fireEvent.scroll(scroll, { nativeEvent: { contentOffset: { y: 0 } } });
  expect(header).toHaveStyle({ borderBottomColor: 'transparent' });
});

it('preserves scroll position when tapping a different date in the calendar', () => {
  Object.assign(mockParams, { selectedDate: '2026-10-10', openTab: 'other' });
  const screen = render(<Journal />);
  expect(mockScrollTo).not.toHaveBeenCalled();
  fireEvent.press(screen.getByText('Välj 11 oktober'));
  expect(screen.getByText(/2026-10-11\|other\|/)).toBeTruthy();
  expect(mockScrollTo).not.toHaveBeenCalled();
  expect(mockMarkProgressSeen).toHaveBeenCalledWith('habits', '2026-10-11');
});

it('scrolls to the specific habit target chosen from the summary and can repeat the jump', () => {
  Object.assign(mockParams, { selectedDate: '2026-10-10', openTab: 'other' });
  const screen = render(<Journal />);
  act(() => mockNextFrame?.());
  for (let attempt = 0; attempt < 2; attempt++) {
    fireEvent.press(screen.getByText('Granska återhämtning'));
    fireEvent.press(screen.getByText('2026-10-10|other|hrv_recovery_monitoring|hrv_recovery_review'));
  }
  expect(mockScrollToElement).toHaveBeenCalledTimes(2);
  expect(mockScrollToElement).toHaveBeenLastCalledWith(mockTarget);
});

it('scrolls to the training goal chosen from the training summary', () => {
  Object.assign(mockParams, { selectedDate: '2026-10-10', openTab: 'training' });
  const screen = render(<Journal />);
  fireEvent.press(screen.getByText('Sök träningsmål'));
  fireEvent.press(screen.getByText('2026-10-10|training|zone2_slow_running'));
  expect(mockScrollToElement).toHaveBeenCalledWith(mockTarget);
});

it('waits until the journal is focused and the next render frame before consuming a goal request', () => {
  mockIsFocused = false;
  Object.assign(mockParams, { selectedDate: '2026-10-09', openTab: 'meal', focusTipId: 'plant_diversity_30_week', focusRequestId: 'return-from-food' });
  const screen = render(<Journal />);
  fireEvent.press(screen.getByText(/2026-10-09/));
  expect(mockScrollToElement).not.toHaveBeenCalled();
  mockIsFocused = true;
  screen.rerender(<Journal />);
  fireEvent.press(screen.getByText(/2026-10-09/));
  expect(mockScrollToElement).not.toHaveBeenCalled();
  act(() => mockNextFrame?.());
  fireEvent.press(screen.getByText('2026-10-09|meal|plant_diversity_30_week'));
  expect(mockScrollToElement).toHaveBeenCalledTimes(1);
});
