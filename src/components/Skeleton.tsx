import { cn } from '@/lib/utils';

interface SkeletonProps {
  className?: string;
}

function SkeletonPulse({ className }: SkeletonProps) {
  return (
    <div
      className={cn('animate-pulse rounded-lg bg-slate-200', className)}
    />
  );
}

export function SkeletonDashboard() {
  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <SkeletonPulse className="h-8 w-48" />
        <SkeletonPulse className="h-9 w-64" />
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <SkeletonPulse key={i} className="h-24" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <SkeletonPulse key={i} className="h-72" />
        ))}
      </div>
    </div>
  );
}

interface TimeoutErrorProps {
  onRetry: () => void;
}

export function TimeoutError({ onRetry }: TimeoutErrorProps) {
  return (
    <div className="flex h-96 flex-col items-center justify-center gap-4 text-slate-500">
      <div className="text-6xl">⏱</div>
      <p className="text-lg font-medium">数据加载超时</p>
      <p className="text-sm text-slate-400">请求超过 8 秒未响应，请检查网络后重试</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-2 rounded-lg bg-emerald-500 px-6 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-600"
      >
        重新加载
      </button>
    </div>
  );
}
