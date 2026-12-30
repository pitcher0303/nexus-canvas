# 웹 ↔ 서버 API 대조표

웹이 지금 부르는 API(`src/domain/api.ts` 외 `send(...)`·`api(...)` 호출 전부)와 서버 컨트롤러(`was/.../web/**`)의 실제 매핑을 코드에서 직접 대조했다. 웹 코드는 바꾸지 않았다. 서버를 붙이면서 하나씩 지우는 문서다.

기준: 서버는 컨트롤러·DTO 코드, 웹은 호출하는 소스(`mocks/`·테스트 제외). `backend-api.md`와 다른 곳은 코드를 따랐다.
표시: ✅ 경로·모양이 같다 / ⚠️ 이름 또는 모양이 다르다 / ❌ 서버에 없다.

## 0. 먼저 알아 둘 것

1. **노드 ID가 다르다 (가장 큰 일).** 웹은 `NX-104`를 노드 `id`로 쓴다 (주소, 멘션 `#NX-104`, 스레드 `th-NX-104`, Todo `nodeIds`, 활동 `nodeId`). 서버의 `NodeResponse.id`는 내부 ID(UUID 같은 아무 문자열)이고 `NX-104`는 `key` 필드다. `/nodes/{id}`, `/threads/{nodeId}`, `Focus.nodeIds`, `linkedNodeIds`, 메시지 본문 `#[NX-104](id)` 모두 내부 ID를 쓴다. 웹의 `mention.ts`·`renderMarkdown.ts`·`nodeIdsInText`, 노드 찾기(`projectOfNodeId` 등)가 같이 바뀐다 (`domain-model.md` 9장 14번).
2. **서버에 없는 API가 있다:** `GET /users`, `PATCH /me`(태그), 알림 전부 (알림은 도메인·저장소만 있고 서비스·컨트롤러가 없다). 이 화면들은 서버 쪽 작업이 먼저다. (파일 API는 서버에 있다. 처음 대조 때 조사 시점의 코드가 오래되어 없다고 잘못 적었고, 전체 매핑을 다시 뽑아 바로잡았다.)
3. **웹에 STOMP 클라이언트가 없다.** `package.json`에 관련 라이브러리가 없고, `/ws/nexus` 연결·`/user/queue/events` 구독·presence 보내기 모두 새로 만든다.
4. **개발 서버 프록시가 없다.** `vite.config.ts`에 `/api`·`/ws` 프록시가 없어서 `VITE_MOCK=off`로 켜도 5173으로 간 요청이 서버로 가지 않는다. 세션 쿠키 로그인도 같은 출처여야 편하다.

## 1. 공통 (`domain/api.ts`)

| 항목 | 웹 | 서버 | 바꿀 것 |
|---|---|---|---|
| 오류 메시지 | `ApiError`가 `GET /x → 404` 같은 고정 문장을 만든다. 본문을 읽지 않는다 | `{ "message": "사람이 읽을 문장" }` | 본문의 `message`를 읽어 `ApiError`에 담는다. 토스트가 이 문장을 보여 준다 |
| 204·빈 본문 | `send()`가 PUT·POST에서도 `res.json()`을 부른다 | 로그아웃 204, 채널에서 나 빼기(`PUT /channels/:id/members`) 204 | 본문이 없으면 `undefined`를 돌려준다 |
| 401 | `api.ts`에 처리가 없다 | 세션이 없으면 401 | 로그인 화면으로 보낸다 |
| 시각 | `IsoDateTime`(`+09:00`) 가정 | `Instant` 직렬화(보통 `Z`) | 파싱은 되겠지만 표시 시간대를 확인한다 |

## 2. 어디서나 바뀌는 이름·값

| 웹(지금) | 서버 | 비고 |
|---|---|---|
| `projectId` / `Project` / `/projects` | `spaceId` / `Space` / `/spaces` | |
| `statusId` / `statuses` / `Status` | `stageId` / `stages` / `Stage` | |
| `Node.order`(숫자) | `rank`(문자열) | 형제 정렬은 사전순. `nodeRules.ts`의 정렬·order 다시 매기기를 바꾼다 |
| `Node.id` = `NX-104` | `id`(내부) + `key`(`NX-104`) + `number` | 0번 참고. 서버는 `deleted`도 준다 |
| `Project.members: userId[]` | `members: [{userId, role}]` (요청은 `memberIds`) | 역할 `MANAGER`/`MEMBER`, `archived` 추가 |
| `Channel.members`, `projectId` | `memberIds`, `spaceId` | 요청도 같다 |
| `Todo` / `/todos` / `{todo, duplicated}` | `Focus` / `/focuses` / `{focus, duplicated}` | |
| 소문자 값 `high`/`mid`/`low`, `dm`/`group`… | 대문자 `HIGH`/`MID`/`LOW`, `DM`/`GROUP`… | 활동 `type`·`how`, 파일 `source`도 enum 이름일 가능성이 높다. 변환 한 곳에서 한다 |
| 시스템 작성자 `userId: 'system'` | `userId: null` (활동은 `actorId`) | |
| Activity `userId`, `kind`, `how: 언급·스레드·연결` | `actorId`, `type`(`SYSTEM`/`COMMENT`/`CHAT`), `how: MENTION·THREAD·LINK` | |
| `FileRef {id,name,size,mime,url?,thumbUrl?}` | `{id,name,size,mime,url,thumbUrl}` (`thumbUrl`은 `/api/files/:id/thumbnail`, 썸네일이 있을 때만) | 같다. 변환 없음 |

## 3. 로그인·사용자

| 웹 호출 | 서버 | 판정 | 할 일 |
|---|---|---|---|
| `POST /auth/login` | `POST /api/auth/login` | ✅ | 실패 메시지가 이유마다 다르다. 0절의 오류 본문을 읽어야 보인다 |
| `GET /me` | `GET /api/me` | ✅ | |
| `PATCH /me` `{tags}` (ProfileDialog) | 없음 (`UserController`는 GET만) | ❌ | 서버 작업 |
| `GET /users` | 없음 | ❌ | **서버 작업. 멘션·담당자·초대 등 거의 모든 화면이 쓴다** |
| 웹에 호출 없음 | `POST /api/auth/logout` (204) | 웹 없음 | 로그아웃 버튼 |
| 웹에 호출 없음 | `register`, `providers`, `oauth2/{id}`, `pending`, `pending/create`, `pending/link` | 웹 없음 | 가입·외부 로그인·계정 연결 화면은 없다. 처음엔 로그인만으로 시작하고 나머지는 나중에 정한다 |

## 4. 스페이스 (웹 `domain/projects.ts`, `ColumnManagerDialog`)

| 웹 호출 | 서버 | 판정 | 할 일 |
|---|---|---|---|
| `GET /projects` | `GET /api/spaces` | ⚠️ | 경로·응답 모양(2절). 보관된 스페이스도 온다 |
| `POST /projects` `{name,key,desc,members}` | `POST /api/spaces` `{key,name,desc,memberIds}` | ⚠️ | `members`→`memberIds` |
| `PATCH /projects/:id` | `PATCH /api/spaces/:id` | ⚠️ | 경로만. `key`는 관리자만 |
| `PUT /projects/:id/members` `{members}` | `PUT /api/spaces/:id/members` `{memberIds}` | ⚠️ | 필드 이름. 빈 배열·마지막 관리자 제거는 400 |
| `PUT /projects/:id/statuses` (스테이지 전체 교체, 응답 `{project, moved}`) | `POST·PATCH·DELETE /api/spaces/:id/stages[/:stageId]` | ⚠️ 구조 | 다이얼로그가 목록을 통째로 보낸다. 바뀐 만큼을 추가·수정·삭제·`position` 호출로 쪼개거나, 서버에 통째 교체를 두는 것 중 정한다. `moved` 응답이 없어 옮겨진 노드는 `node.changed` 또는 노드 다시 읽기로 받는다 |
| 없음 | `PATCH /api/spaces/:id/members/:userId`, `PUT·DELETE /archive` | 웹 없음 | 역할 변경·보관 화면은 없다 |

## 5. 노드 · 스프린트 · 첨부 (웹 `useNodeActions`, `NodeActivity`, `NodeFiles`, `useSprintActions`)

| 웹 호출 | 서버 | 판정 | 할 일 |
|---|---|---|---|
| `GET /projects/:pid/nodes` | `GET /api/spaces/:sid/nodes` | ⚠️ | 경로, 노드 모양(2절) |
| `POST /nodes` `{projectId,…,near:{id,after}}` | `POST /api/spaces/:sid/nodes` `{…,nearId,nearAfter}` | ⚠️ | 스페이스를 경로로, `near`를 `nearId`·`nearAfter`로. 응답 `{created,updated,reopened}`는 같다 |
| `PATCH /nodes/:id` `{statusId…}` → `Node[]` | 같은 경로, `{stageId…}` → `NodeChangesResponse` | ⚠️ | 웹이 `send<Node[]>`로 받는다. `updated`를 캐시에 합치도록 바꾼다 |
| `PUT /nodes/:id/period` → `Node[]` | 같은 경로 → `NodeChangesResponse` | ⚠️ | 위와 같다 |
| `POST /nodes/:id/move` `{targetId,after}` | 같음 → `NodeChangesResponse` | ✅ | 웹이 `r.updated`를 쓰므로 맞는다. ID만 내부 ID로 |
| `POST /nodes/:id/wrap` `{title,assigneeId,desc}` | `{title,assigneeId}` | ⚠️ | 웹이 보내는 `desc`는 서버 요청에 없다. 무시되는지 확인한다 |
| `GET /nodes/:id/activity` | `GET /api/nodes/:id/activities` | ⚠️ | 경로, 필드(2절) |
| `POST /nodes/:id/comments` | 같음 (201) | ⚠️ | 응답 필드(2절) |
| `GET /nodes/:id/files` | 같음 | ✅ | 노드 ID만 내부 ID로 |
| `POST /nodes/:id/files` `{fileIds}` | 같음 (201, `NodeFileResponse[]`) | ✅ | |
| `DELETE /nodes/:id/files/:fid?messageId=` | 같음 (204) | ✅ | |
| `GET /projects/:pid/file-counts` → `{ id: n }` | `GET /api/spaces/:sid/file-counts` → `[{nodeId,count}]` | ⚠️ | 경로, 응답 모양 |
| `GET /projects/:pid/sprints`, `POST …` | `GET·POST /api/spaces/:sid/sprints` | ⚠️ | 경로. 본문에서 `projectId`를 뺀다 |
| `PUT /sprints/:id`, `DELETE /sprints/:id?nodes=` | 같음 | ✅ | 삭제 응답 `{removed, changed}`도 같다 |
| 없음 | `DELETE /nodes/:id`, `POST …/restore`, `GET …/nodes/deleted`, `GET /nodes/:id` | 웹 없음 | 웹에 삭제 메뉴가 없다 |

## 6. 포커스 (웹 `useTodoActions`)

| 웹 호출 | 서버 | 판정 | 할 일 |
|---|---|---|---|
| `GET /todos` | `GET /api/focuses` | ⚠️ | 경로 |
| `POST /todos` → `{todo, duplicated}` | `POST /api/focuses` → `{focus, duplicated}` | ⚠️ | 경로, 응답 키. 제목 속 `#NX-12`는 서버가 `#[NX-12](id)` 형식을 읽는다 |
| `PATCH /todos/:id` | `PATCH /api/focuses/:id` | ⚠️ | 경로. `nodeIds`는 내부 ID |
| `DELETE /todos/:id` | `DELETE /api/focuses/:id` | ⚠️ | 경로 |
| `POST /todos/overdue-to-today` | `POST /api/focuses/overdue-to-today` | ⚠️ | 경로 |

## 7. 채팅 (웹 `domain/chat.ts`, `ThreadPanel`, `RecentChatCard`)

| 웹 호출 | 서버 | 판정 | 할 일 |
|---|---|---|---|
| `GET /channels` | `GET /api/channels` | ⚠️ | 필드(2절). 서버는 삭제된 노드의 스레드를 뺀다 |
| `POST /channels` `{type,name,members,projectId}` → `Channel` | `{type,name,memberIds,spaceId}` → `{channel, created}` | ⚠️ | 필드, 응답 껍질, 대문자 type. 서버에는 `SELF`도 있다 |
| `PATCH /channels/:id` | 같음 | ✅ | 응답 필드만 |
| `PUT /channels/:id/members` `{members}` | `{memberIds}` | ⚠️ | 필드 이름. **나를 뺀 목록이면 204**라서 웹의 `send<Channel>`이 깨진다 |
| `POST /channels/:id/read`, `/closed` | 같음 | ✅ | 응답 필드만 |
| `POST /threads/:nodeId` → `Channel` | 같음 → `{channel, created}` | ⚠️ | `nodeId`는 내부 ID. 웹이 방 ID를 `th-{노드}`로 가정하는 곳이 있으면 `Channel.nodeId`로 찾도록 바꾼다 |
| `GET /channels/:id/messages` → `Message[]` 전부 | `?before=&size=` → `{messages, hasNext}` | ⚠️ 구조 | `useMessages`, `ThreadPanel`(가족 스레드 여러 개), `RecentChatCard`가 전부 배열을 가정한다. 쪽 나누기와 위로 스크롤 더 읽기가 필요하다 |
| `POST /channels/:id/messages` `{text,replyTo,alsoTo,files: FileRef[]}` | `{text,replyTo,alsoTo,fileIds}` | ⚠️ | `files`→`fileIds`(문자열). 보낸 사람 빼고 STOMP로도 온다. 내 것은 메시지 ID로 거른다 |
| `DELETE /messages/:id` | 같음 | ✅ | 삭제 메시지는 `deleted`, `text`·`files` 비어 있음 |
| `POST /messages/:id/share` `{to}` | 같음 | ✅ | |
| `PUT /messages/:id/links` `{nodeIds}` | 같음 | ✅ | `nodeIds`는 내부 ID |
| `GET /search/messages?q=` | 같음 (`limit`) | ✅ 경로 / ⚠️ 동작 | `ThreadPanel`이 `#NX-104`로 검색해 노드 언급 메시지를 찾는다. 서버 본문은 `#[NX-104](id)`로 저장되어 이 검색은 못 찾을 가능성이 높다 (확인 필요) |

## 8. 파일 · 알림

| 웹 호출 | 서버 | 판정 | 할 일 |
|---|---|---|---|
| `POST /files` (XHR multipart `file`, `features/files/upload.ts`) | `POST /api/files` (201, `FileRef`) | ✅ | 경로 앞의 `/api`는 `upload.ts`가 이미 붙인다 |
| 이미지 `url`·`thumbUrl` | `GET /api/files/:id`, `/:id/thumbnail`, `?download` | ✅ | 서버가 `url`·`thumbUrl`을 채워 준다 |
| `GET /notifications` | 없음 | ❌ | 서버 작업 (마지막 단계) |
| `POST /notifications/:id/read` | 없음 | ❌ | 같다 |

## 9. 실시간 (STOMP)

웹에 없다. 서버는 연결 `/ws/nexus`, 구독 `/user/queue/events` 하나, 이벤트 `message.created`·`message.deleted`·`message.linked`·`channel.updated`·`channel.removed`·`node.changed`·`node.presence`를 보낸다. 웹은 이 이벤트를 `qk` 캐시에 합치는 한 곳(`domain/realtime.ts` 같은)과 STOMP 라이브러리가 필요하다. presence 보내기(`SEND /app/spaces/{id}/presence`, 10초 하트비트)와 표시는 웹 TODO로 `backend-api.md`에 이미 적혀 있다.

## 10. 붙이는 순서에 주는 영향

- 서버가 `GET /users`를 주기 전에는 어떤 화면도 사용자 이름을 못 그린다. 서버에서 `GET /api/users`를 가장 먼저 추가한다. `PATCH /me`는 프로필 태그 때문에 곧이어 필요하다.
- 노드 ID 방식(0번)은 스페이스 다음 화면(캔버스·포커스·채팅)에 모두 걸린다. 한 번에 정하고 `domain/` 한 곳에서 `key`↔내부 ID를 바꾸는 것이 낫다.
- 스페이스 → 캔버스 → 포커스는 서버가 이미 있어 이름·모양 변환만 하면 된다. 채팅은 쪽 나누기와 STOMP까지 같이 들어간다. 파일은 서버가 있어 노드 ID 변환만 하면 되고, 알림은 서버가 먼저다.
- MSW와 섞어 쓰려면 `mocks/handlers.ts`에서 서버가 대신하는 핸들러를 빼는 방식이 필요하다. `main.tsx`의 `worker.start()`에는 지금 옵션이 없다 (처리 안 된 요청은 경고만 나고 실제로 나간다).

## 11. 확인하지 못한 것

- 서버 enum 값의 대소문자(`NodeFileResponse.source`, 활동 `how`, 사용자 `role`)는 DTO가 `name()`을 쓰는 것까지만 봤다. 실제 JSON은 개발자가 호출해 확인한다.
- `wrap`에 웹이 보내는 `desc`를 서버가 무시하는지 400을 내는지.
- 웹이 방 ID를 `th-{노드}`로 가정하는 코드가 몇 군데인지 (채팅 화면 전체를 읽지 않았다).
- 웹 `api.ts` 밖에서 401을 처리하는 곳이 있는지 (호출 목록에서는 보이지 않았다).
- 서버가 `Origin` 검사 때문에 `5173`에서 직접 `ws://`로 붙는 것을 허용하는지 (`nexus.websocket.allowed-origin-patterns` 기본 `http://localhost:*`라 될 가능성이 높다).

