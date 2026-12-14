import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AllProviders } from '@/test-utils/Providers';

import Journal from '../../../../app/(tabs)/journal';

jest.mock('expo-router/react-navigation', () => ({
  ...jest.requireActual('expo-router/react-navigation'),
  useTheme: () => jest.requireActual('@/src/theme/AppTheme').MyLightTheme,
  useIsFocused: () => true,
}));

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({}),
  useRouter: () => ({
    push: jest.fn(),
    back: jest.fn(),
  }),
}));

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => {
      const translations: { [key: string]: any } = {
        'today': 'Today',
        'general.add': 'Add',
        'journal:dayEdit.tabMeal': 'Måltid',
        'journal:dayEdit.tabSupplements': 'Tillskott',
        'journal:dayEdit.addSupplement': 'Add Supplement',
        'journal:dayEdit.addFromPlan': 'Add from Plan',
        'journal:dayEdit.editSupplement': 'Edit Supplement',
        'journal:dayEdit.chooseTime': 'Choose Time',
        'journal:dayEdit.choosePlan': 'Choose Plan',
        'general.cancel': 'Cancel',
      };
      return translations[key] || key;
    },
    i18n: { language: 'en' },
  }),
}));

jest.mock('@/locales/supplements', () => ({
  useSupplements: () => [
    { id: 'vit-d3', name: 'Vitamin D3', category: 'vitamins' },
    { id: 'omega-3', name: 'Omega-3', category: 'fatty-acids' },
  ],
}));

jest.mock('react-native-calendars', () => ({
  Calendar: ({ onDayPress, markedDates }: any) => {
    const { View, Text, TouchableOpacity } = require('react-native');
    return (
      <View testID="real-journal">
        <Text>Journal Component</Text>
        <TouchableOpacity testID="journal-day-2024-01-15" onPress={() => onDayPress({ dateString: '2024-01-15' })}>
          <Text>Jan 15</Text>
        </TouchableOpacity>
        <TouchableOpacity testID="journal-day-2024-01-16" onPress={() => onDayPress({ dateString: '2024-01-16' })}>
          <Text>Jan 16</Text>
        </TouchableOpacity>
        {markedDates &&
          Object.keys(markedDates).filter(date => markedDates[date].marked).map(date => (
            <Text key={date} testID={`marked-${date}`}>
              Marked: {date}
            </Text>
          ))}
      </View>
    );
  },
  LocaleConfig: {
    locales: {},
    defaultLocale: 'en',
  },
}));

// Jest runs in CommonJS. Stub only the deferred journal tabs.
jest.mock('react', () => {
  const react = jest.requireActual('react');
  return {
    ...react,
    lazy: (load: () => Promise<unknown>) => {
      const logger = String(load).match(/(Nutrition|Other|Supplements|Training)LoggerTab/)?.[1];
      if (!logger) return react.lazy(load);
      const { Text } = require('react-native');
      return ({ selectedDate }: { selectedDate: string }) => (
        <Text testID={logger.toLowerCase() + '-logger'}>{selectedDate}</Text>
      );
    },
  };
});

const renderJournal = async () => {
  await render(<GestureHandlerRootView><Journal /></GestureHandlerRootView>, { wrapper: AllProviders });
  // DeferredScreenContent mounts after two animation frames.
  await act(() => {
    jest.advanceTimersToNextFrame();
    jest.advanceTimersToNextFrame();
  });
};

const expandJournal = async () => {
  await fireEvent.press(screen.getByLabelText('Expand journal'));
};

const selectDate = async (date: string) => {
  await expandJournal();
  await fireEvent.press(screen.getByTestId(`journal-day-${date}`));
};

describe('Journal Integration Tests', () => {
  beforeEach(async () => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    await AsyncStorage.clear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('expands and collapses the calendar', async () => {
    await renderJournal();
    await expandJournal();
    expect(screen.getByTestId('real-journal')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Collapse journal'));
    expect(screen.queryByTestId('real-journal')).toBeNull();
  });

  it('passes the selected day to the meal tab', async () => {
    await renderJournal();
    await selectDate('2024-01-15');
    expect(screen.getByText('Måltid')).toBeTruthy();
    expect(screen.getByText('Tillskott')).toBeTruthy();
    expect(await screen.findByTestId('nutrition-logger')).toHaveTextContent('2024-01-15');
  });

  it('shows the selected date after collapsing the calendar', async () => {
    await renderJournal();
    await selectDate('2024-01-15');
    expect(screen.getByText('Mon, Jan 15, 2024')).toBeTruthy();
    expect(screen.queryByTestId('real-journal')).toBeNull();
  });

  it('keeps the supplement tab active when returning to an earlier date', async () => {
    await renderJournal();
    await fireEvent.press(screen.getByText('Tillskott'));
    for (const date of ['2024-01-15', '2024-01-16', '2024-01-15']) {
      await selectDate(date);
      expect(await screen.findByTestId('supplements-logger')).toHaveTextContent(date);
    }
  });

  it('does not mark a selected day without entries', async () => {
    await renderJournal();
    await selectDate('2024-01-15');
    await expandJournal();
    expect(screen.queryByTestId('marked-2024-01-15')).toBeNull();
  });

  it('switches between supplement and meal tabs without losing the date', async () => {
    await renderJournal();
    await selectDate('2024-01-15');
    await fireEvent.press(screen.getByText('Tillskott'));
    expect(await screen.findByTestId('supplements-logger')).toHaveTextContent('2024-01-15');
    expect(screen.queryByTestId('nutrition-logger')).toBeNull();
    await fireEvent.press(screen.getByText('Måltid'));
    expect(await screen.findByTestId('nutrition-logger')).toHaveTextContent('2024-01-15');
  });

  it.each([
    ['Previous day', '2024-01-14'],
    ['Next day', '2024-01-16'],
  ])('updates the supplement date with %s', async (button, date) => {
    await renderJournal();
    await selectDate('2024-01-15');
    await fireEvent.press(screen.getByText('Tillskott'));
    await fireEvent.press(screen.getByLabelText(button));
    expect(await screen.findByTestId('supplements-logger')).toHaveTextContent(date);
  });

  it('marks dates with stored supplements', async () => {
    await AsyncStorage.setItem('takenDates', JSON.stringify({
      '2024-01-15': [{ id: 'vit-d3', name: 'Vitamin D3', category: 'vitamins' }],
    }));
    await renderJournal();
    await expandJournal();
    expect(await screen.findByTestId('marked-2024-01-15')).toBeTruthy();
  });
});
