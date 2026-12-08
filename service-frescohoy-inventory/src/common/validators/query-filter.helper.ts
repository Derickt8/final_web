import { BadRequestException } from '@nestjs/common';
import { ObjectLiteral, SelectQueryBuilder } from 'typeorm';

export function applyWhitelistedWhere<T extends ObjectLiteral>(
  qb: SelectQueryBuilder<T>,
  whereRaw: string | Record<string, unknown> | undefined,
  allowedColumns: Record<string, string>,
): void {
  if (!whereRaw) {
    return;
  }

  let parsedWhere: unknown;
  if (typeof whereRaw === 'string') {
    const trimmed = whereRaw.trim();
    if (!trimmed) {
      return;
    }
    try {
      parsedWhere = JSON.parse(trimmed);
    } catch {
      throw new BadRequestException('Invalid JSON format in where filter');
    }
  } else {
    parsedWhere = whereRaw;
  }

  if (
    typeof parsedWhere !== 'object' ||
    parsedWhere === null ||
    Array.isArray(parsedWhere)
  ) {
    throw new BadRequestException('Where filter must be a valid JSON object');
  }

  Object.entries(parsedWhere as Record<string, unknown>).forEach(
    ([key, value]) => {
      if (value === '' || value === null || value === undefined) {
        return;
      }

      const safeColumn = allowedColumns[key];
      if (!safeColumn) {
        return;
      }

      const paramName = `w_${key.replace(/[^a-zA-Z0-9_]/g, '_')}`;
      if (Array.isArray(value)) {
        const cleanValues = value.filter(
          (item) => item !== '' && item !== null && item !== undefined,
        );
        if (cleanValues.length === 0) {
          return;
        }
        qb.andWhere(`${safeColumn} IN (:...${paramName})`, {
          [paramName]: cleanValues,
        });
        return;
      }

      qb.andWhere(`${safeColumn} = :${paramName}`, {
        [paramName]: value,
      });
    },
  );
}
