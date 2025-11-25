/**
 * 인증 관련 유틸리티
 */

import * as SecureStore from 'expo-secure-store';

const AUTH_KEYS = {
  LOGIN_ID: 'loginId',
  PASSWORD: 'password',
  USER_ROLE: 'userRole',
  IS_AUTO_LOGIN: 'isAutoLogin',
  AUTH_TOKEN: 'authToken',
} as const;

/**
 * 로그인 정보 저장 (자동 로그인용)
 */
export const saveLogin = async (loginId: string, password: string): Promise<void> => {
  try {
    await SecureStore.setItemAsync(AUTH_KEYS.LOGIN_ID, loginId);
    await SecureStore.setItemAsync(AUTH_KEYS.PASSWORD, password);
    await SecureStore.setItemAsync(AUTH_KEYS.IS_AUTO_LOGIN, 'true');
    console.log('[Auth] 로그인 정보 저장 완료');
  } catch (error) {
    console.error('[Auth] 로그인 정보 저장 실패:', error);
    throw error;
  }
};

/**
 * 자동 로그인 정보 조회
 */
export const getAutoLoginInfo = async (): Promise<{
  loginId: string | null;
  password: string | null;
  isAutoLogin: boolean;
}> => {
  try {
    const loginId = await SecureStore.getItemAsync(AUTH_KEYS.LOGIN_ID);
    const password = await SecureStore.getItemAsync(AUTH_KEYS.PASSWORD);
    const isAutoLogin = (await SecureStore.getItemAsync(AUTH_KEYS.IS_AUTO_LOGIN)) === 'true';

    return { loginId, password, isAutoLogin };
  } catch (error) {
    console.error('[Auth] 자동 로그인 정보 조회 실패:', error);
    return { loginId: null, password: null, isAutoLogin: false };
  }
};

/**
 * 자동 로그인 해제 (로그인 정보 삭제)
 */
export const clearAutoLogin = async (): Promise<void> => {
  try {
    await SecureStore.deleteItemAsync(AUTH_KEYS.LOGIN_ID);
    await SecureStore.deleteItemAsync(AUTH_KEYS.PASSWORD);
    await SecureStore.deleteItemAsync(AUTH_KEYS.IS_AUTO_LOGIN);
    console.log('[Auth] 자동 로그인 정보 삭제 완료');
  } catch (error) {
    console.error('[Auth] 자동 로그인 정보 삭제 실패:', error);
    throw error;
  }
};

/**
 * 사용자 역할 저장
 */
export const saveUserRole = async (role: string): Promise<void> => {
  try {
    await SecureStore.setItemAsync(AUTH_KEYS.USER_ROLE, role);
    console.log('[Auth] 사용자 역할 저장 완료:', role);
  } catch (error) {
    console.error('[Auth] 사용자 역할 저장 실패:', error);
    throw error;
  }
};

/**
 * 사용자 역할 조회
 */
export const getUserRole = async (): Promise<string | null> => {
  try {
    return await SecureStore.getItemAsync(AUTH_KEYS.USER_ROLE);
  } catch (error) {
    console.error('[Auth] 사용자 역할 조회 실패:', error);
    return null;
  }
};

/**
 * 인증 토큰 저장
 */
export const saveAuthToken = async (token: string): Promise<void> => {
  try {
    await SecureStore.setItemAsync(AUTH_KEYS.AUTH_TOKEN, token);
    console.log('[Auth] 인증 토큰 저장 완료');
  } catch (error) {
    console.error('[Auth] 인증 토큰 저장 실패:', error);
    throw error;
  }
};

/**
 * 인증 토큰 조회
 */
export const getAuthToken = async (): Promise<string | null> => {
  try {
    return await SecureStore.getItemAsync(AUTH_KEYS.AUTH_TOKEN);
  } catch (error) {
    console.error('[Auth] 인증 토큰 조회 실패:', error);
    return null;
  }
};

/**
 * 모든 인증 정보 삭제 (로그아웃)
 */
export const clearAllAuth = async (): Promise<void> => {
  try {
    await Promise.all([
      SecureStore.deleteItemAsync(AUTH_KEYS.LOGIN_ID),
      SecureStore.deleteItemAsync(AUTH_KEYS.PASSWORD),
      SecureStore.deleteItemAsync(AUTH_KEYS.USER_ROLE),
      SecureStore.deleteItemAsync(AUTH_KEYS.IS_AUTO_LOGIN),
      SecureStore.deleteItemAsync(AUTH_KEYS.AUTH_TOKEN),
    ]);
    console.log('[Auth] 모든 인증 정보 삭제 완료');
  } catch (error) {
    console.error('[Auth] 인증 정보 삭제 실패:', error);
    throw error;
  }
};
