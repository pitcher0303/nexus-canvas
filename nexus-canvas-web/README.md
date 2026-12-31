# nexus-canvas-web

Nexus Canvas 웹 화면 (React 19 + TypeScript 6 + Vite 8). 가짜 API(MSW) 단독 실행(`pnpm dev`)과 실제 Spring 백엔드 연동(`pnpm dev:server`)을 모두 지원한다.

구조·데이터 흐름·규칙은 [`docs/nexus-canvas-web/project-structure.md`](../docs/nexus-canvas-web/project-structure.md), 서버 연동 확인 목록은 [`docs/nexus-canvas-web/api-gap.md`](../docs/nexus-canvas-web/api-gap.md), API 명세는 [`docs/nexus-canvas-server/backend-api.md`](../docs/nexus-canvas-server/backend-api.md)를 본다.

## 처음 실행
```bash
npm install -g pnpm   # 처음 한 번 (버전은 package.json 의 packageManager 와 맞춘다)
cd nexus-canvas-web
pnpm install
pnpm dev              # http://localhost:5173 (가짜 API / MSW)
pnpm dev:server       # http://localhost:5173 (실제 Spring 백엔드 연동, 기본 http://localhost:8080)
```
- 가짜 API(`pnpm dev`): 아이디 `probe`(프로브, 관리자) + 아무 비밀번호. 데이터는 메모리에만 있어서 새로고침하면 처음 시드 데이터로 돌아간다(올린 파일도 사라진다).
- 실제 서버(`pnpm dev:server`): `.env.server`가 `VITE_MOCK=off`를 켜고, Vite 프록시가 `/api`·`/ws`·`/oauth2`·`/login/oauth2`를 백엔드로 넘긴다. 서버 주소가 다르면 `NEXUS_SERVER=http://호스트:포트 pnpm dev:server`.
- 공용 부품 미리보기: http://localhost:5173/dev/preview (개발 모드에서만)

## 명령

| 명령 | 언제 | 내용 |
|---|---|---|
| `pnpm dev` | 개발 중 (단독) | 개발 서버(가짜 API MSW). 고치면 바로 반영 |
| `pnpm dev:server` | 개발 중 (연동) | 가짜 API를 끄고 실제 Spring 백엔드(`/api`·`/ws`)에 연결 |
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
| 허브 | `/` | 스페이스 목록과 요약, 마감 임박 카드, 내 노드, 최근 대화 |
| 채팅 | `/chat` | 나와의 대화·1:1·그룹·스페이스 대화, 노드 스레드, 첨부 파일, 메시지로 노드 만들기 |
| 포커스 | `/focus` | 내 Focus(할 일)와 노드 일정 캘린더 |
| 캔버스 | `/canvas` | 칸반. 스테이지(상태)·색 관리·접기, 여러 완료 스테이지, 담당자·마감·스프린트 필터, 실시간 접속 표시 |
| 타임라인 | `/timeline` | 간트(막대 양 끝 끌기, 아웃라이너 행 끌기)와 스프린트 보드 |
| 알림 | `/notifications` | 멘션·스레드·담당·노드 상태 실시간 알림, 알림 설정(현재 브라우저 저장) |
| 스페이스 | `/spaces` | 스페이스 정보·멤버·역할·전체 공개·보관 관리, 휴지통(노드 되살리기) |
| 노드 상세 | `/nodes/:nodeId` | 노드 전체 화면, 연결된 포커스·활동·첨부 |
| 인증 | `/login`, `/signup`, `/setup`, `/login/select` | 로그인(비밀번호·외부 계정), 가입, 처음 관리자 설정, 외부 계정 연결 선택 |

예전 주소(`/kanban`, `/board`, `/calendar`, `/schedule`, `/projects`)는 새 주소로 넘어간다.

## src 폴더 한눈에
`app/`(뼈대·주소 표·STOMP 실시간 연결) · `features/`(화면별) · `shared/`(앱을 아는 공용 부품·접속 신호) · `design/`(모양만 맡는 부품) · `domain/`(타입·DTO 변환 `wire.ts`·규칙·실시간 반영·API 훅) · `hooks/` · `stores/`(Zustand) · `mocks/`(가짜 API) · `test/`.
가져다 쓰는 방향은 `app → features → shared → domain·design·hooks·stores`. 자세한 내용은 `docs/nexus-canvas-web/project-structure.md`. AI 도구용 작업 규칙은 `AGENTS.md`.

## 사내망 메모
- `pnpm-workspace.yaml`에 `strictSsl: false`가 들어 있다. 사내 프록시가 인증서를 바꾸는 환경용이며, 외부망에서는 지워도 된다. (pnpm 11 이상은 `.npmrc`에서 인증 정보만 읽고, 일반 설정은 이 파일에서 읽는다)
- 사내 npm 미러를 쓰려면 같은 파일에 `registry: https://<미러 주소>/`를 추가한다.
- pnpm 전역 설치도 인증서 검사를 꺼야 하면 `npm install -g pnpm --strict-ssl=false`로 설치한다. npm 11이 pnpm 설치 스크립트를 막아 `pnpm.exe: Permission denied`가 나면 `%APPDATA%\npm\node_modules\pnpm`에서 `node install.js`를 한 번 실행한다.
- TypeScript는 typescript-eslint 지원 범위 때문에 6.0을 유지한다(6.1 미만).
- Windows는 파일 이름 대소문자를 구분하지 않는다. 대소문자만 다른 파일 이름(`markdown.ts`와 `Markdown.tsx`)을 만들지 않는다. 리눅스 서버에서 빌드하면 깨진다.
