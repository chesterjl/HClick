// client/src/service/authService.ts

import { api } from './api';
import type { ApiResponse, AuthResponse, User } from './types';

export const authService = {
  login: async (body: { email: string; password: string }) => (await api.post<AuthResponse>('/login', body)).data,
  changePassword: async (body: { currentPassword: string; newPassword: string; confirmPassword: string }) => (await api.post<AuthResponse>('/change-password', body)).data,
  updateProfile: async (body: { name: string; phone?: string }) => (await api.patch<ApiResponse<User>>('/profile', body)).data,
};
