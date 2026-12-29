# 확인할 것 (focus 유스케이스, 확인 후 이 파일은 지운다)

브랜치 `feature/focus-usecase`. 컴파일까지만 확인했고 서버를 띄워서 확인한 것은 없다. API 모양은 `backend-api.md` 4-3.

로그인은 `X-User-Id: u1|u2|u3`. 한글 본문은 curl 인자 말고 파일로 보낸다 (`--data-binary @body.json`).
`application-local.yaml`의 `nexus.local.reset-db`가 `true`면 기동할 때마다 DB를 비운다.

## 1. 포커스 (`FocusController`)

| # | 요청 | 기대 |
|---|---|---|
| 1 | u1이 `POST /focuses` `{title:"  보고서  ", date:"2027-01-04"}` | 201. `focus.title`이 `보고서`(공백 뗌), `end` null, `done` false, `duplicated` false |
| 2 | 같은 요청을 다시 | **200**, `duplicated` true, `focus.id`가 1과 같음 (새로 안 만듦) |
| 3 | 같은 제목이지만 날짜가 다르게 / 1을 `done:true`로 바꾼 뒤 같은 제목·같은 날 | 201 (새로 만든다). 완료된 것과는 합치지 않는다 |
| 4 | `{title:"주간", date:"2027-01-04", end:"2027-01-08"}` | `end` = `2027-01-08` (기간). `end:"2027-01-04"`(같은 날)면 `end` null |
| 5 | `{title:"확인", date:"...", nodeIds:["<내 스페이스의 노드>"]}` | `nodeIds`에 그 노드. 제목에 `#[NX-1](<nodeId>)`를 넣으면 `nodeIds`에 자동으로 추가 |
| 6 | 없는 노드 id로 / 내가 멤버가 아닌 스페이스의 노드로 | 400 / 403 |
| 7 | `GET /focuses` | 내 것만, 날짜순. u2로 부르면 u1의 것이 안 보임 |
| 8 | 4의 기간 포커스를 `PATCH {date:"2027-01-11"}` | 길이 유지: `2027-01-11 ~ 2027-01-15` |
| 9 | `PATCH {date:"2027-01-11", end:"2027-01-20"}` / `PATCH {end:"2027-01-05"}` | 둘 다 바뀜 / 끝만 바뀜 (날짜 그대로) |
| 10 | `PATCH {title, done, memo:"메모"}` / `PATCH {memo:""}` | 바뀜 / 메모가 null |
| 11 | `PATCH {nodeIds:[...]}` | 연결이 그 목록으로 바뀜(빠진 것은 사라짐). `[]`면 모두 사라짐 |
| 12 | `PATCH {checklist:[{text:"a"},{text:"b",done:true},{text:"  "}]}` | 2개(빈 줄은 빠짐), 각 항목에 서버가 만든 `id`, 순서 유지 |
| 13 | 12의 응답 id를 써서 `PATCH {checklist:[{id:<a의 id>,text:"a2"},{text:"c"}]}` | a는 **같은 id**로 `a2`가 되고, b는 사라지고, c는 새 id |
| 14 | u2가 u1의 포커스를 `PATCH`·`DELETE` | 403 |
| 15 | `DELETE /focuses/:id` | 204, 이후 `GET`에서 사라짐. 없는 id는 404 |

## 2. 밀린 포커스 (`POST /focuses/overdue-to-today`)

서버의 "오늘"(Asia/Seoul) 기준이라, 확인하려면 **끝이 어제 이전인 미완료 포커스**를 만든다 (예: 과거 날짜).

| # | 요청 | 기대 |
|---|---|---|
| 1 | 과거 하루짜리 미완료, 과거 기간(5일), 과거 완료, 미래 포커스를 만든 뒤 호출 | 하루짜리와 기간만 옮겨져 응답에 담김. 하루짜리는 오늘, 기간은 **시작이 오늘이고 길이 유지**. 완료·미래 것은 그대로 |
| 2 | 바로 한 번 더 호출 | `[]` (더 옮길 것 없음) |

## 3. 아직 한 번도 실행하지 않은 쿼리

`FocusJpaRepository`의 JPQL 세 개는 실행해 본 적이 없다. 오류가 나면 이 쿼리 문제일 가능성이 높다.

- `findOpenByOwnerAndDate`: `f.period.date = :date`, `f.done = false`
- `findOverdueByOwner`: `coalesce(f.period.end, f.period.date) < :today` (`end`·`date`가 HQL 예약어와 겹치는지)
- `findAllByOwner`: `order by f.period.date, f.id.value`

체크리스트 교체(13번)는 같은 id를 지우고 다시 넣는 충돌(`NonUniqueObjectException`)이 없는지가 핵심이다 (`Focus.replaceChecklist`가 같은 id의 항목을 재사용한다).

## 4. 알아 둘 것

- 서버 경로는 `/api/focuses`다 (가짜 API의 `/todos`). 웹이 붙을 때 바꾼다.
- 연결 노드를 확인하는 규칙은 "노드가 있고, 그 스페이스의 멤버"다. **삭제된 노드와 보관된 스페이스의 노드도 연결할 수 있다** (노드가 삭제돼도 연결은 그대로 남는 설계와 맞춘다).
- 제목을 바꿔도 제목 속 노드 언급을 연결에 다시 넣지 않는다 (만들 때만 넣는다).
