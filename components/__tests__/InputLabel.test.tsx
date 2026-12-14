import { render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { InputLabel } from '../ui/inputs/InputLabel';

jest.mock('expo-router/react-navigation', () => ({ useTheme: () => ({ colors: { error: '#f00' } }) }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('../ThemedText', () => ({ ThemedText: require('react-native').Text }));

it('shows only the label when the requirement is unspecified', async () => {
  const { getByText, queryByText } = await render(<InputLabel label="Dose" hasError />);
  expect(getByText('Dose')).toBeTruthy();
  expect(queryByText('labeledInput.required')).toBeNull();
});

it('colors only the required word on validation failure', async () => {
  const { getByText, rerender } = await render(<InputLabel label="Dose" isOptional={false} />);
  expect(StyleSheet.flatten(getByText('labeledInput.required').props.style)?.color).toBeUndefined();
  await rerender(<InputLabel label="Dose" isOptional={false} hasError />);
  expect(StyleSheet.flatten(getByText('labeledInput.required').props.style).color).toBe('#f00');
  expect(StyleSheet.flatten(getByText(/^Dose · /).props.style)?.color).toBeUndefined();
});

it('keeps the optional marker in its usual color even with an error', async () => {
  const { getByText } = await render(<InputLabel label="Dose" isOptional hasError />);
  expect(StyleSheet.flatten(getByText('labeledInput.optional').props.style)?.color).toBeUndefined();
  expect(getByText(/^Dose · /)).toBeTruthy();
});
