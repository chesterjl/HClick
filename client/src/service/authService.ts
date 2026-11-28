// client/src/service/authService.ts

import { api } from './api';
import type { AuthResponse } from './types';

export const authService = {
  login: async (body: { email: string; password: string }) =>
    (await api.post<AuthResponse>('/login', body)).data,

  register: async (body: { name: string; email: string; password: string; phone?: string }) =>
    (await api.post<AuthResponse>('/register', body)).data,

  
  changePassword: async (body: { currentPassword: string; newPassword: string; confirmPassword: string }) =>
    (await api.post<AuthResponse>('/change-password', body)).data,
};
