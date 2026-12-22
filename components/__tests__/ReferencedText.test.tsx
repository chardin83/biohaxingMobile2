import { fireEvent, render } from '@testing-library/react-native';

import ReferencedText from '../ui/ReferencedText';

jest.mock('expo-router/react-navigation', () => ({ useTheme: () => ({ colors: {} }) }));
jest.mock('../ThemedText', () => ({ ThemedText: require('react-native').Text }));
jest.mock('../ui/ReferenceList', () => ({ isOpen, focusedNumbers }: { isOpen: boolean; focusedNumbers: number[] }) => {
  const { Text } = require('react-native');
  return isOpen ? <Text>{focusedNumbers.join(',')}</Text> : null;
});

it('keeps paragraph breaks and handles repeated and adjacent headings', async () => {
  const screen = await render(<ReferencedText text={'Intro\n\nText\n\n## Rubrik\r\n## Rubrik\n\nSlut'} />);
  expect(screen.getAllByRole('header')).toHaveLength(2);
  expect(screen.getAllByText('Rubrik')).toHaveLength(2);
  expect(screen.getByText('Intro\n\nText')).toBeTruthy();
  expect(screen.getByText('Slut')).toBeTruthy();
});

it('supports repeated citation links and ranges after a heading', async () => {
  const references = ['a', 'b', 'c'].map(label => ({ label, authors: 'Test', year: 2026, url: label }));
  const screen = await render(<ReferencedText text={'## Titel\nA (1). B (1). C (2–3).'} references={references} />);
  await fireEvent.press(screen.getAllByText('(1)')[1]);
  expect(screen.getByText('1')).toBeTruthy();
  await fireEvent.press(screen.getByText('(2–3)'));
  expect(screen.getByText('2,3')).toBeTruthy();
});

it('uses title4 for all referenced text headings by default', async () => {
  const screen = await render(<ReferencedText text={'## Mål\n### Så räknar appen\nText'} />);
  expect(screen.getByRole('header', { name: 'Mål' }).props.type).toBe('title4');
  expect(screen.getByRole('header', { name: 'Så räknar appen' }).props.type).toBe('title4');
});
