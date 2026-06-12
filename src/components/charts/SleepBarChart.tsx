import { useMemo } from 'react';
import ReactEChartsCore from 'echarts-for-react/lib/core';
import * as echarts from 'echarts/core';
import { BarChart as EBarChart } from 'echarts/charts';
import { GridComponent, TooltipComponent, MarkLineComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import type { SeedPoint, Granularity } from '@/types/health';
import { avgNonNull } from '@/lib/healthUtils';
import ChartCard from './ChartCard';

echarts.use([EBarChart, GridComponent, TooltipComponent, MarkLineComponent, CanvasRenderer]);

interface SleepBarChartProps {
  points: SeedPoint[];
  granularity: Granularity;
  isMobile: boolean;
}

export default function SleepBarChart({ points, granularity, isMobile }: SleepBarChartProps) {
  const dates = useMemo(() => points.map((p) => p.timestamp), [points]);

  const deepData = useMemo(() => points.map((p) => (p.sleepHours !== null ? +(p.sleepHours * 0.25).toFixed(1) : null)), [points]);
  const lightData = useMemo(() => points.map((p) => (p.sleepHours !== null ? +(p.sleepHours * 0.50).toFixed(1) : null)), [points]);
  const remData = useMemo(() => points.map((p) => (p.sleepHours !== null ? +(p.sleepHours * 0.25).toFixed(1) : null)), [points]);

  const avgSleep = useMemo(() => avgNonNull(points.map((p) => p.sleepHours)), [points]);

  const option = useMemo(
    () => ({
      tooltip: {
        trigger: 'axis' as const,
        formatter: (params: any) => {
          if (!Array.isArray(params)) return '';
          const date = params[0].axisValue;
          const lines = params
            .filter((p: any) => p.value !== null && p.value !== undefined)
            .map((p: any) => `${p.marker} ${p.seriesName}: ${p.value}h`);
          const total = params.reduce((s: number, p: any) => (p.value != null ? s + p.value : s), 0);
          lines.push(`<b>合计: ${total.toFixed(1)}h</b>`);
          const hasNull = params.some((p: any) => p.value === null || p.value === undefined);
          if (hasNull) lines.push(`<span style="color:#94a3b8">无记录</span>`);
          return `${date}<br/>${lines.join('<br/>')}`;
        },
      },
      legend: { data: ['深睡', '浅睡', 'REM'], bottom: 0, textStyle: { fontSize: 11 } },
      grid: { left: 45, right: 20, top: 20, bottom: isMobile ? 50 : 35 },
      xAxis: {
        type: 'category' as const,
        data: dates,
        axisLabel: {
          fontSize: 10,
          formatter: (v: string) => v.slice(5),
          rotate: isMobile ? 45 : 0,
        },
      },
      yAxis: {
        type: 'value' as const,
        name: '小时',
        nameTextStyle: { fontSize: 11, color: '#94a3b8' },
        splitLine: { lineStyle: { type: 'dashed' as const, color: '#e2e8f0' } },
      },
      series: [
        {
          name: '深睡',
          type: 'bar' as const,
          stack: 'sleep',
          data: deepData,
          itemStyle: { color: '#6366f1', borderRadius: [0, 0, 0, 0] },
          barWidth: isMobile ? '40%' : '50%',
        },
        {
          name: '浅睡',
          type: 'bar' as const,
          stack: 'sleep',
          data: lightData,
          itemStyle: { color: '#818cf8' },
        },
        {
          name: 'REM',
          type: 'bar' as const,
          stack: 'sleep',
          data: remData,
          itemStyle: { color: '#a5b4fc', borderRadius: [3, 3, 0, 0] },
        },
      ],
    }),
    [dates, deepData, lightData, remData, isMobile],
  );

  return (
    <ChartCard id="chart-sleep" title="睡眠时长" subtitle="深睡 / 浅睡 / REM 分布">
      <ReactEChartsCore
        echarts={echarts}
        option={option}
        style={{ height: isMobile ? 260 : 300, width: '100%' }}
        notMerge
        lazyUpdate
      />
    </ChartCard>
  );
}
