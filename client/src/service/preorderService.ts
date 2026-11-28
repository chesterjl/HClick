// client/src/service/preorderService.ts

import { api } from './api';
import type { ApiResponse, ListParams, Paginated, Preorder } from './types';

export interface PreorderInput {
  supplierId: string;
  expectedDate?: string;
  notes?: string;
  items: { productId: string; quantity: number; unitCost: number }[];
}

// Status only moves pending -> received | cancelled (final); "received" adds stock on the server
export const preorderService = {
  list: async (params?: ListParams) => (await api.get<Paginated<Preorder>>('/preorders', { params })).data,
  create: async (body: PreorderInput) => (await api.post<ApiResponse<Preorder>>('/preorders', body)).data,
  setStatus: async (id: string, status: 'received' | 'cancelled') =>
    (await api.patch<ApiResponse<Preorder>>(`/preorders/${id}/status`, { status })).data,
};
