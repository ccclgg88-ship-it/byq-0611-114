import { useMemo } from 'react';
import ReactEChartsCore from 'echarts-for-react/lib/core';
import * as echarts from 'echarts/core';
import { LineChart as ELineChart } from 'echarts/charts';
import {
  GridComponent,
  TooltipComponent,
  MarkLineComponent,
} from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import type { SeedPoint } from '@/types/health';
import { avgNonNull } from '@/lib/healthUtils';
import ChartCard from './ChartCard';

echarts.use([ELineChart, GridComponent, TooltipComponent, MarkLineComponent, CanvasRenderer]);

interface HeartRateChartProps {
  points: SeedPoint[];
  isMobile: boolean;
}

export default function HeartRateChart({ points, isMobile }: HeartRateChartProps) {
  const dates = useMemo(() => points.map((p) => p.timestamp), [points]);
  const restingValues = useMemo(() => points.map((p) => p.heartRateResting), [points]);
  const activeValues = useMemo(() => points.map((p) => p.heartRateActive), [points]);

  const avgResting = useMemo(
    () => Math.round(avgNonNull(points.map((p) => p.heartRateResting))),
    [points],
  );
  const avgActive = useMemo(
    () => Math.round(avgNonNull(points.map((p) => p.heartRateActive))),
    [points],
  );

  const restingOption = useMemo(() => {
    const data = restingValues;
    const color = '#6366f1';
    const name = '静息心率';
    const markLineValue = 70;
    const markLineLabel = '均值参考 70';
    return {
      tooltip: {
        trigger: 'axis' as const,
        formatter: (params: unknown) => {
          const p = Array.isArray(params) ? params[0] : params;
          if (!p || typeof p !== 'object') return '';
          const val = (p as { value?: number | null }).value;
          const display = val === null || val === undefined ? '无记录' : `${val} bpm`;
          const axisValue = (p as { axisValue?: string }).axisValue || '';
          const marker = (p as { marker?: string }).marker || '';
          return `${axisValue}<br/>${marker} ${name}: ${display}`;
        },
      },
      grid: { left: 45, right: 20, top: 25, bottom: isMobile ? 40 : 25 },
      xAxis: {
        type: 'category' as const,
        data: dates,
        axisLabel: {
          fontSize: 9,
          formatter: (v: string) => v.slice(5),
          rotate: isMobile ? 45 : 0,
        },
        boundaryGap: false,
        axisLine: { lineStyle: { color: '#e2e8f0' } },
      },
      yAxis: {
        type: 'value' as const,
        name: 'bpm',
        nameTextStyle: { fontSize: 10, color: '#94a3b8' },
        splitLine: { lineStyle: { type: 'dashed' as const, color: '#e2e8f0' } },
        axisLabel: { fontSize: 10 },
        min: 40,
        max: 100,
      },
      series: [
        {
          name,
          type: 'line' as const,
          data,
          smooth: true,
          symbol: 'circle',
          symbolSize: 3,
          connectNulls: false,
          lineStyle: { width: 1.5, color },
          itemStyle: { color },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: `${color}25` },
              { offset: 1, color: `${color}03` },
            ]),
          },
          markLine: {
            silent: true,
            symbol: 'none' as const,
            lineStyle: { color: '#94a3b8', type: 'dashed' as const, width: 1 },
            data: [
              {
                yAxis: markLineValue,
                label: { formatter: markLineLabel, fontSize: 9, color: '#94a3b8' },
              },
            ],
          },
        },
      ],
    };
  }, [restingValues, dates, isMobile]);

  const activeOption = useMemo(() => {
    const data = activeValues;
    const color = '#f97316';
    const name = '活动心率';
    const markLineValue = 130;
    const markLineLabel = '均值参考 130';
    return {
      tooltip: {
        trigger: 'axis' as const,
        formatter: (params: unknown) => {
          const p = Array.isArray(params) ? params[0] : params;
          if (!p || typeof p !== 'object') return '';
          const val = (p as { value?: number | null }).value;
          const display = val === null || val === undefined ? '无记录' : `${val} bpm`;
          const axisValue = (p as { axisValue?: string }).axisValue || '';
          const marker = (p as { marker?: string }).marker || '';
          return `${axisValue}<br/>${marker} ${name}: ${display}`;
        },
      },
      grid: { left: 45, right: 20, top: 25, bottom: isMobile ? 40 : 25 },
      xAxis: {
        type: 'category' as const,
        data: dates,
        axisLabel: {
          fontSize: 9,
          formatter: (v: string) => v.slice(5),
          rotate: isMobile ? 45 : 0,
        },
        boundaryGap: false,
        axisLine: { lineStyle: { color: '#e2e8f0' } },
      },
      yAxis: {
        type: 'value' as const,
        name: 'bpm',
        nameTextStyle: { fontSize: 10, color: '#94a3b8' },
        splitLine: { lineStyle: { type: 'dashed' as const, color: '#e2e8f0' } },
        axisLabel: { fontSize: 10 },
        min: 80,
        max: 180,
      },
      series: [
        {
          name,
          type: 'line' as const,
          data,
          smooth: true,
          symbol: 'circle',
          symbolSize: 3,
          connectNulls: false,
          lineStyle: { width: 1.5, color },
          itemStyle: { color },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: `${color}25` },
              { offset: 1, color: `${color}03` },
            ]),
          },
          markLine: {
            silent: true,
            symbol: 'none' as const,
            lineStyle: { color: '#94a3b8', type: 'dashed' as const, width: 1 },
            data: [
              {
                yAxis: markLineValue,
                label: { formatter: markLineLabel, fontSize: 9, color: '#94a3b8' },
              },
            ],
          },
        },
      ],
    };
  }, [activeValues, dates, isMobile]);

  return (
    <ChartCard
      id="chart-heart"
      title="心率区间"
      subtitle={`静息 ${avgResting} bpm · 活动 ${avgActive} bpm`}
      className={isMobile ? '' : 'md:col-span-2'}
    >
      <div className={isMobile ? 'space-y-4' : 'grid grid-cols-2 gap-4'}>
        <div>
          <div className="mb-1 text-xs font-medium text-indigo-600">静息心率 (RESTING)</div>
          <ReactEChartsCore
            echarts={echarts}
            option={restingOption}
            style={{ height: isMobile ? 160 : 200, width: '100%' }}
            notMerge
            lazyUpdate
          />
        </div>
        <div>
          <div className="mb-1 text-xs font-medium text-orange-500">活动心率 (ACTIVE)</div>
          <ReactEChartsCore
            echarts={echarts}
            option={activeOption}
            style={{ height: isMobile ? 160 : 200, width: '100%' }}
            notMerge
            lazyUpdate
          />
        </div>
      </div>
    </ChartCard>
  );
}
