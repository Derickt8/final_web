export function formatBackendDateTime(
    value?: string | null
): string | null {
    if (!value) {
        return null;
    }
    const match = value.match(
        /^(\d{4})-(\d{2})-(\d{2})[T\s](\d{2}):(\d{2})/
    );
    if (!match) {
        return value;
    }
    const [
        ,
        year,
        month,
        day,
        hour,
        minute
    ] = match;
    return `${day}/${month}/${year} ${hour}:${minute}`;
}
export function formatBackendDate(value?: string | null): string | null {
    if (!value) return null;
    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!match) return value;
    const [, year, month, day] = match;
    return `${day}/${month}/${year}`;
}