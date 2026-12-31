// 메시지 목록. 같은 사람이 같은 분에 연달아 보낸 메시지만 묶는다. 새 메시지가 오면 맨 아래로, 원글 이동 시 노란 강조
// room을 주면(채팅 화면) hover 동작 · 우클릭 메뉴 · 답장 원글 · 노드 스레드 링크가 붙는다
import { isSystemMessage } from '@/domain/messages'
import { format, parseISO } from 'date-fns'
import { Copy, Ellipsis, ExternalLink, Forward, Link2, ListPlus, Maximize2, MessagesSquare, Reply, SquarePlus, Trash2 } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, type MouseEvent } from 'react'
import { Avatar } from '@/design/display'
import { tagText } from '@/design/userTags'
import { cx } from '@/design/cx'
import { toast } from '@/design/toast'
import { qk, useAllNodes, useChannels, useHasOlder, useMe, useUsers } from '@/domain/api'
import { useChatActions } from '@/domain/chat'
import { nodeIdsInText } from '@/domain/todoRules'
import type { Message } from '@/domain/types'
import { FileList } from '@/features/files/FileList'
import { NodeChip } from '@/features/node/NodeChip'
import { useNodeActions } from '@/features/node/useNodeActions'
import { useTodoActions } from '@/features/todo/useTodoActions'
import { openMenu, useContextMenuStore, type MenuItem } from '@/shared/contextMenu'
import { Markdown } from '@/shared/Markdown'
import { mdPlain } from '@/shared/renderMarkdown'
import { openDialog } from '@/stores/dialogs'
import { roomName } from './room'
import { ThreadLink } from './ThreadLink'
import s from './chat.module.css'

/** 답장 원글로 스크롤하고 잠깐 노랗게 강조 */
function flashMessage(box: HTMLElement | null, id: string) {
  const el = box?.querySelector<HTMLElement>(`[data-message="${id}"]`)
  if (!el) { toast('원글이 목록에 없어요'); return }
  el.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
  el.classList.remove(s.flash!)
  void el.offsetWidth   // 애니메이션 다시 시작
  el.classList.add(s.flash!)
  window.setTimeout(() => el.classList.remove(s.flash!), 1700)
}

/** 긴 메시지: 12줄 또는 600자 넘으면 잘라서 보여 주고 [전체 보기] */
const isLong = (text: string) => text.length > 600 || text.split('\n').length > 12

const minute = (iso: string) => iso.slice(0, 16)

export interface RoomOptions { onReply: (m: Message) => void; highlight?: string | null; spaceId?: string | null; threadLinks?: boolean }

export function MessageList({ messages, compact, room }: { messages: Message[]; compact?: boolean; room?: RoomOptions }) {
  const users = useUsers().data ?? []
  const me = useMe().data
  const nodes = useNodeActions()
  const channels = useChannels().data ?? []
  const allNodes = useAllNodes()
  const nodeKeyOf = (id: string) => allNodes.find((n) => n.id === id)?.key ?? id   // 화면에는 번호(NX-104)
  const todo = useTodoActions()
  const chat = useChatActions()
  const qc = useQueryClient()
  const end = useRef<HTMLDivElement>(null)
  const box = useRef<HTMLDivElement>(null)
  // 맨 아래 메시지가 바뀔 때만 아래로 (이전 메시지를 앞에 붙일 때는 보던 자리를 지킨다)
  const lastId = useRef<string>(undefined)
  useEffect(() => {
    const last = messages.at(-1)?.id
    const appended = last !== lastId.current
    lastId.current = last
    if (appended && !room?.highlight) end.current?.scrollIntoView?.({ block: 'end' })
  }, [messages, room?.highlight])
  // 한 방의 목록이면 더 오래된 메시지를 받아 올 수 있다 (서버는 한 번에 50개씩)
  const channelId = room ? messages[0]?.channelId : undefined
  const hasOlder = useHasOlder(channelId ?? '')
  useEffect(() => {
    if (!room?.highlight) return
    box.current?.querySelector(`[data-message="${room.highlight}"]`)?.scrollIntoView?.({ block: 'center' })
  }, [room?.highlight, messages.length])
  // 대화 속 노드를 누르면 스레드 / 상세 중 고른다
  const onNode = (id: string, e: MouseEvent<HTMLElement>) => useContextMenuStore.getState().show({
    x: e.clientX, y: e.clientY + 6, title: nodeKeyOf(id),
    items: [{ icon: MessagesSquare, label: '스레드 열기', run: () => nodes.openThread(id) }, { icon: ExternalLink, label: '노드 상세', run: () => nodes.open(id) }],
  })
  // 만들고 나면 서버가 이 방에 "… 메시지로 NX-11 노드를 만들었습니다" 시스템 메시지를 남긴다 (originMessageId)
  // 실시간으로도 오지만, 만든 뒤 이 방 메시지를 다시 받아 시스템 메시지를 바로 보인다
  const makeNode = (m: Message) => openDialog('nodeCreate', {
    title: mdPlain(m.text, 60), desc: `> ${m.text.replace(/\n/g, '\n> ')}`, spaceId: room?.spaceId ?? undefined, originMessageId: m.id,
    onCreated: () => void qc.invalidateQueries({ queryKey: qk.messages(m.channelId) }),
  })
  const addTodo = (m: Message) => todo.openQuickAdd({ title: mdPlain(m.text, 60), nodeIds: nodeIdsInText(m.text) })
  const menuFor = (m: Message): MenuItem[] => [
    { icon: Reply, label: '답장', run: () => room?.onReply(m) },
    { icon: SquarePlus, label: '이 메시지로 노드 만들기', run: () => makeNode(m) },
    { icon: ListPlus, label: 'Todo로 추가…', run: () => addTodo(m) },
    { icon: Copy, label: '텍스트 복사', run: () => { void navigator.clipboard?.writeText(m.text); toast('복사했어요') } },
    { icon: Link2, label: '기존 노드에 연결…', run: () => openDialog('messageLink', m) },
    { icon: Forward, label: '다른 대화방에 공유…', run: () => openDialog('messageShare', m) },
    ...(m.userId === me?.id ? ['separator' as const, { icon: Trash2, label: '삭제', danger: true, run: () => void chat.deleteMessage(m.channelId, m.id) }] : []),
  ]
  // 노드를 처음 언급한 메시지 아래에만 스레드 링크
  const firstMention = new Map<string, string>()
  if (room?.threadLinks) for (const m of messages) for (const id of nodeIdsInText(m.text)) if (!firstMention.has(id)) firstMention.set(id, m.id)

  return (
    <div ref={box} className={cx(s.list, compact && s.compact)}>
      {channelId && hasOlder && <button type="button" className={s.older} onClick={() => void chat.loadOlder(channelId)}>이전 메시지 더 보기</button>}
      {messages.map((m, i) => {
        // 시스템 메시지도 노드 언급(#[NX-11](id))은 눌러 볼 수 있게 그린다 (메시지로 노드를 만들었을 때 등)
        if (isSystemMessage(m)) return <div key={m.id} className={s.system}>{m.text.includes('#[') ? <Markdown source={m.text} onNodeClick={onNode} className={s.systemMd} /> : m.text}</div>
        if (m.deleted) return <div key={m.id} className={s.system} data-message={m.id}>삭제된 메시지입니다</div>
        const prev = messages[i - 1]
        const grouped = !!prev && prev.userId === m.userId && minute(prev.at) === minute(m.at) && !m.replyTo
        const user = users.find((u) => u.id === m.userId)
        const mine = m.userId === me?.id
        const orig = m.replyTo ? messages.find((x) => x.id === m.replyTo) : undefined
        const links = [...firstMention].filter(([, mid]) => mid === m.id).map(([id]) => id)
        return (
          <div key={m.id} className={cx(s.msg, mine && s.mine, grouped && s.grouped, room?.highlight === m.id && s.hl)} data-message={m.id}
            onContextMenu={room ? (e) => openMenu(e, menuFor(m), `${user?.name ?? ''} · ${format(parseISO(m.at), 'HH:mm')}`) : undefined}>
            {!grouped && !mine && <Avatar user={user ?? { name: '?', color: '#9ca3af' }} size={compact ? 26 : 32} />}
            <div className={s.bubbleCol}>
              {!grouped && <div className={s.who}>{!mine && <b>{user?.name ?? '알 수 없음'}</b>}{!mine && tagText(user) && <span className={s.whoTag} title={(user?.tags ?? []).map((t) => `#${t}`).join(' ')}>{tagText(user)}</span>}<time>{format(parseISO(m.at), 'HH:mm')}</time></div>}
              {m.fromThreadNodeId && <div className={s.from}>{nodeKeyOf(m.fromThreadNodeId)} 스레드에서 보낸 답글</div>}
              {m.sharedFrom && (
                <div className={s.from}>
                  <Forward size={11} /> {users.find((u) => u.id === m.sharedFrom!.userId)?.name ?? ''}님의 메시지 공유 · {roomName(channels.find((c) => c.id === m.sharedFrom!.channelId), users, me?.id)} · {format(parseISO(m.sharedFrom.at), 'M/d HH:mm')}
                </div>
              )}
              {orig && (
                <button type="button" className={s.replyRef} onClick={() => flashMessage(box.current, orig.id)}>
                  <b>{users.find((u) => u.id === orig.userId)?.name}</b> {orig.deleted ? '삭제된 메시지' : mdPlain(orig.text, 40)}
                </button>
              )}
              <div className={cx(s.bubble, m.sharedFrom && s.shared)}>
                {/* 긴 메시지는 채팅 안에서 늘리지 않고 일정 높이에서 자른 뒤 [전체 보기] 창으로 */}
                <div className={cx(isLong(m.text) && s.clip)}>
                  <Markdown source={m.text} meName={me?.name} onNodeClick={onNode} />
                </div>
                {isLong(m.text) && (
                  <button type="button" className={s.fullBtn} onClick={() => openDialog('messageView', m)}>
                    <Maximize2 size={12} />전체 보기 <small>{m.text.split('\n').length}줄 · {m.text.length.toLocaleString()}자</small>
                  </button>
                )}
                <FileList files={m.files} />
              </div>
              {!!m.linkedNodeIds?.length && (
                <div className={s.linked} aria-label="연결된 노드">
                  <Link2 size={12} />{m.linkedNodeIds.map((id) => <NodeChip key={id} nodeId={id} />)}
                </div>
              )}
              {links.map((id) => <ThreadLink key={id} nodeId={id} />)}
            </div>
            {room && (
              <div className={s.hover}>
                <button type="button" aria-label="답장" data-hint="답장" onClick={() => room.onReply(m)}><Reply size={14} /></button>
                <button type="button" aria-label="이 메시지로 노드 만들기" data-hint="노드 생성" onClick={() => makeNode(m)}><SquarePlus size={14} /></button>
                <button type="button" aria-label="Todo로 추가" data-hint="Todo" onClick={() => addTodo(m)}><ListPlus size={14} /></button>
                <button type="button" aria-label="기존 노드에 연결" data-hint="노드에 연결" onClick={() => openDialog('messageLink', m)}><Link2 size={14} /></button>
                <button type="button" aria-label="다른 대화방에 공유" data-hint="공유" onClick={() => openDialog('messageShare', m)}><Forward size={14} /></button>
                <button type="button" aria-label="메시지 메뉴" onClick={(e) => openMenu(e, menuFor(m), '메시지')}><Ellipsis size={14} /></button>
              </div>
            )}
          </div>
        )
      })}
      <div ref={end} />
    </div>
  )
}
