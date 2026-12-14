import { fireEvent, render } from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';

import { IconSymbol } from '@/components/ui/IconSymbol';
import Notice from '@/components/ui/Notice';
import { Colors } from '@/src/theme/Colors';

jest.mock('expo-router/react-navigation', () => ({ useTheme: () => ({ colors: jest.requireActual('@/src/theme/Colors').Colors.light }) }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: () => 'Förstått' }) }));
jest.mock('@/components/ui/IconSymbol', () => ({ IconSymbol: jest.fn(() => null) }));
beforeEach(() => jest.clearAllMocks());

it('shows a success message with a working journal action', async () => {
  const openJournal = jest.fn();
  const dismiss = jest.fn();
  const screen = await render(
    <Notice variant="success" showIcon={false} onDismiss={dismiss} dismissAccessibilityLabel="Stäng" title="Tillagd i planen!" message={'"Ät färgglada grönsaker" kan nu följas i din dagbok.'}>
      <Pressable accessibilityRole="button" onPress={openJournal}><Text>Visa dagbok</Text></Pressable>
    </Notice>
  );
  expect(screen.getByText('Tillagd i planen!')).toBeTruthy();
  expect(screen.getByText('"Ät färgglada grönsaker" kan nu följas i din dagbok.')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Visa dagbok' }));
  expect(openJournal).toHaveBeenCalledTimes(1);
  expect(jest.mocked(IconSymbol).mock.calls.map(([props]) => props.name)).toEqual(['close']);
  await fireEvent.press(screen.getByRole('button', { name: 'Stäng' }));
  expect(dismiss).toHaveBeenCalledTimes(1);
});

it('supports a custom calendar icon and the primary theme palette', async () => {
  const screen = await render(<Notice title="Bygg din träningsplan." message="Välj ett träningstips." variant="tutorial" iconName="calendarCheck" />);
  expect(screen.getByText('Bygg din träningsplan.')).toBeTruthy();
  expect(jest.mocked(IconSymbol).mock.calls[0][0]).toMatchObject({ name: 'calendarCheck', color: Colors.light.primary });
});

it('uses an acknowledgement with a check icon instead of the X button', async () => {
  const onDismiss = jest.fn();
  const screen = await render(<Notice message="Välj ett träningstips." variant="tutorial" onDismiss={onDismiss} />);
  expect(screen.queryByRole('button', { name: 'Dismiss' })).toBeNull();
  expect(jest.mocked(IconSymbol).mock.calls.some(([props]) => props.name === 'check')).toBe(true);
  await fireEvent.press(screen.getByRole('button', { name: 'Förstått' }));
  expect(onDismiss).toHaveBeenCalledTimes(1);
});


it('always provides a working understood button for tutorials without a dismiss handler', async () => {
  const screen = await render(<Notice message="Välj ett tips." variant="tutorial" />);
  await fireEvent.press(screen.getByRole('button', { name: 'Förstått' }));
  expect(screen.queryByText('Välj ett tips.')).toBeNull();
});
