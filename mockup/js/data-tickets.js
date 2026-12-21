// 목업 노드: parent로 연결되는 무제한 깊이 트리
NX.T = (id, project, title, parent, status, assignee, start, due, priority, desc) =>
  ({ id, project, title, parent, status, assignee, start, due, priority, desc: desc || '', activity: [] });
NX.data.tickets = [
  NX.T('NX-101', 'p1', '실시간 채팅 기능', null, 'doing', 'u1', NX.d(-14), NX.d(10), '높음', '프로젝트 채널과 노드 스레드 기반의 실시간 채팅'),
  NX.T('NX-102', 'p1', 'WebSocket 메시지 서버', 'NX-101', 'done', 'u3', NX.d(-14), NX.d(-6), '높음'),
  NX.T('NX-103', 'p1', '채팅 화면 UI', 'NX-101', 'review', 'u2', NX.d(-6), NX.d(4), '높음'),
  NX.T('NX-104', 'p1', '# @ / 컨텍스트 메뉴', 'NX-103', 'doing', 'u2', NX.d(-3), NX.d(3), '보통'),
  NX.T('NX-105', 'p1', '파일 첨부 업로드', 'NX-103', 'todo', 'u4', NX.d(1), NX.d(6), '보통'),
  NX.T('NX-106', 'p1', '읽음 표시 동기화', 'NX-101', 'todo', 'u3', NX.d(4), NX.d(10), '낮음'),
  NX.T('NX-110', 'p1', '칸반 보드', null, 'doing', 'u2', NX.d(-5), NX.d(14), '높음', '프로젝트별 컬럼 구성이 가능한 칸반'),
  NX.T('NX-111', 'p1', '컬럼 커스터마이징', 'NX-110', 'doing', 'u2', NX.d(-5), NX.d(5), '보통'),
  NX.T('NX-112', 'p1', '카드 드래그 앤 드롭', 'NX-110', 'review', 'u1', NX.d(-2), NX.d(2), '보통'),
  NX.T('NX-113', 'p1', '하위 노드 펼치기', 'NX-110', 'todo', 'u4', NX.d(7), NX.d(14), '보통'),
  NX.T('NX-120', 'p1', '간트 / 스프린트 일정', null, 'todo', 'u1', NX.d(8), NX.d(20), '보통', '간트와 스프린트 보드 간 전환'),
  NX.T('NX-121', 'p1', '간트 막대 드래그', 'NX-120', 'todo', 'u3', NX.d(8), NX.d(14), '보통'),
  NX.T('NX-122', 'p1', '스프린트 이동 연동', 'NX-120', 'todo', 'u1', NX.d(14), NX.d(20), '보통'),
  NX.T('NX-130', 'p1', '로그인 / OAuth 연동', null, 'done', 'u3', NX.d(-21), NX.d(-9), '높음', '자체 계정 + GitLab + Keycloak'),
  NX.T('NX-131', 'p1', '자체 계정 로그인', 'NX-130', 'done', 'u3', NX.d(-21), NX.d(-15), '높음'),
  NX.T('NX-132', 'p1', 'GitLab / Keycloak OAuth', 'NX-130', 'done', 'u4', NX.d(-15), NX.d(-9), '높음'),
  NX.T('NX-140', 'p1', '중요 알림 메일 발송', null, 'todo', 'u4', null, null, '낮음', '멘션, 할당, 마감 알림을 사내 메일로 발송'),
  NX.T('POR-1', 'p2', '포털 메인 개편', null, 'dev', 'u5', NX.d(-5), NX.d(8), '높음'),
  NX.T('POR-2', 'p2', '공지 게시판', 'POR-1', 'dev', 'u4', NX.d(-5), NX.d(2), '보통'),
  NX.T('POR-3', 'p2', 'QA 시나리오', 'POR-1', 'backlog', 'u1', NX.d(3), NX.d(8), '보통'),
];
NX.data.tickets.forEach((t, i) => {
  t.order = i;   // 같은 부모 안에서의 우선순위 (간트에서 위아래로 끌어 바꿈)
  t.activity.push({ type: 'system', user: t.assignee, time: '생성', text: '노드를 생성했습니다' });
});
NX.data.tickets.find((t) => t.id === 'NX-103').desc = '채널 화면과 노드 스레드 화면 구현\n\n**범위**\n- 메시지 목록 (내 메시지 오른쪽)\n- 입력창 툴바\n- 답장 / 우클릭 메뉴';
NX.data.seq = { p1: 141, p2: 4 };
NX.data.projects.forEach((p) => { if (!NX.data.seq[p.id]) NX.data.seq[p.id] = 1; });
