import BigNumber from 'bignumber.js';
import moment from 'moment';
import { signal, computed } from '@angular/core';

export class Utils {
    static getFormattedNumber(value: number): string {
        return new BigNumber(value).toFormat(2, BigNumber.ROUND_DOWN, {
            decimalSeparator: '.',
            groupSeparator: '',
        });
    }
}

export class DateUtils {
    static isOlderThanNDays(dateString: string, days: number): boolean {
        const today = moment();
        const createdDate = moment(dateString);
        const diffDays = today.diff(createdDate, 'days');
        return diffDays > days;
    }
}

export function downloadFile(data: Blob, filename: string): void {
    const blob = new Blob([data], { type: data.type });
    const url = window.URL.createObjectURL(blob);

    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();

    // Limpia el objeto URL para evitar fugas de memoria
    window.URL.revokeObjectURL(url);
}

export function generateRandomString(length = 10): string {
    const characters =
        'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    return Array.from(
        { length },
        () => characters[Math.floor(Math.random() * characters.length)]
    ).join('');
}

export function formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    });
}

export function formatCurrency(value: number): string {
    return new Intl.NumberFormat('es-ES', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(value);
}

export function onlyNumbers(e: KeyboardEvent): void {
    if (!/^[0-9]$/.test(e.key) && !['Backspace', 'Tab', 'ArrowLeft', 'ArrowRight', 'Delete'].includes(e.key)) {
        e.preventDefault();
    }
}

export function onNumericInput(e: Event, updateFn: (value: string) => void): void {
    const input = e.target as HTMLInputElement;
    const cleanedValue = input.value.replace(/[^0-9]/g, '');
    input.value = cleanedValue;
    updateFn(cleanedValue);
}

export function onTextInput(e: Event, updateFn: (value: string) => void, maxLength: number): void {
    const input = e.target as HTMLInputElement;
    let value = input.value;
    if (value.length > maxLength) {
        value = value.slice(0, maxLength);
        input.value = value;
    }
    updateFn(value);
}

export function generateUsername(f: string, l: string): string {
    const c = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
    return `${c(f).substring(0, 3)}${c(l).substring(0, 3)}${Math.floor(Math.random() * 900) + 100}`;
}

export function textControlUserFrom(
    event: Event,
    callback: (value: string) => void,
    maxLength?: number,
    caseType: 'upper' | 'lower' | 'none' = 'none'
): void {
    const input = event.target as HTMLInputElement;
    let value = input.value;

    if (caseType === 'upper') {
        value = value.toUpperCase();
    } else if (caseType === 'lower') {
        value = value.toLowerCase();
    }

    if (maxLength && value.length > maxLength) {
        value = value.substring(0, maxLength);
        input.value = value;
    }

    callback(value);
}

export function filterListByQuery<T>(list: T[], query: string, property: keyof T): T[] {
    const lowerQuery = query.toLowerCase().trim();
    if (!lowerQuery) return list;

    return list.filter(item => {
        const val = item[property];
        return typeof val === 'string' && val.toLowerCase().includes(lowerQuery);
    });
}

export function createSearchableDropdown<T extends { id: string | number; name: string }>(
    listSignal: () => T[],
    modelSignal: () => any,
    updateModelFn: (updater: (m: any) => any) => void,
    onSelectCallback?: (item: T) => void
) {
    const isOpen = signal<boolean>(false);
    const searchQuery = signal<string>('');

    const filteredList = computed(() => {
        const query = searchQuery().trim();
        if (query.length <= 2) {
            return listSignal();
        }
        return filterListByQuery(listSignal(), query, 'name');
    });

    const toggle = () => isOpen.set(!isOpen());
    const close = () => isOpen.set(false);

    const getSelectedName = (idProperty: string, defaultText = '-- Seleccionar --'): string => {
        const currentId = modelSignal()[idProperty];
        const found = listSignal().find(item => item.id === currentId);
        return found ? found.name : defaultText;
    };

    const selectItem = (item: T, idProperty: string) => {
        updateModelFn(m => ({ ...m, [idProperty]: item.id }));
        close();
        searchQuery.set('');
        if (onSelectCallback) onSelectCallback(item);
    };

    return {
        isOpen,
        searchQuery,
        filteredList,
        toggle,
        close,
        getSelectedName,
        selectItem
    };
}

export function onlyNumbersWithDecimal(e: KeyboardEvent): void {
    const allowedKeys = ['Backspace', 'Tab', 'ArrowLeft', 'ArrowRight', 'Delete', '.'];
    const input = e.target as HTMLInputElement;

    if (e.key === '.' && input.value.includes('.')) {
        e.preventDefault();
        return;
    }

    if (!/^[0-9]$/.test(e.key) && !allowedKeys.includes(e.key)) {
        e.preventDefault();
    }
}

export function handleTaxInputUtil(e: Event, updateFn: (value: string) => void): void {
    const input = e.target as HTMLInputElement;
    let value = input.value.replace(/[^0-9.]/g, '');
    const parts = value.split('.');

    if (parts.length > 2) {
        value = parts[0] + '.' + parts.slice(1).join('');
    }

    if (value !== '') {
        const currentParts = value.split('.');
        if (currentParts[0] && currentParts[0].length > 4) {
            currentParts[0] = currentParts[0].slice(0, 4);
            value = currentParts.join('.');
        }
        if (currentParts[1] && currentParts[1].length > 4) {
            currentParts[1] = currentParts[1].slice(0, 4);
            value = currentParts.join('.');
        }
        if (!value.endsWith('.')) {
            const num = Number(value);
            if (num > 9999.9999) {
                value = '9999.9999';
            } else if (num < 0) {
                value = '0';
            }
        }
        input.value = value;
    }

    updateFn(value);
}
export function normalizeDecimalValue(value: string | number | null | undefined): string {
    return String(value ?? '').trim().replace(',', '.');
}
export function getPlainTextFromHtml(value: string | null | undefined): string {
    if (!value) {
        return '';
    }
    let decodedValue = value;
    for (let index = 0; index < 3; index++) {
        const textArea = document.createElement('textarea');
        textArea.innerHTML = decodedValue;
        const nextValue = textArea.value;
        if (nextValue === decodedValue) {
            break;
        }
        decodedValue = nextValue;
    }
    const documentHtml = new DOMParser().parseFromString(decodedValue, 'text/html');
    return (documentHtml.body.textContent ?? '').replace(/\s+/g, ' ').trim();
}
export function formatJsonAttributes(
    attributes: unknown,
    separator = ' • ',
    decorateAttributeName = true
): string {
    if (
        attributes === null ||
        attributes === undefined ||
        attributes === ''
    ) {
        return 'SIN ATRIBUTOS';
    }

    let parsedAttributes: unknown = attributes;

    if (typeof attributes === 'string') {
        try {
            parsedAttributes =
                JSON.parse(attributes);
        } catch {
            return 'SIN ATRIBUTOS';
        }
    }

    if (
        typeof parsedAttributes !== 'object' ||
        parsedAttributes === null ||
        Array.isArray(parsedAttributes)
    ) {
        return 'SIN ATRIBUTOS';
    }

    const formatName = (
        name: string
    ): string => {
        return name
            .replace(/[_-]+/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()
            .toUpperCase();
    };

    const formatValue = (
        value: unknown
    ): string => {
        if (
            value === null ||
            value === undefined ||
            value === ''
        ) {
            return 'NO ESPECIFICADO';
        }

        if (typeof value === 'boolean') {
            return value ? 'SÍ' : 'NO';
        }

        if (
            typeof value === 'string' ||
            typeof value === 'number' ||
            typeof value === 'bigint'
        ) {
            return String(value)
                .trim()
                .toUpperCase();
        }

        if (Array.isArray(value)) {
            if (value.length === 0) {
                return 'NO ESPECIFICADO';
            }

            return value
                .map((item) =>
                    formatValue(item)
                )
                .join(', ');
        }

        if (typeof value === 'object') {
            const nestedEntries =
                Object.entries(
                    value as Record<
                        string,
                        unknown
                    >
                );

            if (nestedEntries.length === 0) {
                return 'NO ESPECIFICADO';
            }

            return nestedEntries
                .map(
                    ([
                         nestedKey,
                         nestedValue,
                     ]) => {
                        const nestedName =
                            formatName(
                                nestedKey
                            );

                        const formattedNestedValue =
                            formatValue(
                                nestedValue
                            );

                        return `${nestedName}: ${formattedNestedValue}`;
                    }
                )
                .join(', ');
        }

        return String(value).toUpperCase();
    };

    const entries = Object.entries(
        parsedAttributes as Record<
            string,
            unknown
        >
    );

    if (entries.length === 0) {
        return 'SIN ATRIBUTOS';
    }

    return entries
        .map(([key, value]) => {
            const name = formatName(key);

            const formattedValue =
                formatValue(value);

            return decorateAttributeName
                ? `【${name}】 ${formattedValue}`
                : `${name}: ${formattedValue}`;
        })
        .join(separator);
}
export function handleDecimalInputUtil(
    event: Event,
    updateFn: (value: string) => void,
    decimalPlaces = 2,
    fixedValue?: string
): void {
    const input = event.target as HTMLInputElement;

    if (fixedValue !== undefined) {
        input.value = fixedValue;
        updateFn(fixedValue);
        return;
    }

    let value = input.value.replace(/[^\d.]/g, '');

    const parts = value.split('.');

    if (parts.length > 2) {
        value = `${parts[0]}.${parts.slice(1).join('')}`;
    }

    const [integerPart = '', decimalPart] = value.split('.');

    value = decimalPart !== undefined
        ? `${integerPart}.${decimalPart.slice(0, decimalPlaces)}`
        : integerPart;

    input.value = value;
    updateFn(value);
}
export function isPositiveInteger(value: string | number | null | undefined): boolean {
    const normalizedValue = String(value ?? '').trim();
    return /^\d+$/.test(normalizedValue) && Number(normalizedValue) > 0;
}
