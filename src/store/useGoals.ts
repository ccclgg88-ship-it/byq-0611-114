import { create } from 'zustand';
import type { HealthGoals } from '@/types/health';
import { DEFAULT_GOALS } from '@/lib/goalUtils';
import { fetchGoals, updateGoals as apiUpdateGoals, resetGoalsToDefault } from '@/services/goalApi';

interface GoalsState {
  goals: HealthGoals;
  defaults: HealthGoals;
  loading: boolean;
  error: string | null;
  init: () => Promise<void>;
  updateGoals: (next: HealthGoals) => Promise<void>;
  resetGoals: () => Promise<void>;
}

export const useGoals = create<GoalsState>((set) => ({
  goals: { ...DEFAULT_GOALS },
  defaults: { ...DEFAULT_GOALS },
  loading: false,
  error: null,

  init: async () => {
    set({ loading: true, error: null });
    try {
      const data = await fetchGoals();
      set({ goals: data.goals, defaults: data.defaults, loading: false });
    } catch (err) {
      set({ error: (err as Error).message, loading: false });
    }
  },

  updateGoals: async (next: HealthGoals) => {
    set({ loading: true, error: null });
    try {
      const data = await apiUpdateGoals(next);
      set({ goals: data.goals, defaults: data.defaults, loading: false });
    } catch (err) {
      set({ error: (err as Error).message, loading: false });
      throw err;
    }
  },

  resetGoals: async () => {
    set({ loading: true, error: null });
    try {
      const data = await resetGoalsToDefault();
      set({ goals: data.goals, defaults: data.defaults, loading: false });
    } catch (err) {
      set({ error: (err as Error).message, loading: false });
      throw err;
    }
  },
}));
