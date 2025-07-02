# 🚀 Release & Packaging 가이드

이 프로젝트는 GitHub Actions를 사용하여 GitHub Packages에 자동으로 패키지를 배포하고 버전을 관리하는 워크플로우를 구성했습니다.

## 📋 워크플로우 개요

### 1. 버전 관리 시스템
- **Changesets**: 변경사항 추적 및 의미있는 버전 관리
- **Semantic Versioning**: major.minor.patch 버전 스키마 사용
- **자동 Release**: GitHub Release 자동 생성

### 2. 배포 대상
- **GitHub Packages**: `@acalab-web/inline-extension-pagination`
- **직접 배포**: PR 생성 없이 즉시 배포

## 🔧 필수 설정

### GitHub Repository 권한 설정

워크플로우가 정상 작동하려면 다음 권한이 필요합니다:

1. **Repository Settings → Actions → General**
   - ✅ **"Read and write permissions"** 선택
   - ✅ **"Allow GitHub Actions to create and approve pull requests"** 체크 (선택사항)

2. **GitHub 토큰** (자동 설정됨)
   - `GITHUB_TOKEN`: GitHub Actions에서 자동 제공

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

### 2단계: release 브랜치에 푸시
```bash
# 변경사항을 release 브랜치에 푸시
git add .
git commit -m "feat: 새로운 기능 추가"
git push origin release
```

### 3단계: 자동 배포
release 브랜치에 푸시하면 워크플로우가 자동으로:

1. **Changeset 확인**: 변경사항이 있는지 검사
2. **버전 업데이트**: package.json 버전 자동 증가
3. **패키지 배포**: GitHub Packages에 즉시 배포
4. **태그 생성**: 새 버전 태그 생성 및 푸시
5. **GitHub Release**: 릴리즈 노트와 함께 Release 생성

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
- **release 브랜치 푸시**: 즉시 버전 관리 및 배포
- **GitHub Release 발행**: 추가 작업 실행

### 배포 플로우
```
코드 변경 → Changeset 생성 → release 브랜치 푸시 → 자동 배포 → 태그 생성 → GitHub Release
```

### 배포 위치
- **GitHub Packages**: `https://npm.pkg.github.com/@acalab-web/inline-extension-pagination`

## 🛠️ 설치 및 사용법

### GitHub Packages에서 설치
```bash
# .npmrc 파일 생성 (프로젝트 루트에)
echo "@acalab-web:registry=https://npm.pkg.github.com" >> .npmrc
echo "//npm.pkg.github.com/:_authToken=YOUR_GITHUB_TOKEN" >> .npmrc

# 패키지 설치
npm install @acalab-web/inline-extension-pagination
```

### 토큰 설정 방법
1. [GitHub Personal Access Token](https://github.com/settings/tokens) 생성
2. `read:packages` 권한 필요
3. `.npmrc` 파일에 토큰 추가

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

## 🔄 브랜치 전략

### main 브랜치
- 개발 코드
- PR 리뷰 및 머지

### release 브랜치
- 릴리즈 전용 브랜치
- 이 브랜치에 푸시하면 자동 배포 실행

```bash
# release 브랜치로 변경사항 반영 예시
git checkout main
git pull origin main

# 개발 완료 후
git checkout release
git merge main
git push origin release  # 자동 배포 트리거
```

## 🚨 주의사항

1. **release 브랜치 전용**: main 브랜치 푸시로는 배포되지 않음
2. **Changeset 필수**: changeset이 없으면 배포되지 않음
3. **권한 확인**: Repository Actions 권한이 올바르게 설정되어야 함
4. **버전 규칙**: Semantic Versioning을 준수하여 changeset 생성
5. **테스트**: 릴리즈 전 충분한 테스트 진행

## 🛠️ 문제 해결

### "GitHub Actions is not permitted to create or approve pull requests" 오류
1. Repository Settings → Actions → General
2. "Read and write permissions" 선택
3. "Allow GitHub Actions to create and approve pull requests" 체크

### changeset이 있는데 배포가 안 되는 경우
```bash
# changeset 상태 확인
npm run changeset:status

# .changeset 폴더 내용 확인
ls -la .changeset/
```

## 🔗 참고 자료

- [GitHub Packages 문서](https://docs.github.com/ko/packages)
- [Changesets 문서](https://github.com/changesets/changesets)
- [Semantic Versioning](https://semver.org/lang/ko/)
- [GitHub Actions 워크플로우](https://docs.github.com/ko/actions) 