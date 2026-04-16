import { ExecutionContext, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { auditStorage } from '../../common/audit-context';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest();
    const user = request.user; // El usuario que validó JWT Strategy

    if (user) {
      // Setear el contexto para toda la cadena de ejecución
      return auditStorage.run(
        {
          userId: user.id,
          tenantId: user.tenantId,
          email: user.email
        },
        () => super.canActivate(context)
      );
    }

    return super.canActivate(context);
  }
}