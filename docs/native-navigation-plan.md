# Native Navigation Integration Plan

> WebView 앱에 네이티브 Bottom Tab Navigator와 헤더를 통합하여 더 나은 사용자 경험 제공

## 구현 상태: ✅ 완료 (2025-11-25)

---

## 1. 구현 완료 내용

### 1.1 생성된 파일

| 파일                                  | 설명                                         |
| ------------------------------------- | -------------------------------------------- |
| `constants/tabs.ts`                   | 탭 설정 상수 (보호자/공급자 탭 구성, 스타일) |
| `stores/navigationStore.ts`           | 뱃지 상태 관리 (Zustand)                     |
| `components/webview/TabWebView.tsx`   | 탭용 WebView 컴포넌트                        |
| `components/webview/WebViewBridge.ts` | 브릿지 타입 및 유틸리티                      |
| `app/(protector)/_layout.tsx`         | 보호자 탭 레이아웃                           |
| `app/(protector)/home.tsx`            | 보호자 홈                                    |
| `app/(protector)/monitoring.tsx`      | 보호자 모니터링                              |
| `app/(protector)/community.tsx`       | 보호자 커뮤니티                              |
| `app/(protector)/blog.tsx`            | 보호자 블로그                                |
| `app/(protector)/mypage.tsx`          | 보호자 마이페이지                            |
| `app/(provider)/_layout.tsx`          | 공급자 탭 레이아웃                           |
| `app/(provider)/home.tsx`             | 공급자 홈                                    |
| `app/(provider)/schedule.tsx`         | 공급자 일정                                  |
| `app/(provider)/community.tsx`        | 공급자 커뮤니티                              |
| `app/(provider)/blog.tsx`             | 공급자 블로그                                |
| `app/(provider)/mypage.tsx`           | 공급자 마이페이지                            |

### 1.2 수정된 파일

| 파일              | 변경 내용                                        |
| ----------------- | ------------------------------------------------ |
| `app/_layout.tsx` | `(protector)`, `(provider)` 그룹 라우트 추가     |
| `app/index.tsx`   | 역할 선택 시 탭 그룹으로 이동 (`router.replace`) |

### 1.3 네비게이션 구조

```
app/
├── _layout.tsx                    # Root Stack Navigator
├── index.tsx                      # 역할 선택 화면
├── webview.tsx                    # 기존 단일 WebView (유지)
├── (protector)/                   # 보호자 앱 그룹
│   ├── _layout.tsx               # Bottom Tab Navigator
│   ├── home.tsx                  # 홈 탭 (WebView)
│   ├── monitoring.tsx            # 모니터링 탭 (WebView)
│   ├── community.tsx             # 커뮤니티 탭 (WebView)
│   ├── blog.tsx                  # 블로그 탭 (WebView)
│   └── mypage.tsx                # 마이페이지 탭 (WebView)
├── (provider)/                    # 공급자 앱 그룹
│   ├── _layout.tsx               # Bottom Tab Navigator
│   ├── home.tsx                  # 홈 탭 (WebView)
│   ├── schedule.tsx              # 일정 탭 (WebView)
│   ├── community.tsx             # 커뮤니티 탭 (WebView)
│   ├── blog.tsx                  # 블로그 탭 (WebView)
│   └── mypage.tsx                # 마이페이지 탭 (WebView)
```

---

## 2. 탭 구성

### 2.1 보호자 (Protector) 탭

| Index | 탭 이름    | WebView URL | 아이콘   |
| ----- | ---------- | ----------- | -------- |
| 0     | 모니터링   | /monitoring | calendar |
| 1     | 커뮤니티   | /community  | users    |
| 2     | 홈         | /home       | home     |
| 3     | 블로그     | /blog       | book     |
| 4     | 마이페이지 | /mypage     | user     |

### 2.2 공급자 (Provider) 탭

| Index | 탭 이름    | WebView URL | 아이콘   |
| ----- | ---------- | ----------- | -------- |
| 0     | 일정       | /schedule   | calendar |
| 1     | 커뮤니티   | /community  | users    |
| 2     | 홈         | /home       | home     |
| 3     | 블로그     | /blog       | book     |
| 4     | 마이페이지 | /mypage     | user     |

### 2.3 탭바 스타일 (`constants/tabs.ts`)

```typescript
export const TAB_BAR_STYLE = {
  activeColor: '#E74C3C', // 활성 탭 색상
  inactiveColor: '#666666', // 비활성 탭 색상
  backgroundColor: '#FFFFFF', // 탭바 배경색
  height: 60, // 탭바 높이
  labelFontSize: 12, // 라벨 폰트 크기
  iconSize: 24, // 아이콘 크기
};
```

---

## 3. 양방향 통신 프로토콜

### 3.1 웹 → 네이티브 메시지 타입 (`WebViewBridge.ts`)

```typescript
// 기존 브릿지 (로그인 관련)
type BridgeCallMessage = {
  type: 'BRIDGE_CALL';
  method: 'savelogin' | 'offlogin' | 'autologin';
  params: object;
  callback: string;
};

// 네비게이션 메시지 (UI 제어)
type NavigationMessage = {
  type: 'NAVIGATION';
  action:
    | 'SET_TITLE' // 헤더 타이틀 변경
    | 'SET_BACK_BUTTON' // 뒤로가기 버튼 표시/숨김
    | 'UPDATE_BADGE' // 탭 뱃지 업데이트
    | 'SHOW_HEADER' // 헤더 표시
    | 'HIDE_HEADER' // 헤더 숨김
    | 'NAVIGATE_TO_TAB' // 특정 탭으로 이동
    | 'SHOW_ALERT' // 알럿 표시
    | 'SHARE'; // 공유 기능
  payload: object;
};
```

### 3.2 네이티브 → 웹 이벤트 타입

```typescript
type NativeToWebEvent =
  | 'TAB_CHANGED' // 탭 변경됨
  | 'BACK_PRESSED' // 뒤로가기 버튼 클릭
  | 'REFRESH' // 당겨서 새로고침
  | 'HEADER_ACTION' // 헤더 액션 버튼 클릭
  | 'PUSH_RECEIVED' // 푸시 알림 수신
  | 'ALERT_RESPONSE'; // 알럿 응답
```

### 3.3 웹앱에서 사용할 API (`window.nativeBridge`)

```javascript
window.nativeBridge = {
  // 헤더 타이틀 설정
  setTitle: (title) => { ... },

  // 뒤로가기 버튼 설정
  setBackButton: (visible, callback) => { ... },

  // 탭 뱃지 업데이트
  updateBadge: (tabIndex, count) => { ... },

  // 헤더 표시/숨김
  showHeader: () => { ... },
  hideHeader: () => { ... },

  // 특정 탭으로 이동
  navigateToTab: (tabIndex) => { ... },

  // 알럿 표시
  showAlert: (title, message, buttons) => { ... },

  // 공유 기능
  share: (title, message, url) => { ... },

  // 환경 정보
  isReactNative: true,
  platform: 'ios' | 'android'
};

// 전역 플래그
window.IS_REACT_NATIVE = true;
window.PLATFORM = 'ios' | 'android';

// 네이티브 이벤트 리스너
window.onNativeMessage = (message) => {
  const { event, payload } = message;
  // 이벤트 처리...
};
```

---

## 4. 웹앱 측 대응 사항

> Next.js 웹앱에서 구현해야 할 내용

### 4.1 환경 감지

```typescript
// utils/platform.ts
export const isReactNativeWebView = () => {
  return typeof window !== 'undefined' && window.IS_REACT_NATIVE === true;
};

export const getPlatform = () => {
  return typeof window !== 'undefined' ? window.PLATFORM : null;
};
```

### 4.2 네이티브 헤더/푸터 숨김

```tsx
// components/Layout.tsx
const Layout = ({ children }) => {
  const isNative = isReactNativeWebView();

  return (
    <>
      {!isNative && <Header />}
      <main>{children}</main>
      {!isNative && <BottomNavigation />}
    </>
  );
};
```

### 4.3 브릿지 API 호출 Hook

```typescript
// hooks/useNativeBridge.ts
export function useNativeBridge() {
  const isNative = isReactNativeWebView();

  const setTitle = useCallback((title: string) => {
    if (isNative && window.nativeBridge?.setTitle) {
      window.nativeBridge.setTitle(title);
    }
  }, [isNative]);

  const updateBadge = useCallback((tabIndex: number, count: number) => {
    if (isNative && window.nativeBridge?.updateBadge) {
      window.nativeBridge.updateBadge(tabIndex, count);
    }
  }, [isNative]);

  const showAlert = useCallback((title: string, message: string, buttons?: AlertButton[]) => {
    if (isNative && window.nativeBridge?.showAlert) {
      window.nativeBridge.showAlert(title, message, buttons);
    } else {
      // 웹 fallback
      alert(`${title}\n${message}`);
    }
  }, [isNative]);

  return { isNative, setTitle, updateBadge, showAlert, ... };
}
```

### 4.4 네이티브 이벤트 리스너 Hook

```typescript
// hooks/useNativeEvents.ts
export function useNativeEvents(handlers: {
  onTabChanged?: (payload: { path: string; role: string }) => void;
  onBackPressed?: () => void;
  onRefresh?: () => void;
}) {
  useEffect(() => {
    if (!isReactNativeWebView()) return;

    const handleNativeMessage = (message: { event: string; payload: any }) => {
      switch (message.event) {
        case 'TAB_CHANGED':
          handlers.onTabChanged?.(message.payload);
          break;
        case 'BACK_PRESSED':
          handlers.onBackPressed?.();
          break;
        case 'REFRESH':
          handlers.onRefresh?.();
          break;
      }
    };

    window.onNativeMessage = handleNativeMessage;
    return () => {
      window.onNativeMessage = undefined;
    };
  }, [handlers]);
}
```

### 4.5 페이지별 타이틀 설정 예시

```tsx
// pages/home.tsx
export default function HomePage() {
  const { setTitle } = useNativeBridge();

  useEffect(() => {
    setTitle('홈');
  }, [setTitle]);

  return <div>...</div>;
}
```

---

## 5. 체크리스트

### 5.1 네이티브 앱 (완료)

- [x] Bottom Tab Navigator 구현 (expo-router Tabs 사용)
- [x] 보호자 탭 그룹 생성 (5탭)
- [x] 공급자 탭 그룹 생성 (5탭)
- [x] 역할 선택 후 그룹 라우팅 동작
- [x] TabWebView 컴포넌트 생성
- [x] 탭별 URL 매핑 정상 동작
- [x] 기존 브릿지 기능 유지 (로그인/자동로그인)
- [x] 네비게이션 브릿지 확장 (SET_TITLE, UPDATE_BADGE 등)
- [x] 탭 뱃지 시스템 (Zustand 스토어)
- [x] 탭바 스타일 (활성/비활성 색상)
- [x] Safe Area 처리

### 5.2 웹앱 (대기)

- [ ] `window.IS_REACT_NATIVE` 환경 감지
- [ ] 네이티브 환경에서 헤더/푸터 숨김
- [ ] `window.nativeBridge` API 호출 구현
- [ ] `window.onNativeMessage` 이벤트 리스너 구현
- [ ] 페이지별 타이틀 설정

### 5.3 테스트 (대기)

- [ ] iOS 시뮬레이터 테스트
- [ ] Android 에뮬레이터 테스트
- [ ] 실기기 테스트
- [ ] 메모리 사용량 확인

---

## 6. 네이티브 헤더 구현 (Phase 7) - ✅ 완료 (2025-11-26)

> 네이티브 헤더 구현 완료. 탭별 타이틀 표시 및 웹뷰 연동 지원

### 6.1 헤더 요구사항

| 요소               | 설명                                  | 동작                           |
| ------------------ | ------------------------------------- | ------------------------------ |
| **타이틀**         | 현재 페이지/탭에 맞는 텍스트 표시     | URL 또는 웹 메시지로 동적 변경 |
| **뒤로가기 버튼**  | 웹뷰 내 히스토리 또는 스택 네비게이션 | 조건부 표시 (홈에서는 숨김)    |
| **헤더 색상**      | 페이지별 테마 색상 지원               | 기본 흰색, 필요시 동적 변경    |
| **우측 액션 버튼** | 알림, 검색, 설정 등                   | 페이지별 커스텀 가능           |

### 6.2 헤더 상태 관리

```typescript
// stores/headerStore.ts (신규 생성)
interface HeaderState {
  title: string;
  showBackButton: boolean;
  backgroundColor: string;
  titleColor: string;
  rightActions: HeaderAction[];
}

interface HeaderAction {
  icon: string;
  onPress: () => void;
}
```

### 6.3 탭/URL별 기본 헤더 설정

| 탭          | 기본 타이틀     | 뒤로가기 | 색상 |
| ----------- | --------------- | -------- | ---- |
| 홈          | "순시미" (로고) | ❌ 숨김  | 흰색 |
| 모니터링    | "모니터링"      | ❌ 숨김  | 흰색 |
| 커뮤니티    | "커뮤니티"      | ❌ 숨김  | 흰색 |
| 블로그      | "블로그"        | ❌ 숨김  | 흰색 |
| 마이페이지  | "마이페이지"    | ❌ 숨김  | 흰색 |
| 상세 페이지 | 웹에서 전달     | ✅ 표시  | 흰색 |

### 6.4 구현 방식 옵션

#### 옵션 A: Expo Router 헤더 활용 (권장)

```typescript
// _layout.tsx
<Tabs
  screenOptions={{
    headerShown: true,
    header: ({ route }) => <CustomHeader route={route} />,
  }}
>
```

#### 옵션 B: 커스텀 헤더 컴포넌트

```typescript
// components/native/NativeHeader.tsx
export function NativeHeader({ title, showBack, onBack, rightActions }) {
  return (
    <SafeAreaView>
      <View style={styles.header}>
        {showBack && <BackButton onPress={onBack} />}
        <Text style={styles.title}>{title}</Text>
        <RightActions actions={rightActions} />
      </View>
    </SafeAreaView>
  );
}
```

### 6.5 웹 → 네이티브 헤더 제어

웹뷰에서 헤더를 동적으로 제어하기 위한 브릿지 메시지:

```javascript
// 웹에서 호출
window.nativeBridge.setHeader({
  title: '게시글 상세',
  showBackButton: true,
  backgroundColor: '#FFFFFF',
  rightActions: [
    { icon: 'share', action: 'SHARE' },
    { icon: 'bookmark', action: 'BOOKMARK' },
  ],
});
```

### 6.6 뒤로가기 처리 로직

```typescript
const handleBackPress = () => {
  // 1. 웹뷰 히스토리 확인
  if (webViewRef.current?.canGoBack()) {
    webViewRef.current.goBack();
    return;
  }

  // 2. 스택 네비게이션 확인
  if (navigation.canGoBack()) {
    navigation.goBack();
    return;
  }

  // 3. 탭 홈으로 이동 (최후 수단)
  // 또는 아무 동작 없음
};
```

### 6.7 체크리스트

- [ ] `headerStore.ts` 생성 (Zustand)
- [ ] `NativeHeader.tsx` 컴포넌트 생성
- [ ] `_layout.tsx`에서 `headerShown: true` 및 커스텀 헤더 적용
- [ ] 탭별 기본 헤더 설정 적용
- [ ] `SET_HEADER` 브릿지 메시지 처리 구현
- [ ] 뒤로가기 버튼 로직 구현
- [ ] 웹뷰 `canGoBack` 상태 추적
- [ ] Safe Area 처리 (iOS 노치, Android 상태바)
- [ ] 헤더 우측 액션 버튼 시스템
- [ ] 헤더 애니메이션 (선택사항)

### 6.8 우선순위

1. **P0 (필수)**: 기본 헤더 표시, 탭별 타이틀
2. **P1 (중요)**: 뒤로가기 버튼, 웹뷰 히스토리 연동
3. **P2 (선택)**: 동적 색상 변경, 우측 액션 버튼
4. **P3 (나중)**: 헤더 애니메이션, 스크롤 연동 숨김

---

## 7. 참고 자료

- [Expo Router Tabs](https://docs.expo.dev/router/advanced/tabs/)
- [React Navigation Bottom Tabs](https://reactnavigation.org/docs/bottom-tab-navigator/)
- [React Native WebView Docs](https://github.com/react-native-webview/react-native-webview/blob/master/docs/Guide.md)
- [Zustand State Management](https://zustand-demo.pmnd.rs/)
