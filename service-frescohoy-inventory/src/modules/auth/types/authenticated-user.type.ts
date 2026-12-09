import type { Request } from 'express';

export type UserRole = 'ADMIN' | 'CUSTOMER';

export type AuthenticatedJwtUser = {
  sub: string;
  email: string;
  fullName: string;
  role: UserRole;
};

export type AuthenticatedRequest = Request & {
  user: AuthenticatedJwtUser;
};
