// 다른 사람이 이 노드를 옮기거나 편집하는 중이면 "이서연 이동 중", 둘 이상이면 "이서연 외 1명 편집 중". 내 것은 보이지 않는다
import { Move, PencilLine } from 'lucide-react'
import { useUsers } from '@/domain/api'
import { userById } from '@/domain/users'
import { usePresenceOf } from './usePresenceOf'
import s from './presence.module.css'

export function PresenceLabel({ nodeId, compact }: { nodeId: string; compact?: boolean }) {
  const users = useUsers().data ?? []
  const list = usePresenceOf(nodeId)
  if (!list.length) return null
  const first = list[0]!, edit = first.mode === 'EDIT'
  const who = `${userById(users, first.userId).name}${list.length > 1 ? ` 외 ${list.length - 1}명` : ''}`
  const text = `${who} ${edit ? '편집 중' : '이동 중'}`
  const Icon = edit ? PencilLine : Move
  return (
    <span className={edit ? s.edit : s.move} role="status" aria-label={text} title={text}>
      <Icon size={11} />{compact ? who : text}
    </span>
  )
}
