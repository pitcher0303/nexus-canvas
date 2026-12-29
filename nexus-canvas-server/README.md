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
