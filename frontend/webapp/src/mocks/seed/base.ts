// 가짜 API 초기 데이터 (목업 mockup/js/data*.js 이식). 날짜는 오늘 기준 상대값
import type { IsoDate, Project, Sprint, Status, User } from '@/domain/types'

export const today = (): Date => { const d = new Date(); d.setHours(0, 0, 0, 0); return d }
export const iso = (d: Date): IsoDate =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const d = (offset: number): IsoDate => { const x = today(); x.setDate(x.getDate() + offset); return iso(x) }

// 로그인 사용자: probe (프로브)
export const ME = 'u1'
export const users: User[] = [
  { id: 'u1', loginId: 'probe', name: '프로브', role: 'admin', color: '#4f46e5' },
  { id: 'u2', loginId: 'seoyeon', name: '이서연', role: 'user', color: '#db2777' },
  { id: 'u3', loginId: 'jihoon', name: '박지훈', role: 'user', color: '#059669' },
  { id: 'u4', loginId: 'yuna', name: '최유나', role: 'user', color: '#d97706' },
  { id: 'u5', loginId: 'dohyun', name: '정도현', role: 'user', color: '#0891b2' },
]

const basic = (): Status[] => [{ id: 'todo', name: '할 일' }, { id: 'doing', name: '진행 중' }, { id: 'done', name: '완료', done: true }]
export const projects: Project[] = [
  { id: 'p1', key: 'NX', name: 'Nexus 플랫폼', pinned: true, members: ['u1', 'u2', 'u3', 'u4'], desc: '채팅 중심 협업 도구 Nexus Canvas 자체 개발 프로젝트',
    statuses: [{ id: 'todo', name: '할 일' }, { id: 'doing', name: '진행 중' }, { id: 'review', name: '리뷰' }, { id: 'done', name: '완료', done: true }] },
  { id: 'p2', key: 'POR', name: '사내 포털 개편', pinned: true, members: ['u1', 'u4', 'u5'], desc: '사내 포털 메인과 공지 게시판 UI 전면 개편',
    statuses: [{ id: 'backlog', name: '백로그' }, { id: 'dev', name: '개발' }, { id: 'qa', name: 'QA' }, { id: 'done', name: '완료', done: true }] },
  ...([['PAY', '모바일 결재', '전자결재 모바일 앱 1차 오픈'], ['HR', '인사 시스템 연동', '인사 DB와 계정 자동 동기화'],
    ['SEC', '보안 점검', '연간 취약점 점검 및 조치'], ['OPS', '서버 이중화', '주요 서비스 이중화 구성']] as const)
    .map(([key, name, desc], i): Project => ({ id: `p${i + 3}`, key, name, desc, pinned: false, members: ['u1', ['u2', 'u3', 'u4', 'u5'][i % 4]!], statuses: basic() })),
]

export const sprints: Sprint[] = [
  { id: 's1', projectId: 'p1', name: 'Sprint 1', start: d(-21), end: d(-8) },
  { id: 's2', projectId: 'p1', name: 'Sprint 2', start: d(-7), end: d(6) },
  { id: 's3', projectId: 'p1', name: 'Sprint 3', start: d(7), end: d(20) },
  { id: 's4', projectId: 'p2', name: 'Sprint 1', start: d(-5), end: d(8) },
]
