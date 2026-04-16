// apps/api/src/prisma/extensions/soft-delete.extension.ts
import { Prisma } from '@prisma/client';

const SOFT_DELETE_MODELS = ['Brand', 'Category', 'Product'] as const;
type SoftDeleteModel = typeof SOFT_DELETE_MODELS[number];

export const softDeleteExtension = Prisma.defineExtension({
  name: 'softDelete',
  model: {
    $allModels: {
      // Soft delete: actualiza deletedAt en lugar de borrar físicamente
      async softDelete<T>(this: T, where: any): Promise<T> {
        const context = Prisma.getExtensionContext(this);
        const modelName = (context as any).$name as string;

        if (!SOFT_DELETE_MODELS.includes(modelName as SoftDeleteModel)) {
          throw new Error(`Modelo ${modelName} no soporta soft delete`);
        }

        return (context as any).update({
          where,
          data: { deletedAt: new Date() },
        });
      },

      // Restaurar un registro eliminado lógicamente
      async restore<T>(this: T, where: any): Promise<T> {
        const context = Prisma.getExtensionContext(this);
        const modelName = (context as any).$name as string;

        if (!SOFT_DELETE_MODELS.includes(modelName as SoftDeleteModel)) {
          throw new Error(`Modelo ${modelName} no soporta soft delete`);
        }

        return (context as any).update({
          where,
          data: { deletedAt: null },
        });
      },

      // Buscar registros activos (no eliminados)
      async findManyActive<T>(this: T, args?: any): Promise<T[]> {
        const context = Prisma.getExtensionContext(this);
        const modelName = (context as any).$name as string;

        const where = { ...(args?.where || {}) };

        if (SOFT_DELETE_MODELS.includes(modelName as SoftDeleteModel)) {
          where.deletedAt = null;
        }

        return (context as any).findMany({
          ...args,
          where,
        });
      },

      // Buscar primer registro activo
      async findFirstActive<T>(this: T, args?: any): Promise<T | null> {
        const context = Prisma.getExtensionContext(this);
        const modelName = (context as any).$name as string;

        const where = { ...(args?.where || {}) };

        if (SOFT_DELETE_MODELS.includes(modelName as SoftDeleteModel)) {
          where.deletedAt = null;
        }

        return (context as any).findFirst({
          ...args,
          where,
        });
      },

      // Buscar único activo (fallback a findFirst para poder filtrar)
      async findUniqueActive<T>(this: T, args: any): Promise<T | null> {
        const context = Prisma.getExtensionContext(this);
        const modelName = (context as any).$name as string;

        if (!SOFT_DELETE_MODELS.includes(modelName as SoftDeleteModel)) {
          return (context as any).findUnique(args);
        }

        return (context as any).findFirst({
          where: {
            ...args.where,
            deletedAt: null,
          },
        });
      },
    },
  },
});