import type { GoalMetric, GoalDirection, HealthGoals, GoalStatus, Summary, SeedPoint, Granularity } from '@/types/health';
import { avgNonNull, sumNonNull } from '@/lib/healthUtils';

export const DEFAULT_GOALS: HealthGoals = {
  steps: 8000,
  sleepHours: 7.5,
  waterMl: 2000,
  heartRateResting: 70,
  heartRateActive: 120,
};

export const GOAL_META: Record<GoalMetric, { label: string; unit: string; direction: GoalDirection }> = {
  steps: { label: '步数', unit: '步', direction: 'gte' },
  sleepHours: { label: '睡眠时长', unit: '小时', direction: 'gte' },
  waterMl: { label: '饮水量', unit: 'ml', direction: 'gte' },
  heartRateResting: { label: '静息心率', unit: 'bpm', direction: 'lte' },
  heartRateActive: { label: '运动心率', unit: 'bpm', direction: 'gte' },
};

export function validateGoals(goals: Partial<HealthGoals>): goals is HealthGoals {
  const keys: GoalMetric[] = ['steps', 'sleepHours', 'waterMl', 'heartRateResting', 'heartRateActive'];
  return keys.every((k) => {
    const v = goals[k];
    return typeof v === 'number' && isFinite(v) && v > 0;
  });
}

export function isGoalAchieved(current: number, goal: number, direction: GoalDirection): boolean {
  if (direction === 'gte') return current >= goal;
  return current <= goal;
}

export function calcGoalProgress(current: number, goal: number, direction: GoalDirection): number {
  if (goal <= 0) return 0;
  let ratio: number;
  if (direction === 'gte') {
    ratio = current / goal;
  } else {
    ratio = current === 0 ? 1 : goal / current;
  }
  return Math.min(Math.max(ratio, 0), 1);
}

export function computeDailyCurrent(points: SeedPoint[], metric: GoalMetric, _granularity: Granularity): number | null {
  if (points.length === 0) return null;
  const values = points.map((p) => p[metric]);
  const hasNonNull = values.some((v) => v !== null);
  if (!hasNonNull) return null;

  if (metric === 'steps') {
    const total = sumNonNull(values);
    const avg = total / points.length;
    return Math.round(avg);
  }

  const avg = avgNonNull(values);
  if (metric === 'sleepHours') return parseFloat(avg.toFixed(1));
  return Math.round(avg);
}

export function buildGoalStatus(
  current: number | null,
  metric: GoalMetric,
  goals: HealthGoals,
): GoalStatus {
  const meta = GOAL_META[metric];
  const goal = goals[metric];

  if (current === null) {
    return {
      metric,
      label: meta.label,
      current: null,
      goal,
      direction: meta.direction,
      unit: meta.unit,
      achieved: null,
      progress: null,
    };
  }

  return {
    metric,
    label: meta.label,
    current,
    goal,
    direction: meta.direction,
    unit: meta.unit,
    achieved: isGoalAchieved(current, goal, meta.direction),
    progress: calcGoalProgress(current, goal, meta.direction),
  };
}

export function buildAllGoalStatuses(
  summary: Summary,
  goals: HealthGoals,
): GoalStatus[] {
  const metrics: GoalMetric[] = ['steps', 'sleepHours', 'waterMl', 'heartRateResting', 'heartRateActive'];
  return metrics.map((m) => {
    const s = summary[m];
    return buildGoalStatus(s.current > 0 || s.current === 0 ? s.current : null, m, goals);
  });
}

export function formatGoalProgress(p: number | null): string {
  if (p === null) return '—';
  return `${Math.round(p * 100)}%`;
}
