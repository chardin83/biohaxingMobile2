import type { SupplementTime } from '@/src/domain/SupplementTime';

export function buildSupplementPeriod(log: Record<string, SupplementTime[]>, start: string, end: string) {
  const supplements = new Map<string, { id: string; name: string; dates: Set<string> }>();
  const days = [];
  for (const [date, entries] of Object.entries(log)) {
    if (date < start || date > end || !entries.length) continue;
    days.push({ date, count: entries.length });
    for (const { id, name } of entries) {
      const key = id || name;
      const item = supplements.get(key) ?? { id: key, name, dates: new Set<string>() };
      item.dates.add(date);
      supplements.set(key, item);
    }
  }
  const items = [...supplements.values()].sort((a, b) => b.dates.size - a.dates.size || a.name.localeCompare(b.name));
  return { days, items };
}
