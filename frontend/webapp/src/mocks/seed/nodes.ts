import type { Node, Priority, Todo } from '@/domain/types'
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
]
export const nodes: Node[] = rows.map(([id, projectId, title, parentId, statusId, assigneeId, s, e, priority, desc], order) => ({
  id, projectId, title, parentId, statusId, assigneeId, priority, desc: desc ?? '', order,
  start: s === null ? null : d(s), due: e === null ? null : d(e),
}))

type TRow = [string, string, number, boolean, string[], number?]
export const todos: Todo[] = ([
  ['t1', '주간 회의 자료 정리', 0, false, []], ['t2', '컨텍스트 메뉴 시안 확인', 0, false, ['NX-104']],
  ['t3', '코드 리뷰 2건', 1, false, ['NX-112']], ['t4', '휴가 신청', 3, false, []],
  ['t5', '서버 점검 공지 확인', -1, true, []], ['t6', '포털 QA 시나리오 작성', 5, false, ['POR-3']],
  ['t7', '배포 체크리스트 검토', -2, false, []], ['t8', '채팅 UI 통합 테스트', 1, false, ['NX-103', 'NX-104', 'NX-105'], 4],
] as TRow[]).map(([id, title, s, done, nodeIds, e]) => ({ id, ownerId: ME, title, date: d(s), end: e === undefined ? null : d(e), done, nodeIds }))
