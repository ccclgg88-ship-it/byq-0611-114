import type { HealthGoals } from '@/types/health';

const API_BASE = '/api/health';

export interface GoalsResponse {
  goals: HealthGoals;
  defaults: HealthGoals;
}

export async function fetchGoals(): Promise<GoalsResponse> {
  const res = await fetch(`${API_BASE}/goals`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  if (!json.success) throw new Error(json.error || 'Request failed');
  return json.data as GoalsResponse;
}

export async function updateGoals(goals: HealthGoals): Promise<GoalsResponse> {
  const res = await fetch(`${API_BASE}/goals`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ goals }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  if (!json.success) throw new Error(json.error || 'Request failed');
  return json.data as GoalsResponse;
}

export async function resetGoalsToDefault(): Promise<GoalsResponse> {
  const res = await fetch(`${API_BASE}/goals`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reset: true }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  if (!json.success) throw new Error(json.error || 'Request failed');
  return json.data as GoalsResponse;
}
