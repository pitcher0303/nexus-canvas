// RecentChatCard: 프로젝트 채널의 최근 메시지. 누르면 작은 창으로
import { isSystemMessage } from '@/domain/messages'
import { format, parseISO } from 'date-fns'
import { useQueries } from '@tanstack/react-query'
import { EmptyState } from '@/design/display'
import { fetchMessagePage, qk, useChannels, useUsers } from '@/domain/api'
import { mdPlain } from '@/shared/renderMarkdown'
import { filesLabel } from '@/features/files/upload'
import { openRoom } from '@/shared/openRoom'
import s from './home.module.css'

export function RecentChatCard({ spaceId }: { spaceId: string }) {
  const chans = (useChannels().data ?? []).filter((c) => c.spaceId === spaceId && c.type === 'channel')
  const users = useUsers().data ?? []
  const msgs = useQueries({
    queries: chans.map((c) => ({ queryKey: qk.messages(c.id), queryFn: () => fetchMessagePage(c.id).then((p) => p.messages) })),
    combine: (rs) => rs.flatMap((r) => r.data ?? []),
  }).filter((m) => !isSystemMessage(m)).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5)
  return (
    <section className={s.card}>
      <h3>최근 대화</h3>
      {msgs.map((m) => {
        const c = chans.find((x) => x.id === m.channelId)
        return (
          <button key={m.id} type="button" className={s.chat} onClick={() => openRoom(m.channelId, { mini: true })}>
            <b>{users.find((u) => u.id === m.userId)?.name}</b><span>{mdPlain(m.text, 50) || filesLabel(m.files)}</span>
            <small>#{c?.name} · {format(parseISO(m.at), 'HH:mm')}</small>
          </button>
        )
      })}
      {!msgs.length && <EmptyState text="최근 대화가 없어요" />}
    </section>
  )
}
