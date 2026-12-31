// NodePeek: 미리보기 패널 안의 노드 내용 (docs/nexus-canvas-web/old/react-spec/04-node.md)
import { isSystemMessage } from '@/domain/messages'
import { differenceInCalendarDays, format, parseISO } from 'date-fns'
import { CalendarDays, ChartGantt, ChartPie, Ellipsis, FileText, Flag, ListPlus, Maximize2, MessagesSquare, Network, Pencil, User as UserIcon, Zap } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { useNavigate } from 'react-router'
import { Button, IconButton } from '@/design/Button'
import { EmptyState, ProgressBar } from '@/design/display'
import { DateInput, Select } from '@/design/inputs'
import { nameWithTags } from '@/design/userTags'
import { useChannels, useMessages, useUsers } from '@/domain/api'
import { useChatActions } from '@/domain/chat'
import { openThread } from '@/shared/openThread'
import type { Priority } from '@/domain/types'
import { openMenu } from '@/shared/contextMenu'
import { Markdown } from '@/shared/Markdown'
import { MarkdownEditor } from '@/shared/MarkdownEditor'
import { usePresenceSignal } from '@/shared/presenceSignal'
import { isPickable } from '@/domain/users'
import { useUiStore } from '@/stores/ui'
import { NodeActivity } from './NodeActivity'
import { PresenceLabel } from './PresenceLabel'
import { NodeFiles } from './NodeFiles'
import { nodeMenuItems } from './nodeMenu'
import { NodeTree } from './NodeTree'
import { useNodeActions } from './useNodeActions'
import { useNodeInfo } from './useNodeInfo'
import s from './NodePeek.module.css'

const PRIO: [Priority, string][] = [['high', '높음'], ['mid', '보통'], ['low', '낮음']]

/** 스레드 상태: 없음 / 진행 중(답글 수·안 읽음·마지막 시각) / 종료됨. 버튼으로 열기·시작 */
function ThreadStatus({ nodeId }: { nodeId: string }) {
  const th = (useChannels().data ?? []).find((c) => c.type === 'thread' && c.nodeId === nodeId)
  const replies = (useMessages(th?.id ?? '').data ?? []).filter((m) => !isSystemMessage(m))
  const chat = useChatActions()
  if (!th) return (
    <span className={s.thStat}>
      <i className={s.thNone} />스레드 없음
      <Button size="sm" variant="ghost" onClick={() => void chat.ensureThread(nodeId).then(() => openThread(nodeId))}>시작하기</Button>
    </span>
  )
  const last = replies.at(-1)
  return (
    <span className={s.thStat}>
      <i className={th.closed ? s.thClosed : s.thOpen} />
      <b>{th.closed ? '종료됨' : '진행 중'}</b>
      <span className={s.muted}>답글 {replies.length}{last ? ` · 마지막 ${format(parseISO(last.at), 'M/d HH:mm')}` : ''}</span>
      {!!th.unread && <span className={s.thUnread}>안 읽음 {th.unread}</span>}
      <Button size="sm" variant="ghost" onClick={() => openThread(nodeId)}>열기</Button>
    </span>
  )
}

/** full = 노드 화면(/nodes/:id)에서 쓸 때 (전체 화면 버튼 숨김) */
export function NodePeek({ nodeId, full }: { nodeId: string; full?: boolean }) {
  const info = useNodeInfo(nodeId)
  const actions = useNodeActions()
  const users = useUsers().data ?? []
  const familyFocus = useUiStore((st) => st.familyFocus)
  const navigate = useNavigate()
  const [editDesc, setEditDesc] = useState<string | null>(null)
  // 설명을 고치는 동안 다른 사람 화면에 "편집 중" (열어 보기만 하는 것은 알리지 않는다)
  usePresenceSignal(info.space?.id, info.node?.id, 'EDIT', editDesc !== null)
  if (!info.node) return <EmptyState text={info.loading ? '불러오는 중…' : '노드를 찾을 수 없어요'} />
  const { node, space } = info
  const days = node.start && node.due ? differenceInCalendarDays(parseISO(node.due), parseISO(node.start)) + 1 : null
  return (
    <div className={s.peek}>
      <div className={s.head}>
        <span className={s.path}>
          <span>{space.key}</span>
          {info.ancestors.map((a) => <button key={a.id} type="button" onClick={() => actions.open(a.id)}>› {a.key}</button>)}
          <b>› {node.key}</b>
          <PresenceLabel nodeId={node.id} />
        </span>
        <Button size="sm" icon={ListPlus} onClick={() => actions.addTodo(node.id, node.title)}>Todo로 추가</Button>
        <IconButton icon={MessagesSquare} label="노드 스레드" onClick={() => actions.openThread(node.id)} />
        <IconButton icon={Ellipsis} label="노드 메뉴" onClick={(e) => openMenu(e, nodeMenuItems(actions, node, space, info.nodes, familyFocus), `${node.key} ${node.title}`)} />
        {!full && <IconButton icon={Maximize2} label="전체 화면" onClick={() => { useUiStore.getState().closePeek(); navigate(`/nodes/${node.id}`, { state: { from: location.pathname } }) }} />}
      </div>
      <h2 className={s.title}>{node.title}</h2>
      <dl className={s.meta}>
        <dt><Zap size={13} />상태</dt>
        <dd><Select aria-label="상태" className={s.pill} value={node.stageId} onChange={(e) => void actions.setStage(node.id, e.target.value)} style={{ '--c': info.statusColor } as CSSProperties}>
          {space.stages.map((st) => <option key={st.id} value={st.id}>{st.name}</option>)}
        </Select></dd>
        <dt><UserIcon size={13} />담당자</dt>
        <dd><Select aria-label="담당자" value={node.assigneeId ?? ''} onChange={(e) => void actions.update(node.id, { assigneeId: e.target.value || null })}>
          <option value="">담당자 없음</option>
          {/* 퇴사자는 고를 수 없다. 지금 담당자가 퇴사자면 "(퇴사)"를 붙여 그대로 보인다 */}
          {users.filter((u) => (space.members.includes(u.id) && isPickable(u)) || u.id === node.assigneeId).map((u) => <option key={u.id} value={u.id}>{nameWithTags(u, 2)}</option>)}
        </Select></dd>
        <dt><Flag size={13} />우선순위</dt>
        <dd><Select aria-label="우선순위" value={node.priority} onChange={(e) => void actions.update(node.id, { priority: e.target.value as Priority })}>
          {PRIO.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select></dd>
        <dt><CalendarDays size={13} />기간</dt>
        <dd className={s.period}>
          <DateInput aria-label="시작" value={node.start ?? ''} onChange={(e) => void actions.setPeriod(node.id, e.target.value || null, node.due)} />
          <span>→</span>
          <DateInput aria-label="마감" value={node.due ?? ''} onChange={(e) => void actions.setPeriod(node.id, node.start, e.target.value || null)} />
          <span className={s.muted}>{days ? `${days}일` : '일정 없음'}</span>
        </dd>
        <dt><MessagesSquare size={13} />스레드</dt>
        <dd><ThreadStatus nodeId={node.id} /></dd>
        <dt><ChartGantt size={13} />스프린트</dt>
        <dd className={s.muted}>{info.sprint?.name ?? '백로그'} <small>(시작일 기준)</small></dd>
        {info.progress !== null && <><dt><ChartPie size={13} />진행률</dt><dd><ProgressBar value={info.progress} width={140} /></dd></>}
      </dl>

      <section className={s.sec}>
        <h3><FileText size={14} className={s.hIc} />상세 내용 {editDesc === null && <IconButton icon={Pencil} size="sm" label="편집" onClick={() => setEditDesc(node.desc)} />}</h3>
        {editDesc !== null ? (
          <>
            <MarkdownEditor value={editDesc} onChange={setEditDesc} rows={8} />
            <div className={s.row}>
              <Button size="sm" variant="ghost" onClick={() => setEditDesc(null)}>취소</Button>
              <Button size="sm" variant="primary" onClick={() => { void actions.update(node.id, { desc: editDesc }); setEditDesc(null) }}>저장</Button>
            </div>
          </>
        ) : node.desc.trim() ? <Markdown source={node.desc} onNodeClick={(id) => actions.open(id)} /> : <p className={s.muted}>내용이 없어요</p>}
      </section>

      <NodeFiles node={node} />

      <section className={s.sec}>
        <h3><Network size={14} className={s.hIc} />연결 구조</h3>
        {info.root && <NodeTree rootId={info.root.id} currentId={node.id} nodes={info.nodes} space={space} />}
      </section>
      <NodeActivity node={node} />
    </div>
  )
}
