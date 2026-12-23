import type { Channel, Message, Notification } from '@/domain/types'
import { projects } from './base'

const pm = (pid: string) => [...(projects.find((p) => p.id === pid)?.members ?? [])]
const ch = (c: Partial<Channel> & Pick<Channel, 'id' | 'type' | 'name'>): Channel =>
  ({ projectId: null, members: [], unread: 0, muted: false, hidden: false, ...c })
export const channels: Channel[] = [
  ch({ id: 'self', type: 'self', name: '나와의 대화', members: ['u1'] }),
  ch({ id: 'c1', type: 'channel', projectId: 'p1', name: 'nexus-general', members: pm('p1') }),
  ch({ id: 'c2', type: 'channel', projectId: 'p1', name: 'nexus-frontend', members: pm('p1'), unread: 2 }),
  ch({ id: 'c3', type: 'channel', projectId: 'p1', name: 'nexus-backend', members: pm('p1') }),
  ch({ id: 'c4', type: 'channel', projectId: 'p2', name: 'portal-general', members: pm('p2') }),
  ch({ id: 'th-NX-103', type: 'thread', projectId: 'p1', name: 'NX-103', nodeId: 'NX-103', members: pm('p1') }),
  ch({ id: 'th-NX-112', type: 'thread', projectId: 'p1', name: 'NX-112', nodeId: 'NX-112', members: pm('p1'), unread: 1 }),
  ch({ id: 'dm-u2', type: 'dm', name: '이서연', members: ['u1', 'u2'], unread: 1 }),
  ch({ id: 'dm-u3', type: 'dm', name: '박지훈', members: ['u1', 'u3'] }),
  ch({ id: 'g-lunch', type: 'group', name: '점심 메이트', members: ['u1', 'u2', 'u4', 'u5'] }),
  ch({ id: 'g-lead', type: 'group', name: '팀장 회의', members: ['u1', 'u3', 'u5'], unread: 2 }),
]

const at = (hm: string, dayOffset = 0) => { const x = new Date(); x.setDate(x.getDate() + dayOffset); const [h, m] = hm.split(':'); x.setHours(+h!, +m!, 0, 0); return x.toISOString() }
let n = 0
const m = (channelId: string, userId: string, time: string, text: string, extra: Partial<Message> = {}): Message =>
  ({ id: `m${++n}`, channelId, userId, at: at(time), text, files: [], replyTo: null, readBy: 3, ...extra })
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
]

export const notifications: Notification[] = [
  { id: 'n1', type: 'mention', text: '이서연님이 #nexus-frontend에서 회원님을 멘션했습니다', at: at('10:05'), read: false, target: { kind: 'room', id: 'c2' } },
  { id: 'n2', type: 'node', text: 'NX-103 상태가 리뷰로 변경되었습니다', at: at('09:30'), read: false, target: { kind: 'node', id: 'NX-103' } },
  { id: 'n3', type: 'assign', text: '박지훈님이 NX-112를 회원님에게 할당했습니다', at: at('08:00'), read: true, target: { kind: 'node', id: 'NX-112' } },
]
