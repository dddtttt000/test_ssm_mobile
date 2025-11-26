/**
 * Navigation Store - 탭 뱃지 및 네비게이션 상태 관리
 */

import { create } from 'zustand';

// 헤더 우측 액션 버튼 타입
export interface HeaderAction {
  icon: string;
  action: string;
  onPress?: () => void;
}

// 헤더 상태 타입
export interface HeaderState {
  title: string;
  showBackButton: boolean;
  backgroundColor: string;
  titleColor: string;
  rightActions: HeaderAction[];
}

// 기본 헤더 상태
export const DEFAULT_HEADER_STATE: HeaderState = {
  title: '',
  showBackButton: false,
  backgroundColor: '#FFFFFF',
  titleColor: '#000000',
  rightActions: [],
};

interface NavigationState {
  // 탭 뱃지 카운트 (탭 인덱스 → 카운트)
  badges: Record<number, number>;

  // 현재 활성 탭
  activeTabIndex: number;

  // 헤더 상태 (확장됨)
  header: HeaderState;

  // 웹뷰 canGoBack 상태
  canGoBack: boolean;

  // 헤더 표시 여부
  headerVisible: boolean;

  // 뒤로가기 핸들러 (웹뷰에서 설정)
  onBackPress: (() => void) | null;

  // 액션
  setBadge: (tabIndex: number, count: number) => void;
  clearBadge: (tabIndex: number) => void;
  clearAllBadges: () => void;
  setActiveTab: (tabIndex: number) => void;
  setHeader: (header: Partial<HeaderState>) => void;
  resetHeader: () => void;
  setCanGoBack: (canGoBack: boolean) => void;
  setHeaderVisible: (visible: boolean) => void;
  setOnBackPress: (handler: (() => void) | null) => void;
}

export const useNavigationStore = create<NavigationState>((set) => ({
  badges: {},
  activeTabIndex: 2, // 기본값: 홈 탭 (인덱스 2)
  header: DEFAULT_HEADER_STATE,
  canGoBack: false,
  headerVisible: true,
  onBackPress: null,

  setBadge: (tabIndex, count) =>
    set((state) => ({
      badges: { ...state.badges, [tabIndex]: count },
    })),

  clearBadge: (tabIndex) =>
    set((state) => {
      const newBadges = { ...state.badges };
      delete newBadges[tabIndex];
      return { badges: newBadges };
    }),

  clearAllBadges: () => set({ badges: {} }),

  setActiveTab: (tabIndex) => set({ activeTabIndex: tabIndex }),

  setHeader: (headerUpdate) =>
    set((state) => ({
      header: { ...state.header, ...headerUpdate },
    })),

  resetHeader: () => set({ header: DEFAULT_HEADER_STATE }),

  setCanGoBack: (canGoBack) => set({ canGoBack }),

  setHeaderVisible: (visible) => set({ headerVisible: visible }),

  setOnBackPress: (handler) => set({ onBackPress: handler }),
}));
