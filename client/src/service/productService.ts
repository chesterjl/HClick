// client/src/service/productService.ts

import { api } from './api';
import type { ApiResponse, ListParams, Paginated, Product } from './types';

// create/update send multipart FormData (fields + optional "image" file)
export const productService = {
  list: async (params?: ListParams) => (await api.get<Paginated<Product>>('/products', { params })).data,
  create: async (form: FormData) => (await api.post<ApiResponse<Product>>('/products', form, { timeout: 120000 })).data,
  update: async (id: string, form: FormData) => (await api.put<ApiResponse<Product>>(`/products/${id}`, form , { timeout: 120000 })).data,
  remove: async (id: string) => (await api.delete<{ success: boolean; message: string }>(`/products/${id}`)).data,
};

// Loads every page (server caps one page at 100) for the sale/purchase dropdowns
export const listAllProducts = async () => {
  const all: Product[] = [];
  for (let page = 1, pages = 1; page <= pages; page++) {
    const res = await productService.list({ page, limit: 100 });
    all.push(...res.data);
    pages = res.totalPages;
  }
  return all;
};