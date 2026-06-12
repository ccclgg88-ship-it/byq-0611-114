import { TrendingUp, TrendingDown, Minus, CheckCircle2, XCircle, HelpCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { calcCompareRatio, formatCompareRatio } from '@/lib/healthUtils';
import { formatGoalProgress } from '@/lib/goalUtils';
import type { GoalStatus } from '@/types/health';

interface KPICardProps {
  label: string;
  value: string | number;
  previous: number;
  current: number;
  unit: string;
  icon: React.ReactNode;
  chartId: string;
  goalStatus?: GoalStatus;
}

export default function KPICard({
  label,
  value,
  previous,
  current,
  unit,
  icon,
  chartId,
  goalStatus,
}: KPICardProps) {
  const ratio = calcCompareRatio(current, previous);
  const formatted = formatCompareRatio(ratio);
  const isUp = ratio !== null && ratio > 0;
  const isDown = ratio !== null && ratio < 0;

  const achieved = goalStatus?.achieved;
  const progress = goalStatus?.progress;
  const goalLabel = goalStatus
    ? achieved === true
      ? '已达标'
      : achieved === false
        ? '未达标'
        : '无数据'
    : null;

  const handleClick = () => {
    const el = document.getElementById(chartId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={cn(
        'flex w-full cursor-pointer flex-col gap-2 rounded-xl border bg-white p-4 text-left shadow-sm transition-all hover:border-emerald-300 hover:shadow-md',
        achieved === true ? 'border-emerald-200' : achieved === false ? 'border-rose-200' : 'border-slate-200',
      )}
    >
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-sm text-slate-500">
          {icon}
          {label}
        </span>
        <div className="flex items-center gap-1.5">
          {goalStatus && (
            <span
              className={cn(
                'inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-medium',
                achieved === true && 'bg-emerald-50 text-emerald-600',
                achieved === false && 'bg-rose-50 text-rose-600',
                achieved === null && 'bg-slate-50 text-slate-400',
              )}
              title={
                goalStatus
                  ? `目标：${goalStatus.goal}${goalStatus.unit}（${goalStatus.direction === 'gte' ? '≥' : '≤'}）`
                  : undefined
              }
            >
              {achieved === true && <CheckCircle2 className="h-3 w-3" />}
              {achieved === false && <XCircle className="h-3 w-3" />}
              {achieved === null && <HelpCircle className="h-3 w-3" />}
              {goalLabel}
            </span>
          )}
          <span
            className={cn(
              'inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-medium',
              isUp && 'bg-emerald-50 text-emerald-600',
              isDown && 'bg-rose-50 text-rose-600',
              ratio === null && 'bg-slate-50 text-slate-400',
            )}
          >
            {isUp && <TrendingUp className="h-3 w-3" />}
            {isDown && <TrendingDown className="h-3 w-3" />}
            {ratio === null && <Minus className="h-3 w-3" />}
            {formatted}
          </span>
        </div>
      </div>

      <div className="flex items-baseline gap-1">
        <span className="text-2xl font-bold tabular-nums text-slate-800">{value}</span>
        <span className="text-xs text-slate-400">{unit}</span>
        {goalStatus && (
          <span className="ml-auto text-xs text-slate-400">
            目标 {goalStatus.goal}
            {goalStatus.unit}
          </span>
        )}
      </div>

      {goalStatus && progress !== null && progress !== undefined && (
        <div>
          <div className="mb-1 flex items-center justify-between text-[11px] text-slate-400">
            <span>
              {goalStatus.direction === 'gte' ? '完成进度' : '控制进度'}
            </span>
            <span className="tabular-nums text-slate-500">
              {formatGoalProgress(progress)}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={cn(
                'h-full rounded-full transition-all',
                achieved === true ? 'bg-emerald-500' : 'bg-amber-400',
              )}
              style={{ width: `${Math.max(Math.min(progress * 100, 100), 2)}%` }}
            />
          </div>
        </div>
      )}
    </button>
  );
}
