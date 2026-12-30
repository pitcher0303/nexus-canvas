// 가짜 API 초기 데이터 (목업 mockup/js/data*.js 이식). 날짜는 오늘 기준 상대값
import type { IsoDate, Space, Sprint, Stage, User } from '@/domain/types'

export const today = (): Date => { const d = new Date(); d.setHours(0, 0, 0, 0); return d }
export const iso = (d: Date): IsoDate =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const d = (offset: number): IsoDate => { const x = today(); x.setDate(x.getDate() + offset); return iso(x) }

// 로그인 사용자: probe (프로브)
export const ME = 'u1'
export const users: User[] = [
  { id: 'u1', loginId: 'probe', name: '프로브', role: 'admin', color: '#4f46e5', tags: ['플랫폼팀'] },
  { id: 'u2', loginId: 'seoyeon', name: '이서연', role: 'user', color: '#db2777', tags: ['선임', '프론트엔드', 'UI'] },
  { id: 'u3', loginId: 'jihoon', name: '박지훈', role: 'user', color: '#059669', tags: ['백엔드', '인프라'] },
  { id: 'u4', loginId: 'yuna', name: '최유나', role: 'user', color: '#d97706', tags: ['디자인'] },
  { id: 'u5', loginId: 'dohyun', name: '정도현', role: 'user', color: '#0891b2', tags: ['포털', 'PM', '기획', '결재'] },
  // 동명이인 예시: 태그로 구분
  { id: 'u6', loginId: 'seoyeon2', name: '이서연', role: 'user', color: '#7c3aed', tags: ['모바일 결재', '신입'] },
  // 퇴사자 예시: 목록·옛 기록에는 "(퇴사)"로 보이고 고르는 목록에서는 빠진다
  { id: 'u7', loginId: 'minjae', name: '한민재', role: 'user', color: '#64748b', tags: ['QA'], active: false },
]

const basic = (): Stage[] => [{ id: 'todo', name: '할 일' }, { id: 'doing', name: '진행 중' }, { id: 'done', name: '완료', done: true }]
export const spaces: Space[] = [
  { id: 'p1', key: 'NX', name: 'Nexus 플랫폼', pinned: true, members: ['u1', 'u2', 'u3', 'u4'], desc: '채팅 중심 협업 도구 Nexus Canvas 자체 개발 프로젝트',
    stages: [{ id: 'todo', name: '할 일' }, { id: 'doing', name: '진행 중' }, { id: 'review', name: '리뷰' }, { id: 'done', name: '완료', done: true }] },
  { id: 'p2', key: 'POR', name: '사내 포털 개편', pinned: true, members: ['u1', 'u4', 'u5'], desc: '사내 포털 메인과 공지 게시판 UI 전면 개편',
    stages: [{ id: 'backlog', name: '백로그' }, { id: 'dev', name: '개발' }, { id: 'qa', name: 'QA' }, { id: 'done', name: '완료', done: true }] },
  ...([['PAY', '모바일 결재', '전자결재 모바일 앱 1차 오픈'], ['HR', '인사 시스템 연동', '인사 DB와 계정 자동 동기화'],
    ['SEC', '보안 점검', '연간 취약점 점검 및 조치'], ['OPS', '서버 이중화', '주요 서비스 이중화 구성']] as const)
    .map(([key, name, desc], i): Space => ({ id: `p${i + 3}`, key, name, desc, pinned: false, members: ['u1', ['u2', 'u3', 'u4', 'u5'][i % 4]!, ...(i === 0 ? ['u6'] : [])], stages: basic() })),
]

export const sprints: Sprint[] = [
  { id: 's1', spaceId: 'p1', name: 'Sprint 1', start: d(-21), end: d(-8) },
  { id: 's2', spaceId: 'p1', name: 'Sprint 2', start: d(-7), end: d(6) },
  { id: 's3', spaceId: 'p1', name: 'Sprint 3', start: d(7), end: d(20) },
  { id: 's4', spaceId: 'p2', name: 'Sprint 1', start: d(-5), end: d(8) },
  // 테스트용: 이름이 긴 스프린트, 먼 미래 스프린트
  { id: 's5', spaceId: 'p1', name: 'Sprint 4 · 검색 고도화와 모바일 대응 준비 (긴 이름 확인용)', start: d(21), end: d(34) },
  { id: 's6', spaceId: 'p2', name: 'Sprint 2', start: d(9), end: d(22) },
  { id: 's7', spaceId: 'p3', name: '1차 오픈', start: d(-8), end: d(9) },
]
