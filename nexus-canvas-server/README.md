# nexus-canvas-server

Nexus Canvas 백엔드. Spring Boot 4 + Java 25, Maven 멀티 모듈의 루트다. 웹(`../nexus-canvas-web`)이 가짜 API로 먼저 완성되었고, 백엔드는 이제 시작한다.

| 모듈 | 설명 |
|---|---|
| `domain/` | 도메인 모델(애그리거트·값 객체·도메인 서비스) |
| `application/` | 유스케이스·리스너·포트 인터페이스(파일·조회 등) |
| `infrastructure/` | JPA·QueryDSL·S3 등 외부 연동 구현 |
| (예정) 실행 모듈(`was/`) | REST API + WebSocket (채팅·실시간 이벤트) |
| (예정) 예약 작업 모듈(`batch/`) | 마감 알림, 알림 메일, 삭제된 노드의 영구 삭제(1개월) |

- 도메인 모델과 결정: [`docs/nexus-canvas-server/domain-model.md`](../docs/nexus-canvas-server/domain-model.md)
- API 경로와 응답 모양: [`docs/nexus-canvas-server/backend-api.md`](../docs/nexus-canvas-server/backend-api.md). 웹 가짜 API(`../nexus-canvas-web/src/mocks`)가 받는 그대로다.
- AI 도구용 작업 규칙: `AGENTS.md`

## 추가 개발건 (알림 개발 이후)
- 스페이스와 캔버스 분리: 현재 1:1 관계인 캔버스를 분리하여 1:N 관계로 변경한다, 작업량이 많다, 노드와 space 가 맺고 있는 id 관계를 바꿔줘야한다., 또한 캔버스 테이블이 추가 되어야 하고 노드는 여러 캔버스에 할당 되게 바뀌어야한다., 캔버스는 즐겨찾기가 추가 되어야 하며 사용자 별로 즐겨찾기가 관리되고 즐겨찾기 추가 순서대로 ordering 을 하여 별도 ordering 없이 겸할 수 있도록한다. 웹에서는 canvas 메뉴에서 적절하게 canvas 를 선택하여 변경 할 수 있게 한다. 노드 이동, 편집 이벤트는 현재그대로 두더라도 문제는 생기지 않을 것으로 보인다.
- 노드에 태그를 추가한다, 카드목록, 노드 상세 등에 표시되고 나와야 하며, 검색으로 활용 할 수 있도록 한다.
- 노드의 복제 기능을 추가한다. 첨부파일, 연결구조, 연결대화, 최근 활동을 제외하여 복제를 실행한다.