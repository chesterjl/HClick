// client/src/service/purchaseService.ts

import { api } from './api';
import type { ApiResponse, ListParams, Paginated, Purchase, PurchaseDetail } from './types';

export interface PurchaseInput {
  supplierId: string;
  referenceNo?: string; // backend generates one if omitted
  purchaseDate?: string;
  notes?: string;
  items: { productId: string; quantity: number; unitCost: number }[];
}

// No update/delete: the backend treats purchases as a stock record
export const purchaseService = {
  list: async (params?: ListParams) => (await api.get<Paginated<Purchase>>('/purchases', { params })).data,
  get: async (id: string) => (await api.get<{ success: boolean; data: PurchaseDetail }>(`/purchases/${id}`)).data,
  create: async (body: PurchaseInput) => (await api.post<ApiResponse<Purchase>>('/purchases', body)).data,
};
