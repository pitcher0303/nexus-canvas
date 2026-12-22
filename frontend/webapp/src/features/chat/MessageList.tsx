// 메시지 목록. 같은 사람이 같은 분에 연달아 보낸 메시지만 묶는다. 새 메시지가 오면 맨 아래로
import { format, parseISO } from 'date-fns'
import { ExternalLink, FileText, MessagesSquare } from 'lucide-react'
import { useEffect, useRef, type MouseEvent } from 'react'
import { Avatar } from '@/design/display'
import { cx } from '@/design/cx'
import { useMe, useUsers } from '@/domain/api'
import type { Message } from '@/domain/types'
import { useNodeActions } from '@/features/node/useNodeActions'
import { useContextMenuStore } from '@/shared/contextMenu'
import { Markdown } from '@/shared/Markdown'
import s from './chat.module.css'

const minute = (iso: string) => iso.slice(0, 16)
const size = (b: number) => (b > 1e6 ? `${(b / 1e6).toFixed(1)}MB` : `${Math.round(b / 1e3)}KB`)

export function MessageList({ messages, compact }: { messages: Message[]; compact?: boolean }) {
  const users = useUsers().data ?? []
  const me = useMe().data
  const nodes = useNodeActions()
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { end.current?.scrollIntoView?.({ block: 'end' }) }, [messages.length])
  // 대화 속 노드를 누르면 스레드 / 상세 중 고른다
  const onNode = (id: string, e: MouseEvent<HTMLElement>) => useContextMenuStore.getState().show({
    x: e.clientX, y: e.clientY + 6, title: id,
    items: [{ icon: MessagesSquare, label: '스레드 열기', run: () => nodes.openThread(id) }, { icon: ExternalLink, label: '노드 상세', run: () => nodes.open(id) }],
  })
  return (
    <div className={cx(s.list, compact && s.compact)}>
      {messages.map((m, i) => {
        if (m.userId === 'system') return <div key={m.id} className={s.system}>{m.text}</div>
        const prev = messages[i - 1]
        const grouped = !!prev && prev.userId === m.userId && minute(prev.at) === minute(m.at)
        const user = users.find((u) => u.id === m.userId)
        const mine = m.userId === me?.id
        return (
          <div key={m.id} className={cx(s.msg, mine && s.mine, grouped && s.grouped)} data-message={m.id}>
            {!grouped && !mine && <Avatar user={user ?? { name: '?', color: '#9ca3af' }} size={compact ? 26 : 32} />}
            <div className={s.bubbleCol}>
              {!grouped && <div className={s.who}>{!mine && <b>{user?.name ?? '알 수 없음'}</b>}<time>{format(parseISO(m.at), 'HH:mm')}</time></div>}
              {m.fromThreadNodeId && <div className={s.from}>{m.fromThreadNodeId} 스레드에서 보낸 답글</div>}
              <div className={s.bubble}>
                <Markdown source={m.text} meName={me?.name} onNodeClick={onNode} />
                {m.files.map((f) => <span key={f.id} className={s.file}><FileText size={14} />{f.name}<small>{size(f.size)}</small></span>)}
              </div>
            </div>
          </div>
        )
      })}
      <div ref={end} />
    </div>
  )
}
