# nexus-server

Spring 기반 Maven 멀티 모듈의 루트. 웹(`nexus-web`) 먼저 진행하고, 백엔드는 그다음에 시작한다.

| 모듈 (예정) | 설명 |
|---|---|
| `was/` | REST API + WebSocket (채팅·실시간 이벤트) |
| 그 밖의 실행 모듈 | 알림 메일·마감 알림 같은 예약 작업 등. 백엔드 설계 때 확정 |

화면이 쓰는 API 경로와 응답 형태는 `nexus-web/src/mocks/handlers.ts`(가짜 API)와 `docs/frontend/old/react-spec/01-domain-types.md`가 기준이다.
