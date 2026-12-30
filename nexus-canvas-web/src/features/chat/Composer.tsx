// Composer: 답장 줄 · # @ / 기호 메뉴 · 마크다운 모드(Enter 줄바꿈, Ctrl+Enter 전송, 실시간 미리보기) · /todo /node 명령
import { AtSign, Hash, Paperclip, SendHorizontal, Slash, SquarePen, X } from 'lucide-react'
import { useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react'
import { Button, IconButton } from '@/design/Button'
import { cx } from '@/design/cx'
import { toast } from '@/design/toast'
import { useUsers } from '@/domain/api'
import type { Channel, FileRef, Message } from '@/domain/types'
import { PendingFiles } from '@/features/files/PendingFiles'
import type { Uploads } from '@/features/files/useUploads'
import { isComposing } from '@/hooks/useComposition'
import { useTodoActions, todayIso } from '@/features/todo/useTodoActions'
import { Markdown } from '@/shared/Markdown'
import { mdPlain } from '@/shared/renderMarkdown'
import { MD_TOOLS, mdInsert } from '@/shared/mdInsert'
import { openThread } from '@/shared/openThread'
import { openDialog } from '@/stores/dialogs'
import { MentionMenu } from './MentionMenu'
import { parseCommand } from './mention'
import { useMention } from './useMention'
import s from './chatPage.module.css'

export interface ComposerProps {
  channel: Channel
  replyTo: Message | null
  onCancelReply: () => void
  /** files = 다 올라간 첨부 파일 (글 없이 파일만 보내도 된다) */
  onSend: (text: string, replyTo: string | null, files: FileRef[]) => void
  /** 첨부 모음. 끌어다 놓기는 대화방 전체(RoomView)가 받아 여기에 넣는다 */
  uploads: Uploads
  onPaste: (e: ClipboardEvent<HTMLTextAreaElement>) => void
}

export function Composer({ channel, replyTo, onCancelReply, onSend, uploads: up, onPaste }: ComposerProps) {
  const [text, setText] = useState('')
  // 첨부: 끌어다 놓기 · 붙여넣기 · [파일 첨부] 버튼. 모였다가 Enter로 글과 함께 보낸다
  const picker = useRef<HTMLInputElement>(null)
  const canSend = (!!text.trim() || up.files.length > 0) && !up.busy
  const [md, setMd] = useState(false)
  const users = useUsers().data ?? []
  const todo = useTodoActions()
  const author = replyTo && users.find((u) => u.id === replyTo.userId)?.name
  const m = useMention(text, setText, { members: channel.members, spaceId: channel.spaceId, commands: true })

  /** 보내기: /todo · /node · /thread 명령은 메시지 대신 바로 실행 */
  const submit = () => {
    const v = text.trim()
    if (up.busy) { toast('파일을 다 올린 뒤에 보낼 수 있어요', { kind: 'warn' }); return }
    if (up.files.length) { onSend(m.finalize(v), replyTo?.id ?? null, up.files); up.clear(); setText(''); m.reset(); onCancelReply(); return }
    if (!v) return
    const cmd = parseCommand(v)
    if (cmd?.cmd === 'todo') { if (cmd.arg) void todo.add({ title: cmd.arg, date: todayIso() }); else toast('/todo 뒤에 할 일을 적어 주세요', { kind: 'warn' }) }
    else if (cmd?.cmd === 'node') openDialog('nodeCreate', { title: cmd.arg, spaceId: channel.spaceId ?? undefined })
    else if (cmd?.cmd === 'thread') { const id = /#?([A-Z]+-\d+)/.exec(cmd.arg)?.[1]; if (id) openThread(id); else toast('/thread 뒤에 노드 번호를 적어 주세요', { kind: 'warn' }) }
    else onSend(m.finalize(v), replyTo?.id ?? null, [])
    setText(''); m.reset(); onCancelReply()
  }
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (isComposing(e)) return
    if (m.onKeyDown(e)) return
    if (e.key === 'Escape' && replyTo) { e.preventDefault(); onCancelReply(); return }
    if (e.key !== 'Enter') return
    // 마크다운 모드: Enter 줄바꿈, Ctrl+Enter 전송 / 보통: Enter 전송, Shift+Enter 줄바꿈
    if (md ? e.ctrlKey || e.metaKey : !e.shiftKey) { e.preventDefault(); submit() }
  }
  const insertMark = (mark: string) => {
    const [a, b] = m.selection()
    const r = mdInsert(text, a, b, mark)
    m.placeCaret(r.selEnd); setText(r.value)
  }

  return (
    <div className={s.composer}>
      <PendingFiles items={up.items} onRemove={up.remove} />
      {replyTo && (
        <div className={s.replyBar}>
          <b>{author}님에게 답장</b><span>{mdPlain(replyTo.text, 50)}</span>
          <IconButton icon={X} size="sm" label="답장 취소|Esc" onClick={onCancelReply} />
        </div>
      )}
      <MentionMenu m={m} />
      {md && (
        <div className={s.mdBar}>{MD_TOOLS.map(([mark, icon, name]) => <IconButton key={mark} icon={icon} size="sm" label={name} onMouseDown={(e) => e.preventDefault()} onClick={() => insertMark(mark)} />)}</div>
      )}
      <div className={cx(s.inputRow, md && s.withPreview)}>
        <textarea {...m.textareaProps} rows={md ? 4 : 1} value={text} aria-label="메시지 입력"
          placeholder={md ? '마크다운으로 작성 (Ctrl+Enter 전송)' : `${channel.type === 'channel' ? `#${channel.name}` : '대화'}에 메시지 보내기 (# 노드 · @ 멤버 · / 명령)`}
          onKeyDown={onKeyDown} onPaste={onPaste} />
        {md && <div className={s.livePreview} aria-label="미리보기">{text.trim() ? <Markdown source={text} /> : <span>미리보기</span>}</div>}
      </div>
      <div className={s.toolbar}>
        <IconButton icon={Paperclip} label="파일 첨부" onClick={() => picker.current?.click()} />
        <input ref={picker} type="file" multiple hidden aria-label="첨부할 파일 고르기"
          onChange={(e) => { up.add(Array.from(e.target.files ?? [])); e.target.value = '' }} />
        <IconButton icon={Hash} label="노드 언급" onClick={() => m.startToken('#')} />
        <IconButton icon={AtSign} label="멤버 멘션" onClick={() => m.startToken('@')} />
        <IconButton icon={Slash} label="명령" onClick={() => { if (!text.trim()) m.startToken('/') }} />
        <Button size="sm" variant={md ? 'primary' : 'ghost'} icon={SquarePen} aria-pressed={md} onClick={() => setMd(!md)}>마크다운</Button>
        <span style={{ flex: 1 }} />
        <small className={s.keys} title={md ? 'Enter 줄바꿈 · Ctrl+Enter 전송' : 'Enter 전송 · Shift+Enter 줄바꿈'}>{md ? 'Enter 줄바꿈 · Ctrl+Enter 전송' : 'Enter 전송 · Shift+Enter 줄바꿈'}</small>
        <Button size="sm" variant="primary" icon={SendHorizontal} disabled={!canSend} onClick={submit}>전송</Button>
      </div>
    </div>
  )
}
