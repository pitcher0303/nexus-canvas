import type { Channel, Message, Notification } from '@/domain/types'
import { spaces } from './base'

const pm = (pid: string) => [...(spaces.find((p) => p.id === pid)?.members ?? [])]
const ch = (c: Partial<Channel> & Pick<Channel, 'id' | 'type' | 'name'>): Channel =>
  ({ spaceId: null, members: [], unread: 0, muted: false, hidden: false, ...c })
export const channels: Channel[] = [
  ch({ id: 'self', type: 'self', name: '나와의 대화', members: ['u1'] }),
  ch({ id: 'c1', type: 'channel', spaceId: 'p1', name: 'nexus-general', members: pm('p1') }),
  ch({ id: 'c2', type: 'channel', spaceId: 'p1', name: 'nexus-frontend', members: pm('p1'), unread: 2 }),
  ch({ id: 'c3', type: 'channel', spaceId: 'p1', name: 'nexus-backend', members: pm('p1') }),
  ch({ id: 'c4', type: 'channel', spaceId: 'p2', name: 'portal-general', members: pm('p2') }),
  ch({ id: 'th-NX-103', type: 'thread', spaceId: 'p1', name: 'NX-103', nodeId: 'NX-103', members: pm('p1') }),
  ch({ id: 'th-NX-112', type: 'thread', spaceId: 'p1', name: 'NX-112', nodeId: 'NX-112', members: pm('p1'), unread: 1 }),
  ch({ id: 'dm-u2', type: 'dm', name: '이서연', members: ['u1', 'u2'], unread: 1 }),
  ch({ id: 'dm-u3', type: 'dm', name: '박지훈', members: ['u1', 'u3'] }),
  ch({ id: 'g-lunch', type: 'group', name: '점심 메이트', members: ['u1', 'u2', 'u4', 'u5'] }),
  ch({ id: 'g-lead', type: 'group', name: '팀장 회의', members: ['u1', 'u3', 'u5'], unread: 2 }),
  // ── 테스트용 추가: 채널·스레드·1:1·그룹 ──
  ch({ id: 'c5', type: 'channel', spaceId: 'p1', name: 'nexus-design', members: pm('p1'), unread: 3 }),
  ch({ id: 'c6', type: 'channel', spaceId: 'p2', name: 'portal-dev', members: pm('p2') }),
  ch({ id: 'c7', type: 'channel', spaceId: 'p3', name: 'pay-general', members: pm('p3') }),
  ch({ id: 'th-NX-150', type: 'thread', spaceId: 'p1', name: 'NX-150', nodeId: 'NX-150', members: pm('p1'), unread: 2 }),
  ch({ id: 'th-NX-171', type: 'thread', spaceId: 'p1', name: 'NX-171', nodeId: 'NX-171', members: pm('p1'), closed: true }),
  ch({ id: 'th-POR-1', type: 'thread', spaceId: 'p2', name: 'POR-1', nodeId: 'POR-1', members: pm('p2') }),
  ch({ id: 'dm-u4', type: 'dm', name: '최유나', members: ['u1', 'u4'], unread: 1 }),
  ch({ id: 'dm-u5', type: 'dm', name: '정도현', members: ['u1', 'u5'], muted: true }),
  ch({ id: 'g-study', type: 'group', name: '프론트 스터디', members: ['u1', 'u2', 'u3', 'u4'] }),
]

const at = (hm: string, dayOffset = 0) => { const x = new Date(); x.setDate(x.getDate() + dayOffset); const [h, m] = hm.split(':'); x.setHours(+h!, +m!, 0, 0); return x.toISOString() }
let n = 0
const m = (channelId: string, userId: string, time: string, text: string, extra: Partial<Message> = {}): Message =>
  ({ id: `m${++n}`, channelId, userId, at: at(time), text, files: [], replyTo: null, readBy: 3, ...(userId === 'system' ? { kind: 'system' as const } : {}), ...extra })
export const messages: Message[] = [
  m('c1', 'u3', '09:12', '오늘 스탠드업은 10시에 진행합니다'),
  m('c1', 'u2', '09:15', '네 확인했습니다. #NX-103 리뷰 요청 드렸어요'),
  m('c1', 'u1', '09:20', '@이서연 확인해볼게요. 칸반 쪽은 #NX-110 진행 상황 공유 부탁드립니다'),
  m('c2', 'u2', '10:02', '컨텍스트 메뉴 시안 올렸습니다', { files: [{ id: 'f1', name: 'context-menu-v2.png', size: 290816, mime: 'image/png' }] }),
  m('c2', 'u4', '10:05', '@프로브 # 입력하면 최근에 본 노드가 먼저 나오면 좋겠어요'),
  m('c2', 'u1', '10:07', '좋네요. 그 내용 #NX-104 에 첨부해 둘게요'),
  m('c3', 'u3', '11:30', 'WebSocket 서버 부하 테스트 결과 50명 동시 접속 문제 없습니다'),
  m('c4', 'u5', '09:40', '포털 메인 시안 리뷰 일정 잡겠습니다'),
  m('th-NX-103', 'u2', '16:10', '채팅 UI 1차 구현 완료했습니다. 리뷰 부탁드려요'),
  m('th-NX-103', 'u1', '16:40', '메시지 hover 액션 위치만 조정하면 될 것 같아요'),
  m('th-NX-112', 'u1', '08:50', '드롭 시 컬럼 하이라이트 추가했습니다'),
  m('self', 'u1', '08:30', '**이번 주 메모**\n- #NX-112 리뷰 코멘트 정리\n- 포털 시안 피드백 다시 보기'),
  m('dm-u2', 'u2', '08:40', '오늘 오후 3시에 잠깐 시간 되세요?'),
  m('g-lead', 'u3', '09:00', '주간 보고 양식 바뀐 거 확인 부탁드립니다'),
  // ── 테스트용 추가 (어제·그제 메시지, 긴 메시지, 코드, 멘션, 노드 언급) ──
  m('c3', 'u3', '17:20', '배포 전 점검 항목 공유합니다', { at: at('17:20', -1) }),
  m('c3', 'u1', '17:35', [
    '**배포 체크리스트 (긴 메시지 전체 보기 확인용)**', '',
    '1. DB 마이그레이션 스크립트 리뷰 (#NX-151)', '2. 스테이징에서 전문 검색 인덱스 생성 시간 측정', '3. WebSocket 재연결 시나리오 확인',
    '4. 알림 메일 발송 큐 비우기', '5. 캐시 무효화 순서 확인', '6. 롤백 절차 문서 최신화', '7. 모니터링 대시보드 알림 임계값 점검 (#NX-170)',
    '8. 배포 공지 초안 작성', '9. 고객지원팀 공유', '10. 배포 후 30분 모니터링 당번 지정', '',
    '```sql', "CREATE INDEX CONCURRENTLY idx_message_tsv ON message USING GIN (tsv);", '```', '',
    '@박지훈 3번은 같이 보시죠. 나머지는 제가 정리해서 #NX-150 스레드에도 올려 둘게요.',
  ].join('\n'), { at: at('17:35', -1) }),
  m('c3', 'u3', '09:05', '좋습니다. 인덱스 생성은 야간에 돌리면 10분 안쪽입니다'),
  m('c5', 'u2', '13:10', '검색 결과 화면 시안 v1 올렸어요 #NX-152', { files: [{ id: 'f2', name: 'search-result-v1.fig', size: 1830000, mime: 'application/octet-stream' }] }),
  m('c5', 'u4', '13:22', '하이라이트 색은 노란색보다 브랜드 보라가 어떨까요?'),
  m('c5', 'u2', '13:25', '@프로브 의견 부탁드려요 🙏'),
  m('c6', 'u5', '14:00', '권한 매핑표 초안은 #POR-5 에 붙여 두었습니다'),
  m('c7', 'u2', '10:30', '결재 목록 무한 스크롤로 가는 걸로 정리했습니다 #PAY-1'),
  m('th-NX-150', 'u3', '15:00', '전문 검색은 PostgreSQL tsvector로 가고, 한글은 bigram으로 쪼개서 넣는 걸로 해 볼게요'),
  m('th-NX-150', 'u1', '15:12', '좋아요. 검색어 하이라이트는 서버에서 위치만 내려주면 프론트에서 그리겠습니다'),
  m('th-NX-150', 'u2', '15:40', '최근 검색어는 사용자별 10개까지만 저장하면 될 것 같아요'),
  m('th-NX-171', 'u3', '11:00', '알림 규칙 확정했습니다. 스레드 종료합니다', { at: at('11:00', -20) }),
  m('th-POR-1', 'u5', '10:15', '메인 배너 영역 높이 확정 필요합니다'),
  m('dm-u4', 'u4', '11:48', '내일 오전에 #NX-113 같이 볼 수 있을까요?'),
  m('dm-u5', 'u5', '18:02', '포털 일정 조정 건은 다음 주에 다시 이야기해요', { at: at('18:02', -2) }),
  m('g-study', 'u3', '19:30', '이번 주 스터디 주제: React 19 Actions와 낙관적 갱신', { at: at('19:30', -1) }),
  m('g-study', 'u2', '19:45', '자료는 공유 드라이브에 올려 둘게요', { at: at('19:45', -1) }),
]

export const notifications: Notification[] = [
  { id: 'n1', type: 'mention', text: '이서연님이 #nexus-frontend에서 회원님을 멘션했습니다', at: at('10:05'), read: false, target: { kind: 'room', id: 'c2' } },
  { id: 'n2', type: 'node', text: 'NX-103 상태가 리뷰로 변경되었습니다', at: at('09:30'), read: false, target: { kind: 'node', id: 'NX-103' } },
  { id: 'n3', type: 'assign', text: '박지훈님이 NX-112를 회원님에게 할당했습니다', at: at('08:00'), read: true, target: { kind: 'node', id: 'NX-112' } },
  // ── 테스트용 추가: 유형별 알림 ──
  { id: 'n4', type: 'mention', text: '이서연님이 #nexus-design에서 회원님을 멘션했습니다', at: at('13:25'), read: false, target: { kind: 'room', id: 'c5' } },
  { id: 'n5', type: 'thread', text: 'NX-150 스레드에 새 답글 2개', at: at('15:40'), read: false, target: { kind: 'thread', id: 'NX-150' } },
  { id: 'n6', type: 'due', text: 'NX-172 대시보드 화면 마감이 지났습니다', at: at('09:00'), read: false, target: { kind: 'node', id: 'NX-172' } },
  { id: 'n7', type: 'assign', text: '박지훈님이 NX-150을 회원님에게 할당했습니다', at: at('10:00', -3), read: true, target: { kind: 'node', id: 'NX-150' } },
  { id: 'n8', type: 'node', text: 'NX-171 알림 규칙 정의가 완료되었습니다', at: at('11:00', -20), read: true, target: { kind: 'node', id: 'NX-171' } },
]
