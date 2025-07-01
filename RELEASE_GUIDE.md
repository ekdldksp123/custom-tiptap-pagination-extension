# 🚀 Release & Packaging 가이드

이 프로젝트는 GitHub Actions를 사용하여 GitHub Packages와 NPM에 자동으로 패키지를 배포하고 버전을 관리하는 워크플로우를 구성했습니다.

## 📋 워크플로우 개요

### 1. 버전 관리 시스템
- **Changesets**: 변경사항 추적 및 의미있는 버전 관리
- **Semantic Versioning**: major.minor.patch 버전 스키마 사용
- **자동 Release**: GitHub Release 자동 생성

### 2. 배포 대상
- **GitHub Packages** (기본): `@acalab-web/inline-extension-pagination`
- **NPM Registry** (선택사항): 퍼블릭 레지스트리

## 🔧 필수 설정

### GitHub Repository Secrets 설정

1. **GitHub 토큰** (자동 설정됨)
   - `GITHUB_TOKEN`: GitHub Actions에서 자동 제공

2. **NPM 토큰** (NPM 배포용 - 선택사항)
   ```
   Secret 이름: NPM_TOKEN
   값: npm 액세스 토큰
   ```

### NPM 토큰 생성 방법
1. [npmjs.com](https://npmjs.com)에서 로그인
2. Profile → Access Tokens → Generate New Token
3. "Automation" 타입으로 생성
4. GitHub Repository Settings → Secrets and variables → Actions에서 `NPM_TOKEN` 추가

## 🚀 릴리즈 프로세스

### 1단계: Changeset 생성
```bash
# 변경사항 기록
npm run changeset

# 또는
npx changeset
```

선택 옵션:
- **patch**: 버그 수정 (0.0.1 → 0.0.2)
- **minor**: 새 기능 추가 (0.1.0 → 0.2.0)  
- **major**: 주요 변경/호환성 깨짐 (1.0.0 → 2.0.0)

### 2단계: 변경사항 커밋 및 푸시
```bash
git add .
git commit -m "feat: 새로운 기능 추가"
git push origin main
```

### 3단계: 자동 릴리즈
main 브랜치에 푸시하면 워크플로우가 자동으로:

1. **PR 생성**: 버전 업데이트 PR이 자동 생성됨
2. **PR 머지**: 릴리즈 준비 완료 시 PR을 머지
3. **자동 배포**: 
   - GitHub Release 생성
   - GitHub Packages에 배포
   - (선택) NPM Registry에 배포

## 📦 수동 명령어

### Changeset 관리
```bash
# changeset 상태 확인
npm run changeset:status

# 버전 업데이트 (로컬 테스트용)
npm run changeset:version

# 퍼블리시 (로컬 테스트용)
npm run changeset:publish
```

### 로컬 빌드 및 테스트
```bash
# 빌드
npm run build

# 개발 모드
npm run dev

# 린트 검사
npm run lint
npm run lint:fix
```

## 🔍 워크플로우 세부사항

### 트리거 조건
- **main 브랜치 푸시**: 버전 관리 및 Release PR 생성
- **Release 발행**: GitHub/NPM 패키지 배포

### 배포 플로우
```
코드 변경 → Changeset 생성 → main 푸시 → Release PR 생성 → PR 머지 → GitHub Release 생성 → 패키지 배포
```

### 배포 위치
1. **GitHub Packages**: `https://npm.pkg.github.com/@acalab-web/inline-extension-pagination`
2. **NPM Registry**: `https://npmjs.com/package/@acalab-web/inline-extension-pagination` (선택사항)

## 🛠️ 설치 및 사용법

### GitHub Packages에서 설치
```bash
# .npmrc 파일 생성
echo "@acalab-web:registry=https://npm.pkg.github.com" >> .npmrc

# 패키지 설치
npm install @acalab-web/inline-extension-pagination
```

### NPM Registry에서 설치
```bash
npm install @acalab-web/inline-extension-pagination
```

## 📝 예제 Changeset

```markdown
---
"@acalab-web/inline-extension-pagination": minor
---

새로운 pagination 옵션 추가:
- customPageSize 옵션 구현
- 동적 페이지 크기 조절 기능
- 성능 최적화
```

## 🚨 주의사항

1. **토큰 보안**: .npmrc 파일에 토큰을 하드코딩하지 마세요
2. **버전 규칙**: Semantic Versioning을 준수하여 changeset을 생성하세요
3. **테스트**: 릴리즈 전 충분한 테스트를 진행하세요
4. **문서 업데이트**: 주요 변경사항은 문서도 함께 업데이트하세요

## 🔗 참고 자료

- [GitHub Packages 문서](https://docs.github.com/ko/packages)
- [Changesets 문서](https://github.com/changesets/changesets)
- [Semantic Versioning](https://semver.org/lang/ko/)
- [GitHub Actions 워크플로우](https://docs.github.com/ko/actions) 