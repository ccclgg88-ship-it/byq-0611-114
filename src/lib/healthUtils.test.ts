import { describe, it, expect } from 'vitest';
import {
  calcCompareRatio,
  formatCompareRatio,
  sumNonNull,
  avgNonNull,
  filterSeriesByBrushRange,
  validateBrushRange,
  buildSummary,
  filterSummaryByBrushRange,
  aggregateByGranularity,
  getWeekMonday,
  getMonthFirst,
  generateExpectedTimestamps,
} from '@/lib/healthUtils';
import type { MetricSeries, SeedPoint, BrushRange } from '@/types/health';

describe('环比计算', () => {
  describe('calcCompareRatio', () => {
    it('正确计算正增长环比', () => {
      expect(calcCompareRatio(120, 100)).toBe(20);
    });

    it('正确计算负增长环比', () => {
      expect(calcCompareRatio(80, 100)).toBe(-20);
    });

    it('previous 为 0 时返回 null', () => {
      expect(calcCompareRatio(100, 0)).toBeNull();
    });

    it('current 为 0 时正确计算', () => {
      expect(calcCompareRatio(0, 100)).toBe(-100);
    });

    it('两者都为 0 时返回 null', () => {
      expect(calcCompareRatio(0, 0)).toBeNull();
    });

    it('小数计算正确', () => {
      expect(calcCompareRatio(105.5, 100)).toBeCloseTo(5.5);
    });
  });

  describe('formatCompareRatio', () => {
    it('正增长带加号', () => {
      expect(formatCompareRatio(20)).toBe('+20.0%');
    });

    it('负增长带减号', () => {
      expect(formatCompareRatio(-15.5)).toBe('-15.5%');
    });

    it('null 显示「—」', () => {
      expect(formatCompareRatio(null)).toBe('—');
    });

    it('保留一位小数', () => {
      expect(formatCompareRatio(3.14159)).toBe('+3.1%');
    });
  });
});

describe('空值安全聚合', () => {
  describe('sumNonNull', () => {
    it('正确求和非空值', () => {
      expect(sumNonNull([1, 2, 3, null, 5])).toBe(11);
    });

    it('全空返回 0', () => {
      expect(sumNonNull([null, null, null])).toBe(0);
    });

    it('空数组返回 0', () => {
      expect(sumNonNull([])).toBe(0);
    });

    it('单个非空值返回自身', () => {
      expect(sumNonNull([42])).toBe(42);
    });
  });

  describe('avgNonNull', () => {
    it('正确计算非空平均值', () => {
      expect(avgNonNull([2, 4, 6, null, 8])).toBe(5);
    });

    it('全空返回 0', () => {
      expect(avgNonNull([null, null])).toBe(0);
    });

    it('空数组返回 0', () => {
      expect(avgNonNull([])).toBe(0);
    });

    it('单个非空值返回自身', () => {
      expect(avgNonNull([100])).toBe(100);
    });
  });
});

describe('刷选区间过滤', () => {
  const mockSeries: MetricSeries[] = [
    {
      metric: 'steps',
      unit: '步',
      data: [
        { name: '2024-01-01', timestamp: '2024-01-01', value: 1000 },
        { name: '2024-01-02', timestamp: '2024-01-02', value: 2000 },
        { name: '2024-01-03', timestamp: '2024-01-03', value: 3000 },
        { name: '2024-01-04', timestamp: '2024-01-04', value: 4000 },
        { name: '2024-01-05', timestamp: '2024-01-05', value: 5000 },
      ],
    },
  ];

  it('null 范围返回全部数据', () => {
    const result = filterSeriesByBrushRange(mockSeries, null);
    expect(result[0].data.length).toBe(5);
  });

  it('正确过滤区间内数据', () => {
    const range: BrushRange = { from: '2024-01-02', to: '2024-01-04' };
    const result = filterSeriesByBrushRange(mockSeries, range);
    expect(result[0].data.length).toBe(3);
    expect(result[0].data[0].timestamp).toBe('2024-01-02');
    expect(result[0].data[2].timestamp).toBe('2024-01-04');
  });

  it('边界日期包含在内', () => {
    const range: BrushRange = { from: '2024-01-01', to: '2024-01-05' };
    const result = filterSeriesByBrushRange(mockSeries, range);
    expect(result[0].data.length).toBe(5);
  });

  it('支持多组 series', () => {
    const multiSeries: MetricSeries[] = [
      ...mockSeries,
      {
        metric: 'sleepHours',
        unit: '小时',
        data: [
          { name: '2024-01-01', timestamp: '2024-01-01', value: 7 },
          { name: '2024-01-02', timestamp: '2024-01-02', value: 8 },
        ],
      },
    ];
    const range: BrushRange = { from: '2024-01-01', to: '2024-01-01' };
    const result = filterSeriesByBrushRange(multiSeries, range);
    expect(result[0].data.length).toBe(1);
    expect(result[1].data.length).toBe(1);
  });
});

describe('刷选区间校验', () => {
  const allTimestamps = [
    '2024-01-01',
    '2024-01-02',
    '2024-01-03',
    '2024-01-04',
    '2024-01-05',
    '2024-01-06',
    '2024-01-07',
    '2024-01-08',
    '2024-01-09',
    '2024-01-10',
  ];

  it('有效区间返回范围', () => {
    const result = validateBrushRange(
      { from: '2024-01-02', to: '2024-01-05' },
      'day',
      allTimestamps,
    );
    expect(result).toEqual({ from: '2024-01-02', to: '2024-01-05' });
  });

  it('最短 1 个粒度单位有效', () => {
    const result = validateBrushRange(
      { from: '2024-01-03', to: '2024-01-03' },
      'day',
      allTimestamps,
    );
    expect(result).not.toBeNull();
  });

  it('超过 80% 长度无效', () => {
    const result = validateBrushRange(
      { from: '2024-01-01', to: '2024-01-09' },
      'day',
      allTimestamps,
    );
    expect(result).toBeNull();
  });

  it('from > to 无效', () => {
    const result = validateBrushRange(
      { from: '2024-01-05', to: '2024-01-02' },
      'day',
      allTimestamps,
    );
    expect(result).toBeNull();
  });

  it('不存在的时间戳无效', () => {
    const result = validateBrushRange(
      { from: '2024-01-02', to: '2024-12-31' },
      'day',
      allTimestamps,
    );
    expect(result).toBeNull();
  });

  it('空时间戳数组返回 null', () => {
    const result = validateBrushRange(
      { from: '2024-01-01', to: '2024-01-02' },
      'day',
      [],
    );
    expect(result).toBeNull();
  });
});

describe('汇总构建与刷选聚合', () => {
  const mockPoints: SeedPoint[] = [
    { timestamp: '2024-01-01', steps: 8000, sleepHours: 7.5, waterMl: 2000, heartRateResting: 65, heartRateActive: 120 },
    { timestamp: '2024-01-02', steps: 10000, sleepHours: 8.0, waterMl: 2500, heartRateResting: 68, heartRateActive: 130 },
    { timestamp: '2024-01-03', steps: null, sleepHours: 7.0, waterMl: null, heartRateResting: 70, heartRateActive: 140 },
    { timestamp: '2024-01-04', steps: 6000, sleepHours: null, waterMl: 1800, heartRateResting: null, heartRateActive: null },
  ];

  const previousPoints: SeedPoint[] = [
    { timestamp: '2023-12-28', steps: 7000, sleepHours: 7.0, waterMl: 1900, heartRateResting: 66, heartRateActive: 125 },
    { timestamp: '2023-12-29', steps: 9000, sleepHours: 7.5, waterMl: 2200, heartRateResting: 67, heartRateActive: 135 },
    { timestamp: '2023-12-30', steps: 8500, sleepHours: 8.0, waterMl: 2100, heartRateResting: 65, heartRateActive: 120 },
    { timestamp: '2023-12-31', steps: 7500, sleepHours: 6.5, waterMl: 2000, heartRateResting: 68, heartRateActive: 130 },
  ];

  describe('buildSummary', () => {
    it('步数正确求和', () => {
      const summary = buildSummary(mockPoints, previousPoints);
      expect(summary.steps.current).toBe(24000);
    });

    it('睡眠正确求平均（跳过空值）', () => {
      const summary = buildSummary(mockPoints, previousPoints);
      expect(summary.sleepHours.current).toBeCloseTo(7.5);
    });

    it('饮水正确求平均（跳过空值）', () => {
      const summary = buildSummary(mockPoints, previousPoints);
      expect(summary.waterMl.current).toBe(2100);
    });

    it('心率正确求平均（跳过空值）', () => {
      const summary = buildSummary(mockPoints, previousPoints);
      expect(summary.heartRateResting.current).toBeCloseTo(68, 0);
    });
  });

  describe('filterSummaryByBrushRange', () => {
    const allPoints = [...mockPoints, ...previousPoints];

    it('刷选后正确计算等长上一周期天数', () => {
      const range: BrushRange = { from: '2024-01-02', to: '2024-01-03' };
      const result = filterSummaryByBrushRange(allPoints, range, 'day');
      expect(result.currentPoints.length).toBe(2);
      expect(result.previousPoints.length).toBe(2);
    });

    it('刷选区间内步数求和正确', () => {
      const range: BrushRange = { from: '2024-01-01', to: '2024-01-02' };
      const result = filterSummaryByBrushRange(allPoints, range, 'day');
      const totalSteps = result.currentPoints.reduce(
        (sum, p) => sum + (p.steps || 0),
        0,
      );
      expect(totalSteps).toBe(18000);
    });
  });
});

describe('粒度聚合', () => {
  const dayPoints: SeedPoint[] = [
    { timestamp: '2024-01-01', steps: 1000, sleepHours: 7.0, waterMl: 2000, heartRateResting: 65, heartRateActive: 120 },
    { timestamp: '2024-01-02', steps: 2000, sleepHours: 8.0, waterMl: 2200, heartRateResting: 66, heartRateActive: 130 },
    { timestamp: '2024-01-08', steps: 3000, sleepHours: 6.0, waterMl: 1800, heartRateResting: 67, heartRateActive: 140 },
    { timestamp: '2024-01-15', steps: 4000, sleepHours: 7.5, waterMl: 2100, heartRateResting: 68, heartRateActive: 125 },
  ];

  it('日粒度返回原始数据', () => {
    const result = aggregateByGranularity(dayPoints, 'day');
    expect(result.length).toBe(4);
  });

  it('周粒度聚合并按时间排序', () => {
    const result = aggregateByGranularity(dayPoints, 'week');
    expect(result.length).toBeGreaterThanOrEqual(2);
    const totalSteps = result.reduce((sum, p) => sum + (p.steps || 0), 0);
    expect(totalSteps).toBe(10000);
    for (let i = 1; i < result.length; i++) {
      expect(result[i].timestamp >= result[i - 1].timestamp).toBe(true);
    }
  });

  it('月粒度正确聚合步数总和', () => {
    const result = aggregateByGranularity(dayPoints, 'month');
    expect(result.length).toBeGreaterThanOrEqual(1);
    const totalSteps = result.reduce((sum, p) => sum + (p.steps || 0), 0);
    expect(totalSteps).toBe(10000);
  });

  it('周粒度睡眠取平均值', () => {
    const result = aggregateByGranularity(dayPoints, 'week');
    const firstWithData = result.find((p) => p.sleepHours !== null);
    expect(firstWithData).toBeDefined();
    expect(firstWithData!.sleepHours).toBeGreaterThan(0);
  });

  it('空数组返回空', () => {
    const result = aggregateByGranularity([], 'week');
    expect(result.length).toBe(0);
  });

  it('周粒度补全缺失周的时间点（空值）', () => {
    const sparse: SeedPoint[] = [
      { timestamp: '2024-01-01', steps: 1000, sleepHours: 7, waterMl: 2000, heartRateResting: 65, heartRateActive: 120 },
      { timestamp: '2024-01-15', steps: 3000, sleepHours: 7, waterMl: 2000, heartRateResting: 65, heartRateActive: 120 },
    ];
    const result = aggregateByGranularity(sparse, 'week');
    expect(result.length).toBeGreaterThanOrEqual(3);
    const missingWeek = result.find((p) => p.steps === null);
    expect(missingWeek).toBeDefined();
  });

  it('月粒度补全缺失月的时间点', () => {
    const sparse: SeedPoint[] = [
      { timestamp: '2024-01-15', steps: 1000, sleepHours: 7, waterMl: 2000, heartRateResting: 65, heartRateActive: 120 },
      { timestamp: '2024-03-15', steps: 3000, sleepHours: 7, waterMl: 2000, heartRateResting: 65, heartRateActive: 120 },
    ];
    const result = aggregateByGranularity(sparse, 'month');
    expect(result.length).toBe(3);
    expect(result[1].steps).toBeNull();
  });
});

describe('时间粒度辅助函数', () => {
  describe('getWeekMonday', () => {
    it('普通周一对齐', () => {
      expect(getWeekMonday('2024-01-03')).toBe('2024-01-01');
    });

    it('周日返回前一周周一', () => {
      expect(getWeekMonday('2024-01-07')).toBe('2024-01-01');
    });

    it('日本身是周一', () => {
      expect(getWeekMonday('2024-01-01')).toBe('2024-01-01');
    });
  });

  describe('getMonthFirst', () => {
    it('返回当月第一天', () => {
      expect(getMonthFirst('2024-06-15')).toBe('2024-06-01');
      expect(getMonthFirst('2024-01-31')).toBe('2024-01-01');
    });
  });

  describe('generateExpectedTimestamps', () => {
    it('日粒度生成连续日期', () => {
      const result = generateExpectedTimestamps('2024-01-01', '2024-01-05', 'day');
      expect(result.length).toBe(5);
      expect(result[0]).toBe('2024-01-01');
      expect(result[4]).toBe('2024-01-05');
    });

    it('周粒度生成每周周一', () => {
      const result = generateExpectedTimestamps('2024-01-01', '2024-01-14', 'week');
      expect(result.length).toBe(2);
      expect(result[0]).toBe('2024-01-01');
      expect(result[1]).toBe('2024-01-08');
    });

    it('月粒度生成每月1号', () => {
      const result = generateExpectedTimestamps('2024-01-15', '2024-03-20', 'month');
      expect(result.length).toBe(3);
      expect(result[0]).toBe('2024-01-01');
      expect(result[2]).toBe('2024-03-01');
    });

    it('结果去重并排序', () => {
      const result = generateExpectedTimestamps('2024-01-01', '2024-01-31', 'week');
      for (let i = 1; i < result.length; i++) {
        expect(result[i] > result[i - 1]).toBe(true);
      }
    });
  });
});
