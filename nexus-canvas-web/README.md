# nexus-canvas-web

Nexus Canvas 웹 화면 (React 19 + TypeScript 6 + Vite 8). 지금은 가짜 API(MSW)로 동작한다.

구조·데이터 흐름·규칙은 [`docs/nexus-canvas-web/project-structure.md`](../docs/nexus-canvas-web/project-structure.md), API 명세는 [`docs/nexus-canvas-server/backend-api.md`](../docs/nexus-canvas-server/backend-api.md)를 본다.

## 처음 실행
```bash
npm install -g pnpm   # 처음 한 번 (버전은 package.json 의 packageManager 와 맞춘다)
cd nexus-canvas-web
pnpm install
pnpm dev              # http://localhost:5173
```
- 로그인: 아이디 `probe`(프로브, 관리자) + 아무 비밀번호. 가짜 API는 로그인 사용자를 `probe`로 고정한다.
- 데이터는 메모리에만 있어서 새로고침하면 처음 시드 데이터로 돌아간다(올린 파일도 사라진다).
- 공용 부품 미리보기: http://localhost:5173/dev/preview (개발 모드에서만)

## 명령

| 명령 | 언제 | 내용 |
|---|---|---|
| `pnpm dev` | 개발 중 | 개발 서버. 고치면 바로 반영. `VITE_MOCK=off pnpm dev`이면 가짜 API를 끄고 실제 백엔드(`/api`)로 요청 |
| `pnpm test:watch` | 개발 중 | 저장할 때마다 관련 테스트를 다시 돌린다 |
| `pnpm typecheck` | 커밋 전 | 타입 검사. 테스트는 타입을 검사하지 않으므로 따로 돌린다 |
| `pnpm lint` | 커밋 전 | ESLint |
| `pnpm test` | 커밋 전 | 전체 테스트 한 번(Vitest). 결과는 터미널과 `test-results/junit.xml` |
| `pnpm build` | 배포 전 | 타입 검사 + 배포용 빌드(`dist/`) |
| `pnpm preview` | 배포 직전 | `dist/`를 그대로 띄운다(http://localhost:4173). 빌드를 다시 해야 최신이 보이고, 가짜 API가 꺼져 있어 데이터는 비어 있다 |

테스트 하나만: `pnpm test src/design/Select.test.tsx`, 이름으로: `pnpm test -t "스테이지 색"`.
이 PC에서는 jsdom이 느려 전체 테스트가 2~5분 걸린다.

## 화면

| 메뉴 | 주소 | 내용 |
|---|---|---|
| 허브 | `/` | 스페이스 목록과 요약, 최근 대화 |
| 채팅 | `/chat` | 개인·그룹·스페이스 대화, 노드 스레드, 첨부 파일 |
| 포커스 | `/focus` | 내 Todo와 노드 일정 캘린더 |
| 캔버스 | `/canvas` | 칸반. 스테이지(상태)·색 관리, 담당자·마감·스프린트 필터 |
| 타임라인 | `/timeline` | 간트와 스프린트 보드 |
| 알림 | `/notifications` | 멘션·스레드·담당·마감 알림 |
| 스페이스 | `/spaces` | 스페이스 정보와 멤버 관리 |

예전 주소(`/kanban`, `/board`, `/calendar`, `/schedule`, `/projects`)는 새 주소로 넘어간다.

## src 폴더 한눈에
`app/`(뼈대·주소 표) · `features/`(화면별) · `shared/`(앱을 아는 공용 부품) · `design/`(모양만 맡는 부품) · `domain/`(타입·규칙·API 훅) · `hooks/` · `stores/`(Zustand) · `mocks/`(가짜 API) · `test/`.
가져다 쓰는 방향은 `app → features → shared → domain·design·hooks·stores`. 자세한 내용은 `docs/nexus-canvas-web/project-structure.md`. AI 도구용 작업 규칙은 `AGENTS.md`.

## 사내망 메모
- `pnpm-workspace.yaml`에 `strictSsl: false`가 들어 있다. 사내 프록시가 인증서를 바꾸는 환경용이며, 외부망에서는 지워도 된다. (pnpm 11 이상은 `.npmrc`에서 인증 정보만 읽고, 일반 설정은 이 파일에서 읽는다)
- 사내 npm 미러를 쓰려면 같은 파일에 `registry: https://<미러 주소>/`를 추가한다.
- pnpm 전역 설치도 인증서 검사를 꺼야 하면 `npm install -g pnpm --strict-ssl=false`로 설치한다. npm 11이 pnpm 설치 스크립트를 막아 `pnpm.exe: Permission denied`가 나면 `%APPDATA%\npm\node_modules\pnpm`에서 `node install.js`를 한 번 실행한다.
- TypeScript는 typescript-eslint 지원 범위 때문에 6.0을 유지한다(6.1 미만).
- Windows는 파일 이름 대소문자를 구분하지 않는다. 대소문자만 다른 파일 이름(`markdown.ts`와 `Markdown.tsx`)을 만들지 않는다. 리눅스 서버에서 빌드하면 깨진다.
