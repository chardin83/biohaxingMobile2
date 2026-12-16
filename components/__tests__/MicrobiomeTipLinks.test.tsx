import { fireEvent, render } from '@testing-library/react-native';

import MicrobiomeTipLinks from '@/components/ui/MicrobiomeTipLinks';

const mockTodaySave = jest.fn();
jest.mock('@/hooks/nutrition/useSaveNutritionProduct', () => ({ useSaveNutritionProduct: () => mockTodaySave }));
jest.mock('expo-router/react-navigation', () => ({ useTheme: () => ({ colors: {} }) }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ i18n: { language: 'sv' }, t: (key: string) => key }) }));
jest.mock('@/components/ThemedText', () => ({ ThemedText: require('react-native').Text }));
jest.mock('@/components/ui/IconSymbol', () => ({ IconSymbol: () => null }));
jest.mock('@/utils/microbiomeTips', () => ({
  getTipsForFood: (key: string) => key === 'apples' ? [
    { tip: { id: 'one', title: 'fruit' }, detailsKey: 'one.appleDetails' },
    { tip: { id: 'two', title: 'pectin' }, detailsKey: 'two.appleDetails' },
  ] : [],
  getMicrobiomeTips: () => [{ id: 'a', title: 'first' }],
  getMicrobiomeFoods: () => [{ key: 'oats', limited: false }, { key: 'apples', limited: true }],
}));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ bottom: 10 }) }));
jest.mock('@/components/ui/BottomSheetDesign', () => ({ useBottomSheetDesign: () => ({}) }));
jest.mock('@/components/ui/Card', () => ({ Card: require('react-native').View }));
jest.mock('@/components/ui/AppButton', () => ({ title, onPress }: any) => {
  const { Text } = require('react-native');
  return <Text onPress={onPress}>{title}</Text>;
});
jest.mock('@/components/ui/TipDetailsBottomSheet', () => ({ tipId }: any) => {
  const { Text } = require('react-native');
  return <Text>Opened {tipId}</Text>;
});
jest.mock('@gorhom/bottom-sheet', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    BottomSheetModal: React.forwardRef(({ children, footerComponent: Footer }: any, ref: any) => {
      React.useImperativeHandle(ref, () => ({ present: jest.fn() }));
      return <View>{children}<Footer /></View>;
    }),
    BottomSheetFooter: View,
    BottomSheetScrollView: View,
  };
});
jest.mock('@/components/journal/ProductAmountBottomSheet', () => {
  const React = require('react');
  const { Text } = require('react-native');
  return React.forwardRef(({ onSave }: any, ref: any) => {
    const [food, setFood] = React.useState(null);
    React.useImperativeHandle(ref, () => ({ present: setFood }));
    return food ? <Text onPress={() => { onSave(food, 125, 'food'); setFood(null); }}>Add {food.name}</Text> : null;
  });
});

it('opens foods independently of direct tips and saves the chosen food through the journal', async () => {
  const onSave = jest.fn();
  const onTip = jest.fn();
  const screen = await render(<MicrobiomeTipLinks microbe="Roseburia" onPress={onTip} onSaveFood={onSave} />);
  const direct = screen.getByText(/microbiomeRelatedTips · 1/);
  const catalog = screen.getByText(/microbiomeRelatedFoods · 2/);
  expect(screen.queryByText(/tips:|food:foods/)).toBeNull();
  const subtitle = 'journal:nutritionLogger.microbiomeRelatedFoodsSubtitle';
  expect(screen.queryByText(subtitle)).toBeNull();
  await fireEvent.press(catalog);
  expect(screen.getByText(subtitle)).toBeTruthy();
  expect(screen.queryByText('tips:first')).toBeNull();
  expect(screen.getByText(/microbiomeLowEvidence/)).toBeTruthy();
  await fireEvent.press(screen.getByText('food:foods.apples.name'));
  const showAmount = await screen.findByText('journal:nutritionLogger.addFoodToDiary');
  expect(screen.queryByText('Add food:foods.apples.name')).toBeNull();
  const related = screen.getByText('journal:nutritionLogger.microbiomeRelatedTips · 2');
  expect(screen.getByText('tips:one.appleDetails')).toBeTruthy();
  expect(screen.getByText('tips:two.appleDetails')).toBeTruthy();
  await fireEvent.press(screen.getByText('tips:pectin'));
  expect(screen.getByText('Opened two')).toBeTruthy();
  await fireEvent.press(related);
  expect(screen.queryByText('tips:two.appleDetails')).toBeNull();
  await fireEvent.press(showAmount);
  const add = await screen.findByText('Add food:foods.apples.name');
  expect(onSave).not.toHaveBeenCalled();
  await fireEvent.press(add);
  expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ catalogFoodKey: 'apples' }), 125, 'food');
  expect(mockTodaySave).not.toHaveBeenCalled();
  expect(screen.queryByText(/Add /)).toBeNull();
  await fireEvent.press(direct);
  await fireEvent.press(screen.getByText('tips:first'));
  expect(onTip).toHaveBeenCalledWith(expect.objectContaining({ id: 'a' }));
});

it('uses the daily save action outside the journal', async () => {
  const screen = await render(<MicrobiomeTipLinks microbe="Roseburia" onPress={jest.fn()} />);
  await fireEvent.press(screen.getByText(/microbiomeRelatedFoods/));
  await fireEvent.press(screen.getByText('food:foods.oats.name'));
  await fireEvent.press(await screen.findByText('journal:nutritionLogger.addFoodToDiary'));
  await fireEvent.press(await screen.findByText('Add food:foods.oats.name'));
  expect(mockTodaySave).toHaveBeenCalledWith(expect.objectContaining({ catalogFoodKey: 'oats' }), 125, 'food');
});
