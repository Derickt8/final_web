export function validateTrimmedName(rawName: string): string | null {
    const trimmed = rawName.trim();
    return trimmed.length > 0 ? trimmed : null;
}
