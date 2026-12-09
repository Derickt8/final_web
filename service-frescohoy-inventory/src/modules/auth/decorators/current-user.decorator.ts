import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type {
  AuthenticatedJwtUser,
  AuthenticatedRequest,
} from '../types/authenticated-user.type';

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedJwtUser => {
    const request = ctx.switchToHttp().getRequest<AuthenticatedRequest>();
    return request.user;
  },
);
