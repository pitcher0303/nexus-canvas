# 확인할 것 (work 유스케이스, 확인 후 이 파일은 지운다)

브랜치 `feature/work-usecase`. 컴파일까지만 확인했고 **서버를 띄워서 확인한 것은 하나도 없다.** 아래를 직접 돌려 본다.
(API 모양은 `backend-api.md` 4-1·4-2.)

## 0. 실행 전

- `application-local.yaml`의 `nexus.local.reset-db`가 `true`라서 **기동할 때마다 DB(`~/.nexus-canvas/local`)를 비우고 V1·시드부터 다시 만든다.** 데이터를 남기려면 `false`로 바꾼다.
- 로그인은 `X-User-Id: u1|u2|u3` 헤더 (`u1` = SYSTEM_ADMIN). 헤더가 없으면 401.
- Windows에서 curl로 한글 본문을 보낼 때는 인자로 직접 넣지 말고 파일로 보낸다 (`--data-binary @body.json`). 인자로 넣으면 CP949로 가서 400(요청 형식 오류)이 난다.
- 먼저 `POST /api/spaces`로 스페이스를 만들고 응답의 `stages[].id`(할 일·진행 중·완료)를 적어 둔다.

## 1. 노드 (`NodeController`)

| # | 요청 | 기대 |
|---|---|---|
| 1 | u1이 `POST /spaces/:sid/nodes` `{title:"A", assigneeId:"u1", start:"2027-01-04", due:"2027-01-08"}` | 201. `created`에 A 1개, `key`가 `NX-1`, 스테이지 = 첫 스테이지(할 일), 기간 그대로 |
| 2 | 1의 A 아래로 `{title:"B", assigneeId:"u2", parentId:A, priority:"high"}` | `NX-2`. 기간을 안 줬으니 **A의 기간을 물려받음**, `priority` = `HIGH` |
| 3 | A 앞에 `{title:"C", ..., nearId:A, nearAfter:false}` | C의 `order`가 A보다 앞. `updated`에 순서가 바뀐 형제(A)도 들어 있음 |
| 4 | u3(멤버 아님)이 노드 생성 | 403 |
| 5 | 담당자를 u3(멤버 아님)로 노드 생성 | 400 (스페이스 멤버만 담당자) |
| 6 | `GET /spaces/:sid/nodes` (u2) | 3개. `GET /nodes/:id`도 같은 모양 |
| 7 | B를 `PATCH {stageId: 완료}` | `updated`에 B. 활동에 "상태를 …" 시스템 기록이 남음 (8번에서 확인) |
| 8 | A를 `PATCH {stageId: 완료}` 한 뒤 B를 `PATCH {stageId: 할 일}` | `reopened`에 **A**가 들어 있고(B 자신은 빠짐), A의 스테이지가 다시 열린 상태로 바뀜 |
| 9 | `PUT /nodes/A/period {start:"2027-01-11", due:"2027-01-15", withChildren:true}` | A와 하위 B의 기간이 같은 날 수(+7일)만큼 이동 |
| 10 | `POST /nodes/C/move {targetId:A, after:true}` | C가 A 뒤로. 형제 `order`가 0부터 다시 매겨짐. A 하위로 옮기면 400 |
| 11 | `POST /nodes/A/wrap {title:"W", assigneeId:"u2"}` | 201. W가 A 자리에 생기고 A가 W의 하위가 됨 |
| 12 | `DELETE /nodes/A` | A `deleted:true`, **A의 하위는 한 단계 위로 올라감**. 이후 `GET .../nodes`에서 A가 빠지고 `GET .../nodes/deleted`에 나옴 |
| 13 | `POST /nodes/A/restore` | 원래 상위 아래 원래 순서로 돌아옴 (하위는 다시 안 데려옴) |
| 14 | `POST /nodes/B/comments {text:"…"}` / 빈 글 | 201 / 400. `GET /nodes/B/activities`(최신순)에 댓글과 7·8의 시스템 기록이 보임 |

## 2. 스프린트 (`SprintController`)

| # | 요청 | 기대 |
|---|---|---|
| 1 | 스프린트1(`2027-01-04~10`), 스프린트2(`2027-01-11~17`) 만들기 | 201. `GET .../sprints`가 시작일순 |
| 2 | `start > end`로 만들기 | 400 |
| 3 | 시작일이 스프린트1 안에 있는 노드가 있을 때 `DELETE /sprints/:1?nodes=next` | 그 노드가 스프린트2 시작일로 **길이를 유지하며** 이동, `changed`에 담김. 다음 스프린트가 없으면 그대로 |
| 4 | `nodes=backlog` / `nodes=keep` / `nodes=abc` | 기간 비움 / 그대로 / 400 |

## 3. 스페이스 쪽 (이전 작업에서 한 번도 안 돌려 본 것)

- **스테이지 삭제**: 노드가 들어 있는 스테이지를 `DELETE /spaces/:sid/stages/:stageId` (스페이스 관리자). 그 노드들이 남은 첫 스테이지로 옮겨지고 활동에 기록이 남는지. 완료 스테이지는 400.
- **#key-general 방**: 스페이스를 만들면 `channels`에 `nx-general`(CHANNEL, follows_space)이 생기고 `channel_members`에 멤버 전원이 들어가는지, `PUT .../members`로 사람을 넣고 빼면 그 방 멤버가 맞춰지는지(빠진 사람은 모든 방에서 나감).
  ```sql
  select c.name, c.type, m.user_id from channels c join channel_members m on m.channel_id = c.id;
  ```
- **키 변경**: 관리자가 `PATCH {key}` 한 뒤 `space_key_history`에 예전 키가 남는지. 다른 스페이스가 쓰던 키로 바꾸면 409.

## 4. 조회 쿼리 (JPQL이 맞는지는 실제로 돌려야 안다)

아직 한 번도 실행되지 않은 것: `ChatQueryRepositoryImpl`(채널 목록·메시지·검색), `NodeDetailQueryRepositoryImpl`(활동의 대화 항목·파일·파일 수). 노드 활동·파일 API(`/nodes/:id/activities`, `/files`, `/spaces/:sid/file-counts`)를 한 번씩 불러서 500이 나지 않는지만 먼저 본다. 대화 데이터가 생기면 `how`(LINK·MENTION·THREAD·ORIGIN)와 "내가 멤버인 방만" 조건을 확인한다.

## 5. 이번 브랜치에서 고친 것 (참고)

- `main`(`9c16a0d`)은 **컴파일이 안 됐다.** Antigravity가 `Space.create`·`addMember`·`removeMember`·`changeKey`에 `Instant at` 인자를 더했는데, 같은 시점에 들어간 `SpaceCommandService`와 그 테스트가 옛 시그니처를 불러서다. 이 브랜치의 첫 커밋이 고쳤다.
- 같은 이유로 **원래 있던 `SpaceCommandServiceTest`도 돌려 봐야 한다** (시그니처만 맞췄다).

## 6. 알아 둘 것 (결정이 필요하면 알려 주세요)

- Antigravity가 `Space`에 `SpaceEvent`(Created·KeyChanged·MemberAdded·MemberRemoved)를 더했고 주석에 "messaging이 `#key-general`을 만들고 멤버를 맞춘다"고 적어 두었다. 지금은 **리스너가 없고**, 같은 일을 `SpaceChannels`가 서비스 안에서 바로 한다. 나중에 이벤트 리스너를 만들면 방이 두 번 만들어지니 둘 중 하나만 쓴다.
- `NodeTree.relocateRemovedStages`(Antigravity)와 `SpaceCommandService.removeStage`의 노드 옮기기가 비슷한 일을 한다. 지금은 서비스가 스테이지를 지우기 **전에** `changeStage`로 하나씩 옮긴다(상위 다시 열기 규칙 포함).
- 노드 목록은 조회 포트 없이 애그리거트를 바로 `NodeView`로 바꾼다 (조인이 없어서). 노드가 수천 개가 되면 포트로 바꾼다.
- 삭제된 노드(휴지통)가 지운 스테이지에 있던 경우는 되살릴 때 `NodeTree.restore`가 첫 스테이지로 보낸다.
- 진행률(`progressOf`)·스프린트 소속(`sprintOf`)은 응답에 넣지 않았다. 필요하면 `NodeView`에 더하거나 따로 API를 둔다.
- 노드 생성 시 **스레드 채널은 만들지 않는다** (`POST /threads/:nodeId`로만, 메시징 쪽 유스케이스).
