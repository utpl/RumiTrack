import { AsyncLocalStorage } from 'async_hooks';

export interface AuditContext {
    userId: string;
    tenantId: string;
    email?: string;
}

export const auditStorage = new AsyncLocalStorage<AuditContext>();