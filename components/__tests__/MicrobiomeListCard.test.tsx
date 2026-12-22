import { fireEvent, render } from '@testing-library/react-native';

import { microbiome } from '@/locales/microbiome';

import MicrobiomeListCard from '../ui/MicrobiomeListCard';

jest.mock('expo-router/react-navigation', () => ({ useTheme: () => ({ colors: {} }) }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key, i18n: { exists: () => false } }) }));
jest.mock('../ThemedText', () => ({ ThemedText: require('react-native').Text }));
jest.mock('../ui/IconSymbol', () => ({ IconSymbol: () => null }));
jest.mock('../ui/InformationCardLink', () => ({ InformationCardLink: require('react-native').View }));
jest.mock('../ui/MicrobiomeDetailsBottomSheet', () => ({ bacteriaId, areaId, onDismiss }: {
  bacteriaId: string; areaId: string; onDismiss: () => void;
}) => {
  const { Text } = require('react-native');
  return <Text onPress={onDismiss}>{areaId}/{bacteriaId}</Text>;
});

it('opens the matching sheet for every digestive bacterium and resets after dismissal', async () => {
  const screen = await render(<MicrobiomeListCard areaId="digestiveHealth" />);
  const bacteria = microbiome.filter(item => item.areas.some(area => area.id === 'digestiveHealth'));
  expect(bacteria.length).toBeGreaterThan(1);
  expect(screen.getAllByRole('button')).toHaveLength(bacteria.length);
  for (const item of bacteria) {
    await fireEvent.press(screen.getByText('microbiome:' + item.titleKey));
    await fireEvent.press(screen.getByText('digestiveHealth/' + item.id));
    expect(screen.queryByText('digestiveHealth/' + item.id)).toBeNull();
  }
});
