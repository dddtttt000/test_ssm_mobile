# SSM Mobile

순시미 통합 모바일 앱 - React Native Expo 기반 보호자/공급자 서비스

## 📋 프로젝트 개요

- **기술 스택**: React Native, Expo SDK 54, TypeScript
- **아키텍처**: 단일 앱 + 역할 기반 WebView 분기
- **플랫폼**: iOS, Android, Web

## 🚀 시작하기

### 설치

```bash
yarn install
```

### 개발 서버 실행

```bash
# 개발 서버 시작
yarn start

# iOS 시뮬레이터
yarn ios

# Android 에뮬레이터
yarn android

# 웹 브라우저
yarn web
```

## 📁 프로젝트 구조

```
ssm-mobile/
├── app/                      # Expo Router (파일 기반 라우팅)
│   ├── (auth)/              # 인증 화면
│   ├── (protector)/         # 보호자 화면
│   └── (provider)/          # 공급자 화면
├── components/              # 컴포넌트
│   ├── native/             # 네이티브 컴포넌트
│   ├── webview/            # WebView 관련
│   └── common/             # 공통 컴포넌트
├── design-tokens/           # 디자인 시스템 토큰
│   ├── tokens.json         # 공유 토큰
│   └── native/             # React Native 변환
├── store/                   # Zustand 상태 관리
├── services/               # 비즈니스 로직
│   ├── auth/               # 인증 서비스
│   ├── native/             # 네이티브 기능
│   └── bridge/             # WebView 브릿지
├── config/                  # 설정 파일
├── constants/              # 상수
├── types/                   # TypeScript 타입
├── hooks/                   # Custom Hooks
└── utils/                   # 유틸리티
```

## 🎨 디자인 시스템

디자인 토큰 기반 시스템:

- **tokens.json**: 공유 디자인 토큰 (Source of Truth)
- **native/theme.ts**: React Native용 변환
- **web/tailwind.config**: Tailwind CSS용 (웹앱)

### 사용 예시

```typescript
import { colors, spacing, typography } from '@/design-tokens/native/theme';

const styles = StyleSheet.create({
  button: {
    backgroundColor: colors.primary,
    padding: spacing.md,
    borderRadius: borderRadius.md,
  },
});
```

## 🔐 환경 변수

```typescript
// config/env.ts에서 관리
- development: localhost
- staging: staging.soonseeme.com
- production: soonseeme.com
```

## 📱 주요 기능

### Phase 1 (완료 ✅)

- ✅ 디자인 토큰 시스템
- ✅ 프로젝트 구조
- ✅ 기본 컴포넌트 (Button, Input, LoadingSpinner)
- ✅ WebView 통합

### Phase 2 (진행 예정)

- 🔄 역할 기반 인증
- 🔄 Expo Router 설정
- 🔄 Zustand Store

### Phase 3 (예정)

- 📋 푸시 알림 (FCM)
- 📋 카메라/갤러리
- 📋 WebView 브릿지
- 📋 딥링킹

## 🛠 개발 가이드

### TypeScript 컴파일 체크

```bash
yarn tsc --noEmit
```

### 코드 스타일

- Path alias: `@/*`로 프로젝트 루트 접근
- 컴포넌트: PascalCase
- 파일: kebab-case 또는 PascalCase

## 📚 문서

- [개발 로드맵](/.serena/memories/development_roadmap.md)
- [마이그레이션 계획](/docs/migration-plan.md)

## 🤝 기여

1. Feature 브랜치 생성
2. 변경사항 커밋
3. Pull Request 생성

## 📄 라이선스

Private - ANL SSM Project
