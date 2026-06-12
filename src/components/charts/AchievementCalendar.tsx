import { useMemo } from 'react';
import ReactEChartsCore from 'echarts-for-react/lib/core';
import * as echarts from 'echarts/core';
import { HeatmapChart } from 'echarts/charts';
import {
  GridComponent,
  TooltipComponent,
  VisualMapComponent,
  CalendarComponent,
} from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import type { SeedPoint, HealthGoals, AchievementLevel } from '@/types/health';
import {
  computeAllDailyAchievements,
  calcAchievementStats,
  ACHIEVEMENT_LEVEL_COLORS,
  ACHIEVEMENT_LEVEL_LABELS,
  GOAL_META,
} from '@/lib/goalUtils';
import ChartCard from './ChartCard';

echarts.use([
  HeatmapChart,
  GridComponent,
  TooltipComponent,
  VisualMapComponent,
  CalendarComponent,
  CanvasRenderer,
]);

interface AchievementCalendarProps {
  points: SeedPoint[];
  goals: HealthGoals;
  isMobile: boolean;
}

const LEVEL_ORDER: AchievementLevel[] = ['none', 'low', 'medium', 'high', 'full'];
const LEVEL_VALUES: Record<AchievementLevel, number> = {
  none: 0,
  low: 1,
  medium: 2,
  high: 3,
  full: 4,
};

export default function AchievementCalendar({ points, goals, isMobile }: AchievementCalendarProps) {
  const achievements = useMemo(
    () => computeAllDailyAchievements(points, goals),
    [points, goals],
  );

  const chartData = useMemo(() => {
    return achievements.map((a) => [a.timestamp, LEVEL_VALUES[a.level]] as [string, number]);
  }, [achievements]);

  const stats = useMemo(() => calcAchievementStats(achievements), [achievements]);

  const yearRange = useMemo(() => {
    if (points.length === 0) {
      const now = new Date();
      return {
        start: `${now.getFullYear()}-01-01`,
        end: `${now.getFullYear()}-12-31`,
      };
    }
    const first = points[0].timestamp;
    const last = points[points.length - 1].timestamp;
    return { start: first, end: last };
  }, [points]);

  const option = useMemo(
    () => ({
      tooltip: {
        trigger: 'item' as const,
        formatter: (params: unknown) => {
          if (!params || typeof params !== 'object') return '';
          const data = (params as { data?: [string, number] | null }).data;
          if (!data) return '无记录';
          const date = data[0];
          const value = data[1];
          const levelKey = LEVEL_ORDER[value] || 'none';
          const achievement = achievements.find((a) => a.timestamp === date);

          if (!achievement) {
            return `${date}<br/>${ACHIEVEMENT_LEVEL_LABELS[levelKey]}`;
          }

          const detailsLines = Object.entries(achievement.details)
            .map(([metric, achieved]) => {
              const meta = GOAL_META[metric as keyof typeof GOAL_META];
              let status: string;
              if (achieved === null) status = '⚪ 无数据';
              else if (achieved) status = '✅ 达标';
              else status = '❌ 未达标';
              return `${meta.label}: ${status}`;
            })
            .join('<br/>');

          return `
            <div style="font-weight:500;margin-bottom:4px;">${date}</div>
            <div style="margin-bottom:4px;">
              <b style="color:${ACHIEVEMENT_LEVEL_COLORS[levelKey]};">
                ${ACHIEVEMENT_LEVEL_LABELS[levelKey]}
              </b>
              · ${achievement.achievedCount}/${achievement.totalMetrics} 项
            </div>
            <div style="font-size:11px;line-height:1.6;color:#64748b;">${detailsLines}</div>
          `;
        },
      },
      visualMap: {
        show: !isMobile,
        type: 'piecewise' as const,
        orient: 'horizontal' as const,
        left: 'center',
        bottom: 0,
        itemWidth: 14,
        itemHeight: 14,
        itemGap: 8,
        textStyle: { fontSize: 10, color: '#64748b' },
        pieces: [
          { value: 0, label: ACHIEVEMENT_LEVEL_LABELS.none, color: ACHIEVEMENT_LEVEL_COLORS.none },
          { value: 1, label: ACHIEVEMENT_LEVEL_LABELS.low, color: ACHIEVEMENT_LEVEL_COLORS.low },
          { value: 2, label: ACHIEVEMENT_LEVEL_LABELS.medium, color: ACHIEVEMENT_LEVEL_COLORS.medium },
          { value: 3, label: ACHIEVEMENT_LEVEL_LABELS.high, color: ACHIEVEMENT_LEVEL_COLORS.high },
          { value: 4, label: ACHIEVEMENT_LEVEL_LABELS.full, color: ACHIEVEMENT_LEVEL_COLORS.full },
        ],
      },
      calendar: {
        top: 30,
        left: 40,
        right: 20,
        bottom: isMobile ? 10 : 60,
        cellSize: isMobile ? ['auto', 12] : ['auto', 16],
        range: [yearRange.start, yearRange.end],
        itemStyle: {
          borderWidth: 2,
          borderColor: '#fff',
          borderRadius: 3,
        },
        splitLine: { show: false },
        yearLabel: { show: false },
        dayLabel: {
          nameMap: ['日', '', '', '三', '', '', '六'] as unknown as string[],
          fontSize: isMobile ? 9 : 10,
          color: '#94a3b8',
        },
        monthLabel: {
          nameMap: 'cn' as unknown as string,
          fontSize: isMobile ? 9 : 11,
          color: '#64748b',
        },
      },
      series: [
        {
          type: 'heatmap' as const,
          coordinateSystem: 'calendar' as const,
          data: chartData,
        },
      ],
      graphic: isMobile
        ? []
        : [
            {
              type: 'text' as const,
              right: 20,
              top: 20,
              style: {
                text: `全达标: ${stats.fullDays} 天 · 达标率: ${Math.round(stats.averageRate * 100)}%`,
                fontSize: 12,
                fill: '#64748b',
                fontWeight: 500,
              },
            },
          ],
    }),
    [chartData, yearRange, isMobile, achievements, stats],
  );

  const subtitle = isMobile
    ? `全达标 ${stats.fullDays} 天`
    : `共 ${stats.totalDays} 天 · 全达标 ${stats.fullDays} 天 · 平均达标率 ${Math.round(stats.averageRate * 100)}%`;

  return (
    <ChartCard
      id="chart-achievement"
      title="达标日历"
      subtitle={subtitle}
      className={isMobile ? '' : 'md:col-span-2'}
    >
      <ReactEChartsCore
        echarts={echarts}
        option={option}
        style={{ height: isMobile ? 200 : 240, width: '100%' }}
        notMerge
        lazyUpdate
      />
    </ChartCard>
  );
}
