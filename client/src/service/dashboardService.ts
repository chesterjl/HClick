// client/src/service/dashboardService.ts

import { api } from './api';
import type { DashboardData } from './types';

export const dashboardService = {
  get: async () => (await api.get<{ success: boolean; data: DashboardData }>('/dashboard')).data.data,
};