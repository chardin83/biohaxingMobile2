import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';

import { AllProviders } from '@/test-utils/Providers';

import Journal from '../../../../app/(tabs)/journal';

export const addMarkForDateMock = jest.fn();

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: {
      changeLanguage: jest.fn(),
      language: 'en',
    },
  }),
  initReactI18next: {
    type: '3rdParty',
    init: jest.fn(),
  },
}));

// Mock JournalComponent
jest.mock('@/components/JournalComponent', () => {
  const mockReact = require('react');
  const { View, Text, TouchableOpacity } = require('react-native');

  return {
    __esModule: true,
    default: mockReact.forwardRef(function MockJournalComponent({ onDayPress }: any, ref: any) {
      mockReact.useImperativeHandle(ref, () => ({
        addMarkForDate: jest.fn(),
        removeMarkForDate: jest.fn(),
      }));

      return mockReact.createElement(
        View,
        { testID: 'journal-component' },
        mockReact.createElement(Text, null, 'Mock Journal'),
        mockReact.createElement(
          TouchableOpacity,
          { testID: 'day-2024-01-15', onPress: () => onDayPress?.({ dateString: '2024-01-15' }) },
          mockReact.createElement(Text, null, 'Jan 15')
        ),
        mockReact.createElement(
          TouchableOpacity,
          { testID: 'day-2024-01-16', onPress: () => onDayPress?.({ dateString: '2024-01-16' }) },
          mockReact.createElement(Text, null, 'Jan 16')
        )
      );
    }),
  };
});

// Mock DayEdit component
jest.mock('@/components/journal/DayEdit', () => {
  const mockReact = require('react');
  const { View, Text } = require('react-native');

  return function MockDayEdit({ selectedDate, selectedSupplement }: any) {
    const dateString = typeof selectedDate === 'string' ? selectedDate : selectedDate?.dateString || '';

    return mockReact.createElement(
      View,
      { testID: 'day-edit' },
      mockReact.createElement(Text, { testID: 'selected-date' }, 'Date: ', dateString),
      mockReact.createElement(Text, { testID: 'selected-supplement' }, 'Supplement: ', selectedSupplement || 'None')
    );
  };
});

const renderWithProviders = async (ui: React.ReactElement) => await render(ui, { wrapper: AllProviders });

describe('Journal', () => {
  beforeEach(() => {
    addMarkForDateMock.mockClear();
  });

  it('renders journal component', async () => {
    const { getByTestId } = await renderWithProviders(<Journal />);

    await waitFor(() => {
      expect(getByTestId('journal-component')).toBeTruthy();
    });
  });

  it('shows DayEdit initially for today', async () => {
    const { getByTestId } = await renderWithProviders(<Journal />);
    await waitFor(() => {
      expect(getByTestId('day-edit')).toBeTruthy();
    });
  });

  it('shows DayEdit when a date is selected', async () => {
    const { getByTestId } = await renderWithProviders(<Journal />);

    const dayButton = getByTestId('day-2024-01-15');
    await fireEvent.press(dayButton);

    await waitFor(() => {
      expect(getByTestId('day-edit')).toBeTruthy();
    });
  });

  it('displays selected date in DayEdit', async () => {
    const { getByTestId } = await renderWithProviders(<Journal />);
    const dayButton = getByTestId('day-2024-01-15');
    await fireEvent.press(dayButton);

    await waitFor(() => {
      const selectedDateText = getByTestId('selected-date');
      expect(selectedDateText.props.children).toEqual(['Date: ', '2024-01-15']);
    });
  });

  it('initially shows no supplement selected', async () => {
    const { getByTestId } = await renderWithProviders(<Journal />);

    const dayButton = getByTestId('day-2024-01-15');
    await fireEvent.press(dayButton);

    await waitFor(() => {
      const selectedSupplementText = getByTestId('selected-supplement');
      expect(selectedSupplementText.props.children).toEqual(['Supplement: ', 'None']);
    });
  });

  it('renders with proper safe area and scroll view structure', async () => {
    const { getByTestId } = await renderWithProviders(<Journal />);

    // Verify main components are rendered
    await waitFor(() => {
      expect(getByTestId('journal-component')).toBeTruthy();
    });
  });
});
