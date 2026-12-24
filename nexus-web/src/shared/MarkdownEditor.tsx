// MarkdownEditor: 작성/미리보기 탭 + 서식 버튼. 노드 상세·프로젝트 설명 입력에 쓴다
import { useLayoutEffect, useRef, useState } from 'react'
import { IconButton } from '@/design/Button'
import { cx } from '@/design/cx'
import { Markdown } from './Markdown'
import { MD_TOOLS, mdInsert } from './mdInsert'
import s from './MarkdownEditor.module.css'

export interface MarkdownEditorProps {
  value: string
  onChange: (value: string) => void
  rows?: number
  placeholder?: string
  label?: string
}

export function MarkdownEditor({ value, onChange, rows = 6, placeholder = '마크다운으로 적을 수 있어요', label = '상세 내용' }: MarkdownEditorProps) {
  const [mode, setMode] = useState<'write' | 'preview'>('write')
  const ta = useRef<HTMLTextAreaElement>(null)
  const pendingSel = useRef<[number, number] | null>(null)
  // 서식 버튼으로 바뀐 뒤 선택 영역을 되살린다
  useLayoutEffect(() => {
    const sel = pendingSel.current
    if (!sel || !ta.current) return
    pendingSel.current = null
    ta.current.focus()
    ta.current.setSelectionRange(sel[0], sel[1])
  }, [value])
  const apply = (mark: string) => {
    const el = ta.current
    if (!el) return
    const r = mdInsert(value, el.selectionStart, el.selectionEnd, mark)
    pendingSel.current = [r.selStart, r.selEnd]
    onChange(r.value)
  }
  return (
    <div className={s.ed} data-mode={mode}>
      <div className={s.tabs} role="tablist" aria-label={label}>
        <button type="button" role="tab" aria-selected={mode === 'write'} className={cx(mode === 'write' && s.on)} onClick={() => setMode('write')}>작성</button>
        <button type="button" role="tab" aria-selected={mode === 'preview'} className={cx(mode === 'preview' && s.on)} onClick={() => setMode('preview')}>미리보기</button>
        <span className={s.grow} />
        {mode === 'write' && MD_TOOLS.map(([mark, icon, name]) => (
          <IconButton key={mark} icon={icon} label={name} size="sm" onMouseDown={(e) => e.preventDefault()} onClick={() => apply(mark)} />
        ))}
      </div>
      {mode === 'write'
        ? <textarea ref={ta} className={s.ta} rows={rows} value={value} placeholder={placeholder} aria-label={label} onChange={(e) => onChange(e.target.value)} />
        : <div className={s.prev}>{value.trim() ? <Markdown source={value} /> : <span className={s.none}>내용 없음</span>}</div>}
    </div>
  )
}
