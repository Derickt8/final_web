export enum UserRoleEnum {
  ADMIN = 'ADMIN',
  CUSTOMER = 'CUSTOMER',
}

export enum MovementTypeEnum {
  ENTRY = 'ENTRY',
  FEFO_SALE = 'FEFO_SALE',
  RESCUE_SALE = 'RESCUE_SALE',
  EXPIRED_LOSS = 'EXPIRED_LOSS',
}

export enum UrgencySemaphoreEnum {
  GREEN = 'GREEN',
  YELLOW = 'YELLOW',
  RED = 'RED',
  EXPIRED = 'EXPIRED',
}

export enum LotStateEnum {
  ACTIVE = 'ACTIVE',
  EXPIRING_SOON = 'EXPIRING_SOON',
  LIQUIDATION = 'LIQUIDATION',
  DEPLETED = 'DEPLETED',
  BLOCKED = 'BLOCKED',
}

export const USER_ROLES = Object.values(UserRoleEnum);
export const MOVEMENT_TYPES = Object.values(MovementTypeEnum);
export const LOT_STATES = Object.values(LotStateEnum);

export type UserRole = `${UserRoleEnum}`;
export type MovementType = `${MovementTypeEnum}`;
export type UrgencySemaphore = `${UrgencySemaphoreEnum}`;
export type LotStateFilter = `${LotStateEnum}`;
