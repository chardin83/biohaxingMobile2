import { render, screen } from '@testing-library/react-native';
import DropDownPicker from 'react-native-dropdown-picker';
import { SafeAreaView } from 'react-native-safe-area-context';

jest.mock('react-native-safe-area-context', () => jest.requireActual('react-native-safe-area-context/jest/mock').default);

it('renders dropdown items inside the full-screen modal', () => {
  render(<DropDownPicker listMode="MODAL" open items={[{ label: 'Puls', value: 'pulse' }]} value={null} setOpen={jest.fn()} setValue={jest.fn()} />);
  expect(screen.UNSAFE_getByType(SafeAreaView)).toBeTruthy();
  expect(screen.getByText('Puls')).toBeTruthy();
});
