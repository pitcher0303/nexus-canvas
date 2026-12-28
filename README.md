<p align="center">
  <img src="nexus-canvas-web/public/favicon.svg" width="72" alt="Nexus Canvas 로고" />
</p>

<h1 align="center">Nexus Canvas</h1>

<p align="center">채팅과 업무(노드)를 하나로 잇는 협업 공간</p>

---

Nexus Canvas는 팀 대화와 업무 관리를 한곳에 모은 협업 도구입니다.
대화하다 `#NX-104`처럼 업무 번호를 적으면 그 업무로 바로 이어지고, 업무마다 대화(스레드)와 첨부 파일이 따라붙습니다.
같은 업무가 캔버스(칸반), 타임라인(간트), 포커스(캘린더)에 함께 보여서, 어느 화면에서 바꿔도 다른 화면에 그대로 반영됩니다.

사내망에서 운영하는 것을 전제로 만들고 있습니다. 지금은 **웹 화면(프론트엔드)이 완성된 단계**이고, 가짜 API로 모든 화면을 써 볼 수 있습니다. 백엔드(Spring)는 다음 단계입니다.

## 주요 기능

| 메뉴 | 내용 |
|---|---|
| **허브** | 스페이스(프로젝트) 목록과 요약, 내 노드, 최근 대화 |
| **채팅** | 개인·그룹·스페이스 대화. `#` 노드 언급, `@` 멘션, 마크다운, 답장, 공유, 기존 노드에 연결, 파일 첨부(끌어다 놓기·붙여넣기) |
| **노드 스레드** | 노드마다 하나씩 있는 대화. 채팅 옆 패널이나 작은 창으로 열고, 노드가 끝나면 스레드도 닫힌다 |
| **캔버스** | 칸반. 스테이지(상태)와 색 관리, 끌어서 옮기기, 담당자·마감·스프린트 필터, 루트·하위 노드 묶어 보기 |
| **타임라인** | 간트 차트와 스프린트 보드. 막대를 끌어 기간을 바꾸면 하위 노드도 함께 움직인다 |
| **포커스** | 내 할 일(Todo)과 노드 일정을 한 캘린더에. 메모·체크리스트, 밀린 일 오늘로 옮기기 |
| **알림** | 멘션·스레드 답글·담당 지정·마감 알림 |
| **스페이스** | 스페이스 정보와 멤버 관리 |

공통으로 `Ctrl+K` 검색·명령 창, 어디서나 같은 노드 우클릭 메뉴, 노드 미리보기 패널, 사용자 태그(팀·역할 표시, 동명이인 구분)가 있습니다.

## 빠르게 실행해 보기

필요한 것: Node.js 26, pnpm 12

```bash
git clone <저장소 주소>
cd nexus-canvas/nexus-canvas-web
pnpm install
pnpm dev
```

http://localhost:5173 을 열고 아이디 `probe`, 아무 비밀번호로 로그인합니다.
백엔드 없이 브라우저 안의 가짜 API(MSW)와 예시 데이터로 동작하며, 새로고침하면 데이터가 처음 상태로 돌아갑니다.

> 사내망 설정: `nexus-canvas-web/pnpm-workspace.yaml`에 인증서 검사를 끄는 `strictSsl: false`가 들어 있습니다. 사내 프록시용 설정이라, 외부망에서는 지우고 쓰는 것을 권합니다.

## 기술 스택

| 영역 | 사용 |
|---|---|
| 프론트엔드 | React 19, TypeScript 6, Vite 8, React Compiler |
| 상태·데이터 | TanStack Query 5(서버 데이터), Zustand 5(화면 상태), react-router 8 |
| 가짜 API | MSW 3 (같은 핸들러를 브라우저와 테스트에서 같이 쓴다) |
| 마크다운 | marked + DOMPurify |
| 테스트 | Vitest 5, Testing Library, jsdom |
| 백엔드 (예정) | Spring 멀티 모듈 (REST + WebSocket), PostgreSQL |

## 저장소 구성

```
nexus-canvas/
├── AGENTS.md              AI 도구가 같이 읽는 작업 안내
├── nexus-canvas-web/      React 웹앱 (가짜 API 포함)
├── nexus-canvas-server/   Spring 백엔드 (Maven 멀티 모듈 루트, 시작 단계)
└── docs/
    ├── nexus-canvas-server/   API 명세(backend-api.md), 도메인 모델(domain-model.md)
    ├── nexus-canvas-web/      프로젝트 구조(project-structure.md), 지난 설계 문서(old/)
    └── mockup/                초기 HTML 목업
```

화면이 쓰는 API는 지금 가짜 API가 받는 그대로 `docs/nexus-canvas-server/backend-api.md`에 정리되어 있습니다. 백엔드가 같은 경로와 응답 모양을 지키면 프론트는 가짜 API만 끄고(`VITE_MOCK=off`) 그대로 붙습니다.

## 문서

| 문서 | 내용 |
|---|---|
| [nexus-canvas-web/README.md](nexus-canvas-web/README.md) | 웹앱 실행·명령·화면 주소·사내망 메모 |
| [docs/nexus-canvas-web/project-structure.md](docs/nexus-canvas-web/project-structure.md) | 폴더 역할, 데이터 흐름, 공용 흐름, 테스트, 작업 규칙 |
| [docs/nexus-canvas-server/backend-api.md](docs/nexus-canvas-server/backend-api.md) | API 경로·요청·응답·규칙, 실시간 이벤트(예정), 정해야 할 것 |
| [docs/nexus-canvas-server/domain-model.md](docs/nexus-canvas-server/domain-model.md) | 백엔드 도메인 모델 (DDD 초안) |

## 진행 상황

- [x] 0단계: 기반 (빌드·검사·테스트 설정)
- [x] 1단계: 기본 UI 부품
- [x] 2단계: 공용 도메인 (타입·규칙·가짜 API)
- [x] 3단계: 앱 틀 (사이드바·검색·명령 창·작은 창·알림 벨)
- [x] 4단계: 화면 (허브·캔버스·타임라인·포커스·스페이스·알림)
- [x] 5단계: 채팅 (스레드·멘션·공유·첨부 파일)
- [ ] 6단계: 백엔드(Spring) 연동, 실시간 알림(WebSocket), 로그인

## 개발 규칙

- 커밋 메시지: `<type>(<scope>): <설명>` 형식. type·scope는 영어, 설명과 본문은 한글. 예: `feat(web): 스테이지 색 고르기`
- 커밋 전에 `pnpm typecheck`, `pnpm lint`, `pnpm test`를 통과시킵니다.
- 업무 규칙(상태 변경, 기간, 순서)은 `nexus-canvas-web`의 `nodeRules.ts`·`todoRules.ts` 순수 함수 하나로 둡니다. 화면과 가짜 API가 같이 쓰고, 백엔드는 이 함수를 Java로 옮깁니다.

## 라이선스

[MIT](LICENSE) © 2026 HC (putcher0303)

자유롭게 쓰고, 고치고, 배포하고, 상업적으로 활용할 수 있습니다. 배포할 때 저작권 표시와 라이선스 문구만 남겨 주세요.
