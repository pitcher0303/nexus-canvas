// 대화방 표시 도우미: 유형별 아이콘·이름
import { Hash, MessageSquare, NotebookPen, User, Users } from 'lucide-react'
import type { Channel, User as UserT } from '@/domain/types'

export const roomIcon = (c?: Channel) =>
  c?.type === 'channel' ? Hash : c?.type === 'dm' ? User : c?.type === 'group' ? Users : c?.type === 'self' ? NotebookPen : MessageSquare

/** 채널은 #이름, 1:1은 상대 이름, 나와의 대화는 '나와의 대화' */
export function roomName(c?: Channel, users: UserT[] = [], meId?: string) {
  if (!c) return '대화방'
  if (c.type === 'channel') return `#${c.name}`
  if (c.type === 'dm') return users.find((u) => u.id !== meId && c.members.includes(u.id))?.name ?? c.name
  if (c.type === 'self') return '나와의 대화'
  return c.name
}
