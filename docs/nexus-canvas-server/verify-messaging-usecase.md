# 확인할 것 (messaging 유스케이스, 확인 후 이 파일은 지운다)

브랜치 `feature/messaging-usecase`. 컴파일까지만 확인했고 서버를 띄워서 확인한 것은 없다. API 모양은 `backend-api.md` 4-4(REST)·4-5(STOMP).

로그인은 `X-User-Id: u1|u2|u3`. 한글 본문은 curl 인자 말고 파일로 보낸다. `nexus.local.reset-db`가 `true`면 기동할 때마다 DB를 비운다.

## 1. 대화방 (`ChannelController`)

| # | 요청 | 기대 |
|---|---|---|
| 1 | u1 `POST /channels {type:"SELF"}` 두 번 | 첫 번째 201 `created:true`, 두 번째 200 `created:false` 같은 방 |
| 2 | u1 `POST /channels {type:"DM", memberIds:["u2"]}`, 이어서 u2가 `{memberIds:["u1"]}` | 201 / 200 (같은 방). `hidden`을 켜 둔 상태에서 다시 열면 `hidden:false` |
| 3 | `{type:"DM", memberIds:[]}` / `["u1"]`(나) / `["없는사람"]` | 모두 400 |
| 4 | `{type:"GROUP", name:"점심", memberIds:["u2","u3"]}` | 201, `memberIds` 3명. 이름이 없으면 400 |
| 5 | 스페이스를 만든 뒤 `{type:"CHANNEL", spaceId, name:"design", memberIds:["u2"]}` | 201 (u2가 그 스페이스 멤버일 때). 멤버가 아닌 u3를 넣으면 400, 스페이스 멤버가 아닌 사용자가 만들면 403 |
| 6 | `{type:"THREAD"}` / type 없음 | 400 |
| 7 | `GET /channels` (u2) | 내가 멤버인 방만. 스페이스를 만들 때 생기는 `{key}-general`도 보임 |
| 8 | `PATCH /channels/:id {name:"새 이름"}` / `{muted:true,hidden:true}` | GROUP·CHANNEL만 이름 변경(DM이면 400). muted·hidden은 **나만** 바뀜 (다른 멤버로 조회하면 그대로) |
| 9 | 멤버가 아닌 u3가 그 방을 `PATCH` | 403 |
| 10 | GROUP에 `PUT /channels/:id/members {memberIds:["u1","u2","u3"]}` / 한 명을 뺀 목록 | 시스템 메시지 "…님이 …님을 초대했습니다/내보냈습니다"가 남음. DM·SELF는 400. 스페이스 채널에 스페이스 멤버가 아닌 사람을 넣으면 400 |
| 11 | 나를 뺀 목록으로 `PUT .../members` | **204**, 이후 `GET /channels`에서 사라짐 |
| 12 | `POST /channels/:id/read` | `unread` 0 |

## 2. 메시지 (`MessageController`)

| # | 요청 | 기대 |
|---|---|---|
| 1 | u1 `POST /channels/:cid/messages {text:"안녕 @[이서연](u2)"}` | 201, `text`/`userId`/`readBy`. u2의 `GET /channels`에서 그 방 `unread`가 1, u1은 0 |
| 2 | 빈 글 / `text:"  "` 없는 파일 | 400 |
| 3 | 멤버가 아닌 u3가 쓰기·읽기 | 403 |
| 4 | `GET /channels/:cid/messages?size=2` 여러 번 + `before=<첫 메시지 id>` | `{messages(오래된 순), hasNext}`. `before`를 따라가면 겹치지 않고 끝에서 `hasNext:false`. 다른 방의 메시지 ID를 `before`로 주면 400 |
| 5 | `replyTo`에 같은 방 메시지 / 다른 방 메시지 | 201 / 400 |
| 6 | u1이 쓴 메시지를 u2가 `DELETE` / u1이 `DELETE` | 403 / 204. 목록에서 `deleted:true`, `text`·`files`가 비고, 그 메시지에 답장한 글은 `replyToDeleted:true` |
| 7 | `POST /messages/:mid/share {to:다른 방}` | 201. 보낸 사람 = 나, `sharedFrom`에 원글 정보. 공유한 것을 다시 공유하면 `sharedFrom`이 처음 원글. 내가 멤버가 아닌 방으로는 403, 시스템 메시지는 400 |
| 8 | `PUT /messages/:mid/links {nodeIds:[노드]}` / `[]` | 연결된 ID 배열. 메시지 조회에 `linkedNodeIds`. 노드의 `GET /nodes/:id/activities`에 `how:"LINK"`로 나옴. 없는 노드 400, 멤버가 아닌 스페이스의 노드 403 |
| 9 | 본문에 `#[NX-1](노드id)` 를 넣어 보내기 | 그 노드 활동에 `how:"MENTION"` |
| 10 | `GET /search/messages?q=안녕` | 내가 속한 방의 메시지만, 최신순. 대소문자 무시. `%`·`_` 문자가 글자로 검색됨 |
| 11 | `fileIds`에 없는 파일 / 남이 올린 파일 | 400 / 403 (업로드 API가 아직 없어서 파일이 있는 경우는 못 본다) |

## 3. 스레드

| # | 요청 | 기대 |
|---|---|---|
| 1 | 스페이스 멤버가 `POST /threads/:nodeId` 두 번 | 201 `created:true` / 200 같은 방. 멤버 = 스페이스 멤버 전체, `closed:false`, 이름 = 노드 제목 |
| 2 | 멤버가 아닌 사람 / 삭제된 노드 / 없는 노드 | 403 / 404 / 404 |
| 3 | 스레드에 메시지를 쓰고 내 `participated` 확인 (`channel_members.participated`) | 쓴 사람만 true |
| 4 | 노드 시작 전에는 스레드가 없다 | 노드를 만들거나 `#`로 언급해도 `channels`에 스레드가 생기지 않음 |
| 5 | `POST /channels/:tid/closed {closed:true}` 후 메시지 쓰기 | 시스템 메시지 "스레드가 종료되었습니다", 쓰기는 409. `closed:false`로 다시 열면 "다시 열렸습니다" |
| 6 | 스레드가 아닌 방에 `closed` | 400 |
| 7 | 스레드에서 `alsoTo:채널` 로 보내기 | 스레드에 하나, 채널에 `fromThreadNodeId`가 붙은 같은 글이 하나 더. 스레드가 아닌 방에서 `alsoTo`는 400 |
| 8 | 노드를 삭제한 뒤 그 스레드에 쓰기 / `GET /channels` | 409 / 목록에서 빠짐. 노드를 되살리면 다시 보임 |
| 9 | 스페이스를 보관한 뒤 그 스페이스 방에 쓰기 | 400 |

## 4. 실시간 (STOMP)

두 사용자(u1, u2)로 각각 연결해서 본다. 브라우저 콘솔이나 `wscat`·STOMP 클라이언트면 된다.

| # | 동작 | 기대 |
|---|---|---|
| 1 | `ws://localhost:8080/ws/nexus`로 연결, CONNECT 헤더에 `X-User-Id: u2`, `/user/queue/events` 구독 | 연결됨 (헤더 없이 / 없는 사용자 / 다른 목적지 구독은 ERROR로 거부) |
| 2 | u1이 REST로 메시지를 쓴다 | u2에게 `{type:"message.created", payload:{message, unread}}`. `unread`는 u2의 값. **u1(보낸 사람)에게도** 온다 |
| 3 | u1이 메시지를 지운다 | 방 멤버에게 `message.deleted` |
| 4 | 메시지 연결을 바꾼다 | `message.linked` |
| 5 | u1이 u2를 넣어 GROUP/DM을 만든다 | u2에게 `channel.updated` (새 방). 이름·멤버·종료 변경에도 옴 |
| 6 | **롤백되는 요청** (예: 닫힌 스레드에 쓰기 409, 빈 글 400) | 어떤 알림도 오지 않아야 한다 (커밋된 뒤에만 보냄) |
| 7 | 접속하지 않은 사용자에게 보낸 일 | 오류 없이 지나간다. 다시 접속한 뒤 `GET /channels`로 맞춤 |

## 5. 쿼리·동작 중 한 번도 실행하지 않은 것

- `ChatQueryRepositoryImpl.findChannel` / `findMessage`(이번에 더함), `findMessages`(커서), `searchMessages`.
- 안 읽은 수 원자 갱신(`incrementUnreadExcept`) 뒤에 같은 요청에서 `findMessage`로 읽는 경로. `clearAutomatically` 때문에 영속성 컨텍스트가 비워진 상태에서 읽어도 되는지(메시지가 flush된 뒤인지).
- 스레드 닫기·열기 시 `ChannelSystemMessageListener`가 BEFORE_COMMIT에서 남기는 시스템 메시지와, AFTER_COMMIT `channel.updated`가 같이 오는지.
- AFTER_COMMIT 리스너가 `REQUIRES_NEW` 읽기 트랜잭션에서 도는지 (`findMessage`가 방금 커밋한 메시지를 보는지).

## 6. 알아 둘 것

- **파일 첨부는 이번에 제외**: `fileIds`는 받아서 검증(있는지, 내가 올린 것인지)만 한다. 업로드·내려받기 API(File 유스케이스)가 없어서 파일이 붙은 메시지는 아직 만들 수 없다.
- **알림(Notification) 생성은 아직 없다**: 멘션·스레드 답글로 알림을 만드는 리스너는 Notification 유스케이스에서 만든다. `message.created`와 별개다.
- 실시간 메모리 브로커라 서버 한 대에서만 맞다. 운영 인증(세션 로그인)이 정해지면 CONNECT에서 핸드셰이크 `Principal`을 쓰는 경로(`fromSession`)가 실제로 도는지 확인해야 한다 (지금은 `local` 헤더 경로만 쓰인다).
- `SecurityConfiguration`의 **local 체인에만** `/ws/**`를 permitAll로 열었다 (브라우저가 핸드셰이크에 헤더를 못 붙여서). 운영 체인은 핸드셰이크도 로그인이 필요하다.
- 실시간 payload는 REST 응답과 같은 DTO(`MessagingDtos`)를 쓴다. 웹은 `types.ts`의 `Message.text`를 쓰므로 `text` 필드 이름을 맞췄다.
