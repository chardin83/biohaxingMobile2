import type { SampleProvenance } from '@/src/context/storage/metrics/metricTypes';

import { metricSourceKey, metricSourceLabels, metricSourceRank } from './metricSourcePriority';
import { aggregateProvenance } from './sampleProvenance';
import type { SleepSummary, SourceId } from './types';

export type SleepState = 'asleep' | 'deep' | 'rem' | 'light' | 'awake' | 'inBed' | 'unknown';
export type SleepInterval = SampleProvenance & {
  startTime: string;
  endTime: string;
  state: SleepState;
  syncVersion?: number;
  appVersion?: string;
};
type TimedInterval = SleepInterval & { start: number; end: number };
const MINUTE = 60000;
const SESSION_GAP = 90 * MINUTE;

const sourceKey = metricSourceKey;
const localDay = (timestamp: number) => {
  const date = new Date(timestamp);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

function validIntervals(intervals: readonly SleepInterval[]): TimedInterval[] {
  return intervals
    .map(item => ({ ...item, start: Date.parse(item.startTime), end: Date.parse(item.endTime) }))
    .filter(item => Number.isFinite(item.start) && Number.isFinite(item.end) && item.end > item.start && item.state !== 'inBed' && item.state !== 'unknown')
    .sort((a, b) => a.start - b.start || a.end - b.end || sourceKey(a).localeCompare(sourceKey(b)));
}

export function getSleepEpisodes(intervals: readonly SleepInterval[]): TimedInterval[][] {
  const episodes: TimedInterval[][] = [];
  let end = -Infinity;
  for (const item of validIntervals(intervals)) {
    if (!episodes.length || item.start > end + SESSION_GAP) {
      episodes.push([]);
      end = item.end;
    }
    episodes[episodes.length - 1].push(item);
    end = Math.max(end, item.end);
  }
  return episodes;
}

// Compare numeric builds with builds, and dotted versions with dotted versions.
function parseAppVersion(value?: string) {
  if (!value || !/^\d+(?:\.\d+)*$/.test(value)) return undefined;
  const parts = value.split('.').map(Number);
  return parts.every(Number.isSafeInteger) ? parts : undefined;
}

function compareVersions(a: number[], b: number[]) {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const difference = (a[i] ?? 0) - (b[i] ?? 0);
    if (difference) return difference;
  }
  return 0;
}

function preferLatestApp(items: TimedInterval[]) {
  if (items.length < 2) return items;
  const versions = items.map(item => parseAppVersion(item.appVersion));
  let latest = versions[0];
  if (!latest) return items;
  for (const version of versions) {
    if (!version || (version.length === 1) !== (latest.length === 1)) return items;
    if (compareVersions(version, latest) > 0) latest = version;
  }
  const best = latest;
  return items.filter((_, i) => compareVersions(versions[i]!, best) === 0);
}

// A shared start or end makes it impossible to tell which samples belong
// together. Keep the original overlap resolver for the entire ambiguous block.
function completeOuraChain(block: TimedInterval[], end: number) {
  // Keep versioned samples available for comparison at each boundary.
  const versions = new Set(block.map(item => item.syncVersion));
  versions.delete(undefined);
  if (versions.size > 1 || preferLatestApp(block).length < block.length) return block;
  if (block.length < 4 || block.some(item => item.state === 'asleep')) return block;
  const byStart = new Map(block.map(item => [item.start, item]));
  const ends = new Set(block.map(item => item.end));
  if (byStart.size !== block.length || ends.size !== block.length) return block;

  const roots = block.filter(item => !ends.has(item.start));
  if (roots.length < 2) return block;
  const chains = roots.map(root => {
    const chain = [root];
    let next = byStart.get(root.end);
    while (next) {
      chain.push(next);
      next = byStart.get(next.end);
    }
    return chain;
  });
  // Require continuous parallel recordings, not isolated corrections.
  const latestStart = roots[roots.length - 1].start;
  if (chains.some(chain => chain.length < 2 || chain[chain.length - 1].end <= latestStart)) return block;
  const full = chains[0];
  return full[full.length - 1].end === end && full.some(item => item.state !== 'awake') ? full : block;
}

// Input is sorted by start. Never bridge gaps or discard a separate nap.
function selectOuraIntervals(items: TimedInterval[]) {
  const result: TimedInterval[] = [];
  let first = 0;
  let end = items[0].end;
  for (let i = 1; i < items.length; i++) {
    if (items[i].start > end) {
      result.push(...completeOuraChain(items.slice(first, i), end));
      first = i;
    }
    end = Math.max(end, items[i].end);
  }
  result.push(...completeOuraChain(items.slice(first), end));
  return result;
}

// Resolve versions locally within a single source. Unversioned samples still
// participate in the normal stage rules, including when metadata is partial.
function preferLatestVersion(active: TimedInterval[]) {
  let latest: number | undefined;
  for (const { syncVersion } of active) {
    if (syncVersion != null && (latest == null || syncVersion > latest)) latest = syncVersion;
  }
  const candidates = latest == null ? active : active.filter(item => item.syncVersion == null || item.syncVersion === latest);
  return preferLatestApp(candidates);
}

function resolveTimeline(items: TimedInterval[]) {
  const boundaries = [...new Set(items.flatMap(item => [item.start, item.end]))].sort((a, b) => a - b);
  const totals: Record<SleepState, number> = { asleep: 0, deep: 0, rem: 0, light: 0, awake: 0, inBed: 0, unknown: 0 };
  const used = new Set<TimedInterval>();
  const priority = (item: TimedInterval) => (item.state === 'awake' ? 0 : item.state === 'asleep' ? 2 : 1);
  for (let index = 0; index < boundaries.length - 1; index++) {
    const start = boundaries[index];
    const end = boundaries[index + 1];
    const active = items.filter(item => item.start <= start && item.end >= end);
    const winner = preferLatestVersion(active)
      .sort(
        (a, b) =>
          priority(a) - priority(b) ||
          a.end - a.start - (b.end - b.start) ||
          a.state.localeCompare(b.state) ||
          (a.sourceRecordId ?? '').localeCompare(b.sourceRecordId ?? '')
      )[0];
    if (winner) {
      totals[winner.state] += end - start;
      used.add(winner);
    }
  }
  return { totals, used: [...used] };
}

/** Resolve one source per overlapping episode; add genuinely separate sleeps per wake date. */
export function normalizeSleep(
  intervals: readonly SleepInterval[],
  source: SourceId,
  preferredSources: ReadonlyMap<string, readonly string[]> = new Map()
): SleepSummary[] {
  const days = new Map<string, { intervals: TimedInterval[]; totals: Record<SleepState, number>; start: number; end: number; detailed: boolean }>();
  for (const episode of getSleepEpisodes(intervals)) {
    const groups = new Map<string, TimedInterval[]>();
    for (const item of episode) groups.set(sourceKey(item), [...(groups.get(sourceKey(item)) ?? []), item]);
    const candidates = [...groups.entries()]
      .map(([key, items]) => {
        const isOura = source === 'healthkit' && metricSourceLabels(items[0]).includes('oura');
        const timeline = resolveTimeline(isOura ? selectOuraIntervals(items) : items);
        const { deep, rem, light, asleep } = timeline.totals;
        return { key, items, timeline, detailed: deep + rem + light, asleep: deep + rem + light + asleep };
      })
      .filter(candidate => candidate.asleep > 0);
    const episodeKey = String(episode[0].start);
    const preferred = preferredSources.get(episodeKey) ?? [];
    // dataOrigins is a contributor set, not a priority-ordered list.
    const rank = (key: string) => (preferred.length && !preferred.includes(key) ? 1 : 0);
    candidates.sort(
      (a, b) =>
        metricSourceRank('sleep_duration', a.items[0]) - metricSourceRank('sleep_duration', b.items[0]) ||
        rank(a.key) - rank(b.key) ||
        a.key.localeCompare(b.key)
    );
    const chosenEpisodes: typeof candidates = [];
    for (const candidate of candidates) {
      const start = Math.min(...candidate.items.map(item => item.start));
      const end = Math.max(...candidate.items.map(item => item.end));
      if (
        chosenEpisodes.every(chosen => end <= Math.min(...chosen.items.map(item => item.start)) || start >= Math.max(...chosen.items.map(item => item.end)))
      ) {
        chosenEpisodes.push(candidate);
      }
    }
    for (const chosen of chosenEpisodes) {
      const start = Math.min(...chosen.timeline.used.map(item => item.start));
      const end = Math.max(...chosen.timeline.used.map(item => item.end));
      const date = localDay(end);
      const day = days.get(date);
      if (!day) {
        days.set(date, { intervals: chosen.timeline.used, totals: chosen.timeline.totals, start, end, detailed: chosen.detailed > 0 });
      } else {
        day.intervals.push(...chosen.timeline.used);
        for (const state of Object.keys(day.totals) as SleepState[]) day.totals[state] += chosen.timeline.totals[state];
        day.start = Math.min(day.start, start);
        day.end = Math.max(day.end, end);
        day.detailed ||= chosen.detailed > 0;
      }
    }
  }
  return [...days.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, day]) => ({
      source,
      date,
      ...aggregateProvenance(day.intervals),
      normalizationVersion: 'sleep-v1',
      startTime: new Date(day.start).toISOString(),
      endTime: new Date(day.end).toISOString(),
      durationMinutes: (day.totals.asleep + day.totals.deep + day.totals.rem + day.totals.light) / MINUTE,
      stages: day.detailed
        ? {
            deepMinutes: day.totals.deep / MINUTE,
            remMinutes: day.totals.rem / MINUTE,
            lightMinutes: day.totals.light / MINUTE,
            awakeMinutes: day.totals.awake / MINUTE,
          }
        : undefined,
    }));
}
