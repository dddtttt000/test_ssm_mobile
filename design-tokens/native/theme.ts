import { StyleSheet } from 'react-native';
import tokens from '../tokens.json';

/**
 * React Native용 디자인 토큰
 * tokens.json에서 변환된 네이티브 스타일 값
 */

// 색상 토큰
export const colors = {
  // Primary 색상
  primary: tokens.colors.primary['500'],
  primaryLight: tokens.colors.primary['400'],
  primaryDark: tokens.colors.primary['600'],

  // Gray 스케일
  gray: {
    50: tokens.colors.gray['50'],
    100: tokens.colors.gray['100'],
    200: tokens.colors.gray['200'],
    300: tokens.colors.gray['300'],
    400: tokens.colors.gray['400'],
    500: tokens.colors.gray['500'],
    600: tokens.colors.gray['600'],
    700: tokens.colors.gray['700'],
    800: tokens.colors.gray['800'],
    900: tokens.colors.gray['900'],
  },

  // Semantic 색상
  success: tokens.colors.semantic.success,
  warning: tokens.colors.semantic.warning,
  error: tokens.colors.semantic.error,
  info: tokens.colors.semantic.info,

  // Background
  background: {
    light: tokens.colors.background.light,
    dark: tokens.colors.background.dark,
  },

  // Text
  text: {
    primary: {
      light: tokens.colors.text.primary.light,
      dark: tokens.colors.text.primary.dark,
    },
    secondary: {
      light: tokens.colors.text.secondary.light,
      dark: tokens.colors.text.secondary.dark,
    },
  },
};

// 간격 토큰 (px → number)
export const spacing = {
  xs: parseInt(tokens.spacing['1']), // 4
  sm: parseInt(tokens.spacing['2']), // 8
  md: parseInt(tokens.spacing['4']), // 16
  lg: parseInt(tokens.spacing['6']), // 24
  xl: parseInt(tokens.spacing['8']), // 32
  '2xl': parseInt(tokens.spacing['10']), // 40
  '3xl': parseInt(tokens.spacing['12']), // 48
};

// 타이포그래피 토큰
export const typography = {
  fontFamily: {
    regular: 'System', // iOS: SF Pro, Android: Roboto
    medium: 'System',
    semiBold: 'System',
    bold: 'System',
  },
  fontSize: {
    xs: parseInt(tokens.typography.fontSize.xs), // 12
    sm: parseInt(tokens.typography.fontSize.sm), // 14
    base: parseInt(tokens.typography.fontSize.base), // 16
    lg: parseInt(tokens.typography.fontSize.lg), // 18
    xl: parseInt(tokens.typography.fontSize.xl), // 20
    '2xl': parseInt(tokens.typography.fontSize['2xl']), // 24
    '3xl': parseInt(tokens.typography.fontSize['3xl']), // 30
    '4xl': parseInt(tokens.typography.fontSize['4xl']), // 36
  },
  fontWeight: {
    normal: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
  },
  lineHeight: {
    tight: parseFloat(tokens.typography.lineHeight.tight),
    normal: parseFloat(tokens.typography.lineHeight.normal),
    relaxed: parseFloat(tokens.typography.lineHeight.relaxed),
  },
};

// Border Radius 토큰
export const borderRadius = {
  none: 0,
  sm: parseInt(tokens.borderRadius.sm), // 4
  md: parseInt(tokens.borderRadius.md), // 8
  lg: parseInt(tokens.borderRadius.lg), // 12
  xl: parseInt(tokens.borderRadius.xl), // 16
  '2xl': parseInt(tokens.borderRadius['2xl']), // 24
  full: 9999,
};

// Shadow 토큰 (React Native shadow props)
export const shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 15,
    elevation: 10,
  },
  xl: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.1,
    shadowRadius: 25,
    elevation: 20,
  },
};

/**
 * 공통 스타일 생성 헬퍼
 */
export const createStyles = () =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background.light,
    },
    button: {
      backgroundColor: colors.primary,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.lg,
      borderRadius: borderRadius.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    buttonText: {
      fontSize: typography.fontSize.base,
      fontWeight: typography.fontWeight.medium,
      color: '#FFFFFF',
    },
    input: {
      borderWidth: 1,
      borderColor: colors.gray[300],
      borderRadius: borderRadius.md,
      paddingVertical: spacing.sm,
      paddingHorizontal: spacing.md,
      fontSize: typography.fontSize.base,
      color: colors.text.primary.light,
    },
    card: {
      backgroundColor: '#FFFFFF',
      borderRadius: borderRadius.lg,
      padding: spacing.lg,
      ...shadows.md,
    },
  });

export default {
  colors,
  spacing,
  typography,
  borderRadius,
  shadows,
};
