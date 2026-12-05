// client/src/service/userService.ts

import { api } from './api';
import type { ApiResponse, ListParams, Paginated, User } from './types';

export interface CreateUserInput { name: string; email: string; password: string; confirmPassword: string }
export interface ResetPasswordInput { password: string; confirmPassword: string }

export const userService = {
  list: async (params?: ListParams) => (await api.get<Paginated<User>>('/users', { params })).data,
  create: async (body: CreateUserInput) => (await api.post<ApiResponse<User>>('/users', body)).data,
  resetPassword: async (id: string, body: ResetPasswordInput) => (await api.post<ApiResponse<User>>(`/users/${id}/reset-password`, body)).data,
  setStatus: async (id: string, body: { isActive: boolean; reason?: string }) => (await api.patch<ApiResponse<User>>(`/users/${id}/status`, body)).data,
  setRole: async (id: string, role: 'staff' | 'manager') => (await api.patch<ApiResponse<User>>(`/users/${id}/role`, { role })).data,
};
