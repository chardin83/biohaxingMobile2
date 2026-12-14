import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { Icon, Menu, PaperProvider, Portal } from 'react-native-paper';

jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);

test('renders Paper icons, menu anchors and portals within the provider', async () => {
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

  expect(screen.getByText('icon')).toBeTruthy();
  expect(screen.getByText('anchor')).toBeTruthy();
  expect(await screen.findByText('portal')).toBeTruthy();
});
