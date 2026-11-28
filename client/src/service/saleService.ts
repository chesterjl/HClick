// client/src/service/saleService.ts

import { api } from './api';
import type { ApiResponse, ListParams, Paginated, Sale, SaleDetail, SaleReturnItem } from './types';

export interface SaleInput {
  customerName?: string;
  paymentMethod?: Sale['paymentMethod'];
  items: { productId: string; quantity: number }[]; // prices come from the product on the server
}

export interface SaleReturnInput {
  items: { productId: string; quantity: number }[];
  reason?: string;
  restock: boolean; // false for damaged goods: refund without adding stock back
}

// No update/delete: sales are an immutable record
export const saleService = {
  list: async (params?: ListParams) => (await api.get<Paginated<Sale>>('/sales', { params })).data,
  get: async (id: string) => (await api.get<{ success: boolean; data: SaleDetail }>(`/sales/${id}`)).data,
  create: async (body: SaleInput) => (await api.post<ApiResponse<Sale>>('/sales', body)).data,
  createReturn: async (id: string, body: SaleReturnInput) =>
    (await api.post<ApiResponse<{ items: SaleReturnItem[]; totalRefund: number }>>(`/sales/${id}/returns`, body)).data,
};
