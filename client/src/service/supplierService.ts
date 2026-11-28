// client/src/service/supplierService.ts

import { api } from './api';
import type { ApiResponse, ListParams, ListResponse, Supplier } from './types';

export interface SupplierInput {
  name: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  address?: string;
  isActive?: boolean;
}

export const supplierService = {
  list: async (params?: ListParams) => (await api.get<ListResponse<Supplier>>('/suppliers', { params })).data,
  create: async (body: SupplierInput) => (await api.post<ApiResponse<Supplier>>('/suppliers', body)).data,
  update: async (id: string, body: SupplierInput) => (await api.put<ApiResponse<Supplier>>(`/suppliers/${id}`, body)).data,
  remove: async (id: string) => (await api.delete<{ success: boolean; message: string }>(`/suppliers/${id}`)).data,
};
