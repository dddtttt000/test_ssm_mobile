# SSM 모노레포 마이그레이션 계획

## 개요

순시미(SSM) 프로젝트를 pnpm workspace 기반 모노레포로 통합하여 모바일-웹 간 브릿지 통신 개발 효율성을 높이고, 공유 타입/유틸리티를 일원화합니다.

---

## 1. 현재 구조

```
[현재 - 분리된 저장소]

ssm-mobile/          # React Native Expo (로컬 빌드 → 앱스토어 배포)
├── app/
├── components/
└── ...

ssm-web-protector/   # Next.js (Vercel 배포)
├── pages/
├── components/
└── ...

ssm-web-provider/    # Next.js (Vercel 배포)
├── pages/
├── components/
└── ...
```

---

## 2. 목표 구조

```
[목표 - pnpm 모노레포]

ssm/
├── pnpm-workspace.yaml
├── package.json              # 루트 설정
├── turbo.json                # Turborepo 설정 (선택)
├── .gitignore
├── .github/
│   └── workflows/            # CI/CD 워크플로우
│
├── apps/
│   ├── mobile/               # React Native Expo
│   │   ├── package.json
│   │   ├── app/
│   │   ├── components/
│   │   └── ...
│   │
│   ├── web-protector/        # Next.js (보호자)
│   │   ├── package.json
│   │   ├── app/ 또는 pages/
│   │   └── ...
│   │
│   └── web-provider/         # Next.js (공급자)
│       ├── package.json
│       ├── app/ 또는 pages/
│       └── ...
│
└── packages/
    └── bridge/               # 공유 브릿지 타입/유틸리티
        ├── package.json
        ├── src/
        │   ├── types.ts      # 공유 타입 정의
        │   ├── messages.ts   # 메시지 타입
        │   └── index.ts
        └── tsconfig.json
```

---

## 3. 공유 패키지 (@ssm/bridge)

### 3.1 목적

- 모바일 ↔ 웹 브릿지 통신 타입 일원화
- 메시지 타입, 페이로드, 이벤트 정의 공유
- 타입 불일치로 인한 런타임 에러 방지

### 3.2 공유 타입 예시

```typescript
// packages/bridge/src/types.ts

/** 브릿지 메시지 기본 타입 */
export interface BridgeMessage<T = unknown> {
  type: string;
  payload: T;
  timestamp?: number;
}

/** 네비게이션 액션 */
export type NavigationAction =
  | 'SET_TITLE'
  | 'SET_BACK_BUTTON'
  | 'UPDATE_BADGE'
  | 'SHOW_HEADER'
  | 'HIDE_HEADER'
  | 'SET_HEADER'
  | 'NAVIGATE_TO_TAB'
  | 'SHOW_ALERT'
  | 'SHARE';

/** 네이티브 → 웹 이벤트 */
export type NativeToWebEvent =
  | 'TAB_CHANGED'
  | 'BACK_PRESSED'
  | 'REFRESH'
  | 'HEADER_ACTION'
  | 'PUSH_RECEIVED'
  | 'ALERT_RESPONSE';

/** 헤더 설정 페이로드 */
export interface SetHeaderPayload {
  title?: string;
  showBackButton?: boolean;
  backgroundColor?: string;
  titleColor?: string;
  rightActions?: HeaderAction[];
}

/** 헤더 액션 버튼 */
export interface HeaderAction {
  icon: string;
  action: string;
}

/** 사용자 역할 */
export enum UserRole {
  PROTECTOR = 'protector',
  PROVIDER = 'provider',
}
```

### 3.3 사용 예시

```typescript
// apps/mobile/components/webview/TabWebView.tsx
import { NavigationAction, SetHeaderPayload } from '@ssm/bridge';

// apps/web-protector/hooks/useNativeBridge.ts
import { NativeToWebEvent, SetHeaderPayload } from '@ssm/bridge';
```

---

## 4. 마이그레이션 단계

### Phase 1: 모노레포 기초 설정

| 작업                     | 설명                            |
| ------------------------ | ------------------------------- |
| 루트 디렉토리 생성       | `ssm/` 폴더 생성                |
| pnpm-workspace.yaml 설정 | workspace 패키지 경로 정의      |
| 루트 package.json 설정   | 공통 스크립트, devDependencies  |
| .gitignore 통합          | 모든 앱의 ignore 패턴 통합      |
| .npmrc 설정              | pnpm 설정 (shamefully-hoist 등) |

### Phase 2: 앱 마이그레이션

| 작업                   | 설명                                    |
| ---------------------- | --------------------------------------- |
| mobile 앱 이동         | `ssm-mobile/` → `ssm/apps/mobile/`      |
| web-protector 이동     | 별도 저장소 → `ssm/apps/web-protector/` |
| web-provider 이동      | 별도 저장소 → `ssm/apps/web-provider/`  |
| package.json 이름 수정 | `@ssm/mobile`, `@ssm/web-protector` 등  |
| 경로 별칭 업데이트     | tsconfig paths 조정                     |

### Phase 3: 공유 패키지 생성

| 작업               | 설명                         |
| ------------------ | ---------------------------- |
| bridge 패키지 생성 | `packages/bridge/` 구조 생성 |
| 타입 추출          | 기존 코드에서 공유 타입 추출 |
| 패키지 빌드 설정   | tsup 또는 tsc 빌드 설정      |
| 각 앱에서 import   | `@ssm/bridge` 의존성 추가    |

### Phase 4: CI/CD 설정

| 작업                      | 설명                        |
| ------------------------- | --------------------------- |
| GitHub Actions 워크플로우 | 변경된 앱만 빌드/배포       |
| Vercel 프로젝트 설정      | 각 웹앱 Root Directory 설정 |
| EAS Build 설정 업데이트   | 모바일 앱 빌드 경로 조정    |

### Phase 5: 검증 및 정리

| 작업                 | 설명                                  |
| -------------------- | ------------------------------------- |
| 로컬 개발 테스트     | 각 앱 개발 서버 실행 확인             |
| 빌드 테스트          | 프로덕션 빌드 정상 동작 확인          |
| 배포 테스트          | Vercel, EAS 배포 파이프라인 검증      |
| 기존 저장소 아카이브 | 마이그레이션 완료 후 기존 저장소 처리 |

---

## 5. 핵심 설정 파일

### 5.1 pnpm-workspace.yaml

```yaml
packages:
  - 'apps/*'
  - 'packages/*'
```

### 5.2 루트 package.json

```json
{
  "name": "ssm",
  "private": true,
  "scripts": {
    "dev:mobile": "pnpm --filter @ssm/mobile dev",
    "dev:protector": "pnpm --filter @ssm/web-protector dev",
    "dev:provider": "pnpm --filter @ssm/web-provider dev",
    "build": "pnpm -r build",
    "lint": "pnpm -r lint",
    "typecheck": "pnpm -r typecheck"
  },
  "devDependencies": {
    "typescript": "^5.0.0",
    "prettier": "^3.0.0",
    "eslint": "^8.0.0"
  },
  "engines": {
    "node": ">=18",
    "pnpm": ">=8"
  }
}
```

### 5.3 packages/bridge/package.json

```json
{
  "name": "@ssm/bridge",
  "version": "1.0.0",
  "private": true,
  "main": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "scripts": {
    "build": "tsc",
    "dev": "tsc --watch"
  },
  "devDependencies": {
    "typescript": "^5.0.0"
  }
}
```

### 5.4 .npmrc

```ini
shamefully-hoist=true
strict-peer-dependencies=false
```

---

## 6. 커밋 컨벤션

### 6.1 Conventional Commits with Scope

```
<type>(<scope>): <subject>

feat(mobile): 네이티브 헤더 구현
fix(web-protector): 로그인 버그 수정
chore(bridge): 타입 정의 추가
docs: 모노레포 마이그레이션 계획 작성
```

### 6.2 Scope 목록

| Scope           | 설명                 |
| --------------- | -------------------- |
| `mobile`        | React Native 앱      |
| `web-protector` | 보호자 웹앱          |
| `web-provider`  | 공급자 웹앱          |
| `bridge`        | 공유 브릿지 패키지   |
| `root`          | 루트 설정 (CI/CD 등) |
| (없음)          | 전체 프로젝트 관련   |

### 6.3 Git 로그 필터링

```bash
# 특정 앱 커밋만 보기
git log --oneline -- apps/mobile/
git log --oneline --grep="(mobile)"

# 특정 기간 + 스코프
git log --since="2025-01-01" --grep="(bridge)"
```

---

## 7. 배포 전략

### 7.1 웹앱 (Vercel)

```
Vercel 프로젝트 설정:
- Root Directory: apps/web-protector (또는 apps/web-provider)
- Build Command: pnpm build
- Install Command: pnpm install
```

### 7.2 모바일 (EAS Build)

```json
// apps/mobile/eas.json
{
  "cli": {
    "version": ">= 5.0.0"
  },
  "build": {
    "production": {
      "node": "18.18.0"
    }
  }
}
```

### 7.3 GitHub Actions 예시

```yaml
name: CI

on:
  push:
    branches: [main, dev]
  pull_request:

jobs:
  detect-changes:
    runs-on: ubuntu-latest
    outputs:
      mobile: ${{ steps.changes.outputs.mobile }}
      web-protector: ${{ steps.changes.outputs.web-protector }}
      web-provider: ${{ steps.changes.outputs.web-provider }}
    steps:
      - uses: actions/checkout@v4
      - uses: dorny/paths-filter@v2
        id: changes
        with:
          filters: |
            mobile:
              - 'apps/mobile/**'
              - 'packages/bridge/**'
            web-protector:
              - 'apps/web-protector/**'
              - 'packages/bridge/**'
            web-provider:
              - 'apps/web-provider/**'
              - 'packages/bridge/**'

  build-mobile:
    needs: detect-changes
    if: needs.detect-changes.outputs.mobile == 'true'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v2
      - run: pnpm install
      - run: pnpm --filter @ssm/mobile typecheck
      - run: pnpm --filter @ssm/mobile lint
```

---

## 8. 장단점

### 장점

| 항목        | 설명                                       |
| ----------- | ------------------------------------------ |
| 타입 공유   | 브릿지 타입 불일치 방지, IDE 자동완성 지원 |
| 개발 효율   | 한 저장소에서 모바일/웹 동시 작업 가능     |
| 버전 일관성 | 공유 의존성 버전 통일                      |
| 코드 리뷰   | 연관 변경사항 한 PR에서 확인 가능          |
| pnpm 효율   | 의존성 중복 제거, 디스크 공간 절약         |

### 단점

| 항목           | 설명                                   |
| -------------- | -------------------------------------- |
| 초기 설정 복잡 | workspace, 빌드, 배포 설정에 시간 소요 |
| 저장소 크기    | 전체 히스토리 포함 시 용량 증가        |
| CI 복잡도      | 변경 감지 로직 필요                    |
| 학습 곡선      | pnpm workspace 이해 필요               |

---

## 9. 체크리스트

### Phase 1: 기초 설정

- [ ] ssm 루트 디렉토리 생성
- [ ] pnpm-workspace.yaml 작성
- [ ] 루트 package.json 작성
- [ ] .gitignore 통합
- [ ] .npmrc 설정

### Phase 2: 앱 마이그레이션

- [ ] mobile 앱 이동 및 설정 수정
- [ ] web-protector 이동 및 설정 수정
- [ ] web-provider 이동 및 설정 수정
- [ ] 각 앱 의존성 설치 확인

### Phase 3: 공유 패키지

- [ ] packages/bridge 생성
- [ ] 공유 타입 추출 및 정의
- [ ] 패키지 빌드 설정
- [ ] 각 앱에서 @ssm/bridge 사용

### Phase 4: CI/CD

- [ ] GitHub Actions 워크플로우 작성
- [ ] Vercel 프로젝트 설정 업데이트
- [ ] EAS Build 설정 업데이트

### Phase 5: 검증

- [ ] 로컬 개발 테스트
- [ ] 프로덕션 빌드 테스트
- [ ] 배포 파이프라인 테스트
- [ ] 기존 저장소 아카이브

---

## 10. 참고 자료

- [pnpm Workspaces](https://pnpm.io/workspaces)
- [Turborepo Docs](https://turbo.build/repo/docs)
- [Vercel Monorepo Deployment](https://vercel.com/docs/monorepos)
- [EAS Build Configuration](https://docs.expo.dev/build/introduction/)
