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
    protectorWebUrl: 'https://dev-protector.soonseeme.com',
    // protectorWebUrl: 'http://localhost:3000',
    // protectorWebUrl: 'http://10.0.2.2:8082', // Android Emulator (10.0.2.2 = host machine)
    providerWebUrl: 'https://dev-provider.soonseeme.com',
    // providerWebUrl: 'http://localhost:3000',
  },
  staging: {
    apiUrl: 'https://staging-api.soonseeme.com',
    protectorWebUrl: 'https://staging-protector.soonseeme.com',
    providerWebUrl: 'https://staging-provider.soonseeme.com',
  },
  production: {
    apiUrl: 'https://api.soonseeme.com',
    protectorWebUrl: 'https://prod-protector.soonseeme.com',
    providerWebUrl: 'https://prod-provider.soonseeme.com',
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
