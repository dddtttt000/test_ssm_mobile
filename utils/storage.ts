/**
 * SecureStore 기반 로컬 저장소 유틸리티
 */

import * as SecureStore from 'expo-secure-store';

export const StorageKeys = {
  SESSION_TOKEN: 'session_token',
  REFRESH_TOKEN: 'refresh_token',
  USER_DATA: 'user_data',
  USER_ROLE: 'user_role',
  LOGIN_CREDENTIALS: 'login_credentials',
} as const;

/**
 * 안전하게 데이터 저장
 */
export const setItem = async (key: string, value: string): Promise<void> => {
  try {
    await SecureStore.setItemAsync(key, value);
  } catch (error) {
    console.error(`[Storage] Failed to set ${key}:`, error);
    throw error;
  }
};

/**
 * 데이터 가져오기
 */
export const getItem = async (key: string): Promise<string | null> => {
  try {
    return await SecureStore.getItemAsync(key);
  } catch (error) {
    console.error(`[Storage] Failed to get ${key}:`, error);
    return null;
  }
};

/**
 * 데이터 삭제
 */
export const removeItem = async (key: string): Promise<void> => {
  try {
    await SecureStore.deleteItemAsync(key);
  } catch (error) {
    console.error(`[Storage] Failed to remove ${key}:`, error);
    throw error;
  }
};

/**
 * 객체를 JSON으로 저장
 */
export const setObject = async (key: string, value: any): Promise<void> => {
  const jsonValue = JSON.stringify(value);
  await setItem(key, jsonValue);
};

/**
 * JSON에서 객체로 가져오기
 */
export const getObject = async <T = any>(key: string): Promise<T | null> => {
  const jsonValue = await getItem(key);
  if (!jsonValue) return null;

  try {
    return JSON.parse(jsonValue) as T;
  } catch (error) {
    console.error(`[Storage] Failed to parse ${key}:`, error);
    return null;
  }
};

/**
 * 모든 저장된 데이터 삭제 (로그아웃 시)
 */
export const clearAll = async (): Promise<void> => {
  const keys = Object.values(StorageKeys);
  await Promise.all(keys.map((key) => removeItem(key)));
};
