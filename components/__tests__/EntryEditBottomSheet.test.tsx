import { fireEvent, render } from '@testing-library/react-native';

import EntryEditBottomSheet from '../journal/EntryEditBottomSheet';

const mockPresent = jest.fn();
const mockDismiss = jest.fn();
afterEach(() => jest.restoreAllMocks());

jest.mock('expo-router/react-navigation', () => ({ useTheme: () => ({ colors: {} }) }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('../ThemedText', () => ({ ThemedText: require('react-native').Text }));
jest.mock('../ui/IconSymbol', () => ({ IconSymbol: () => null }));
jest.mock('../ui/inputs/DateTimeInput', () => ({ DateTimeInput: () => null }));
jest.mock('../ui/BottomSheetDesign', () => ({ useBottomSheetDesign: () => ({}) }));
jest.mock('@gorhom/bottom-sheet', () => {
  const mockReact = require('react');
  const { View, TextInput } = require('react-native');
  return {
    BottomSheetModal: mockReact.forwardRef(({ children }: any, ref: any) => {
      mockReact.useImperativeHandle(ref, () => ({ present: mockPresent, dismiss: mockDismiss }));
      return <View>{children}</View>;
    }),
    BottomSheetScrollView: View,
    BottomSheetTextInput: TextInput,
  };
});

it('blocks empty and whitespace names, then saves after correction', async () => {
  const onSave = jest.fn();
  const props = { visible: true, title: 'Redigera måltid', nameLabel: 'Måltidsnamn', timeLabel: 'Tid', recordedAt: new Date(), onNameChange: jest.fn(), onRecordedAtChange: jest.fn(), onClose: jest.fn(), onSave };
  const screen = await render(<EntryEditBottomSheet {...props} name="" />);
  expect(screen.queryByText('labeledInput.requiredError')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'general.save' }));
  expect(onSave).not.toHaveBeenCalled();
  expect(screen.getByLabelText('Måltidsnamn · labeledInput.required').props.accessibilityHint).toBe('labeledInput.requiredError');
  expect(screen.queryByText('labeledInput.requiredError')).toBeNull();
  await screen.rerender(<EntryEditBottomSheet {...props} name="   " />);
  await fireEvent.press(screen.getByRole('button', { name: 'general.save' }));
  expect(onSave).not.toHaveBeenCalled();
  await screen.rerender(<EntryEditBottomSheet {...props} name="Lunch" />);
  expect(screen.queryByText('labeledInput.requiredError')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'general.save' }));
  expect(onSave).toHaveBeenCalledTimes(1);
});

it('requires a valid meal time, including midnight', async () => {
  const onSave = jest.fn();
  const props = { visible: true, title: 'Redigera måltid', nameLabel: 'Måltidsnamn', timeLabel: 'Måltidstid', name: 'Lunch', onNameChange: jest.fn(), onRecordedAtChange: jest.fn(), onClose: jest.fn(), onSave };
  const screen = await render(<EntryEditBottomSheet {...props} recordedAt={new Date(Number.NaN)} />);
  await fireEvent.press(screen.getByRole('button', { name: 'general.save' }));
  expect(onSave).not.toHaveBeenCalled();
  const midnight = new Date(2026, 9, 27, 0, 0);
  await screen.rerender(<EntryEditBottomSheet {...props} recordedAt={midnight} />);
  await fireEvent.press(screen.getByRole('button', { name: 'general.save' }));
  expect(onSave).toHaveBeenCalledTimes(1);
});

it('presents and dismisses the bottom sheet from visibility and uses the shared cancel action', async () => {
  mockPresent.mockClear();
  mockDismiss.mockClear();
  const onClose = jest.fn();
  const props = { title: 'Redigera måltid', nameLabel: 'Måltidsnamn', timeLabel: 'Måltidstid', name: 'Lunch', recordedAt: new Date(), onNameChange: jest.fn(), onRecordedAtChange: jest.fn(), onClose, onSave: jest.fn() };
  const screen = await render(<EntryEditBottomSheet {...props} visible={false} />);
  expect(mockDismiss).not.toHaveBeenCalled();
  await screen.rerender(<EntryEditBottomSheet {...props} visible />);
  expect(mockPresent).toHaveBeenCalledTimes(1);
  await fireEvent.press(screen.getByRole('button', { name: 'general.cancel' }));
  expect(onClose).toHaveBeenCalledTimes(1);
  await screen.rerender(<EntryEditBottomSheet {...props} visible={false} />);
  expect(mockDismiss).toHaveBeenCalledTimes(1);
});
