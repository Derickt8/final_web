export type UserRole = 'ADMIN' | 'CUSTOMER';

export type SignInCredentials = {
    identification: string;
    alias: string;
    password: string;
}

export type SessionCompany = {
    id: string;
    code: string;
    name: string;
    address: string;
}

export type SessionUser = {
    id: string;
    sub: string;
    username: string;
    name: string;
    firstName: string;
    lastName: string;
    email?: string;
    identification: string;
    isActive?: boolean;
    company?: SessionCompany | null;
}

export type SessionApplication = {
    id: string;
    alias: string;
    name: string;
}

export type SessionRole = {
    id: UserRole;
    name: UserRole;
    description?: string;
}

export type SessionData = {
    user: SessionUser;
    application: SessionApplication;
    role: SessionRole;
    menu: unknown[];
    address: Record<string, unknown>;
}

export type SignInResponse = {
    accessToken: string;
} & SessionData

export type JwtPayload = {
    sub?: string;
    idCompany?: string | null;
    role?: UserRole;
    exp?: number;
}
