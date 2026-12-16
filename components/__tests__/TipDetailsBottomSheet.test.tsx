import { fireEvent, render } from '@testing-library/react-native';

import TipDetailsBottomSheet from '../ui/TipDetailsBottomSheet';

const mockPush = jest.fn();
const mockDismissAll = jest.fn();
const mockDismiss = jest.fn();
jest.mock('expo-router', () => ({ router: { push: (route: unknown) => mockPush(route) } }));
jest.mock('expo-router/react-navigation', () => ({ useTheme: () => ({ colors: {} }) }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ bottom: 0 }) }));
jest.mock('../ui/BottomSheetDesign', () => ({ useBottomSheetDesign: () => ({}) }));
jest.mock('../ThemedText', () => ({ ThemedText: require('react-native').Text }));
jest.mock('../ui/ReferencedText', () => () => null);
jest.mock('../ui/IconSymbol', () => ({ IconSymbol: () => null }));
jest.mock('@gorhom/bottom-sheet', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    useBottomSheetModal: () => ({ dismissAll: mockDismissAll }),
    BottomSheetModal: React.forwardRef(({ children }: any, ref: any) => {
      React.useImperativeHandle(ref, () => ({ present: jest.fn(), dismiss: mockDismiss }));
      return <View>{children}</View>;
    }),
    BottomSheetScrollView: View,
  };
});

it('closes only the preview on Close and clears stacked sheets when opening the full tip', async () => {
  const screen = await render(<TipDetailsBottomSheet tipId="blueberries_gut" onDismiss={jest.fn()} />);
  await fireEvent.press(screen.getByText('common:general.close'));
  expect(mockDismiss).toHaveBeenCalledTimes(1);
  expect(mockDismissAll).not.toHaveBeenCalled();
  expect(mockPush).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText('common:tipDetails.viewFullTip'));
  expect(mockDismissAll).toHaveBeenCalledTimes(1);
  expect(mockPush).toHaveBeenCalledWith({
    pathname: '/dashboard/area/[areaId]/details',
    params: { areaId: 'digestiveHealth', tipId: 'blueberries_gut' },
  });
});
