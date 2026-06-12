import { useMemo, useRef, useCallback } from 'react';
import ReactEChartsCore from 'echarts-for-react/lib/core';
import * as echarts from 'echarts/core';
import { LineChart as ELineChart } from 'echarts/charts';
import {
  GridComponent,
  TooltipComponent,
  DataZoomComponent,
  MarkLineComponent,
} from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import type { MetricSeries, BrushRange, Granularity } from '@/types/health';
import ChartCard from './ChartCard';

echarts.use([ELineChart, GridComponent, TooltipComponent, DataZoomComponent, MarkLineComponent, CanvasRenderer]);

interface StepsLineChartProps {
  series: MetricSeries;
  brushRange: BrushRange | null;
  onBrush: (range: BrushRange | null) => void;
  onBrushReset: () => void;
  isMobile: boolean;
  granularity: Granularity;
}

export default function StepsLineChart({
  series,
  brushRange,
  onBrush,
  onBrushReset,
  isMobile,
  granularity,
}: StepsLineChartProps) {
  const chartRef = useRef<ReactEChartsCore>(null);

  const dates = useMemo(() => series.data.map((d) => d.timestamp), [series.data]);
  const values = useMemo(() => series.data.map((d) => d.value), [series.data]);

  const targetSteps = useMemo(() => {
    if (granularity === 'day') return 8000;
    if (granularity === 'week') return 8000 * 7;
    return 8000 * 30;
  }, [granularity]);

  const targetLabel = useMemo(() => {
    if (granularity === 'day') return '目标 8000步';
    if (granularity === 'week') return '目标 5.6万步/周';
    return '目标 24万步/月';
  }, [granularity]);

  const xAxisFormatter = useMemo(() => {
    if (granularity === 'day') return (v: string) => v.slice(5);
    if (granularity === 'week') return (v: string) => `${v.slice(5).replace('-', '/')}周`;
    return (v: string) => `${v.slice(0, 7).replace('-', '/')}`;
  }, [granularity]);

  const option = useMemo(
    () => ({
      tooltip: {
        trigger: 'axis' as const,
        formatter: (params: unknown) => {
          const arr = Array.isArray(params) ? params : [params];
          if (arr.length === 0) return '';
          const p = arr[0] as { axisValue?: string; marker?: string; value?: number | null };
          const val = p.value;
          const display =
            val === null || val === undefined
              ? '无记录'
              : `${val.toLocaleString()} 步`;
          return `${p.axisValue || ''}<br/>${p.marker || ''} ${display}`;
        },
      },
      grid: { left: 60, right: 20, top: 20, bottom: isMobile ? 50 : 30 },
      xAxis: {
        type: 'category' as const,
        data: dates,
        axisLabel: {
          fontSize: 10,
          formatter: xAxisFormatter,
          rotate: isMobile ? 45 : 0,
        },
        boundaryGap: false,
      },
      yAxis: {
        type: 'value' as const,
        name: '步',
        nameTextStyle: { fontSize: 11, color: '#94a3b8' },
        splitLine: { lineStyle: { type: 'dashed' as const, color: '#e2e8f0' } },
        axisLabel: {
          formatter: (v: number) => {
            if (v >= 10000) return `${(v / 10000).toFixed(0)}万`;
            return String(v);
          },
        },
      },
      series: [
        {
          type: 'line' as const,
          data: values,
          smooth: true,
          symbol: 'circle',
          symbolSize: 4,
          connectNulls: false,
          lineStyle: { width: 2, color: '#10b981' },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(16,185,129,0.25)' },
              { offset: 1, color: 'rgba(16,185,129,0.02)' },
            ]),
          },
          itemStyle: { color: '#10b981' },
          markLine: {
            silent: true,
            symbol: 'none' as const,
            lineStyle: { color: '#f59e0b', type: 'dashed' as const, width: 1 },
            data: [
              {
                yAxis: targetSteps,
                label: { formatter: targetLabel, fontSize: 10, color: '#f59e0b' },
              },
            ],
          },
        },
      ],
      dataZoom: brushRange
        ? undefined
        : [
            {
              type: 'inside' as const,
              xAxisIndex: 0,
              start: 0,
              end: 100,
            },
          ],
    }),
    [dates, values, isMobile, brushRange, targetSteps, targetLabel, xAxisFormatter],
  );

  const handleEvents = useMemo(
    () => ({
      datazoom: (_params: unknown) => {
        const chart = chartRef.current?.getEchartsInstance();
        if (!chart) return;
        const opt = chart.getOption() as { dataZoom?: Array<{ start?: number; end?: number }> };
        const dz = opt.dataZoom;
        if (!dz || dz.length === 0) return;
        const start = dz[0].start;
        const end = dz[0].end;
        if (start === undefined || end === undefined) return;
        if (start === 0 && end === 100) {
          onBrush(null);
          return;
        }
        const totalLen = dates.length;
        const startIdx = Math.round((start / 100) * totalLen);
        const endIdx = Math.round((end / 100) * totalLen) - 1;
        if (startIdx >= 0 && endIdx < totalLen && startIdx <= endIdx) {
          onBrush({ from: dates[startIdx], to: dates[endIdx] });
        }
      },
    }),
    [dates, onBrush],
  );

  const handleDblClick = useCallback(() => {
    const chart = chartRef.current?.getEchartsInstance();
    if (chart) {
      chart.dispatchAction({ type: 'dataZoom', start: 0, end: 100 });
    }
    onBrushReset();
  }, [onBrushReset]);

  return (
    <ChartCard id="chart-steps" title="步数趋势" subtitle="拖拽缩放刷选 · 双击重置">
      <div onDoubleClick={handleDblClick}>
        <ReactEChartsCore
          ref={chartRef}
          echarts={echarts}
          option={option}
          onEvents={handleEvents}
          style={{ height: isMobile ? 260 : 300, width: '100%' }}
          notMerge
          lazyUpdate
        />
      </div>
    </ChartCard>
  );
}
