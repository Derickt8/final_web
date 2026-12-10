import type { UserRole } from '@/app/core/auth/auth.types';
import type { UserPayload } from '@/app/core/services/users.service';

export type UserFormValidationResult =
    | { error: string; ok: false }
    | { ok: true; payload: UserPayload };

export function validateAndBuildUserPayload(input: {
    email: string;
    fullName: string;
    isEdit: boolean;
    password: string;
    role: UserRole;
}): UserFormValidationResult {
    const trimmedName = input.fullName.trim();
    const trimmedEmail = input.email.trim();
    const trimmedPassword = input.password.trim();

    if (!trimmedName || !trimmedEmail) {
        return {
            ok: false,
            error: 'El nombre completo y el correo son requeridos.',
        };
    }
    if (!input.isEdit && !trimmedPassword) {
        return {
            ok: false,
            error: 'La contraseña es requerida al crear un usuario.',
        };
    }
    if (trimmedPassword && trimmedPassword.length < 6) {
        return {
            ok: false,
            error: 'La contraseña debe tener al menos 6 caracteres.',
        };
    }

    return {
        ok: true,
        payload: {
            fullName: trimmedName,
            email: trimmedEmail,
            role: input.role,
            ...(trimmedPassword ? { password: trimmedPassword } : {}),
        },
    };
}
