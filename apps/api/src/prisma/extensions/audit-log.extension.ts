import { Prisma } from '@prisma/client';

// Modelos que se auditan
const AUDIT_MODELS = ['Product', 'Brand', 'Category', 'StockEntry', 'User'] as const;

type AuditModel = typeof AUDIT_MODELS[number];

export const auditLogExtension = Prisma.defineExtension((prisma) => {
  return prisma.$extends({
    query: {
      $allModels: {
        async create({ args, query, model, operation }) {
          const result = await query(args);
          
          if (AUDIT_MODELS.includes(model as AuditModel) && operation === 'create') {
            // Aquí se podría registrar el create en AuditLog
            console.log(`[AUDIT] ${model} created: ${result.id}`);
          }
          return result;
        },
        
        async update({ args, query, model, operation }) {
          // Obtener el valor viejo antes de actualizar
          let oldValue = null;
          if (AUDIT_MODELS.includes(model as AuditModel)) {
            const oldRecord = await (prisma as any)[model.toLowerCase()].findUnique({
              where: args.where,
            });
            oldValue = oldRecord;
          }
          
          const result = await query(args);
          
          if (AUDIT_MODELS.includes(model as AuditModel) && operation === 'update') {
            console.log(`[AUDIT] ${model} updated: ${result.id}`, { oldValue, newValue: result });
          }
          return result;
        },
        
        async delete({ args, query, model, operation }) {
          let oldValue = null;
          if (AUDIT_MODELS.includes(model as AuditModel)) {
            const oldRecord = await (prisma as any)[model.toLowerCase()].findUnique({
              where: args.where,
            });
            oldValue = oldRecord;
          }
          
          const result = await query(args);
          
          if (AUDIT_MODELS.includes(model as AuditModel) && operation === 'delete') {
            console.log(`[AUDIT] ${model} deleted: ${result?.id || args.where.id}`, { oldValue });
          }
          return result;
        },
      },
    },
  });
});
