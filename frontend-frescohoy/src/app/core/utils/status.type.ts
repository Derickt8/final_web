export enum StatusEnum {
    ACTIVE = 'ACTIVE',
    INACTIVE = 'INACTIVE',
}

export type PaginationResponse<T> = {
    data: T[];
    total: number;
    page: number;
    limit: number;
};
