// client/src/service/categoryService.ts

import { api } from './api';
import type { ApiResponse, Category, ListResponse } from './types';

export interface CategoryInput {
  name: string;
}

export const categoryService = {
  list: async () => (await api.get<ListResponse<Category>>('/categories')).data,
  create: async (body: CategoryInput) => (await api.post<ApiResponse<Category>>('/categories', body)).data,
  update: async (id: string, body: CategoryInput) => (await api.put<ApiResponse<Category>>(`/categories/${id}`, body)).data,
  remove: async (id: string) => (await api.delete<{ success: boolean; message: string }>(`/categories/${id}`)).data,
};
