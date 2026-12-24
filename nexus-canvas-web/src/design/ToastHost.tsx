// 토스트 표시 영역 (오른쪽 아래). RootLayout에 한 번만 둔다
import { AlertTriangle, Check, Info } from 'lucide-react'
import { Link } from 'react-router'
import { cx } from './cx'
import { useToastStore, type ToastKind } from './toast'
import s from './Toast.module.css'

const ICON: Record<ToastKind, typeof Info> = { info: Info, ok: Check, warn: AlertTriangle }

export function ToastHost() {
  const { items, dismiss } = useToastStore()
  return (
    <div className={s.root} role="status" aria-live="polite">
      {items.map((t) => {
        const kind = t.kind ?? 'info', Icon = ICON[kind]
        return (
          <div key={t.id} className={cx(s.toast, s[kind], t.leaving && s.leaving)}>
            <span className={s.ic}><Icon size={13} /></span>
            <span className={s.text}>{t.text}</span>
            {t.link && <Link className={s.link} to={t.link.to} onClick={() => dismiss(t.id)}>{t.link.label}</Link>}
            {t.action && <button type="button" className={s.act} onClick={() => { t.action?.run(); dismiss(t.id) }}>{t.action.label}</button>}
          </div>
        )
      })}
    </div>
  )
}
