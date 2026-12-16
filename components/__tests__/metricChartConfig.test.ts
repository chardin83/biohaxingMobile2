import { renderHook } from '@testing-library/react-native';

import { useMetricConfig } from '@/components/metrics/metricChartConfig';
import type { MetricEntry } from '@/src/context/storage/metrics/metricTypes';

let mockEntries: MetricEntry[] = [];
const mockHistory = jest.fn((id: string) => mockEntries.filter(entry => entry.metricId === id));
jest.mock('@/src/context/StorageContext', () => ({ useStorage: () => ({ getMetricHistory: mockHistory }) }));
jest.mock('expo-router/react-navigation', () => ({ useTheme: () => ({ colors: { chart: { hrv: 'green' } } }) }));
jest.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

beforeEach(() => mockHistory.mockClear());

it.each(['hrv_rmssd', 'hrv_sdnn'] as const)('uses the explicit %s chart selector without querying a nonexistent metric', async metricId => {
  mockEntries = [{ metricId, value: 45, unit: 'ms', recordedAt: new Date().toISOString() }];
  const { result } = await renderHook(() => useMetricConfig({ metricId }));
  expect(result.current?.metricName).toBe(`metrics:${metricId}.name`);
  expect(result.current?.data).toEqual([expect.objectContaining({ value: 45 })]);
  expect(result.current?.showPeriodAverage).toBe(true);
  expect(result.current?.unit).toBe('ms');
  expect(mockHistory).not.toHaveBeenCalledWith('hrv');
});

it('configures automatic GI history with a period average line', async () => {
  mockEntries = [{ metricId: 'glycemic_index', value: 52, unit: 'index', recordedAt: new Date().toISOString() }];
  const { result } = await renderHook(() => useMetricConfig({ metricId: 'glycemic_index' }));
  expect(result.current).toMatchObject({ unit: 'GI', showPeriodAverage: true, data: [expect.objectContaining({ value: 52 })] });
});

it.each([
  ['deep_sleep', 'min'],
  ['vo2_max', 'ml/kg/min'],
  ['systolic_bp', 'mmHg'],
  ['sleep_quality', '/10'],
  ['steps', 'metrics:units.steps'],
] as const)('provides a display unit for %s', async (metricId, unit) => {
  const { result } = await renderHook(() => useMetricConfig({ metricId }));
  expect(result.current?.unit).toBe(unit);
});
