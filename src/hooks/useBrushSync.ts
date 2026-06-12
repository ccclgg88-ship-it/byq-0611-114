import { useState, useCallback, useMemo } from 'react';
import type { BrushRange, Granularity, MetricSeries, SeedPoint } from '@/types/health';
import {
  filterSeriesByBrushRange,
  filterSummaryByBrushRange,
  validateBrushRange,
} from '@/lib/healthUtils';

export interface UseBrushSyncReturn {
  brushRange: BrushRange | null;
  setBrushRange: (range: BrushRange | null) => void;
  resetBrush: () => void;
  filteredSeries: MetricSeries[];
  getFilteredSummary: () => {
    currentPoints: SeedPoint[];
    previousPoints: SeedPoint[];
  };
  validateAndSetBrushRange: (range: { from: string; to: string }) => boolean;
}

export function useBrushSync(
  originalSeries: MetricSeries[],
  allSeedPoints: SeedPoint[],
  granularity: Granularity,
): UseBrushSyncReturn {
  const [brushRange, setBrushRangeState] = useState<BrushRange | null>(null);

  const allTimestamps = useMemo(() => {
    if (originalSeries.length === 0) return [];
    return originalSeries[0].data.map((p) => p.timestamp).sort();
  }, [originalSeries]);

  const resetBrush = useCallback((): void => {
    setBrushRangeState(null);
  }, []);

  const validateAndSetBrushRange = useCallback(
    (range: { from: string; to: string }): boolean => {
      const valid = validateBrushRange(range, granularity, allTimestamps);
      if (valid) {
        setBrushRangeState(valid);
        return true;
      }
      return false;
    },
    [granularity, allTimestamps],
  );

  const setBrushRange = useCallback((range: BrushRange | null): void => {
    setBrushRangeState(range);
  }, []);

  const filteredSeries = useMemo(
    () => filterSeriesByBrushRange(originalSeries, brushRange),
    [originalSeries, brushRange],
  );

  const getFilteredSummary = useCallback((): {
    currentPoints: SeedPoint[];
    previousPoints: SeedPoint[];
  } => {
    return filterSummaryByBrushRange(allSeedPoints, brushRange, granularity);
  }, [allSeedPoints, brushRange, granularity]);

  return {
    brushRange,
    setBrushRange,
    resetBrush,
    filteredSeries,
    getFilteredSummary,
    validateAndSetBrushRange,
  };
}
