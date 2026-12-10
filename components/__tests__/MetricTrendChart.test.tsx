import { fireEvent, render, waitFor, within } from '@testing-library/react-native';
import React from 'react';

import { MetricTrendChart, type MetricTrendOption } from '../metrics/MetricTrendChart';

jest.mock('expo-router/react-navigation', () => ({ useTheme: () => ({ colors: jest.requireActual('@/src/theme/Colors').Colors.light, dark: false }) }));
jest.mock('@gorhom/bottom-sheet', () => {
  const mockReact = require('react');
  const { View } = require('react-native');
  return {
    BottomSheetModal: mockReact.forwardRef(({ children }: React.PropsWithChildren, ref: React.Ref<unknown>) => {
      const [visible, setVisible] = mockReact.useState(false);
      mockReact.useImperativeHandle(ref, () => ({ present: () => setVisible(true) }));
      return visible ? mockReact.createElement(View, null, children) : null;
    }),
    BottomSheetScrollView: View,
  };
});
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: { value?: number; count?: number; factor?: string }) => {
      if (key === 'trendChart.periodAverage') return `Period average: ${options?.value}`;
      if (key === 'glycemic_index.coverage') return `Coverage: ${options?.value}%`;
      if (key === 'trendChart.lifeStyleDayCount') return options?.count === 1 ? '1 day' : `${options?.count} days`;
      if (key === 'lifeStyle.aboutFactor') return `About ${options?.factor}`;
      return key;
    },
  }),
}));
jest.mock('../ui/IconSymbol', () => ({ IconSymbol: () => null }));
jest.mock('../ui/AppButton', () => () => null);
jest.mock('@/src/context/StorageContext', () => ({
  useStorage: () => ({ lifeStyleLog: {
    [new Date().toISOString().slice(0, 10)]: {
      dimmedLights: { value: true }, calmActivity: { value: false }, reducedScreens: { value: true },
    },
    [new Date(Date.now() - 86400000).toISOString().slice(0, 10)]: { dimmedLights: { value: false } },
    [new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10)]: { dimmedLights: { value: true }, caffeine: { value: true } },
    [new Date(Date.now() - 3 * 86400000).toISOString().slice(0, 10)]: { caffeine: { value: true } },
    [new Date(Date.now() - 4 * 86400000).toISOString().slice(0, 10)]: { caffeine: { value: false } },
    '2000-01-01': { dimmedLights: { value: true }, alcohol: { value: true }, caffeine: { value: true } },
  } }),
}));
jest.mock('react-native-paper', () => {
  const mockReact = require('react');
  const { View, Pressable, Text } = require('react-native');
  const Menu = ({ visible, anchor, children }: any) => mockReact.createElement(View, null, anchor, visible && children);
  Menu.Item = ({ title, onPress, trailingIcon: _trailingIcon, ...props }: any) =>
    mockReact.createElement(Pressable, { onPress, ...props }, mockReact.createElement(Text, null, title));
  return { Menu };
});

const today = new Date().toISOString().slice(0, 10);
const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
const options: MetricTrendOption[] = [
  {
    value: 'rmssd',
    label: 'RMSSD',
    metricName: 'HRV RMSSD',
    data: [
      { date: yesterday, value: 40 },
      { date: today, value: 45 },
    ],
  },
  {
    value: 'sdnn',
    label: 'SDNN',
    metricName: 'HRV SDNN',
    data: [
      { date: yesterday, value: 70 },
      { date: today, value: 80 },
    ],
  },
  { value: 'other', label: 'Other measurement', metricName: 'Another metric', data: [] },
];

function SelectableChart() {
  const [value, onChange] = React.useState('rmssd');
  return <MetricTrendChart data={[]} metricName="HRV" unit="ms" seriesSelector={{ options, value, onChange }} />;
}

describe('MetricTrendChart series selector', () => {
  it('shows a loading shell before rendering the chart', async () => {
    const { getByText, queryByText, UNSAFE_getByType, UNSAFE_queryByType } = render(<MetricTrendChart data={[]} metricName="HRV" />);
    const { ActivityIndicator } = require('react-native');
    expect(getByText('trendChart.title')).toBeTruthy();
    expect(UNSAFE_getByType(ActivityIndicator)).toBeTruthy();
    expect(queryByText('metrics:trendChart.emptyTitle')).toBeNull();
    await waitFor(() => expect(getByText('metrics:trendChart.emptyTitle')).toBeTruthy());
    expect(UNSAFE_queryByType(ActivityIndicator)).toBeNull();
  });

  it('switches the displayed values from RMSSD to SDNN', async () => {
    const { getByLabelText, getByText, queryByText, getAllByText } = render(<SelectableChart />);
    await waitFor(() => expect(getAllByText('45 ms').length).toBeGreaterThan(0));
    await waitFor(() => expect(getByLabelText('trendChart.selectSeries')).toBeTruthy());
    fireEvent.press(getByLabelText('trendChart.selectSeries'));
    fireEvent.press(getByText('SDNN'));
    expect(getAllByText('80 ms').length).toBeGreaterThan(0);
    expect(queryByText('45 ms')).toBeNull();
    expect(getByLabelText('trendChart.selectSeries').props.accessibilityValue.text).toBe('SDNN');
  });

  it('supports other metric options and keeps the dropdown available for an empty series', async () => {
    const { getByLabelText, getByText } = render(<SelectableChart />);
    await waitFor(() => expect(getByLabelText('trendChart.selectSeries')).toBeTruthy());
    fireEvent.press(getByLabelText('trendChart.selectSeries'));
    fireEvent.press(getByText('Other measurement'));
    expect(getByText('metrics:trendChart.emptyTitle')).toBeTruthy();
    fireEvent.press(getByLabelText('trendChart.selectSeries'));
    fireEvent.press(getByText('SDNN'));
    expect(getByLabelText('trendChart.selectSeries').props.accessibilityValue.text).toBe('SDNN');
  });

  it('omits the dropdown when no options are supplied', async () => {
    const { queryByLabelText, getByText } = render(<MetricTrendChart data={[]} metricName="Sleep" />);
    await waitFor(() => expect(getByText('metrics:trendChart.emptyTitle')).toBeTruthy());
    expect(queryByLabelText('trendChart.selectSeries')).toBeNull();
  });
});

it('draws comparison data on the shared time axis with a separate right scale', async () => {
  const screen = render(<MetricTrendChart data={options[0].data} metricName="Recovery" unit="/100" comparison={{
    data: [{ date: yesterday, value: 1000 }, { date: today, value: 2000 }], metricName: 'Steps', unit: 'count', color: 'orange',
  }} />);
  const { View } = require('react-native');
  await waitFor(() => expect(screen.UNSAFE_getAllByType(View).some(node => node.props.onLayout)).toBe(true));
  const frame = screen.UNSAFE_getAllByType(View).find(node => node.props.onLayout)!;
  fireEvent(frame, 'layout', { nativeEvent: { layout: { width: 260, height: 180, x: 0, y: 0 } } });
  expect(screen.getByTestId('comparison-line').props.d).toMatch(/^M .* L /);
  const rightAxis = screen.getByTestId('comparison-y-axis');
  expect(rightAxis).toBeTruthy();
  expect(screen.getAllByText('2000').length).toBeGreaterThan(0);
  expect(screen.queryByText('2650')).toBeNull();
  expect(screen.getByText('Steps (count)')).toBeTruthy();
  expect(screen.getByTestId(`lifestyle-dot-${today}`).props.opacity).toBeGreaterThan(screen.getByTestId(`lifestyle-dot-${yesterday}`).props.opacity);
  expect(screen.getByTestId(`lifestyle-dot-${today}`).props.opacity).toBeLessThanOrEqual(1);
  expect(screen.queryByTestId('lifestyle-dot-2000-01-01')).toBeNull();
});

it('shows both series for the touched day in one tooltip and updates while dragging', async () => {
  const screen = render(<MetricTrendChart data={options[0].data} metricName="HRV" unit="ms" comparison={{
    data: [{ date: yesterday, value: 480 }], metricName: 'Sleep', color: 'blue', valueFormatter: value => `${value / 60}h`,
  }} />);
  const { View } = require('react-native');
  await waitFor(() => expect(screen.UNSAFE_getAllByType(View).some(node => node.props.onLayout)).toBe(true));
  fireEvent(screen.UNSAFE_getAllByType(View).find(node => node.props.onLayout)!, 'layout', { nativeEvent: { layout: { width: 256 } } });
  const touchArea = screen.getByTestId('metric-chart-touch-area');
  fireEvent(touchArea, 'responderGrant', { nativeEvent: { locationX: 208 } });
  const tooltip = within(screen.getByTestId('metric-chart-tooltip'));
  expect(tooltip.getByText('HRV: 40 ms')).toBeTruthy();
  expect(tooltip.getByText('Sleep: 8h')).toBeTruthy();
  const lifeStyleDetails = within(screen.getByTestId('metric-chart-lifestyle-details'));
  expect(lifeStyleDetails.getByText('common:lifeStyle.items.dimmedLights.name')).toBeTruthy();
  expect(lifeStyleDetails.getByText('common:filter.no')).toBeTruthy();
  expect(lifeStyleDetails.queryByText('common:lifeStyle.items.calmActivity.name')).toBeNull();
  fireEvent(touchArea, 'responderMove', { nativeEvent: { locationX: 248 } });
  expect(tooltip.getByText('HRV: 45 ms')).toBeTruthy();
  expect(tooltip.getByText('Sleep: —')).toBeTruthy();
  fireEvent(touchArea, 'responderMove', { nativeEvent: { locationX: -10 } });
  expect(tooltip.getByText('HRV: —')).toBeTruthy();
  expect(lifeStyleDetails.getByText('trendChart.noLifeStyleEntries')).toBeTruthy();
  fireEvent.press(screen.getByTestId(`lifestyle-dot-${today}`));
  expect(lifeStyleDetails.getByText('common:lifeStyle.items.calmActivity.name')).toBeTruthy();

  const lifeStyleTrack = screen.getByTestId('metric-chart-lifestyle-touch-area');
  fireEvent(lifeStyleTrack, 'responderGrant', { nativeEvent: { locationX: screen.getByTestId(`lifestyle-dot-${yesterday}`).props.cx } });
  expect(tooltip.getByText('HRV: 40 ms')).toBeTruthy();
  expect(lifeStyleDetails.getByText('common:filter.no')).toBeTruthy();
  fireEvent(lifeStyleTrack, 'responderMove', { nativeEvent: { locationX: screen.getByTestId(`lifestyle-dot-${today}`).props.cx } });
  expect(tooltip.getByText('HRV: 45 ms')).toBeTruthy();
  expect(lifeStyleDetails.getByText('common:lifeStyle.items.calmActivity.name')).toBeTruthy();
});

it('highlights every visible yes day for the selected lifestyle row and toggles off', async () => {
  const screen = render(<MetricTrendChart data={options[0].data} metricName="HRV" unit="ms" />);
  const { View } = require('react-native');
  await waitFor(() => expect(screen.UNSAFE_getAllByType(View).some(node => node.props.onLayout)).toBe(true));
  fireEvent(screen.UNSAFE_getAllByType(View).find(node => node.props.onLayout)!, 'layout', { nativeEvent: { layout: { width: 256 } } });

  const row = screen.getByText('common:lifeStyle.items.dimmedLights.name');
  const twoDaysAgo = new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10);
  fireEvent.press(row);
  expect(screen.getByText('common:lifeStyle.items.dimmedLights.shortName')).toBeTruthy();
  expect(screen.getByTestId(`lifestyle-highlight-${today}`)).toBeTruthy();
  expect(screen.getByTestId(`lifestyle-highlight-${twoDaysAgo}`)).toBeTruthy();
  expect(screen.queryByTestId(`lifestyle-highlight-${yesterday}`)).toBeNull();
  expect(screen.queryByTestId('lifestyle-highlight-2000-01-01')).toBeNull();

  fireEvent.press(screen.getByRole('button', { name: 'trendChart.clearLifeStyleFilter' }));
  expect(screen.queryByText('common:lifeStyle.items.dimmedLights.shortName')).toBeNull();
  expect(screen.queryByTestId(`lifestyle-highlight-${today}`)).toBeNull();

  fireEvent.press(row);
  fireEvent.press(row);
  expect(screen.queryByText('common:lifeStyle.items.dimmedLights.shortName')).toBeNull();
  expect(screen.queryByTestId(`lifestyle-highlight-${today}`)).toBeNull();
});

it('lets the user pick a lifestyle filter from another day in the displayed period', async () => {
  const screen = render(<MetricTrendChart data={options[0].data} metricName="HRV" />);
  const { View } = require('react-native');
  await waitFor(() => expect(screen.UNSAFE_getAllByType(View).some(node => node.props.onLayout)).toBe(true));
  fireEvent(screen.UNSAFE_getAllByType(View).find(node => node.props.onLayout)!, 'layout', { nativeEvent: { layout: { width: 256 } } });

  const expandable = screen.getByRole('button', { name: 'trendChart.periodLifeStyleFactors' });
  expect(screen.queryByText('common:lifeStyle.items.caffeine.shortName')).toBeNull();
  fireEvent.press(expandable);
  expect(screen.getByText('common:lifeStyle.items.dimmedLights.shortName')).toBeTruthy();
  expect(screen.getByText('common:lifeStyle.items.calmActivity.shortName')).toBeTruthy();
  expect(screen.queryByText('common:lifeStyle.items.alcohol.shortName')).toBeNull();
  const yesRow = screen.getByRole('button', { name: 'common:lifeStyle.items.caffeine.shortName, common:filter.yes, 2 days' });
  const noRow = screen.getByRole('button', { name: 'common:lifeStyle.items.caffeine.shortName, common:filter.no, 1 day' });
  const fourDaysAgo = new Date(Date.now() - 4 * 86400000).toISOString().slice(0, 10);
  fireEvent.press(screen.getByText('common:lifeStyle.items.caffeine.shortName'));
  expect(screen.queryByTestId(`lifestyle-highlight-${fourDaysAgo}`)).toBeNull();
  expect(yesRow.props.accessibilityState.selected).toBe(false);
  fireEvent.press(yesRow);

  const twoDaysAgo = new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10);
  expect(screen.getByTestId(`lifestyle-highlight-${twoDaysAgo}`)).toBeTruthy();
  expect(screen.queryByTestId(`lifestyle-highlight-${fourDaysAgo}`)).toBeNull();
  expect(expandable.props.accessibilityState.expanded).toBe(true);
  expect(yesRow.props.accessibilityState.selected).toBe(true);
  const zeroDayChip = screen.getByRole('button', { name: 'common:lifeStyle.items.calmActivity.shortName, common:filter.yes, 0 days' });
  expect(zeroDayChip).toBeDisabled();
  expect(within(zeroDayChip).getByText('0 days')).toBeTruthy();
  fireEvent.press(zeroDayChip);
  expect(yesRow.props.accessibilityState.selected).toBe(true);
  expect(within(yesRow).getByText('common:filter.yes')).toHaveStyle({ fontWeight: '700' });
  expect(within(yesRow).getByText('2 days')).toBeTruthy();
  expect(within(noRow).getByText('common:filter.no')).toHaveStyle({ fontWeight: '700' });
  expect(within(noRow).getByText('1 day')).toBeTruthy();
  fireEvent.press(noRow);
  expect(noRow.props.accessibilityState.selected).toBe(true);
  expect(screen.getByTestId(`lifestyle-highlight-${fourDaysAgo}`)).toBeTruthy();
  expect(screen.queryByTestId(`lifestyle-highlight-${twoDaysAgo}`)).toBeNull();
  fireEvent.press(expandable);
  expect(screen.getByText('common:lifeStyle.items.caffeine.shortName')).toBeTruthy();
  expect(expandable.props.accessibilityState.expanded).toBe(false);
});

it.each([
  { expand: false, label: 'common:lifeStyle.items.dimmedLights.name', factor: 'dimmedLights' },
  { expand: true, label: 'common:lifeStyle.items.caffeine.shortName', factor: 'caffeine' },
])('opens inline factor information for $factor without selecting a chart filter', async ({ expand, label, factor }) => {
  const screen = render(<MetricTrendChart data={options[0].data} metricName="HRV" />);
  const { View } = require('react-native');
  await waitFor(() => expect(screen.UNSAFE_getAllByType(View).some(node => node.props.onLayout)).toBe(true));
  fireEvent(screen.UNSAFE_getAllByType(View).find(node => node.props.onLayout)!, 'layout', { nativeEvent: { layout: { width: 256 } } });
  if (expand) fireEvent.press(screen.getByRole('button', { name: 'trendChart.periodLifeStyleFactors' }));
  const stopPropagation = jest.fn();
  const info = expand
    ? screen.getByRole('button', { name: `About ${label}` })
    : within(screen.getByRole('button', { name: `${label}, common:filter.yes` })).getByText('ⓘ');
  fireEvent.press(info, { stopPropagation });
  expect(stopPropagation).toHaveBeenCalled();
  expect(screen.getByText(`lifeStyle.items.${factor}.description`)).toBeTruthy();
  expect(screen.getByText('lifeStyle.whyLogged')).toBeTruthy();
  expect(screen.getByText(`lifeStyle.items.${factor}.loggingReason`)).toBeTruthy();
  expect(screen.queryAllByTestId(/^lifestyle-highlight-/)).toHaveLength(0);
});

it('allows inspecting a single registered value without a comparison', async () => {
  const screen = render(<MetricTrendChart data={[{ date: today, value: 0 }]} metricName="Score" />);
  const { View } = require('react-native');
  await waitFor(() => expect(screen.UNSAFE_getAllByType(View).some(node => node.props.onLayout)).toBe(true));
  fireEvent(screen.UNSAFE_getAllByType(View).find(node => node.props.onLayout)!, 'layout', { nativeEvent: { layout: { width: 256 } } });
  fireEvent(screen.getByTestId('metric-chart-touch-area'), 'responderGrant', { nativeEvent: { locationX: 248 } });
  expect(screen.getByText('Score: 0')).toBeTruthy();
});

it('draws the average for only the displayed period and recomputes it when the period changes', async () => {
  const older = new Date(Date.now() - 10 * 86400000).toISOString().slice(0, 10);
  const future = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const data = [{ date: today, value: 40 }, { date: yesterday, value: 60 }, { date: older, value: 80 }, { date: future, value: 100 }, { date: today, value: NaN }];
  const screen = render(<MetricTrendChart data={data} metricName="GI" daysToShow={7} showPeriodAverage />);
  const { View } = require('react-native');
  await waitFor(() => expect(screen.UNSAFE_getAllByType(View).some(node => node.props.onLayout)).toBe(true));
  fireEvent(screen.UNSAFE_getAllByType(View).find(node => node.props.onLayout)!, 'layout', { nativeEvent: { layout: { width: 256 } } });
  const firstLine = screen.getByTestId('metric-chart-reference-line');
  expect(firstLine.props.y1).toBe(firstLine.props.y2);
  expect(firstLine.props.accessibilityLabel).toBe('Period average: 50');
  screen.rerender(<MetricTrendChart data={data} metricName="GI" daysToShow={30} showPeriodAverage />);
  // With 40, 60, 80 the average is 60; no future or missing-day zero is included.
  expect(screen.getByTestId('metric-chart-reference-line').props.accessibilityLabel).toBe('Period average: 60');
  screen.rerender(<MetricTrendChart data={[{ date: today, value: 0 }]} metricName="GI" daysToShow={7} showPeriodAverage />);
  expect(screen.getByTestId('metric-chart-reference-line').props.accessibilityLabel).toBe('Period average: 0');
  screen.rerender(<MetricTrendChart data={[]} metricName="GI" daysToShow={7} showPeriodAverage />);
  expect(screen.queryByTestId('metric-chart-reference-line')).toBeNull();
});

it('shows period carb coverage including days with no GI points and recalculates on period change', async () => {
  const older = new Date(Date.now() - 10 * 86400000).toISOString().slice(0, 10);
  const coverage = [
    { date: yesterday, knownCarbohydrates: 20, totalCarbohydrates: 20 },
    { date: today, knownCarbohydrates: 0, totalCarbohydrates: 80 },
    { date: older, knownCarbohydrates: 100, totalCarbohydrates: 100 },
  ];
  const data = [{ date: yesterday, value: 50 }];
  const screen = render(<MetricTrendChart data={data} metricName="GI" glycemicIndexCoverage={coverage} daysToShow={7} showPeriodAverage />);
  await waitFor(() => expect(screen.getByText('Coverage: 20%')).toBeTruthy());
  screen.rerender(<MetricTrendChart data={data} metricName="GI" glycemicIndexCoverage={coverage} daysToShow={30} showPeriodAverage />);
  expect(screen.getByText('Coverage: 60%')).toBeTruthy();
  screen.rerender(<MetricTrendChart data={[]} metricName="GI" glycemicIndexCoverage={[coverage[1]]} showPeriodAverage />);
  expect(screen.getByText('Coverage: 0%')).toBeTruthy();
  screen.rerender(<MetricTrendChart data={[]} metricName="GI" glycemicIndexCoverage={[]} showPeriodAverage />);
  expect(screen.getByText('glycemic_index.noCarbohydrates')).toBeTruthy();
});

it('moves the chart and period average to the selected historical window', async () => {
  const data = [
    { date: '2020-01-01', value: 10 },
    { date: '2020-01-07', value: 30 },
    { date: '2020-01-14', value: 80 },
    { date: today, value: 100 },
  ];
  const screen = render(<MetricTrendChart data={data} metricName="GI" daysToShow={7} endDate="2020-01-07" showPeriodAverage />);
  const { View } = require('react-native');
  await waitFor(() => expect(screen.UNSAFE_getAllByType(View).some(node => node.props.onLayout)).toBe(true));
  fireEvent(screen.UNSAFE_getAllByType(View).find(node => node.props.onLayout)!, 'layout', { nativeEvent: { layout: { width: 256 } } });
  expect(screen.getByTestId('metric-chart-reference-line').props.accessibilityLabel).toBe('Period average: 20');
  screen.rerender(<MetricTrendChart data={data} metricName="GI" daysToShow={7} endDate="2020-01-14" showPeriodAverage />);
  expect(screen.getByTestId('metric-chart-reference-line').props.accessibilityLabel).toBe('Period average: 80');
});
