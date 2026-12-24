// RoomContextMenu 항목: 대화 열기 · 읽음 · 멤버 · 초대 · 이름 변경 · 알림 끄기/켜기 · 나가기(1:1·나와의 대화는 숨기기)
import { BellOff, BellRing, CheckCheck, Eye, EyeOff, LogOut, MessageSquare, Pencil, UserPlus, Users } from 'lucide-react'
import { create } from 'zustand'
import type { Channel } from '@/domain/types'
import type { useChatActions } from '@/domain/chat'
import { toast } from '@/design/toast'
import type { MenuItem } from '@/shared/contextMenu'
import { openRoom } from '@/shared/openRoom'

/** 대화방 창 상태: 멤버 보기/초대 · 이름 변경 · 새 대화 */
interface RoomDialogs { members: { id: string; invite?: boolean } | null; rename: string | null; newChat: boolean }
export const useRoomDialogs = create<RoomDialogs>()(() => ({ members: null, rename: null, newChat: false }))

type Chat = ReturnType<typeof useChatActions>

export function roomMenuItems(chat: Chat, c: Channel, meId: string, opts: { fromList?: boolean } = {}): MenuItem[] {
  const personal = c.type === 'self' || c.type === 'dm'
  const items: MenuItem[] = []
  if (opts.fromList) items.push({ icon: MessageSquare, label: '대화 열기', run: () => openRoom(c.id) })
  items.push({ icon: CheckCheck, label: '읽음으로 표시', disabled: !c.unread, run: () => void chat.markRead(c.id) })
  if (c.type !== 'self') {
    items.push({ icon: Users, label: '멤버 보기', run: () => useRoomDialogs.setState({ members: { id: c.id } }) })
    items.push({ icon: UserPlus, label: c.type === 'dm' ? '사람 추가해 그룹 만들기' : '초대', run: () => useRoomDialogs.setState({ members: { id: c.id, invite: true } }) })
  }
  if (c.type === 'group' || c.type === 'channel') items.push({ icon: Pencil, label: '이름 변경', run: () => useRoomDialogs.setState({ rename: c.id }) })
  items.push(c.muted
    ? { icon: BellRing, label: '알림 켜기', run: () => void chat.updateRoom(c.id, { muted: false }) }
    : { icon: BellOff, label: '알림 끄기', run: () => void chat.updateRoom(c.id, { muted: true }) })
  items.push('separator')
  if (personal && c.hidden) {
    items.push({ icon: Eye, label: '다시 보이기', run: () => void chat.updateRoom(c.id, { hidden: false }) })
  } else if (personal) {
    items.push({ icon: EyeOff, label: '숨기기', run: () => { void chat.updateRoom(c.id, { hidden: true }); toast('대화를 숨겼어요', { action: { label: '되돌리기', run: () => void chat.updateRoom(c.id, { hidden: false }) } }) } })
  } else {
    items.push({ icon: LogOut, label: '나가기', danger: true, run: () => {
      const before = c.members
      void chat.setRoomMembers(c.id, c.members.filter((m) => m !== meId))
      toast('대화방에서 나갔어요', { action: { label: '되돌리기', run: () => void chat.setRoomMembers(c.id, before) } })
    } })
  }
  return items
}
