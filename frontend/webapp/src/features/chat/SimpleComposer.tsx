// 간단 입력창 (작은 창·스레드). Enter = 전송, Shift+Enter = 줄바꿈, 한글 조합 중 Enter 무시
import { SendHorizontal } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { IconButton } from '@/design/Button'
import { useComposition } from '@/hooks/useComposition'
import s from './chat.module.css'

export interface SimpleComposerProps {
  onSend: (text: string) => void | Promise<unknown>
  placeholder?: string
  disabled?: boolean
  /** 입력창 아래 줄 (채널에도 보내기 체크 등) */
  extra?: ReactNode
}

export function SimpleComposer({ onSend, placeholder = '메시지 입력 (Enter 전송)', disabled, extra }: SimpleComposerProps) {
  const [text, setText] = useState('')
  const submit = () => {
    if (!text.trim() || disabled) return
    void onSend(text.trim())
    setText('')
  }
  const onKeyDown = useComposition<HTMLTextAreaElement>(submit)
  return (
    <div className={s.composer}>
      <div className={s.composerRow}>
        <textarea rows={1} value={text} disabled={disabled} placeholder={placeholder} aria-label="메시지 입력"
          onChange={(e) => setText(e.target.value)} onKeyDown={onKeyDown} />
        <IconButton icon={SendHorizontal} label="전송|Enter" disabled={disabled || !text.trim()} onClick={submit} />
      </div>
      {extra}
    </div>
  )
}
