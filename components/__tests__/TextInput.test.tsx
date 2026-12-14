import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import TextInput, { TextInputRow } from '../ui/inputs/TextInput';

jest.mock('expo-router/react-navigation', () => ({ useTheme: () => ({ colors: { border: '#ddd', error: '#f00' } }) }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => (key === 'labeledInput.requiredError' ? 'Obligatorisk' : key) }) }));
jest.mock('../ThemedText', () => ({ ThemedText: require('react-native').Text }));
jest.mock('../ui/IconSymbol', () => ({ IconSymbol: () => null }));

function Field({ initialValue = '', isOptional = false }: { initialValue?: string; isOptional?: boolean }) {
  const [value, setValue] = React.useState(initialValue);
  return <TextInput label="Dose" accessibilityLabel="Dose" value={value} onChangeText={setValue} isOptional={isOptional} />;
}

it('does not show a required error for an initially empty field', async () => {
  const { queryByText } = await render(<Field />);
  expect(queryByText('Obligatorisk')).toBeNull();
});

it('shows an error immediately when a prefilled required field is cleared and clears it when filled again', async () => {
  const { getByLabelText, queryByText } = await render(<Field initialValue="15" />);
  await fireEvent.changeText(getByLabelText('Dose'), '');
  expect(getByLabelText('Dose').props.accessibilityHint).toBe('Obligatorisk');
  expect(queryByText('Obligatorisk')).toBeNull();
  await fireEvent.changeText(getByLabelText('Dose'), '10');
  expect(queryByText('Obligatorisk')).toBeNull();
});

it('shows an error when a value entered in an initially empty field is removed', async () => {
  const { getByLabelText, queryByText } = await render(<Field />);
  await fireEvent.changeText(getByLabelText('Dose'), '10');
  await fireEvent.changeText(getByLabelText('Dose'), '   ');
  expect(getByLabelText('Dose').props.accessibilityHint).toBe('Obligatorisk');
  expect(queryByText('Obligatorisk')).toBeNull();
});

it('does not require optional fields', async () => {
  const { getByLabelText, queryByText } = await render(<Field initialValue="15" isOptional />);
  await fireEvent.changeText(getByLabelText('Dose'), '');
  expect(queryByText('Obligatorisk')).toBeNull();
});

it('supports explicit validation errors', async () => {
  const { getByText } = await render(<TextInput label="Dose" value="-1" errorText="Must be positive" />);
  expect(getByText('Must be positive')).toBeTruthy();
});

it('hides standalone helper text while an error is visible', async () => {
  const { queryByText, getByText, rerender } = await render(<TextInput label="Dose" value="15" helperText="Example dose" errorText="Invalid" />);
  expect(getByText('Invalid')).toBeTruthy();
  expect(queryByText('Example dose')).toBeNull();
  await rerender(<TextInput label="Dose" value="15" helperText="Example dose" />);
  expect(getByText('Example dose')).toBeTruthy();
});

it('hides the shared row helper until all input errors are cleared', async () => {
  function Row() {
    return (
      <TextInputRow helperText="Example dose">
        <Field initialValue="15" />
      </TextInputRow>
    );
  }
  const { getByLabelText, getByText, queryByText } = await render(<Row />);
  expect(getByText('Example dose')).toBeTruthy();
  await fireEvent.changeText(getByLabelText('Dose'), '');
  expect(getByLabelText('Dose').props.accessibilityHint).toBe('Obligatorisk');
  expect(queryByText('Obligatorisk')).toBeNull();
  expect(queryByText('Example dose')).toBeNull();
  await fireEvent.changeText(getByLabelText('Dose'), '10');
  expect(getByText('Example dose')).toBeTruthy();
});
