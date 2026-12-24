# 프로젝트 학습 메모 (Nexus Canvas)

## 커밋 메시지
- 형식 `<type>(<scope>): <설명>`. type·scope는 영어로 두고, **설명(제목)과 본문은 한글**로 쓴다.
  - 예: `feat(web): 노드 우클릭 메뉴와 미리보기 패널 추가`
  - 예: `fix(mockup): 다시 그릴 때 스크롤 위치 유지`

## 명령 실행
- Kiro의 PowerShell 터미널은 긴 명령이 깨지거나 늦게 실행된다. 명령은 Git Bash로 실행한다.
  - 명령은 스크립트 파일로 쓰고, 터미널에는 `& 'C:\Program Files\Git\bin\bash.exe' <스크립트>` 한 줄만 보낸다. 결과는 로그 파일로 읽는다.
  - 결과가 안 보여도 같은 명령을 다시 보내지 않는다 (늦게 두 번 실행된 적 있음).
- 테스트는 작성까지 하고, 실행은 개발자가 직접 한다 (`pnpm test`).
- 실행기 안에서는 pnpm 대신 `./node_modules/.bin/tsc -b`, `eslint .`, `vitest run`을 쓴다 (pnpm.exe가 `Permission denied`로 실패한 적 있음). bash `fork: Permission denied`(exit 254)면 한 번만 다시 돌린다.
- 기다릴 때는 `execute_pwsh`의 `run_in_background`로 보내면 앞 터미널에 쌓이지 않는다.

## 환경
- 사내망: 인증서 검사 끔. pnpm은 `../../nexus-canvas-web`의 `strictSsl: false` (pnpm 12는 `.npmrc`에서 인증 정보만 읽음).
- Node 26, pnpm 12. TypeScript는 typescript-eslint 지원 범위(`<6.1.0`) 때문에 6.0 유지.
- Windows는 파일 이름 대소문자를 구분하지 않는다. `markdown.ts`와 `Markdown.tsx`처럼 대소문자만 다른 이름을 만들지 않는다.

## 진행 상황
- `docs/frontend/old/react-spec/11-build-order.md` 기준. 0단계(기반), 1단계(기본 UI, `/dev/preview`), 2단계(공용 도메인), 3단계(앱 틀), 4단계(화면 전부), 5단계(채팅) 완료. 다음은 6단계 백엔드(Spring) 연동.
- 사용자 요청: 단계마다 묻지 말고 끝까지 이어서 진행한다.
- 폴더 이름: 웹은 `../../nexus-canvas-web`(옛 `frontend/webapp`), 백엔드는 `../../nexus-canvas-server`(옛 `backend`, Maven 멀티 모듈 루트, 모듈 `nexus-common`·`nexus-domain`·`nexus-infra`·`nexus-api`, 관리자는 나중에 `nexus-admin-api`). 모듈 만들기는 사용자가 직접 한다. `docs/frontend`·`docs/backend`는 문서 분류라 그대로.
- 실행기(`_kiro/run.sh`)는 `nexus-web`으로 이동해서 돈다. 폴더 이동·삭제는 IDE·node가 `node_modules`를 잡고 있으면 `Permission denied`로 실패한다.
- 규칙은 `src/domain/nodeRules.ts`, `todoRules.ts` 순수 함수 하나로 두고, 가짜 API(`mocks/mutations.ts`)와 화면(낙관적 갱신)이 같이 쓴다.
- 스레드 열기는 `shared/openThread.ts` 하나. 작은 창·채팅 단계에서 `setThreadOpener`로 실제 동작을 등록한다.
- 공용 실행기: `_kiro/task.sh`에 할 일을 쓰고 `& 'C:\Program Files\Git\bin\bash.exe' /c/Users/hchan0303/kiro-workspace/_kiro/run.sh`(로그 `_kiro/run.log`). 터미널이 `>` 이어쓰기 상태로 멈추면 `Write-Output 'ping'`을 한 번 보내면 대기 중이던 명령이 실행된다.
- 이 PC의 jsdom은 느리다: findBy 5초(asyncUtilTimeout), 테스트 30초 제한. 전체 테스트는 5분 넘게 걸린다.
- jsdom에는 `ResizeObserver`·`elementFromPoint`가 없다. 끌기는 테스트에서 다루지 않고, 측정 코드는 없을 때 건너뛴다.
- bash가 앞 터미널에서 도는 동안 Start-Sleep 등 다른 명령을 보내지 않는다(쌓였다가 다음 명령과 섞여 깨짐). 기다릴 때는 run.log를 다시 읽는다.
- run.sh는 실행 후 task.sh를 task.done으로 바꾼다. 다시 돌릴 때는 task.sh를 새로 쓴다.
- 화면 검토 피드백 반영: 보던 상태는 `stores/viewState.ts`의 `useViewState('화면:항목', 기본값)`, 스크롤은 `hooks/useScrollMemory.ts`, 메뉴별 마지막 주소는 Sidebar가 기억한다.
- 스레드는 열기만으로 만들지 않는다. ThreadPanel에서 [스레드 시작하기]를 눌러야 `POST /threads/:nodeId`.
- `# @` 메뉴는 `features/chat/useMention.ts` + `MentionMenu.tsx` 하나를 Composer·SimpleComposer가 같이 쓴다.
- 노드 활동(시스템 기록·댓글·언급한 대화) 가짜 API는 `mocks/activity.ts`.
- 메뉴 이름: 허브(홈) · 채팅 · 포커스(Todo) · 캔버스(칸반, 예전 노드 보드) · 타임라인(일정) · 알림 · 스페이스(프로젝트). 주소도 새 이름을 따른다: `/` 허브, `/canvas`, `/focus`, `/timeline`, `/spaces` (옛 주소 `/kanban`·`/board` 등은 `router.tsx`의 `OLD_PATHS`로 넘긴다). 코드 이름(KanbanPage 등)은 그대로.
- 화면 용어: 컬럼 → 스테이지(코드는 `Status`), 대표 노드 → 루트 노드. 서버 도메인 이름·결정은 `docs/nexus-canvas-server/domain-model.md`.
- 사용자 태그: `#` 없이 저장, 최대 10개·20자, 다른 화면에는 3개 + `+N` (`design/userTags.ts`, `UserTags`). 팀·역할 표시 겸 동명이인 구분. 사이드바 아래 내 이름 → `ProfileDialog`.
  - 첫 태그 = 대표 태그(`mainTag`). 채팅 이름 옆에 흐리게. 고르는 곳(멘션·검색·필터·선택)은 3개, 읽는 곳(카드·간트)은 아바타만.
  - "같은 이름이 겹칠 때만 표시" 같은 조건 로직은 쓰지 않는다 (사용자 선호). 툴팁에만 의존하지 않는다.
  - 아바타 글자는 성을 뺀 이름 두 글자(`avatarText`, 20px 미만은 한 글자). 캔버스 담당자 필터는 [아바타 + 이름] 칩 4개 + [+N] 목록(이름 + 태그).
- 첨부 파일: `features/files/` (upload.ts는 XHR로 진행률, useUploads, useFileDrop, FileTile, FileList). 채팅은 첨부형(입력창 위에 모였다가 Enter로 함께), 노드는 첨부 칸(`NodeFiles`, 대화에서 온 파일도 같이). 최대 100MB. 이미지만 썸네일, 나머지는 확장자 아이콘. 마크다운 본문에는 이미지를 안 보인다. 노드 표시는 `FileMark`.
- 메시지 옮기기는 없다. 공유(`/messages/:id/share`, 원본 유지)와 기존 노드에 연결(`/messages/:id/links`)만 있다.
- 실시간 알림(새 메시지 수신 → 목록·안 읽은 수·벨·PushNotice·브라우저 알림)은 6단계 백엔드(웹소켓)에서 같이 만든다. 같은 대화방 알림은 "이서연 외 2건"처럼 하나로 묶는다 (누르면 작은 창 / 채팅 화면이면 그 방으로).
