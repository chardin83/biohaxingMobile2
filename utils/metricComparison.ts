import type { MetricId } from '@/locales/metrics';

export const periodChoices = ['month', 'year1', 'year2', 'year3', 'custom'] as const;
type PeriodChoice = (typeof periodChoices)[number];
export type ComparisonChoice = { mode: 'none' } | { mode: 'metric'; id: MetricId } | { mode: PeriodChoice; start: string };

export function shiftDay(day: string, delta: number) {
  const date = new Date(day + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + delta);
  return date.toISOString().slice(0, 10);
}

export function comparisonRange(choice: ComparisonChoice, end: string, days: number) {
  if (choice.mode === 'none' || choice.mode === 'metric') return undefined;
  if (choice.mode === 'custom') return { from: choice.start, to: shiftDay(choice.start, days - 1) };
  const months = { month: 1, year1: 12, year2: 24, year3: 36 }[choice.mode];
  const anchor = new Date(end + 'T00:00:00Z');
  const day = anchor.getUTCDate();
  anchor.setUTCMonth(anchor.getUTCMonth() - months + 1, 0);
  anchor.setUTCDate(Math.min(day, anchor.getUTCDate()));
  const to = anchor.toISOString().slice(0, 10);
  return { from: shiftDay(to, 1 - days), to };
}

export function formatChartDate(day: string, language: string, includeYear = true) {
  const date = new Date(day + 'T00:00:00Z');
  const month = date.toLocaleDateString(language, { month: 'short', timeZone: 'UTC' }).replace(/\.$/, '');
  const label = `${date.getUTCDate()} ${month}`;
  return includeYear ? `${label} ${date.getUTCFullYear()}` : label;
}

export function formatComparisonRange(range: { from: string; to: string }, language: string) {
  const crossesYear = range.from.slice(0, 4) !== range.to.slice(0, 4);
  return `${formatChartDate(range.from, language, crossesYear)} - ${formatChartDate(range.to, language)}`;
}
