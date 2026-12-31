// ThreadsInbox (/chat/threads, /chat/threads-:projectId): 필터 전체·안 읽음·내가 참여·진행 중. 누르면 오른쪽에 스레드
import { isSystemMessage } from '@/domain/messages'
import { MessageSquareShare } from 'lucide-react'
import { Link } from 'react-router'
import { useState } from 'react'
import { SegmentedControl } from '@/design/choice'
import { cx } from '@/design/cx'
import { AvatarStack, EmptyState, StatusBadge } from '@/design/display'
import { useChannels, useMe, useMessages, useSpaces, useUsers } from '@/domain/api'
import type { Channel } from '@/domain/types'
import { useNodeInfo } from '@/features/node/useNodeInfo'
import { mdPlain } from '@/shared/renderMarkdown'
import { filesLabel } from '@/features/files/upload'
import { openRoom } from '@/shared/openRoom'
import s from './chatPage.module.css'
import { useNodeKey } from '@/features/node/useNodeKey'

type F = 'all' | 'unread' | 'mine' | 'open'

export function ThreadsInbox({ spaceId, current, onOpen }: { spaceId?: string; current?: string | null; onOpen: (nodeId: string) => void }) {
  const channels = useChannels().data ?? []
  const spaces = (useSpaces().data ?? []).filter((p) => !spaceId || p.id === spaceId)
  const [f, setF] = useState<F>('all')
  return (
    <section className={s.room} aria-label="스레드 모아보기">
      {/* 좁아지면 필터가 줄어들지 않고 아래 줄로 내려간다 */}
      <header className={cx(s.roomHead, s.inboxBar)}>
        <div className={s.roomTitle}><b>{spaceId ? `${spaces[0]?.key ?? ''} 스레드` : '전체 스레드'}</b><span><small>내가 답글을 썼거나 · 담당이거나 · 멘션된 스레드</small></span></div>
        <span style={{ flex: 1 }} />
        <SegmentedControl label="스레드 필터" value={f} onChange={setF} items={[['all', '전체'], ['unread', '안 읽음'], ['mine', '내가 참여'], ['open', '진행 중']]} />
      </header>
      <div className={s.inbox}>
        {spaces.map((p) => {
          const list = channels.filter((c) => c.type === 'thread' && c.spaceId === p.id)
          if (!list.length) return null
          return (
            <div key={p.id}>
              {!spaceId && <div className={s.inboxHead}><b>{p.key}</b> {p.name} <Link to={`/chat/threads-${p.id}`}>이 스페이스만 보기</Link></div>}
              {list.map((c) => <ThreadCard key={c.id} ch={c} filter={f} on={current === c.nodeId} onOpen={onOpen} />)}
            </div>
          )
        })}
        {!channels.some((c) => c.type === 'thread' && (!spaceId || c.spaceId === spaceId)) && <EmptyState text="스레드가 없어요" />}
      </div>
    </section>
  )
}

function ThreadCard({ ch, filter, on, onOpen }: { ch: Channel; filter: F; on: boolean; onOpen: (id: string) => void }) {
  const info = useNodeInfo(ch.nodeId)
  const key = useNodeKey(ch.nodeId)
  const me = useMe().data
  const users = useUsers().data ?? []
  const msgs = (useMessages(ch.id).data ?? []).filter((m) => !isSystemMessage(m))
  const last = msgs.at(-1)
  const people = [...new Set(msgs.map((m) => m.userId))]
  const mine = people.includes(me?.id ?? '') || info.node?.assigneeId === me?.id || msgs.some((m) => me && m.text.includes(`@${me.name}`))
  const projChannel = (useChannels().data ?? []).find((c) => c.type === 'channel' && c.spaceId === ch.spaceId)
  if ((filter === 'unread' && !ch.unread) || (filter === 'mine' && !mine) || (filter === 'open' && ch.closed)) return null
  return (
    <div role="button" tabIndex={0} className={cx(s.threadCard, on && s.on)} onClick={() => ch.nodeId && onOpen(ch.nodeId)} onKeyDown={(e) => { if (e.key === 'Enter' && ch.nodeId) onOpen(ch.nodeId) }}>
      <div className={s.ntTop}><b>{key}</b>{info.node && <StatusBadge name={info.status?.name ?? ''} color={info.statusColor} />}{!!ch.unread && <i>{ch.unread}</i>}</div>
      <div className={s.ntTitle}>{info.node?.title}</div>
      {last && <div className={s.preview}>{users.find((u) => u.id === last.userId)?.name}: {mdPlain(last.text, 60) || filesLabel(last.files)}</div>}
      <div className={s.ntMeta}>
        <AvatarStack users={users.filter((u) => people.includes(u.id))} max={4} size={18} />
        <span className={cx(s.thPill, ch.closed ? s.thPillClosed : s.thPillOpen)}>{ch.closed ? '종료됨' : '진행 중'} · 답글 {msgs.length}</span>
        {projChannel && <button type="button" onClick={(e) => { e.stopPropagation(); openRoom(projChannel.id) }}><MessageSquareShare size={13} />채팅방에서 보기</button>}
      </div>
    </div>
  )
}
