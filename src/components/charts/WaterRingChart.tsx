import { useMemo } from 'react';
import ReactEChartsCore from 'echarts-for-react/lib/core';
import * as echarts from 'echarts/core';
import { GaugeChart } from 'echarts/charts';
import { TooltipComponent, TitleComponent } from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';
import type { SeedPoint } from '@/types/health';
import { avgNonNull } from '@/lib/healthUtils';
import ChartCard from './ChartCard';

echarts.use([GaugeChart, TooltipComponent, TitleComponent, CanvasRenderer]);

interface WaterRingChartProps {
  points: SeedPoint[];
  isMobile: boolean;
}

const TARGET_WATER = 2000;

export default function WaterRingChart({ points, isMobile }: WaterRingChartProps) {
  const avgWater = useMemo(() => Math.round(avgNonNull(points.map((p) => p.waterMl))), [points]);
  const percent = useMemo(() => Math.min(100, Math.round((avgWater / TARGET_WATER) * 100)), [avgWater]);

  const option = useMemo(
    () => ({
      tooltip: {
        trigger: 'item' as const,
        formatter: () => {
          const hasData = points.some((p) => p.waterMl !== null);
          if (!hasData) return '无记录';
          return `日均饮水: <b>${avgWater} ml</b><br/>目标: ${TARGET_WATER} ml<br/>完成率: <b>${percent}%</b>`;
        },
      },
      series: [
        {
          type: 'gauge' as const,
          startAngle: 90,
          endAngle: -270,
          pointer: { show: false },
          progress: {
            show: true,
            overlap: false,
            roundCap: true,
            clip: false,
            itemStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
                { offset: 0, color: '#38bdf8' },
                { offset: 1, color: '#0ea5e9' },
              ]),
            },
          },
          axisLine: {
            lineStyle: {
              width: 18,
              color: [[1, '#e2e8f0']],
            },
          },
          splitLine: { show: false },
          axisTick: { show: false },
          axisLabel: { show: false },
          data: [
            {
              value: percent,
              detail: {
                valueAnimation: true,
                offsetCenter: ['0%', '0%'],
                fontSize: isMobile ? 28 : 32,
                fontWeight: 'bold' as const,
                color: '#0f172a',
                formatter: `{value}%`,
              },
            },
          ],
          detail: {
            width: 50,
            height: 14,
            fontSize: 14,
            color: '#64748b',
            borderColor: 'auto',
            borderWidth: 0,
            formatter: '',
          },
        },
      ],
      graphic: [
        {
          type: 'text' as const,
          left: 'center',
          bottom: isMobile ? '18%' : '22%',
          style: {
            text: '日均饮水',
            fontSize: isMobile ? 12 : 13,
            fill: '#94a3b8',
            textAlign: 'center',
          },
        },
        {
          type: 'text' as const,
          left: 'center',
          bottom: isMobile ? '8%' : '12%',
          style: {
            text: `${avgWater} / ${TARGET_WATER} ml`,
            fontSize: isMobile ? 11 : 12,
            fill: '#64748b',
            textAlign: 'center',
            fontStyle: 'normal',
          },
        },
      ],
    }),
    [percent, avgWater, isMobile, points],
  );

  return (
    <ChartCard id="chart-water" title="饮水达标率" subtitle="日均饮水量 / 目标 2000ml">
      <ReactEChartsCore
        echarts={echarts}
        option={option}
        style={{ height: isMobile ? 220 : 260, width: '100%' }}
        notMerge
        lazyUpdate
      />
    </ChartCard>
  );
}
