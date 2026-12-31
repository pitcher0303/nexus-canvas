// ChatSidePanel (스레드가 닫혀 있을 때 오른쪽): 이 대화의 노드·스레드 카드 + 사용 안내
import { isSystemMessage } from '@/domain/messages'
import { ExternalLink, MessagesSquare } from 'lucide-react'
import type { MouseEvent } from 'react'
import { cx } from '@/design/cx'
import { Avatar, StatusBadge } from '@/design/display'
import { useChannels, useMessages, useUsers } from '@/domain/api'
import { nodeIdsInText } from '@/domain/todoRules'
import { NodeTarget } from '@/features/node/NodeTarget'
import { useNodeActions } from '@/features/node/useNodeActions'
import { useNodeInfo } from '@/features/node/useNodeInfo'
import { useContextMenuStore } from '@/shared/contextMenu'
import s from './chatPage.module.css'
import { useNodeKey } from '@/features/node/useNodeKey'

export function ChatSidePanel({ channelId }: { channelId: string }) {
  const messages = useMessages(channelId).data ?? []
  const ids = [...new Set(messages.flatMap((m) => nodeIdsInText(m.text)))]
  return (
    <aside className={s.sidePanel} aria-label="이 대화의 노드">
      <h3>이 대화의 노드 · 스레드</h3>
      {ids.map((id) => <NodeThreadCard key={id} nodeId={id} />)}
      {!ids.length && <p className={s.none}>대화에서 #노드를 언급하면 여기에 모입니다</p>}
      <div className={s.tips}>
        <b>스레드란?</b>
        <p>노드 하나에 대한 대화만 모은 곳입니다. 답글은 노드 활동 기록에도 남고, 노드가 완료되면 자동으로 종료됩니다.</p>
        <p><kbd>#</kbd> 노드 · <kbd>@</kbd> 멤버 · <kbd>/</kbd> 명령(/todo, /node, /thread)</p>
      </div>
    </aside>
  )
}

function NodeThreadCard({ nodeId }: { nodeId: string }) {
  const info = useNodeInfo(nodeId)
  const actions = useNodeActions()
  const key = useNodeKey(nodeId)
  const users = useUsers().data ?? []
  const th = (useChannels().data ?? []).find((c) => c.type === 'thread' && c.nodeId === nodeId)
  const replies = (useMessages(th?.id ?? '').data ?? []).filter((m) => !isSystemMessage(m)).length
  const assignee = info.node && users.find((u) => u.id === info.node.assigneeId)
  // 카드 클릭 = 스레드 열기 / 노드 상세 중 고르는 메뉴, 우클릭 = 노드 메뉴(NodeTarget)
  const pick = (e: MouseEvent) => useContextMenuStore.getState().show({
    x: e.clientX, y: e.clientY + 6, title: key,
    items: [{ icon: MessagesSquare, label: '스레드 열기', run: () => actions.openThread(nodeId) }, { icon: ExternalLink, label: '노드 상세', run: () => actions.open(nodeId) }],
  })
  return (
    <NodeTarget nodeId={nodeId} context="list" className={s.ntCard} onPrimary={() => undefined} extra={{ onClick: pick }}>
      <div className={s.ntTop}><b>{key}</b>{info.node && <StatusBadge name={info.status?.name ?? ''} color={info.statusColor} />}</div>
      <div className={s.ntTitle}>{info.node?.title ?? '없는 노드'}</div>
      <div className={s.ntMeta}>
        {assignee && <Avatar user={assignee} size={18} />}
        {/* 스레드 상태를 한눈에: 없음(점선) / 진행 중(초록) / 종료됨(회색) */}
        <span className={cx(s.thPill, !th ? s.thPillNone : th.closed ? s.thPillClosed : s.thPillOpen)}>
          {!th ? '스레드 없음' : th.closed ? `종료됨 · 답글 ${replies}` : `스레드 진행 중 · 답글 ${replies}`}
        </span>
        {!!th?.unread && <i>{th.unread}</i>}
      </div>
    </NodeTarget>
  )
}
