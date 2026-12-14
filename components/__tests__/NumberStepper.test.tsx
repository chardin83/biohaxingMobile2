import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import NumberStepper from '../NumberStepper';

jest.mock('expo-router/react-navigation', () => ({
  useTheme: () => ({ colors: { text: '#fff' } }),
}));

jest.mock('@gorhom/bottom-sheet', () => ({
  BottomSheetTextInput: (props: import('react-native').TextInputProps) => {
    const { TextInput } = require('react-native');
    return <TextInput {...props} testID="sheet-input" />;
  },
}));

describe('NumberStepper', () => {
  it.each(['1..2', '1,2.3', '1-2', '--2', '1e3', '1'.repeat(10000) + 'x'])('rejects malformed numeric input', async input => {
    const onChange = jest.fn();
    const { getByLabelText } = await render(<NumberStepper value={10} onChange={onChange} accessibilityLabel="Amount" />);
    await fireEvent.changeText(getByLabelText('Amount'), input);
    expect(onChange).not.toHaveBeenCalled();
  });
  it('increments and decrements by one by default', async () => {
    const onChange = jest.fn();
    const { getByLabelText, rerender } = await render(<NumberStepper value={100} onChange={onChange} />);
    await fireEvent.press(getByLabelText('+1'));
    expect(onChange).toHaveBeenLastCalledWith(101);
    await rerender(<NumberStepper value={101} onChange={onChange} />);
    await rerender(<NumberStepper value={100} onChange={onChange} />);
    await fireEvent.press(getByLabelText('-1'));
    expect(onChange).toHaveBeenLastCalledWith(99);
  });

  it('supports custom steps and decimal amounts', async () => {
    const onChange = jest.fn();
    const { getByLabelText, rerender } = await render(<NumberStepper value={12.5} onChange={onChange} step={10} />);
    await fireEvent.press(getByLabelText('+10'));
    expect(onChange).toHaveBeenLastCalledWith(22.5);
    await rerender(<NumberStepper value={22.5} onChange={onChange} step={10} />);
    await rerender(<NumberStepper value={12.5} onChange={onChange} step={10} />);
    await fireEvent.press(getByLabelText('-10'));
    expect(onChange).toHaveBeenLastCalledWith(2.5);
  });

  it('clamps to both limits when a step crosses them', async () => {
    const onChange = jest.fn();
    const { getByLabelText, rerender } = await render(<NumberStepper value={997} onChange={onChange} min={0} max={1000} step={5} />);
    await fireEvent.press(getByLabelText('+5'));
    expect(onChange).toHaveBeenLastCalledWith(1000);
    await rerender(<NumberStepper value={2} onChange={onChange} min={0} max={1000} step={5} />);
    await fireEvent.press(getByLabelText('-5'));
    expect(onChange).toHaveBeenLastCalledWith(0);
  });

  it('stays at the limits when pressed again', async () => {
    const onChange = jest.fn();
    const { getByLabelText, rerender } = await render(<NumberStepper value={0} onChange={onChange} min={0} max={1000} step={5} />);
    await fireEvent.press(getByLabelText('-5'));
    expect(onChange).toHaveBeenLastCalledWith(0);
    await rerender(<NumberStepper value={1000} onChange={onChange} min={0} max={1000} step={5} />);
    await fireEvent.press(getByLabelText('+5'));
    expect(onChange).toHaveBeenLastCalledWith(1000);
  });

  it('shows the current controlled value after it changes', async () => {
    const onChange = jest.fn();
    const { getByDisplayValue, rerender } = await render(<NumberStepper value={100} onChange={onChange} />);
    expect(getByDisplayValue('100')).toBeTruthy();
    await rerender(<NumberStepper value={105} onChange={onChange} />);
    expect(getByDisplayValue('105')).toBeTruthy();
  });

  it('blocks both buttons while disabled', async () => {
    const onChange = jest.fn();
    const { getByLabelText } = await render(<NumberStepper value={100} onChange={onChange} disabled />);
    await fireEvent.press(getByLabelText('+1'));
    await fireEvent.press(getByLabelText('-1'));
    expect(onChange).not.toHaveBeenCalled();
  });
  it('updates decimal values immediately and preserves a decimal comma while typing', async () => {
    const onChange = jest.fn();
    function ControlledStepper() {
      const [value, setValue] = React.useState(100);
      return (
        <NumberStepper
          value={value}
          onChange={next => {
            setValue(next);
            onChange(next);
          }}
          min={0}
          accessibilityLabel="Protein"
        />
      );
    }
    const { getByLabelText, getByDisplayValue } = await render(<ControlledStepper />);
    await fireEvent.changeText(getByLabelText('Protein'), '12,');
    expect(onChange).toHaveBeenLastCalledWith(12);
    expect(getByDisplayValue('12,')).toBeTruthy();
    await fireEvent.changeText(getByLabelText('Protein'), '12,5');
    expect(onChange).toHaveBeenLastCalledWith(12.5);
    await fireEvent.press(getByLabelText('Protein, +1'));
    expect(onChange).toHaveBeenLastCalledWith(13.5);
  });

  it('allows clearing the input and normalizes it on blur', async () => {
    const onChange = jest.fn();
    const { getByLabelText, getByDisplayValue } = await render(<NumberStepper value={100} onChange={onChange} min={0} accessibilityLabel="Protein" />);
    await fireEvent.changeText(getByLabelText('Protein'), '');
    expect(onChange).toHaveBeenLastCalledWith(0);
    expect(getByDisplayValue('')).toBeTruthy();
    await fireEvent(getByLabelText('Protein'), 'blur');
    expect(getByDisplayValue('0')).toBeTruthy();
  });

  it('rejects invalid text and clamps typed values to the limits', async () => {
    const onChange = jest.fn();
    const { getByLabelText, getByDisplayValue } = await render(<NumberStepper value={100} onChange={onChange} min={0} max={1000} accessibilityLabel="Protein" />);
    await fireEvent.changeText(getByLabelText('Protein'), 'abc');
    expect(onChange).not.toHaveBeenCalled();
    await fireEvent.changeText(getByLabelText('Protein'), '1005');
    expect(onChange).toHaveBeenLastCalledWith(1000);
    expect(getByDisplayValue('1000')).toBeTruthy();
    await fireEvent.changeText(getByLabelText('Protein'), '-5');
    expect(onChange).toHaveBeenLastCalledWith(0);
  });

  it('uses a bottom sheet input when requested and disables typing', async () => {
    const onChange = jest.fn();
    const { queryByTestId, getByLabelText, rerender } = await render(<NumberStepper value={100} onChange={onChange} />);
    expect(queryByTestId('sheet-input')).toBeNull();
    await rerender(<NumberStepper value={100} onChange={onChange} inBottomSheet disabled accessibilityLabel="Amount" />);
    expect(queryByTestId('sheet-input')?.props.editable).toBe(false);
    await fireEvent.changeText(getByLabelText('Amount'), '200');
    expect(onChange).not.toHaveBeenCalled();
  });
});
