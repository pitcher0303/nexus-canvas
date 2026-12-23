// 간단 입력창 (작은 창·스레드). Enter = 전송, Shift+Enter = 줄바꿈, 한글 조합 중 Enter 무시. # 노드 · @ 멤버 메뉴
import { SendHorizontal } from 'lucide-react'
import { useState, type KeyboardEvent, type ReactNode } from 'react'
import { IconButton } from '@/design/Button'
import { isComposing } from '@/hooks/useComposition'
import { MentionMenu } from './MentionMenu'
import { useMention } from './useMention'
import s from './chat.module.css'

export interface SimpleComposerProps {
  onSend: (text: string) => void | Promise<unknown>
  placeholder?: string
  disabled?: boolean
  /** @ 메뉴에 보일 멤버, # 메뉴 새 노드의 프로젝트 */
  members?: string[]
  projectId?: string | null
  /** 입력창 아래 줄 (채널에도 보내기 체크 등) */
  extra?: ReactNode
}

export function SimpleComposer({ onSend, placeholder = '메시지 입력 (Enter 전송 · # 노드 · @ 멤버)', disabled, members = [], projectId, extra }: SimpleComposerProps) {
  const [text, setText] = useState('')
  const m = useMention(text, setText, { members, projectId })
  const submit = () => {
    if (!text.trim() || disabled) return
    void onSend(text.trim())
    setText(''); m.reset()
  }
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (isComposing(e) || m.onKeyDown(e)) return
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit() }
  }
  return (
    <div className={s.composer}>
      <MentionMenu m={m} />
      <div className={s.composerRow}>
        <textarea {...m.textareaProps} rows={1} value={text} disabled={disabled} placeholder={placeholder} aria-label="메시지 입력" onKeyDown={onKeyDown} />
        <IconButton icon={SendHorizontal} label="전송|Enter" disabled={disabled || !text.trim()} onClick={submit} />
      </div>
      {extra}
    </div>
  )
}
