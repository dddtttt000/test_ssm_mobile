/**
 * 앱 내 라우트 상수
 */

export const Routes = {
  // Auth
  AUTH: '/(auth)',
  LOGIN: '/(auth)/login',

  // Protector (보호자)
  PROTECTOR: '/(protector)',
  PROTECTOR_HOME: '/(protector)/index',
  PROTECTOR_PROFILE: '/(protector)/profile',
  PROTECTOR_SETTINGS: '/(protector)/settings',

  // Provider (공급자)
  PROVIDER: '/(provider)',
  PROVIDER_HOME: '/(provider)/index',
  PROVIDER_PROFILE: '/(provider)/profile',
  PROVIDER_SETTINGS: '/(provider)/settings',

  // Common
  MODAL: '/modal',
  NOT_FOUND: '/+not-found',
} as const;

export type RouteKey = keyof typeof Routes;
export type RoutePath = (typeof Routes)[RouteKey];
