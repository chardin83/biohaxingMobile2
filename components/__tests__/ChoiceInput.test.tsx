import { fireEvent, render } from '@testing-library/react-native';

import { ChoiceInput } from '../ui/inputs/ChoiceInput';

jest.mock('expo-router/react-navigation', () => ({ useTheme: () => ({ colors: { error: '#f00' } }) }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('../ThemedText', () => ({ ThemedText: require('react-native').Text }));

const options = [{ value: 'low', label: 'Låg' }, { value: 'high', label: 'Hög' }];

it('validates a missing required selection after submission and clears the error when selected', async () => {
  const onChange = jest.fn();
  const screen = await render(<ChoiceInput label="Intensitet" options={options} onChange={onChange} isOptional={false} />);
  expect(screen.getByRole('radio', { name: 'Låg' }).props.accessibilityHint).toBeUndefined();
  await screen.rerender(<ChoiceInput label="Intensitet" options={options} onChange={onChange} isOptional={false} showValidation />);
  expect(screen.getByRole('radio', { name: 'Låg' }).props.accessibilityHint).toBe('labeledInput.requiredError');
  await fireEvent.press(screen.getByRole('radio', { name: 'Hög' }));
  expect(onChange).toHaveBeenCalledWith('high');
  await screen.rerender(<ChoiceInput label="Intensitet" options={options} onChange={onChange} value="high" isOptional={false} showValidation />);
  expect(screen.getByRole('radio', { name: 'Hög', checked: true }).props.accessibilityHint).toBeUndefined();
});

it('supports optional selections, external errors and disabled controls', async () => {
  const onChange = jest.fn();
  const screen = await render(<ChoiceInput label="Val" options={options} onChange={onChange} isOptional showValidation />);
  expect(screen.getByRole('radio', { name: 'Låg' }).props.accessibilityHint).toBeUndefined();
  await screen.rerender(<ChoiceInput label="Val" options={options} onChange={onChange} errorText="Ogiltigt val" disabled />);
  const option = screen.getByRole('radio', { name: 'Låg', disabled: true });
  expect(option.props.accessibilityHint).toBe('Ogiltigt val');
  await fireEvent.press(option);
  expect(onChange).not.toHaveBeenCalled();
});
