# Nexus Canvas: AI 작업 안내

채팅과 업무(노드)를 하나로 잇는 사내망 협업 도구. React 웹앱과 Spring Boot 백엔드(`domain`, `application`, `infrastructure`, `was`)의 핵심 기능 구현 및 연동(REST · WebSocket · 인증)까지 완료된 상태이며, 예약 작업(`batch/`)과 부가 기능·추가 개발건이 남아 있다.
이 파일은 모든 AI 도구가 같이 읽는 입구다. 길어지면 `docs/`로 옮기고 여기에는 링크만 둔다.

## 폴더

| 폴더 | 내용 | 작업 전에 읽을 것 |
|---|---|---|
| `nexus-canvas-web/` | React 웹앱 (실제 서버 연동 + 가짜 API MSW) | `nexus-canvas-web/AGENTS.md`, `docs/nexus-canvas-web/project-structure.md` |
| `nexus-canvas-server/` | Spring Boot 백엔드 (Maven 멀티 모듈: `domain`, `application`, `infrastructure`, `was`) | `nexus-canvas-server/AGENTS.md`, `docs/nexus-canvas-server/domain-model.md` |
| `docs/nexus-canvas-server/` | 도메인 모델(DDD), API 명세, 인증 메모 | 서버 작업, API를 건드리는 웹 작업 |
| `docs/nexus-canvas-web/` | 웹 구조, 서버 연동 확인·남은 항목(`api-gap.md`), 지난 설계(`old/`) | 웹 구조 파악·서버 연동 작업 |
| `docs/mockup/` | 초기 HTML 목업 | 화면 모양을 확인할 때만 |

## 용어 (화면 이름 → 코드 이름)

서버 도메인과 웹의 핵심 타입·API 경로(`Space`, `Stage`, `Focus`, `/spaces`, `/focuses`)는 새 이름으로 통일되었다. 웹 일부 화면 폴더·컴포넌트 이름에만 옛 이름이 남아 있다.

| 화면 | 서버 도메인 | 웹 코드(지금) |
|---|---|---|
| 스페이스 | `Space` | `Space`, `features/spaces/`, `/spaces` |
| 캔버스 (예전 노드 보드·칸반) | | `features/kanban/`, `KanbanPage` |
| 스테이지 (예전 컬럼) | `Stage` | `Stage`, `stageId` (`statusColors.ts` 파일명만 유지) |
| 루트 노드 (예전 대표 노드) | root node | `parentId = null` |
| 타임라인 | `Sprint` + `Node` 기간 | `features/schedule/`, `SchedulePage` |
| 포커스 | `Focus` | `Focus`, `features/calendar/`, `features/todo/`, `todoRules.ts` |
| 노드 활동 | `NodeActivity` | `Activity` |

메뉴와 주소: 허브 `/`, 채팅 `/chat`, 포커스 `/focus`, 캔버스 `/canvas`, 타임라인 `/timeline`, 알림 `/notifications`, 스페이스 `/spaces`.

## 공통 규칙

- 답변·주석·문서는 한국어, 식별자(변수·함수·파일 이름)는 영어.
- 커밋: `<type>(<scope>): <설명>`. type·scope는 영어(`feat`, `fix`, `test`, `refactor`, `docs`, `chore` / `web`, `server`, `repo`), **설명과 본문은 한글**. 하나의 논리적 변경 = 하나의 커밋, "무엇을 왜"를 적는다.
  - 예: `feat(web): 노드 우클릭 메뉴와 미리보기 패널 추가`
- 웹의 새 기능에는 테스트를 쓴다. **테스트는 작성하고 직접 실행해 확인한다** (웹 `pnpm test`, 서버 `./mvnw test`). 타입 검사·lint도 직접 돌린다. 실패하면 원인을 고치고, 고치지 못하면 어떤 테스트가 왜 실패했는지 알린다. 서버(`nexus-canvas-server`)는 도메인 단위 테스트를 만들지 않는다(`docs/nexus-canvas-server/domain-model.md` 1.3).
- 서버를 띄워 API를 직접 호출해 확인하지 않는다 (개발자가 확인한다). 확인할 사항은 `docs/` 아래 문서로 남기고, 개발자가 확인한 뒤 지운다. 컴파일 확인까지만 한다.
- 화면을 직접 확인하지 않는다. 개발 서버나 헤드리스 브라우저를 띄워 스크린샷을 찍거나 화면을 조작하지 않는다 (개발자가 눈으로 확인한다). 웹은 타입 검사·lint까지만 하고, 확인할 화면은 "어느 화면에서 무엇을 보면 되는지"를 답변에 적는다. 화면 모양은 코드와 CSS를 읽고 추론하되, 눈으로 확인하지 못했다고 밝힌다.
- 요청한 범위만 고친다. 요청하지 않은 리팩터링·기능 추가는 제안만 한다.
- 단계가 정해진 작업은 단계마다 묻지 말고 끝까지 이어서 진행한다.
- 업무 규칙(상태·기간·순서)은 웹의 `nodeRules.ts`·`todoRules.ts` 순수 함수가 기준이다. 서버는 이 규칙을 Java로 옮긴다.
- Windows는 파일 이름 대소문자를 구분하지 않는다. 대소문자만 다른 이름(`markdown.ts`와 `Markdown.tsx`)을 만들지 않는다.
- 사내망이라 인증서 검사를 끈 설정(`strictSsl: false`)이 있다. 외부망에서는 지워도 된다.
- 삭제·강제 푸시 같은 되돌리기 어려운 작업은 먼저 묻는다.
