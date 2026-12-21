// 목업 채팅: 프로젝트 채널 + 티켓 스레드
NX.data.channels = [
  { id: 'c1', project: 'p1', type: 'channel', name: 'nexus-general' },
  { id: 'c2', project: 'p1', type: 'channel', name: 'nexus-frontend', unread: 2 },
  { id: 'c3', project: 'p1', type: 'channel', name: 'nexus-backend' },
  { id: 'c4', project: 'p2', type: 'channel', name: 'portal-general' },
  { id: 'th-NX-103', project: 'p1', type: 'ticket', ticket: 'NX-103' },
  { id: 'th-NX-112', project: 'p1', type: 'ticket', ticket: 'NX-112', unread: 1 },
];
NX.M = (channel, user, time, text, extra) => ({ id: NX.uid('m'), channel, user, time, text, files: [], readBy: 3, ...extra });
NX.data.messages = [
  NX.M('c1', 'u3', '09:12', '오늘 스탠드업은 10시에 진행합니다'),
  NX.M('c1', 'u2', '09:15', '네 확인했습니다. #NX-103 리뷰 요청 드렸어요'),
  NX.M('c1', 'u1', '09:20', '@이서연 확인해볼게요. 칸반 쪽은 #NX-110 진행 상황 공유 부탁드립니다'),
  NX.M('c2', 'u2', '10:02', '컨텍스트 메뉴 시안 올렸습니다', { files: [{ name: 'context-menu-v2.png', size: '284KB' }] }),
  NX.M('c2', 'u4', '10:05', '@김민준 # 입력하면 최근에 본 티켓이 먼저 나오면 좋겠어요'),
  NX.M('c2', 'u1', '10:07', '좋네요. 그 내용 #NX-104 에 첨부해 둘게요'),
  NX.M('c3', 'u3', '11:30', 'WebSocket 서버 부하 테스트 결과 50명 동시 접속 문제 없습니다'),
  NX.M('c3', 'u3', '11:31', '#NX-102 완료 처리했습니다'),
  NX.M('c4', 'u5', '09:40', '포털 메인 시안 리뷰 일정 잡겠습니다'),
  NX.M('th-NX-103', 'u2', '어제', '채팅 UI 1차 구현 완료했습니다. 리뷰 부탁드려요'),
  NX.M('th-NX-103', 'u1', '어제', '메시지 hover 액션 위치만 조정하면 될 것 같아요'),
  NX.M('th-NX-112', 'u1', '08:50', '드롭 시 컬럼 하이라이트 추가했습니다'),
];

// 채팅 메시지를 티켓 활동 기록에 연결 (how: 언급 / 첨부 / 원본 메시지)
NX.linkMessage = (ticketId, msg, how) => {
  const t = NX.data.tickets.find((x) => x.id === ticketId);
  if (!t || t.activity.some((a) => a.msg === msg.id)) return;
  t.activity.push({ type: 'chat', user: msg.user, time: msg.time, text: msg.text, msg: msg.id, channel: msg.channel, how });
};
NX.tagsIn = (text) => (text.match(/#([A-Z]+-\d+)/g) || []).map((x) => x.slice(1));
// 마크다운 + 답장 예시 메시지
(() => {
  const ms = NX.data.messages, at = (i, m) => ms.splice(i, 0, m);
  const spec = NX.M('c2', 'u2', '10:10', '컨텍스트 메뉴 요구사항 정리했습니다\n- `#` 입력 시 **최근 본 티켓** 우선 노출\n- `@` 멤버 검색은 *초성*도 지원\n- `/` 명령은 ~~5개~~ 4개로 확정');
  const reply = NX.M('c2', 'u1', '10:14', '좋아요. 1번은 #NX-104 에 바로 반영할게요', { replyTo: spec.id });
  at(6, spec); at(7, reply);
  const code = NX.M('c3', 'u3', '11:33', '부하 테스트 설정 공유합니다\n```yaml\nendpoint: ws://nexus.local/chat\nmax-connections: 200\nheartbeat: 30s\n```');
  at(ms.findIndex((m) => m.channel === 'c3') + 2, code);
  ms.push(NX.M('c1', 'u2', '09:24', '네! 오늘 오후에 **진행률** 정리해서 공유드릴게요', { replyTo: ms[2].id }));
})();
NX.data.messages.forEach((m) => NX.tagsIn(m.text).forEach((id) => NX.linkMessage(id, m, '언급')));
NX.linkMessage('NX-104', NX.data.messages[4], '첨부');
