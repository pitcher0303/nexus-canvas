// 목업 데이터: 사용자, 프로젝트, 스프린트, Todo, 알림 (날짜는 오늘 기준 상대값)
NX.data = { me: 'u1' };
NX.data.users = [
  { id: 'u1', name: '김민준', role: '관리자', color: '#4f46e5' },
  { id: 'u2', name: '이서연', role: '사용자', color: '#db2777' },
  { id: 'u3', name: '박지훈', role: '사용자', color: '#059669' },
  { id: 'u4', name: '최유나', role: '사용자', color: '#d97706' },
  { id: 'u5', name: '정도현', role: '사용자', color: '#0891b2' },
];
NX.data.projects = [
  { id: 'p1', key: 'NX', name: 'Nexus 플랫폼', members: ['u1', 'u2', 'u3', 'u4'],
    statuses: [{ id: 'todo', name: '할 일' }, { id: 'doing', name: '진행 중' }, { id: 'review', name: '리뷰' }, { id: 'done', name: '완료', done: true }] },
  { id: 'p2', key: 'POR', name: '사내 포털 개편', members: ['u1', 'u4', 'u5'],
    statuses: [{ id: 'backlog', name: '백로그' }, { id: 'dev', name: '개발' }, { id: 'qa', name: 'QA' }, { id: 'done', name: '완료', done: true }] },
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
];
NX.data.notifications = [
  { id: 'n1', type: 'mention', text: '이서연님이 #nexus-frontend에서 회원님을 멘션했습니다', time: '10분 전', read: false, link: '#/chat/c2' },
  { id: 'n2', type: 'ticket', text: 'NX-103 상태가 리뷰로 변경되었습니다', time: '1시간 전', read: false, link: '#/ticket/NX-103' },
  { id: 'n3', type: 'assign', text: '박지훈님이 NX-112를 회원님에게 할당했습니다', time: '3시간 전', read: true, link: '#/ticket/NX-112' },
  { id: 'n4', type: 'due', text: 'NX-105 마감이 내일입니다', time: '어제', read: true, link: '#/ticket/NX-105' },
];
