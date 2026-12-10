import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import type { DailyTrainingTracking } from '@/src/context/storage/training/trainingTypes';

import { TrainingLoggerTab } from '../journal/TrainingLoggerTab';

const mockAdd = jest.fn();
const mockUpdate = jest.fn();
let mockTracking: DailyTrainingTracking;
let mockPickedTime: Date;
let mockBedtime: unknown;
beforeEach(() => {
  mockAdd.mockClear();
  mockUpdate.mockClear();
  mockTracking = {};
  mockPickedTime = new Date(2026, 9, 1, 8, 30);
  mockBedtime = '23:00';
});
jest.mock('expo-router/react-navigation', () => ({ useTheme: () => ({ colors: {} }) }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('@/src/context/StorageContext', () => ({
  useStorage: () => ({
    dailyTrainingTracking: mockTracking,
    addTrainingEntry: mockAdd,
    updateTrainingEntry: mockUpdate,
    removeTrainingEntry: jest.fn(),
    lifeStyleLog: {},
    userProfile: { bedtime: mockBedtime },
  }),
}));
jest.mock('../LoggedTrainingSection', () => ({
  LoggedTrainingSection: ({ entries, onEdit }: any) => {
    const { Pressable, Text } = require('react-native');
    return <Pressable onPress={() => onEdit(entries[0].id)}><Text>Edit training</Text></Pressable>;
  },
}));
jest.mock('../journal/LifeStyleLoggingInfoModal', () => ({
  __esModule: true,
  default: ({ requestKey, kind }: { requestKey: number; kind: string }) => {
    const { Text } = require('react-native');
    return requestKey > 0 ? <Text>{kind}</Text> : null;
  },
}));
jest.mock('../journal/DailyTrainingSummary', () => ({ DailyTrainingSummary: () => null }));
jest.mock('../journal/TrainingPlanTargetsSection', () => ({ TrainingPlanTargetsSection: () => null }));
jest.mock('../ui/IconSymbol', () => ({ IconSymbol: () => null }));
jest.mock('../ThemedText', () => ({ ThemedText: ({ children }: any) => {
  const { Text } = require('react-native');
  return <Text>{children}</Text>;
} }));
jest.mock('../ui/AppButton', () => ({ __esModule: true, default: ({ title, onPress }: any) => {
  const { Pressable, Text } = require('react-native');
  return <Pressable onPress={onPress}><Text>{title}</Text></Pressable>;
} }));
jest.mock('../ui/inputs/DateTimeInput', () => ({ DateTimeInput: ({ onChange }: any) => {
  const { Pressable, Text } = require('react-native');
  return <Pressable accessibilityLabel="pick-time" onPress={() => onChange(mockPickedTime)}><Text>Pick time</Text></Pressable>;
} }));
jest.mock('../ui/CancelButton', () => ({ CancelButton: () => null }));
jest.mock('../ui/inputs/TextInput', () => ({ __esModule: true, default: () => null }));
jest.mock('../ui/inputs/StepperInput', () => ({ __esModule: true, default: ({ label, value, onChangeText, errorText }: any) => {
  const { TextInput } = require('react-native');
  return <TextInput accessibilityLabel={label} value={value} onChangeText={onChangeText} accessibilityHint={errorText} />;
} }));

it('offers four matching intensity levels and saves the selected high-intensity level', () => {
  const screen = render(<TrainingLoggerTab selectedDate="2026-10-26" />);
  fireEvent.press(screen.getByText('training:trainingOpenFormButton'));
  for (const level of ['Low', 'Moderate', 'Intense', 'High']) expect(screen.getByText(`training:trainingIntensity${level}`)).toBeTruthy();
  fireEvent.changeText(screen.getByLabelText('training:trainingDurationLabel'), '30');
  fireEvent.press(screen.getByLabelText('pick-time'));
  fireEvent.press(screen.getByText('training:trainingIntensityHigh'));
  fireEvent.press(screen.getByText('training:trainingSaveButton'));
  expect(mockAdd).toHaveBeenCalledWith(expect.objectContaining({ intensity: 'high', durationMinutes: 30, date: '2026-10-26', startTime: new Date(2026, 9, 26, 8, 30).toISOString(), endTime: new Date(2026, 9, 26, 9, 0).toISOString() }));
  expect(screen.queryByText('intenseExercise')).toBeNull();
});

it('requests the lifestyle popup when adding or editing intense training close to bedtime', () => {
  const date = '2026-10-26';
  mockPickedTime = new Date(2026, 9, 26, 23, 15);
  const screen = render(<TrainingLoggerTab selectedDate={date} />);
  fireEvent.press(screen.getByText('training:trainingOpenFormButton'));
  fireEvent.changeText(screen.getByLabelText('training:trainingDurationLabel'), '30');
  fireEvent.press(screen.getByLabelText('pick-time'));
  fireEvent.press(screen.getByText('training:trainingIntensityIntense'));
  fireEvent.press(screen.getByText('training:trainingSaveButton'));
  expect(screen.getByText('intenseExercise')).toBeTruthy();
  screen.unmount();

  mockTracking = { [date]: [{
    id: 'workout', date, activityType: 'running', intensity: 'high', durationMinutes: 30,
    startTime: new Date(2026, 9, 26, 8, 0).toISOString(), createdAt: new Date(2026, 9, 26, 8, 0).toISOString(),
  }] };
  const editing = render(<TrainingLoggerTab selectedDate={date} />);
  fireEvent.press(editing.getByText('Edit training'));
  fireEvent.press(editing.getByLabelText('pick-time'));
  fireEvent.press(editing.getByText('training:trainingSaveButton'));
  expect(mockUpdate).toHaveBeenCalledWith(date, 'workout', expect.objectContaining({ endTime: new Date(2026, 9, 26, 23, 45).toISOString() }));
  expect(editing.getByText('intenseExercise')).toBeTruthy();
});

it('saves training safely when a stored bedtime is malformed', () => {
  mockBedtime = 2300;
  mockPickedTime = new Date(2026, 9, 26, 23, 15);
  const screen = render(<TrainingLoggerTab selectedDate="2026-10-26" />);
  fireEvent.press(screen.getByText('training:trainingOpenFormButton'));
  fireEvent.changeText(screen.getByLabelText('training:trainingDurationLabel'), '30');
  fireEvent.press(screen.getByLabelText('pick-time'));
  fireEvent.press(screen.getByText('training:trainingIntensityHigh'));
  fireEvent.press(screen.getByText('training:trainingSaveButton'));
  expect(mockAdd).toHaveBeenCalled();
  expect(screen.queryByText('intenseExercise')).toBeNull();
});

it('rejects missing time and duration together, then accepts them only when both are valid', () => {
  const screen = render(<TrainingLoggerTab selectedDate="2026-10-26" />);
  fireEvent.press(screen.getByText('training:trainingOpenFormButton'));
  fireEvent.press(screen.getByText('training:trainingSaveButton'));
  expect(screen.getByLabelText('pick-time').props.accessibilityHint).toBeUndefined();
  expect(screen.getByLabelText('training:trainingDurationLabel').props.accessibilityHint).toBe('training:trainingDurationError');
  expect(screen.queryByText('training:trainingTimeError')).toBeNull();
  expect(screen.queryByText('training:trainingDurationError')).toBeNull();
  expect(mockAdd).not.toHaveBeenCalled();
  fireEvent.changeText(screen.getByLabelText('training:trainingDurationLabel'), '0');
  fireEvent.press(screen.getByLabelText('pick-time'));
  fireEvent.press(screen.getByText('training:trainingSaveButton'));
  expect(mockAdd).not.toHaveBeenCalled();
  fireEvent.changeText(screen.getByLabelText('training:trainingDurationLabel'), '15');
  fireEvent.press(screen.getByText('training:trainingSaveButton'));
  expect(mockAdd).toHaveBeenCalledWith(expect.objectContaining({ durationMinutes: 15 }));
});
