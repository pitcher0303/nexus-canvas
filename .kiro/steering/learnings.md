# 프로젝트 학습 메모 (Nexus Canvas)

## 커밋 메시지
- 형식 `<type>(<scope>): <설명>`. type·scope는 영어로 두고, **설명(제목)과 본문은 한글**로 쓴다.
  - 예: `feat(webapp): 노드 우클릭 메뉴와 미리보기 패널 추가`
  - 예: `fix(mockup): 다시 그릴 때 스크롤 위치 유지`
- 이 규칙을 정하기 전 커밋은 제목이 영어다. 바꾸지 않는다.

## 명령 실행
- Kiro의 PowerShell 터미널은 긴 명령이 깨지거나 늦게 실행된다. 명령은 Git Bash로 실행한다.
  - 명령은 스크립트 파일로 쓰고, 터미널에는 `& 'C:\Program Files\Git\bin\bash.exe' <스크립트>` 한 줄만 보낸다. 결과는 로그 파일로 읽는다.
  - 결과가 안 보여도 같은 명령을 다시 보내지 않는다 (늦게 두 번 실행된 적 있음).
- 테스트는 작성까지 하고, 실행은 개발자가 직접 한다 (`pnpm test`).

## 환경
- 사내망: 인증서 검사 끔. pnpm은 `frontend/webapp/pnpm-workspace.yaml`의 `strictSsl: false` (pnpm 12는 `.npmrc`에서 인증 정보만 읽음).
- Node 26, pnpm 12. TypeScript는 typescript-eslint 지원 범위(`<6.1.0`) 때문에 6.0 유지.
- Windows는 파일 이름 대소문자를 구분하지 않는다. `markdown.ts`와 `Markdown.tsx`처럼 대소문자만 다른 이름을 만들지 않는다.

## 진행 상황
- `docs/react-spec/11-build-order.md` 기준. 0단계(기반)와 1단계(기본 UI, `/dev/preview`) 완료. 다음은 2단계 공용 도메인.
