import { act, render } from '@testing-library/react-native';

import { CountdownCircle } from '@/components/ui/CountdownCircle';

jest.mock('expo-router/react-navigation', () => ({ useTheme: () => ({ colors: jest.requireActual('@/src/theme/Colors').Colors.light }) }));

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

it('awards only when the full reading time has passed', async () => {
  const onComplete = jest.fn();
  const screen = await render(<CountdownCircle seconds={5} color="#abcdef" onComplete={onComplete} />);
  await act(() => jest.advanceTimersByTime(4000));
  expect(onComplete).not.toHaveBeenCalled();
  expect(screen.getByTestId('countdown-circle').props.accessibilityValue.now).toBe(1);
  await act(() => jest.advanceTimersByTime(2000));
  expect(onComplete).toHaveBeenCalledTimes(1);
});

it('cancels the reward when the reading countdown is removed', async () => {
  const onComplete = jest.fn();
  const screen = await render(<CountdownCircle onComplete={onComplete} />);
  await act(() => jest.advanceTimersByTime(2000));
  await screen.unmount();
  await act(() => jest.advanceTimersByTime(5000));
  expect(onComplete).not.toHaveBeenCalled();
});
