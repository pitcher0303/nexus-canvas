// NodePage (/nodes/:nodeId): 돌아가기(어디서 왔는지 기억) + 빵부스러기 + 노드 내용 + 연결된 Todo
import { ArrowLeft, ListPlus } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { Button } from '@/design/Button'
import { EmptyState } from '@/design/display'
import { useFocuses } from '@/domain/api'
import { TodoRow } from '@/features/todo/TodoRow'
import { NodePeek } from './NodePeek'
import { useNodeActions } from './useNodeActions'
import { useNodeInfo } from './useNodeInfo'
import s from './NodePage.module.css'
import { useNodeKey } from './useNodeKey'

const BACK: Record<string, string> = { '/': '허브', '/canvas': '캔버스', '/timeline': '타임라인', '/focus': '포커스', '/chat': '채팅', '/spaces': '스페이스', '/notifications': '알림' }

export function NodePage() {
  const { nodeId = '' } = useParams()
  const from = (useLocation().state as { from?: string } | null)?.from
  const navigate = useNavigate()
  const info = useNodeInfo(nodeId)
  const actions = useNodeActions()
  const key = useNodeKey(nodeId)
  const focuses = (useFocuses().data ?? []).filter((t) => t.nodeIds.includes(nodeId))
  const backKey = from ? Object.keys(BACK).find((k) => (k === '/' ? from === '/' : from.startsWith(k))) : undefined
  return (
    <div className={s.page}>
      <div className={s.top}>
        <Button size="sm" variant="ghost" icon={ArrowLeft} onClick={() => (from ? navigate(from) : navigate(-1))}>
          {backKey ? `${BACK[backKey]}(으)로 돌아가기` : '돌아가기'}
        </Button>
        <nav className={s.crumbs} aria-label="위치">
          {info.space && <Link to="/spaces">{info.space.key} · {info.space.name}</Link>}
          {(info.node ? info.ancestors : []).map((a) => <span key={a.id}>› <Link to={`/nodes/${a.id}`} state={{ from }}>{a.key}</Link></span>)}
          <span>› <b>{key}</b></span>
        </nav>
      </div>
      {!info.node && !info.loading ? <EmptyState text="노드를 찾을 수 없어요" /> : (
        <div className={s.cols}>
          <section className={s.main}><NodePeek nodeId={nodeId} full /></section>
          <aside className={s.side} aria-label="연결된 Todo">
            <h3>연결된 Todo <span>{focuses.length}</span></h3>
            {focuses.length ? focuses.map((t) => <TodoRow key={t.id} todo={t} />) : <p className={s.none}>연결된 Todo가 없어요</p>}
            {info.node && <Button size="sm" icon={ListPlus} onClick={() => actions.addTodo(nodeId, info.node?.title ?? key)}>Todo로 추가…</Button>}
          </aside>
        </div>
      )}
    </div>
  )
}
