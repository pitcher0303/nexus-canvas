// NodeActivity: 노드 미리보기 아래 "연결된 대화" + "최근 활동"(시스템 기록·댓글, 댓글 입력) (목업 peek.js)
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { formatDistanceToNow, parseISO } from 'date-fns'
import { ko } from 'date-fns/locale'
import { Activity as ActivityIcon, MessageCircle, Send } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { IconButton } from '@/design/Button'
import { Avatar } from '@/design/display'
import { api, send, useChannels, useMe, useUsers } from '@/domain/api'
import type { Activity, Node } from '@/domain/types'
import { roomName } from '@/features/chat/room'
import { isComposing } from '@/hooks/useComposition'
import { useUiStore } from '@/stores/ui'
import s from './NodePeek.module.css'

const ago = (at: string) => formatDistanceToNow(parseISO(at), { addSuffix: true, locale: ko })

export function NodeActivity({ node }: { node: Node }) {
  const key = ['nodes', node.id, 'activity', node.statusId, node.assigneeId]
  const list = useQuery({ queryKey: key, queryFn: () => api<Activity[]>(`/nodes/${node.id}/activity`) }).data ?? []
  const users = useUsers().data ?? []
  const channels = useChannels().data ?? []
  const me = useMe().data
  const qc = useQueryClient()
  const navigate = useNavigate()
  const [text, setText] = useState('')
  const chats = list.filter((a) => a.kind === 'chat')
  const logs = list.filter((a) => a.kind !== 'chat')
  const who = (id: string) => users.find((u) => u.id === id)
  const jump = (a: Activity) => { useUiStore.getState().closePeek(); navigate(`/chat/${a.channelId}?m=${a.messageId}`) }
  const post = async () => {
    if (!text.trim()) return
    await send('POST', `/nodes/${node.id}/comments`, { text })
    setText('')
    void qc.invalidateQueries({ queryKey: ['nodes', node.id, 'activity'] })
  }
  return (
    <>
      <section className={s.sec}>
        <h3><MessageCircle size={14} className={s.hIc} />연결된 대화 <small>{chats.length}</small></h3>
        {chats.length ? chats.map((a) => {
          const u = who(a.userId)
          return (
            <button key={a.id} type="button" className={s.chat} onClick={() => jump(a)} title="대화에서 원글 보기">
              {u && <Avatar user={u} size={22} />}
              <span className={s.chatBody}>
                <span className={s.chatHead}><b>{u?.name ?? ''}</b><small>{roomName(channels.find((c) => c.id === a.channelId), users, me?.id)} · {a.how} · {ago(a.at)}</small></span>
                <span className={s.chatText}>{a.text}</span>
              </span>
            </button>
          )
        }) : <p className={s.muted}>이 노드를 #{node.id}로 언급한 대화가 없어요</p>}
      </section>
      <section className={s.sec}>
        <h3><ActivityIcon size={14} className={s.hIc} />최근 활동</h3>
        <div className={s.comment}>
          <input value={text} placeholder="댓글 남기기…" aria-label="댓글"
            onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !isComposing(e)) { e.preventDefault(); void post() } }} />
          <IconButton icon={Send} size="sm" label="댓글 보내기" onClick={() => void post()} />
        </div>
        {logs.length ? logs.slice(0, 20).map((a) => {
          const u = a.userId === 'system' ? undefined : who(a.userId)
          return (
            <div key={a.id} className={s.act}>
              <i className={a.kind === 'comment' ? s.actComment : s.actSys} />
              <span><b>{u?.name ?? '시스템'}</b> {a.kind === 'comment' ? <q>{a.text}</q> : a.text}<small>{ago(a.at)}</small></span>
            </div>
          )
        }) : <p className={s.muted}>아직 활동이 없어요</p>}
      </section>
    </>
  )
}
