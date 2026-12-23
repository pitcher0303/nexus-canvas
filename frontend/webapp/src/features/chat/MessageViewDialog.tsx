// MessageViewDialog: 긴 메시지 전체 보기. 채팅 안에서 늘리지 않고 이 창에서 스크롤해 읽는다
import { format, parseISO } from 'date-fns'
import { Copy, Forward, Link2 } from 'lucide-react'
import { Button } from '@/design/Button'
import { AvatarWithTag } from '@/design/display'
import { Modal } from '@/design/Modal'
import { useChannels, useMe, useUsers } from '@/domain/api'
import type { Message } from '@/domain/types'
import { copyText } from '@/shared/copyText'
import { Markdown } from '@/shared/Markdown'
import { openDialog } from '@/stores/dialogs'
import { useNodeActions } from '@/features/node/useNodeActions'
import { roomName } from './room'
import s from './chatPage.module.css'

export function MessageViewDialog({ message: m, onClose }: { message: Message; onClose: () => void }) {
  const users = useUsers().data ?? []
  const me = useMe().data
  const channel = (useChannels().data ?? []).find((c) => c.id === m.channelId)
  const nodes = useNodeActions()
  const user = users.find((u) => u.id === m.userId)
  const then = (kind: 'messageShare' | 'messageLink') => { onClose(); openDialog(kind, m) }
  return (
    <Modal open title="메시지 전체 보기" onClose={onClose} width={760} resizable
      footer={<>
        <Button variant="ghost" icon={Copy} onClick={() => copyText(m.text, '텍스트를 복사했어요')}>텍스트 복사</Button>
        <Button variant="ghost" icon={Link2} onClick={() => then('messageLink')}>노드에 연결</Button>
        <Button variant="ghost" icon={Forward} onClick={() => then('messageShare')}>공유</Button>
        <span style={{ flex: 1 }} />
        <Button variant="primary" onClick={onClose}>닫기</Button>
      </>}>
      <div className={s.viewHead}>
        {user && <AvatarWithTag user={user} size={28} />}
        <b>{user?.name ?? ''}</b>
        <small>{roomName(channel, users, me?.id)} · {format(parseISO(m.at), 'yyyy-MM-dd HH:mm')}</small>
      </div>
      <div className={s.viewBody}>
        <Markdown source={m.text} meName={me?.name} onNodeClick={(id) => { onClose(); nodes.open(id) }} />
      </div>
    </Modal>
  )
}
