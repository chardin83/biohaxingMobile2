import { fireEvent, render, waitFor, within } from '@testing-library/react-native';
import React from 'react';

import { darkMetricComparison, lightMetricComparison } from '@/src/theme/Colors';
import { formatMetricDuration } from '@/utils/metricDuration';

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
let mockLanguage = 'sv';
afterEach(() => {
  mockLanguage = 'sv';
});

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    i18n: { language: mockLanguage },
    t: (key: string, options?: { value?: number; count?: number; factor?: string }) => {
      if (key === 'trendChart.periodAverage') return `Mean: ${options?.value}`;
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
  useStorage: () => ({ takenDates: {
    '2026-01-01': [{ id: 'outside', name: 'Outside', time: '10:00', quantity: '5', unit: 'mg' }],
    '2026-01-02': [{ id: 'zinc', name: 'Zinc', time: '09:00', quantity: '10', unit: 'mg' }],
    '2026-01-07': [
      { id: 'zinc', name: 'Zinc', time: '18:00', quantity: '5', unit: 'mg' },
      { id: 'zinc', name: 'Zinc', time: '08:00', quantity: '10', unit: 'mg' },
      { id: 'b12', name: 'B12', time: '09:00', quantity: '1', unit: 'mg' },
    ],
  }, lifeStyleLog: {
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
    const { getByText, queryByText, getByRole, queryByRole } = await render(<MetricTrendChart data={[]} metricName="HRV" />);
    expect(getByText('trendChart.title')).toBeTruthy();
    expect(getByRole('progressbar')).toBeTruthy();
    expect(queryByText('metrics:trendChart.emptyTitle')).toBeNull();
    await waitFor(() => expect(getByText('metrics:trendChart.emptyTitle')).toBeTruthy());
    expect(queryByRole('progressbar')).toBeNull();
  });

  it('follows rotation and allows closing and reopening while still in landscape', async () => {
    const chart = (landscape: boolean) => <MetricTrendChart data={options[0].data} metricName="HRV" landscapeFullscreen={landscape} />;
    const screen = await render(chart(false));
    await screen.findByLabelText('trendChart.openFullscreen');
    expect(screen.queryByTestId('fullscreen-chart')).toBeNull();
    await screen.rerender(chart(true));
    expect(screen.getByTestId('fullscreen-chart')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('trendChart.closeFullscreen'));
    expect(screen.queryByTestId('fullscreen-chart')).toBeNull();
    await fireEvent.press(screen.getByLabelText('trendChart.openFullscreen'));
    expect(screen.getByTestId('fullscreen-chart')).toBeTruthy();
    await screen.rerender(chart(false));
    expect(screen.queryByTestId('fullscreen-chart')).toBeNull();
    expect(screen.getByTestId('metric-chart-frame')).toBeTruthy();
  });

  it('opens the interactive chart in landscape and returns to the inline chart', async () => {
    const screen = await render(<MetricTrendChart data={options[0].data} metricName="HRV" unit="ms" />);
    await fireEvent.press(await screen.findByLabelText('trendChart.openFullscreen'));
    const fullscreen = screen.getByTestId('fullscreen-chart');
    expect(fullscreen.props.style.width).toBeGreaterThan(fullscreen.props.style.height);
    const chart = within(fullscreen);
    await fireEvent(chart.getByTestId('metric-chart-frame'), 'layout', { nativeEvent: { layout: { width: 600 } } });
    await fireEvent(chart.getByTestId('metric-chart-touch-area'), 'responderGrant', { nativeEvent: { locationX: 600 } });
    expect(chart.getByText('HRV: 45 ms')).toBeTruthy();
    await fireEvent.press(chart.getByLabelText('trendChart.closeFullscreen'));
    expect(screen.queryByTestId('fullscreen-chart')).toBeNull();
    expect(screen.getByTestId('metric-chart-frame')).toBeTruthy();
  });

  it('shows the mean and median of the displayed measurements', async () => {
    const data = [
      { date: new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10), value: 50 },
      { date: yesterday, value: 20 },
      { date: today, value: 110 },
    ];
    const { getByText } = await render(<MetricTrendChart data={data} metricName="HRV" unit="ms" />);
    await waitFor(() => expect(getByText('60 ms')).toBeTruthy());
    expect(getByText('50 ms')).toBeTruthy();
  });

  it.each([
    ['sv', '61,4 bpm'],
    ['en', '61.4 bpm'],
  ])('formats the mean in %s', async (language, expected) => {
    mockLanguage = language;
    const data = [
      { date: yesterday, value: 60 },
      { date: today, value: 62.8 },
    ];
    const { getAllByText } = await render(<MetricTrendChart data={data} metricName="Pulse" unit="bpm" />);
    await waitFor(() => expect(getAllByText(expected)).toHaveLength(2));
  });

  it.each([
    [60, '↑ 1,4'],
    [62.8, '↓ 1,4'],
    [61.4, '→ 0,0'],
  ] as const)('compares the mean with the preceding window averaging %s', async (previous, change) => {
    const data = [
      { date: '2026-01-01', value: 100 },
      { date: '2026-01-02', value: previous - 1 },
      { date: '2026-01-08', value: previous + 1 },
      { date: '2026-01-09', value: 60 },
      { date: '2026-01-15', value: 62.8 },
    ];
    const { getByText } = await render(<MetricTrendChart data={data} metricName="Pulse" unit="bpm" endDate="2026-01-15" />);
    await waitFor(() => expect(getByText(`${change} bpm trendChart.vsPreviousPeriod`)).toBeTruthy());
  });

  it('switches the displayed values from RMSSD to SDNN', async () => {
    const { getByLabelText, getByText, queryByText, getAllByText } = await render(<SelectableChart />);
    await waitFor(() => expect(getAllByText('45 ms').length).toBeGreaterThan(0));
    await waitFor(() => expect(getByLabelText('trendChart.selectSeries')).toBeTruthy());
    await fireEvent.press(getByLabelText('trendChart.selectSeries'));
    await fireEvent.press(getByText('SDNN'));
    expect(getAllByText('80 ms').length).toBeGreaterThan(0);
    expect(queryByText('45 ms')).toBeNull();
    expect(getByLabelText('trendChart.selectSeries').props.accessibilityValue.text).toBe('SDNN');
  });

  it('supports other metric options and keeps the dropdown available for an empty series', async () => {
    const { getByLabelText, getByText } = await render(<SelectableChart />);
    await waitFor(() => expect(getByLabelText('trendChart.selectSeries')).toBeTruthy());
    await fireEvent.press(getByLabelText('trendChart.selectSeries'));
    await fireEvent.press(getByText('Other measurement'));
    expect(getByText('metrics:trendChart.emptyTitle')).toBeTruthy();
    await fireEvent.press(getByLabelText('trendChart.selectSeries'));
    await fireEvent.press(getByText('SDNN'));
    expect(getByLabelText('trendChart.selectSeries').props.accessibilityValue.text).toBe('SDNN');
  });

  it('omits the dropdown when no options are supplied', async () => {
    const { queryByLabelText, getByText } = await render(<MetricTrendChart data={[]} metricName="Sleep" />);
    await waitFor(() => expect(getByText('metrics:trendChart.emptyTitle')).toBeTruthy());
    expect(queryByLabelText('trendChart.selectSeries')).toBeNull();
  });
});

it('draws comparison data on the shared time axis with a separate right scale', async () => {
  const screen = await render(<MetricTrendChart data={options[0].data} metricName="Recovery" unit="/100" comparison={{
    data: [{ date: yesterday, value: 1000 }, { date: today, value: 2000 }], metricName: 'Steps', unit: 'count', color: 'orange',
  }} />);
  await screen.findByTestId('metric-chart-frame');
  const frame = screen.getByTestId('metric-chart-frame');
  await fireEvent(frame, 'layout', { nativeEvent: { layout: { width: 260, height: 180, x: 0, y: 0 } } });
  expect(screen.getByTestId('comparison-line').props.d).toMatch(/^M .* L /);
  expect(screen.queryByTestId('metric-chart-reference-line')).toBeNull();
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
  const screen = await render(<MetricTrendChart data={options[0].data} metricName="HRV" unit="ms" comparison={{
    data: [{ date: yesterday, value: 480 }], metricName: 'Sleep', color: 'blue', valueFormatter: value => `${value / 60}h`,
  }} />);
  await screen.findByTestId('metric-chart-frame');
  await fireEvent(screen.getByTestId('metric-chart-frame'), 'layout', { nativeEvent: { layout: { width: 256 } } });
  const touchArea = screen.getByTestId('metric-chart-touch-area');
  await fireEvent(touchArea, 'responderGrant', { nativeEvent: { locationX: 208 } });
  const tooltip = within(screen.getByTestId('metric-chart-tooltip'));
  expect(tooltip.getByText('HRV: 40 ms')).toBeTruthy();
  expect(tooltip.getByText('Sleep: 8h')).toBeTruthy();
  const lifeStyleDetails = within(screen.getByTestId('metric-chart-lifestyle-details'));
  expect(lifeStyleDetails.getByText('common:lifeStyle.items.dimmedLights.name')).toBeTruthy();
  expect(lifeStyleDetails.getByText('common:filter.no')).toBeTruthy();
  expect(lifeStyleDetails.queryByText('common:lifeStyle.items.calmActivity.name')).toBeNull();
  await fireEvent(touchArea, 'responderMove', { nativeEvent: { locationX: 248 } });
  expect(tooltip.getByText('HRV: 45 ms')).toBeTruthy();
  expect(tooltip.getByText('Sleep: —')).toBeTruthy();
  await fireEvent(touchArea, 'responderMove', { nativeEvent: { locationX: -10 } });
  expect(tooltip.getByText('HRV: —')).toBeTruthy();
  expect(lifeStyleDetails.getByText('trendChart.noLifeStyleEntries')).toBeTruthy();
  await fireEvent.press(screen.getByTestId(`lifestyle-dot-${today}`));
  expect(lifeStyleDetails.getByText('common:lifeStyle.items.calmActivity.name')).toBeTruthy();

  const lifeStyleTrack = screen.getByTestId('metric-chart-lifestyle-touch-area');
  await fireEvent(lifeStyleTrack, 'responderGrant', { nativeEvent: { locationX: screen.getByTestId(`lifestyle-dot-${yesterday}`).props.cx } });
  expect(tooltip.getByText('HRV: 40 ms')).toBeTruthy();
  expect(lifeStyleDetails.getByText('common:filter.no')).toBeTruthy();
  await fireEvent(lifeStyleTrack, 'responderMove', { nativeEvent: { locationX: screen.getByTestId(`lifestyle-dot-${today}`).props.cx } });
  expect(tooltip.getByText('HRV: 45 ms')).toBeTruthy();
  expect(lifeStyleDetails.getByText('common:lifeStyle.items.calmActivity.name')).toBeTruthy();
});

it('highlights every visible yes day for the selected lifestyle row and toggles off', async () => {
  const screen = await render(<MetricTrendChart data={options[0].data} metricName="HRV" unit="ms" />);
  await screen.findByTestId('metric-chart-frame');
  await fireEvent(screen.getByTestId('metric-chart-frame'), 'layout', { nativeEvent: { layout: { width: 256 } } });

  const row = screen.getByText('common:lifeStyle.items.dimmedLights.name');
  const twoDaysAgo = new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10);
  await fireEvent.press(row);
  expect(screen.getByText('common:lifeStyle.items.dimmedLights.shortName')).toBeTruthy();
  expect(screen.getByTestId(`lifestyle-highlight-${today}`)).toBeTruthy();
  expect(screen.getByTestId(`lifestyle-highlight-${twoDaysAgo}`)).toBeTruthy();
  expect(screen.queryByTestId(`lifestyle-highlight-${yesterday}`)).toBeNull();
  expect(screen.queryByTestId('lifestyle-highlight-2000-01-01')).toBeNull();

  await fireEvent.press(screen.getByRole('button', { name: 'trendChart.clearLifeStyleFilter' }));
  expect(screen.queryByText('common:lifeStyle.items.dimmedLights.shortName')).toBeNull();
  expect(screen.queryByTestId(`lifestyle-highlight-${today}`)).toBeNull();

  await fireEvent.press(row);
  await fireEvent.press(row);
  expect(screen.queryByText('common:lifeStyle.items.dimmedLights.shortName')).toBeNull();
  expect(screen.queryByTestId(`lifestyle-highlight-${today}`)).toBeNull();
});

it('lets the user pick a lifestyle filter from another day in the displayed period', async () => {
  const screen = await render(<MetricTrendChart data={options[0].data} metricName="HRV" />);
  await screen.findByTestId('metric-chart-frame');
  await fireEvent(screen.getByTestId('metric-chart-frame'), 'layout', { nativeEvent: { layout: { width: 256 } } });

  const expandable = screen.getByRole('button', { name: 'trendChart.periodLifeStyleFactors' });
  expect(screen.queryByText('common:lifeStyle.items.caffeine.shortName')).toBeNull();
  await fireEvent.press(expandable);
  expect(screen.getByText('common:lifeStyle.items.dimmedLights.shortName')).toBeTruthy();
  expect(screen.getByText('common:lifeStyle.items.calmActivity.shortName')).toBeTruthy();
  expect(screen.queryByText('common:lifeStyle.items.alcohol.shortName')).toBeNull();
  const yesRow = screen.getByRole('button', { name: 'common:lifeStyle.items.caffeine.shortName, common:filter.yes, 2 days' });
  const noRow = screen.getByRole('button', { name: 'common:lifeStyle.items.caffeine.shortName, common:filter.no, 1 day' });
  const fourDaysAgo = new Date(Date.now() - 4 * 86400000).toISOString().slice(0, 10);
  await fireEvent.press(screen.getByText('common:lifeStyle.items.caffeine.shortName'));
  expect(screen.queryByTestId(`lifestyle-highlight-${fourDaysAgo}`)).toBeNull();
  expect(yesRow.props.accessibilityState.selected).toBe(false);
  await fireEvent.press(yesRow);

  const twoDaysAgo = new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10);
  expect(screen.getByTestId(`lifestyle-highlight-${twoDaysAgo}`)).toBeTruthy();
  expect(screen.queryByTestId(`lifestyle-highlight-${fourDaysAgo}`)).toBeNull();
  expect(expandable.props.accessibilityState.expanded).toBe(true);
  expect(yesRow.props.accessibilityState.selected).toBe(true);
  const zeroDayChip = screen.getByRole('button', { name: 'common:lifeStyle.items.calmActivity.shortName, common:filter.yes, 0 days' });
  expect(zeroDayChip).toBeDisabled();
  expect(within(zeroDayChip).getByText('0 days')).toBeTruthy();
  await fireEvent.press(zeroDayChip);
  expect(yesRow.props.accessibilityState.selected).toBe(true);
  expect(within(yesRow).getByText('common:filter.yes')).toHaveStyle({ fontWeight: '700' });
  expect(within(yesRow).getByText('2 days')).toBeTruthy();
  expect(within(noRow).getByText('common:filter.no')).toHaveStyle({ fontWeight: '700' });
  expect(within(noRow).getByText('1 day')).toBeTruthy();
  await fireEvent.press(noRow);
  expect(noRow.props.accessibilityState.selected).toBe(true);
  expect(screen.getByTestId(`lifestyle-highlight-${fourDaysAgo}`)).toBeTruthy();
  expect(screen.queryByTestId(`lifestyle-highlight-${twoDaysAgo}`)).toBeNull();
  await fireEvent.press(expandable);
  expect(screen.getByText('common:lifeStyle.items.caffeine.shortName')).toBeTruthy();
  expect(expandable.props.accessibilityState.expanded).toBe(false);
});

it.each([
  { expand: false, label: 'common:lifeStyle.items.dimmedLights.name', factor: 'dimmedLights' },
  { expand: true, label: 'common:lifeStyle.items.caffeine.shortName', factor: 'caffeine' },
])('opens inline factor information for $factor without selecting a chart filter', async ({ expand, label, factor }) => {
  const screen = await render(<MetricTrendChart data={options[0].data} metricName="HRV" />);
  await screen.findByTestId('metric-chart-frame');
  await fireEvent(screen.getByTestId('metric-chart-frame'), 'layout', { nativeEvent: { layout: { width: 256 } } });
  if (expand) await fireEvent.press(screen.getByRole('button', { name: 'trendChart.periodLifeStyleFactors' }));
  const stopPropagation = jest.fn();
  const info = expand
    ? screen.getByRole('button', { name: `About ${label}` })
    : within(screen.getByRole('button', { name: `${label}, common:filter.yes` })).getByText('ⓘ');
  await fireEvent.press(info, { stopPropagation });
  expect(stopPropagation).toHaveBeenCalled();
  expect(screen.getByText(`lifeStyle.items.${factor}.description`)).toBeTruthy();
  expect(screen.getByText('lifeStyle.whyLogged')).toBeTruthy();
  expect(screen.getByText(`lifeStyle.items.${factor}.loggingReason`)).toBeTruthy();
  expect(screen.queryAllByTestId(/^lifestyle-highlight-/)).toHaveLength(0);
});

it('allows inspecting a single registered value without a comparison', async () => {
  const screen = await render(<MetricTrendChart data={[{ date: today, value: 0 }]} metricName="Score" />);
  await screen.findByTestId('metric-chart-frame');
  await fireEvent(screen.getByTestId('metric-chart-frame'), 'layout', { nativeEvent: { layout: { width: 256 } } });
  await fireEvent(screen.getByTestId('metric-chart-touch-area'), 'responderGrant', { nativeEvent: { locationX: 248 } });
  expect(screen.getByText('Score: 0')).toBeTruthy();
});

it('draws the average for only the displayed period and recomputes it when the period changes', async () => {
  const older = new Date(Date.now() - 10 * 86400000).toISOString().slice(0, 10);
  const future = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const data = [{ date: today, value: 40 }, { date: yesterday, value: 60 }, { date: older, value: 80 }, { date: future, value: 100 }, { date: today, value: NaN }];
  const screen = await render(<MetricTrendChart data={data} metricName="GI" daysToShow={7} accentColor="#123456" />);
  await screen.findByTestId('metric-chart-frame');
  await fireEvent(screen.getByTestId('metric-chart-frame'), 'layout', { nativeEvent: { layout: { width: 256 } } });
  const firstLine = screen.getByTestId('metric-chart-reference-line');
  expect(firstLine.props.stroke.payload).toBe(0xff123456);
  expect(firstLine.props.strokeOpacity).toBe(0.6);
  expect(firstLine.props.y1).toBe(firstLine.props.y2);
  expect(firstLine.props.accessibilityLabel).toBe('Mean: 50');
  await screen.rerender(<MetricTrendChart data={data} metricName="GI" daysToShow={30} showPeriodAverage />);
  // With 40, 60, 80 the average is 60; no future or missing-day zero is included.
  expect(screen.getByTestId('metric-chart-reference-line').props.accessibilityLabel).toBe('Mean: 60');
  await screen.rerender(<MetricTrendChart data={[{ date: today, value: 0 }]} metricName="GI" daysToShow={7} />);
  expect(screen.getByTestId('metric-chart-reference-line').props.accessibilityLabel).toBe('Mean: 0');
  await screen.rerender(<MetricTrendChart data={[]} metricName="GI" daysToShow={7} />);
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
  const screen = await render(<MetricTrendChart data={data} metricName="GI" glycemicIndexCoverage={coverage} daysToShow={7} showPeriodAverage />);
  await waitFor(() => expect(screen.getByText('Coverage: 20%')).toBeTruthy());
  await screen.rerender(<MetricTrendChart data={data} metricName="GI" glycemicIndexCoverage={coverage} daysToShow={30} showPeriodAverage />);
  expect(screen.getByText('Coverage: 60%')).toBeTruthy();
  await screen.rerender(<MetricTrendChart data={[]} metricName="GI" glycemicIndexCoverage={[coverage[1]]} showPeriodAverage />);
  expect(screen.getByText('Coverage: 0%')).toBeTruthy();
  await screen.rerender(<MetricTrendChart data={[]} metricName="GI" glycemicIndexCoverage={[]} showPeriodAverage />);
  expect(screen.getByText('glycemic_index.noCarbohydrates')).toBeTruthy();
});

it('moves the chart and period average to the selected historical window', async () => {
  const data = [
    { date: '2020-01-01', value: 10 },
    { date: '2020-01-07', value: 30 },
    { date: '2020-01-14', value: 80 },
    { date: today, value: 100 },
  ];
  const screen = await render(<MetricTrendChart data={data} metricName="GI" daysToShow={7} endDate="2020-01-07" showPeriodAverage />);
  await screen.findByTestId('metric-chart-frame');
  await fireEvent(screen.getByTestId('metric-chart-frame'), 'layout', { nativeEvent: { layout: { width: 256 } } });
  expect(screen.getByTestId('metric-chart-reference-line').props.accessibilityLabel).toBe('Mean: 20');
  await screen.rerender(<MetricTrendChart data={data} metricName="GI" daysToShow={7} endDate="2020-01-14" showPeriodAverage />);
  expect(screen.getByTestId('metric-chart-reference-line').props.accessibilityLabel).toBe('Mean: 80');
});

it('separates source changes in the displayed and preceding periods and updates when paging', async () => {
  const data = [
    { date: '2026-12-01', value: 65, sources: ['garmin'] },
    { date: '2026-11-24', value: 50, sources: ['fitbit'] },
    { date: '2026-11-29', value: 60, sources: ['oura'] },
    { date: '2026-12-02', value: 50, sources: ['healthkit'] },
    { date: '2026-12-04', value: 70, sources: ['garmin'] },
  ];
  const chart = (endDate: string) => <MetricTrendChart data={data} metricName="Sleep" daysToShow={7} endDate={endDate} />;
  const screen = await render(chart('2026-12-07'));
  expect(await screen.findByText('trendChart.sourceChanged')).toBeTruthy();
  expect(screen.getByText('Oura → Garmin • 2026-12-01')).toBeTruthy();
  expect(screen.getByText('trendChart.sourceChangedPrevious')).toBeTruthy();
  expect(screen.getByText('Fitbit → Oura • 2026-11-29')).toBeTruthy();
  await screen.rerender(chart('2026-11-30'));
  expect(screen.queryByText('trendChart.sourceChangedPrevious')).toBeNull();
  expect(screen.queryByText('Oura → Garmin • 2026-12-01')).toBeNull();
  expect(screen.getByText('Fitbit → Oura • 2026-11-29')).toBeTruthy();
});

it('hides the notice if the source is unchanged or unknown', async () => {
  const data = [
    { date: yesterday, value: 40, sources: ['oura'] },
    { date: today, value: 42, sources: ['unknown'] },
  ];
  const screen = await render(<MetricTrendChart data={data} metricName="Sleep" />);
  await screen.findByTestId('metric-chart-frame');
  expect(screen.queryByText('trendChart.sourceChanged')).toBeNull();
  expect(screen.queryByText('trendChart.sourceChangedPrevious')).toBeNull();
});

it('includes the unit in all five statistics and the mean line', async () => {
  const data = [
    { date: '2026-12-01', value: 30 },
    { date: '2026-12-02', value: 80 },
    { date: '2026-12-03', value: 60 },
    { date: '2026-12-04', value: 50 },
  ];
  const screen = await render(<MetricTrendChart data={data} metricName="Deep sleep" unit="min" endDate="2026-12-04" />);
  const frame = await screen.findByTestId('metric-chart-frame');
  expect(screen.getAllByText('55 min')).toHaveLength(2);
  for (const value of [30, 50, 80]) expect(screen.getByText(`${value} min`)).toBeTruthy();
  await fireEvent(frame, 'layout', { nativeEvent: { layout: { width: 320 } } });
  expect(screen.getByTestId('metric-chart-reference-line').props.accessibilityLabel).toBe('Mean: 55 min');
});

it('synchronizes supplement dots, selected doses and distinct days in the visible period', async () => {
  const data = [{ date: '2026-01-07', value: 41 }, { date: '2026-01-08', value: 52 }];
  const screen = await render(<MetricTrendChart data={data} metricName="HRV" daysToShow={7} endDate="2026-01-08" />);
  const frame = await screen.findByTestId('metric-chart-frame');
  await fireEvent(frame, 'layout', { nativeEvent: { layout: { width: 320 } } });
  const card = within(screen.getByTestId('metric-chart-supplement-details'));
  expect(card.getByText('trendChart.noSupplements')).toBeTruthy();
  expect(screen.queryByTestId('supplement-dot-2026-01-01')).toBeNull();
  const dot = screen.getByTestId('supplement-dot-2026-01-07');
  await fireEvent.press(dot);
  expect(card.getAllByText('Zinc')).toHaveLength(2);
  expect(card.getByText('08:00')).toBeTruthy();
  expect(card.getByText('5 mg')).toBeTruthy();
  expect(screen.getByText('HRV: 41')).toBeTruthy();
  await fireEvent(card.getByText('B12'), 'press');
  expect(screen.getByTestId('supplement-highlight-2026-01-07')).toBeTruthy();
  expect(screen.queryByTestId('supplement-highlight-2026-01-02')).toBeNull();
  await fireEvent.press(card.getByText('trendChart.periodSupplements'));
  expect(card.queryByText('Outside')).toBeNull();
  expect(card.getByText('1 day')).toBeTruthy();
  await fireEvent.press(card.getByText('2 days'));
  expect(screen.getByTestId('supplement-highlight-2026-01-02')).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('trendChart.clearSupplementFilter'));
  expect(screen.queryByTestId('supplement-highlight-2026-01-07')).toBeNull();
  const track = screen.getByTestId('metric-chart-supplement-touch-area');
  await fireEvent(track, 'responderMove', { nativeEvent: { locationX: screen.getByTestId('supplement-dot-2026-01-02').props.cx } });
  expect(card.queryByText('18:00')).toBeNull();
  expect(card.getByText('10 mg')).toBeTruthy();
  await screen.rerender(<MetricTrendChart data={data} metricName="HRV" daysToShow={7} endDate="2026-01-14" />);
  expect(screen.queryByTestId('supplement-dot-2026-01-07')).toBeNull();
  expect(card.queryByText('trendChart.periodSupplements')).toBeNull();
});

it('formats durations in the summary, average line and compact axis', async () => {
  const data = [{ date: '2026-12-03', value: 70 }, { date: '2026-12-04', value: 76 }];
  const screen = await render(<MetricTrendChart data={data} metricName="Deep sleep" unit="min"
    valueFormatter={formatMetricDuration} endDate="2026-12-04" />);
  const frame = await screen.findByTestId('metric-chart-frame');
  expect(screen.getAllByText('1 h 13 min')).toHaveLength(2);
  expect(screen.getByText('h:min')).toBeTruthy();
  await fireEvent(frame, 'layout', { nativeEvent: { layout: { width: 320 } } });
  expect(screen.getByTestId('metric-chart-reference-line').props.accessibilityLabel).toBe('Mean: 1 h 13 min');
});

it('aligns a historical period by day on the same vertical scale', async () => {
  const data = [{ date: '2026-03-01', value: 10 }, { date: '2026-03-07', value: 20 }];
  const screen = await render(<MetricTrendChart data={data} endDate="2026-03-07" daysToShow={7} metricName="HRV" comparison={{
    data: [{ date: '2025-03-01', value: 30 }, { date: '2025-03-07', value: 80 }],
    periodEnd: '2025-03-07', metricName: 'March 2025', color: 'orange',
  }} />);
  const frame = await screen.findByTestId('metric-chart-frame');
  await fireEvent(frame, 'layout', { nativeEvent: { layout: { width: 260, height: 180, x: 0, y: 0 } } });
  expect(screen.getByTestId('comparison-line').props.d).toMatch(/^M .* L /);
  expect(screen.queryByTestId('comparison-y-axis')).toBeNull();
  expect(screen.getByText('80.0')).toBeTruthy();
  await fireEvent(screen.getByTestId('metric-chart-touch-area'), 'responderGrant', { nativeEvent: { locationX: 260 } });
  const tooltip = within(screen.getByTestId('metric-chart-tooltip'));
  expect(tooltip.getByText('7 mars 2026')).toBeTruthy();
  expect(tooltip.getByText('7 mars 2025: 80')).toBeTruthy();
});

it('compares mean and median independently in the comparison text color', async () => {
  const data = [80, 90, 175].map((value, i) => ({ date: `2026-03-0${i + 1}`, value }));
  const screen = await render(<MetricTrendChart data={data} metricName="Pulse" unit="bpm" endDate="2026-03-07" comparison={{
    data: [70, 100, 130].map((value, i) => ({ date: `2025-03-0${i + 1}`, value })),
    periodEnd: '2025-03-07', metricName: 'March 2025', ...lightMetricComparison,
  }} />);
  const compared = await screen.findAllByText('100 bpm');
  await fireEvent(screen.getByTestId('metric-chart-frame'), 'layout', { nativeEvent: { layout: { width: 320 } } });
  expect(screen.getByTestId('comparison-line').props.stroke.payload).toBe(0xff527da3);
  expect(compared).toHaveLength(2);
  for (const value of compared) expect(value).toHaveStyle({ color: '#527DA3' });
  expect(screen.getByText('70 bpm')).toHaveStyle({ color: '#527DA3' });
  const latestAndHighest = screen.getAllByText('130 bpm');
  expect(latestAndHighest).toHaveLength(2);
  for (const value of latestAndHighest) expect(value).toHaveStyle({ color: '#527DA3' });
  expect(screen.getAllByText(/^[↑↓→]/)).toHaveLength(2);
  expect(screen.getByText('↑ 15 bpm (+15,0%)')).toBeTruthy();
  expect(screen.getByText('↓ 10 bpm (-10,0%)')).toBeTruthy();
  expect(screen.queryByText(/vsPreviousPeriod|comparison.versus/)).toBeNull();
});

it('shows the active comparison in a removable pill in the line color', async () => {
  const onRemove = jest.fn();
  const screen = await render(<MetricTrendChart data={options[0].data} metricName="Pulse" comparison={{
    data: options[0].data, metricName: 'Steps', onRemove, ...lightMetricComparison,
  }} />);
  const pill = await screen.findByRole('button', { name: 'comparison.remove' });
  expect(pill).toHaveStyle({ backgroundColor: '#E4EDF5' });
  expect(within(pill).getByText('Steps')).toHaveStyle({ color: '#527DA3' });
  await fireEvent.press(pill);
  expect(onRemove).toHaveBeenCalledTimes(1);
});

it('limits source changes to the two selected periods without inferring changes across their boundaries', async () => {
  const data = ['2025', '2026'].flatMap(year => [
    { date: `${year}-11-25`, value: 50, sources: ['fitbit'] },
    { date: `${year}-11-29`, value: 60, sources: ['oura'] },
    { date: `${year}-12-01`, value: 65, sources: ['garmin'] },
    { date: `${year}-12-04`, value: 70, sources: ['apple'] },
  ]);
  const props = { data, metricName: 'Sleep', daysToShow: 7, endDate: '2026-12-07' };
  const screen = await render(<MetricTrendChart {...props} comparison={{
    data, metricName: 'December 2025', periodEnd: '2025-12-07', color: 'orange',
  }} />);
  expect(await screen.findByText('Garmin → Apple • 2026-12-04')).toBeTruthy();
  expect(screen.getByText('Garmin → Apple • 2025-12-04')).toBeTruthy();
  expect(screen.queryByText('trendChart.sourceChangedPrevious')).toBeNull();
  expect(screen.queryAllByText(/Fitbit → Oura|Oura → Garmin/)).toHaveLength(0);
  await screen.rerender(<MetricTrendChart {...props} />);
  expect(screen.getByText('Fitbit → Oura • 2026-11-29')).toBeTruthy();
});

it('uses a translucent pill with light blue text and a blue line in dark mode', async () => {
  const screen = await render(<MetricTrendChart data={options[0].data} metricName="Pulse" comparison={{
    data: options[0].data, metricName: 'Steps', onRemove: jest.fn(), ...darkMetricComparison,
  }} />);
  const pill = await screen.findByRole('button', { name: 'comparison.remove' });
  expect(pill).toHaveStyle({ backgroundColor: 'rgba(139, 175, 208, 0.14)' });
  expect(within(pill).getByText('Steps')).toHaveStyle({ color: '#8BAFD0' });
  await fireEvent(screen.getByTestId('metric-chart-frame'), 'layout', { nativeEvent: { layout: { width: 320 } } });
  expect(screen.getByTestId('comparison-line').props.stroke.payload).toBe(0xff7b9fc2);
});

it.each([
  ['sv', 100, 100, 'comparison.unchanged'],
  ['sv', 100.01, 100, 'comparison.unchanged'],
  ['sv', 0, 0, 'comparison.unchanged'],
  ['sv', 73, 60, '↑ 13 bpm (+21,7%)'],
  ['en', 73, 60, '↑ 13 bpm (+21.7%)'],
] as const)('formats the %s comparison of %s against %s', async (language, current, previous, expected) => {
  mockLanguage = language;
  const screen = await render(<MetricTrendChart metricName="Pulse" unit="bpm" endDate="2026-03-07"
    data={[{ date: '2026-03-07', value: current }]} comparison={{
      data: [{ date: '2025-03-07', value: previous }], periodEnd: '2025-03-07',
      metricName: '1 mars - 7 mars 2025', legendLabel: '2025', color: 'orange', onRemove: jest.fn(),
    }} />);
  expect(await screen.findAllByText(expected)).toHaveLength(2);
  expect(screen.getByText('2025')).toBeTruthy();
  expect(screen.getByText('1 mars - 7 mars 2025')).toBeTruthy();
});
