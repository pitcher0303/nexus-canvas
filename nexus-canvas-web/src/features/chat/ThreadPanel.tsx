// ThreadPanel: 노드 스레드. 채팅 옆 패널(side)과 작은 창(window)이 같은 컴포넌트 (docs/nexus-canvas-web/old/react-spec/06-chat.md)
import { Check, FileText, Megaphone, MessageCircle, Minus, MessagesSquare, X } from 'lucide-react'
import { useEffect, useState, type PointerEventHandler } from 'react'
import { Button, IconButton } from '@/design/Button'
import { cx } from '@/design/cx'
import { Avatar, DueLabel } from '@/design/display'
import { useQueries } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { fetchMessagePage, qk, searchMessages, useChannels, useMessages } from '@/domain/api'
import { childrenOf } from '@/domain/nodeRules'
import { useChatActions } from '@/domain/chat'
import { NodeStatusBadge } from '@/features/node/NodeChip'
import { useNodeActions } from '@/features/node/useNodeActions'
import { useNodeInfo } from '@/features/node/useNodeInfo'
import { useViewState } from '@/stores/viewState'
import { MessageList } from './MessageList'
import { ThreadFamily } from './ThreadFamily'
import { SimpleComposer } from './SimpleComposer'
import s from './chat.module.css'
import { useNodeKey } from '@/features/node/useNodeKey'

export interface ThreadPanelProps { nodeId: string; variant: 'side' | 'window'; onClose?: () => void; onMinimize?: () => void; onHeadPointerDown?: PointerEventHandler; onHeadDoubleClick?: () => void }

export function ThreadPanel({ nodeId, variant, onClose, onMinimize, onHeadPointerDown, onHeadDoubleClick }: ThreadPanelProps) {
  const chat = useChatActions()
  const nodeActions = useNodeActions()
  const info = useNodeInfo(nodeId)
  const channelsQ = useChannels()
  const nodeKey = useNodeKey(nodeId)
  const channels = channelsQ.data ?? []
  // 스레드는 열기만으로 만들지 않는다. 없으면 [스레드 시작하기]를 눌러야 서버에 생긴다
  const channel = channels.find((c) => c.type === 'thread' && c.nodeId === nodeId)
  const [starting, setStarting] = useState(false)
  const start = async () => { setStarting(true); try { await chat.ensureThread(nodeId) } finally { setStarting(false) } }
  const messages = useMessages(channel?.id ?? '').data ?? []
  // 스레드를 열어 보면 읽음 (대화방·작은 창과 같다). 서버는 이 스레드를 가리키는 안 읽은 알림도 읽음으로 바꾼다
  useEffect(() => { if (channel) void chat.markRead(channel.id) }, [channel?.id, messages.length]) // eslint-disable-line react-hooks/exhaustive-deps
  const spaceChannel = channels.find((c) => c.type === 'channel' && c.spaceId === info.space?.id)
  const [alsoTo, setAlsoTo] = useState(false)
  // [이 노드만 / 상위·하위 포함]은 다른 노드 스레드로 옮겨 가도 유지
  const [scope, setScope] = useViewState<'self' | 'family'>('thread:scope', 'self')
  // [상위·하위 포함]: 가족 노드 스레드의 메시지를 시각순으로 섞고, 메시지마다 출처 노드를 머리에 붙인다
  const family = info.node ? [...info.ancestors.map((a) => a.id), nodeId, ...childrenOf(info.nodes, nodeId).map((k) => k.id)] : [nodeId]
  const familyThreads = channels.filter((c) => c.type === 'thread' && c.nodeId && family.includes(c.nodeId))
  const familyMessages = useQueries({
    queries: familyThreads.map((c) => ({ queryKey: qk.messages(c.id), queryFn: () => fetchMessagePage(c.id).then((p) => p.messages), enabled: scope === 'family' })),
    // 출처 노드는 번호(NX-104)로 보여 준다
    combine: (rs) => rs.flatMap((r, i) => (r.data ?? []).map((m) => (familyThreads[i]!.nodeId === nodeId ? m : { ...m, text: `**↳ ${info.nodes.find((n) => n.id === familyThreads[i]!.nodeId)?.key ?? ''}** ${m.text}` }))),
  }).sort((a, b) => a.at.localeCompare(b.at))
  const closed = !!channel?.closed
  const navigate = useNavigate()
  /** 노드를 처음 언급한 채널(없으면 프로젝트 첫 채널)로 가서 원글 강조, 스레드는 옆에 유지 */
  const showInRoom = async () => {
    // 서버는 노드 언급을 #[번호](노드 ID)로 저장하므로 그 꼴로 찾는다. 손으로 친 #번호(저장 전 글·가짜 API)도 같이 찾는다
    const key = nodeKey
    const found = await Promise.all([`#[${key}](${nodeId})`, `#${key}`].map((q) => searchMessages(q).catch(() => [])))
    const hits = [...new Map(found.flat().map((m) => [m.id, m])).values()]
    const first = hits.filter((m) => channels.find((c) => c.id === m.channelId)?.type !== 'thread').sort((a, b) => a.at.localeCompare(b.at))[0]
    const cid = first?.channelId ?? spaceChannel?.id
    if (!cid) return
    onMinimize?.()
    navigate(`/chat/${cid}?thread=${nodeId}${first ? `&m=${first.id}` : ''}`)
  }
  return (
    <section className={s.thread} aria-label={`${nodeKey} 스레드`} data-thread={nodeId}>
      <header className={s.thHead} onPointerDown={onHeadPointerDown} onDoubleClick={onHeadDoubleClick}>
        <div className={s.thTitle}>
          <small>노드 스레드{closed && ' · 종료됨'}</small>
          <span>{nodeKey} {info.node?.title}</span>
        </div>
        <IconButton icon={MessageCircle} label="채팅방에서 보기" onClick={() => void showInRoom()} />
        <IconButton icon={FileText} label="노드 상세" onClick={() => nodeActions.open(nodeId)} />
        {variant === 'window' && onMinimize && <IconButton icon={Minus} label="최소화" onClick={onMinimize} />}
        {onClose && <IconButton icon={X} label="닫기" onClick={onClose} />}
      </header>
      {info.node && (
        <div className={s.thBar}>
          <NodeStatusBadge nodeId={nodeId} />
          {info.assignee && <><Avatar user={info.assignee} size={18} />{info.assignee.name}</>}
          <DueLabel due={info.node.due} done={info.done} />
          <span style={{ flex: 1 }} />
          {channel && <Button size="sm" variant="ghost" onClick={() => void chat.setThreadClosed(channel.id, !closed)}>{closed ? '다시 열기' : '스레드 종료'}</Button>}
        </div>
      )}
      {info.node && <ThreadFamily nodeId={nodeId} scope={scope} onScope={setScope} />}
      {!channel && scope === 'self' ? (
        <div className={s.thStart}>
          <MessagesSquare size={28} />
          <p>{channelsQ.isPending ? '불러오는 중…' : `${nodeKey} 스레드가 아직 없어요`}</p>
          {!channelsQ.isPending && <Button variant="primary" icon={MessagesSquare} disabled={starting || !info.node} onClick={() => void start()}>스레드 시작하기</Button>}
        </div>
      ) : <MessageList messages={scope === 'family' ? familyMessages : messages} compact={variant === 'window'} />}
      {!channel ? (scope === 'family' && !channelsQ.isPending && (
        <div className={s.closedBar}>{nodeKey} 스레드가 아직 없어요.<Button size="sm" variant="primary" disabled={starting || !info.node} onClick={() => void start()}>스레드 시작하기</Button></div>
      )) : closed ? (
        <div className={s.closedBar}>노드가 완료되어 스레드가 종료되었어요.{channel && <Button size="sm" onClick={() => void chat.setThreadClosed(channel.id, false)}>다시 열기</Button>}</div>
      ) : (
        <SimpleComposer full={variant === 'side'} members={channel.members} spaceId={channel.spaceId}
          placeholder={alsoTo && spaceChannel ? `스레드와 #${spaceChannel.name}에 함께 보내기` : '스레드에 답글 (Enter 전송 · # 노드 · @ 멤버)'}
          sendLabel={alsoTo && spaceChannel ? '함께 전송' : '답글 전송'}
          onSend={(text, files) => chat.sendMessage(channel.id, text, { alsoTo: alsoTo ? spaceChannel?.id : null, files })}
          extra={spaceChannel && (
            // 채널에도 남기기: 체크 상자 대신 켜고 끄는 알약 버튼. 켜면 색이 바뀌고 전송 버튼 글자도 바뀐다
            <button type="button" className={cx(s.alsoChip, alsoTo && s.alsoOn)} aria-pressed={alsoTo} onClick={() => setAlsoTo(!alsoTo)}
              data-hint={`#${spaceChannel.name} 채널에도 남기기|켜면 답글이 채널에도 "스레드에서 보낸 답글"로 보입니다`}>
              <Megaphone size={13} />#{spaceChannel.name}에도{alsoTo && <Check size={12} strokeWidth={3} />}
            </button>
          )} />
      )}
    </section>
  )
}
