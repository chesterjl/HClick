// client/src/service/auditService.ts

import { api } from './api';
import type { AuditLog, ListParams, Paginated } from './types';

export const auditService = {
  list: async (params?: ListParams) => (await api.get<Paginated<AuditLog>>('/audit-logs', { params })).data,
};