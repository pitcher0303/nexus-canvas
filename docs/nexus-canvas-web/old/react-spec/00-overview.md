# Nexus Canvas React 컴포넌트 명세 — 개요

목업(`../../../mockup`)을 React로 옮기기 위한 컴포넌트 명세입니다. 화면 동작의 기준은 목업이고, 이 문서는 "무엇을 어떤 단위로 만들지"를 정합니다.

## 문서 구성
| 파일 | 내용 |
|---|---|
| 00-overview.md | 원칙, 기술 기반, 폴더 구조 |
| 01-domain-types.md | 도메인 타입 (Node, Todo, Channel, Message …) |
| 02-design-system.md | 기본 UI 컴포넌트와 디자인 토큰 |
| 03-app-shell.md | 앱 틀: 사이드바, 상단바, 검색(CommandPalette), 작은 창, 미리보기, 알림 |
| 04-node.md | 노드 공용 컴포넌트와 노드 화면 |
| 05-todo.md | Todo 공용 컴포넌트 |
| 06-chat.md | 채팅, 스레드 |
| 07-kanban.md | 칸반, 연결선, 가족 강조 |
| 08-schedule.md | 간트, 스프린트 보드 |
| 09-pages.md | 홈, 캘린더, 프로젝트, 알림, 로그인 |
| 10-hooks-stores.md | 전역 상태, 공용 훅, 실시간 이벤트 |
| 11-build-order.md | 구현 순서 |

## 원칙
1. **같은 개념은 같은 컴포넌트.** 노드 우클릭 메뉴, Todo 추가 창, 크기 조절 손잡이, 스레드 패널은 화면마다 따로 만들지 않는다.
2. **동작은 훅, 화면은 컴포넌트.** 노드·Todo·대화방에 대한 동작은 `useNodeActions`, `useTodoActions`, `useRoomActions`에 모으고, 컴포넌트는 표시와 이벤트 연결만 한다.
3. **노드·Todo를 보여 주는 요소는 반드시 Target 래퍼를 쓴다.** `<NodeTarget>` / `<TodoTarget>`이 우클릭 메뉴, 호버 안내, 기본 클릭 동작을 붙인다. (목업의 `data-node`, `data-todo`)
4. **화면 이동을 줄인다.** 노드 상세는 `PeekPanel`, 스레드는 `openThread()`, 대화는 `MiniWindow`로 그 자리에서 연다. 다른 화면으로 가는 건 사용자가 명시적으로 누를 때만.
5. **여러 동작이 있는 요소에는 호버 안내(`ActionHint`)를 붙인다.**
6. **폐쇄망 전제.** 외부 CDN·웹폰트·외부 API 금지. 아이콘은 인라인 SVG, npm 패키지는 사내 미러에서 받는다.
7. **드래그는 마우스(포인터) 이벤트로.** 목업에서 HTML5 드래그 앤 드롭이 동작하지 않은 사례가 있어 `usePointerDrag` 하나로 통일한다.

## 기술 기반 (확정 — 남은 ⚠는 백엔드 설계 때 정함)
| 항목 | 결정 |
|---|---|
| 런타임·패키지 | Node 26, pnpm 12 (`../../../../nexus-canvas-web`에 사내망 설정) |
| 언어·빌드 | React 19 + TypeScript 6.0 + Vite 8, React Compiler(Babel 프리셋) |
| 라우팅 | React Router 8 (`react-router` 패키지, 경로는 03-app-shell.md) |
| 서버 데이터 | TanStack Query 5 (조회·캐시·낙관적 갱신) |
| 화면 상태 | Zustand 5 (사이드바 접힘, 미리보기, 작은 창, 검색, 가족 강조, 분할 너비) |
| 실시간 | Spring WebSocket(STOMP) 구독 훅 `useRealtime` ⚠ 백엔드 설계 시 확정 |
| 스타일 | CSS Modules + CSS 변수 디자인 토큰 (`src/design/tokens.css`, 목업 `css/base.css` 이식) |
| 아이콘 | `lucide-react` (인라인 SVG로 그려져 외부 요청 없음) |
| 마크다운 | `marked` + `DOMPurify` |
| 날짜 | `date-fns` 4 |
| 가짜 API | MSW (`src/mocks/`) |
| 컴포넌트 미리보기 | 자체 미리보기 페이지 `/dev/preview` (개발 모드에서만, 배포 빌드에 안 들어감) |
| 테스트 | Vitest + Testing Library (jsdom). Playwright는 폐쇄망에서 브라우저 설치가 안 되어 쓰지 않는다. 화면 흐름도 Testing Library로 검증 |
| 품질 | ESLint 10 + typescript-eslint + Prettier |

> TypeScript 7은 typescript-eslint가 아직 지원하지 않아(`<6.1.0`) 6.0을 쓴다. 지원되면 올린다.

## 폴더 구조 (제안)
```
src/
  app/            AppShell, 라우터, 전역 프로바이더, 단축키
  design/         디자인 토큰(tokens.css), 기본 UI (02-design-system)
  shared/         여러 기능이 같이 쓰는 컴포넌트: Markdown, Splitter, ContextMenu, ActionHint, MiniWindow …
  domain/         타입(01-domain-types), API 클라이언트, Query 키
  features/
    node/         NodeTarget, NodeContextMenu, NodeCreateDialog, NodePeek, useNodeActions …
    todo/         TodoTarget, TodoRow, TodoQuickAdd, useTodoActions …
    chat/         ConversationList, MessageList, Composer, ThreadPanel, useRoomActions …
    kanban/       Board, NodeCard, FamilyLines …
    schedule/     Gantt, SprintBoard …
    calendar/     MonthView, WeekView, DayView, CalendarSide …
    home/ projects/ notifications/ search/ auth/
  stores/         Zustand 스토어 (10-hooks-stores)
  hooks/          usePointerDrag, useShortcut, useScrollRestore …
```

## 표기
- 명세의 Props는 TypeScript 시그니처로 적고, 선택 값은 `?`로 표시한다.
- "목업" 열은 같은 동작을 하는 목업 코드 위치다. 동작이 애매하면 목업을 열어 확인한다.
- 기존 `docs/components.md`는 이 명세의 요약본이다. 내용이 다르면 이 명세를 따른다.
