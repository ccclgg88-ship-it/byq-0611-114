import { Router, type Request, type Response } from 'express';
import { healthSeedData } from '../data/healthSeed.js';
import type { Granularity } from '../../src/types/health';
import {
  getDateRangeForGranularity,
  filterByDateRange,
  aggregateByGranularity,
  buildSeries,
  buildSummary,
} from '../../src/lib/healthUtils.js';

const router = Router();

router.get('/metrics', (req: Request, res: Response): void => {
  const granularity = (req.query.granularity as Granularity) || 'day';
  const fromQuery = (req.query.from as string) || undefined;
  const toQuery = (req.query.to as string) || undefined;

  if (!['day', 'week', 'month'].includes(granularity)) {
    res.status(400).json({ success: false, error: 'Invalid granularity' });
    return;
  }

  const defaultRange = getDateRangeForGranularity(granularity);
  const from = fromQuery || defaultRange.from;
  const to = toQuery || defaultRange.to;

  const currentRaw = filterByDateRange(healthSeedData, from, to);
  const previousRaw = filterByDateRange(healthSeedData, defaultRange.previousFrom, defaultRange.previousTo);

  const currentAggregated = aggregateByGranularity(currentRaw, granularity);
  const previousAggregated = aggregateByGranularity(previousRaw, granularity);

  res.status(200).json({
    success: true,
    data: {
      series: buildSeries(currentAggregated),
      summary: buildSummary(currentRaw, previousRaw),
      granularity,
      from,
      to,
    },
  });
});

router.get('/raw', (_req: Request, res: Response): void => {
  res.status(200).json({
    success: true,
    data: healthSeedData,
  });
});

export default router;
