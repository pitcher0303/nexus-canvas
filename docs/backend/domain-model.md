# Nexus Canvas 백엔드 도메인 모델 (DDD 초안)

프론트가 이미 쓰는 데이터(`frontend/webapp/src/domain/types.ts`), 규칙(`nodeRules.ts`, `todoRules.ts`), API(`docs/old/backend-api.md`)를 DDD 단위로 다시 나눈 것이다. 모듈·소스 구조는 마지막 장에 가이드만 둔다.

## 1. 원칙

- **API 모양은 그대로.** 응답은 지금 프론트 타입과 같아야 한다. 애그리거트 모양과 응답 모양이 다르면 애플리케이션 층에서 조립한다(예: `Channel.unread`).
- **애그리거트끼리는 ID로만 참조한다.** 다른 애그리거트를 필드로 들고 있지 않는다.
- **한 트랜잭션은 한 애그리거트가 원칙.** 예외는 노드 트리처럼 규칙이 여러 노드에 걸치는 곳이고, 아래에 따로 적는다.
- **저장하지 않고 계산하는 값**은 도메인에 필드로 두지 않는다: 진행률(`progressOf`), 노드의 스프린트(`sprintOf`), 안 읽은 수, `readBy`, 노드 활동 중 대화 항목.
- **규칙은 순수 함수에서 옮긴다.** `nodeRules.ts`·`todoRules.ts`의 함수가 Java 도메인 서비스·애그리거트 메서드의 기준이고, 같은 테스트 예시를 Java 테스트로 옮긴다.

## 2. 용어 (유비쿼터스 언어)

화면 이름과 코드 이름이 다른 것이 있다. 백엔드 코드는 API 경로와 프론트 타입을 따라 코드 이름을 쓴다.

| 화면 | 코드 | 뜻 |
|---|---|---|
| 스페이스 | Project | 노드·채널·스프린트를 묶는 단위. 키(`NX`)를 가진다 |
| 노드 | Node | 업무 단위(티켓). 트리 구조. ID `NX-104` |
| 대표 노드 | root Node | `parentId = null`인 노드 |
| 컬럼 | Status | 노드 보드 칸. 프로젝트마다 정한다. 완료 컬럼은 정확히 하나 |
| 노드 보드 | (화면) | 상태별로 본 노드. 별도 데이터 없음 |
| 타임라인 | Sprint + Node 기간 | 간트·스프린트 보드 |
| 포커스 | Todo | 내 할 일. 노드에 연결할 수 있다 |
| 대화방 | Channel | self·dm·group·channel·thread |
| 스레드 | Channel(type=thread) | 노드 하나당 하나. ID `th-NX-104` |
| 활동 | Activity | 노드의 시스템 기록·댓글 (+ 대화 언급은 조회 때 붙임) |
| 사용자 태그 | User.tags | 동명이인 구분용. 첫 태그가 대표 태그 |

## 3. 바운디드 컨텍스트

| 컨텍스트 | 애그리거트 | 하는 일 |
|---|---|---|
| **identity** (사용자) | User | 로그인, 내 정보, 사용자 태그 |
| **workspace** (스페이스) | Project, Sprint | 스페이스·멤버·컬럼(Status), 스프린트 |
| **work** (노드) | Node, NodeActivity, NodeAttachment | 노드 트리 규칙, 활동 기록, 노드 첨부 |
| **focus** (포커스) | Todo | 내 할 일, 체크리스트, 노드 연결 |
| **messaging** (채팅) | Channel, Message | 대화방·스레드·멤버별 읽음/숨김, 메시지·공유·노드 연결 |
| **file** (파일) | StoredFile | 업로드, 저장소(로컬 → MinIO), 썸네일 |
| **notification** (알림) | Notification | 알림 만들기·읽음. 다른 컨텍스트의 이벤트를 받아 만든다 |

`work`와 `workspace`는 노드가 컬럼(Status)과 프로젝트 키를 바로 써야 해서 가깝다. 처음에는 같은 모듈 안 다른 패키지로 두고, 경계는 ID 참조와 이벤트로만 넘는다.

### 컨텍스트 관계

```
identity ◀── 모두 (UserId만 참조)

workspace ──(ProjectMembersChanged)──▶ messaging   프로젝트 채널·스레드 멤버 맞추기
workspace ──(StatusesReplaced)───────▶ work        없어진 컬럼의 노드를 첫 컬럼으로
workspace ──(ProjectCreated)─────────▶ messaging   #key-general 채널 만들기
workspace ──(SprintRemoved)──────────▶ work        keep / next / backlog

work ──(NodeCompleted/NodeReopened)──▶ messaging   스레드 closed 맞추기
work ──(NodeAssigned, NodeStatusChanged)──▶ notification

messaging ──(MessagePosted: 멘션·#노드)──▶ notification, work(활동·첨부 조회용 색인)

file ◀── messaging, work (FileId만 참조)
```

- 화살표는 **도메인 이벤트**다. 처음에는 Spring `ApplicationEventPublisher` + `@TransactionalEventListener`로 같은 프로세스 안에서 보내면 된다. 나중에 실시간(웹소켓) 이벤트도 같은 이벤트에서 만든다(`node.changed`, `message.created` …).
- 같은 트랜잭션으로 묶어야 하는 것(예: 컬럼 교체 + 노드 이동은 응답에 `moved`가 들어가야 함)은 `BEFORE_COMMIT` 리스너 또는 애플리케이션 서비스에서 두 애그리거트를 같이 부른다. 응답에 결과가 필요한 것은 후자가 단순하다.

## 4. 애그리거트

표기: **AR** = 애그리거트 루트, **E** = 내부 엔티티, **VO** = 값 객체. "불변식"은 애그리거트가 스스로 지키는 규칙이다.

### 4.1 identity

**User (AR)**

| 필드 | 타입 | 비고 |
|---|---|---|
| id | UserId | |
| loginId | LoginId (VO) | 유일 |
| name | String | |
| role | Role (`ADMIN`/`USER`) | |
| color | AvatarColor (VO) | 아바타 색 |
| tags | UserTags (VO) | 순서 있는 목록. 첫 번째 = 대표 태그 |
| passwordHash | String | 인증 방식 미정 (SSO면 없어짐) |

- **UserTags 불변식**: 앞의 `#`·공백 제거, 빈 값·중복 제거, 최대 10개, 각 20자. 넘으면 예외(400). 생성자에서 정규화한다 (`PATCH /me`).
- `online`은 저장하지 않는다. 웹소켓 접속 상태(Presence)에서 조회 때 붙인다.

### 4.2 workspace

**Project (AR)**

| 필드 | 타입 | 비고 |
|---|---|---|
| id | ProjectId | |
| key | ProjectKey (VO) | 영문 대문자 2~5자, 유일, **바꿀 수 없다** (노드 ID에 들어가므로) |
| name, desc | String, Markdown | |
| members | Set&lt;ProjectMember&gt; (E) | userId, pinned(사용자별 즐겨찾기) |
| statuses | List&lt;Status&gt; (E) | 순서 = 컬럼 순서 |

- **불변식**
  - 멤버는 한 명 이상 (`PUT /members` 빈 배열 400).
  - 컬럼: 한 개 이상, 이름 빈 값 없음, `done` 컬럼은 정확히 하나, color는 정해진 10가지 중 하나(밖이면 버림).
  - 만들 때 기본 컬럼 `todo 할 일` / `doing 진행 중` / `done 완료`, 만든 사람을 멤버로.
- **메서드**: `create`, `rename/describe`, `replaceMembers`, `replaceStatuses → removedStatusIds`, `pin(userId, bool)`, `firstStatus()`, `reopenStatus()`(첫 번째 다음의 미완료, 없으면 첫 컬럼 = `reopenStatusId`), `isDoneStatus(statusId)`.
- pinned를 ProjectMember에 두는 이유: 사용자별 값이고 멤버가 아니면 즐겨찾기할 일도 없다. 즐겨찾기 때문에 Project 전체에 잠금이 걸리는 것이 싫으면 `ProjectPreference(userId, projectId, pinned)`로 따로 뺀다.

**Sprint (AR)**: id, projectId, name, period(DateRange VO: start ≤ end). 이름 빈 값·start > end는 400.

- 스프린트 삭제의 노드 처리(`keep`/`next`/`backlog`)는 Sprint가 아니라 work 쪽 도메인 서비스가 한다(노드를 바꾸므로). `next` = 다음 스프린트 시작일로 길이 유지, 하위는 따로 옮기지 않음.

### 4.3 work

**Node (AR)**

| 필드 | 타입 | 비고 |
|---|---|---|
| id | NodeKey (VO) | `NX-104` = ProjectKey + 번호. 문자열 그대로 PK로 써도 된다 |
| projectId | ProjectId | |
| parentId | NodeKey? | null = 대표 노드 |
| order | int | 같은 상위 안 형제 순서 (0부터) |
| title, desc | String, Markdown | |
| statusId | StatusId | Project의 Status를 ID로 참조 |
| assigneeId | UserId | |
| priority | Priority (`HIGH`/`MID`/`LOW`) | 기본 MID |
| period | NodePeriod (VO) | start?, due? . 생성자에서 `fixPeriod`(start > due면 due = start) |

- 진행률·스프린트는 필드로 두지 않는다 (조회 때 계산).

**설계 결정: 노드 하나 = 애그리거트 하나, 트리 규칙은 도메인 서비스**

노드 규칙은 여러 노드를 같이 바꾼다(상위 재오픈, 형제 순서 다시 매기기, 하위 기간 같이 옮기기). 두 가지 방법이 있다.

| | A. Node 각각 AR + `NodeTree` 도메인 서비스 | B. 프로젝트 전체 노드를 하나의 AR(`NodeTree`) |
|---|---|---|
| 규칙 위치 | `NodeTree`가 한 프로젝트(또는 관련 노드)를 받아 바뀐 노드 목록을 돌려준다 | AR 메서드 |
| 지금 프론트 규칙과 | 같은 모양 (`nodes[] → 바뀐 노드[]`) | 같은 모양 |
| 단점 | 여러 AR을 한 트랜잭션에 저장 (DDD 원칙 예외) | 노드가 많아지면 매번 전부 읽고 잠근다 |

**A를 권한다.** `nodeRules.ts`가 이미 "노드 목록을 받아 바뀐 노드만 돌려주는" 순수 함수라 그대로 옮기기 쉽고, 응답(`updated`, `reopened`)도 같은 모양이다. 트랜잭션 예외는 "같은 프로젝트 노드 트리 안"으로만 허용한다.

`NodeTree`(도메인 서비스, 상태 없음) — `nodeRules.ts`에서 옮긴다:

| 메서드 | 원본 | 결과 |
|---|---|---|
| `create(project, nodes, input, key)` | `createNode` | created, updated(새 노드 + 순서 바뀐 형제 + 재오픈 상위), reopened |
| `changeStatus(project, nodes, id, statusId)` | `setStatus` | updated, reopened |
| `changePeriod(nodes, id, start, due, withChildren)` | `setPeriod` | updated |
| `move(project, nodes, movedId, targetId, after)` | `moveNode` | updated, reopened. 자기 하위로는 예외(400) |
| `wrap(project, nodes, id, input, key)` | `wrapInParent` | created, updated, reopened |
| `progress(project, nodes, id)` / `sprintOf(sprints, node)` | `progressOf` / `sprintOf` | 조회용 계산 |

- 노드 하나만 보면 되는 규칙(제목·설명·담당자·우선순위 바꾸기)은 Node 메서드로 둔다.
- 완료 여부는 Node만으로 알 수 없다(컬럼이 Project에 있음). `isDone(project, node)`처럼 Project를 같이 넘긴다.

**노드 쓰기의 동시성**

- **번호**: `nextNodeId`(최대 번호 + 1)를 그대로 쓰면 동시에 만들 때 같은 번호가 나온다. 프로젝트별 카운터(`NodeSequence`: projectId, lastNumber)를 두고 `SELECT … FOR UPDATE`나 원자적 `UPDATE … RETURNING`으로 받는다. 번호 규칙(프로젝트 키 + 숫자)은 그대로다.
- **트리 쓰기**(만들기·옮기기·묶기·상태·기간): 같은 프로젝트 안에서 줄을 세운다. 가장 단순한 방법은 트랜잭션 시작에 그 프로젝트의 `NodeSequence` 행(또는 Project 행)을 잠그는 것이다. 각 Node에는 `version`(낙관적 잠금)도 둔다.

**NodeActivity (AR)**: id, nodeId, actor(UserId 또는 SYSTEM), at, kind(`SYSTEM`/`COMMENT`), text.

- 추가만 하고 고치지 않는다. 노드 상태·담당자 변경, 파일 첨부 때 work 안에서 같이 남긴다. 문구는 `backend-api.md` 5장.
- 화면의 `kind: 'chat'` 항목(언급·스레드·연결)은 저장하지 않는다. 조회 때 messaging의 색인(아래 MessageNodeRef)으로 만들어 합친다.

**NodeAttachment (AR 또는 Node 밖 엔티티)**: nodeId, fileId, uploaderId, at.

- 노드에 직접 올린 파일(`source: 'node'`)만 저장한다. 대화에서 온 파일(`source: 'chat'`)은 MessageNodeRef + Message.files로 조회 때 만든다.
- **NodeFileHidden**: nodeId, messageId, fileId. 대화에서 온 파일을 이 노드 목록에서만 뺀 기록.
- 떼기·숨기기는 올린 사람 또는 관리자만.

### 4.4 focus

**Todo (AR)**

| 필드 | 타입 | 비고 |
|---|---|---|
| id | TodoId | |
| ownerId | UserId | 본인만 읽고 쓴다 |
| title | String | 앞뒤 공백 제거 |
| period | TodoPeriod (VO) | date, end?. end ≤ date면 end = null (하루짜리). `end()` = end ?? date |
| done | boolean | |
| nodeIds | Set&lt;NodeKey&gt; | 중복 없음. 노드는 ID로만 참조 |
| memo | Markdown? | |
| checklist | List&lt;ChecklistItem&gt; (E) | id, text, done. 통째로 교체, 빈 text는 뺀다 |

- **메서드**: `moveTo(date)`(기간이면 길이 유지 = `moveTodo`), `isOverdue(today)`, `link(nodeIds)`.
- **TodoFactory / 도메인 서비스** `addTodo`: 제목 속 `#NX-12`도 연결로 넣는다(`nodeIdsInText`). 같은 주인·같은 날·같은 제목의 미완료 Todo가 있으면 새로 만들지 않고 연결만 합친다(`duplicated`). 중복 확인이 필요하므로 Repository에서 후보를 찾아 넘긴다.
- `overdueToToday`: 내 밀린 Todo 전부를 `moveTo(today)`. "오늘"은 서버 시간대(Asia/Seoul)로 정하고 `Clock`을 주입해 테스트한다.

### 4.5 messaging

**Channel (AR)**

| 필드 | 타입 | 비고 |
|---|---|---|
| id | ChannelId | 스레드는 `th-{노드ID}` |
| type | ChannelType (`SELF`/`DM`/`GROUP`/`CHANNEL`/`THREAD`) | |
| projectId | ProjectId? | CHANNEL·THREAD만. 개인 대화는 null |
| name | String | GROUP·CHANNEL은 필수 |
| nodeId | NodeKey? | THREAD만. 노드 하나당 스레드 하나 (유일) |
| closed | boolean | THREAD만 |
| members | Set&lt;ChannelMember&gt; (E) | userId, muted, hidden, lastReadMessageId(또는 lastReadAt) |

- 응답의 `unread`·`muted`·`hidden`은 **"나"의 ChannelMember 값**이다. `unread` = lastRead 뒤 메시지 수로 계산(또는 카운터 컬럼).
- **불변식 / 규칙**
  - SELF·DM은 멤버를 바꿀 수 없다(400). DM은 같은 두 사람 방이 하나만(두 ID를 정렬한 `dmKey` 유일). 이미 있으면 그 방을 돌려주고 내 hidden을 푼다.
  - 닫힌 스레드에는 메시지를 쓸 수 없다(409). `close/reopen`은 THREAD만(아니면 400).
  - 멤버를 바꾸면 들어온/나간 사람을 시스템 메시지로 남긴다 → `ChannelMembersChanged` 이벤트를 messaging 안에서 받아 Message를 만든다.
- **스레드 만들기**는 `POST /threads/:nodeId`로만. 멤버 = 프로젝트 멤버, closed = 노드 완료 여부. 열기·언급만으로는 만들지 않는다.

**Message (AR)** — 수가 많으므로 Channel과 다른 애그리거트다.

| 필드 | 타입 | 비고 |
|---|---|---|
| id | MessageId | |
| channelId | ChannelId | |
| author | UserId 또는 SYSTEM | |
| at | Instant | |
| body | Markdown | 글과 파일이 둘 다 없으면 400 |
| files | List&lt;FileId&gt; | 응답 때 FileRef로 바꾼다 |
| replyTo | MessageId? | |
| fromThreadNodeId | NodeKey? | 스레드에서 채널로 같이 보낸 글(`alsoTo`) |
| sharedFrom | SharedFrom (VO)? | channelId, messageId, userId, at. 공유한 것을 다시 공유하면 처음 원글 |
| linkedNodeIds | Set&lt;NodeKey&gt; | "기존 노드에 연결". 통째로 교체 |
| deleted | boolean 또는 실제 삭제 | 정해야 함 |

- `readBy`는 저장하지 않는다. 방 멤버들의 lastRead로 계산한다.
- **메서드**: `post`(종료된 스레드 검사는 Channel이 먼저), `shareTo(channel, sharer)`(원글은 그대로, 새 Message), `replaceLinks(nodeIds)`, `delete(by)`(본인만, 403).
- **MessageNodeRef (읽기 모델)**: messageId, channelId, nodeId, how(`MENTION`/`LINK`/`THREAD`). 메시지를 쓰거나 연결을 바꿀 때 본문의 `#NX-104`와 linkedNodeIds로 다시 만든다. 노드 활동의 대화 항목, 노드 첨부의 `source: 'chat'`, 알림이 이 표를 쓴다. **MessageMention**(messageId, userId)도 같은 방식으로 `@이름`에서 뽑는다.

### 4.6 file

**StoredFile (AR)**: id, name, size, mime, uploaderId, at, storageKey, thumbnailKey?.

- **불변식**: 100MB 이하(넘으면 413). 썸네일은 PNG·JPG·GIF·WebP만(SVG 제외).
- 저장소는 포트(`FileStorage`)로 두고 구현을 로컬 디스크 → MinIO로 바꾼다.
- **읽기 권한**은 StoredFile 혼자 모른다. "이 파일이 붙은 메시지의 방 멤버이거나, 붙은 노드의 프로젝트 멤버"를 애플리케이션 서비스(`FileAccessPolicy`)가 messaging·work에 물어서 정한다.
- 어디에도 안 붙은 채 오래된 파일 정리(배치)는 나중에.

### 4.7 notification

**Notification (AR)**: id, recipientId, type(`MENTION`/`THREAD`/`NODE`/`ASSIGN`/`DUE`), text, at, read, target(NotificationTarget VO: kind `ROOM`/`THREAD`/`NODE`, id).

- 직접 만드는 API는 없다. 다른 컨텍스트의 이벤트를 받아 만든다.

| 이벤트 | 알림 |
|---|---|
| MessagePosted (멘션 있음) | 멘션된 사람에게 MENTION |
| MessagePosted (스레드) | 그 노드 담당자·스레드 참여자에게 THREAD (정해야 함) |
| NodeAssigned | 새 담당자에게 ASSIGN |
| NodeStatusChanged | 담당·참여자에게 NODE (알림 설정 "노드 상태 변경") |
| 마감 임박 (스케줄러) | 담당자에게 DUE |

- 같은 방 알림 묶기("이서연 외 2건")는 프론트가 한다. 서버는 하나씩 저장한다.
- 알림 설정은 지금 브라우저에만 저장된다(`NotificationPrefs.tsx`). 서버가 알림을 만들지 말지 정하려면 `NotificationPreference`(userId, mail, nodeStatus, channelAll, direct, quiet 시간)를 서버로 옮겨야 한다 (정해야 함).

## 5. 값 객체와 공용 커널

모든 컨텍스트가 같이 쓰는 작은 모듈(`shared-kernel`)에 둔다. 업무 규칙은 넣지 않는다.

| 값 객체 | 내용 |
|---|---|
| `UserId`, `ProjectId`, `StatusId`, `SprintId`, `TodoId`, `ChannelId`, `MessageId`, `FileId`, `NotificationId` | 문자열 ID 래퍼 (Java `record`) |
| `NodeKey` | `^[A-Z]{2,5}-\d+$`. `projectKey()`, `number()` |
| `DateRange` | start ≤ end |
| `Markdown` | 원문 문자열. `nodeKeys()`(= `nodeIdsInText`), `mentionNames()` 추출 |
| `Actor` | UserId 또는 SYSTEM (`userId: 'system'`을 대신함) |
| `DomainEvent` | 이벤트 공통 인터페이스 (occurredAt) |
| `DomainException` | `NotFound`(404), `Invalid`(400), `Forbidden`(403), `Conflict`(409). API 층에서 `{ message }`로 바꾼다 |

- ID는 프론트가 형식을 가정하지 않으므로 UUID·ULID 등 아무 문자열이면 된다. 노드(`NX-104`)와 스레드(`th-NX-104`)만 형식이 정해져 있다.
- 날짜(`IsoDate`)는 `LocalDate`, 시각(`IsoDateTime`)은 `OffsetDateTime`(+09:00로 내보냄) 또는 `Instant`.

## 6. 도메인 이벤트

| 이벤트 | 내는 곳 | 받는 곳 | 실시간 이벤트 |
|---|---|---|---|
| ProjectCreated | Project | messaging(`#key-general` 채널) | |
| ProjectMembersChanged | Project | messaging(프로젝트 채널·스레드 멤버 맞추기) | `channel.updated` |
| StatusesReplaced(removedIds) | Project | work(그 컬럼 노드 → 첫 컬럼, 응답 `moved`) | `node.changed` |
| SprintRemoved(mode) | Sprint | work(keep/next/backlog) | `node.changed` |
| NodesChanged(nodes) | NodeTree 결과 | 실시간 | `node.changed` |
| NodeCompleted / NodeReopened | Node 상태 변경 | messaging(스레드 closed + 시스템 메시지) | `channel.updated` |
| NodeAssigned / NodeStatusChanged | Node | work(활동 기록), notification | |
| MessagePosted | Message | messaging(MessageNodeRef·Mention 색인), notification | `message.created` |
| MessageDeleted | Message | 색인 정리 | `message.deleted` |
| MessageLinksReplaced | Message | 색인 | `message.linked` |
| NotificationCreated | Notification | 실시간 | `notification.created` |

- 응답에 결과가 들어가야 하는 것(StatusesReplaced → `moved`, SprintRemoved → `changed`)은 이벤트로 미루지 말고 애플리케이션 서비스가 같은 트랜잭션에서 바로 부른다. 이벤트는 실시간 알림용으로만 낸다.
- 웹소켓 발송은 커밋 뒤(`AFTER_COMMIT`)에 한다. 롤백된 변경이 화면에 가지 않게.

## 7. API → 애그리거트 대응 (요약)

| API | 애플리케이션 서비스 | 바뀌는 애그리거트 |
|---|---|---|
| `POST /projects` | CreateProject | Project, NodeSequence, Channel(general) |
| `PUT /projects/:pid/statuses` | ReplaceStatuses | Project, Node(옮겨진 것) |
| `POST /nodes`, `/move`, `/wrap`, `PATCH /nodes/:id`, `PUT /period` | NodeCommands | Node 여러 개(같은 프로젝트), NodeActivity, Channel(스레드 closed) |
| `DELETE /sprints/:id` | RemoveSprint | Sprint, Node |
| `POST /todos`, `PATCH`, `overdue-to-today` | TodoCommands | Todo |
| `POST /channels/:cid/messages` | PostMessage | Message(1~2개, `alsoTo`), MessageNodeRef |
| `POST /threads/:nodeId` | EnsureThread | Channel |
| `POST /messages/:mid/share`, `PUT /links` | ShareMessage, LinkMessage | Message |
| `GET /nodes/:id/activity`, `/files` | NodeQueries (읽기 모델) | 없음. NodeActivity + MessageNodeRef + Message 조합 |

## 8. 멀티 모듈 가이드 (참고용)

모듈 나누는 방법은 두 가지다.

| | 층별 모듈 + 컨텍스트별 패키지 | 컨텍스트별 모듈 (각각 안에 층) |
|---|---|---|
| 예 | `domain`, `application`, `infrastructure`, `api` | `work`, `messaging`, `workspace` … |
| 장점 | 모듈 수가 적고 Gradle 설정이 단순. 층 의존 방향을 빌드가 막아 준다 | 컨텍스트 경계를 빌드가 막아 준다. 나중에 서비스로 떼기 쉽다 |
| 단점 | 컨텍스트끼리 import는 빌드가 못 막는다 (ArchUnit으로 검사) | 모듈이 많다(7 × 층). work↔workspace처럼 가까운 곳이 번거롭다 |

혼자 시작하는 지금은 **층별 모듈 + 컨텍스트별 패키지**가 무난하다. 예:

```
backend/
├── settings.gradle.kts
├── shared-kernel/        ID 값 객체, DomainEvent, DomainException (의존 없음)
├── domain/               애그리거트, 값 객체, 도메인 서비스(NodeTree), Repository 인터페이스
│   └── com.nexus.domain.{identity,workspace,work,focus,messaging,file,notification}
├── application/          유스케이스 서비스, 트랜잭션, 이벤트 리스너, 포트(FileStorage, Clock, Notifier)
├── infrastructure/       JPA 구현, Flyway, 파일 저장소, 웹소켓(STOMP) 발송
└── api/                  Spring Boot 실행 모듈. 컨트롤러, 요청/응답 DTO(프론트 types.ts 모양), 예외 → { message }
```

의존 방향: `api → application → domain → shared-kernel`, `infrastructure → application, domain`. `api`가 `infrastructure`를 런타임에 묶는다.

- **domain 모듈에 Spring·JPA를 넣을지**: 순수 Java로 두고 infrastructure에 JPA 엔티티를 따로 두면 깨끗하지만 매핑 코드가 두 배다. JPA 애노테이션만 domain에 허용하는 절충도 흔하다. 어느 쪽이든 domain이 Spring Bean·웹 타입을 모르게만 하면 된다.
- **규칙 테스트**: `nodeRules.test.ts`, `todoRules.test.ts`의 예시를 domain 모듈 JUnit 테스트로 옮기면 프론트(낙관적 갱신)와 서버 결과가 같은지 확인된다. domain 테스트는 Spring 없이 돈다.
- **경계 검사**: ArchUnit으로 "work 패키지는 messaging 패키지를 import하지 않는다(이벤트·ID만)" 같은 규칙을 테스트로 둔다.
- **API DTO**: 응답 모양은 프론트 `types.ts`를 따른다. 애그리거트를 그대로 직렬화하지 말고 DTO로 바꾼다(`unread`, `readBy`, `linkedNodeIds`, `FileRef.url`처럼 조립하는 값이 있으므로).

## 9. 정해야 할 것

도메인 모델에 영향을 주는 것만 모았다. `backend-api.md` 11장과 겹치는 것은 그쪽 번호를 적었다.

| # | 질문 | 영향 |
|---|---|---|
| 1 | 인증: 세션 / JWT / 사내 SSO | User에 passwordHash를 둘지 |
| 2 | `@이름` 멘션을 이름으로 저장한다. 동명이인이면 서버가 누구인지 모른다 | 본문에 `@이름` 대신 ID를 넣을지(예: `@[이름](u3)`), 아니면 보낼 때 `mentions: userId[]`를 따로 받을지 |
| 3 | 노드 삭제 (지금 API·화면 없음) | 하위·스레드·Todo 연결·첨부를 어떻게 할지. 소프트 삭제 여부 |
| 4 | 메시지 삭제: 실제 삭제 / 표시만 | 답장(replyTo)·공유(sharedFrom)가 가리키는 원글이 사라질 때 |
| 5 | 즐겨찾기 위치: ProjectMember / 별도 ProjectPreference | Project 잠금 범위 |
| 6 | 안 읽은 수: lastRead 기준 계산 / 멤버별 카운터 | 메시지가 많을 때 조회 성능 |
| 7 | 알림 설정을 서버로 옮길지 | NotificationPreference 애그리거트 필요 여부 |
| 8 | THREAD 알림 받는 사람 (담당자만 / 스레드에 쓴 사람 전부) | notification 규칙 |
| 9 | 권한: 프로젝트 멤버만 노드 쓰기, admin 범위 (11장) | 애플리케이션 서비스 검사 위치 |
| 10 | 노드 목록 전체 조회를 언제까지 유지할지 (11장) | NodeTree가 프로젝트 노드 전부를 읽는 방식 |
| 11 | 프로젝트 키가 정말 안 바뀌는지 | NodeKey를 PK로 써도 되는지 (바뀐다면 내부 ID + 표시 키로 나눈다) |
