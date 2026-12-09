export type UserRole = 'ADMIN' | 'CUSTOMER';

export type LoginPayload = {
    email: string;
    password: string;
};

export type RegisterPayload = {
    fullName: string;
    email: string;
    password: string;
};

export type SessionUser = {
    id: string;
    fullName: string;
    email: string;
    role: UserRole;
};

export type AuthResponse = {
    accessToken: string;
    user: SessionUser;
};

export type JwtPayload = {
    sub?: string;
    email?: string;
    fullName?: string;
    role?: UserRole;
    exp?: number;
};
