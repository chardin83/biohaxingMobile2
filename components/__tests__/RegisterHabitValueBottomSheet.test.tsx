import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { RegisterHabitValueBottomSheet } from '../journal/RegisterHabitValueBottomSheet';

jest.mock('expo-router/react-navigation', () => ({ useTheme: () => ({ colors: {} }) }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('../ThemedText', () => ({ ThemedText: require('react-native').Text }));
jest.mock('../ui/IconSymbol', () => ({ IconSymbol: () => null }));
jest.mock('../ui/BottomSheetDesign', () => ({ useBottomSheetDesign: () => ({}) }));
jest.mock('@gorhom/bottom-sheet', () => {
  const mockReact = require('react');
  const { View, TextInput } = require('react-native');
  return { BottomSheetModal: mockReact.forwardRef(({ children }: any, _ref: any) => <View>{children}</View>), BottomSheetScrollView: View, BottomSheetTextInput: TextInput };
});

async function setup(initialValue?: number) {
  const onSave = jest.fn();
  const onClose = jest.fn();
  const screen = await render(<RegisterHabitValueBottomSheet bottomSheetRef={React.createRef()} isVisible title="Vana" unit="min" initialValue={initialValue} onSave={onSave} onClose={onClose} />);
  const input = () => screen.getByLabelText('journal:otherLoggerTab.registerToday · labeledInput.required');
  return { screen, onSave, onClose, input };
}

it('allows saving an empty field to trigger validation and clears the error after correction', async () => {
  const { screen, input, onSave, onClose } = await setup();
  expect(input().props.accessibilityHint).toBeUndefined();
  await fireEvent.press(screen.getByRole('button', { name: 'general.save', disabled: false }));
  expect(onSave).not.toHaveBeenCalled();
  expect(input().props.accessibilityHint).toBe('labeledInput.requiredError');
  await fireEvent.changeText(input(), '2,5');
  expect(input().props.accessibilityHint).toBeUndefined();
  await fireEvent.press(screen.getByRole('button', { name: 'general.save' }));
  expect(onSave).toHaveBeenCalledWith(2.5);
  await fireEvent.press(screen.getByRole('button', { name: 'general.cancel' }));
  expect(onClose).toHaveBeenCalledTimes(1);
});

it.each(['-1', '12abc', 'Infinity'])('rejects invalid value %s', async value => {
  const { screen, input, onSave } = await setup();
  await fireEvent.changeText(input(), value);
  await fireEvent.press(screen.getByRole('button', { name: 'general.save' }));
  expect(onSave).not.toHaveBeenCalled();
  expect(input().props.accessibilityHint).toBe('journal:otherLoggerTab.invalidValue');
});

it('preserves and accepts a previously registered zero', async () => {
  const { screen, input, onSave } = await setup(0);
  expect(input().props.value).toBe('0');
  await fireEvent.press(screen.getByRole('button', { name: 'general.save' }));
  expect(onSave).toHaveBeenCalledWith(0);
});
