// NodeActivity: 노드 미리보기 아래 "연결된 대화" + "최근 활동"(시스템 기록·댓글, 댓글 입력) (목업 peek.js)
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { formatDistanceToNow, parseISO } from 'date-fns'
import { ko } from 'date-fns/locale'
import { Activity as ActivityIcon, CornerUpRight, MessageCircle, Send } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { IconButton } from '@/design/Button'
import { AvatarWithTag } from '@/design/display'
import { api, send, useChannels, useMe, useUsers } from '@/domain/api'
import type { Activity, Node } from '@/domain/types'
import { fromActivity, type ActivityDto } from '@/domain/wire'
import { roomName } from '@/features/chat/room'
import { isComposing } from '@/hooks/useComposition'
import { Markdown } from '@/shared/Markdown'
import { useUiStore } from '@/stores/ui'
import { cx } from '@/design/cx'
import { useNodeActions } from './useNodeActions'
import s from './NodePeek.module.css'

const ago = (at: string) => formatDistanceToNow(parseISO(at), { addSuffix: true, locale: ko })

interface LinkedChatProps { a: Activity; user?: { name: string; color: string }; room: string; meName?: string; onJump: () => void; onNode: (id: string) => void }

/** 연결된 대화 한 건: 채팅처럼 말풍선 + 마크다운(굵게·@멘션·#노드 칩). 길면 3줄까지, [더 보기]로 펼침 */
function LinkedChat({ a, user, room, meName, onJump, onNode }: LinkedChatProps) {
  const [open, setOpen] = useState(false)
  const long = a.text.length > 140 || a.text.split('\n').length > 3
  return (
    <div className={s.lc}>
      {user && <AvatarWithTag user={user} size={26} />}
      <div className={s.lcCol}>
        <div className={s.lcHead}>
          <b>{user?.name ?? ''}</b><small>{room} · {a.how} · {ago(a.at)}</small>
          <button type="button" className={s.lcJump} onClick={onJump}><CornerUpRight size={12} />원글 보기</button>
        </div>
        <div className={cx(s.lcBubble, long && !open && s.lcClamp)}>
          <Markdown source={a.text} meName={meName} onNodeClick={(id) => onNode(id)} />
        </div>
        {long && <button type="button" className={s.lcMore} onClick={() => setOpen(!open)}>{open ? '접기' : '더 보기'}</button>}
      </div>
    </div>
  )
}

export function NodeActivity({ node }: { node: Node }) {
  const key = ['nodes', node.id, 'activity', node.stageId, node.assigneeId]
  const list = useQuery({ queryKey: key, queryFn: () => api<ActivityDto[]>(`/nodes/${node.id}/activities`).then((l) => l.map(fromActivity)) }).data ?? []
  const users = useUsers().data ?? []
  const channels = useChannels().data ?? []
  const me = useMe().data
  const qc = useQueryClient()
  const navigate = useNavigate()
  const actions = useNodeActions()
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
        {chats.length ? chats.map((a) => (
          <LinkedChat key={a.id} a={a} user={who(a.userId)} room={roomName(channels.find((c) => c.id === a.channelId), users, me?.id)} meName={me?.name}
            onJump={() => jump(a)} onNode={(id) => actions.open(id)} />
        )) : <p className={s.muted}>이 노드를 #{node.key}로 언급한 대화가 없어요</p>}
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
