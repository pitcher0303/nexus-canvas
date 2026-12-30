// DueSoonCard: 허브 맨 위. 내가 담당이고 3일 안에 마감인 노드 (마감 지난 것 포함, 모든 스페이스). 서버 알림(DUE)이 생기기 전에도 접속하면 바로 보인다
import { CalendarClock } from 'lucide-react'
import { DueLabel } from '@/design/display'
import { useAllNodes, useMe, useSpaces } from '@/domain/api'
import { dueSoon } from '@/domain/dueSoon'
import { NodeRow } from '@/features/node/NodeRow'
import s from './home.module.css'

export function DueSoonCard() {
  const me = useMe().data
  const spaces = useSpaces().data ?? []
  const list = dueSoon(useAllNodes(), spaces, me?.id)
  return (
    <section className={s.dueCard} aria-label="마감 임박">
      <h3><CalendarClock size={15} />마감 임박 <small>내 노드 · 3일 이내</small><b className={s.dueCount}>{list.length}</b></h3>
      {list.length
        ? <div className={s.dueRows}>{list.slice(0, 6).map((n) => <div key={n.id} className={s.dueRow}><DueLabel due={n.due} /><NodeRow nodeId={n.id} showOwner={false} /></div>)}</div>
        : <p className={s.dueNone}>3일 안에 마감인 내 노드가 없어요</p>}
      {list.length > 6 && <small className={s.dueMore}>외 {list.length - 6}개</small>}
    </section>
  )
}
