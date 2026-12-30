// 간단 입력창 (작은 창·스레드). Enter = 전송, Shift+Enter = 줄바꿈, 한글 조합 중 Enter 무시. # 노드 · @ 멤버 메뉴
// full = 채팅 화면 옆 스레드 패널: 채팅 입력창(Composer)과 같은 틀(입력 줄 + 도구 줄)로 그려 높이를 맞춘다
import { AtSign, Hash, Paperclip, SendHorizontal } from 'lucide-react'
import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Button, IconButton } from '@/design/Button'
import { cx } from '@/design/cx'
import type { FileRef } from '@/domain/types'
import { PendingFiles } from '@/features/files/PendingFiles'
import { useFileDrop } from '@/features/files/useFileDrop'
import { useUploads } from '@/features/files/useUploads'
import f from '@/features/files/files.module.css'
import { isComposing } from '@/hooks/useComposition'
import { MentionMenu } from './MentionMenu'
import { useMention } from './useMention'
import s from './chat.module.css'
import p from './chatPage.module.css'

export interface SimpleComposerProps {
  /** files = 다 올라간 첨부 파일 (글 없이 파일만 보내도 된다) */
  onSend: (text: string, files: FileRef[]) => void | Promise<unknown>
  placeholder?: string
  disabled?: boolean
  /** @ 메뉴에 보일 멤버, # 메뉴 새 노드의 프로젝트 */
  members?: string[]
  spaceId?: string | null
  /** 전송 버튼 옆에 붙는 것 (채널에도 보내기 토글 등) */
  extra?: ReactNode
  full?: boolean
  /** full일 때 전송 버튼 글자 */
  sendLabel?: string
}

export function SimpleComposer({ onSend, placeholder = '메시지 입력 (Enter 전송 · # 노드 · @ 멤버)', disabled, members = [], spaceId, extra, full, sendLabel = '전송' }: SimpleComposerProps) {
  const [text, setText] = useState('')
  const m = useMention(text, setText, { members, spaceId })
  // 첨부: 이 입력창에 끌어다 놓기 · 붙여넣기 · 클립 버튼. Enter로 글과 함께 보낸다
  const up = useUploads()
  const drop = useFileDrop(up.add, !disabled)
  const picker = useRef<HTMLInputElement>(null)
  const canSend = !disabled && !up.busy && (!!text.trim() || up.files.length > 0)
  const submit = () => {
    if (!canSend) return
    void onSend(m.finalize(text.trim()), up.files)
    setText(''); m.reset(); up.clear()
  }
  const attach = (
    <>
      <IconButton icon={Paperclip} label="파일 첨부" disabled={disabled} onClick={() => picker.current?.click()} />
      <input ref={picker} type="file" multiple hidden aria-label="첨부할 파일 고르기" onChange={(e) => { up.add(Array.from(e.target.files ?? [])); e.target.value = '' }} />
    </>
  )
  const zone = drop.dropProps
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (isComposing(e) || m.onKeyDown(e)) return
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit() }
  }
  const input = <textarea {...m.textareaProps} rows={1} value={text} disabled={disabled} placeholder={placeholder} aria-label="메시지 입력" onKeyDown={onKeyDown} onPaste={drop.onPaste} />
  if (full) return (
    <div className={cx(p.composer, drop.dragging && f.dropping)} {...zone}>
      <PendingFiles items={up.items} onRemove={up.remove} />
      <MentionMenu m={m} />
      <div className={p.inputRow}>{input}</div>
      <div className={p.toolbar}>
        {attach}
        <IconButton icon={Hash} label="노드 언급" onClick={() => m.startToken('#')} />
        <IconButton icon={AtSign} label="멤버 멘션" onClick={() => m.startToken('@')} />
        {extra}
        <span style={{ flex: 1 }} />
        <small className={p.keys} title="Enter 전송 · Shift+Enter 줄바꿈">Enter 전송 · Shift+Enter 줄바꿈</small>
        <Button size="sm" variant="primary" icon={SendHorizontal} disabled={!canSend} onClick={submit}>{sendLabel}</Button>
      </div>
    </div>
  )
  return (
    <div className={cx(s.composer, drop.dragging && f.dropping)} {...zone}>
      <PendingFiles items={up.items} onRemove={up.remove} />
      <MentionMenu m={m} />
      <div className={s.composerRow}>
        {attach}
        {input}
        <IconButton icon={SendHorizontal} label="전송|Enter" disabled={!canSend} onClick={submit} />
      </div>
      {extra && <div className={s.composerExtra}>{extra}</div>}
    </div>
  )
}
