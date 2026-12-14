import { fireEvent, render } from '@testing-library/react-native';
import { Text } from 'react-native';

import { Collapsible } from '../Collapsible';

jest.mock('expo-router/react-navigation', () => ({ useTheme: () => ({ colors: {} }) }));
jest.mock('../ThemedText', () => ({ ThemedText: require('react-native').Text }));
jest.mock('../ui/IconSymbol', () => ({ IconSymbol: () => null }));

it('supports opening a section through navigation and subsequent user toggles', async () => {
  const onOpenChange = jest.fn();
  const { queryByText, getByText, rerender } = await render(
    <Collapsible title="Supplements" isOpen={false} onOpenChange={onOpenChange}>
      <Text>Plans</Text>
    </Collapsible>
  );
  expect(queryByText('Plans')).toBeNull();
  await rerender(
    <Collapsible title="Supplements" isOpen onOpenChange={onOpenChange}>
      <Text>Plans</Text>
    </Collapsible>
  );
  expect(getByText('Plans')).toBeTruthy();
  await fireEvent.press(getByText('Supplements'));
  expect(onOpenChange).toHaveBeenCalledWith(false);
  await rerender(
    <Collapsible title="Supplements" isOpen={false} onOpenChange={onOpenChange}>
      <Text>Plans</Text>
    </Collapsible>
  );
  expect(queryByText('Plans')).toBeNull();
});

it('preserves ordinary uncontrolled sections', async () => {
  const { queryByText, getByText } = await render(
    <Collapsible title="Other" initialCollapsed>
      <Text>Content</Text>
    </Collapsible>
  );
  expect(queryByText('Content')).toBeNull();
  await fireEvent.press(getByText('Other'));
  expect(getByText('Content')).toBeTruthy();
});
