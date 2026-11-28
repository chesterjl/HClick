// client/src/service/reportService.ts

import { api } from './api';
import type { InventoryReport, ListParams, ReturnsReport, StaffReport } from './types';

const get = async <T,>(path: string, params?: ListParams) =>
  (await api.get<{ success: boolean; data: T }>(`/reports/${path}`, { params })).data.data;

export const reportService = {
  staff: (params: { from: string; to: string }) => get<StaffReport>('staff', params),
  inventory: (params?: ListParams) => get<InventoryReport>('inventory', params),
  returns: (params: ListParams) => get<ReturnsReport>('returns', params),
};
