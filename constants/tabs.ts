/**
 * 탭 네비게이션 설정
 */

import { UserRole } from './roles';

export interface TabConfig {
  name: string;
  title: string;
  path: string;
  icon: string;
  headerTitle?: string; // 헤더에 표시할 타이틀 (없으면 title 사용)
  showLogo?: boolean; // 헤더에 로고 표시 여부 (홈 탭용)
}

// 헤더 스타일 설정
export const HEADER_STYLE = {
  height: 56,
  backgroundColor: '#FFFFFF',
  titleColor: '#000000',
  borderBottomColor: '#E5E5E5',
  borderBottomWidth: 1,
  backButtonColor: '#000000',
  logoHeight: 28,
} as const;

// 탭바 스타일 설정
export const TAB_BAR_STYLE = {
  activeColor: '#E74C3C',
  inactiveColor: '#666666',
  backgroundColor: '#FFFFFF',
  height: 60,
  labelFontSize: 12,
  iconSize: 24,
} as const;

// 보호자 탭 설정
export const PROTECTOR_TABS: TabConfig[] = [
  {
    name: 'monitoring',
    title: '모니터링',
    path: '/monitoring',
    icon: 'calendar',
    headerTitle: '모니터링',
  },
  {
    name: 'community',
    title: '커뮤니티',
    path: '/community',
    icon: 'users',
    headerTitle: '커뮤니티',
  },
  { name: 'home', title: '홈', path: '/home', icon: 'home', showLogo: true },
  { name: 'blog', title: '블로그', path: '/blog', icon: 'book', headerTitle: '블로그' },
  {
    name: 'mypage',
    title: '마이페이지',
    path: '/mypage',
    icon: 'user',
    headerTitle: '마이페이지',
  },
];

// 공급자 탭 설정
export const PROVIDER_TABS: TabConfig[] = [
  { name: 'schedule', title: '일정', path: '/schedule', icon: 'calendar', headerTitle: '일정' },
  {
    name: 'community',
    title: '커뮤니티',
    path: '/community',
    icon: 'users',
    headerTitle: '커뮤니티',
  },
  { name: 'home', title: '홈', path: '/home', icon: 'home', showLogo: true },
  { name: 'blog', title: '블로그', path: '/blog', icon: 'book', headerTitle: '블로그' },
  {
    name: 'mypage',
    title: '마이페이지',
    path: '/mypage',
    icon: 'user',
    headerTitle: '마이페이지',
  },
];

// 역할별 탭 설정 가져오기
export const getTabsForRole = (role: UserRole): TabConfig[] => {
  return role === UserRole.PROTECTOR ? PROTECTOR_TABS : PROVIDER_TABS;
};

// 탭 인덱스로 경로 가져오기
export const getTabPath = (role: UserRole, tabIndex: number): string => {
  const tabs = getTabsForRole(role);
  return tabs[tabIndex]?.path || '/home';
};
