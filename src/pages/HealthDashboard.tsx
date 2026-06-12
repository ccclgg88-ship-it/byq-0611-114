import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  Footprints,
  Moon,
  Droplets,
  Heart,
  Download,
  RefreshCw,
  Calendar,
  CalendarDays,
  CalendarRange,
  Target,
} from 'lucide-react';
import html2canvas from 'html2canvas';
import type {
  Granularity,
  HealthMetricsResponse,
  SeedPoint,
  BrushRange,
  Summary,
  MetricSeries,
  GoalMetric,
  GoalStatus,
} from '@/types/health';
import { fetchHealthMetrics, fetchRawSeedData } from '@/services/healthApi';
import { useResponsive } from '@/hooks/useResponsive';
import { useBrushSync } from '@/hooks/useBrushSync';
import {
  buildSummary,
  aggregateByGranularity,
  filterByDateRange,
  getDateRangeForGranularity,
} from '@/lib/healthUtils';
import { buildGoalStatus, computeDailyCurrent } from '@/lib/goalUtils';
import { useGoals } from '@/store/useGoals';
import KPICard from '@/components/KPICard';
import { SkeletonDashboard, TimeoutError } from '@/components/Skeleton';
import StepsLineChart from '@/components/charts/StepsLineChart';
import SleepBarChart from '@/components/charts/SleepBarChart';
import WaterRingChart from '@/components/charts/WaterRingChart';
import CalendarHeatmap from '@/components/charts/CalendarHeatmap';
import HeartRateChart from '@/components/charts/HeartRateChart';
import AchievementCalendar from '@/components/charts/AchievementCalendar';
import GoalSettingModal from '@/components/GoalSettingModal';
import { cn } from '@/lib/utils';

type LoadState = 'idle' | 'loading' | 'success' | 'error' | 'timeout';

const TAB_OPTIONS: { key: Granularity; label: string; icon: React.ReactNode }[] = [
  { key: 'day', label: '日', icon: <Calendar className="h-4 w-4" /> },
  { key: 'week', label: '周', icon: <CalendarDays className="h-4 w-4" /> },
  { key: 'month', label: '月', icon: <CalendarRange className="h-4 w-4" /> },
];

export default function HealthDashboard() {
  const { isMobile } = useResponsive();
  const dashboardRef = useRef<HTMLDivElement>(null);

  const [granularity, setGranularity] = useState<Granularity>('day');
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [metricsData, setMetricsData] = useState<HealthMetricsResponse | null>(null);
  const [allSeedPoints, setAllSeedPoints] = useState<SeedPoint[]>([]);
  const [goalModalOpen, setGoalModalOpen] = useState(false);

  const { goals, init: initGoals } = useGoals();

  const stepsSeries = useMemo((): MetricSeries => {
    const found = metricsData?.series.find((s) => s.metric === 'steps');
    return found || { metric: 'steps', unit: '步', data: [] };
  }, [metricsData]);

  const {
    brushRange,
    resetBrush,
    filteredSeries,
    getFilteredSummary,
    validateAndSetBrushRange,
  } = useBrushSync(
    metricsData ? [stepsSeries] : [],
    allSeedPoints,
    granularity,
  );

  const filteredStepsSeries = useMemo((): MetricSeries => {
    const found = filteredSeries.find((s) => s.metric === 'steps');
    return found || { metric: 'steps', unit: '步', data: [] };
  }, [filteredSeries]);

  const displaySummary: Summary | null = useMemo(() => {
    if (!metricsData) return null;

    if (!brushRange) {
      return metricsData.summary;
    }

    const { currentPoints, previousPoints } = getFilteredSummary();
    return buildSummary(currentPoints, previousPoints);
  }, [metricsData, brushRange, getFilteredSummary]);

  const displayPoints: SeedPoint[] = useMemo(() => {
    if (allSeedPoints.length === 0) return [];

    if (brushRange) {
      const raw = filterByDateRange(allSeedPoints, brushRange.from, brushRange.to);
      return aggregateByGranularity(raw, granularity);
    }

    const { from, to } = getDateRangeForGranularity(granularity);
    const raw = filterByDateRange(allSeedPoints, from, to);
    return aggregateByGranularity(raw, granularity);
  }, [allSeedPoints, brushRange, granularity]);

  const dailyPoints: SeedPoint[] = useMemo(() => {
    if (allSeedPoints.length === 0) return [];

    if (brushRange) {
      return filterByDateRange(allSeedPoints, brushRange.from, brushRange.to);
    }

    const { from, to } = getDateRangeForGranularity(granularity);
    return filterByDateRange(allSeedPoints, from, to);
  }, [allSeedPoints, brushRange, granularity]);

  const goalStatuses = useMemo<Record<GoalMetric, GoalStatus | null>>(() => {
    const empty: Record<GoalMetric, GoalStatus | null> = {
      steps: null,
      sleepHours: null,
      waterMl: null,
      heartRateResting: null,
      heartRateActive: null,
    };
    if (!displaySummary || dailyPoints.length === 0) return empty;

    const metrics: GoalMetric[] = ['steps', 'sleepHours', 'waterMl', 'heartRateResting', 'heartRateActive'];
    const out: Record<GoalMetric, GoalStatus | null> = { ...empty };
    for (const m of metrics) {
      const dailyAvg = computeDailyCurrent(dailyPoints, m, granularity);
      out[m] = buildGoalStatus(dailyAvg, m, goals);
    }
    return out;
  }, [displaySummary, dailyPoints, granularity, goals]);

  const loadData = useCallback(async () => {
    setLoadState('loading');
    try {
      const [metrics, raw] = await Promise.all([
        fetchHealthMetrics(granularity),
        fetchRawSeedData(),
        initGoals(),
      ]);
      setMetricsData(metrics);
      setAllSeedPoints(raw);
      setLoadState('success');
      resetBrush();
    } catch (err) {
      if ((err as Error).message === 'TIMEOUT') {
        setLoadState('timeout');
      } else {
        setLoadState('error');
      }
    }
  }, [granularity, resetBrush, initGoals]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleTabChange = (key: Granularity) => {
    if (key === granularity) return;
    setGranularity(key);
  };

  const handleBrush = useCallback(
    (range: BrushRange | null) => {
      if (!range) {
        resetBrush();
        return;
      }
      validateAndSetBrushRange(range);
    },
    [resetBrush, validateAndSetBrushRange],
  );

  const handleExportPNG = useCallback(async () => {
    if (!dashboardRef.current) return;
    try {
      const canvas = await html2canvas(dashboardRef.current, {
        scale: 2,
        backgroundColor: '#f8fafc',
        useCORS: true,
        logging: false,
      });
      const link = document.createElement('a');
      link.download = `health-dashboard-${granularity}-${new Date().toISOString().split('T')[0]}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch {
      alert('导出失败，请重试');
    }
  }, [granularity]);

  if (loadState === 'loading') {
    return <SkeletonDashboard />;
  }

  if (loadState === 'timeout') {
    return <TimeoutError onRetry={loadData} />;
  }

  if (loadState === 'error') {
    return (
      <div className="flex h-96 flex-col items-center justify-center gap-4 text-slate-500">
        <div className="text-6xl">😕</div>
        <p className="text-lg font-medium">数据加载失败</p>
        <p className="text-sm text-slate-400">请稍后重试</p>
        <button
          type="button"
          onClick={loadData}
          className="mt-2 rounded-lg bg-emerald-500 px-6 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-600"
        >
          重新加载
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div ref={dashboardRef} className="mx-auto max-w-7xl p-4 md:p-6">
        <header className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-800 md:text-2xl">健康管理 · 数据看板</h1>
            <p className="mt-1 text-sm text-slate-500">
              步数 · 睡眠 · 饮水 · 心率 · 日/周/月趋势分析
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setGoalModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 transition-colors hover:bg-slate-50"
            >
              <Target className="h-4 w-4 text-amber-500" />
              目标设置
            </button>
            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 transition-colors hover:bg-slate-50"
            >
              <RefreshCw className="h-4 w-4" />
              刷新
            </button>
            <button
              type="button"
              onClick={handleExportPNG}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-600"
            >
              <Download className="h-4 w-4" />
              导出 PNG
            </button>
          </div>
        </header>

        <div className="mb-5 inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          {TAB_OPTIONS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => handleTabChange(tab.key)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium transition-all',
                granularity === tab.key
                  ? 'bg-emerald-500 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-50',
              )}
            >
              {tab.icon}
              {tab.label}视图
            </button>
          ))}
        </div>

        {brushRange && (
          <div className="mb-4 flex items-center justify-between rounded-lg bg-blue-50 px-4 py-2.5 text-sm text-blue-700">
            <span>
              已选区间：<b>{brushRange.from}</b> 至 <b>{brushRange.to}</b> · 图表数据已联动
            </span>
            <button
              type="button"
              onClick={resetBrush}
              className="text-blue-600 underline hover:text-blue-800"
            >
              重置
            </button>
          </div>
        )}

        {displaySummary && (
          <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
            <KPICard
              label="步数"
              value={displaySummary.steps.current.toLocaleString()}
              current={displaySummary.steps.current}
              previous={displaySummary.steps.previous}
              unit="步"
              icon={<Footprints className="h-4 w-4 text-emerald-500" />}
              chartId="chart-steps"
              goalStatus={goalStatuses.steps ?? undefined}
            />
            <KPICard
              label="睡眠"
              value={displaySummary.sleepHours.current.toFixed(1)}
              current={displaySummary.sleepHours.current}
              previous={displaySummary.sleepHours.previous}
              unit="小时/日"
              icon={<Moon className="h-4 w-4 text-indigo-500" />}
              chartId="chart-sleep"
              goalStatus={goalStatuses.sleepHours ?? undefined}
            />
            <KPICard
              label="饮水"
              value={displaySummary.waterMl.current.toLocaleString()}
              current={displaySummary.waterMl.current}
              previous={displaySummary.waterMl.previous}
              unit="ml/日"
              icon={<Droplets className="h-4 w-4 text-sky-500" />}
              chartId="chart-water"
              goalStatus={goalStatuses.waterMl ?? undefined}
            />
            <KPICard
              label="静息心率"
              value={displaySummary.heartRateResting.current}
              current={displaySummary.heartRateResting.current}
              previous={displaySummary.heartRateResting.previous}
              unit="bpm"
              icon={<Heart className="h-4 w-4 text-rose-500" />}
              chartId="chart-heart"
              goalStatus={goalStatuses.heartRateResting ?? undefined}
            />
          </div>
        )}

        <div className={cn('grid gap-4', isMobile ? 'grid-cols-1' : 'grid-cols-2')}>
          <StepsLineChart
            series={filteredStepsSeries}
            brushRange={brushRange}
            onBrush={handleBrush}
            onBrushReset={resetBrush}
            isMobile={isMobile}
            granularity={granularity}
          />

          <SleepBarChart
            points={displayPoints}
            granularity={granularity}
            isMobile={isMobile}
          />

          <WaterRingChart points={displayPoints} isMobile={isMobile} />

          <CalendarHeatmap points={dailyPoints} isMobile={isMobile} />

          <AchievementCalendar points={dailyPoints} goals={goals} isMobile={isMobile} />

          <HeartRateChart points={displayPoints} isMobile={isMobile} />
        </div>

        <footer className="mt-8 text-center text-xs text-slate-400">
          数据为 Mock 演示数据 · 共 {allSeedPoints.length} 天记录 · 双击折线图可重置刷选
        </footer>
      </div>

      <GoalSettingModal open={goalModalOpen} onClose={() => setGoalModalOpen(false)} />
    </div>
  );
}
