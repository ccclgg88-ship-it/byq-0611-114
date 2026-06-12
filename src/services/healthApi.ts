import type { Granularity, HealthMetricsResponse, SeedPoint } from '@/types/health';

const API_BASE = '/api/health';

export async function fetchHealthMetrics(
  granularity: Granularity,
  from?: string,
  to?: string,
  timeoutMs: number = 8000,
): Promise<HealthMetricsResponse> {
  const params = new URLSearchParams({ granularity });
  if (from) params.set('from', from);
  if (to) params.set('to', to);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${API_BASE}/metrics?${params.toString()}`, {
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Request failed');
    return json.data as HealthMetricsResponse;
  } catch (err) {
    clearTimeout(timer);
    if ((err as Error).name === 'AbortError') {
      throw new Error('TIMEOUT');
    }
    throw err;
  }
}

export async function fetchRawSeedData(): Promise<SeedPoint[]> {
  const res = await fetch(`${API_BASE}/raw`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  if (!json.success) throw new Error(json.error || 'Request failed');
  return json.data as SeedPoint[];
}
