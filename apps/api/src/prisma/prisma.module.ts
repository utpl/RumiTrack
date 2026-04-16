// apps/api/src/prisma/prisma.module.ts
import { Module, Global } from '@nestjs/common';
import { PrismaService } from './prisma.service';
import { softDeleteExtension } from './extensions/soft-delete.extension';
import { auditMiddleware } from './middleware/audit.middleware';

// Tipo helper para el cliente extendido
type ExtendedPrismaClient = ReturnType<typeof softDeleteExtension>;

@Global()
@Module({
  providers: [
    {
      provide: PrismaService,
      useFactory: () => {
        const prisma = new PrismaService({
          log: process.env.NODE_ENV === 'development' ? ['query', 'info', 'warn', 'error'] : ['error'],
        });

        prisma.$use(auditMiddleware(prisma));

        // Extender y retornar como unknown primero, luego castear
        const extended = prisma.$extends(softDeleteExtension);
        return extended as unknown as PrismaService;
      },
    },
  ],
  exports: [PrismaService],
})
export class PrismaModule { }