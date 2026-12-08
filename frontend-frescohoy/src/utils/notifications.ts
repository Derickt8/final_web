import Swal, {
    SweetAlertIcon,
    SweetAlertOptions,
    SweetAlertResult,
} from 'sweetalert2';

export class SwalAlertService {
    private static styleInjected = false;

    private static injectStylesIfNeeded(): void {
        if (
            !this.styleInjected &&
            typeof document !== 'undefined'
        ) {
            const style =
                document.createElement('style');

            style.innerHTML = `
                .swal2-container,
                body .swal2-container,
                .mat-mdc-dialog-container .swal2-container {
                    z-index: 99999999 !important;
                    position: fixed !important;
                    pointer-events: auto !important;
                }
            `;

            document.head.appendChild(style);
            this.styleInjected = true;
        }
    }

    private static getDynamicTarget():
        HTMLElement | string {
        if (typeof document !== 'undefined') {
            const activeModalSurface =
                document.querySelector(
                    '.mat-mdc-dialog-surface',
                );

            if (activeModalSurface) {
                return activeModalSurface as HTMLElement;
            }
        }

        return 'body';
    }

    private static readonly confirmColor =
        '#16A34A';

    private static readonly cancelColor =
        '#1E293B';

    static showAlert(
        title: string,
        message: string,
        icon: SweetAlertIcon = 'info',
    ): Promise<SweetAlertResult> {
        this.injectStylesIfNeeded();

        return Swal.fire({
            title,
            text: message,
            icon,
            confirmButtonText: 'Aceptar',
            confirmButtonColor:
            this.confirmColor,
            allowOutsideClick: false,
            allowEscapeKey: false,
            returnFocus: false,
            target:
                this.getDynamicTarget(),
            customClass: {
                popup: 'rounded-2xl',
                confirmButton:
                    'rounded-full px-6',
            },
        });
    }

    static showSuccess(
        message: string,
        title = 'Correcto',
    ): Promise<SweetAlertResult> {
        return this.showAlert(
            title,
            message,
            'success',
        );
    }

    static showError(
        message: string,
        title = 'Error',
    ): Promise<SweetAlertResult> {
        return this.showAlert(
            title,
            message,
            'error',
        );
    }

    static showWarning(
        message: string,
        title = 'Advertencia',
    ): Promise<SweetAlertResult> {
        return this.showAlert(
            title,
            message,
            'warning',
        );
    }

    static showInfo(
        message: string,
        title = 'Información',
    ): Promise<SweetAlertResult> {
        return this.showAlert(
            title,
            message,
            'info',
        );
    }

    static showLoadingAlert(
        text = 'Procesando solicitud...',
        title = 'Cargando',
    ): () => void {
        this.injectStylesIfNeeded();

        void Swal.fire({
            title,
            text,
            allowOutsideClick: false,
            allowEscapeKey: false,
            showConfirmButton: false,
            target:
                this.getDynamicTarget(),
            didOpen: () => {
                Swal.showLoading();
            },
            customClass: {
                popup: 'rounded-2xl',
            },
        });

        return () => {
            Swal.close();
        };
    }

    static async confirm(
        title: string,
        message: string,
        confirmButtonText =
        'Sí, continuar',
        cancelButtonText = 'Cancelar',
        icon: SweetAlertIcon = 'warning',
    ): Promise<boolean> {
        this.injectStylesIfNeeded();

        const result =
            await Swal.fire({
                title,
                text: message,
                icon,
                showCancelButton: true,
                showCloseButton: true,
                confirmButtonText,
                cancelButtonText,
                confirmButtonColor:
                this.confirmColor,
                cancelButtonColor:
                this.cancelColor,
                target:
                    this.getDynamicTarget(),
                reverseButtons: true,
                customClass: {
                    popup: 'rounded-2xl',
                    confirmButton:
                        'rounded-full px-6',
                    cancelButton:
                        'rounded-full px-6',
                },
            });

        return result.isConfirmed;
    }

    static showHtml(
        options: SweetAlertOptions,
    ): Promise<SweetAlertResult> {
        this.injectStylesIfNeeded();

        return Swal.fire({
            confirmButtonText: 'Aceptar',
            confirmButtonColor:
            this.confirmColor,
            target:
                this.getDynamicTarget(),
            customClass: {
                popup: 'rounded-2xl',
                confirmButton:
                    'rounded-full px-6',
            },
            ...options,
        });
    }

    static async requestReason(
        title: string,
        message: string,
        confirmButtonText = 'Confirmar',
        cancelButtonText = 'Cancelar',
        placeholder = 'Escriba el motivo...',
    ): Promise<string | null> {
        this.injectStylesIfNeeded();

        const result =
            await Swal.fire<string>({
                title,
                text: message,
                icon: 'warning',
                input: 'textarea',
                inputPlaceholder:
                placeholder,
                inputAttributes: {
                    maxlength: '500',
                    rows: '5',
                },
                showCancelButton: true,
                showCloseButton: true,
                confirmButtonText,
                cancelButtonText,
                confirmButtonColor:
                    '#DC2626',
                cancelButtonColor:
                this.cancelColor,
                reverseButtons: true,
                allowOutsideClick: false,
                target:
                    this.getDynamicTarget(),
                returnFocus: false,
                customClass: {
                    popup: 'rounded-2xl',
                    confirmButton:
                        'rounded-full px-6',
                    cancelButton:
                        'rounded-full px-6',
                    input: 'rounded-xl',
                },
                inputValidator: (
                    value: string,
                ): string | undefined => {
                    const reason =
                        value?.trim();

                    if (!reason) {
                        return 'Debe ingresar el motivo.';
                    }

                    if (
                        reason.length < 5
                    ) {
                        return 'El motivo debe tener al menos 5 caracteres.';
                    }

                    return undefined;
                },
            });

        if (
            !result.isConfirmed ||
            !result.value
        ) {
            return null;
        }

        return result.value.trim();
    }
}