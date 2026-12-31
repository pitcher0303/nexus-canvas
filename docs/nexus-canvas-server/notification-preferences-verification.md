# 알림 설정 서버 저장 확인 목록

`feat/notification-preferences` 구현을 서버를 띄워 확인할 항목이다. 확인한 뒤 이 파일을 지운다.
컴파일(`mvn test-compile`)과 웹 `typecheck`·`lint`·`test`까지만 확인했고 서버·화면은 직접 띄우지 않았다.

## API 확인

- [ ] `GET /api/me/notification-preferences` (처음 로그인한 사용자): 저장된 행이 없어도 200으로 기본값(`browser·mail·nodeStatus·direct: true`, `channelAll·quiet: false`, `quietFrom: "22:00"`, `quietTo: "08:00"`)이 온다. DB `notification_preferences`에 조회만으로 행이 생기지 않는다.
- [ ] `PUT /api/me/notification-preferences`: 변경한 설정이 200으로 돌아오고, 다시 `GET`하거나 새로고침해도 유지된다.
- [ ] 불리언 필드가 빠졌거나 `quietFrom`/`quietTo`가 `HH:mm` 형식이 아니면 400과 안내 문장이 온다.
- [ ] 미로그인 상태에서 `GET`/`PUT` 요청 시 401이 온다.

## 화면 및 실제 알림 반영 확인 (`/notifications/settings`)

- [ ] `/notifications/settings`에서 토글·방해 금지 시간을 바꾼 뒤 새로고침(또는 다른 브라우저 로그인)해도 저장된 값이 그대로 보인다.
- [ ] "노드 상태 변경"을 끈 상태에서 다른 사용자가 내 담당 노드의 스테이지를 바꿔도 알림함에 `NODE` 알림이 쌓이지 않는다.
- [ ] "브라우저 알림"을 끄거나 현재 시각(`Asia/Seoul`)을 포함하도록 방해 금지 시간을 켜면, 멘션·담당 지정 알림이 알림함에는 쌓이되 실시간 팝업(`signal: false`)은 뜨지 않는다.
