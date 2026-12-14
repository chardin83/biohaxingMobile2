import { act, render, waitFor } from '@testing-library/react-native';

import type { MetricEntry } from '@/src/context/storage/metrics/metricTypes';

import { MetricValuesTableSection } from '../sections/metrics/MetricValuesTableSection';

jest.mock('@gorhom/bottom-sheet', () => ({ BottomSheetFlatList: (props: any) => {
  const { FlatList, View } = require('react-native');
  return <View testID="metric-list" data={props.data} onEndReached={props.onEndReached}><FlatList {...props} /></View>;
} }));
jest.mock('expo-router/react-navigation', () => ({ useTheme: () => ({ colors: {} }) }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock('../ui/AppButton', () => () => null);
jest.mock('../ui/SwipeableRow', () => ({
  SwipeableRow: ({ children, onEdit, onDelete }: any) => {
    const mockReact = require('react');
    const { View } = require('react-native');
    return mockReact.createElement(View, { testID: 'metric-row', onEdit, onDelete }, children);
  },
}));

it('renders a bounded number of rows for a full week of five-minute HRV samples', async () => {
  const entries: MetricEntry[] = Array.from({ length: 2016 }, (_, index) => ({
    metricId: 'hrv_rmssd',
    recordedAt: new Date(index * 300000).toISOString(),
    value: 40,
    unit: 'ms',
  }));
  const { getAllByTestId } = await render(
    <MetricValuesTableSection
      virtualized
      entries={entries}
      colors={{}}
      emptyText="Empty"
      onAddPress={jest.fn()}
      registeredValuesTitle="Values"
      dateLabel="Date"
      valueLabel="Value"
      notesLabel="Notes"
    />
  );
  expect(getAllByTestId('metric-row').length).toBeGreaterThan(0);
  expect(getAllByTestId('metric-row').length).toBeLessThan(50);
});

it('shows the footer spinner while more rows are pending and removes it after the final batch', async () => {
  const entries: MetricEntry[] = Array.from({ length: 130 }, (_, index) => ({
    metricId: 'hrv_rmssd',
    recordedAt: new Date(index * 300000).toISOString(),
    value: 40,
    unit: 'ms',
  }));
  const { getByTestId, getByRole, queryByRole } = await render(
    <MetricValuesTableSection
      virtualized
      entries={entries}
      colors={{}}
      emptyText="Empty"
      onAddPress={jest.fn()}
      registeredValuesTitle="Values"
      dateLabel="Date"
      valueLabel="Value"
      notesLabel="Notes"
    />
  );
  expect(getByTestId('metric-list').props.data).toHaveLength(60);
  expect(getByRole('progressbar')).toBeTruthy();
  await act(() => getByTestId('metric-list').props.onEndReached());
  expect(getByRole('progressbar')).toBeTruthy();
  await waitFor(() => expect(getByTestId('metric-list').props.data).toHaveLength(120));
  await act(() => getByTestId('metric-list').props.onEndReached());
  await waitFor(() => expect(getByTestId('metric-list').props.data).toHaveLength(130));
  expect(queryByRole('progressbar')).toBeNull();
});

const tableProps = {
  colors: {},
  emptyText: 'Empty',
  onAddPress: jest.fn(),
  registeredValuesTitle: 'Values',
  dateLabel: 'Date',
  valueLabel: 'Value',
  notesLabel: 'Notes',
};

it.each([false, true])('shows local time for multiple measurements on one day (virtualized: %s)', async virtualized => {
  const entries: MetricEntry[] = [
    { metricId: 'hrv_rmssd', recordedAt: new Date(2026, 9, 5, 8, 0).toISOString(), value: 40, unit: 'ms' },
    { metricId: 'hrv_rmssd', recordedAt: new Date(2026, 9, 5, 8, 5).toISOString(), value: 45, unit: 'ms' },
  ];
  const { getByText } = await render(<MetricValuesTableSection {...tableProps} virtualized={virtualized} entries={entries} />);
  expect(getByText('common:general.time')).toBeTruthy();
  expect(getByText('08:00')).toBeTruthy();
  expect(getByText('08:05')).toBeTruthy();
});

it('omits the time column when every day has only one measurement', async () => {
  const entries: MetricEntry[] = [
    { metricId: 'hrv_rmssd', recordedAt: new Date(2026, 9, 5, 8, 0).toISOString(), value: 40, unit: 'ms' },
    { metricId: 'hrv_rmssd', recordedAt: new Date(2026, 9, 6, 8, 5).toISOString(), value: 45, unit: 'ms' },
  ];
  const { queryByText } = await render(<MetricValuesTableSection {...tableProps} entries={entries} />);
  expect(queryByText('common:general.time')).toBeNull();
  expect(queryByText('08:00')).toBeNull();
});

it('locks imported Health rows for editing while keeping delete available', async () => {
  const entries: MetricEntry[] = [
    { metricId: 'hrv_rmssd', recordedAt: '2026-10-26T08:00:00Z', value: 42, unit: 'ms', origin: 'healthkit' },
    { metricId: 'hrv_rmssd', recordedAt: '2026-10-26T09:00:00Z', value: 45, unit: 'ms', origin: 'manual' },
  ];
  const screen = await render(<MetricValuesTableSection {...tableProps} entries={entries} onEditEntry={jest.fn()} onDeleteEntry={jest.fn()} />);
  const rows = screen.getAllByTestId('metric-row');
  expect(rows[0].props.onEdit).toBeUndefined();
  expect(rows[0].props.onDelete).toEqual(expect.any(Function));
  expect(rows[1].props.onEdit).toEqual(expect.any(Function));
});
