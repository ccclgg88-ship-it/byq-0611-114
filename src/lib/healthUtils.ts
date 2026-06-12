import type { Granularity, MetricSeries, SeriesPoint, BrushRange, Summary, SeedPoint } from '@/types/health';

export function calcCompareRatio(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return ((current - previous) / previous) * 100;
}

export function formatCompareRatio(ratio: number | null): string {
  if (ratio === null) return '—';
  const sign = ratio > 0 ? '+' : '';
  return `${sign}${ratio.toFixed(1)}%`;
}

export function sumNonNull(values: (number | null)[]): number {
  return values.reduce<number>((acc, v) => (v !== null ? acc + v : acc), 0);
}

export function avgNonNull(values: (number | null)[]): number {
  const nonNull = values.filter((v): v is number => v !== null);
  if (nonNull.length === 0) return 0;
  return nonNull.reduce((a, b) => a + b, 0) / nonNull.length;
}

export function getDateRangeForGranularity(granularity: Granularity): { from: string; to: string; previousFrom: string; previousTo: string } {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const to = new Date(today);

  let from = new Date(today);
  let previousFrom = new Date(today);
  let previousTo = new Date(today);

  if (granularity === 'day') {
    from.setDate(from.getDate() - 30);
    previousTo.setDate(previousTo.getDate() - 31);
    previousFrom.setDate(previousFrom.getDate() - 61);
  } else if (granularity === 'week') {
    from.setDate(from.getDate() - 7 * 12);
    previousTo.setDate(previousTo.getDate() - 7 * 12 - 1);
    previousFrom.setDate(previousFrom.getDate() - 7 * 24 - 1);
  } else {
    from.setMonth(from.getMonth() - 11);
    from.setDate(1);
    previousTo = new Date(from);
    previousTo.setDate(previousTo.getDate() - 1);
    previousFrom = new Date(previousTo);
    previousFrom.setMonth(previousFrom.getMonth() - 11);
    previousFrom.setDate(1);
  }

  return {
    from: from.toISOString().split('T')[0],
    to: to.toISOString().split('T')[0],
    previousFrom: previousFrom.toISOString().split('T')[0],
    previousTo: previousTo.toISOString().split('T')[0],
  };
}

export function filterByDateRange(points: SeedPoint[], from: string, to: string): SeedPoint[] {
  return points.filter((p) => p.timestamp >= from && p.timestamp <= to);
}

export function aggregateByGranularity(points: SeedPoint[], granularity: Granularity): SeedPoint[] {
  if (points.length === 0) return [];

  if (granularity === 'day') return [...points];

  const groups = new Map<string, SeedPoint[]>();

  for (const p of points) {
    const d = new Date(p.timestamp);
    let key: string;
    if (granularity === 'week') {
      const weekStart = new Date(d);
      const day = d.getDay();
      weekStart.setDate(d.getDate() - day + (day === 0 ? -6 : 1));
      weekStart.setHours(0, 0, 0, 0);
      key = weekStart.toISOString().split('T')[0];
    } else {
      key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
    }
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(p);
  }

  const result: SeedPoint[] = [];
  for (const [timestamp, group] of groups.entries()) {
    result.push({
      timestamp,
      steps: sumNonNull(group.map((g) => g.steps)),
      sleepHours: parseFloat(avgNonNull(group.map((g) => g.sleepHours)).toFixed(1)),
      waterMl: Math.round(avgNonNull(group.map((g) => g.waterMl))),
      heartRateResting: Math.round(avgNonNull(group.map((g) => g.heartRateResting))),
      heartRateActive: Math.round(avgNonNull(group.map((g) => g.heartRateActive))),
    });
  }

  result.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  return result;
}

export function buildSeries(aggregated: SeedPoint[]): MetricSeries[] {
  const makeData = (key: keyof SeedPoint): SeriesPoint[] =>
    aggregated.map((p) => ({
      name: p.timestamp,
      timestamp: p.timestamp,
      value: p[key] as number | null,
    }));

  return [
    { metric: 'steps', unit: '步', data: makeData('steps') },
    { metric: 'sleepHours', unit: '小时', data: makeData('sleepHours') },
    { metric: 'waterMl', unit: 'ml', data: makeData('waterMl') },
    { metric: 'heartRateResting', zone: 'RESTING', unit: 'bpm', data: makeData('heartRateResting') },
    { metric: 'heartRateActive', zone: 'ACTIVE', unit: 'bpm', data: makeData('heartRateActive') },
  ];
}

export function buildSummary(currentPoints: SeedPoint[], previousPoints: SeedPoint[]): Summary {
  return {
    steps: {
      current: sumNonNull(currentPoints.map((p) => p.steps)),
      previous: sumNonNull(previousPoints.map((p) => p.steps)),
      unit: '步',
    },
    sleepHours: {
      current: parseFloat(avgNonNull(currentPoints.map((p) => p.sleepHours)).toFixed(1)),
      previous: parseFloat(avgNonNull(previousPoints.map((p) => p.sleepHours)).toFixed(1)),
      unit: '小时',
    },
    waterMl: {
      current: Math.round(avgNonNull(currentPoints.map((p) => p.waterMl))),
      previous: Math.round(avgNonNull(previousPoints.map((p) => p.waterMl))),
      unit: 'ml',
    },
    heartRateResting: {
      current: Math.round(avgNonNull(currentPoints.map((p) => p.heartRateResting))),
      previous: Math.round(avgNonNull(previousPoints.map((p) => p.heartRateResting))),
      unit: 'bpm',
    },
    heartRateActive: {
      current: Math.round(avgNonNull(currentPoints.map((p) => p.heartRateActive))),
      previous: Math.round(avgNonNull(previousPoints.map((p) => p.heartRateActive))),
      unit: 'bpm',
    },
  };
}

export function filterSeriesByBrushRange(series: MetricSeries[], range: BrushRange | null): MetricSeries[] {
  if (!range) return series;
  return series.map((s) => ({
    ...s,
    data: s.data.filter((p) => p.timestamp >= range.from && p.timestamp <= range.to),
  }));
}

export function filterSummaryByBrushRange(
  allPoints: SeedPoint[],
  range: BrushRange | null,
  granularity: Granularity,
): { currentPoints: SeedPoint[]; previousPoints: SeedPoint[] } {
  if (!range) {
    const { from, to, previousFrom, previousTo } = getDateRangeForGranularity(granularity);
    return {
      currentPoints: filterByDateRange(allPoints, from, to),
      previousPoints: filterByDateRange(allPoints, previousFrom, previousTo),
    };
  }
  const rangeDays =
    (new Date(range.to).getTime() - new Date(range.from).getTime()) / (1000 * 60 * 60 * 24) + 1;
  const previousTo = new Date(range.from);
  previousTo.setDate(previousTo.getDate() - 1);
  const previousFrom = new Date(previousTo);
  previousFrom.setDate(previousFrom.getDate() - (rangeDays - 1));

  return {
    currentPoints: filterByDateRange(allPoints, range.from, range.to),
    previousPoints: filterByDateRange(
      allPoints,
      previousFrom.toISOString().split('T')[0],
      previousTo.toISOString().split('T')[0],
    ),
  };
}

export function validateBrushRange(
  range: { from: string; to: string },
  granularity: Granularity,
  allTimestamps: string[],
): { from: string; to: string } | null {
  if (allTimestamps.length === 0) return null;

  const sorted = [...allTimestamps].sort();
  const fromIdx = sorted.indexOf(range.from);
  const toIdx = sorted.indexOf(range.to);

  if (fromIdx === -1 || toIdx === -1 || fromIdx > toIdx) return null;

  const length = toIdx - fromIdx + 1;
  const totalPoints = sorted.length;
  const minLength = 1;
  const maxLength = Math.ceil(totalPoints * 0.8);

  if (length < minLength || length > maxLength) return null;

  return { from: range.from, to: range.to };
}
