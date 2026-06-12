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
import type { MetricSeries, BrushRange } from '@/types/health';
import ChartCard from './ChartCard';

echarts.use([ELineChart, GridComponent, TooltipComponent, DataZoomComponent, MarkLineComponent, CanvasRenderer]);

interface StepsLineChartProps {
  series: MetricSeries;
  brushRange: BrushRange | null;
  onBrush: (range: BrushRange | null) => void;
  onBrushReset: () => void;
  isMobile: boolean;
}

export default function StepsLineChart({ series, brushRange, onBrush, onBrushReset, isMobile }: StepsLineChartProps) {
  const chartRef = useRef<ReactEChartsCore>(null);

  const dates = useMemo(() => series.data.map((d) => d.timestamp), [series.data]);
  const values = useMemo(() => series.data.map((d) => d.value), [series.data]);

  const hasNull = useMemo(() => values.some((v) => v === null), [values]);

  const option = useMemo(
    () => ({
      tooltip: {
        trigger: 'axis' as const,
        formatter: (params: any) => {
          const p = Array.isArray(params) ? params[0] : params;
          const val = p.value;
          const display = val === null || val === undefined ? '无记录' : `${val} 步`;
          return `${p.axisValue}<br/>${p.marker} ${display}`;
        },
      },
      grid: { left: 50, right: 20, top: 20, bottom: isMobile ? 50 : 30 },
      xAxis: {
        type: 'category' as const,
        data: dates,
        axisLabel: {
          fontSize: 10,
          formatter: (v: string) => v.slice(5),
          rotate: isMobile ? 45 : 0,
        },
        boundaryGap: false,
      },
      yAxis: {
        type: 'value' as const,
        name: '步',
        nameTextStyle: { fontSize: 11, color: '#94a3b8' },
        splitLine: { lineStyle: { type: 'dashed' as const, color: '#e2e8f0' } },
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
            data: [{ yAxis: 8000, label: { formatter: '目标 8000步', fontSize: 10, color: '#f59e0b' } }],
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
    [dates, values, hasNull, isMobile, brushRange],
  );

  const handleEvents = useMemo(
    () => ({
      datazoom: (params: any) => {
        const chart = chartRef.current?.getEchartsInstance();
        if (!chart) return;
        const opt = chart.getOption();
        const dz = opt.dataZoom as any[];
        if (!dz || dz.length === 0) return;
        const start = dz[0].start;
        const end = dz[0].end;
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
