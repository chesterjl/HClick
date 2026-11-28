// client/src/service/brandService.ts

import { api } from './api';
import type { ApiResponse, Brand, ListResponse } from './types';

export interface BrandInput { name: string }

export const brandService = {
  list: async () => (await api.get<ListResponse<Brand>>('/brands')).data,
  create: async (body: BrandInput) => (await api.post<ApiResponse<Brand>>('/brands', body)).data,
  update: async (id: string, body: BrandInput) => (await api.put<ApiResponse<Brand>>(`/brands/${id}`, body)).data,
  remove: async (id: string) => (await api.delete<{ success: boolean; message: string }>(`/brands/${id}`)).data,
};