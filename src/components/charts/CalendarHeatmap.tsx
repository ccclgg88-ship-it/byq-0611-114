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
import type { SeedPoint } from '@/types/health';
import { sumNonNull } from '@/lib/healthUtils';
import ChartCard from './ChartCard';

echarts.use([
  HeatmapChart,
  GridComponent,
  TooltipComponent,
  VisualMapComponent,
  CalendarComponent,
  CanvasRenderer,
]);

interface CalendarHeatmapProps {
  points: SeedPoint[];
  isMobile: boolean;
}

export default function CalendarHeatmap({ points, isMobile }: CalendarHeatmapProps) {
  const chartData = useMemo(() => {
    return points
      .filter((p) => p.steps !== null)
      .map((p) => [p.timestamp, p.steps as number]);
  }, [points]);

  const totalSteps = useMemo(
    () => sumNonNull(points.map((p) => p.steps)),
    [points],
  );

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
          if (value === null || value === undefined) {
            return `${date}<br/>无记录`;
          }
          return `${date}<br/>步数: <b>${value.toLocaleString()} 步</b>`;
        },
      },
      visualMap: {
        min: 0,
        max: 15000,
        calculable: false,
        orient: 'horizontal' as const,
        left: 'center',
        bottom: 0,
        textStyle: { fontSize: 10, color: '#94a3b8' },
        inRange: {
          color: ['#f1f5f9', '#bbf7d0', '#86efac', '#4ade80', '#22c55e', '#16a34a', '#15803d'],
        },
        show: !isMobile,
      },
      calendar: {
        top: 30,
        left: 40,
        right: 20,
        bottom: isMobile ? 10 : 50,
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
                text: `总计: ${totalSteps.toLocaleString()} 步`,
                fontSize: 12,
                fill: '#64748b',
                fontWeight: 500,
              },
            },
          ],
    }),
    [chartData, yearRange, isMobile, totalSteps],
  );

  return (
    <ChartCard
      id="chart-calendar"
      title="步数日历"
      subtitle={isMobile ? '' : `周期内总计 ${totalSteps.toLocaleString()} 步`}
      className={isMobile ? '' : 'md:col-span-2'}
    >
      <ReactEChartsCore
        echarts={echarts}
        option={option}
        style={{ height: isMobile ? 180 : 220, width: '100%' }}
        notMerge
        lazyUpdate
      />
    </ChartCard>
  );
}
