import type { MetricTrendPoint } from '@/components/metrics/MetricTrendChart';

export type AnalysisPoint = { date: string; value: number; sources: readonly string[] };

export function metricPeriodPoints(data: readonly MetricTrendPoint[], days: number, end: string) {
  const daysAgo = (offset: number) => new Date(Date.parse(end) - offset * 86400000).toISOString().slice(0, 10);
  const from = daysAgo(days - 1);
  const previousFrom = daysAgo(2 * days - 1);
  const points = data
    .filter(point => Number.isFinite(point.value) && point.date >= previousFrom && point.date <= end)
    .map(({ date, value, sources }) => ({ date, value, sources: sources?.length ? sources : ['unknown'] }))
    .sort((a, b) => a.date.localeCompare(b.date));
  return { points, from, previousFrom, previousEnd: daysAgo(days) };
}

// A generic import channel does not identify a change of measurement source.
const unspecifiedSources = new Set(['unknown', 'none', 'healthkit', 'healthconnect']);

export function observedSourceChanges(points: AnalysisPoint[]) {
  const changes = [];
  let last: AnalysisPoint | undefined;
  for (const point of points) {
    if (point.sources.length !== 1 || unspecifiedSources.has(point.sources[0])) continue;
    if (last && last.sources[0] !== point.sources[0]) {
      changes.push({ from: last.sources[0], lastObserved: last.date, to: point.sources[0], firstObserved: point.date });
    }
    last = point;
  }
  return changes;
}
