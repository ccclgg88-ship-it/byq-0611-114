import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { calcCompareRatio, formatCompareRatio } from '@/lib/healthUtils';

interface KPICardProps {
  label: string;
  value: string | number;
  previous: number;
  current: number;
  unit: string;
  icon: React.ReactNode;
  chartId: string;
}

export default function KPICard({ label, value, previous, current, unit, icon, chartId }: KPICardProps) {
  const ratio = calcCompareRatio(current, previous);
  const formatted = formatCompareRatio(ratio);
  const isUp = ratio !== null && ratio > 0;
  const isDown = ratio !== null && ratio < 0;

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
        'flex w-full cursor-pointer flex-col gap-2 rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm transition-all hover:border-emerald-300 hover:shadow-md',
      )}
    >
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-sm text-slate-500">
          {icon}
          {label}
        </span>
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
      <div className="flex items-baseline gap-1">
        <span className="text-2xl font-bold tabular-nums text-slate-800">{value}</span>
        <span className="text-xs text-slate-400">{unit}</span>
      </div>
    </button>
  );
}
