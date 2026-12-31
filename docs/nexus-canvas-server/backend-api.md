# Nexus Canvas 백엔드 API

웹앱(`../../nexus-canvas-web`)의 API 클라이언트(`domain/wire.ts`)·가짜 API(MSW)·Spring Boot 서버(`../../nexus-canvas-server/was`)가 모두 아래 **서버 API 모양**으로 맞춰져 있다. 전체 컨트롤러와 DTO에는 OpenAPI(SpringDoc Scalar) 설명도 붙어 있다.

- 웹 기준 코드: `src/domain/types.ts`, `src/domain/wire.ts`, `src/domain/api.ts`, `src/mocks/`(MSW)
- 이름: 화면·서버·웹 핵심 타입과 API 경로 모두 **스페이스(`Space`, `/api/spaces`)**, **스테이지(`Stage`)**, **포커스(`Focus`, `/api/focuses`)**, **루트 노드**로 통일되었다 (상세 도메인 설계는 `domain-model.md`).
- 프론트 구조는 `../nexus-canvas-web/project-structure.md`
- 규칙 기준: `src/domain/nodeRules.ts`, `src/domain/rankKey.ts`, `src/domain/todoRules.ts` (서버 `NodeGraph`·`RankKey`·`FocusFactory`로 이식됨)

> 아래 3-1, 4-1~4-5, 8-1, 9-1이 **현재 서버와 웹이 실제로 쓰는 API**다. 3, 4, 5~9장의 옛 경로 표(`/projects`, `/todos` 등)는 초기 MSW 설계 참고용으로 남겨 둔 것이며, 실제 호출·MSW 핸들러는 서버 API 경로를 쓴다.

## 1. 공통

| 항목 | 내용 |
|---|---|
| 기본 경로 | `/api` (프론트 `api()`·`send()`가 앞에 붙인다) |
| 형식 | 요청·응답 모두 JSON. 응답은 DTO 그대로 (감싸는 `data` 없음) |
| 날짜 | 날짜 `IsoDate` = `2025-03-14`, 시각 `IsoDateTime` = `2025-03-14T09:12:00+09:00` (서버는 UTC `Instant`) |
| 오류 | `{ "message": "사람이 읽을 문장" }` + 상태 코드. 프론트는 message를 토스트로 보여 준다 |
| 상태 코드 | 200 성공, 201 만듦, 204 지움(본문 없음), 400 입력 오류, 401 로그인 필요, 403 권한 없음, 404 없음, 409 충돌(중복 키·종료된 스레드·잠금 대기 초과), 413 파일 크기 초과(100MB) |
| 로그인 사용자 | 서버 세션 쿠키(`!local` Redis 세션)로 사용자를 정한다. `local` 프로파일은 `X-User-Id` 헤더도 허용. 가짜 API(MSW)는 `ME`(u1) 고정. 아래 "내" = 로그인 사용자 |

### ID 규칙
- 노드: 내부 ID(`id`, UUID 등 바뀌지 않는 문자열)와 표시 키(`key`, `{스페이스 키}-{번호}` 예: `NX-104`)를 나눈다. API·주소·참조는 내부 ID를 쓰고 화면에는 `key`를 보인다.
- 노드 스레드 채널: 다른 방과 같은 내부 ID(`ChannelId`)를 쓰고, `nodeId`로 노드에 연결한다.
- 그 밖의 ID는 서버가 정하는 문자열이면 된다 (프론트는 형식을 가정하지 않는다).

## 2. 타입 요약 (웹 `domain/types.ts` 기준)

| 타입 | 필드 |
|---|---|
| User | id, loginId, name, role(`admin`/`user`), color(아바타 색), online?, active?(false = 퇴사), tags?[string](`#` 없이 저장. 최대 10개, 각 20자. 다른 화면에는 3개까지 보이고 나머지는 +N) |
| Space | id, key(영문 대문자 2~5), name, desc(마크다운), members[userId], roles?(Record&lt;userId, `MANAGER`/`MEMBER`&gt;), pinned, archived?, openToAll?, stages[Stage] |
| Stage | id, name, done?(완료 스테이지. 스페이스에 하나 이상, 여러 개 가능), color?(스테이지 색. `domain/statusColors.ts`의 10가지 중 하나. 없으면 순서에 따른 기본색. 목록 밖 값은 서버가 버린다) |
| Node | id(내부 ID), key(`NX-104`), number, spaceId, title, desc(마크다운), parentId(null = 루트 노드), rank(형제 순서 키, 문자열 사전순), stageId, assigneeId(null = 담당자 없음), priority(`high`/`mid`/`low`), start/due(IsoDate 또는 null), deleted? |
| Sprint | id, spaceId, name, start, end |
| Focus | id, ownerId, title, date, end(null = 하루), done, nodeIds[], memo?(마크다운), checklist?[{id, text, done}] |
| Channel | id, type(`self`/`dm`/`group`/`channel`/`thread`), spaceId(개인 대화는 null), name, members[], nodeId?(스레드), closed?(스레드 종료), unread(내 안 읽은 수), muted, hidden |
| Message | id, channelId, userId(또는 `system`), kind?(`user`/`system`), systemType?(`member_joined`/`member_left`/`thread_closed`/`thread_reopened`/`node_created`), at, text(마크다운), files[FileRef], replyTo(답장 원글 ID), replyToDeleted?, fromThreadNodeId?(스레드에서 채널로 같이 보낸 답글), sharedFrom?{channelId, messageId, userId, at}(다른 방 메시지를 공유한 것), sharedFromDeleted?, linkedNodeIds?(기존 노드에 연결. 서버가 계산), readBy, deleted? |
| FileRef | id, name, size, mime, url(`/api/files/:id`), thumbUrl?(`/api/files/:id/thumbnail`, 썸네일이 있을 때만). 서버 응답에서 `hasThumbnail`은 없어졌다 (메시지·노드 첨부·업로드가 모두 이 모양) |
| NodeFile | file(FileRef), userId, at, source(`node` 직접 올림 / `chat` 대화에서 옴), messageId?, channelId? |
| Activity | id, nodeId, userId(또는 `system`), at, kind(`system`/`comment`/`chat`), text, messageId?, channelId?, how?(kind가 `chat`일 때 `언급`/`스레드`/`연결`. 타입에 있는 `첨부`·`원본 메시지`는 아직 활동 목록에 만들지 않는다) |
| Notification | id, type(`mention`/`thread`/`node`/`assign`/`due`), text, at, read, target{kind(`room`/`thread`/`node`), id} |

- 스프린트는 노드에 저장하지 않는다. 노드 시작일이 들어가는 스프린트가 그 노드의 스프린트다 (`sprintOf`)
- 진행률도 저장하지 않는다. 하위 전체 중 완료 비율 (`progressOf`)
- `unread`, `muted`, `hidden`은 사용자마다 다른 값이다 (채널-사용자 관계에 저장)

## 3. 로그인·사용자

| 메서드 | 경로 | 요청 | 응답 | 비고 |
|---|---|---|---|---|
| POST | `/auth/login` | `{ loginId, password }` | User | 실패 401. 가짜 API는 있는 아이디 + 빈 값 아닌 비밀번호면 통과 |
| GET | `/me` | | User | 로그인 사용자 |
| PATCH | `/me` | `{ tags }` | User | 내 태그 바꾸기. 앞의 `#`·공백은 지우고 중복·빈 값은 뺀다. 10개 넘거나 20자 넘으면 400 |
| GET | `/users` | | User[] | 전체 사용자 (멘션·담당자·초대 목록) |

### 3-1. 로그인 API (서버가 실제로 제공하는 모양)

경로는 모두 `/api` 아래다. 서버 세션(쿠키)을 쓴다. User는 `{ id, loginId, name, role: 'admin'|'user', color, tags }`.
로그인 실패는 이유마다 메시지가 다르고 모두 401이다 (없는 아이디 / 비밀번호 오류 / 비밀번호 없는 계정 / 비활성).

| 메서드 | 경로 | 요청 | 응답 | 비고 |
|---|---|---|---|---|
| POST | `/api/auth/login` | `{ loginId, password }` | User | 세션 만듦. 실패 401 |
| POST | `/api/auth/logout` | | 204 | 세션 끝냄 |
| POST | `/api/auth/register` | `{ loginId, email, name, password }` | 201 User | 누구나 가입. 가입하면 로그인된 상태. 중복 아이디 409. 맨 처음 계정은 `SYSTEM_ADMIN` |
| GET | `/api/me` | | User | 로그인 사용자 (세션이 없으면 401) |
| PATCH | `/api/me` | `{ tags? }` | User | 보낸 필드만 바꾼다. `tags`는 통째로 바꾼다: 앞의 `#`·공백을 떼고 중복·빈 값을 빼며, 10개·20자를 넘으면 400 |
| GET | `/api/users` | | User[] | 사용자 전체(이름순). 비활성(퇴사)도 `active: false`로 넣는다 (옛 메시지·담당 노드에 이름을 보이려고). 멘션·담당자·초대처럼 고르는 목록에서는 웹이 뺀다 |
| GET | `/api/auth/setup` | | `{ needsSetup }` | 로그인 없이 부른다. 사용자가 한 명도 없으면 true (웹은 로그인 대신 관리자 계정 만들기 화면) |
| POST | `/api/auth/setup` | `{ code, loginId, email, name, password }` | 201 User | 처음 관리자(SYSTEM_ADMIN) 계정. `code`는 서버가 시작할 때 로그(WARN)에 찍는 일회용 설정 코드. 틀리면 403, 이미 사용자가 있으면 409. 만들면 로그인된 상태 |

- User에 `active`(false = 퇴사)가 붙는다.
- **처음 실행 (결정)**: 사용자가 없을 때는 `POST /api/auth/register`와 외부 계정 새로 만들기가 409("처음 관리자 계정을 먼저 만들어야 합니다")다. 서버에 붙어 있는 사람만 관리자가 되도록 설정 코드로만 첫 계정을 만든다.
| GET | `/api/auth/providers` | | `{ id, name }[]` | 외부 로그인 공급자 목록 (로그인 화면의 버튼). `id`를 아래 `{공급자}`에 쓴다. 설정된 공급자가 없으면 빈 목록 |
| GET | `/api/auth/oauth2/{공급자}?redirect-uri=` | | 302 | 외부 계정 로그인 시작(예: `nexus-keycloak`). 돌아갈 주소를 세션에 담고 `/oauth2/authorization/{공급자}`로 보낸다. 허용 목록 밖이면 400 |
| GET | `/api/auth/pending` | | `{ provider, email, name, preferredUsername }` | 연결된 계정이 없는 외부 계정으로 처음 온 사람의 공급자 값. 세션에 없으면 404 |
| POST | `/api/auth/pending/create` | `{ loginId, password, email?, name? }` | 201 User | 새 계정 만들기. 아이디·비밀번호 계정을 만들고 외부 계정을 연결한다(아이디로도 로그인할 수 있다). 비밀번호는 가입과 같은 규칙(400). 이메일·이름을 비우면 공급자 값. 로그인된 상태가 된다 |
| POST | `/api/auth/pending/link` | `{ loginId, password }` | User | 기존 계정에 연결. 그 계정의 비밀번호로 확인. 이미 다른 계정에 연결된 외부 계정이면 409 |

외부 로그인이 끝나면 서버가 브라우저를 웹앱으로 보낸다 (`nexus.auth.*`): 성공은 돌아갈 주소, 연결된 계정이 없으면 `pending-redirect-uri`(선택 화면), 실패는 `failure-redirect-uri?error=메시지`.
공급자가 서버 주소로 바로 돌아오는 환경(local: `redirect-uri`가 `:8080`, 웹앱은 `:5173`)에서는 이 주소들을 웹앱 주소를 붙인 절대 주소로 쓴다. 경로만 쓰면 서버의 같은 경로로 가서 401이 난다. 웹은 돌아갈 주소(`redirect-uri`)를 `location.origin`을 붙여 보낸다.

## 4. 프로젝트

| 메서드 | 경로 | 요청 | 응답 | 규칙 |
|---|---|---|---|---|
| GET | `/projects` | | Project[] | 내가 멤버인 프로젝트만 |
| POST | `/projects` | `{ name, key, desc?, members? }` | Project (201) | key는 대문자로 바꿔 영문 2~5자, 중복이면 409. 나를 멤버에 넣는다. 기본 스테이지 3개(`todo` 할 일 / `doing` 진행 중 / `done` 완료). `#{key 소문자}-general` 채널을 같이 만든다 |
| PATCH | `/projects/:pid` | `{ pinned?, name?, desc? }` | Project | 즐겨찾기(pinned)는 사용자별 값으로 두는 것이 맞다 (가짜 API는 프로젝트에 저장) |
| PUT | `/projects/:pid/members` | `{ members: userId[] }` | Project | 빈 배열이면 400. 프로젝트 채널(스레드 포함) 멤버도 같이 맞춘다 |
| PUT | `/projects/:pid/statuses` | `{ statuses: Status[] }` | `{ project, moved: Node[] }` | 스테이지 전체 교체. 이름 빈 값 400, 완료 스테이지는 정확히 하나. 없어진 스테이지에 있던 노드는 첫 스테이지로 옮기고 moved로 돌려준다 |

### 4-1. 스페이스 API (서버가 실제로 제공하는 모양)

위 표는 가짜 API(MSW) 기준이다. 서버는 `Project`를 `Space`로 바꾸고, 스테이지·멤버를 통째로 `PUT`하지 않고 의도 단위로 나눈다 (`domain-model.md` 4.2). 응답은 모두 바뀐 스페이스 하나다.

`SpaceResponse` = `{ id, key, name, desc, members: [{ userId, role: MANAGER|MEMBER }], stages: [{ id, name, done, color }], pinned, archived, openToAll }`. `pinned`는 나의 즐겨찾기다. `openToAll`은 전체 공개(모든 사용자가 멤버) 스페이스다.

| 메서드 | 경로 | 요청 | 누가 | 비고 |
|---|---|---|---|---|
| GET | `/api/spaces` | | 로그인 사용자 | 내가 멤버인 스페이스 (보관 포함) |
| GET | `/api/spaces/:id` | | 멤버 또는 전역 관리자 | |
| POST | `/api/spaces` | `{ key, name, desc?, memberIds?, openToAll? }` | 로그인 사용자 (`openToAll`은 전역 관리자) | 201. 키는 대문자로 바꿔 받는다. 중복·예전 키면 409. 나를 `MANAGER`로, 기본 스테이지 3개와 `{key}-general` 방을 같이 만든다. `openToAll: true`면 활성 사용자 전부를 `MEMBER`로 넣는다(전역 관리자가 아니면 403). 새로 가입한 사람도 자동으로 들어온다 |
| PATCH | `/api/spaces/:id` | `{ name?, desc?, key?, pinned?, openToAll? }` | 멤버 (`key`는 관리자, `openToAll`은 관리자이면서 전역 관리자) | 보낸 것만 바꾼다. 보관된 스페이스는 이름·설명·키를 바꿀 수 없다(400). `openToAll`은 `true`(켜기)만, 끄기는 400 |
| PUT | `/api/spaces/:id/members` | `{ memberIds }` | 관리자 | 새 사람은 `MEMBER`, 스페이스 방에도 들어간다. 빠진 사람은 모든 방에서 나간다. 빈 배열·마지막 관리자 제거는 400. 전체 공개 스페이스에서 멤버를 빼면 400 |
| PATCH | `/api/spaces/:id/members/:userId` | `{ role }` | 관리자 | 마지막 관리자를 `MEMBER`로 바꾸면 400 |
| POST | `/api/spaces/:id/stages` | `{ name, color? }` | 멤버 | 201. 맨 뒤에 추가 |
| PATCH | `/api/spaces/:id/stages/:stageId` | `{ name?, color?, done?, position? }` | 멤버 | `color`가 `""`이면 색을 지운다. `done`은 완료로 정하기(`true`)·풀기(`false`). 완료 스테이지는 여러 개일 수 있고, 마지막 완료 스테이지를 풀면 400. `position`은 옮긴 뒤 자리(0부터) |
| DELETE | `/api/spaces/:id/stages/:stageId` | | 관리자 | 마지막 완료 스테이지는 400. 그 스테이지의 노드는 남은 첫 스테이지로, 완료 스테이지였으면 남은 첫 완료 스테이지로 옮긴다 |
| PUT / DELETE | `/api/spaces/:id/archive` | | 관리자 | 보관 / 보관 해제 |

- 인증: 서버 세션 로그인(3-1). 로그인하지 않았으면 401. `local` 프로파일에서는 `X-User-Id: <사용자 ID>` 헤더로도 로그인한 것으로 본다(시드 사용자 `u1`~`u3`, 비밀번호는 아이디와 같다).
- 오류는 `{ "message": "..." }`와 400·403·404·409다 (`ApiExceptionHandler`).

### 4-2. 노드·스프린트 API (서버가 실제로 제공하는 모양)

노드는 스페이스 멤버만 읽고 쓴다(아니면 403). 보관된 스페이스는 쓸 수 없다(400). 쓰기 응답은 `NodeChangesResponse` = `{ created, updated, reopened }`이고 모두 `NodeResponse[]`다. `updated`는 이번 요청으로 바뀐 노드 전부(만든 노드 포함)라서 프론트가 캐시에 그대로 합친다. `reopened`는 다시 열린 노드이고 요청한 노드 자신은 뺀다.

`NodeResponse` = `{ id, spaceId, key(NX-104), number, parentId, rank, title, desc, stageId, assigneeId, priority(HIGH|MID|LOW), start, due, deleted }`

**`order`(숫자)는 `rank`(문자열)로 바뀌었다.** 같은 상위 안 형제는 `rank`의 **문자열 사전순**으로 정렬한다 (숫자 비교가 아니다). 노드를 옮기면 옮긴 노드의 `rank` 하나만 바뀌므로 응답의 `updated`가 작다. 키 규칙과 예시는 `domain-model.md`의 "노드 순서 키". 웹(`domain/rankKey.ts`, `nodeRules.ts`)도 같은 `rank` 방식으로 반영되었다.

노드 쓰기는 스페이스 단위로 줄을 세워 처리한다. 같은 노드의 서로 다른 필드를 동시에 고치면 둘 다 반영되고, 같은 필드는 마지막 요청이 이긴다 (409가 나지 않는다). 앞 요청이 5초 넘게 끝나지 않으면 뒤 요청은 409("다른 사람이 같은 스페이스를 바꾸는 중입니다")를 받는다. 이때는 잠시 뒤 다시 시도하면 된다.

| 메서드 | 경로 | 요청 | 응답 | 비고 |
|---|---|---|---|---|
| GET | `/api/spaces/:sid/nodes` | | NodeResponse[] | 삭제되지 않은 노드 전부. 트리는 `parentId`로 묶고 `rank`(문자열 사전순)로 정렬해 만든다 |
| GET | `/api/spaces/:sid/nodes/deleted` | | NodeResponse[] | 삭제된 노드(되살리기 화면) |
| POST | `/api/spaces/:sid/nodes` | `{ parentId?, title, desc?, assigneeId?, priority?, start?, due?, nearId?, nearAfter?, originMessageId? }` | NodeChangesResponse (201) | 첫 스테이지에서 시작. `assigneeId`가 없으면 담당자 없음. `originMessageId`(채팅 "이 메시지로 노드 만들기")가 있으면 노드에 기억하고, 만든 사람이 그 방 멤버면 그 방에 시스템 메시지 `{이름}님이 '{원글 앞 30자}' 메시지로 #[NX-11](id) 노드를 만들었습니다`를 남긴다. `nearId`가 있으면 그 앞(`nearAfter:false`)·뒤(기본)에 넣는다. 기간을 안 주면 기준 노드(near 또는 상위) 것을 물려받는다 |
| GET | `/api/nodes/:id` | | NodeResponse | |
| PATCH | `/api/nodes/:id` | `{ title?, desc?, assigneeId?, priority?, stageId? }` | NodeChangesResponse | 보낸 것만 바꾼다(null은 바꾸지 않음). 담당자는 스페이스 멤버여야 한다(400). `assigneeId: ""`이면 담당자를 비운다 |
| PUT | `/api/nodes/:id/period` | `{ start, due, withChildren? }` | NodeChangesResponse | `withChildren`이면 시작일이 움직인 날 수만큼 하위 전체도 옮긴다 |
| POST | `/api/nodes/:id/move` | `{ targetId, after?, inside? }` | NodeChangesResponse | target 앞(`after:false`)·뒤(기본)로 같은 레벨에 놓는다. `inside:true`면 target의 마지막 하위로 넣는다(`after` 무시). 자기 자신·자기 하위로는 400 |
| POST | `/api/nodes/:id/wrap` | `{ title, assigneeId?, desc? }` | NodeChangesResponse (201) | 새 상위로 묶기. `desc`는 새 상위 노드의 설명 |
| DELETE | `/api/nodes/:id` | | NodeChangesResponse | 소프트 삭제. 하위는 한 단계 위로 올라간다 |
| POST | `/api/nodes/:id/restore` | | NodeChangesResponse | 되살리기 |
| GET | `/api/nodes/:id/activities` | | ActivityResponse[] | 최신순. 대화 항목은 내가 멤버인 방의 것만 |
| POST | `/api/nodes/:id/comments` | `{ text }` | ActivityResponse (201) | 빈 글은 400 |
| GET | `/api/nodes/:id/files` | | NodeFileResponse[] | 직접 올린 파일 + 대화에서 온 파일(내가 멤버인 방) |
| GET | `/api/spaces/:sid/file-counts` | | `[{ nodeId, count }]` | 파일이 없는 노드는 뺀다 |
| GET | `/api/spaces/:sid/sprints` | | SprintResponse[] | 시작일순 |
| POST | `/api/spaces/:sid/sprints` | `{ name, start, end }` | SprintResponse (201) | 이름 빈 값·start > end는 400 |
| PUT | `/api/sprints/:id` | `{ name, start, end }` | SprintResponse | |
| DELETE | `/api/sprints/:id?nodes=keep\|next\|backlog` | | `{ removed, changed: NodeResponse[] }` | 기본 `keep` |

### 4-3. 포커스(내 할 일) API (서버가 실제로 제공하는 모양)

가짜 API의 `/todos`(Todo)가 서버에서는 `/api/focuses`(Focus)다. 본인 것만 읽고 쓴다(남의 것이면 403).

`FocusResponse` = `{ id, ownerId, title, date, end, done, nodeIds[], memo, checklist: [{ id, text, done }] }`. `end`가 null이면 하루짜리이고 끝은 `end ?? date`다.

| 메서드 | 경로 | 요청 | 응답 | 규칙 |
|---|---|---|---|---|
| GET | `/api/focuses` | | FocusResponse[] | 내 포커스 전부 (날짜순) |
| POST | `/api/focuses` | `{ title, date, end?, nodeIds? }` | `{ focus, duplicated }` (새로 만들면 201, 합치면 200) | 제목은 앞뒤 공백을 뗀다. 제목 속 `#[NX-12](id)`도 연결 노드에 넣는다. `end`가 `date`보다 늦지 않으면 하루짜리. 같은 날 같은 제목의 내 미완료 포커스가 있으면 새로 만들지 않고 연결만 합친다(`duplicated: true`). 연결할 노드가 없으면 400, 내가 멤버가 아닌 스페이스의 노드면 403 |
| PATCH | `/api/focuses/:id` | `{ title?, done?, date?, end?, nodeIds?, memo?, checklist? }` | FocusResponse | 보낸 것만 바꾼다. **`date`만 보내면 기간 길이를 유지하며 옮긴다.** `date`·`end`를 같이 보내면 둘 다 바꾸고, `end`가 `date`보다 늦지 않으면 하루짜리. `nodeIds`는 연결을 통째로 바꾼다. `memo`가 `""`이면 메모를 지운다. `checklist`는 통째로 바꾸고 글이 빈 줄은 뺀다(이미 있는 `id`는 같은 항목, 없으면 새 항목이며 `id`는 서버가 만든다) |
| DELETE | `/api/focuses/:id` | | 204 | 되돌리기는 프론트가 같은 내용으로 다시 POST한다 |
| POST | `/api/focuses/overdue-to-today` | | FocusResponse[] (옮긴 것) | 끝난 날이 오늘보다 앞선 내 미완료 포커스를 오늘로. 기간이면 길이 유지. "오늘"은 서버 시간대(Asia/Seoul) |

### 4-4. 채팅 API (서버가 실제로 제공하는 모양)

방 멤버만 읽고 쓴다(아니면 403, 없는 방은 404). 쓰기는 보관된 스페이스(400)·삭제된 노드의 스레드(409)·닫힌 스레드(409)에서 막힌다. 응답은 "나" 기준이다.

`ChannelResponse` = `{ id, type(SELF|DM|GROUP|CHANNEL|THREAD), spaceId, name, nodeId, closed, memberIds[], unread, muted, hidden }`
`MessageResponse` = `{ id, channelId, userId, kind(USER|SYSTEM), systemType(MEMBER_JOINED|MEMBER_LEFT|THREAD_CLOSED|THREAD_REOPENED|NODE_CREATED|null), at, text, files[FileRef], replyTo, replyToDeleted, fromThreadNodeId, sharedFrom{channelId,messageId,userId,at}, sharedFromDeleted, linkedNodeIds[], readBy, deleted }`. 삭제된 메시지는 `text`·`files`가 비어 있다.

| 메서드 | 경로 | 요청 | 응답 | 규칙 |
|---|---|---|---|---|
| GET | `/api/channels` | | ChannelResponse[] | 내가 멤버인 방 전부(숨긴 방은 `hidden:true`). 삭제된 노드의 스레드는 뺀다. 나와의 대화(`SELF`)가 없으면 이때 자동 생성한다 |
| POST | `/api/channels` | `{ type, name?, memberIds?, spaceId? }` | `{ channel, created }` (새로 만들면 201, 이미 있으면 200) | `SELF`(나와의 대화)·`DM`(`memberIds`에 상대 한 명)은 같은 방이 하나만 있어서 이미 있으면 그 방을 돌려주고 내 숨김을 푼다. `GROUP`은 `name`과 나 말고 한 명 이상. `CHANNEL`은 `spaceId`·`name`과 그 스페이스 멤버 중 고른 사람(아니면 400). 나는 항상 멤버로 들어가고 "들어왔습니다"는 남기지 않는다. `THREAD`는 400 |
| PATCH | `/api/channels/:id` | `{ name?, muted?, hidden? }` | ChannelResponse | `name`은 GROUP·CHANNEL만(아니면 400, 빈 값이면 안 바꿈). `muted`·`hidden`은 나만의 값 |
| PUT | `/api/channels/:id/members` | `{ memberIds }` | ChannelResponse, 나를 뺀 목록이면 **204** | SELF·DM·스페이스를 따라가는 방은 400. 들어온/나간 사람은 시스템 메시지로 남는다. 스페이스 채널은 스페이스 멤버만 |
| POST | `/api/channels/:id/read` | | ChannelResponse | 내 unread = 0, 읽음 위치 = 지금. 이 방(스레드면 그 노드)을 가리키는 내 안 읽은 알림도 읽음으로 바꾼다 |
| POST | `/api/channels/:id/closed` | `{ closed }` | ChannelResponse | 스레드만(아니면 400). 시스템 메시지가 남는다 |
| POST | `/api/threads/:nodeId` | | `{ channel, created }` (새로 만들면 201) | 노드 스레드를 찾고 없으면 만든다. **스레드는 이 요청으로만 생긴다.** 멤버 = 스페이스 멤버 전체, 열린 채로 시작 |
| GET | `/api/channels/:id/messages?before=&size=` | | `{ messages, hasNext }` | 최신부터 `size`개(기본 50, 최대 100), **오래된 순**. `before`는 메시지 ID이고 그보다 오래된 것만. `hasNext`가 true면 그 쪽 첫 메시지 ID를 `before`로 다음 쪽을 읽는다 |
| POST | `/api/channels/:id/messages` | `{ text?, replyTo?, alsoTo?, fileIds? }` | MessageResponse (201) | 글과 파일이 둘 다 없으면 400. `replyTo`는 같은 방의 메시지. `alsoTo`(방 ID)는 스레드에서만: 그 방에도 같은 글을 `fromThreadNodeId`를 붙여 한 번 더 남긴다. `fileIds`는 내가 올린 파일만(남의 것은 403). 보낸 사람을 뺀 멤버의 unread가 오르고, 스레드에 쓰면 내 `participated`가 켜진다 |
| DELETE | `/api/messages/:id` | | 204 | 내 메시지만(아니면 403). 목록에는 "삭제된 메시지"로 남는다 |
| POST | `/api/messages/:id/share` | `{ to }` | MessageResponse (201) | 원글은 그대로 두고 `to` 방에 새 메시지. 원래 방과 `to` 방 모두 내가 멤버여야 한다. 시스템·삭제된 메시지는 400, 닫힌 스레드는 409 |
| PUT | `/api/messages/:id/links` | `{ nodeIds }` | string[] (연결된 노드 ID) | 통째로 교체(빈 배열 = 모두 해제). 노드마다 내가 그 스페이스의 멤버여야 한다 |
| GET | `/api/search/messages?q=&limit=` | | MessageResponse[] | 내가 속한 방에서 `q`가 들어간 메시지(대소문자 무시, 최신순, 기본 20·최대 50) |

### 4-5. 실시간 (STOMP)

서버는 **알려 주기만** 한다 (쓰기는 REST). 연결 `ws://호스트/ws/nexus`, 구독은 **`/user/queue/events` 하나**이고 모든 알림이 `{ type, payload }`로 온다.

| type | payload | 프론트가 할 일 |
|---|---|---|
| `message.created` | `{ message: MessageResponse, unread }` | 그 방 목록에 붙이고 대화 목록 unread를 `unread`로 바꾼다 (`unread`는 **내** 값) |
| `message.deleted` | `{ messageId, channelId }` | 목록에서 "삭제된 메시지"로 바꾼다 |
| `message.linked` | `{ messageId, channelId, linkedNodeIds }` | 메시지 아래 노드 칩, 노드 활동 다시 읽기 |
| `channel.updated` | ChannelResponse (내 기준) | 새 방·이름·멤버·종료·숨김 반영 |
| `channel.removed` | `{ channelId }` | 내가 나가거나 내보내진 방. 대화 목록에서 빼고 열려 있으면 닫는다 (다른 탭 포함) |
| `node.changed` | `{ spaceId, actorId, nodes: NodeResponse[] }` | 바뀐 노드 전부를 캐시에 합친다 (캔버스·타임라인·포커스가 같이 바뀐다). 삭제된 노드는 `deleted: true`로 온다. 스페이스 키가 바뀌면 그 스페이스의 노드 전부가 온다 (`actorId`는 null). 스페이스 멤버 전원에게 간다 |
| `node.presence` | `{ spaceId, nodeId, userId, mode(MOVE\|EDIT), active }` | 누가 그 노드를 옮기거나 편집 중이다 (`active:false`면 끝). 표시만 하고 막지 않는다. 그 노드의 `node.changed`가 오면 표시를 지워도 된다 |
| `notification.created` | `{ notification: NotificationResponse, signal }` | 알림함 맨 앞에 넣고 벨을 흔든다. `signal`이 true면 카드·브라우저 알림도 띄운다 (알림 설정의 browser가 켜져 있고 방해 금지 시간이 아닐 때) |

- 보낸 사람에게도 온다(다른 탭용). **내 탭에서 보낸 것은 REST 응답으로 이미 반영했으니 메시지 ID로 거른다.**
- 시스템 메시지("…님이 나갔습니다", 스레드 종료 등)도 `message.created`로 온다 (`kind: "SYSTEM"`, `systemType` = `MEMBER_JOINED`·`MEMBER_LEFT`·`THREAD_CLOSED`·`THREAD_REOPENED`·`NODE_CREATED`. `userId`는 그 일을 한 사람이고 예전 메시지는 null일 수 있다). 시스템 메시지는 안 읽은 수를 올리지 않고 검색에도 나오지 않는다. 내보내진 사람은 이 메시지를 받지 못하고 `channel.removed`만 받는다.
- 알림은 **커밋된 뒤에만** 간다. 받는 쪽이 접속해 있지 않으면 버려지므로, 다시 접속하면 `GET /api/channels`·메시지 목록으로 맞춘다.
- 인증: CONNECT 프레임에서 정한다. 로그인 세션이 있으면 그 사용자, `local` 프로파일에서는 CONNECT 헤더 `X-User-Id`. 없거나 비활성 사용자면 연결이 거부된다. `/user/queue/events` 말고 다른 목적지를 구독하면 거부된다.
- 개발 서버(`:5173`)에서 직접 연결하려면 `nexus.websocket.allowed-origin-patterns`(기본 `http://localhost:*`)에 출처가 들어 있어야 한다.

#### 노드 접속 표시 (누가 이 노드를 옮기거나 편집 중인가)

서버는 **표시만** 한다 (같은 노드를 동시에 고치는 것을 막지 않는다. 충돌은 서버가 줄을 세우고 순서 키로 푼다). 클라이언트가 서버로 보내는 유일한 STOMP 메시지다.

- **보내기**: `SEND /app/spaces/{spaceId}/presence`, `content-type: application/json`, 본문 `{ "nodeId": "...", "mode": "MOVE"|"EDIT", "action": "START"|"STOP" }`.
  - `START`: 노드를 끌기 시작하거나 편집창을 열 때. 끝날 때까지 **10초마다 같은 메시지를 다시 보낸다** (하트비트). 서버는 30초 동안 하트비트가 없으면 만료시킨다.
  - `STOP`: 드롭·취소·편집창 닫기. 연결이 끊기면 서버가 알아서 지운다.
  - 잘못된 신호(없는 노드, 멤버 아님)는 오류를 돌려주지 않고 무시한다.
- **받기**: `node.presence`(위 표). 새로 시작했거나 모드가 바뀔 때, 끝났을 때만 온다 (하트비트마다 오지 않는다). 보낸 사람의 다른 탭에도 간다.
- **처음 열 때**: `GET /api/spaces/:sid/presence` → `[{ nodeId, userId, mode }]` (지금 표시 중인 것). 그 뒤 변화는 `node.presence`로 받는다.
- **웹 연동 완료**: `app/useRealtime.ts`, `shared/presenceSignal.ts`, `stores/presence.ts`, `PresenceLabel.tsx`에서 다른 사람이 이동·편집 중인 노드에 테두리와 "이서연 이동 중/편집 중"을 표시하고, `node.changed` 수신 시 지운다.
- 저장소는 서버 메모리다 (`PresenceStore` 포트, 나중에 Redis로 교체). 서버가 재시작하면 표시가 사라지고 클라이언트의 다음 하트비트로 다시 채워진다.

## 5. 노드 (초기 MSW 설계 참고 · 노드 규칙)

> 이 장의 경로 표는 초기 MSW 설계 참고용이다. 실제 서버·웹·MSW는 4-2(`/api/spaces/:sid/nodes`, `rank` 순서 키)를 쓴다.

| 메서드 | 경로 | 요청 | 응답 | 규칙 |
|---|---|---|---|---|
| GET | `/projects/:pid/nodes` | | Node[] | 프로젝트 노드 전부 (트리는 프론트가 parentId·order로 만든다) |
| POST | `/nodes` | NewNodeInput | `{ created, updated, reopened }` (201) | 아래 "노드 만들기" |
| PATCH | `/nodes/:id` | `{ title?, desc?, assigneeId?, priority?, statusId? }` | Node[] (바뀐 노드 전부) | statusId가 바뀌면 상태 규칙. 상태·담당자 변경은 활동 기록 |
| PUT | `/nodes/:id/period` | `{ start, due, withChildren? }` | Node[] | 기간 규칙 |
| POST | `/nodes/:id/move` | `{ targetId, after?, inside? }` | `{ updated, reopened }` | target 앞/뒤로, `inside:true`면 target의 마지막 하위로. 자기 하위로는 400 |
| POST | `/nodes/:id/wrap` | `{ title, assigneeId }` | `{ created, updated, reopened }` (201) | 새 상위로 묶기 |
| GET | `/nodes/:id/activity` | | Activity[] (최신순) | 시스템 기록 + 댓글 + 이 노드를 `#노드ID`로 언급했거나 이 노드에 연결한 메시지(내가 속한 방, 그 노드의 스레드 자체는 제외). how = `언급` / `스레드` / `연결` |
| POST | `/nodes/:id/comments` | `{ text }` | Activity (201) | 빈 값 400 |

`NewNodeInput` = `{ projectId, title, desc?, assigneeId, priority?, start?, due?, parentId, near?: { id, after } }`

쓰기 응답의 `updated`(또는 Node[])는 **이번 요청으로 바뀐 노드 전부**다. 프론트는 이 배열을 캐시에 그대로 합친다. 자기 자신만이 아니라 다시 열린 상위, 순서가 바뀐 형제, 같이 옮겨진 하위가 모두 들어가야 한다.

### 노드 규칙 (`nodeRules.ts` · 서버 `NodeGraph`)
- **완료 판단**: 노드의 상태가 `done: true` 스테이지면 완료 (완료 스테이지는 스페이스에 여러 개일 수 있다)
- **상태 바꾸기 (`setStatus`)**: 미완료 상태로 바꾸면 완료된 상위 체인을 모두 다시 연다. 다시 열 상태 = 첫 번째 다음의 미완료 상태(보통 `진행 중`), 없으면 첫 상태. 다시 열린 상위는 `reopened`에도 넣는다 (프론트가 "상위 노드 NX-130이(가) 다시 열렸어요"를 띄운다)
- **스레드 상태**: 스레드의 `closed`는 노드 완료 여부와 무관하게 방 멤버가 직접 닫고 연다 (초기 "노드 완료 = 스레드 종료" 규칙은 폐기됨, `domain-model.md` 4.5)
- **기간 보정 (`fixPeriod`)**: 시작 > 마감이면 마감을 시작으로
- **기간 바꾸기 (`setPeriod`)**: `withChildren`이면 시작일이 움직인 날 수만큼 하위 전체(손자 포함)의 시작·마감도 옮긴다. 원래 시작일이 없던 노드는 하위를 옮기지 않는다
- **노드 만들기 (`createNode`)**: 번호 = 스페이스 `NodeSequence` 증가. 상태 = 첫 스테이지, 우선순위 기본 `mid`, 담당자는 비워 둘 수 있음(`null`). 기간을 안 주면 기준 노드(near, 없으면 상위)의 기간을 물려받는다. near가 있으면 그 앞/뒤, 없으면 형제 맨 뒤에 `RankKey`로 넣는다. 새 노드는 열린 상태라 완료된 상위 체인을 다시 연다
- **옮기기 (`moveNode`)**: target과 상위가 다르면 target의 상위 아래로 옮긴다(상위 변경). 자기 하위로는 못 옮긴다. 상위가 바뀌고 옮긴 노드가 열려 있으면 새 상위 체인을 다시 연다
- **하위로 넣기 (`moveInto`)**: target의 마지막 하위로 옮긴다. 자기 자신·자기 하위 안으로는 못 옮긴다. 상위가 바뀌고 옮긴 노드가 열려 있으면 새 상위 체인을 다시 연다. 웹에서는 노드 우클릭 "상위 노드 바꾸기…"와 타임라인 아웃라이너 행 끌기(같은 레벨·하위 이동, `Tab`·`Alt+화살표`)에서 쓴다
- **새 상위로 묶기 (`wrapInParent`)**: 대상 노드 자리(같은 상위, 바로 앞)에 새 노드를 만들고 대상을 그 아래 첫 번째로 옮긴다. 새 노드는 대상의 기간을 물려받는다
- **활동 기록** (kind = `system`): 상태 변경 `상태를 {이전} → {다음}(으)로 바꿨습니다`, 담당자 변경 `담당자를 {이름}님으로 바꿨습니다`, 첨부 `파일 첨부: {이름}`, 첨부 떼기 `첨부 파일 삭제: {이름}`, 대화 첨부 빼기 `대화 첨부 파일을 노드에서 뺌: {이름}`, 삭제/되살리기 `노드를 삭제했습니다` / `노드를 되살렸습니다`

## 6. 스프린트

| 메서드 | 경로 | 요청 | 응답 | 규칙 |
|---|---|---|---|---|
| GET | `/projects/:pid/sprints` | | Sprint[] | |
| POST | `/projects/:pid/sprints` | `{ name, start, end }` | Sprint (201) | 이름 빈 값·start > end면 400 |
| PUT | `/sprints/:id` | `{ name, start, end }` | Sprint | 같은 검사 |
| DELETE | `/sprints/:id?nodes=keep\|next\|backlog` | | `{ removed, changed: Node[] }` | 이 스프린트에 속한 노드(시작일 기준): `keep` 그대로, `next` 다음 스프린트 시작일로 길이 유지하며 이동(하위는 따로 옮기지 않음), `backlog` 기간 비움 |

## 7. Todo (내 것만)

| 메서드 | 경로 | 요청 | 응답 | 규칙 |
|---|---|---|---|---|
| GET | `/todos` | | Todo[] | ownerId = 나 |
| POST | `/todos` | `{ title, date, end?, nodeIds? }` | `{ todo, duplicated }` (새로 만들면 201, 합치면 200) | 제목은 앞뒤 공백 제거. 제목 속 `#NX-12`도 연결 노드로 넣는다. end ≤ date면 하루짜리(end = null). 같은 날 같은 제목의 내 미완료 Todo가 있으면 새로 만들지 않고 연결 노드만 합친다(duplicated = true) |
| PATCH | `/todos/:id` | `{ title?, done?, date?, end?, nodeIds?, memo?, checklist? }` | Todo | **date만 오고 end가 없으면 길이를 유지하며 옮긴다** (`moveTodo`). end ≤ date면 end = null. nodeIds 중복 제거. checklist는 통째로 교체하고 text가 빈 항목은 뺀다 |
| DELETE | `/todos/:id` | | 204 | 프론트의 [되돌리기]는 같은 내용으로 다시 POST한다 |
| POST | `/todos/overdue-to-today` | | Todo[] (옮긴 것) | 오늘 이전에 끝나고 미완료인 내 Todo를 오늘로. 기간 Todo는 길이 유지 |

- 기간 Todo의 끝 = `end ?? date`. 밀린 Todo = 미완료이고 끝 < 오늘

## 8. 채팅

| 메서드 | 경로 | 요청 | 응답 | 규칙 |
|---|---|---|---|---|
| GET | `/channels` | | Channel[] | 내가 멤버인 방 전부. **숨긴 방도 `hidden: true`로 함께** 보낸다(목록 맨 아래 "숨긴 대화"에서 다시 보이게 하려고) |
| GET | `/channels/:cid/messages` | | Message[] (오래된 순) | 가짜 API는 전부. 실제 서버는 페이지 나누기 필요 (아래 미정) |
| POST | `/channels/:cid/messages` | `{ text, replyTo?, alsoTo?, files? }` | Message (201) | `files` = 먼저 `POST /files`로 올린 FileRef[]. 글과 파일이 둘 다 없으면 400. 종료된 스레드면 409. `alsoTo`(채널 ID)가 있고 스레드에서 보낸 것이면 그 채널에도 같은 글을 `fromThreadNodeId`를 붙여 하나 더 남긴다 |
| POST | `/channels/:cid/read` | | Channel | 내 unread = 0 |
| POST | `/channels/:cid/closed` | `{ closed }` | Channel | 스레드만(아니면 400). 수동 종료/다시 열기. 시스템 메시지 `스레드가 종료되었습니다` / `스레드가 다시 열렸습니다` |
| POST | `/channels` | `{ type: dm\|group\|channel, name?, members[], projectId? }` | Channel (201, dm이 이미 있으면 200) | 나를 멤버에 넣는다. dm은 같은 상대 방이 있으면 그 방을 돌려주고 숨김을 푼다. group·channel은 이름 필수. projectId는 channel일 때만 |
| PATCH | `/channels/:cid` | `{ name?, muted?, hidden? }` | Channel | name 빈 값이면 바꾸지 않음. muted·hidden은 사용자별 값 |
| PUT | `/channels/:cid/members` | `{ members[] }` | Channel | self·dm은 400. 들어온/나간 사람을 시스템 메시지로 남긴다. 나를 빼면 내 목록에서 사라진다(나가기) |
| POST | `/threads/:nodeId` | | Channel | 노드 스레드 찾기, 없으면 만든다(ID `th-{노드ID}`, 멤버 = 프로젝트 멤버, closed = 노드 완료 여부). **스레드는 이 요청으로만 생긴다** (언급·열기만으로는 만들지 않는다) |
| POST | `/messages/:mid/share` | `{ to }` | Message (201) | 다른 방에 공유. **원글은 그대로** 두고 `to` 방에 새 메시지를 만든다: 보낸 사람 = 나, text·files = 원글, replyTo = null, `sharedFrom` = 원글의 { channelId, messageId, userId, at }(공유한 것을 다시 공유하면 처음 원글). 누구 메시지든(시스템 제외) 원래 방과 공유할 방 모두 내가 속해야 한다(아니면 403/400). 종료된 스레드로는 409. 원래 방에는 아무것도 남기지 않는다 |
| PUT | `/messages/:mid/links` | `{ nodeIds[] }` | string[] (연결된 노드 ID) | 메시지를 기존 노드에 연결 (통째로 교체, 빈 배열 = 모두 해제). 메시지 조회 응답에 `linkedNodeIds`로 붙고, 노드 활동 "연결된 대화"에 `how: '연결'`로 나온다 (#언급이 없어도) |
| DELETE | `/messages/:mid` | | 204 | 내 메시지만(아니면 403) |
| GET | `/search/messages?q=` | | Message[] (최신 20개, 최신순) | 내가 속한 방에서 text에 q가 들어간 메시지 (대소문자 무시). 실제 서버는 PostgreSQL 전문 검색 예정 |

- 메시지 text는 마크다운. `#NX-104`는 노드, `@이름`은 멘션 (프론트가 그린다). 서버는 멘션·노드 언급을 뽑아 알림·노드 활동에 쓴다
- 노드를 처음 언급한 메시지 아래 "NX-104 스레드" 링크는 프론트가 계산한다 (서버 필드 없음)
- 파일은 먼저 `POST /files`로 올리고, 받은 FileRef를 메시지 `files`에 담아 보낸다 (아래 8-1). 대화 목록 미리보기에서 글 없이 파일만 보낸 메시지는 프론트가 `[이미지] 화면.png 외 1개`처럼 만든다
- 메시지 검색은 text만 본다 (파일 이름은 찾지 않는다)

## 8-1. 파일 · 노드 첨부 (`mocks/files.ts`)

| 메서드 | 경로 | 요청 | 응답 | 규칙 |
|---|---|---|---|---|
| POST | `/files` | multipart `file` 하나 | FileRef (201) | 100MB 넘으면 413 (Spring multipart·앞단 프록시 제한도 100MB로), 빈 파일은 400. `url` = `/api/files/:id`. PNG·JPG·GIF 이미지만 `thumbUrl`(`/api/files/:id/thumbnail`, 긴 변 320px PNG). **WebP는 JDK가 읽지 못해 썸네일 없이 올라간다** (읽기 플러그인을 넣으면 된다). SVG는 썸네일 없음(스크립트 위험). PPT·PDF 등은 썸네일 없이 확장자 아이콘. 썸네일을 못 만들어도 올리기는 성공한다 |
| GET | `/files/:id` | | 파일 내용 | **올린 사람, 또는 이 파일이 붙은 방의 멤버·붙은 노드의 스페이스 멤버만** (아니면 403, 지운 메시지·삭제된 노드에 붙은 것은 제외). `?download`면 `Content-Disposition: attachment`. 이미지(PNG·JPG·GIF·WebP)만 인라인이고 나머지(HTML·SVG 포함)는 항상 attachment. `X-Content-Type-Options: nosniff` |
| GET | `/files/:id/thumbnail` | | PNG | 같은 권한. 썸네일이 없으면 404 |
| GET | `/nodes/:id/files` | | NodeFile[] | 직접 올린 것(최신순) + 이 노드를 `#번호`로 언급했거나 연결한 메시지, 그 노드 스레드 메시지의 파일(`source: 'chat'`, 최신순) |
| POST | `/nodes/:id/files` | `{ fileIds }` | NodeFile[] (201) | 먼저 `POST /files`로 올린 **내 파일**을 노드에 붙인다 (남의 파일은 400, 없는 파일은 400, 이미 붙은 파일은 건너뜀). 스페이스 멤버만(403), 보관된 스페이스는 400. 활동에 "파일 첨부: 이름". 응답은 요청한 파일의 노드 첨부 줄 |
| DELETE | `/nodes/:id/files/:fid?messageId=` | | 204 | 올린 사람 또는 스페이스 관리자·전역 관리자만(아니면 403). 직접 올린 파일은 뗀다. `messageId`가 있으면 대화에서 온 파일을 이 노드 목록에서만 뺀다(메시지에는 남는다, 노드-메시지-파일 숨김 기록). 그 노드 목록에 없는 파일은 404, 이미 뺀 것은 204 |
| GET | `/projects/:pid/file-counts` | | `{ [nodeId]: 수 }` | 캔버스·목록의 클립 표시. 0개인 노드는 빠진다 |

- 마크다운 본문에는 이미지를 보여 주지 않는다. 원문 `<img>`는 글자로 바뀌고, `![](주소)` 문법도 걸러 낸다(외부 주소 이미지로 읽은 시각·IP를 몰래 모으는 것을 막는다). 이미지는 첨부로만
- 프론트는 진행률을 받으려고 XHR로 올린다. 올리는 중 취소하면 요청을 끊는다(서버는 받다 만 파일을 버려야 한다)
- 캔버스 클립 표시 수는 노드 첨부 목록(`GET /nodes/:id/files`)의 개수와 같아야 한다 (직접 + 대화에서, 뺀 것 제외)
- 가짜 API는 파일을 메모리에만 둔다. 시드 데이터의 첨부(`context-menu-v2.png` 등)는 내용이 없어 `url`이 없다

## 9. 알림

| 메서드 | 경로 | 요청 | 응답 | 규칙 |
|---|---|---|---|---|
| GET | `/notifications` | | Notification[] | 내 알림 (최신순) |
| POST | `/notifications/:id/read` | | Notification[] | `:id`가 `all`이면 모두 읽음. 응답은 전체 목록 |

### 9-1. 알림 API (서버가 실제로 제공하는 모양)

경로는 `/api/notifications`, `/api/notifications/{id|all}/read`다. 응답은 최신순 최대 100건이고, 직접 만드는 API는 없다.

`NotificationResponse` = `{ id, type(MENTION|THREAD|NODE|ASSIGN|DUE), text, at, read, target: { kind(ROOM|THREAD|NODE), id } }`. `target.id`는 ROOM = 방 ID, THREAD = 스레드가 달린 노드 ID, NODE = 노드 ID다. 남의 알림을 읽음으로 하면 403, 없으면 404.

서버가 알림을 만드는 때 (받는 사람의 알림 설정으로 알림함에 넣을지 정한다. 보낸 사람 자신에게는 만들지 않는다):

| 일 | 알림 |
|---|---|
| 메시지에서 멘션(`@[이름](ID)`) | 멘션된 방 멤버에게 MENTION |
| 스레드에 새 글 | 그 스레드에 쓴 적 있는 멤버(알림을 끈 사람·멘션 받은 사람 제외)에게 THREAD |
| 노드 담당자 지정 | 새 담당자에게 ASSIGN |
| 노드 스테이지 변경 | 바뀐 노드의 담당자 + **그 스페이스를 즐겨찾기한(구독한) 멤버**에게 NODE. 한 요청에서 여러 노드가 바뀌면(다시 열린 상위 포함) 사람마다 알림 하나로 묶는다 ("'제목' 외 2개 노드의 상태를 바꿨어요"). 설정의 "노드 상태 변경"을 끄면 알림함에도 넣지 않는다 |

마감 임박(DUE)·메일은 예약 작업 모듈이 생긴 뒤에 붙인다. 새 알림은 STOMP `notification.created`로도 온다 (4-5).

## 10. 실시간 (구현 완료 — 4-5 참고)

웹소켓(STOMP) 실시간 연동은 4-5 명세대로 서버(`was/websocket`)와 웹(`app/useRealtime.ts`, `domain/realtime.ts`) 양쪽에 구현되었다. 쓰기는 REST로 하고, 웹소켓은 **알려 주기만** 한다(노드 접속 표시 `SEND /app/spaces/{spaceId}/presence` 제외).

- 구현된 이벤트(`4-5` 표): `message.created`, `message.deleted`, `message.linked`, `channel.updated`, `channel.removed`, `node.changed`, `node.presence`, `notification.created`
- 같은 대화방 알림은 클라이언트에서 카드 하나로 묶는다 ("이서연 외 2건"). 누르면 작은 창, 채팅 화면이면 그 방으로 이동한다
- 내 탭에서 보낸 쓰기는 REST 응답으로 이미 반영되므로, 같은 이벤트가 와도 두 번 붙지 않게 ID로 거른다

## 11. 결정 완료 · 남은 API 작업

### 결정·구현 완료
- [x] 인증 방식: 서버 세션 쿠키(`!local` Redis 세션) + 비밀번호(bcrypt)·외부 계정(OAuth2/OIDC, Keycloak). 처음 실행 설정 코드(`/api/auth/setup`). CSRF는 쓰지 않는다 (3-1)
- [x] 메시지 목록 페이지 나누기: 커서 기반 `?before={messageId}&size=50`(최대 100) `Slice` 응답 (4-4)
- [x] 노드 목록 규모: 당분간 스페이스 전체 노드를 한 번에 응답, 느려지면 단계적 전환 (`domain-model.md` 9장)
- [x] 사용자별 상태 분리: 즐겨찾기(`SpacePreference`), `muted`·`hidden`·`unread`·`lastReadAt`·`participated`(`ChannelMember`)
- [x] 알림 조건: 멘션(`MENTION`), 스레드 답글(`THREAD`), 담당 지정(`ASSIGN`), 노드 상태 변경(`NODE`, 담당자 + 즐겨찾기 멤버, 요청 단위 묶기) 구현 (9-1)
- [x] 노드 소프트 삭제·되살리기: `DELETE /api/nodes/:id`, `POST /api/nodes/:id/restore`, `GET /api/spaces/:sid/nodes/deleted` (4-2)
- [x] 권한: `SpaceRole`(`MANAGER`/`MEMBER`), 전역 `ADMIN`/`SYSTEM_ADMIN`, 전체 공개 스페이스(`openToAll`) (4-1)
- [x] 파일 업로드·저장·썸네일·권한: Garage(S3 호환), 100MB 제한, `ImageIoThumbnailMaker`(320px PNG), `FileAccessQueryRepository` 기반 내려받기 권한 검사 (8-1)

### 남은 API·서버 작업
- [ ] 알림 설정 서버 저장: `GET/PUT /api/me/notification-preferences` (도메인·테이블은 있음, API 및 웹 연동 필요)
- [ ] 예약 작업 모듈(`batch/`): 마감 임박 알림(`DUE`), 중요 알림 메일(SMTP), 삭제 후 30일 경과 노드 영구 삭제, 미연결 고아 파일 정리
- [ ] 사용자 설정의 로그인 수단 관리: `GET/DELETE /api/me/identities`, `PUT /api/me/password` (외부 계정 연결·해제, 비밀번호 설정·변경) 및 비밀번호 재설정 API
- [ ] 노드 표시 키로 열기: `/nodes/NX-104`(예전 키 포함)를 내부 ID로 찾아 여는 API/경로
- [ ] 메시지 검색 고도화: 운영 PostgreSQL 전환 시 전문 검색(FTS) 적용 및 바뀐 노드 키 검색 보완
- [ ] 추가 개발건 (`nexus-canvas-server/README.md`): 스페이스-캔버스 1:N 분리(캔버스 즐겨찾기), 노드 태그 및 검색, 노드 복제
