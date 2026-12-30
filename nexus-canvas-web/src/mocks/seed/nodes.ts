import { rankFromOrder } from '@/domain/rankKey'
import type { Node, Priority, Focus } from '@/domain/types'
import { d, ME } from './base'

type Row = [string, string, string, string | null, string, string, number | null, number | null, Priority, string?]
const rows: Row[] = [
  ['NX-101', 'p1', '실시간 채팅 기능', null, 'doing', 'u1', -14, 10, 'high', '프로젝트 채널과 노드 스레드 기반의 실시간 채팅'],
  ['NX-102', 'p1', 'WebSocket 메시지 서버', 'NX-101', 'done', 'u3', -14, -6, 'high'],
  ['NX-103', 'p1', '채팅 화면 UI', 'NX-101', 'review', 'u2', -6, 4, 'high', '채널 화면과 노드 스레드 화면 구현\n\n**범위**\n- 메시지 목록\n- 입력창 툴바'],
  ['NX-104', 'p1', '# @ / 컨텍스트 메뉴', 'NX-103', 'doing', 'u2', -3, 3, 'mid'],
  ['NX-105', 'p1', '파일 첨부 업로드', 'NX-103', 'todo', 'u4', 1, 6, 'mid'],
  ['NX-106', 'p1', '읽음 표시 동기화', 'NX-101', 'todo', 'u3', 4, 10, 'low'],
  ['NX-110', 'p1', '칸반 보드', null, 'doing', 'u2', -5, 14, 'high', '프로젝트별 컬럼 구성이 가능한 칸반'],
  ['NX-111', 'p1', '컬럼 커스터마이징', 'NX-110', 'doing', 'u2', -5, 5, 'mid'],
  ['NX-112', 'p1', '카드 드래그 앤 드롭', 'NX-110', 'review', 'u1', -2, 2, 'mid'],
  ['NX-113', 'p1', '하위 노드 펼치기', 'NX-110', 'todo', 'u4', 7, 14, 'mid'],
  ['NX-120', 'p1', '간트 / 스프린트 일정', null, 'todo', 'u1', 8, 20, 'mid', '간트와 스프린트 보드 간 전환'],
  ['NX-121', 'p1', '간트 막대 드래그', 'NX-120', 'todo', 'u3', 8, 14, 'mid'],
  ['NX-122', 'p1', '스프린트 이동 연동', 'NX-120', 'todo', 'u1', 14, 20, 'mid'],
  ['NX-130', 'p1', '로그인 / OAuth 연동', null, 'done', 'u3', -21, -9, 'high', '자체 계정 + GitLab + Keycloak'],
  ['NX-131', 'p1', '자체 계정 로그인', 'NX-130', 'done', 'u3', -21, -15, 'high'],
  ['NX-132', 'p1', 'GitLab / Keycloak OAuth', 'NX-130', 'done', 'u4', -15, -9, 'high'],
  ['NX-140', 'p1', '중요 알림 메일 발송', null, 'todo', 'u4', null, null, 'low', '멘션, 할당, 마감 알림을 사내 메일로 발송'],
  ['POR-1', 'p2', '포털 메인 개편', null, 'dev', 'u5', -5, 8, 'high'],
  ['POR-2', 'p2', '공지 게시판', 'POR-1', 'dev', 'u4', -5, 2, 'mid'],
  ['POR-3', 'p2', 'QA 시나리오', 'POR-1', 'backlog', 'u1', 3, 8, 'mid'],
  // ── 테스트용 추가 데이터: 긴 기간(2주 보기 밖), 지난 일정, 긴 제목, 여러 담당자 ──
  ['NX-150', 'p1', '검색 고도화', null, 'doing', 'u1', -10, 25, 'high', '메시지·노드 통합 검색\n\n- 전문 검색(PostgreSQL)\n- 결과 하이라이트\n- 최근 검색어'],
  ['NX-151', 'p1', '메시지 전문 검색', 'NX-150', 'doing', 'u3', -10, 5, 'high'],
  ['NX-152', 'p1', '검색 결과 하이라이트', 'NX-150', 'todo', 'u2', 6, 15, 'mid'],
  ['NX-153', 'p1', '최근 검색어 저장', 'NX-150', 'todo', 'u4', 16, 25, 'low'],
  ['NX-160', 'p1', '모바일 대응', null, 'todo', 'u4', 22, 40, 'mid', '태블릿·모바일 브라우저에서 기본 기능 사용'],
  ['NX-161', 'p1', '반응형 레이아웃', 'NX-160', 'todo', 'u4', 22, 32, 'mid'],
  ['NX-162', 'p1', '터치 제스처 (길게 눌러 메뉴)', 'NX-160', 'todo', 'u2', 30, 40, 'low'],
  ['NX-170', 'p1', '운영 모니터링 대시보드 구축 및 장애 알림 메일·메신저 연동 (긴 제목 확인용)', null, 'review', 'u3', -30, -2, 'high', '마감이 지난 루트 노드 예시'],
  ['NX-171', 'p1', '알림 규칙 정의', 'NX-170', 'done', 'u3', -30, -20, 'mid'],
  ['NX-172', 'p1', '대시보드 화면', 'NX-170', 'review', 'u1', -12, -2, 'mid'],
  ['NX-173', 'p1', '장애 이력 리포트', 'NX-170', 'doing', 'u2', -6, -1, 'high'],
  ['POR-4', 'p2', '권한별 메뉴 노출', null, 'dev', 'u5', -2, 12, 'high'],
  ['POR-5', 'p2', '메뉴 권한 매핑표', 'POR-4', 'backlog', 'u1', 4, 9, 'mid'],
  ['POR-6', 'p2', '권한 QA', 'POR-4', 'qa', 'u4', -1, 3, 'mid'],
  ['PAY-1', 'p3', '결재 목록 화면', null, 'doing', 'u2', -8, 6, 'high'],
  ['PAY-2', 'p3', '결재 상세 · 의견 작성', 'PAY-1', 'todo', 'u1', 2, 9, 'mid'],
  ['PAY-3', 'p3', '결재 푸시 알림', null, 'todo', 'u2', 10, 24, 'mid'],
]
// 가짜 API는 내부 ID를 번호(key)와 같게 둔다. 순서 키는 행 순서에서 만든다 (서버 마이그레이션과 같은 방식)
export const nodes: Node[] = rows.map(([id, spaceId, title, parentId, stageId, assigneeId, s, e, priority, desc], order) => ({
  id, key: id, number: Number(id.split('-')[1]), spaceId, title, parentId, stageId, assigneeId, priority, desc: desc ?? '', rank: rankFromOrder(order),
  start: s === null ? null : d(s), due: e === null ? null : d(e),
}))

type TRow = [string, string, number, boolean, string[], number?, Pick<Focus, 'memo' | 'checklist'>?]
const cl = (...items: [string, boolean][]) => items.map(([text, done], i) => ({ id: `c${i + 1}`, text, done }))
export const focuses: Focus[] = ([
  ['t1', '주간 회의 자료 정리', 0, false, []], ['t2', '컨텍스트 메뉴 시안 확인', 0, false, ['NX-104']],
  ['t3', '코드 리뷰 2건', 1, false, ['NX-112']], ['t4', '휴가 신청', 3, false, []],
  ['t5', '서버 점검 공지 확인', -1, true, []], ['t6', '포털 QA 시나리오 작성', 5, false, ['POR-3']],
  ['t7', '배포 체크리스트 검토', -2, false, []], ['t8', '채팅 UI 통합 테스트', 1, false, ['NX-103', 'NX-104', 'NX-105'], 4],
  // ── 테스트용 추가: 메모·체크리스트, 밀린 일, 기간, 지난 완료 ──
  ['t9', '스프린트 회고 준비', 6, false, ['NX-150'], undefined, {
    memo: '**회고 안건**\n- 검색 고도화 일정 지연 원인\n- 리뷰 대기 시간 줄이기\n\n> 지난 회고 액션: 데일리 15분 지키기',
    checklist: cl(['지난 회고 액션 확인', true], ['안건 받기 (채널 공지)', true], ['회고 보드 만들기', false], ['회의실 예약', false]) }],
  ['t10', '서버 증설 견적 요청', -4, false, ['NX-170']],
  ['t11', '신규 입사자 온보딩 문서', 2, false, ['NX-101', 'NX-110'], 8, { checklist: cl(['계정 발급 절차', true], ['개발 환경 설정', false], ['코드 리뷰 규칙', false]) }],
  ['t12', '디자인 리뷰 미팅', 0, true, ['NX-103']],
  ['t13', '월간 보고서 제출', 14, false, [], undefined, { memo: '양식: 사내 포털 > 문서함 > 월간 보고' }],
  ['t14', '보안 교육 이수', -10, true, []],
  ['t15', '포털 공지 문구 검토', 2, false, ['POR-2'], undefined, { checklist: cl(['맞춤법', false], ['링크 확인', false]) }],
  ['t16', '결재 앱 시연 준비', 9, false, ['PAY-1', 'PAY-2'], 10],
] as TRow[]).map(([id, title, s, done, nodeIds, e, extra]) => ({ id, ownerId: ME, title, date: d(s), end: e === undefined ? null : d(e), done, nodeIds, ...extra }))
