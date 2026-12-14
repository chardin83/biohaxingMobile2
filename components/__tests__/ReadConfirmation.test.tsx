import { act, fireEvent, render } from '@testing-library/react-native';

import ReadConfirmation from '@/components/ui/ReadConfirmation';

jest.mock('expo-router/react-navigation', () => ({ useTheme: () => ({ colors: jest.requireActual('@/src/theme/Colors').Colors.light }) }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('../ui/IconSymbol', () => ({ IconSymbol: ({ name }: any) => {
  const mockReact = require('react');
  return mockReact.createElement(require('react-native').Text, null, name);
} }));

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

it('waits for reading time and manual confirmation before displaying the check', async () => {
  const onConfirm = jest.fn();
  const screen = await render(<ReadConfirmation read={false} active onConfirm={onConfirm} />);
  expect(screen.getByText('+5 XP')).toBeTruthy();
  expect(screen.queryByText('common:tipDetails.iHaveRead')).toBeNull();
  await act(() => jest.advanceTimersByTime(5000));
  expect(onConfirm).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText('common:tipDetails.iHaveRead'));
  expect(onConfirm).toHaveBeenCalledTimes(1);
  await screen.rerender(<ReadConfirmation read active onConfirm={onConfirm} />);
  expect(screen.getByText('checkCircle')).toBeTruthy();
  expect(screen.queryByText('+5 XP')).toBeNull();
  expect(screen.queryByText('common:tipDetails.iHaveRead')).toBeNull();
});

it('does not count down while its sheet is closed', async () => {
  const onConfirm = jest.fn();
  const screen = await render(<ReadConfirmation read={false} active={false} onConfirm={onConfirm} />);
  await act(() => jest.advanceTimersByTime(10000));
  expect(screen.queryByText('common:tipDetails.iHaveRead')).toBeNull();
  expect(onConfirm).not.toHaveBeenCalled();
});
