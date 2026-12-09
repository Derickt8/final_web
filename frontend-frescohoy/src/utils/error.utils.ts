import { HttpErrorResponse } from '@angular/common/http';

export class ErrorUtils {
    static getErrorMessage(error: HttpErrorResponse | unknown): string {
        if ((error as { name?: string } | null)?.name === 'TimeoutError') {
            return 'La solicitud tardó demasiado tiempo. Verifique su conexión.';
        }

        if (error instanceof HttpErrorResponse) {
            const responseBody = error.error;

            const nestedMessage = responseBody?.error?.message;

            if (typeof nestedMessage === 'string') {
                return nestedMessage;
            }

            if (Array.isArray(nestedMessage)) {
                return nestedMessage.join('\n');
            }

            const directMessage = responseBody?.message;

            if (typeof directMessage === 'string') {
                return directMessage;
            }

            if (Array.isArray(directMessage)) {
                return directMessage.join('\n');
            }

            const fallbackError = responseBody?.error?.error;

            if (typeof fallbackError === 'string') {
                return fallbackError;
            }

            switch (error.status) {
                case 400:
                    return 'Solicitud inválida.';
                case 401:
                    return 'Correo o contraseña incorrecta.';
                case 403:
                    return 'No tiene permisos para realizar esta acción.';
                case 404:
                    return 'Recurso no encontrado.';
                case 500:
                    return 'Error interno del servidor.';
                default:
                    return 'No se pudo completar la operación.';
            }
        }

        if (typeof error === 'string') {
            return error;
        }

        return 'No se pudo completar la operación.';
    }
}