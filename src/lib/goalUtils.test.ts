import { describe, it, expect } from 'vitest';
import {
  DEFAULT_GOALS,
  GOAL_META,
  validateGoals,
  isGoalAchieved,
  calcGoalProgress,
  buildGoalStatus,
  buildAllGoalStatuses,
  formatGoalProgress,
  computeDailyCurrent,
  calcAchievementLevel,
  computeDailyAchievement,
  computeAllDailyAchievements,
  calcAchievementStats,
  ACHIEVEMENT_LEVEL_COLORS,
  ACHIEVEMENT_LEVEL_LABELS,
} from '@/lib/goalUtils';
import type { HealthGoals, GoalMetric, GoalDirection, SeedPoint, Summary, Granularity } from '@/types/health';

describe('DEFAULT_GOALS 默认值', () => {
  it('包含所有 5 项指标默认值', () => {
    expect(DEFAULT_GOALS.steps).toBe(8000);
    expect(DEFAULT_GOALS.sleepHours).toBe(7.5);
    expect(DEFAULT_GOALS.waterMl).toBe(2000);
    expect(DEFAULT_GOALS.heartRateResting).toBe(70);
    expect(DEFAULT_GOALS.heartRateActive).toBe(120);
  });
});

describe('GOAL_META 元数据', () => {
  it('静息心率方向为 lte（越低越好）', () => {
    expect(GOAL_META.heartRateResting.direction).toBe('lte');
  });

  it('其余正向指标方向为 gte', () => {
    expect(GOAL_META.steps.direction).toBe('gte');
    expect(GOAL_META.sleepHours.direction).toBe('gte');
    expect(GOAL_META.waterMl.direction).toBe('gte');
    expect(GOAL_META.heartRateActive.direction).toBe('gte');
  });

  it('单位定义正确', () => {
    expect(GOAL_META.steps.unit).toBe('步');
    expect(GOAL_META.sleepHours.unit).toBe('小时');
    expect(GOAL_META.waterMl.unit).toBe('ml');
    expect(GOAL_META.heartRateResting.unit).toBe('bpm');
  });
});

describe('validateGoals', () => {
  it('完整且合法的 goals 返回 true', () => {
    expect(validateGoals({ ...DEFAULT_GOALS })).toBe(true);
  });

  it('缺少字段返回 false', () => {
    const partial = { steps: 8000, sleepHours: 7.5, waterMl: 2000 } as Partial<HealthGoals>;
    expect(validateGoals(partial)).toBe(false);
  });

  it('含 0 或负数返回 false', () => {
    const invalid = { ...DEFAULT_GOALS, steps: 0 };
    expect(validateGoals(invalid)).toBe(false);
    const negative = { ...DEFAULT_GOALS, waterMl: -100 };
    expect(validateGoals(negative)).toBe(false);
  });

  it('含非数字返回 false', () => {
    const bad = { ...DEFAULT_GOALS, steps: NaN } as unknown as HealthGoals;
    expect(validateGoals(bad)).toBe(false);
  });
});

describe('isGoalAchieved 达标判断', () => {
  it('gte: current >= goal 达标', () => {
    expect(isGoalAchieved(9000, 8000, 'gte')).toBe(true);
    expect(isGoalAchieved(8000, 8000, 'gte')).toBe(true);
    expect(isGoalAchieved(7000, 8000, 'gte')).toBe(false);
  });

  it('lte: current <= goal 达标（反向指标）', () => {
    expect(isGoalAchieved(60, 70, 'lte')).toBe(true);
    expect(isGoalAchieved(70, 70, 'lte')).toBe(true);
    expect(isGoalAchieved(80, 70, 'lte')).toBe(false);
  });
});

describe('calcGoalProgress 进度计算', () => {
  it('gte: 步数进度按比例，封顶 100%', () => {
    expect(calcGoalProgress(4000, 8000, 'gte')).toBeCloseTo(0.5);
    expect(calcGoalProgress(8000, 8000, 'gte')).toBe(1);
    expect(calcGoalProgress(16000, 8000, 'gte')).toBe(1);
  });

  it('lte: 静息心率进度为 goal/current，封顶 100%', () => {
    expect(calcGoalProgress(70, 70, 'lte')).toBe(1);
    expect(calcGoalProgress(35, 70, 'lte')).toBe(1);
    expect(calcGoalProgress(140, 70, 'lte')).toBeCloseTo(0.5);
  });

  it('goal 为 0 时返回 0，防止除零', () => {
    expect(calcGoalProgress(100, 0, 'gte')).toBe(0);
  });

  it('current 为 0 且 lte 时返回 1', () => {
    expect(calcGoalProgress(0, 70, 'lte')).toBe(1);
  });

  it('进度不为负', () => {
    expect(calcGoalProgress(-100, 8000, 'gte')).toBe(0);
  });
});

describe('buildGoalStatus', () => {
  it('无数据时 achieved 和 progress 为 null', () => {
    const status = buildGoalStatus(null, 'steps', DEFAULT_GOALS);
    expect(status.achieved).toBeNull();
    expect(status.progress).toBeNull();
    expect(status.current).toBeNull();
  });

  it('步数已达标时 achieved=true，progress=1', () => {
    const status = buildGoalStatus(9000, 'steps', DEFAULT_GOALS);
    expect(status.achieved).toBe(true);
    expect(status.progress).toBe(1);
    expect(status.metric).toBe('steps');
  });

  it('静息心率超标的反向指标 achieved=false', () => {
    const status = buildGoalStatus(90, 'heartRateResting', DEFAULT_GOALS);
    expect(status.achieved).toBe(false);
    expect(status.direction).toBe('lte');
  });
});

describe('buildAllGoalStatuses', () => {
  const mockSummary: Summary = {
    steps: { current: 8500, previous: 7000, unit: '步' },
    sleepHours: { current: 6.5, previous: 7, unit: '小时' },
    waterMl: { current: 2100, previous: 1800, unit: 'ml' },
    heartRateResting: { current: 65, previous: 72, unit: 'bpm' },
    heartRateActive: { current: 130, previous: 110, unit: 'bpm' },
  };

  it('返回 5 个指标的状态', () => {
    const result = buildAllGoalStatuses(mockSummary, DEFAULT_GOALS);
    expect(result.length).toBe(5);
  });

  it('步数达标、睡眠未达标、静息心率达标', () => {
    const result = buildAllGoalStatuses(mockSummary, DEFAULT_GOALS);
    const steps = result.find((s) => s.metric === 'steps');
    const sleep = result.find((s) => s.metric === 'sleepHours');
    const resting = result.find((s) => s.metric === 'heartRateResting');
    expect(steps?.achieved).toBe(true);
    expect(sleep?.achieved).toBe(false);
    expect(resting?.achieved).toBe(true);
  });
});

describe('formatGoalProgress', () => {
  it('null 显示 —', () => {
    expect(formatGoalProgress(null)).toBe('—');
  });

  it('正常百分比，四舍五入', () => {
    expect(formatGoalProgress(0.546)).toBe('55%');
    expect(formatGoalProgress(1)).toBe('100%');
  });
});

describe('computeDailyCurrent', () => {
  const samplePoints: SeedPoint[] = [
    { timestamp: '2024-01-01', steps: 8000, sleepHours: 7.5, waterMl: 2000, heartRateResting: 65, heartRateActive: 120 },
    { timestamp: '2024-01-02', steps: 10000, sleepHours: 8.5, waterMl: 2200, heartRateResting: 63, heartRateActive: 130 },
    { timestamp: '2024-01-03', steps: 6000, sleepHours: 6.5, waterMl: 1800, heartRateResting: 72, heartRateActive: 110 },
  ];

  it('空数组返回 null', () => {
    expect(computeDailyCurrent([], 'steps', 'day')).toBeNull();
  });

  it('步数始终返回日均值（含日粒度）', () => {
    const single: SeedPoint[] = [samplePoints[0]];
    expect(computeDailyCurrent(single, 'steps', 'day')).toBe(8000);
  });

  it('周/月粒度步数返回日均值', () => {
    expect(computeDailyCurrent(samplePoints, 'steps', 'week')).toBe(8000);
  });

  it('睡眠返回保留 1 位小数的均值', () => {
    expect(computeDailyCurrent(samplePoints, 'sleepHours', 'week')).toBe(7.5);
  });

  it('心率返回四舍五入均值', () => {
    expect(computeDailyCurrent(samplePoints, 'heartRateResting', 'week')).toBe(67);
  });

  it('全部为空值返回 null', () => {
    const empty: SeedPoint[] = [
      { timestamp: '2024-01-01', steps: null, sleepHours: null, waterMl: null, heartRateResting: null, heartRateActive: null },
    ];
    expect(computeDailyCurrent(empty, 'steps', 'day')).toBeNull();
  });
});

describe('calcAchievementLevel 达标等级', () => {
  it('5/5 全部达标 = full', () => {
    expect(calcAchievementLevel(5, 5)).toBe('full');
  });

  it('4/5 = high (80%)', () => {
    expect(calcAchievementLevel(4, 5)).toBe('high');
  });

  it('3/5 = medium (60%)', () => {
    expect(calcAchievementLevel(3, 5)).toBe('medium');
  });

  it('2/5 = low (40%)', () => {
    expect(calcAchievementLevel(2, 5)).toBe('low');
  });

  it('1/5 = low (20%)', () => {
    expect(calcAchievementLevel(1, 5)).toBe('low');
  });

  it('0/5 = none', () => {
    expect(calcAchievementLevel(0, 5)).toBe('none');
  });

  it('totalMetrics=0 返回 none', () => {
    expect(calcAchievementLevel(0, 0)).toBe('none');
  });
});

describe('computeDailyAchievement 单日达标计算', () => {
  const allAchieved: SeedPoint = {
    timestamp: '2024-01-15',
    steps: 10000,
    sleepHours: 8,
    waterMl: 2500,
    heartRateResting: 60,
    heartRateActive: 130,
  };

  const noneAchieved: SeedPoint = {
    timestamp: '2024-01-16',
    steps: 1000,
    sleepHours: 4,
    waterMl: 500,
    heartRateResting: 90,
    heartRateActive: 80,
  };

  const partial: SeedPoint = {
    timestamp: '2024-01-17',
    steps: 8000,
    sleepHours: 6,
    waterMl: 2000,
    heartRateResting: 75,
    heartRateActive: 100,
  };

  const allNull: SeedPoint = {
    timestamp: '2024-01-18',
    steps: null,
    sleepHours: null,
    waterMl: null,
    heartRateResting: null,
    heartRateActive: null,
  };

  it('全部达标 → level=full, achievedCount=5', () => {
    const r = computeDailyAchievement(allAchieved, DEFAULT_GOALS);
    expect(r.level).toBe('full');
    expect(r.achievedCount).toBe(5);
    expect(r.totalMetrics).toBe(5);
    expect(r.timestamp).toBe('2024-01-15');
  });

  it('全未达标 → level=low, achievedCount=0', () => {
    const r = computeDailyAchievement(noneAchieved, DEFAULT_GOALS);
    expect(r.level).toBe('none');
    expect(r.achievedCount).toBe(0);
  });

  it('部分达标 → 正确统计每个指标', () => {
    const r = computeDailyAchievement(partial, DEFAULT_GOALS);
    expect(r.details.steps).toBe(true);
    expect(r.details.sleepHours).toBe(false);
    expect(r.details.waterMl).toBe(true);
    expect(r.details.heartRateResting).toBe(false);
    expect(r.details.heartRateActive).toBe(false);
    expect(r.achievedCount).toBe(2);
    expect(r.level).toBe('low');
  });

  it('全部空值 → level=none, details 全为 null', () => {
    const r = computeDailyAchievement(allNull, DEFAULT_GOALS);
    expect(r.level).toBe('none');
    expect(r.achievedCount).toBe(0);
    expect(r.details.steps).toBeNull();
    expect(r.details.heartRateResting).toBeNull();
  });

  it('静息心率为反向指标：低于目标算达标', () => {
    const r = computeDailyAchievement(allAchieved, DEFAULT_GOALS);
    expect(r.details.heartRateResting).toBe(true);
  });
});

describe('computeAllDailyAchievements 批量计算', () => {
  const points: SeedPoint[] = [
    { timestamp: '2024-01-01', steps: 9000, sleepHours: 8, waterMl: 2200, heartRateResting: 65, heartRateActive: 130 },
    { timestamp: '2024-01-02', steps: 7000, sleepHours: 6, waterMl: 1500, heartRateResting: 80, heartRateActive: 100 },
    { timestamp: '2024-01-03', steps: null, sleepHours: null, waterMl: null, heartRateResting: null, heartRateActive: null },
  ];

  it('返回相同长度的数组', () => {
    const result = computeAllDailyAchievements(points, DEFAULT_GOALS);
    expect(result.length).toBe(3);
  });

  it('按顺序计算', () => {
    const result = computeAllDailyAchievements(points, DEFAULT_GOALS);
    expect(result[0].level).toBe('full');
    expect(result[2].level).toBe('none');
  });
});

describe('calcAchievementStats 统计', () => {
  const makePoints = (): SeedPoint[] => [
    { timestamp: '2024-01-01', steps: 9000, sleepHours: 8, waterMl: 2200, heartRateResting: 65, heartRateActive: 130 },
    { timestamp: '2024-01-02', steps: 9000, sleepHours: 8, waterMl: 2200, heartRateResting: 65, heartRateActive: 130 },
    { timestamp: '2024-01-03', steps: 8000, sleepHours: 6, waterMl: 2000, heartRateResting: 70, heartRateActive: 100 },
    { timestamp: '2024-01-04', steps: null, sleepHours: null, waterMl: null, heartRateResting: null, heartRateActive: null },
  ];

  it('正确统计 full/partial/none 天数', () => {
    const achievements = computeAllDailyAchievements(makePoints(), DEFAULT_GOALS);
    const stats = calcAchievementStats(achievements);
    expect(stats.totalDays).toBe(4);
    expect(stats.fullDays).toBe(2);
    expect(stats.partialDays).toBe(1);
    expect(stats.noneDays).toBe(1);
  });

  it('averageRate 只统计有数据的天', () => {
    const achievements = computeAllDailyAchievements(makePoints(), DEFAULT_GOALS);
    const stats = calcAchievementStats(achievements);
    expect(stats.averageRate).toBeGreaterThan(0);
    expect(stats.averageRate).toBeLessThanOrEqual(1);
  });

  it('空数组返回 0 值', () => {
    const stats = calcAchievementStats([]);
    expect(stats.totalDays).toBe(0);
    expect(stats.fullDays).toBe(0);
    expect(stats.averageRate).toBe(0);
  });
});

describe('ACHIEVEMENT 常量', () => {
  it('5 个等级都有颜色和标签', () => {
    expect(Object.keys(ACHIEVEMENT_LEVEL_COLORS).length).toBe(5);
    expect(Object.keys(ACHIEVEMENT_LEVEL_LABELS).length).toBe(5);
    expect(ACHIEVEMENT_LEVEL_LABELS.full).toBe('全部达标');
    expect(ACHIEVEMENT_LEVEL_LABELS.none).toBe('无数据');
  });
});
