/**
 * WebView URL 설정
 */

import { UserRole } from '@/constants/roles';
import env from './env';

export interface WebViewConfig {
  url: string;
  timeout: number;
  cacheEnabled: boolean;
  cacheMode: 'LOAD_DEFAULT' | 'LOAD_CACHE_ELSE_NETWORK' | 'LOAD_NO_CACHE' | 'LOAD_CACHE_ONLY';
}

export const WEBVIEW_CONFIGS: Record<UserRole, WebViewConfig> = {
  [UserRole.PROTECTOR]: {
    url: env.protectorWebUrl,
    timeout: 30000,
    cacheEnabled: true,
    cacheMode: 'LOAD_CACHE_ELSE_NETWORK',
  },
  [UserRole.PROVIDER]: {
    url: env.providerWebUrl,
    timeout: 30000,
    cacheEnabled: true,
    cacheMode: 'LOAD_CACHE_ELSE_NETWORK',
  },
};

export const getWebViewUrl = (role: UserRole): string => {
  return WEBVIEW_CONFIGS[role].url;
};

export const getWebViewConfig = (role: UserRole): WebViewConfig => {
  return WEBVIEW_CONFIGS[role];
};
