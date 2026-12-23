// MessageLinkDialog: 메시지를 기존 노드에 연결 (여러 개). 연결하면 노드 상세 "연결된 대화"에 나오고 메시지 아래에 노드 칩이 붙는다
import { useState } from 'react'
import { Button } from '@/design/Button'
import { Modal } from '@/design/Modal'
import { toast } from '@/design/toast'
import { useChannels, useUsers } from '@/domain/api'
import { useChatActions } from '@/domain/chat'
import type { Message } from '@/domain/types'
import { NodePicker } from '@/features/node/NodePicker'
import { mdPlain } from '@/shared/renderMarkdown'
import { useUiStore } from '@/stores/ui'
import s from './chatPage.module.css'

export function MessageLinkDialog({ message: m, onClose }: { message: Message; onClose: () => void }) {
  const chat = useChatActions()
  const users = useUsers().data ?? []
  const projectId = (useChannels().data ?? []).find((c) => c.id === m.channelId)?.projectId ?? undefined
  const [ids, setIds] = useState<string[]>(m.linkedNodeIds ?? [])
  const [busy, setBusy] = useState(false)
  const save = async () => {
    if (busy) return
    setBusy(true)
    const res = await chat.linkMessage(m, ids)
    setBusy(false)
    if (!res) return
    onClose()
    const first = res[0]
    toast(res.length ? `${res.join(', ')}에 연결했어요` : '노드 연결을 모두 풀었어요', {
      kind: 'ok', action: first ? { label: '노드 보기', run: () => useUiStore.getState().openPeek({ kind: 'node', id: first }) } : undefined,
    })
  }
  return (
    <Modal open title="기존 노드에 연결" onClose={onClose} onConfirm={save} width={520}
      footer={<><Button variant="ghost" onClick={onClose}>취소</Button><Button variant="primary" disabled={busy} onClick={() => void save()}>연결</Button></>}>
      <blockquote className={s.movePreview}><b>{users.find((u) => u.id === m.userId)?.name ?? ''}</b> {mdPlain(m.text, 120)}</blockquote>
      <NodePicker value={ids} onChange={setIds} projectId={projectId} />
    </Modal>
  )
}
