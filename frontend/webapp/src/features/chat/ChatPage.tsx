// ChatPage (/chat/:roomId?): 대화 목록 | 대화방 또는 스레드 모아보기 | 스레드 패널(Splitter 'chat-thread') 또는 노드 패널
// roomId: threads = 전체 스레드, threads-:projectId = 프로젝트 스레드, th-:nodeId = 스레드 바로 열기(프로젝트 채널 옆). ?thread=노드 · ?m=원글 강조
import { useEffect } from 'react'
import { Navigate, useParams, useSearchParams } from 'react-router'
import { EmptyState } from '@/design/display'
import { useChannels, useNodes, useProjects } from '@/domain/api'
import { useSplitWidth } from '@/hooks/useSplitter'
import { Splitter } from '@/shared/Splitter'
import { useMiniStore } from '@/stores/mini'
import { ChatSidePanel } from './ChatSidePanel'
import { ConversationList } from './ConversationList'
import { RoomDialogs } from './RoomDialogs'
import { RoomView } from './RoomView'
import { ThreadPanel } from './ThreadPanel'
import { ThreadsInbox } from './ThreadsInbox'
import s from './chatPage.module.css'

export function ChatPage() {
  const { roomId = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const channelsQ = useChannels()
  const channels = channelsQ.data ?? []
  const projects = useProjects().data ?? []
  const thread = params.get('thread')
  const width = useSplitWidth('chat-thread', 380)
  // 왼쪽 대화 목록도 끌어서 너비 조절 (기억된다)
  const listWidth = useSplitWidth('chat-list', 290)
  // 펼쳐진 스레드 작은 창이 있으면 채팅 옆 패널로 옮긴다
  useEffect(() => {
    const { wins, active, minimize } = useMiniStore.getState()
    const win = wins.find((w) => w.key === active)
    if (win?.kind === 'thread' && !params.get('thread')) { minimize(); setParams((p) => { p.set('thread', win.id); return p }, { replace: true }) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const thNode = roomId.startsWith('th-') ? roomId.slice(3) : null
  const thProject = projects.find((p) => thNode?.startsWith(`${p.key}-`))
  useNodes(thProject?.id ?? '')
  if (!channelsQ.data) return <div className={s.page}><EmptyState text="대화를 불러오는 중…" /></div>
  if (thNode) {
    const target = channels.find((c) => c.type === 'channel' && c.projectId === thProject?.id) ?? channels.find((c) => c.type !== 'thread')
    return <Navigate to={`/chat/${target?.id ?? 'self'}?thread=${thNode}`} replace />
  }
  if (!roomId) {
    const first = channels.find((c) => c.type === 'channel') ?? channels[0]
    return first ? <Navigate to={`/chat/${first.id}`} replace /> : <div className={s.page}><EmptyState text="대화가 없어요" /></div>
  }
  const inbox = roomId === 'threads' || roomId.startsWith('threads-')
  const channel = channels.find((c) => c.id === roomId)
  const openThreadHere = (nodeId: string) => setParams((p) => { p.set('thread', nodeId); return p })
  const closeThread = () => setParams((p) => { p.delete('thread'); return p })
  return (
    <div className={s.page}>
      <ConversationList current={roomId} width={listWidth} />
      <Splitter storageKey="chat-list" defaultWidth={290} min={220} max={480} side="left" />
      <div className={s.center}>
        {inbox ? <ThreadsInbox projectId={roomId.startsWith('threads-') ? roomId.slice(8) : undefined} current={thread} onOpen={openThreadHere} />
          : channel ? <RoomView key={channel.id} channel={channel} highlight={params.get('m')} />
          : <EmptyState text="대화방을 찾을 수 없어요 (나갔거나 숨긴 대화일 수 있어요)" />}
      </div>
      {(thread || (channel && !inbox)) && <Splitter storageKey="chat-thread" defaultWidth={380} min={300} max={760} />}
      {thread ? (
        <div className={s.right} style={{ width }}>
          <ThreadPanel key={thread} nodeId={thread} variant="side" onClose={closeThread} />
        </div>
      ) : channel && !inbox ? <div className={s.right} style={{ width }}><ChatSidePanel channelId={channel.id} /></div> : null}
      <RoomDialogs />
    </div>
  )
}
