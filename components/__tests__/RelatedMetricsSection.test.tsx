import { act, fireEvent, render } from '@testing-library/react-native';

import RelatedMetricsSection from '@/app/(stack)/dashboard/area/[areaId]/details/sections/RelatedMetricsSection';
import type { MetricId } from '@/locales/metrics';

const mockClaimReadingXP = jest.fn();
jest.mock('@/src/context/StorageContext', () => ({ useStorage: () => ({ viewedTips: [], claimTipReadingXP: mockClaimReadingXP }) }));
jest.mock('../ui/IconSymbol', () => ({ IconSymbol: () => null }));

const mockPresent = jest.fn();
const mockDismiss = jest.fn();
const mockOpenValues = jest.fn();
jest.mock('expo-router/react-navigation', () => ({ useTheme: () => ({ colors: jest.requireActual('@/src/theme/Colors').Colors.light }) }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ bottom: 0 }) }));
jest.mock('../ui/BottomSheetDesign', () => ({ useBottomSheetDesign: () => ({}) }));
jest.mock('@/locales/metrics', () => {
  const actual = jest.requireActual('@/locales/metrics');
  const ids = ['sleep_duration', 'deep_sleep', 'rem_sleep', 'resting_hr', 'hrv_rmssd', 'hrv_sdnn'] as const satisfies readonly MetricId[];
  return { ...actual, tipMetricLinks: { ...actual.tipMetricLinks, example: ids.map(metricId => ({ metricId })) } };
});
jest.mock('../ui/CardLinkList', () => ({
  CardLinkList: ({ rows }: any) => {
    const mockReact = require('react');
    const { Text, Pressable } = require('react-native');
    return rows.map((row: any) => mockReact.createElement(Pressable, { key: row.key, onPress: row.onPress, testID: row.title, iconName: row.iconName },
      mockReact.createElement(Text, null, row.title),
      row.subtitle && mockReact.createElement(Text, null, row.subtitle)));
  },
}));
jest.mock('@gorhom/bottom-sheet', () => {
  const mockReact = require('react');
  const { View } = require('react-native');
  return {
    BottomSheetModal: mockReact.forwardRef(({ children, onDismiss, onChange }: any, ref: any) => {
      mockReact.useImperativeHandle(ref, () => ({ present: mockPresent, dismiss: mockDismiss }));
      return mockReact.createElement(View, { testID: 'information-sheet', onDismiss, onChange }, children);
    }),
    BottomSheetBackdrop: View,
    BottomSheetView: View,
    BottomSheetScrollView: View,
  };
});
jest.mock('../sections/metrics/MetricValuesBottomSheet', () => ({
  MetricValuesBottomSheet: function MockMetricValues({ bottomSheetRef, metricId }: any) {
    const mockReact = require('react');
    mockReact.useImperativeHandle(bottomSheetRef, () => ({ snapToIndex: mockOpenValues }));
    return mockReact.createElement(require('react-native').Text, null, `Table: ${metricId}`);
  },
}));

beforeEach(() => { jest.clearAllMocks(); jest.useFakeTimers(); });
afterEach(() => jest.useRealTimers());

it('lists six related metrics and opens the existing value sheet after dismissing the list', async () => {
  const screen = await render(<RelatedMetricsSection tipId="example" />);
  const overview = screen.getByTestId('common:tipDetails.metricsTitle (6)');
  expect(overview.props.iconName).toBe('chart');
  expect(screen.getByText('metrics:sleep_duration.name, metrics:deep_sleep.name, metrics:rem_sleep.name, metrics:resting_hr.name, metrics:hrv_rmssd.name, metrics:hrv_sdnn.name')).toBeTruthy();
  expect(screen.getAllByTestId('information-sheet')).toHaveLength(1);
  await fireEvent.press(overview);
  expect(mockPresent).toHaveBeenCalledTimes(1);
  expect(mockClaimReadingXP).not.toHaveBeenCalled();
  await fireEvent(screen.getByTestId('information-sheet'), 'change', 0);
  await act(() => jest.advanceTimersByTime(5000));
  expect(mockClaimReadingXP).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByText('common:tipDetails.iHaveRead'));
  expect(mockClaimReadingXP).toHaveBeenCalledWith('example', 'metrics');
  await fireEvent.press(screen.getByTestId('metrics:deep_sleep.name'));
  expect(mockDismiss).toHaveBeenCalledTimes(1);
  expect(screen.getByText('Table: deep_sleep')).toBeTruthy();
  expect(mockOpenValues).not.toHaveBeenCalled();
  await fireEvent(screen.getByTestId('information-sheet'), 'dismiss');
  expect(mockOpenValues).toHaveBeenCalledWith(1);
  await fireEvent(screen.getByTestId('information-sheet'), 'dismiss');
  expect(mockOpenValues).toHaveBeenCalledTimes(1);
});

it.each(['hrv_rmssd', 'hrv_sdnn'] as const)('opens the value sheet for %s', async metricId => {
  const screen = await render(<RelatedMetricsSection tipId="example" />);
  await fireEvent.press(screen.getByTestId('common:tipDetails.metricsTitle (6)'));
  await fireEvent.press(screen.getByTestId(`metrics:${metricId}.name`));
  expect(screen.getByText(`Table: ${metricId}`)).toBeTruthy();
  expect(mockOpenValues).not.toHaveBeenCalled();
  await fireEvent(screen.getByTestId('information-sheet'), 'dismiss');
  expect(mockOpenValues).toHaveBeenCalledWith(1);
});

it('hides the card when the tip has no related metrics', async () => {
  const screen = await render(<RelatedMetricsSection tipId="missing" />);
  expect(screen.queryByTestId('information-sheet')).toBeNull();
});
