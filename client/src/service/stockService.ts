import { api } from './api';
import type { ApiResponse, ListParams, Paginated, Product, StockMovement, StockReason } from './types';

export const stockService = {
  adjust: async (id: string, body: { change: number; reason: StockReason; note?: string }) =>
    (await api.post<ApiResponse<Product>>(`/products/${id}/adjust`, body)).data,
  movements: async (id: string, params?: ListParams) =>
    (await api.get<Paginated<StockMovement>>(`/products/${id}/movements`, { params })).data,
};