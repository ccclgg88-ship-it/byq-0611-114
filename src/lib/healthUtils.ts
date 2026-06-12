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

function localDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getWeekMonday(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00`);
  const day = d.getDay();
  const monday = new Date(d);
  monday.setDate(d.getDate() - day + (day === 0 ? -6 : 1));
  monday.setHours(0, 0, 0, 0);
  return localDateStr(monday);
}

export function getMonthFirst(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00`);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
}

export function generateExpectedTimestamps(from: string, to: string, granularity: Granularity): string[] {
  const result: string[] = [];
  const startDate = new Date(`${from}T00:00:00`);
  const endDate = new Date(`${to}T00:00:00`);
  startDate.setHours(0, 0, 0, 0);
  endDate.setHours(0, 0, 0, 0);

  if (granularity === 'day') {
    const cur = new Date(startDate);
    while (cur <= endDate) {
      result.push(localDateStr(cur));
      cur.setDate(cur.getDate() + 1);
    }
  } else if (granularity === 'week') {
    const cur = new Date(startDate);
    while (cur <= endDate) {
      result.push(getWeekMonday(localDateStr(cur)));
      cur.setDate(cur.getDate() + 7);
    }
  } else {
    const cur = new Date(startDate);
    cur.setDate(1);
    while (cur <= endDate) {
      result.push(getMonthFirst(localDateStr(cur)));
      cur.setMonth(cur.getMonth() + 1);
    }
  }

  const unique = Array.from(new Set(result));
  unique.sort();
  return unique;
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
    const day = to.getDay();
    const weekStart = new Date(to);
    weekStart.setDate(to.getDate() - day + (day === 0 ? -6 : 1));
    weekStart.setHours(0, 0, 0, 0);
    from = new Date(weekStart);
    from.setDate(from.getDate() - 7 * 11);

    previousTo = new Date(from);
    previousTo.setDate(previousTo.getDate() - 1);
    previousFrom = new Date(previousTo);
    previousFrom.setDate(previousFrom.getDate() - 7 * 12 + 1);
  } else {
    from = new Date(today.getFullYear(), today.getMonth() - 11, 1);
    previousTo = new Date(today.getFullYear(), today.getMonth() - 11, 0);
    previousFrom = new Date(previousTo.getFullYear(), previousTo.getMonth() - 11, 1);
  }

  return {
    from: localDateStr(from),
    to: localDateStr(to),
    previousFrom: localDateStr(previousFrom),
    previousTo: localDateStr(previousTo),
  };
}

export function filterByDateRange(points: SeedPoint[], from: string, to: string): SeedPoint[] {
  return points.filter((p) => p.timestamp >= from && p.timestamp <= to);
}

function emptySeedPoint(timestamp: string): SeedPoint {
  return {
    timestamp,
    steps: null,
    sleepHours: null,
    waterMl: null,
    heartRateResting: null,
    heartRateActive: null,
  };
}

export function aggregateByGranularity(points: SeedPoint[], granularity: Granularity): SeedPoint[] {
  if (points.length === 0) return [];

  if (granularity === 'day') return [...points];

  const groups = new Map<string, SeedPoint[]>();

  for (const p of points) {
    const d = new Date(p.timestamp);
    let key: string;
    if (granularity === 'week') {
      key = getWeekMonday(p.timestamp);
    } else {
      key = getMonthFirst(p.timestamp);
    }
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(p);
  }

  const result: SeedPoint[] = [];
  for (const [timestamp, group] of groups.entries()) {
    const hasSteps = group.some((g) => g.steps !== null);
    const hasSleep = group.some((g) => g.sleepHours !== null);
    const hasWater = group.some((g) => g.waterMl !== null);
    const hasResting = group.some((g) => g.heartRateResting !== null);
    const hasActive = group.some((g) => g.heartRateActive !== null);

    result.push({
      timestamp,
      steps: hasSteps ? sumNonNull(group.map((g) => g.steps)) : null,
      sleepHours: hasSleep ? parseFloat(avgNonNull(group.map((g) => g.sleepHours)).toFixed(1)) : null,
      waterMl: hasWater ? Math.round(avgNonNull(group.map((g) => g.waterMl))) : null,
      heartRateResting: hasResting ? Math.round(avgNonNull(group.map((g) => g.heartRateResting))) : null,
      heartRateActive: hasActive ? Math.round(avgNonNull(group.map((g) => g.heartRateActive))) : null,
    });
  }

  result.sort((a, b) => a.timestamp.localeCompare(b.timestamp));

  if (points.length > 0 && result.length > 0) {
    const sorted = [...points].sort((a, b) => a.timestamp.localeCompare(b.timestamp));
    const expected = generateExpectedTimestamps(sorted[0].timestamp, sorted[sorted.length - 1].timestamp, granularity);
    const resultMap = new Map(result.map((r) => [r.timestamp, r]));
    const padded: SeedPoint[] = [];
    for (const ts of expected) {
      padded.push(resultMap.get(ts) || emptySeedPoint(ts));
    }
    return padded;
  }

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
