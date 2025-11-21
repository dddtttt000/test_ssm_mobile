/**
 * 환경 변수 및 설정
 */

import Constants from 'expo-constants';

export type Environment = 'development' | 'staging' | 'production';

interface EnvConfig {
  apiUrl: string;
  protectorWebUrl: string;
  providerWebUrl: string;
  isDevelopment: boolean;
  isProduction: boolean;
}

const ENV_CONFIGS: Record<Environment, Omit<EnvConfig, 'isDevelopment' | 'isProduction'>> = {
  development: {
    apiUrl: 'https://dev-api.soonseeme.com',
    protectorWebUrl: 'https://protector-test.soonseeme.com/',
    providerWebUrl: 'https://provider-test.soonseeme.com/',
  },
  staging: {
    apiUrl: 'https://staging-api.soonseeme.com',
    protectorWebUrl: 'https://staging-protector.soonseeme.com',
    providerWebUrl: 'https://staging-provider.soonseeme.com',
  },
  production: {
    apiUrl: 'https://api.soonseeme.com',
    protectorWebUrl: 'https://protector.soonseeme.com',
    providerWebUrl: 'https://provider.soonseeme.com',
  },
};

const getEnvironment = (): Environment => {
  const releaseChannel = (Constants.expoConfig as any)?.releaseChannel;

  if (releaseChannel === 'staging') return 'staging';
  if (releaseChannel === 'production') return 'production';

  return __DEV__ ? 'development' : 'production';
};

const currentEnv = getEnvironment();
const envConfig = ENV_CONFIGS[currentEnv];

export const env: EnvConfig = {
  ...envConfig,
  isDevelopment: currentEnv === 'development',
  isProduction: currentEnv === 'production',
};

export default env;
