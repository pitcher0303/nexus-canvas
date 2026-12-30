// DueSoonCard: 허브 인사말 아래 (없으면 숨김). 내가 담당이고 3일 안에 마감인 노드 (마감 지난 것 포함, 모든 스페이스). 서버 알림(DUE)이 생기기 전에도 접속하면 바로 보인다
import { CalendarClock } from 'lucide-react'
import { useAllNodes, useMe, useSpaces } from '@/domain/api'
import { dueSoon } from '@/domain/dueSoon'
import { NodeRow } from '@/features/node/NodeRow'
import s from './home.module.css'

export function DueSoonCard() {
  const me = useMe().data
  const spaces = useSpaces().data ?? []
  const list = dueSoon(useAllNodes(), spaces, me?.id)
  if (!list.length) return null
  return (
    <section className={s.card} aria-label="마감 임박">
      <h3><span><CalendarClock size={15} className={s.hDue} />마감 임박</span><small>내 노드 · 3일 이내 · {list.length}개</small></h3>
      {list.slice(0, 6).map((n) => <NodeRow key={n.id} nodeId={n.id} showOwner={false} />)}
      {list.length > 6 && <small className={s.dueMore}>외 {list.length - 6}개</small>}
    </section>
  )
}
