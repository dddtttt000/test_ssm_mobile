# React Native Expo 마이그레이션 계획서

**프로젝트**: ANL SSM Frontend - React Native 전환  
**대상 앱**: ssm-protector-front, ssm-provider-front  
**작성일**: 2025-11-21

---

## 📋 목차

1. [개요](#개요)
2. [기존 네이티브 앱 분석](#기존-네이티브-앱-분석)
3. [아키텍처 분석](#아키텍처-분석)
4. [마이그레이션 전략 비교](#마이그레이션-전략-비교)
5. [권장 프로젝트 구조](#권장-프로젝트-구조)
6. [기술 스택](#기술-스택)
7. [네이티브 기능 구현 계획](#네이티브-기능-구현-계획)
8. [구현 계획](#구현-계획)
9. [베스트 프랙티스](#베스트-프랙티스)
10. [리스크 & 고려사항](#리스크--고려사항)

---

## 개요

### 목표

- **ssm-protector-front** (보호자 포털)와 **ssm-provider-front** (공급자 포털)를 React Native Expo 앱으로 전환
- **단일 앱**으로 개발하되, 로그인 시 **사용자 역할(보호자/공급자)**에 따라 다른 WebView 페이지로 분기
- WebView를 통해 기존 Next.js 웹 애플리케이션을 모바일 앱에 임베딩

### 현재 상태

#### Next.js 웹 앱

- **Tech Stack**: Next.js 14, React 18.2, TypeScript
- **구조**: `/src` 디렉토리 구조 (app, components, config, context, actions, hooks, lib, data, services, store, types)
- **상태 관리**: Zustand + React Query
- **UI**: Radix UI + Tailwind CSS + shadcn
- **주요 기능**: Google Maps, Notion CMS, React Email, TipTap 에디터

#### 기존 네이티브 앱

- **플랫폼**: Android (Java), iOS (Objective-C/Swift)
- **아키텍처**: WebView 기반 하이브리드 앱
- **버전**: v1.0.4
- **Package ID**:
  - 보호자: com.soonseeme.protector
  - 공급자: com.soonseeme.provider2

---

## 기존 네이티브 앱 분석

### 개요

현재 `mobile/` 디렉토리에는 이미 구축된 네이티브 앱이 존재합니다:

- **보호자 앱** (Guardian App): `soonSeeMe/` (Android), `iOS/SoonSeeMe/` (iOS)
- **공급자 앱** (Provider App): `soonSeeMeManager/` (Android), `iOS/SoonSeeMeManager/` (iOS)

이 앱들은 **WebView + 네이티브 기능 하이브리드** 방식으로 구현되어 있으며, 다음과 같은 구조를 가지고 있습니다:

### 기존 기술 스택

#### Android

```gradle
// build.gradle 주요 의존성
- Firebase Cloud Messaging (FCM) - 푸시 알림
- OneSignal 4.x - 푸시 알림 서비스
- Kakao SDK v2.13.0 - 소셜 로그인, 공유, 채널
- Naver OAuth 5.10.0 - 네이버 로그인
- Facebook SDK - 페이스북 로그인
- Lottie 5.0.2 - 애니메이션
- CameraKit - 커스텀 카메라 모듈
- UCrop 2.2.6 - 이미지 크롭/편집
- Dexter 5.0.0 - 런타임 권한 관리
- Google Play Services Location - 위치 서비스
- Volley 1.2.1 - HTTP 통신
- Google Play In-App Update - 앱 업데이트
```

#### iOS

```ruby
# Podfile 주요 의존성
- Firebase/Messaging - FCM
- KakaoSDKAuth, KakaoSDKUser, KakaoSDKShare - 카카오
- NaverThirdPartyLogin - 네이버 로그인
- FBSDKLoginKit - 페이스북 로그인
- lottie-ios - 애니메이션
```

### 주요 네이티브 기능 (JavaScriptInterface 분석)

기존 앱은 WebView에서 JavaScript Interface를 통해 다음 네이티브 기능들을 호출합니다:

#### 1. 카메라 & 이미지 처리

```javascript
// WebView → Native 호출
window.AndroidBridge.openCamera(idx, type);
window.AndroidBridge.onceCamera(idx, type, seq);
window.AndroidBridge.camera(uploadUrl, dataVal, callback);
window.AndroidBridge.image(uploadUrl, dataVal, callback);
window.AndroidBridge.picker(uploadUrl, dataVal, callback);
window.AndroidBridge.captureImage(uploadUrl, dataVal, callback);
window.AndroidBridge.shareImage(mimetype, base64String, title);
```

**기능**:

- 카메라 촬영 (CameraKit 커스텀 UI)
- 갤러리에서 이미지 선택
- 이미지 크롭/편집 (UCrop)
- 서버 업로드 (Base64 → File)
- 이미지 공유

#### 2. 소셜 로그인

```javascript
// Kakao
window.AndroidBridge.openKakaoLogin(callback)

// Naver
window.AndroidBridge.openNaverLogin(callback)
window.AndroidBridge.openNaverLogout(callback)

// 결과 → WebView
callback({ success: true, token: "...", user: {...} })
```

**지원 플랫폼**:

- Kakao Login (SDK v2.13.0)
- Naver Login (OAuth 5.10.0)
- Facebook Login (Meta SDK)

#### 3. 푸시 알림

```javascript
window.AndroidBridge.getpushtoken(callback);
window.AndroidBridge.togglePushReception(callback);
window.AndroidBridge.getPushReception(callback);
window.AndroidBridge.setPermissionNotification(callbackUrl);
window.AndroidBridge.checkPermissionNotification(callbackUrl);
window.AndroidBridge.subscribeToTopic(event, callbackUrl);
window.AndroidBridge.unsubscribeFromTopic(event, callbackUrl);
```

**기능**:

- FCM 토큰 가져오기
- 푸시 수신 토글
- 알림 권한 요청
- Topic 구독/구독 해제

#### 4. 소셜 공유

```javascript
window.AndroidBridge.sendShare(target, title, message, imageUrl, link);
window.AndroidBridge.openKakaoChannel(channelId);
```

**지원**:

- Kakao Talk 공유
- Kakao Channel (채널 챗)
- 일반 SNS 공유

#### 5. 외부 앱 실행

```javascript
window.AndroidBridge.openYoutube(domain, channel);
window.AndroidBridge.openInstagram(domain, channel);
window.AndroidBridge.openBrowser(url);
```

#### 6. 로컬 저장소 (자동 로그인)

```javascript
window.AndroidBridge.savelogin(loginid, passwd, callback);
window.AndroidBridge.offlogin(callback);
window.AndroidBridge.autologin(callback);
```

**저장소**: Android SharedPreferences / iOS UserDefaults

#### 7. 앱 정보

```javascript
window.AndroidBridge.getAppInfo(callback);
// 반환: { version, os, deviceId, pushToken, ... }
```

#### 8. UI 제어

```javascript
window.AndroidBridge.closeButton();
window.AndroidBridge.showBackButton();
window.AndroidBridge.hideBackButton();
window.AndroidBridge.setTitleText(title);
window.AndroidBridge.showMessage(message);
window.AndroidBridge.openPopup(url, callbackUrl);
```

### 권한 요구사항

#### Android (AndroidManifest.xml)

```xml
<!-- 필수 권한 -->
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" />
<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" />
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

<!-- 선택적 권한 -->
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.CALL_PHONE" />
<uses-permission android:name="android.permission.READ_PHONE_STATE" />
```

#### iOS (Info.plist)

```xml
<key>NSCameraUsageDescription</key>
<string>카메라를 사용하여 사진을 촬영합니다.</string>
<key>NSPhotoLibraryUsageDescription</key>
<string>갤러리에서 사진을 선택합니다.</string>
<key>NSLocationWhenInUseUsageDescription</key>
<string>위치 정보를 사용하여 서비스를 제공합니다.</string>
```

### 딥링킹 (URL Schemes)

#### Android

```xml
<data android:scheme="soonseemeapp" />
<data android:host="showpage" />
```

#### iOS

```xml
<string>soonseemeapp</string>
<string>kakao{NATIVE_APP_KEY}</string>
<string>fb{FACEBOOK_APP_ID}</string>
```

### 외부 앱 연동 (LSApplicationQueriesSchemes)

기존 앱은 다음 외부 앱들과 연동합니다:

- **소셜**: kakaotalk, instagram, youtube, naver
- **결제**: 20+ 은행/카드사 앱 (KB, 신한, 하나, 우리, 롯데, 현대 등)
- **통신사 인증**: SKT, KT, LG U+
- **간편결제**: Payco, Toss, Samsung Pay

### Services

#### Android

```xml
<!-- 위치 리포팅 백그라운드 서비스 -->
<service android:name=".service.ReportLocationService"
         android:foregroundServiceType="location" />

<!-- FCM 푸시 알림 -->
<service android:name=".firebase.MyFirebaseMessagingService">
    <intent-filter>
        <action android:name="com.google.firebase.MESSAGING_EVENT"/>
    </intent-filter>
</service>

<!-- TTS (Text-to-Speech) -->
<service android:name=".service.TTSService" />
```

### 앱별 차이점

| 항목            | 보호자 앱                        | 공급자 앱                         |
| --------------- | -------------------------------- | --------------------------------- |
| Package ID      | com.soonseeme.protector          | com.soonseeme.provider2           |
| Kakao API Key   | 35534e248f3a42639df18bd62b1b4ac0 | 2e6542e7fdf48d6d0da7af8a3379553e  |
| Facebook App ID | 1519890311922181                 | 1519890311922181                  |
| Test URL        | https://test.soonseeme.com/      | https://staff-test.soonseeme.com/ |
| 네이티브 기능   | 동일                             | 동일                              |

**결론**: 두 앱은 거의 동일한 네이티브 기능을 사용하며, Kakao API 키와 WebView URL만 다릅니다.

---

## 아키텍처 분석

### 접근 방식 1: 역할 기반 WebView 분기 (권장 ⭐)

```
┌─────────────────────────────────────────────────┐
│   React Native Expo - 단일 앱 (SSM Mobile)       │
│                                                 │
│  ┌─────────────────────────────────────────┐   │
│  │   인증 & 역할 관리                        │   │
│  │   - 통합 로그인 화면                      │   │
│  │   - 역할 선택/자동 감지 (보호자/공급자)    │   │
│  │   - Zustand + Expo SecureStore           │   │
│  └─────────────────────────────────────────┘   │
│                                                 │
│  ┌─────────────────────────────────────────┐   │
│  │   Expo Router (Role-based Navigation)   │   │
│  │                                          │   │
│  │   Stack.Protected (role === 'protector') │   │
│  │   ├─ (protector)/                        │   │
│  │   │  ├─ home.tsx → WebView               │   │
│  │   │  └─ profile.tsx → WebView            │   │
│  │                                          │   │
│  │   Stack.Protected (role === 'provider')  │   │
│  │   └─ (provider)/                         │   │
│  │      ├─ home.tsx → WebView               │   │
│  │      └─ services.tsx → WebView           │   │
│  └─────────────────────────────────────────┘   │
│                                                 │
│  ┌─────────────────────────────────────────┐   │
│  │   Role-aware WebView Container          │   │
│  │  ┌─────────────────────────────────┐    │   │
│  │  │  Dynamic URL Loading            │    │   │
│  │  │                                 │    │   │
│  │  │  role === 'protector'           │    │   │
│  │  │  → protector.soonseeme.com      │    │   │
│  │  │                                 │    │   │
│  │  │  role === 'provider'            │    │   │
│  │  │  → provider.soonseeme.com       │    │   │
│  │  └─────────────────────────────────┘    │   │
│  └─────────────────────────────────────────┘   │
│                                                 │
│  ┌─────────────────────────────────────────┐   │
│  │   공통 네이티브 기능                      │   │
│  │   - Push Notifications                  │   │
│  │   - Camera/Gallery                      │   │
│  │   - Geolocation                         │   │
│  │   - Biometric Auth                      │   │
│  │   - Secure Storage (역할 정보 저장)       │   │
│  └─────────────────────────────────────────┘   │
└─────────────────────────────────────────────────┘
```

**장점**:

- ✅ 기존 Next.js 코드를 **거의 그대로** 사용 가능
- ✅ 빠른 개발 및 배포 (2-4주)
- ✅ 웹과 앱의 기능 동기화 용이
- ✅ Next.js의 SSR/SSG 기능 활용 가능
- ✅ 기존 팀의 Next.js 전문성 활용

**단점**:

- ❌ 진정한 네이티브 성능이 아님
- ❌ WebView의 메모리 오버헤드
- ❌ 복잡한 네이티브 기능 통합 시 제약
- ❌ WebView와 Native 간 통신 필요

### 접근 방식 2: 완전 리팩토링 (Native First)

```
┌─────────────────────────────────────────┐
│   React Native Expo App (Pure Native)   │
│                                         │
│  ┌────────────────────────────────┐    │
│  │   Expo Router / Navigation     │    │
│  └────────────────────────────────┘    │
│                                         │
│  ┌────────────────────────────────┐    │
│  │   Screens (전체 재작성)         │    │
│  │  - Native Components           │    │
│  │  - React Native Paper/UI       │    │
│  └────────────────────────────────┘    │
│                                         │
│  ┌────────────────────────────────┐    │
│  │   Business Logic (마이그레이션) │    │
│  │  - Zustand Store               │    │
│  │  - React Query                 │    │
│  │  - API Services                │    │
│  └────────────────────────────────┘    │
└─────────────────────────────────────────┘
```

**장점**:

- ✅ 최적의 네이티브 성능
- ✅ 네이티브 UX/UI 패턴 활용
- ✅ 오프라인 기능 구현 용이
- ✅ 앱 스토어 최적화

**단점**:

- ❌ 개발 기간 3-6개월 이상
- ❌ 모든 UI/UX 재구현 필요
- ❌ 높은 초기 비용
- ❌ 웹-앱 기능 불일치 리스크

---

## 마이그레이션 전략 비교

### Option A: 새 프로젝트 생성 - 단일 앱 구조 (권장 ⭐)

#### 프로젝트 구조

```
anl-ssm-mobile/                    # 새 React Native 프로젝트 (단일 앱)
├── app/                           # Expo Router (파일 기반 라우팅)
│   ├── _layout.tsx                # 루트 레이아웃 (인증/역할 처리)
│   ├── index.tsx                  # 초기 화면 (스플래시/리다이렉트)
│   │
│   ├── (auth)/                    # 인증 그룹 (비로그인 사용자)
│   │   ├── _layout.tsx
│   │   ├── login.tsx              # 통합 로그인
│   │   └── role-select.tsx        # 역할 선택 (필요시)
│   │
│   ├── (protector)/               # 보호자 전용 화면
│   │   ├── _layout.tsx            # 보호자 레이아웃
│   │   ├── index.tsx              # 보호자 홈 (WebView)
│   │   ├── profile.tsx            # 프로필 (WebView)
│   │   └── notifications.tsx      # 알림 (WebView)
│   │
│   └── (provider)/                # 공급자 전용 화면
│       ├── _layout.tsx            # 공급자 레이아웃
│       ├── index.tsx              # 공급자 홈 (WebView)
│       ├── services.tsx           # 서비스 관리 (WebView)
│       └── bookings.tsx           # 예약 관리 (WebView)
│
├── components/                    # 공통 컴포넌트
│   ├── webview/
│   │   ├── RoleBasedWebView.tsx   # 역할별 WebView 컨테이너
│   │   └── WebViewBridge.tsx      # 통신 브릿지
│   ├── auth/
│   │   ├── LoginForm.tsx
│   │   └── RoleSelector.tsx
│   └── common/
│       ├── LoadingSpinner.tsx
│       └── ErrorBoundary.tsx
│
├── store/                         # 상태 관리
│   ├── authStore.ts               # 인증 & 역할 상태
│   ├── webviewStore.ts            # WebView 상태
│   └── types.ts
│
├── services/                      # 비즈니스 로직
│   ├── auth/
│   │   ├── authService.ts         # 인증 API
│   │   └── roleManager.ts         # 역할 관리
│   ├── native/
│   │   ├── notifications.ts
│   │   ├── camera.ts
│   │   └── location.ts
│   └── bridge/
│       └── webviewBridge.ts       # Native ↔ Web 통신
│
├── config/
│   ├── webview.config.ts          # WebView URL 설정 (역할별)
│   ├── navigation.config.ts       # 네비게이션 설정
│   └── env.ts                     # 환경 변수
│
├── constants/
│   ├── roles.ts                   # 역할 상수
│   └── routes.ts                  # 라우트 상수
│
├── utils/
│   ├── storage.ts                 # SecureStore 유틸
│   └── validators.ts
│
├── assets/                        # 에셋
│   ├── icons/
│   └── images/
│
├── app.json                       # Expo 설정 (단일 앱)
├── package.json
└── tsconfig.json
```

**핵심 설계 원칙**:

- ✅ **단일 앱, 단일 bundle ID**: com.soonseeme.mobile
- ✅ **Expo Router Groups**: 역할별 화면 그룹 분리
- ✅ **Stack.Protected**: 역할 기반 접근 제어
- ✅ **동적 WebView URL**: 로그인 시 역할에 따라 다른 웹 URL 로드

**장점**:

- ✅ 깨끗한 시작점, 기술 부채 없음
- ✅ 단일 앱 관리 (배포, 버전관리 단순)
- ✅ 코드 공유 극대화 (네이티브 기능)
- ✅ 사용자 역할 전환 가능 (한 앱에서)
- ✅ CI/CD 파이프라인 최적화 용이
- ✅ Git 히스토리 깔끔

**단점**:

- ❌ 초기 라우팅 로직 복잡도
- ❌ 역할별 권한 관리 필요
- ❌ 테스팅 시나리오 증가

### Option B: 기존 Monorepo에 통합

#### 프로젝트 구조

```
anl-ssm-frontend/                  # 기존 프로젝트
├── web-apps/                      # 기존 앱 이동
│   ├── ssm-cafe-front/
│   ├── ssm-adm-front/
│   ├── ssm-provider-front/
│   └── ssm-protector-front/
│
├── mobile/                        # 새로 추가 (단일 앱)
│   ├── app/                       # Expo Router
│   │   ├── _layout.tsx
│   │   ├── (auth)/
│   │   ├── (protector)/
│   │   └── (provider)/
│   ├── components/
│   ├── store/
│   ├── services/
│   ├── app.json
│   └── package.json
│
├── packages/
│   ├── shared-web/                # 웹 공통
│   └── shared-mobile/             # 모바일 공통
│
├── package.json
└── turbo.json
```

**장점**:

- ✅ 단일 저장소 관리
- ✅ 웹-모바일 코드 공유 용이
- ✅ 통합된 CI/CD
- ✅ 팀 협업 단순화

**단점**:

- ❌ 저장소 크기 증가
- ❌ 빌드 시간 증가 가능
- ❌ 웹/모바일 의존성 충돌 가능성
- ❌ React Native와 Next.js의 다른 요구사항

---

## 권장 프로젝트 구조

### 최종 권장안: 단일 앱 + 역할 기반 라우팅

```bash
anl-ssm-mobile/                    # 새 React Native 프로젝트
├── app/                           # Expo Router (파일 기반 라우팅)
│   ├── _layout.tsx                # 루트 레이아웃 (SessionProvider)
│   ├── index.tsx                  # 초기 화면 (리다이렉트 로직)
│   │
│   ├── (auth)/                    # 인증 그룹
│   │   ├── _layout.tsx
│   │   ├── login.tsx              # 통합 로그인
│   │   └── role-select.tsx        # 역할 선택 (옵션)
│   │
│   ├── (protector)/               # 보호자 전용 화면
│   │   ├── _layout.tsx            # 보호자 레이아웃 (Protected)
│   │   ├── index.tsx              # 보호자 홈
│   │   ├── profile.tsx
│   │   └── notifications.tsx
│   │
│   └── (provider)/                # 공급자 전용 화면
│       ├── _layout.tsx            # 공급자 레이아웃 (Protected)
│       ├── index.tsx              # 공급자 홈
│       ├── services.tsx
│       └── bookings.tsx
│
├── components/                    # 공통 컴포넌트
│   ├── webview/
│   │   ├── RoleBasedWebView.tsx   # 역할별 WebView 컨테이너
│   │   ├── WebViewBridge.tsx      # Native ↔ Web 통신
│   │   └── WebViewLoader.tsx      # 로딩 UI
│   ├── auth/
│   │   ├── LoginForm.tsx
│   │   ├── RoleSelector.tsx
│   │   └── BiometricAuth.tsx
│   └── common/
│       ├── LoadingSpinner.tsx
│       ├── ErrorBoundary.tsx
│       └── Toast.tsx
│
├── store/                         # Zustand 상태 관리
│   ├── authStore.ts               # 인증 & 역할 상태
│   │   # - user, role, session
│   │   # - login, logout, switchRole
│   ├── webviewStore.ts            # WebView 상태
│   └── types.ts
│
├── services/                      # 비즈니스 로직
│   ├── auth/
│   │   ├── authService.ts         # 로그인 API
│   │   ├── roleManager.ts         # 역할 관리
│   │   └── sessionManager.ts      # 세션 관리
│   ├── native/
│   │   ├── notifications.ts       # 푸시 알림
│   │   ├── camera.ts              # 카메라/갤러리
│   │   ├── location.ts            # 위치 정보
│   │   └── biometric.ts           # 생체 인증
│   └── bridge/
│       └── webviewBridge.ts       # WebView 통신 핸들러
│
├── contexts/
│   ├── SessionContext.tsx         # 세션 Provider
│   └── WebViewContext.tsx         # WebView 상태 Provider
│
├── config/
│   ├── webview.config.ts          # 역할별 WebView URL
│   │   # protector: https://protector.soonseeme.com
│   │   # provider: https://provider.soonseeme.com
│   ├── navigation.config.ts
│   └── env.ts
│
├── constants/
│   ├── roles.ts                   # UserRole enum
│   ├── routes.ts                  # 라우트 상수
│   └── webview.ts                 # WebView 설정 상수
│
├── utils/
│   ├── storage.ts                 # SecureStore 유틸
│   ├── validators.ts
│   └── navigation.ts              # 네비게이션 헬퍼
│
├── types/
│   ├── auth.ts
│   ├── user.ts
│   └── navigation.ts
│
├── hooks/
│   ├── useAuth.ts                 # 인증 훅
│   ├── useRole.ts                 # 역할 관리 훅
│   └── useWebViewBridge.ts        # WebView 통신 훅
│
├── assets/
│   ├── icons/
│   ├── images/
│   └── splash/
│
├── app.json                       # Expo 설정 (단일 앱)
├── package.json
├── tsconfig.json
├── .env.development
├── .env.production
└── README.md
```

### app.json 설정 (단일 앱)

```json
{
  "expo": {
    "name": "SSM Mobile",
    "slug": "ssm-mobile",
    "version": "1.0.0",
    "scheme": "ssm",
    "icon": "./assets/icon.png",
    "splash": {
      "image": "./assets/splash.png",
      "resizeMode": "contain",
      "backgroundColor": "#ffffff"
    },
    "ios": {
      "bundleIdentifier": "com.soonseeme.mobile",
      "supportsTablet": true,
      "infoPlist": {
        "NSCameraUsageDescription": "카메라를 사용하여 사진을 촬영합니다.",
        "NSPhotoLibraryUsageDescription": "갤러리에서 사진을 선택합니다.",
        "NSLocationWhenInUseUsageDescription": "위치 정보를 사용하여 서비스를 제공합니다."
      }
    },
    "android": {
      "package": "com.soonseeme.mobile",
      "adaptiveIcon": {
        "foregroundImage": "./assets/adaptive-icon.png",
        "backgroundColor": "#ffffff"
      },
      "permissions": [
        "CAMERA",
        "READ_EXTERNAL_STORAGE",
        "WRITE_EXTERNAL_STORAGE",
        "ACCESS_FINE_LOCATION",
        "ACCESS_COARSE_LOCATION",
        "USE_BIOMETRIC",
        "USE_FINGERPRINT"
      ]
    },
    "plugins": [
      "expo-router",
      "expo-secure-store",
      [
        "expo-notifications",
        {
          "icon": "./assets/notification-icon.png",
          "color": "#ffffff"
        }
      ],
      [
        "expo-camera",
        {
          "cameraPermission": "카메라를 사용하여 사진을 촬영합니다."
        }
      ],
      [
        "expo-location",
        {
          "locationAlwaysAndWhenInUsePermission": "위치 정보를 사용하여 서비스를 제공합니다."
        }
      ],
      "expo-local-authentication"
    ],
    "extra": {
      "eas": {
        "projectId": "your-project-id"
      }
    }
  }
}
```

---

## 네이티브 기능 구현 계획

### 기존 네이티브 기능 → React Native Expo 매핑

| 기존 네이티브 기능  | Android/iOS 구현               | React Native Expo 패키지                                  | 복잡도 | 구현 Phase |
| ------------------- | ------------------------------ | --------------------------------------------------------- | ------ | ---------- |
| **카메라 촬영**     | CameraKit (커스텀)             | `expo-camera`                                             | ⭐     | MVP        |
| **갤러리 선택**     | Image Picker                   | `expo-image-picker`                                       | ⭐     | MVP        |
| **이미지 크롭**     | UCrop                          | `expo-image-manipulator`                                  | ⭐⭐   | MVP        |
| **이미지 공유**     | Intent/Share                   | `expo-sharing`                                            | ⭐     | MVP        |
| **푸시 알림**       | FCM + OneSignal                | `expo-notifications` + `@react-native-firebase/messaging` | ⭐⭐   | MVP        |
| **Kakao 로그인**    | Kakao SDK v2.13.0              | WebView OAuth                                             | ⭐⭐⭐ | MVP        |
| **Naver 로그인**    | Naver OAuth 5.10.0             | WebView OAuth                                             | ⭐⭐⭐ | MVP        |
| **Facebook 로그인** | Facebook SDK                   | `react-native-fbsdk-next`                                 | ⭐⭐   | Phase 2    |
| **Kakao 공유**      | Kakao SDK v2-share             | WebView 방식                                              | ⭐⭐   | MVP        |
| **Kakao Channel**   | Kakao SDK                      | `expo-linking` (URL Scheme)                               | ⭐     | MVP        |
| **위치 서비스**     | Google Play Services           | `expo-location`                                           | ⭐     | Phase 2    |
| **로컬 저장소**     | SharedPreferences/UserDefaults | `expo-secure-store`                                       | ⭐     | MVP        |
| **딥링킹**          | Intent Filter/URL Schemes      | `expo-linking`                                            | ⭐     | MVP        |
| **앱 정보**         | PackageInfo                    | `expo-application` + `expo-device`                        | ⭐     | MVP        |
| **Lottie**          | Lottie Android/iOS             | `lottie-react-native`                                     | ⭐     | MVP        |
| **외부 앱 실행**    | Intent/openURL                 | `expo-linking` + `Linking` API                            | ⭐     | MVP        |
| **인앱 업데이트**   | Google Play In-App Update      | `expo-updates` (OTA)                                      | ⭐⭐   | Phase 2    |
| **생체 인증**       | Android Biometric/Touch ID     | `expo-local-authentication`                               | ⭐     | Phase 2    |

### WebView ↔ Native 통신 인터페이스

기존 JavaScriptInterface를 React Native로 마이그레이션:

#### 카메라 & 이미지

```typescript
// services/bridge/cameraService.ts
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';

export const handleCameraRequest = async (
  type: 'camera' | 'gallery' | 'picker',
  callback: string,
) => {
  let result;

  if (type === 'camera') {
    await ImagePicker.requestCameraPermissionsAsync();
    result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });
  } else {
    await ImagePicker.requestMediaLibraryPermissionsAsync();
    result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: type === 'picker',
      quality: 0.8,
    });
  }

  if (!result.canceled) {
    // WebView로 결과 전송
    webViewRef.current?.postMessage(
      JSON.stringify({
        type: 'cameraResult',
        callback,
        data: result.assets[0],
      }),
    );
  }
};
```

#### 소셜 로그인 (WebView OAuth 방식)

```typescript
// services/bridge/authService.ts
export const handleKakaoLogin = async (callback: string) => {
  // WebView 팝업으로 Kakao OAuth 페이지 열기
  const authUrl = `https://kauth.kakao.com/oauth/authorize?...`;

  // 또는 서버에서 처리한 후 토큰 받기
  const response = await fetch('https://api.soonseeme.com/auth/kakao/callback');
  const { token, user } = await response.json();

  // WebView로 결과 전송
  webViewRef.current?.postMessage(
    JSON.stringify({
      type: 'kakaoLoginResult',
      callback,
      data: { success: true, token, user },
    }),
  );
};
```

#### 푸시 알림

```typescript
// services/bridge/notificationService.ts
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';

export const getPushToken = async (callback: string) => {
  if (!Device.isDevice) {
    return null;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    return null;
  }

  const token = (await Notifications.getExpoPushTokenAsync()).data;

  webViewRef.current?.postMessage(
    JSON.stringify({
      type: 'pushTokenResult',
      callback,
      data: { token },
    }),
  );

  return token;
};

export const subscribeToTopic = async (topic: string, callback: string) => {
  // Firebase Messaging Topic 구독
  // @react-native-firebase/messaging 사용
  webViewRef.current?.postMessage(
    JSON.stringify({
      type: 'subscribeResult',
      callback,
      data: { success: true, topic },
    }),
  );
};
```

#### 외부 앱 실행

```typescript
// services/bridge/linkingService.ts
import * as Linking from 'expo-linking';

export const openYoutube = async (channel: string) => {
  const youtubeUrl = `https://www.youtube.com/@${channel}`;
  const supported = await Linking.canOpenURL(youtubeUrl);

  if (supported) {
    await Linking.openURL(youtubeUrl);
  }
};

export const openInstagram = async (username: string) => {
  const instagramUrl = `https://www.instagram.com/${username}/`;
  await Linking.openURL(instagramUrl);
};

export const openKakaoChannel = async (channelId: string) => {
  const kakaoUrl = `kakaoplus://plusfriend/home/${channelId}`;
  const supported = await Linking.canOpenURL(kakaoUrl);

  if (supported) {
    await Linking.openURL(kakaoUrl);
  } else {
    // 카카오톡 미설치 시 웹 버전으로 폴백
    await Linking.openURL(`https://pf.kakao.com/${channelId}`);
  }
};
```

#### 로컬 저장소

```typescript
// services/bridge/storageService.ts
import * as SecureStore from 'expo-secure-store';

export const saveLogin = async (loginId: string, password: string, callback: string) => {
  await SecureStore.setItemAsync('login_id', loginId);
  await SecureStore.setItemAsync('login_pw', password);

  webViewRef.current?.postMessage(
    JSON.stringify({
      type: 'saveLoginResult',
      callback,
      data: { success: true },
    }),
  );
};

export const autoLogin = async (callback: string) => {
  const loginId = await SecureStore.getItemAsync('login_id');
  const password = await SecureStore.getItemAsync('login_pw');

  webViewRef.current?.postMessage(
    JSON.stringify({
      type: 'autoLoginResult',
      callback,
      data: loginId && password ? { loginId, password } : null,
    }),
  );
};
```

### 구현 우선순위 및 진행 현황

#### Phase 1-2: 핵심 기능 ✅ 완료

**WebView Bridge 통합** (완료):

- ✅ WebView 통합 (react-native-webview)
- ✅ 역할 기반 라우팅 (expo-router)
- ✅ 로컬 저장소 및 자동 로그인 (expo-secure-store)
- ✅ `window.android` / `window.webkit` 브릿지 인터페이스
- ✅ 콜백 문자열 처리 (`$1`, `$2` 치환)
- ✅ 에러 처리 및 타임아웃 로직

#### Phase 3: 본인인증 ✅ 완료

- ✅ Danal 본인인증 (WebView 방식)
- ✅ 기존 WebView Bridge 재사용

#### Phase 4: 카카오 로그인 🔄 진행 중

**WebView 방식으로 구현**:

- 🔄 카카오 OAuth (웹앱에서 처리)
- ⏳ 웹앱/백엔드 협업 대기 중

**관련 문서**:

- `phase4-kakao-login-guide.md`
- `phase4-collaboration-request.md`
- `phase4-kakao-test-guide.md`

#### Phase 5: 테스트 및 배포 ⏳ 대기 중

**추후 구현 (EAS Build 필요)**:

- ⏳ 푸시 알림 (expo-notifications + FCM)
- ⏳ 카메라/갤러리 (expo-image-picker)
- ⏳ 위치 서비스 (expo-location)
- ⏳ 생체 인증 (expo-local-authentication)

### 개발 환경 설정

#### package.json (MVP)

```json
{
  "dependencies": {
    "expo": "~52.0.0",
    "expo-router": "~4.0.0",
    "react-native": "0.76.x",
    "react-native-webview": "^13.x",

    "expo-notifications": "~0.28.0",
    "expo-image-picker": "~15.0.0",
    "expo-image-manipulator": "~15.0.0",
    "expo-secure-store": "~13.0.0",
    "expo-linking": "~7.0.0",
    "expo-application": "~6.0.0",
    "expo-device": "~7.0.0",

    "lottie-react-native": "^6.7.0",
    "zustand": "^4.5.4",
    "axios": "^1.7.3"
  }
}
```

#### app.json (권한 설정)

```json
{
  "expo": {
    "ios": {
      "infoPlist": {
        "NSCameraUsageDescription": "카메라를 사용하여 사진을 촬영합니다.",
        "NSPhotoLibraryUsageDescription": "갤러리에서 사진을 선택합니다.",
        "NSLocationWhenInUseUsageDescription": "위치 정보를 사용하여 서비스를 제공합니다."
      }
    },
    "android": {
      "permissions": [
        "CAMERA",
        "READ_EXTERNAL_STORAGE",
        "WRITE_EXTERNAL_STORAGE",
        "READ_MEDIA_IMAGES",
        "POST_NOTIFICATIONS",
        "INTERNET",
        "ACCESS_NETWORK_STATE"
      ]
    },
    "plugins": ["expo-router", "expo-notifications", "expo-image-picker", "expo-secure-store"]
  }
}
```

### 마이그레이션 체크리스트

#### WebView 통신 브릿지

- [ ] `camera(uploadUrl, dataVal, callback)` → `handleCameraRequest()`
- [ ] `image(uploadUrl, dataVal, callback)` → `handleGalleryRequest()`
- [ ] `picker(uploadUrl, dataVal, callback)` → `handleMultipleImagesRequest()`
- [ ] `openKakaoLogin(callback)` → `handleKakaoLogin()`
- [ ] `openNaverLogin(callback)` → `handleNaverLogin()`
- [ ] `sendShare(target, title, message, imageUrl, link)` → `handleShare()`
- [ ] `openKakaoChannel(channelId)` → `openKakaoChannel()`
- [ ] `getpushtoken(callback)` → `getPushToken()`
- [ ] `togglePushReception(callback)` → `toggleNotifications()`
- [ ] `subscribeToTopic(event, callbackUrl)` → `subscribeToTopic()`
- [ ] `openYoutube(domain, channel)` → `openYoutube()`
- [ ] `openInstagram(domain, channel)` → `openInstagram()`
- [ ] `openBrowser(url)` → `Linking.openURL()`
- [ ] `savelogin(loginid, passwd, callback)` → `saveLogin()`
- [ ] `autologin(callback)` → `autoLogin()`
- [ ] `getAppInfo(callback)` → `getAppInfo()`

#### 딥링킹

- [ ] `soonseemeapp://showpage` URL Scheme 등록
- [ ] Kakao OAuth 콜백 URL 설정
- [ ] Naver OAuth 콜백 URL 설정

#### 푸시 알림

- [ ] Firebase 프로젝트 설정
- [ ] FCM 토큰 발급
- [ ] Topic 구독 기능
- [ ] 포그라운드 알림 처리
- [ ] 백그라운드 알림 처리

#### 권한 관리

- [ ] 카메라 권한 요청
- [ ] 갤러리 권한 요청
- [ ] 알림 권한 요청 (Android 13+)
- [ ] 위치 권한 요청 (Phase 2)

---

## 기술 스택

### React Native 측

```json
{
  "dependencies": {
    "expo": "~52.0.0",
    "expo-router": "~4.0.0",
    "react-native": "0.76.x",
    "react-native-webview": "^13.x",

    "expo-notifications": "~0.28.0",
    "expo-camera": "~15.0.0",
    "expo-location": "~17.0.0",
    "expo-image-picker": "~15.0.0",
    "expo-secure-store": "~13.0.0",
    "expo-local-authentication": "~14.0.0",

    "react-native-reanimated": "~3.10.0",
    "react-native-gesture-handler": "~2.16.0",

    "zustand": "^4.5.4",
    "@tanstack/react-query": "^5.60.6",
    "axios": "^1.7.3",
    "zod": "^3.22.4"
  },
  "devDependencies": {
    "@babel/core": "^7.24.0",
    "typescript": "~5.3.3",
    "@types/react": "~18.2.79"
  }
}
```

### 핵심 구현 코드

#### 1. 역할 관리 Store (store/authStore.ts)

```typescript
import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';

export enum UserRole {
  PROTECTOR = 'protector',
  PROVIDER = 'provider',
}

interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

interface AuthStore {
  user: User | null;
  session: string | null;
  isLoading: boolean;

  // Actions
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  loadSession: () => Promise<void>;
  switchRole: (role: UserRole) => void;
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  user: null,
  session: null,
  isLoading: true,

  login: async (email, password) => {
    try {
      // API 로그인 호출
      const response = await axios.post('/api/auth/login', { email, password });
      const { user, token } = response.data;

      // SecureStore에 저장
      await SecureStore.setItemAsync('session', token);
      await SecureStore.setItemAsync('user', JSON.stringify(user));

      set({ user, session: token });
    } catch (error) {
      console.error('Login failed:', error);
      throw error;
    }
  },

  logout: async () => {
    await SecureStore.deleteItemAsync('session');
    await SecureStore.deleteItemAsync('user');
    set({ user: null, session: null });
  },

  loadSession: async () => {
    try {
      const session = await SecureStore.getItemAsync('session');
      const userStr = await SecureStore.getItemAsync('user');

      if (session && userStr) {
        set({ user: JSON.parse(userStr), session, isLoading: false });
      } else {
        set({ isLoading: false });
      }
    } catch (error) {
      set({ isLoading: false });
    }
  },

  switchRole: (role: UserRole) => {
    const user = get().user;
    if (user) {
      set({ user: { ...user, role } });
    }
  },
}));
```

#### 2. 역할 기반 WebView 컴포넌트 (components/webview/RoleBasedWebView.tsx)

```typescript
import React, { useRef } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';
import { useAuthStore, UserRole } from '@/store/authStore';

const WEBVIEW_URLS = {
  [UserRole.PROTECTOR]: 'https://protector.soonseeme.com',
  [UserRole.PROVIDER]: 'https://provider.soonseeme.com',
};

export const RoleBasedWebView: React.FC = () => {
  const webViewRef = useRef<WebView>(null);
  const { user } = useAuthStore();
  const [loading, setLoading] = React.useState(true);

  if (!user) return null;

  const webViewUrl = WEBVIEW_URLS[user.role];

  const handleMessage = (event: any) => {
    try {
      const message = JSON.parse(event.nativeEvent.data);

      // Native 기능 요청 처리
      switch (message.type) {
        case 'requestCamera':
          // 카메라 기능 호출
          break;
        case 'requestLocation':
          // 위치 정보 요청
          break;
        case 'requestNotification':
          // 푸시 알림 전송
          break;
      }
    } catch (error) {
      console.error('Message handling error:', error);
    }
  };

  return (
    <View style={styles.container}>
      {loading && (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color="#0000ff" />
        </View>
      )}

      <WebView
        ref={webViewRef}
        source={{ uri: webViewUrl }}
        onMessage={handleMessage}
        onLoadEnd={() => setLoading(false)}
        javaScriptEnabled
        domStorageEnabled
        cacheEnabled
        cacheMode="LOAD_CACHE_ELSE_NETWORK"
        style={styles.webview}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  loading: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    zIndex: 999,
  },
  webview: { flex: 1 },
});
```

#### 3. 루트 레이아웃 with 역할 기반 보호 (app/\_layout.tsx)

```typescript
import { Stack } from 'expo-router';
import { useAuthStore, UserRole } from '@/store/authStore';
import { useEffect } from 'react';

export default function RootLayout() {
  const { user, session, isLoading, loadSession } = useAuthStore();

  useEffect(() => {
    loadSession();
  }, []);

  if (isLoading) {
    return <LoadingScreen />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* 비로그인 사용자 → 로그인 화면 */}
      <Stack.Protected guard={!session}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>

      {/* 보호자 역할 → 보호자 화면 */}
      <Stack.Protected guard={session && user?.role === UserRole.PROTECTOR}>
        <Stack.Screen name="(protector)" />
      </Stack.Protected>

      {/* 공급자 역할 → 공급자 화면 */}
      <Stack.Protected guard={session && user?.role === UserRole.PROVIDER}>
        <Stack.Screen name="(provider)" />
      </Stack.Protected>
    </Stack>
  );
}
```

#### 4. 보호자 메인 화면 (app/(protector)/index.tsx)

```typescript
import { View } from 'react-native';
import { RoleBasedWebView } from '@/components/webview/RoleBasedWebView';

export default function ProtectorHome() {
  return (
    <View style={{ flex: 1 }}>
      <RoleBasedWebView />
    </View>
  );
}
```

#### 5. 공급자 메인 화면 (app/(provider)/index.tsx)

```typescript
import { View } from 'react-native';
import { RoleBasedWebView } from '@/components/webview/RoleBasedWebView';

export default function ProviderHome() {
  return (
    <View style={{ flex: 1 }}>
      <RoleBasedWebView />
    </View>
  );
}
```

### WebView URL 설정 (config/webview.config.ts)

```typescript
import { UserRole } from '@/store/authStore';

interface WebViewConfig {
  url: string;
  timeout: number;
  cacheEnabled: boolean;
}

export const WEBVIEW_CONFIGS: Record<UserRole, WebViewConfig> = {
  [UserRole.PROTECTOR]: {
    url: __DEV__
      ? 'http://localhost:3000' // 개발 환경
      : 'https://protector.soonseeme.com', // 프로덕션
    timeout: 30000,
    cacheEnabled: true,
  },
  [UserRole.PROVIDER]: {
    url: __DEV__ ? 'http://localhost:3001' : 'https://provider.soonseeme.com',
    timeout: 30000,
    cacheEnabled: true,
  },
};

export const getWebViewUrl = (role: UserRole): string => {
  return WEBVIEW_CONFIGS[role].url;
};
```

---

## 구현 계획

### Phase 1: 프로젝트 셋업 (1주)

**작업 항목**:

1. ✅ 새 React Native Expo 프로젝트 생성

   ```bash
   npx create-expo-app@latest anl-ssm-mobile --template tabs
   cd anl-ssm-mobile
   ```

2. ✅ Monorepo 구조 설정

   ```bash
   # pnpm workspaces 초기화
   pnpm init

   # Turborepo 설치
   pnpm add -D turbo

   # 디렉토리 구조 생성
   mkdir -p apps/{protector,provider} packages/{webview-bridge,shared-ui,shared-utils}
   ```

3. ✅ TypeScript 설정

   ```json
   // tsconfig.json (root)
   {
     "extends": "expo/tsconfig.base",
     "compilerOptions": {
       "strict": true,
       "paths": {
         "@webview-bridge/*": ["./packages/webview-bridge/src/*"],
         "@shared-ui/*": ["./packages/shared-ui/src/*"],
         "@shared-utils/*": ["./packages/shared-utils/src/*"]
       }
     }
   }
   ```

4. ✅ 기본 WebView 통합
   ```bash
   pnpm add react-native-webview
   npx expo install react-native-webview
   ```

### Phase 2: 역할 기반 인증 & 라우팅 (1-2주)

**작업 항목**:

1. ✅ 통합 로그인 화면 개발
2. ✅ 역할 기반 Zustand Store 구현
3. ✅ Expo Router 역할별 Protected Routes 설정
4. ✅ SecureStore를 이용한 세션 관리

**핵심 구현**:

```typescript
// app/(auth)/login.tsx
import { useState } from 'react';
import { View, TextInput, Button, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '@/store/authStore';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { login } = useAuthStore();
  const router = useRouter();

  const handleLogin = async () => {
    try {
      await login(email, password);
      // 로그인 성공 시 자동으로 역할별 화면으로 리다이렉트
      router.replace('/');
    } catch (error) {
      alert('로그인 실패');
    }
  };

  return (
    <View style={styles.container}>
      <TextInput
        placeholder="이메일"
        value={email}
        onChangeText={setEmail}
        style={styles.input}
      />
      <TextInput
        placeholder="비밀번호"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        style={styles.input}
      />
      <Button title="로그인" onPress={handleLogin} />
    </View>
  );
}
```

### Phase 3: 네이티브 기능 통합 (2-3주)

**작업 항목**:

1. ✅ 푸시 알림 (Expo Notifications)
2. ✅ 카메라/갤러리 (Expo Image Picker)
3. ✅ 위치 정보 (Expo Location)
4. ✅ 생체 인증 (Expo Local Authentication)
5. ✅ 보안 스토리지 (Expo Secure Store)

**푸시 알림 구현 예시**:

```typescript
// apps/protector/services/notifications.ts
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';

export async function registerForPushNotifications() {
  if (!Device.isDevice) {
    alert('Push notifications only work on physical devices');
    return;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    alert('Failed to get push token');
    return;
  }

  const token = (await Notifications.getExpoPushTokenAsync()).data;

  // 토큰을 백엔드로 전송
  await axios.post('https://api.soonseeme.com/push-tokens', {
    token,
    platform: Platform.OS,
  });

  return token;
}
```

### Phase 4: WebView 통합 & 최적화 (1주)

**작업 항목**:

1. ✅ 역할별 WebView URL 동적 로딩
2. ✅ Native ↔ Web 메시지 브릿지
3. ✅ WebView 캐싱 및 성능 최적화
4. ✅ 로딩/에러 UI 구현

### Phase 5: 테스팅 & 배포 (2주)

**작업 항목**:

1. ✅ E2E 테스팅
2. ✅ iOS TestFlight 배포
3. ✅ Android Internal Testing
4. ✅ 프로덕션 릴리스

---

## 베스트 프랙티스

### 1. 역할 기반 라우팅 패턴

```typescript
// app/index.tsx - 초기 리다이렉트 로직
import { Redirect } from 'expo-router';
import { useAuthStore, UserRole } from '@/store/authStore';

export default function Index() {
  const { user, session } = useAuthStore();

  if (!session) {
    return <Redirect href="/(auth)/login" />;
  }

  // 역할에 따라 자동 리다이렉트
  if (user?.role === UserRole.PROTECTOR) {
    return <Redirect href="/(protector)" />;
  }

  if (user?.role === UserRole.PROVIDER) {
    return <Redirect href="/(provider)" />;
  }

  return <Redirect href="/(auth)/login" />;
}
```

```typescript
// app/(protector)/_layout.tsx - 보호자 화면 보호
import { Stack, Redirect } from 'expo-router';
import { useAuthStore, UserRole } from '@/store/authStore';

export default function ProtectorLayout() {
  const { user, session } = useAuthStore();

  // 권한 체크
  if (!session || user?.role !== UserRole.PROTECTOR) {
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="profile" />
      <Stack.Screen name="notifications" />
    </Stack>
  );
}
```

### 2. WebView 성능 최적화

```typescript
// WebView 최적화 설정
<WebView
  source={{ uri: url }}

  // 성능 최적화
  cacheEnabled={true}
  cacheMode="LOAD_CACHE_ELSE_NETWORK"
  incognito={false}

  // 메모리 관리
  androidLayerType="hardware"
  androidHardwareAccelerationDisabled={false}

  // 보안
  javaScriptEnabled={true}
  domStorageEnabled={true}
  mixedContentMode="compatibility"

  // 네트워크
  startInLoadingState={true}
  onLoadStart={() => setLoading(true)}
  onLoadEnd={() => setLoading(false)}
  onError={(syntheticEvent) => {
    const { nativeEvent } = syntheticEvent;
    console.error('WebView error:', nativeEvent);
  }}
/>
```

### 3. 네이티브 ↔ 웹 통신 패턴

```typescript
// Web → Native
// Next.js 앱 내에서
declare global {
  interface Window {
    ReactNativeWebView?: {
      postMessage: (message: string) => void;
    };
  }
}

export const sendToNative = (type: string, payload: any) => {
  if (window.ReactNativeWebView) {
    window.ReactNativeWebView.postMessage(JSON.stringify({ type, payload }));
  }
};

// 사용 예시
sendToNative('requestLocation', {});
sendToNative('openCamera', { quality: 0.8 });

// Native → Web
const webViewRef = useRef<WebView>(null);

const sendToWeb = (message: any) => {
  webViewRef.current?.postMessage(JSON.stringify(message));
};

// 사용 예시
sendToWeb({
  type: 'locationUpdate',
  payload: { lat: 37.5665, lng: 126.978 },
});
```

### 4. 환경 변수 관리

```typescript
// config/env.ts
import Constants from 'expo-constants';

interface EnvConfig {
  apiUrl: string;
  protectorWebUrl: string;
  providerWebUrl: string;
}

const ENV: Record<string, EnvConfig> = {
  dev: {
    apiUrl: 'https://dev-api.soonseeme.com',
    protectorWebUrl: 'http://localhost:3000',
    providerWebUrl: 'http://localhost:3001',
  },
  staging: {
    apiUrl: 'https://staging-api.soonseeme.com',
    protectorWebUrl: 'https://staging-protector.soonseeme.com',
    providerWebUrl: 'https://staging-provider.soonseeme.com',
  },
  prod: {
    apiUrl: 'https://api.soonseeme.com',
    protectorWebUrl: 'https://protector.soonseeme.com',
    providerWebUrl: 'https://provider.soonseeme.com',
  },
};

const getEnvVars = (): EnvConfig => {
  const releaseChannel = Constants.expoConfig?.releaseChannel;

  if (releaseChannel === 'staging') return ENV.staging;
  if (releaseChannel === 'prod') return ENV.prod;
  return ENV.dev;
};

export default getEnvVars();
```

### 5. 에러 처리 & 모니터링

```typescript
// apps/protector/components/ErrorBoundary.tsx
import React from 'react';
import { View, Text, Button } from 'react-native';
import * as Sentry from '@sentry/react-native';

export class WebViewErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    Sentry.captureException(error, { extra: errorInfo });
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Text>앱에 문제가 발생했습니다</Text>
          <Button
            title="다시 시도"
            onPress={() => this.setState({ hasError: false })}
          />
        </View>
      );
    }

    return this.props.children;
  }
}
```

### 6. 딥링킹 설정

```json
// app.json
{
  "expo": {
    "scheme": "ssm-protector",
    "plugins": [
      [
        "expo-router",
        {
          "origin": "https://protector.soonseeme.com"
        }
      ]
    ]
  }
}
```

```typescript
// 사용 예시
import * as Linking from 'expo-linking';

// 딥링크 URL: ssm-protector://profile/123
// 또는 Universal Link: https://protector.soonseeme.com/profile/123

useEffect(() => {
  const subscription = Linking.addEventListener('url', ({ url }) => {
    const { path, queryParams } = Linking.parse(url);
    // 라우팅 처리
  });

  return () => subscription.remove();
}, []);
```

---

## Next.js 웹앱 배포 전략

### 현재 상황

- **ssm-protector-front**: 별도 프로젝트, 독립 배포
- **ssm-provider-front**: 별도 프로젝트, 독립 배포

### 배포 전략 비교

#### Option A: 별도 프로젝트 유지 (현재 방식 ⭐)

```
anl-ssm-frontend/
├── ssm-protector-front/       # 독립 프로젝트
│   ├── package.json
│   ├── next.config.js
│   └── vercel.json            # protector.soonseeme.com
│
└── ssm-provider-front/        # 독립 프로젝트
    ├── package.json
    ├── next.config.js
    └── vercel.json            # provider.soonseeme.com
```

**장점**:

- ✅ **완전한 독립성**: 각 앱의 배포, 롤백, 버전 관리 독립적
- ✅ **빌드 성능**: 변경된 앱만 빌드 (다른 앱 영향 없음)
- ✅ **장애 격리**: 한 앱의 문제가 다른 앱에 영향 없음
- ✅ **팀 분리**: 보호자팀/공급자팀 독립 작업 가능
- ✅ **환경 분리**: 각각 다른 환경 변수, 설정
- ✅ **Vercel 최적화**: Vercel이 각 프로젝트를 최적화
- ✅ **확장성**: 향후 앱 추가 시 쉽게 확장

**단점**:

- ❌ 공통 코드 중복 가능
- ❌ 2개 Vercel 프로젝트 관리
- ❌ 공통 패키지 업데이트 시 2번 작업

**Vercel 설정**:

```json
// ssm-protector-front/vercel.json
{
  "buildCommand": "npm run build",
  "outputDirectory": ".next",
  "framework": "nextjs",
  "installCommand": "npm install"
}
```

#### Option B: Monorepo 통합

```
anl-ssm-web-monorepo/
├── apps/
│   ├── protector/              # protector.soonseeme.com
│   │   ├── package.json
│   │   └── next.config.js
│   └── provider/               # provider.soonseeme.com
│       ├── package.json
│       └── next.config.js
│
├── packages/
│   ├── ui/                     # 공통 UI 컴포넌트
│   ├── utils/                  # 공통 유틸리티
│   └── types/                  # 공통 타입
│
├── package.json                # Root package.json
├── turbo.json                  # Turborepo 설정
└── pnpm-workspace.yaml
```

**장점**:

- ✅ **코드 공유**: 공통 컴포넌트, 유틸 한 곳에서 관리
- ✅ **일관된 의존성**: 모든 앱이 동일한 라이브러리 버전 사용
- ✅ **통합 개발 환경**: 한 번에 모든 앱 개발 가능
- ✅ **타입 안전성**: 공유 타입 정의

**단점**:

- ❌ **빌드 복잡도**: Turborepo/Nx 학습 필요
- ❌ **초기 설정 시간**: Monorepo 구조 셋업 필요
- ❌ **Git 히스토리**: 모든 앱의 변경이 하나의 저장소에
- ❌ **Vercel 설정 복잡**: Root Directory 설정 필수

**Vercel 설정**:

```json
// Vercel Project 1: protector
{
  "buildCommand": "cd ../.. && turbo run build --filter=protector",
  "installCommand": "pnpm install",
  "framework": "nextjs",
  "rootDirectory": "apps/protector",
  "ignoreCommand": "git diff HEAD^ HEAD --quiet apps/protector"
}

// Vercel Project 2: provider
{
  "rootDirectory": "apps/provider",
  "ignoreCommand": "git diff HEAD^ HEAD --quiet apps/provider"
}
```

#### Option C: Single Multi-Tenant App (권장 안 함 ❌)

```
anl-ssm-web/
├── app/
│   ├── (protector)/            # 보호자 페이지
│   └── (provider)/             # 공급자 페이지
└── middleware.ts               # 도메인 기반 라우팅
```

**장점**:

- ✅ 하나의 프로젝트 관리
- ✅ 최대 코드 공유

**단점**:

- ❌ **단일 장애점**: 한 앱 문제 = 전체 다운
- ❌ **복잡한 라우팅**: Middleware로 도메인 분기 필요
- ❌ **배포 리스크**: 보호자 수정 시 공급자도 재배포
- ❌ **성능 저하**: 불필요한 코드 로딩
- ❌ **확장성 제한**: 3개, 4개 앱 추가 시 복잡도 급증

### 최종 권장안: Option A (별도 프로젝트 유지) ⭐

**이유**:

1. **현재 구조가 이미 최적**: 별도 프로젝트는 Next.js 베스트 프랙티스
2. **React Native에서 독립적**: 모바일 앱이 각 웹앱 URL을 독립적으로 호출
3. **장애 격리**: 한 웹앱의 문제가 다른 웹앱에 영향 없음
4. **Vercel 최적화**: 각 프로젝트가 개별 최적화됨
5. **확장성**: 향후 새 역할(예: admin-mobile) 추가 시 쉽게 확장

### 공통 코드 공유 방법 (별도 프로젝트 유지하면서)

#### 1. NPM Private Package

```bash
# 공통 패키지 생성
npm create @soonseeme/shared-ui
npm create @soonseeme/shared-utils

# 각 프로젝트에서 설치
cd ssm-protector-front
npm install @soonseeme/shared-ui
```

#### 2. Git Submodule

```bash
# 공통 코드 저장소
anl-ssm-shared/
├── components/
├── hooks/
└── utils/

# 각 프로젝트에 submodule 추가
cd ssm-protector-front
git submodule add https://github.com/your-org/anl-ssm-shared shared
```

#### 3. Symbolic Link (개발 환경)

```bash
# 공통 코드 폴더
anl-ssm-shared/

# 각 프로젝트에 심볼릭 링크
cd ssm-protector-front
ln -s ../../anl-ssm-shared ./shared

cd ssm-provider-front
ln -s ../../anl-ssm-shared ./shared
```

### WebView URL 관리 베스트 프랙티스

#### React Native 측 (config/webview.config.ts)

```typescript
export const WEBVIEW_CONFIGS = {
  protector: {
    dev: 'http://localhost:3000',
    staging: 'https://staging-protector.soonseeme.com',
    production: 'https://protector.soonseeme.com',
  },
  provider: {
    dev: 'http://localhost:3001',
    staging: 'https://staging-provider.soonseeme.com',
    production: 'https://provider.soonseeme.com',
  },
};

export const getWebViewUrl = (role: UserRole, env: Environment): string => {
  return WEBVIEW_CONFIGS[role][env];
};
```

#### Next.js 측 (환경 감지)

```typescript
// ssm-protector-front/lib/detectWebView.ts
export const isWebView = (): boolean => {
  if (typeof window === 'undefined') return false;

  return Boolean(window.ReactNativeWebView || navigator.userAgent.includes('ReactNative'));
};

export const sendToNative = (message: any) => {
  if (window.ReactNativeWebView) {
    window.ReactNativeWebView.postMessage(JSON.stringify(message));
  }
};
```

### 배포 파이프라인 권장안

```yaml
# .github/workflows/deploy-protector.yml
name: Deploy Protector
on:
  push:
    branches: [main]
    paths:
      - 'ssm-protector-front/**'

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: vercel/actions@v1
        with:
          working-directory: ssm-protector-front
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROTECTOR_PROJECT_ID }}
```

```yaml
# .github/workflows/deploy-provider.yml
name: Deploy Provider
on:
  push:
    branches: [main]
    paths:
      - 'ssm-provider-front/**'
```

### 도메인 & URL 전략

```
환경별 도메인 구조:

개발 (Development):
- protector: http://localhost:3000
- provider: http://localhost:3001

스테이징 (Staging):
- protector: https://staging-protector.soonseeme.com
- provider: https://staging-provider.soonseeme.com

프로덕션 (Production):
- protector: https://protector.soonseeme.com
- provider: https://provider.soonseeme.com
```

### 요약 & 결론

| 기준              | 별도 프로젝트 (권장) | Monorepo | Multi-Tenant |
| ----------------- | -------------------- | -------- | ------------ |
| **관리 복잡도**   | 낮음 ⭐              | 중간     | 높음         |
| **배포 독립성**   | 높음 ⭐              | 중간     | 낮음         |
| **장애 격리**     | 완전 ⭐              | 부분     | 없음         |
| **코드 공유**     | 보통                 | 높음 ⭐  | 높음         |
| **확장성**        | 높음 ⭐              | 중간     | 낮음         |
| **Vercel 최적화** | 최고 ⭐              | 좋음     | 보통         |
| **초기 설정**     | 완료됨 ⭐            | 필요     | 필요         |

**최종 권장**: **별도 프로젝트 유지** + NPM Private Package로 공통 코드 관리

---

## 리스크 & 고려사항

### 기술적 리스크

| 리스크             | 영향도 | 완화 전략                                               |
| ------------------ | ------ | ------------------------------------------------------- |
| WebView 성능 저하  | 중     | 캐싱, 네이티브 네비게이션 하이브리드, 프로그레시브 로딩 |
| Next.js SSR 호환성 | 중     | CSR 모드 사용, API 라우트 최적화                        |
| 네이티브 모듈 충돌 | 저     | Expo managed workflow 사용, 호환성 사전 테스트          |
| 앱 스토어 거부     | 중     | 네이티브 기능 충분히 통합, 정책 준수                    |

### 운영 리스크

| 리스크             | 영향도 | 완화 전략                                 |
| ------------------ | ------ | ----------------------------------------- |
| 두 프로젝트 동기화 | 중     | CI/CD 자동화, Monorepo 구조               |
| 버전 관리 복잡도   | 중     | Semantic versioning, Changesets 도구 사용 |
| 빌드 시간 증가     | 저     | Turborepo 캐싱, 병렬 빌드                 |

### 비즈니스 리스크

| 리스크             | 영향도 | 완화 전략                    |
| ------------------ | ------ | ---------------------------- |
| 개발 일정 지연     | 고     | MVP 먼저, 점진적 기능 추가   |
| 사용자 경험 저하   | 중     | 충분한 테스팅, 단계적 롤아웃 |
| 유지보수 비용 증가 | 중     | 코드 공유 극대화, 문서화     |

---

## 추가 권장사항

### 1. 단계적 마이그레이션 (Hybrid Approach)

초기에는 WebView로 시작하되, 점진적으로 네이티브로 전환:

```
Phase 1 (0-3개월): WebView 100%
↓
Phase 2 (3-6개월): WebView 80% + Native 20% (설정, 알림 등)
↓
Phase 3 (6-12개월): WebView 60% + Native 40% (주요 화면)
↓
Phase 4 (12개월+): 완전 네이티브 고려
```

### 2. 개발 우선순위

**High Priority**:

- ✅ WebView 통합 및 안정화
- ✅ 푸시 알림
- ✅ 딥링킹
- ✅ 앱 스토어 배포

**Medium Priority**:

- ✅ 오프라인 지원
- ✅ 생체 인증
- ✅ 네이티브 네비게이션
- ✅ 성능 최적화

**Low Priority**:

- ✅ 네이티브 화면 전환
- ✅ 고급 애니메이션
- ✅ AR/VR 기능

### 3. 팀 스킬셋 고려

**필요한 역량**:

- React Native / Expo 기본 지식
- TypeScript
- 모바일 앱 배포 프로세스 (App Store, Play Store)
- WebView 통신 패턴
- Monorepo 관리

**학습 곡선**: 2-4주 (기존 React/Next.js 경험 기반)

---

## 결론 및 최종 권장안

### 🎯 선택된 기술 스택: React Native Expo

**선택 이유**:

1. ✅ **팀 스킬 활용**: 기존 Next.js/React/TypeScript 전문성 100% 활용
2. ✅ **개발 속도**: 4-6주 MVP 개발 (Flutter 대비 40-50% 빠름)
3. ✅ **WebView 앱 특성**: 성능 차이 무의미, 생태계 우위가 중요
4. ✅ **코드 재사용**: 웹 라이브러리 (axios, zod, date-fns) 그대로 사용
5. ✅ **유지보수**: 웹 개발자 즉시 투입 가능, 인력 확보 용이

> 📊 **상세 비교**: [React Native vs Flutter 비교 문서](./react-native-vs-flutter-comparison.md) 참조

### 🎯 권장 접근 방식

**단일 앱 + 역할 기반 WebView 분기 + Remote URL 방식**

- 새 React Native Expo 프로젝트 생성 (단일 앱)
- 로그인 시 역할 구분 (보호자/공급자)
- Expo Router Protected Routes로 역할별 화면 보호
- 역할에 따라 다른 WebView URL 로드 (Remote URL)
- Next.js 프로젝트는 별도 유지 (현재 방식)

**핵심 특징**:

- ✅ **단일 앱**: com.soonseeme.mobile
- ✅ **역할 기반 라우팅**: (protector), (provider) 그룹
- ✅ **동적 WebView**: 역할에 따라 다른 Next.js 앱 로드
- ✅ **세션 관리**: Zustand + Expo SecureStore
- ✅ **WebView 방식**: Remote URL (https://protector.soonseeme.com)
- ✅ **Next.js 배포**: 별도 프로젝트 유지 (독립 배포)

**장점**:

- ✅ 4-6주 내 MVP 출시 가능
- ✅ 기존 Next.js 코드 100% 재사용
- ✅ 낮은 초기 투자 및 개발 비용
- ✅ 단일 앱 관리 (배포, 버전 관리 단순)
- ✅ 사용자 역할 전환 가능성
- ✅ 점진적 네이티브 기능 추가
- ✅ Next.js SSR/SSG 기능 유지
- ✅ 웹 앱 업데이트 즉시 반영 (앱 스토어 재배포 불필요)

**타임라인**:

- **Week 1**: 프로젝트 셋업 + 인증 구조
- **Week 2-3**: 역할 기반 라우팅 + WebView 통합
- **Week 4-5**: 네이티브 기능 (푸시, 카메라, 위치)
- **Week 6**: 테스팅 & 버그 수정
- **Week 7-8**: 앱 스토어 배포

### 📊 핵심 의사결정 요약

| 의사결정 항목         | 선택된 방식                | 이유                                   |
| --------------------- | -------------------------- | -------------------------------------- |
| **모바일 프레임워크** | React Native Expo ⭐       | 팀 스킬 활용, 개발 속도, 생태계        |
| **앱 개수**           | 단일 앱 ⭐                 | 관리 단순, 역할 전환 가능, 비용 절감   |
| **WebView 방식**      | Remote URL ⭐              | SSR 유지, 즉시 업데이트, 유지보수 용이 |
| **Next.js 배포**      | 별도 프로젝트 유지 ⭐      | 독립 배포, 장애 격리, Vercel 최적화    |
| **라우팅 패턴**       | Expo Router (파일 기반) ⭐ | Next.js와 동일, 학습 곡선 낮음         |
| **상태 관리**         | Zustand ⭐                 | 기존 Next.js와 동일, 코드 재사용       |

### 📊 단일 앱 vs 2개 앱 비교

| 요소           | 단일 앱 (권장 ⭐) | 2개 별도 앱  |
| -------------- | ----------------- | ------------ |
| 개발 기간      | 2-3개월 ⭐        | 3-4개월      |
| 관리 복잡도    | 낮음 ⭐           | 높음         |
| 배포 프로세스  | 간단 ⭐           | 2배 작업     |
| 코드 공유      | 최대화 ⭐         | 중복 가능    |
| 역할 전환      | 가능 ⭐           | 불가능       |
| 앱 스토어 비용 | 1개 ⭐            | 2개          |
| 사용자 경험    | 통합된 경험 ⭐    | 앱 전환 필요 |

**결론**: **단일 앱 + 역할 기반 분기**가 모든 면에서 우수합니다.

---

**문서 버전**: 3.0 (기술 스택 선택 완료 + 구현 방식 확정)  
**마지막 업데이트**: 2025-11-21  
**작성자**: Claude (Anthropic)  
**검토 상태**: ✅ 최종 승인 대기

---

## 디자인 시스템 구성 전략

### 개요

React Native WebView 기반 하이브리드 앱에서 디자인 시스템은 다음 요소들을 포함해야 합니다:

- **네이티브 컴포넌트**: 앱 내 네이티브 UI (로그인, 설정, 스플래시 등)
- **WebView 콘텐츠**: 기존 Next.js 웹 앱의 UI (Radix UI + Tailwind CSS)
- **공유 디자인 토큰**: 색상, 타이포그래피, 간격 등 양쪽에서 일관된 값

### 권장 아키텍처: 하이브리드 접근 방식 ⭐

```
┌─────────────────────────────────────────────────────────────┐
│                    디자인 시스템 아키텍처                      │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │        공유 디자인 토큰 (Design Tokens)                │  │
│  │  JSON 또는 TypeScript 파일로 정의                      │  │
│  │                                                        │  │
│  │  - 색상 (Primary, Secondary, Semantic)                │  │
│  │  - 타이포그래피 (Font Families, Sizes, Weights)       │  │
│  │  - 간격 (Spacing Scale: 4px, 8px, 16px...)           │  │
│  │  - Border Radius (Rounded Corners)                   │  │
│  │  - Shadows & Elevation                               │  │
│  └──────────────────────────────────────────────────────┘  │
│                 ↓                      ↓                    │
│     ┌───────────────────┐    ┌─────────────────────┐       │
│     │  Native (RN)      │    │  Web (Next.js)      │       │
│     │                   │    │                     │       │
│     │  StyleSheet       │    │  Tailwind Config    │       │
│     │  from tokens      │    │  from tokens        │       │
│     └───────────────────┘    └─────────────────────┘       │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │        네이티브 컴포넌트 라이브러리 (선택)              │  │
│  │                                                        │  │
│  │  Option A: React Native Paper (Material Design)      │  │
│  │  Option B: Tamagui (Universal Design System)         │  │
│  │  Option C: 커스텀 컴포넌트 (최소화)                    │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │        웹 컴포넌트 (기존 유지)                          │  │
│  │                                                        │  │
│  │  - Radix UI + Tailwind CSS (shadcn)                  │  │
│  │  - WebView 내에서 그대로 작동                          │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### 전략 비교

#### Option A: 최소 네이티브 UI + 공유 토큰 (권장 ⭐)

**개념**:

- 네이티브 UI는 **최소한**으로 제한 (로그인, 스플래시, 에러 화면)
- 대부분의 UI는 WebView 내 Next.js 앱 사용
- 디자인 토큰만 공유하여 일관성 유지

**프로젝트 구조**:

```
anl-ssm-mobile/
├── design-tokens/
│   ├── tokens.json              # 공유 디자인 토큰 (Source of Truth)
│   ├── native/
│   │   └── theme.ts             # RN용 변환된 토큰
│   └── web/
│       └── tailwind.config.ts   # Tailwind용 변환된 토큰
│
├── components/
│   ├── native/                  # 최소 네이티브 컴포넌트
│   │   ├── Button.tsx           # 간단한 버튼
│   │   ├── Input.tsx            # 입력 필드
│   │   ├── LoadingSpinner.tsx
│   │   └── ErrorBoundary.tsx
│   └── webview/
│       └── RoleBasedWebView.tsx
│
└── screens/
    ├── (auth)/                  # 네이티브 화면
    │   └── login.tsx            # 로그인만 네이티브
    └── (protector)/(provider)/  # WebView 화면
        └── *.tsx                # 모두 WebView
```

**디자인 토큰 예시 (design-tokens/tokens.json)**:

```json
{
  "colors": {
    "primary": {
      "50": "#EFF6FF",
      "100": "#DBEAFE",
      "500": "#3B82F6",
      "600": "#2563EB",
      "900": "#1E3A8A"
    },
    "gray": {
      "50": "#F9FAFB",
      "100": "#F3F4F6",
      "500": "#6B7280",
      "900": "#111827"
    },
    "semantic": {
      "success": "#10B981",
      "warning": "#F59E0B",
      "error": "#EF4444",
      "info": "#3B82F6"
    }
  },
  "spacing": {
    "0": "0px",
    "1": "4px",
    "2": "8px",
    "3": "12px",
    "4": "16px",
    "5": "20px",
    "6": "24px",
    "8": "32px",
    "10": "40px",
    "12": "48px",
    "16": "64px"
  },
  "typography": {
    "fontFamily": {
      "sans": "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      "mono": "Fira Code, Menlo, Monaco, Courier New, monospace"
    },
    "fontSize": {
      "xs": "12px",
      "sm": "14px",
      "base": "16px",
      "lg": "18px",
      "xl": "20px",
      "2xl": "24px",
      "3xl": "30px"
    },
    "fontWeight": {
      "normal": "400",
      "medium": "500",
      "semibold": "600",
      "bold": "700"
    },
    "lineHeight": {
      "tight": "1.25",
      "normal": "1.5",
      "relaxed": "1.75"
    }
  },
  "borderRadius": {
    "none": "0px",
    "sm": "4px",
    "md": "8px",
    "lg": "12px",
    "xl": "16px",
    "full": "9999px"
  },
  "shadows": {
    "sm": "0 1px 2px 0 rgba(0, 0, 0, 0.05)",
    "md": "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
    "lg": "0 10px 15px -3px rgba(0, 0, 0, 0.1)",
    "xl": "0 20px 25px -5px rgba(0, 0, 0, 0.1)"
  }
}
```

**React Native 변환 (design-tokens/native/theme.ts)**:

```typescript
import { StyleSheet } from 'react-native';
import tokens from '../tokens.json';

export const colors = {
  primary: tokens.colors.primary['500'],
  primaryLight: tokens.colors.primary['100'],
  primaryDark: tokens.colors.primary['900'],

  gray: tokens.colors.gray['500'],
  grayLight: tokens.colors.gray['100'],
  grayDark: tokens.colors.gray['900'],

  success: tokens.colors.semantic.success,
  warning: tokens.colors.semantic.warning,
  error: tokens.colors.semantic.error,
  info: tokens.colors.semantic.info,
};

export const spacing = {
  xs: parseInt(tokens.spacing['1']), // 4
  sm: parseInt(tokens.spacing['2']), // 8
  md: parseInt(tokens.spacing['4']), // 16
  lg: parseInt(tokens.spacing['6']), // 24
  xl: parseInt(tokens.spacing['8']), // 32
};

export const typography = {
  fontFamily: {
    regular: 'Inter-Regular',
    medium: 'Inter-Medium',
    semiBold: 'Inter-SemiBold',
    bold: 'Inter-Bold',
  },
  fontSize: {
    xs: parseInt(tokens.typography.fontSize.xs), // 12
    sm: parseInt(tokens.typography.fontSize.sm), // 14
    base: parseInt(tokens.typography.fontSize.base), // 16
    lg: parseInt(tokens.typography.fontSize.lg), // 18
    xl: parseInt(tokens.typography.fontSize.xl), // 20
    '2xl': parseInt(tokens.typography.fontSize['2xl']), // 24
  },
};

export const borderRadius = {
  sm: parseInt(tokens.borderRadius.sm), // 4
  md: parseInt(tokens.borderRadius.md), // 8
  lg: parseInt(tokens.borderRadius.lg), // 12
  xl: parseInt(tokens.borderRadius.xl), // 16
  full: 9999,
};

// 사용 예시
export const createStyles = () =>
  StyleSheet.create({
    button: {
      backgroundColor: colors.primary,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.lg,
      borderRadius: borderRadius.md,
    },
    text: {
      fontFamily: typography.fontFamily.medium,
      fontSize: typography.fontSize.base,
      color: colors.grayDark,
    },
  });
```

**Tailwind Config 변환 (Next.js 측)**:

```javascript
// ssm-protector-front/tailwind.config.js
const tokens = require('../design-tokens/tokens.json');

module.exports = {
  theme: {
    extend: {
      colors: {
        primary: tokens.colors.primary,
        gray: tokens.colors.gray,
        success: tokens.colors.semantic.success,
        warning: tokens.colors.semantic.warning,
        error: tokens.colors.semantic.error,
      },
      spacing: tokens.spacing,
      fontFamily: {
        sans: tokens.typography.fontFamily.sans.split(', '),
      },
      fontSize: tokens.typography.fontSize,
      borderRadius: tokens.borderRadius,
    },
  },
};
```

**장점**:

- ✅ **가장 빠른 개발**: 기존 Next.js UI 100% 재사용
- ✅ **일관성**: 토큰을 통한 브랜드 일관성 유지
- ✅ **낮은 복잡도**: 네이티브 컴포넌트 최소화
- ✅ **유지보수 용이**: 토큰 변경 → 자동 반영
- ✅ **팀 생산성**: 웹 개발자 즉시 기여 가능

**단점**:

- ❌ 네이티브 UI 제한적 (주요 화면은 WebView)
- ❌ 완전한 네이티브 경험 아님

**권장 사용 시기**:

- ✅ **4-6주 내 MVP 출시** 목표
- ✅ 대부분의 UI가 WebView로 제공
- ✅ 네이티브 화면이 5개 미만 (로그인, 설정, 에러)

---

#### Option B: React Native Paper + Material Design 3

**개념**:

- Google Material Design 3 기반 컴포넌트 라이브러리
- 테마 시스템으로 브랜드 색상 커스터마이징
- 네이티브 화면이 많을 때 유용

**설치**:

```bash
npm install react-native-paper react-native-safe-area-context
```

**프로젝트 구조**:

```
anl-ssm-mobile/
├── design-tokens/
│   └── paper-theme.ts           # Paper 테마 정의
│
├── components/
│   ├── atoms/                   # Paper 컴포넌트 래퍼
│   │   ├── Button.tsx
│   │   ├── TextInput.tsx
│   │   └── Card.tsx
│   └── molecules/
│       ├── LoginForm.tsx
│       └── ProfileCard.tsx
│
└── app/
    └── _layout.tsx              # PaperProvider
```

**테마 설정 (design-tokens/paper-theme.ts)**:

```typescript
import { MD3LightTheme, MD3DarkTheme, configureFonts } from 'react-native-paper';

const fontConfig = {
  fontFamily: 'Inter',
};

export const lightTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#3B82F6', // 브랜드 Primary
    secondary: '#8B5CF6', // 브랜드 Secondary
    tertiary: '#10B981',
    error: '#EF4444',
    background: '#FFFFFF',
    surface: '#F9FAFB',
    onPrimary: '#FFFFFF',
    onSecondary: '#FFFFFF',
  },
  fonts: configureFonts({ config: fontConfig }),
  roundness: 8, // Border Radius
};

export const darkTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: '#60A5FA',
    secondary: '#A78BFA',
    tertiary: '#34D399',
    error: '#F87171',
    background: '#111827',
    surface: '#1F2937',
  },
  fonts: configureFonts({ config: fontConfig }),
  roundness: 8,
};
```

**루트 레이아웃 (app/\_layout.tsx)**:

```typescript
import { PaperProvider } from 'react-native-paper';
import { lightTheme, darkTheme } from '@/design-tokens/paper-theme';
import { useColorScheme } from 'react-native';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const theme = colorScheme === 'dark' ? darkTheme : lightTheme;

  return (
    <PaperProvider theme={theme}>
      <Stack />
    </PaperProvider>
  );
}
```

**컴포넌트 사용 예시**:

```typescript
import { Button, TextInput, Card } from 'react-native-paper';

export default function LoginScreen() {
  return (
    <Card style={{ margin: 16 }}>
      <Card.Content>
        <TextInput
          label="이메일"
          mode="outlined"
          style={{ marginBottom: 16 }}
        />
        <TextInput
          label="비밀번호"
          mode="outlined"
          secureTextEntry
          style={{ marginBottom: 16 }}
        />
        <Button mode="contained" onPress={handleLogin}>
          로그인
        </Button>
      </Card.Content>
    </Card>
  );
}
```

**장점**:

- ✅ Material Design 가이드라인 준수
- ✅ 풍부한 컴포넌트 (40+ components)
- ✅ 다크 모드 기본 지원
- ✅ 접근성(Accessibility) 내장
- ✅ 활발한 커뮤니티 (Callstack 유지보수)

**단점**:

- ❌ Material Design 스타일 강제 (브랜드 커스터마이징 제한)
- ❌ 번들 크기 증가 (~200KB)
- ❌ 웹과 스타일 불일치 가능성

**권장 사용 시기**:

- ✅ 네이티브 화면이 10개 이상
- ✅ Material Design 스타일 수용 가능
- ✅ 빠른 프로토타이핑 필요

---

#### Option C: Tamagui (Universal Design System)

**개념**:

- React Native + Web 통합 디자인 시스템
- 최고 성능 (컴파일 타임 최적화)
- 웹과 네이티브 코드 100% 공유 가능

**설치**:

```bash
npm install tamagui @tamagui/config
npx tamagui add
```

**프로젝트 구조**:

```
anl-ssm-mobile/
├── tamagui.config.ts            # Tamagui 설정
├── design-tokens/
│   ├── tokens.ts                # 디자인 토큰
│   └── themes.ts                # 테마 정의
│
├── components/
│   ├── ui/                      # Tamagui 기반 컴포넌트
│   │   ├── Button.tsx
│   │   ├── Input.tsx
│   │   └── Card.tsx
│   └── screens/
│       └── LoginScreen.tsx
│
└── app/
    └── _layout.tsx              # TamaguiProvider
```

**Tamagui 설정 (tamagui.config.ts)**:

```typescript
import { createTamagui, createTokens } from '@tamagui/core';
import { shorthands } from '@tamagui/shorthands';

const tokens = createTokens({
  size: {
    sm: 38,
    md: 46,
    lg: 60,
  },
  space: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
  },
  radius: {
    sm: 4,
    md: 8,
    lg: 12,
    xl: 16,
  },
  color: {
    // Brand colors
    primary: '#3B82F6',
    primaryLight: '#60A5FA',
    primaryDark: '#2563EB',

    // Semantic colors
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',

    // Neutral scale
    gray1: '#F9FAFB',
    gray5: '#6B7280',
    gray9: '#111827',
  },
});

const config = createTamagui({
  tokens,
  themes: {
    light: {
      background: tokens.color.gray1,
      color: tokens.color.gray9,
      primary: tokens.color.primary,
      success: tokens.color.success,
      error: tokens.color.error,
    },
    dark: {
      background: tokens.color.gray9,
      color: tokens.color.gray1,
      primary: tokens.color.primaryLight,
    },
  },
  shorthands,
  media: {
    xs: { maxWidth: 660 },
    sm: { maxWidth: 800 },
    md: { maxWidth: 1020 },
  },
});

export type AppConfig = typeof config;

declare module 'tamagui' {
  interface TamaguiCustomConfig extends AppConfig {}
}

export default config;
```

**루트 레이아웃 (app/\_layout.tsx)**:

```typescript
import { TamaguiProvider } from 'tamagui';
import config from '../tamagui.config';

export default function RootLayout() {
  return (
    <TamaguiProvider config={config} defaultTheme="light">
      <Stack />
    </TamaguiProvider>
  );
}
```

**컴포넌트 예시**:

```typescript
import { Button, Input, YStack, Card } from 'tamagui';

export default function LoginScreen() {
  return (
    <YStack padding="$md" gap="$md">
      <Card elevate padding="$lg" gap="$md">
        <Input placeholder="이메일" size="$md" />
        <Input placeholder="비밀번호" secureTextEntry size="$md" />
        <Button
          backgroundColor="$primary"
          color="white"
          size="$md"
          onPress={handleLogin}
        >
          로그인
        </Button>
      </Card>
    </YStack>
  );
}
```

**장점**:

- ✅ **최고 성능**: 컴파일 타임 최적화 (0에 가까운 런타임 비용)
- ✅ **웹-네이티브 통합**: 100% 코드 공유 가능
- ✅ **타입 안전성**: 완전한 TypeScript 지원
- ✅ **유연한 커스터마이징**: 토큰 기반 디자인 시스템
- ✅ **트리 셰이킹**: 사용하지 않는 컴포넌트 제거

**단점**:

- ❌ **학습 곡선**: 새로운 API 학습 필요
- ❌ **초기 설정 복잡**: 설정 파일 작성 필요
- ❌ **커뮤니티 규모**: React Native Paper보다 작음
- ❌ **베타 단계**: 일부 기능 불안정 가능

**권장 사용 시기**:

- ✅ 웹과 네이티브 완전 통합 목표
- ✅ 최고 성능 요구사항
- ✅ 커스텀 디자인 시스템 구축
- ✅ 장기 프로젝트 (3개월+)

---

#### Option D: 커스텀 컴포넌트 (최소 디자인 시스템)

**개념**:

- StyleSheet만 사용한 경량 컴포넌트
- 외부 라이브러리 의존성 제로
- 완전한 통제권

**프로젝트 구조**:

```
anl-ssm-mobile/
├── design-tokens/
│   └── theme.ts                 # 토큰 정의
│
├── components/
│   ├── atoms/
│   │   ├── Button.tsx
│   │   ├── Input.tsx
│   │   └── Text.tsx
│   └── molecules/
│       ├── LoginForm.tsx
│       └── Card.tsx
│
└── styles/
    └── common.ts                # 공통 스타일
```

**테마 정의 (design-tokens/theme.ts)**:

```typescript
export const colors = {
  primary: '#3B82F6',
  primaryLight: '#60A5FA',
  primaryDark: '#2563EB',

  gray: {
    50: '#F9FAFB',
    100: '#F3F4F6',
    500: '#6B7280',
    900: '#111827',
  },

  semantic: {
    success: '#10B981',
    warning: '#F59E0B',
    error: '#EF4444',
  },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const typography = {
  fontFamily: {
    regular: 'Inter-Regular',
    medium: 'Inter-Medium',
    bold: 'Inter-Bold',
  },
  fontSize: {
    xs: 12,
    sm: 14,
    base: 16,
    lg: 18,
    xl: 20,
  },
};

export const borderRadius = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
};
```

**버튼 컴포넌트 (components/atoms/Button.tsx)**:

```typescript
import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { colors, spacing, typography, borderRadius } from '@/design-tokens/theme';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
}) => {
  const styles = createStyles(variant, size);

  return (
    <TouchableOpacity
      style={[styles.button, disabled && styles.disabled]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.7}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'outline' ? colors.primary : 'white'} />
      ) : (
        <Text style={styles.text}>{title}</Text>
      )}
    </TouchableOpacity>
  );
};

const createStyles = (variant: string, size: string) => {
  const sizeStyles = {
    sm: { paddingVertical: spacing.xs, paddingHorizontal: spacing.md },
    md: { paddingVertical: spacing.sm, paddingHorizontal: spacing.lg },
    lg: { paddingVertical: spacing.md, paddingHorizontal: spacing.xl },
  };

  const variantStyles = {
    primary: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    secondary: {
      backgroundColor: colors.gray[500],
      borderColor: colors.gray[500],
    },
    outline: {
      backgroundColor: 'transparent',
      borderColor: colors.primary,
    },
  };

  return StyleSheet.create({
    button: {
      ...sizeStyles[size],
      ...variantStyles[variant],
      borderWidth: 1,
      borderRadius: borderRadius.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    text: {
      fontFamily: typography.fontFamily.medium,
      fontSize: typography.fontSize.base,
      color: variant === 'outline' ? colors.primary : 'white',
    },
    disabled: {
      opacity: 0.5,
    },
  });
};
```

**장점**:

- ✅ **완전한 통제권**: 모든 동작 커스터마이징 가능
- ✅ **가벼운 번들**: 외부 의존성 없음
- ✅ **빠른 로딩**: 라이브러리 초기화 불필요
- ✅ **간단한 디버깅**: 모든 코드가 프로젝트 내부

**단점**:

- ❌ **개발 시간**: 모든 컴포넌트 직접 구현
- ❌ **접근성**: A11y 기능 수동 구현 필요
- ❌ **유지보수**: 버그 수정 및 업데이트 직접 관리
- ❌ **일관성**: 팀원 간 스타일 통일 어려움

**권장 사용 시기**:

- ✅ 네이티브 화면이 3개 미만
- ✅ 매우 간단한 UI (버튼, 입력 정도)
- ✅ 번들 크기 최소화 필요

---

### 최종 권장안 비교표

| 기준             | Option A: 최소 네이티브 + 토큰 | Option B: React Native Paper | Option C: Tamagui      | Option D: 커스텀 |
| ---------------- | ------------------------------ | ---------------------------- | ---------------------- | ---------------- |
| **개발 속도**    | ⭐⭐⭐⭐⭐ (최고)              | ⭐⭐⭐⭐                     | ⭐⭐⭐                 | ⭐⭐             |
| **학습 곡선**    | ⭐⭐⭐⭐⭐ (쉬움)              | ⭐⭐⭐⭐                     | ⭐⭐                   | ⭐⭐⭐           |
| **커스터마이징** | ⭐⭐⭐                         | ⭐⭐⭐                       | ⭐⭐⭐⭐⭐             | ⭐⭐⭐⭐⭐       |
| **성능**         | ⭐⭐⭐⭐                       | ⭐⭐⭐                       | ⭐⭐⭐⭐⭐             | ⭐⭐⭐⭐         |
| **번들 크기**    | ⭐⭐⭐⭐⭐                     | ⭐⭐⭐                       | ⭐⭐⭐⭐               | ⭐⭐⭐⭐⭐       |
| **웹 통합**      | ⭐⭐⭐⭐⭐ (토큰 공유)         | ⭐⭐                         | ⭐⭐⭐⭐⭐ (완전 통합) | ⭐⭐⭐           |
| **컴포넌트 수**  | 5-10개                         | 40+                          | 30+                    | 직접 구현        |
| **접근성**       | 수동                           | ⭐⭐⭐⭐⭐ (내장)            | ⭐⭐⭐⭐               | 수동             |
| **다크 모드**    | 수동                           | ⭐⭐⭐⭐⭐ (자동)            | ⭐⭐⭐⭐⭐ (자동)      | 수동             |
| **커뮤니티**     | -                              | ⭐⭐⭐⭐⭐                   | ⭐⭐⭐                 | -                |
| **유지보수**     | ⭐⭐⭐⭐                       | ⭐⭐⭐⭐⭐                   | ⭐⭐⭐⭐               | ⭐⭐             |

### 🎯 프로젝트별 권장안

#### 현재 프로젝트 (SSM Mobile) 권장: **Option A (최소 네이티브 + 공유 토큰)** ⭐⭐⭐⭐⭐

**이유**:

1. ✅ **4-6주 MVP 목표 달성 가능**: 네이티브 UI 최소화
2. ✅ **기존 Next.js UI 100% 재사용**: Radix + Tailwind 그대로 사용
3. ✅ **낮은 학습 곡선**: 팀이 이미 익숙한 기술
4. ✅ **일관성 유지**: 디자인 토큰으로 브랜드 통일
5. ✅ **유지보수 용이**: 토큰 변경 시 웹-네이티브 자동 반영

**구현 단계**:

```bash
# Phase 1: 디자인 토큰 정의 (1-2일)
1. design-tokens/tokens.json 생성
2. 웹팀과 협업하여 색상, 간격, 타이포그래피 정의

# Phase 2: Native 변환 (1일)
1. design-tokens/native/theme.ts 작성
2. 토큰 → RN StyleSheet 변환 로직

# Phase 3: 최소 컴포넌트 구현 (2-3일)
1. Button, Input, LoadingSpinner 구현
2. 로그인 화면에 적용

# Phase 4: Tailwind Config 동기화 (1일)
1. Next.js tailwind.config.js 업데이트
2. 토큰 기반으로 재생성
```

**예상 타임라인**: **1주 이내**

---

### 구현 예시: Option A 상세 가이드

#### 1. 프로젝트 셋업

```bash
# 디렉토리 생성
mkdir -p design-tokens/{native,web}
mkdir -p components/{native,webview}

# 토큰 파일 생성
touch design-tokens/tokens.json
touch design-tokens/native/theme.ts
```

#### 2. 공유 토큰 정의 (위 예시 참조)

#### 3. 네이티브 컴포넌트 구현

**Button 컴포넌트 (components/native/Button.tsx)**:

```typescript
import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import { colors, spacing, typography, borderRadius } from '@/design-tokens/native/theme';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'outline';
}

export const Button: React.FC<ButtonProps> = ({ title, onPress, variant = 'primary' }) => {
  return (
    <TouchableOpacity
      style={[styles.button, variant === 'outline' && styles.outline]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Text style={[styles.text, variant === 'outline' && styles.outlineText]}>
        {title}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.md,
    alignItems: 'center',
  },
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: colors.primary,
  },
  text: {
    fontFamily: typography.fontFamily.medium,
    fontSize: typography.fontSize.base,
    color: 'white',
  },
  outlineText: {
    color: colors.primary,
  },
});
```

#### 4. 로그인 화면 적용

```typescript
// app/(auth)/login.tsx
import { Button } from '@/components/native/Button';
import { colors, spacing } from '@/design-tokens/native/theme';

export default function LoginScreen() {
  return (
    <View style={styles.container}>
      <TextInput
        placeholder="이메일"
        style={styles.input}
      />
      <TextInput
        placeholder="비밀번호"
        secureTextEntry
        style={styles.input}
      />
      <Button title="로그인" onPress={handleLogin} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.lg,
    backgroundColor: colors.background,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.gray,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
});
```

---

### 체크리스트

#### 디자인 시스템 구축

- [ ] 디자인 토큰 JSON 파일 생성
- [ ] Native 테마 변환 로직 작성
- [ ] Web Tailwind Config 동기화
- [ ] 네이티브 Button 컴포넌트 구현
- [ ] 네이티브 Input 컴포넌트 구현
- [ ] 로그인 화면에 적용 및 테스트
- [ ] Storybook 또는 문서화 (옵션)

#### 고려사항

- [ ] 웹팀과 디자인 토큰 협의
- [ ] 다크 모드 지원 계획 (필요시)
- [ ] 접근성(A11y) 요구사항 확인
- [ ] 폰트 라이선스 확인 (Inter 등)

---

## 다음 단계
