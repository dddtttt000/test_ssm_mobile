/**
 * 공통 타입 정의
 */

export type ColorScheme = 'light' | 'dark';

export type UserRole = 'protector' | 'provider';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthSession {
  token: string;
  refreshToken: string;
  expiresAt: string;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface WebViewMessage {
  type: string;
  payload: any;
  callback?: string;
}

export interface NavigationProps {
  navigation?: any;
  route?: any;
}
