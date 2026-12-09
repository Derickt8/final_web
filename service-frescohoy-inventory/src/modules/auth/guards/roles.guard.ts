import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import type { UserRole } from '../../../common/types/inventory.types';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { ROLES_KEY } from '../decorators/roles.decorator';

export type AuthenticatedJwtUser = {
  sub: string;
  idCompany: string | null;
  role: UserRole;
  email: string;
  identification: string;
};

export type AuthenticatedRequest = Request & {
  user: AuthenticatedJwtUser;
};

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;
    if (!user || !requiredRoles.includes(user.role)) {
      throw new ForbiddenException(
        'Su rol no tiene permisos para ejecutar esta operación.',
      );
    }

    if (user.role === 'ADMIN' && !user.idCompany) {
      throw new ForbiddenException(
        'El usuario administrador no tiene una empresa asignada.',
      );
    }

    return true;
  }
}
