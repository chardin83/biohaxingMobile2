import { comparisonRange, formatComparisonRange } from '../metricComparison';

it.each([
  ['month', '2026-03-31', '2026-02-28'],
  ['year1', '2024-02-29', '2023-02-28'],
  ['year2', '2026-02-28', '2024-02-28'],
  ['year3', '2026-01-01', '2023-01-01'],
] as const)('uses the closest calendar end for %s and keeps all 90 days', (mode, end, expected) => {
  const range = comparisonRange({ mode, start: '' }, end, 90)!;
  expect(range.to).toBe(expected);
  expect(Date.parse(range.to) - Date.parse(range.from)).toBe(89 * 86400000);
});

it('keeps the custom start when changing the window across daylight saving time', () => {
  const choice = { mode: 'custom', start: '2026-03-28' } as const;
  expect(comparisonRange(choice, '2026-07-01', 7)?.to).toBe('2026-04-03');
  expect(comparisonRange(choice, '2026-07-01', 30)?.to).toBe('2026-04-26');
});

it('formats compact periods and shows both years across New Year', () => {
  const period = { from: '2025-11-20', to: '2025-12-19' };
  expect(formatComparisonRange(period, 'sv')).toBe('20 nov - 19 dec 2025');
  expect(formatComparisonRange(period, 'en')).toBe('20 Nov - 19 Dec 2025');
  expect(formatComparisonRange({ from: '2025-12-19', to: '2026-01-03' }, 'sv')).toBe('19 dec 2025 - 3 jan 2026');
});
