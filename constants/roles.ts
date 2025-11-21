/**
 * 사용자 역할 관련 상수
 */

export enum UserRole {
  PROTECTOR = 'protector',
  PROVIDER = 'provider',
}

export const ROLE_NAMES = {
  [UserRole.PROTECTOR]: '보호자',
  [UserRole.PROVIDER]: '공급자',
} as const;

export const ROLE_DESCRIPTIONS = {
  [UserRole.PROTECTOR]: '보호자 포털 - 케어 서비스 이용',
  [UserRole.PROVIDER]: '공급자 포털 - 케어 서비스 제공',
} as const;

export const isValidRole = (role: string): role is UserRole => {
  return Object.values(UserRole).includes(role as UserRole);
};
