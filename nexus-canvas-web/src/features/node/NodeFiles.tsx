// 노드 첨부 파일: 직접 올린 것 + 이 노드를 언급·연결한 대화의 파일("대화에서"). 끌어다 놓기 · 붙여넣기 · [첨부]
import { useQueryClient } from '@tanstack/react-query'
import { Paperclip, Upload } from 'lucide-react'
import { useRef } from 'react'
import { Button } from '@/design/Button'
import { cx } from '@/design/cx'
import { toast } from '@/design/toast'
import { errorText, qk, refreshNodeFiles, send, useChannels, useMe, useNodeFiles, useUsers } from '@/domain/api'
import type { FileRef, Node, NodeFile } from '@/domain/types'
import type { NodeFileDto } from '@/domain/wire'
import { roomName } from '@/features/chat/room'
import { FileList } from '@/features/files/FileList'
import { PendingFiles } from '@/features/files/PendingFiles'
import { useFileDrop } from '@/features/files/useFileDrop'
import { useUploads } from '@/features/files/useUploads'
import f from '@/features/files/files.module.css'
import s from './NodePeek.module.css'

export function NodeFiles({ node }: { node: Node }) {
  const qc = useQueryClient()
  const me = useMe().data
  const users = useUsers().data ?? []
  const channels = useChannels().data ?? []
  const list = useNodeFiles(node.id).data ?? []
  // 하나 올라갈 때마다 바로 노드에 붙인다 (붙이고 나면 올림 목록에서 빠진다)
  const attach = async (ref: FileRef) => {
    try {
      await send<NodeFileDto[]>('POST', `/nodes/${node.id}/files`, { fileIds: [ref.id] })
      // 응답이 이번에 붙인 것만인지 전부인지에 기대지 않고 목록을 다시 읽는다
      refreshNodeFiles(qc)
    } catch (e) { toast(errorText(e, `${ref.name}: 노드에 붙이지 못했어요`), { kind: 'warn' }) }
  }
  const up = useUploads((ref) => attach(ref))
  const drop = useFileDrop(up.add)
  const picker = useRef<HTMLInputElement>(null)
  // 떼기: 올린 사람이나 관리자만. 대화에서 온 파일은 이 노드 목록에서만 빠지고 대화에는 남는다
  const canRemove = (nf: NodeFile) => !!me && (nf.userId === me.id || me.role === 'admin')
  const same = (a: NodeFile, b: NodeFile) => a.source === b.source && a.file.id === b.file.id && a.messageId === b.messageId
  const detach = async (nf: NodeFile) => {
    try {
      const q = nf.source === 'chat' && nf.messageId ? `?messageId=${encodeURIComponent(nf.messageId)}` : ''
      await send('DELETE', `/nodes/${node.id}/files/${nf.file.id}${q}`)
      qc.setQueryData<NodeFile[]>(qk.nodeFiles(node.id), (old) => old?.filter((x) => !same(x, nf)))
      refreshNodeFiles(qc)
      toast(nf.source === 'chat' ? `${nf.file.name}을(를) 노드에서 뺐어요 (대화에는 남아 있어요)` : `${nf.file.name}을(를) 뗐어요`, { kind: 'ok' })
    } catch (e) { toast(errorText(e, '첨부 파일을 떼지 못했어요'), { kind: 'warn' }) }
  }
  const entry = (file: FileRef) => list.find((x) => x.file === file)
  const who = (nf: NodeFile) => users.find((u) => u.id === nf.userId)?.name ?? ''
  const room = (nf: NodeFile) => { const c = channels.find((x) => x.id === nf.channelId); return c ? roomName(c, users, me?.id) : '' }

  return (
    <section className={cx(s.sec, drop.dragging && f.dropping)} aria-label="첨부 파일" tabIndex={-1} onPaste={drop.onPaste} {...drop.dropProps}>
      <h3>
        <Paperclip size={14} className={s.hIc} />첨부 파일 {list.length > 0 && <small className={s.muted}>{list.length}</small>}
        <span style={{ flex: 1 }} />
        <Button size="sm" variant="ghost" icon={Upload} onClick={() => picker.current?.click()}>첨부</Button>
        <input ref={picker} type="file" multiple hidden aria-label="첨부할 파일 고르기" onChange={(e) => { up.add(Array.from(e.target.files ?? [])); e.target.value = '' }} />
      </h3>
      <PendingFiles items={up.items} onRemove={up.remove} />
      <FileList files={list.map((x) => x.file)}
        onRemove={(file) => { const nf = entry(file); return nf && canRemove(nf) ? () => void detach(nf) : undefined }}
        extra={(file) => { const nf = entry(file); return nf && <span className={f.from} title={nf.source === 'chat' ? room(nf) : undefined}>{nf.source === 'chat' ? `대화에서 · ${room(nf)}` : who(nf)}</span> }} />
      {!list.length && !up.items.length && <div className={f.dropHint}><Upload size={14} />파일을 끌어다 놓거나 붙여넣기(Ctrl+V)</div>}
    </section>
  )
}
