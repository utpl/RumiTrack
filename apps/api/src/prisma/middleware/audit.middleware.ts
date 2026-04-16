import { PrismaClient, Prisma, AuditAction } from '@prisma/client';
import { auditStorage } from '../../common/audit-context'; // Importar

const AUDITABLE_MODELS = ['Product', 'Brand', 'Category', 'User', 'StockEntry', 'StockMovement'];

export function auditMiddleware(prisma: PrismaClient) {
    return async (params: Prisma.MiddlewareParams, next: (params: Prisma.MiddlewareParams) => Promise<any>) => {
        const { model, action, args } = params;

        if (!model || !AUDITABLE_MODELS.includes(model)) {
            return next(params);
        }

        if (action === 'findUnique' || action === 'findFirst' || action === 'findMany' || action === 'count') {
            return next(params);
        }

        // Obtener contexto del usuario actual (lo seteó el JWT Guard)
        const auditContext = auditStorage.getStore();

        let oldData = null;
        if ((action === 'update' || action === 'delete') && args?.where) {
            try {
                const prismaModel = (prisma as any)[model.toLowerCase()];
                if (prismaModel) {
                    oldData = await prismaModel.findUnique({
                        where: args.where,
                    });
                }
            } catch (e) { }
        }

        const result = await next(params);

        let auditAction: AuditAction;
        if (action === 'create') auditAction = 'CREATE';
        else if (action === 'update') auditAction = 'UPDATE';
        else if (action === 'delete') auditAction = 'DELETE';
        else if (action === 'upsert') auditAction = result?.createdAt === result?.updatedAt ? 'CREATE' : 'UPDATE';
        else return result;

        try {
            const tenantId = auditContext?.tenantId || args?.data?.tenantId || oldData?.tenantId || result?.tenantId;
            // AHORA SÍ: Usar el userId real del contexto, no 'system'
            const userId = auditContext?.userId || 'system';

            if (tenantId && result?.id) {
                await prisma.auditLog.create({
                    data: {
                        tenantId,
                        userId, // ← Ahora guarda el ID real del usuario autenticado
                        action: auditAction,
                        entityType: model,
                        entityId: result.id,
                        oldValue: oldData ? oldData : Prisma.JsonNull,
                        newValue: result ? result : Prisma.JsonNull,
                    },
                });

                // Log opcional para desarrollo
                console.log(`📝 Audit: ${userId} ${auditAction} ${model} ${result.id}`);
            }
        } catch (error) {
            console.error('❌ Error audit log:', error);
        }

        return result;
    };
}