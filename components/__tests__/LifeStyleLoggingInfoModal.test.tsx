import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, render } from '@testing-library/react-native';

import LifeStyleLoggingInfoModal from '@/components/journal/LifeStyleLoggingInfoModal';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('expo-router/react-navigation', () => ({ useTheme: () => ({ colors: {} }) }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('@/src/context/StorageContext', () => ({ useStorage: () => ({ userProfile: { bedtime: '23:00' } }) }));
jest.mock('@/components/ThemedModal', () => {
  const { View, Text, Pressable } = require('react-native');
  return { ThemedModal: ({ visible, title, children, onSave, okLabel, iconName }: any) => visible ? (
    <View testID="coffee-info" iconName={iconName}>
      <Text>{title}</Text>{children}<Pressable onPress={onSave}><Text>{okLabel}</Text></Pressable>
    </View>
  ) : null };
});
jest.mock('@/components/ui/DiscreetButton', () => {
  const { Pressable, Text } = require('react-native');
  return ({ title, onPress }: any) => <Pressable onPress={onPress}><Text>{title}</Text></Pressable>;
});

beforeEach(async () => {
  await AsyncStorage.clear();
  mockPush.mockClear();
  jest.useFakeTimers();
});
afterEach(() => jest.useRealTimers());
const finishOpening = async () => { await act(async () => { await jest.advanceTimersByTimeAsync(400); }); };

it('shows both coffee tags and reopens after an unchecked acknowledgement', async () => {
  await AsyncStorage.setItem('caffeineLoggingInfoSeen', 'true');
  const screen = await render(<LifeStyleLoggingInfoModal requestKey={0} kind="caffeine" />);
  expect(screen.queryByTestId('coffee-info')).toBeNull();
  await screen.rerender(<LifeStyleLoggingInfoModal requestKey={1} kind="caffeine" />);
  await finishOpening();
  expect(screen.getByTestId('coffee-info').props.iconName).toBe('book');
  expect(screen.getByText('common:lifeStyle.items.caffeine.name')).toBeTruthy();
  expect(screen.getByText('common:lifeStyle.items.caffeineBeforeSleep.name')).toBeTruthy();
  const checkbox = screen.getByRole('checkbox', { name: 'lifeStyleLoggingInfo.dontShowAgain' });
  expect(checkbox).not.toBeChecked();
  await fireEvent.press(screen.getByText('caffeineLoggingInfo.understood'));
  expect(screen.queryByTestId('coffee-info')).toBeNull();
  expect(await AsyncStorage.getItem('caffeineLoggingInfoHidden')).toBeNull();
  await screen.unmount();
  const nextVisit = await render(<LifeStyleLoggingInfoModal requestKey={1} kind="caffeine" />);
  await finishOpening();
  expect(nextVisit.getByTestId('coffee-info')).toBeTruthy();
  expect(nextVisit.getByRole('checkbox', { name: 'lifeStyleLoggingInfo.dontShowAgain' })).not.toBeChecked();
});

it('opens person settings at bedtime from the discreet link', async () => {
  const screen = await render(<LifeStyleLoggingInfoModal requestKey={1} kind="caffeine" />);
  await finishOpening();
  await fireEvent.press(screen.getByText('caffeineLoggingInfo.changeBedtime'));
  expect(screen.queryByTestId('coffee-info')).toBeNull();
  expect(mockPush).toHaveBeenCalledWith({ pathname: '/(stack)/settings/person', params: { focus: 'bedtime' } });
});

it('shows both alcohol tags and remembers the explicit opt-out across mounts', async () => {
  await AsyncStorage.setItem('caffeineLoggingInfoHidden', 'true');
  const screen = await render(<LifeStyleLoggingInfoModal requestKey={1} kind="alcohol" />);
  await finishOpening();
  expect(screen.getByText('common:lifeStyle.items.alcohol.name')).toBeTruthy();
  expect(screen.getByText('common:lifeStyle.items.alcoholBeforeSleep.name')).toBeTruthy();
  expect(screen.getByText('alcoholLoggingInfo.beforeSleep')).toBeTruthy();
  await fireEvent.press(screen.getByRole('checkbox', { name: 'lifeStyleLoggingInfo.dontShowAgain' }));
  await fireEvent.press(screen.getByText('alcoholLoggingInfo.understood'));
  expect(await AsyncStorage.getItem('alcoholLoggingInfoHidden')).toBe('true');
  await screen.unmount();
  const next = await render(<LifeStyleLoggingInfoModal requestKey={1} kind="alcohol" />);
  await finishOpening();
  expect(next.queryByTestId('coffee-info')).toBeNull();
});

it('shows the large meal popup and stores its own opt-out', async () => {
  await AsyncStorage.setItem('caffeineLoggingInfoHidden', 'true');
  await AsyncStorage.setItem('alcoholLoggingInfoHidden', 'true');
  const screen = await render(<LifeStyleLoggingInfoModal requestKey={0} kind="largeMeal" />);
  await finishOpening();
  expect(screen.queryByTestId('coffee-info')).toBeNull();
  await screen.rerender(<LifeStyleLoggingInfoModal requestKey={1} kind="largeMeal" />);
  await finishOpening();
  expect(screen.getByText('largeMealLoggingInfo.title')).toBeTruthy();
  expect(screen.getByText('common:lifeStyle.items.largeMealBeforeSleep.name')).toBeTruthy();
  expect(screen.getByText('largeMealLoggingInfo.beforeSleep')).toBeTruthy();
  await fireEvent.press(screen.getByRole('checkbox', { name: 'lifeStyleLoggingInfo.dontShowAgain' }));
  await fireEvent.press(screen.getByText('largeMealLoggingInfo.understood'));
  expect(await AsyncStorage.getItem('largeMealLoggingInfoHidden')).toBe('true');
  await screen.rerender(<LifeStyleLoggingInfoModal requestKey={2} kind="largeMeal" />);
  await finishOpening();
  expect(screen.queryByTestId('coffee-info')).toBeNull();
});
