import { act, render, waitFor } from '@testing-library/react-native';

import SettingsPage from '@/app/(tabs)/more';
import { resetPreferredTheme, setPreferredTheme } from '@/src/context/themeEvents';

jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('expo-router/react-navigation', () => ({
  useTheme: () => ({ colors: jest.requireActual('@/src/theme/Colors').Colors.light }),
}));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('../ui/Container', () => ({ __esModule: true, default: require('react-native').View }));
jest.mock('../ui/CardLinkList', () => ({
  CardLinkList: ({ rows }: { rows: { key: string; value?: string }[] }) => {
    const { Text } = require('react-native');
    return <Text>{rows.find(row => row.key === 'theme')?.value}</Text>;
  },
}));

afterEach(async () => {
  await resetPreferredTheme();
});

it('updates the displayed theme while the More screen stays mounted', async () => {
  await setPreferredTheme('light');
  const screen = await render(<SettingsPage />);

  await waitFor(() => expect(screen.getByText('themeSelector.light')).toBeVisible());
  await act(async () => setPreferredTheme('dark'));
  expect(screen.getByText('themeSelector.dark')).toBeVisible();
  expect(screen.queryByText('themeSelector.light')).toBeNull();

  await act(async () => resetPreferredTheme());
  expect(screen.getByText('themeSelector.device')).toBeVisible();
  await screen.unmount();
});
