export type Granularity = 'day' | 'week' | 'month';

export type HeartRateZone = 'RESTING' | 'ACTIVE';

export type GoalMetric = 'steps' | 'sleepHours' | 'waterMl' | 'heartRateResting' | 'heartRateActive';

export type GoalDirection = 'gte' | 'lte';

export interface HealthGoals {
  steps: number;
  sleepHours: number;
  waterMl: number;
  heartRateResting: number;
  heartRateActive: number;
}

export interface GoalStatus {
  metric: GoalMetric;
  label: string;
  current: number | null;
  goal: number;
  direction: GoalDirection;
  unit: string;
  achieved: boolean | null;
  progress: number | null;
}

export type AchievementLevel = 'none' | 'low' | 'medium' | 'high' | 'full';

export interface DailyAchievement {
  timestamp: string;
  achievedCount: number;
  totalMetrics: number;
  level: AchievementLevel;
  details: Record<GoalMetric, boolean | null>;
}

export interface HealthMetricPoint {
  timestamp: string;
  steps: number | null;
  sleepHours: number | null;
  waterMl: number | null;
  heartRateResting: number | null;
  heartRateActive: number | null;
}

export interface SeriesPoint {
  name: string;
  timestamp: string;
  value: number | null;
}

export interface MetricSeries {
  metric: 'steps' | 'sleepHours' | 'waterMl' | 'heartRateResting' | 'heartRateActive';
  zone?: HeartRateZone;
  unit: string;
  data: SeriesPoint[];
}

export interface Summary {
  steps: {
    current: number;
    previous: number;
    unit: string;
  };
  sleepHours: {
    current: number;
    previous: number;
    unit: string;
  };
  waterMl: {
    current: number;
    previous: number;
    unit: string;
  };
  heartRateResting: {
    current: number;
    previous: number;
    unit: string;
  };
  heartRateActive: {
    current: number;
    previous: number;
    unit: string;
  };
}

export interface HealthMetricsResponse {
  series: MetricSeries[];
  summary: Summary;
  granularity: Granularity;
  from: string;
  to: string;
}

export interface BrushRange {
  from: string;
  to: string;
}

export interface SeedPoint {
  timestamp: string;
  steps: number | null;
  sleepHours: number | null;
  waterMl: number | null;
  heartRateResting: number | null;
  heartRateActive: number | null;
}
