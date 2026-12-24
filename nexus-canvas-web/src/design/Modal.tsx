// Modal, ConfirmDialog. Esc = 닫기, Enter = 확인(onConfirm이 있을 때, 여러 줄 입력·버튼 위에서는 제외)
import { Maximize2, Minimize2, X } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Button, IconButton } from './Button'
import { cx } from './cx'
import { useExitTransition } from './useExitTransition'
import s from './Modal.module.css'

export interface ModalProps {
  open: boolean
  title: ReactNode
  onClose: () => void
  onConfirm?: () => void
  footer?: ReactNode
  width?: number
  /** 오른쪽 아래 모서리를 끌어 크기를 바꿀 수 있게 + 머리의 [크게 보기] 버튼 (긴 내용 보기용) */
  resizable?: boolean
  children?: ReactNode
}

export function Modal({ open, title, onClose, onConfirm, footer, width, resizable, children }: ModalProps) {
  const [max, setMax] = useState(false)
  const { mounted, closing } = useExitTransition(open)
  const box = useRef<HTMLDivElement>(null)
  const titleId = useId()
  // 키 처리기는 열릴 때 한 번만 붙이고, 콜백은 늘 최신 것을 부른다
  const cb = useRef({ onClose, onConfirm })
  useEffect(() => { cb.current = { onClose, onConfirm } })
  useEffect(() => {
    if (!open) return
    box.current?.querySelector<HTMLElement>('input, textarea, select, [data-autofocus]')?.focus()
    const onKey = (e: KeyboardEvent) => {
      const { onClose: close, onConfirm: confirm } = cb.current
      if (e.key === 'Escape') { e.preventDefault(); close(); return }
      const t = e.target as HTMLElement
      if (e.key !== 'Enter' || !confirm || e.isComposing || e.keyCode === 229 || e.shiftKey) return
      if (t.closest('textarea, button, [contenteditable=true]')) return
      e.preventDefault(); confirm()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])
  if (!mounted) return null
  return createPortal(
    <div className={cx(s.bg, closing && s.closing)} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div ref={box} className={cx(s.modal, resizable && s.resizable, max && s.max)} style={width && !max ? { width } : undefined} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className={s.head}>
          <h3 id={titleId}>{title}</h3>
          {resizable && <IconButton icon={max ? Minimize2 : Maximize2} label={max ? '원래 크기' : '크게 보기'} onClick={() => setMax(!max)} />}
          <IconButton icon={X} label="닫기|Esc" onClick={onClose} />
        </div>
        <div className={s.body}>{children}</div>
        {footer && <div className={s.foot}>{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}

export interface ConfirmDialogProps {
  open: boolean
  title: ReactNode
  body?: ReactNode
  confirmText?: string
  danger?: boolean
  onConfirm: () => void
  onClose: () => void
}

/** 확인 창. 확인을 누르면 onConfirm 다음 onClose를 부른다 */
export function ConfirmDialog({ open, title, body, confirmText = '확인', danger, onConfirm, onClose }: ConfirmDialogProps) {
  const confirm = () => { onConfirm(); onClose() }
  return (
    <Modal open={open} title={title} onClose={onClose} onConfirm={confirm} width={420}
      footer={<>
        <Button variant="ghost" onClick={onClose}>취소</Button>
        <Button variant={danger ? 'danger' : 'primary'} onClick={confirm} data-autofocus>{confirmText}</Button>
      </>}>
      {body}
    </Modal>
  )
}
