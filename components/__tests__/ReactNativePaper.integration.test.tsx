import { act, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { Icon, Menu, PaperProvider, Portal } from 'react-native-paper';

jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);

afterEach(() => {
  jest.useRealTimers();
});

test('renders Paper icons, menu anchors and portals within the provider', async () => {
  jest.useFakeTimers();
  await render(
    <PaperProvider>
      <Icon source={() => <Text>icon</Text>} size={24} />
      <Menu visible={false} onDismiss={() => {}} anchor={<Text>anchor</Text>}>
        <Menu.Item title="item" onPress={() => {}} />
      </Menu>
      <Portal>
        <Text>portal</Text>
      </Portal>
    </PaperProvider>
  );

  // Paper animates the initially hidden menu when it mounts.
  await act(async () => {
    await jest.runOnlyPendingTimersAsync();
  });

  expect(screen.queryByText('item')).toBeNull();
  expect(screen.getByText('icon')).toBeTruthy();
  expect(screen.getByText('anchor')).toBeTruthy();
  expect(await screen.findByText('portal')).toBeTruthy();
});
