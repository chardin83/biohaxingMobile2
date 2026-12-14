import { render, screen } from '@testing-library/react-native';
import DropDownPicker from 'react-native-dropdown-picker';

jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context/jest/mock').default,
  SafeAreaView: ({ children }: any) => {
    const { View } = require('react-native');
    return <View testID="safe-area">{children}</View>;
  },
}));

it('renders dropdown items inside the full-screen modal', async () => {
  await render(<DropDownPicker listMode="MODAL" open items={[{ label: 'Puls', value: 'pulse' }]} value={null} setOpen={jest.fn()} setValue={jest.fn()} />);
  expect(screen.getByTestId('safe-area')).toBeTruthy();
  expect(screen.getByText('Puls')).toBeTruthy();
});
