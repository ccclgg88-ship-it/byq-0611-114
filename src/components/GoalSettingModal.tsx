import { useState, useEffect } from 'react';
import { X, RotateCcw, Target, CheckCircle2 } from 'lucide-react';
import type { HealthGoals, GoalMetric } from '@/types/health';
import { DEFAULT_GOALS, GOAL_META, validateGoals } from '@/lib/goalUtils';
import { useGoals } from '@/store/useGoals';
import { cn } from '@/lib/utils';

interface GoalSettingModalProps {
  open: boolean;
  onClose: () => void;
}

interface FieldProps {
  metric: GoalMetric;
  value: number;
  onChange: (v: number) => void;
  defaultValue: number;
  isDirty: boolean;
}

function FieldItem({ metric, value, onChange, defaultValue, isDirty }: FieldProps) {
  const meta = GOAL_META[metric];
  const isNegative = meta.direction === 'lte';

  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-slate-800">{meta.label}</span>
          <span
            className={cn(
              'rounded-full px-1.5 py-0.5 text-[10px] font-medium',
              isNegative ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600',
            )}
          >
            {isNegative ? '≤ 越低越好' : '≥ 越高越好'}
          </span>
          {isDirty && (
            <span className="text-[10px] text-amber-500">已修改</span>
          )}
        </div>
        <p className="mt-0.5 text-xs text-slate-400">
          默认值：{defaultValue} {meta.unit}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <input
          type="number"
          min={0.1}
          step={metric === 'sleepHours' ? 0.1 : 1}
          value={value}
          onChange={(e) => {
            const v = parseFloat(e.target.value);
            onChange(Number.isFinite(v) && v > 0 ? v : 0);
          }}
          className="w-28 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-right text-sm tabular-nums text-slate-800 focus:border-emerald-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-100"
        />
        <span className="w-10 text-xs text-slate-400">{meta.unit}</span>
      </div>
    </div>
  );
}

export default function GoalSettingModal({ open, onClose }: GoalSettingModalProps) {
  const { goals, defaults, updateGoals, resetGoals, loading } = useGoals();
  const [draft, setDraft] = useState<HealthGoals>(goals);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (open) {
      setDraft(goals);
      setError(null);
      setSaved(false);
    }
  }, [open, goals]);

  if (!open) return null;

  const metrics: GoalMetric[] = ['steps', 'sleepHours', 'waterMl', 'heartRateResting', 'heartRateActive'];

  const isDirty = metrics.some((m) => draft[m] !== goals[m]);
  const isValid = validateGoals(draft);

  const handleReset = async () => {
    try {
      await resetGoals();
      setDraft({ ...DEFAULT_GOALS });
      setError(null);
    } catch {
      setError('恢复默认失败，请重试');
    }
  };

  const handleSave = async () => {
    if (!isValid) {
      setError('所有目标必须为正数');
      return;
    }
    try {
      await updateGoals(draft);
      setSaved(true);
      setError(null);
      setTimeout(() => onClose(), 500);
    } catch {
      setError('保存失败，请重试');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-emerald-500" />
            <h2 className="text-base font-semibold text-slate-800">健康目标设置</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto px-5">
          {metrics.map((m) => (
            <div key={m} className={cn(m !== 'steps' && 'border-t border-slate-100')}>
              <FieldItem
                metric={m}
                value={draft[m]}
                defaultValue={defaults[m]}
                isDirty={draft[m] !== goals[m]}
                onChange={(v) => setDraft((prev) => ({ ...prev, [m]: v }))}
              />
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-2 border-t border-slate-100 bg-slate-50 px-5 py-4">
          {error && (
            <p className="text-xs text-rose-500">{error}</p>
          )}
          {saved && (
            <p className="flex items-center gap-1 text-xs text-emerald-600">
              <CheckCircle2 className="h-3.5 w-3.5" />
              保存成功
            </p>
          )}
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleReset}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-50"
            >
              <RotateCcw className="h-4 w-4" />
              恢复默认
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg px-4 py-2 text-sm text-slate-600 transition-colors hover:bg-slate-100"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={!isDirty || loading || !isValid}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? '保存中…' : '保存'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
