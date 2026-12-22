// 목업 데이터: 사용자, 프로젝트, 스프린트, Todo, 알림 (날짜는 오늘 기준 상대값)
NX.data = { me: 'u1' };
NX.data.users = [
  { id: 'u1', name: '김민준', role: '관리자', color: '#4f46e5' },
  { id: 'u2', name: '이서연', role: '사용자', color: '#db2777' },
  { id: 'u3', name: '박지훈', role: '사용자', color: '#059669' },
  { id: 'u4', name: '최유나', role: '사용자', color: '#d97706' },
  { id: 'u5', name: '정도현', role: '사용자', color: '#0891b2' },
];
NX.defaultStatuses = () => [{ id: 'todo', name: '할 일' }, { id: 'doing', name: '진행 중' }, { id: 'done', name: '완료', done: true }];
NX.data.projects = [
  { id: 'p1', key: 'NX', name: 'Nexus 플랫폼', pinned: true, members: ['u1', 'u2', 'u3', 'u4'], desc: '채팅 중심 협업 도구 Nexus Canvas 자체 개발 프로젝트',
    statuses: [{ id: 'todo', name: '할 일' }, { id: 'doing', name: '진행 중' }, { id: 'review', name: '리뷰' }, { id: 'done', name: '완료', done: true }] },
  { id: 'p2', key: 'POR', name: '사내 포털 개편', pinned: true, members: ['u1', 'u4', 'u5'], desc: '사내 포털 메인과 공지 게시판 UI 전면 개편',
    statuses: [{ id: 'backlog', name: '백로그' }, { id: 'dev', name: '개발' }, { id: 'qa', name: 'QA' }, { id: 'done', name: '완료', done: true }] },
  ...[['PAY', '모바일 결재', '전자결재 모바일 앱 1차 오픈'], ['HR', '인사 시스템 연동', '인사 DB와 계정 자동 동기화'], ['SEC', '보안 점검 2025', '연간 취약점 점검 및 조치'],
    ['DOC', '문서 중앙화', '부서별 문서를 한 저장소로 이전'], ['OPS', '서버 이중화', '주요 서비스 이중화 구성'], ['EDU', '신규 입사자 교육', '온보딩 교육 콘텐츠 제작']]
    .map(([key, name, desc], i) => ({ id: `p${i + 3}`, key, name, desc, members: ['u1', ['u2', 'u3', 'u4', 'u5'][i % 4]], statuses: NX.defaultStatuses() })),
];
NX.data.sprints = [
  { id: 's1', project: 'p1', name: 'Sprint 1', start: NX.d(-21), end: NX.d(-8) },
  { id: 's2', project: 'p1', name: 'Sprint 2', start: NX.d(-7), end: NX.d(6) },
  { id: 's3', project: 'p1', name: 'Sprint 3', start: NX.d(7), end: NX.d(20) },
  { id: 's4', project: 'p2', name: 'Sprint 1', start: NX.d(-5), end: NX.d(8) },
];
NX.data.todos = [
  { id: 't1', title: '주간 회의 자료 정리', date: NX.d(0), done: false, ticket: null },
  { id: 't2', title: '컨텍스트 메뉴 시안 확인', date: NX.d(0), done: false, ticket: 'NX-104' },
  { id: 't3', title: '코드 리뷰 2건', date: NX.d(1), done: false, ticket: 'NX-112' },
  { id: 't4', title: '휴가 신청', date: NX.d(3), done: false, ticket: null },
  { id: 't5', title: '서버 점검 공지 확인', date: NX.d(-1), done: true, ticket: null },
  { id: 't6', title: '포털 QA 시나리오 작성', date: NX.d(5), done: false, ticket: 'POR-3' },
  { id: 't7', title: '배포 체크리스트 검토', date: NX.d(-2), done: false, ticket: null },
  { id: 't8', title: '채팅 UI 통합 테스트', date: NX.d(1), end: NX.d(4), done: false, ticket: null, tickets: ['NX-103', 'NX-104', 'NX-105'] },
];
// 예전 형식(ticket 하나)을 여러 노드 연결 형식으로 변환
NX.data.todos.forEach((t) => { t.tickets = t.tickets || (t.ticket ? [t.ticket] : []); t.end = t.end || null; delete t.ticket; });
// 알림: day = 며칠 전(0 오늘, 1 어제 ...). 많은 양을 가정해 날짜별 묶음 + 더 보기로 표시
NX.data.notifications = [
  { id: 'n1', type: 'mention', text: '이서연님이 #nexus-frontend에서 회원님을 멘션했습니다', time: '10분 전', day: 0, read: false, link: '#/chat/c2' },
  { id: 'n2', type: 'ticket', text: 'NX-103 상태가 리뷰로 변경되었습니다', time: '1시간 전', day: 0, read: false, link: '#/ticket/NX-103' },
  { id: 'n3', type: 'assign', text: '박지훈님이 NX-112를 회원님에게 할당했습니다', time: '3시간 전', day: 0, read: true, link: '#/ticket/NX-112' },
  { id: 'n4', type: 'due', text: 'NX-105 마감이 내일입니다', time: '어제 18:00', day: 1, read: true, link: '#/ticket/NX-105' },
  ...Array.from({ length: 46 }, (_, i) => {
    const kinds = [['ticket', 'NX-10%d 상태가 변경되었습니다'], ['mention', '최유나님이 #nexus-general에서 회원님을 멘션했습니다'], ['assign', '정도현님이 POR-%d를 회원님에게 할당했습니다'], ['due', 'NX-11%d 마감이 다가옵니다']];
    const [type, txt] = kinds[i % 4], day = 1 + Math.floor(i / 6);
    return { id: `nx${i}`, type, text: txt.replace('%d', (i % 9) + 1), time: `${(9 + (i % 9))}:${String((i * 7) % 60).padStart(2, '0')}`, day, read: i > 3, link: type === 'mention' ? '#/chat/c1' : '#/ticket/NX-101' };
  }),
];
