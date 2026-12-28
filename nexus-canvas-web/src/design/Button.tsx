// Button, IconButton (docs/nexus-canvas-web/old/react-spec/02-design-system.md)
import { LoaderCircle, type LucideIcon } from 'lucide-react'
import type { ButtonHTMLAttributes } from 'react'
import { cx } from './cx'
import s from './controls.module.css'

type Base = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'title'>

export interface ButtonProps extends Base {
  variant?: 'default' | 'primary' | 'danger' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  icon?: LucideIcon
  loading?: boolean
  /** 호버 안내. '제목|설명' 형식 (ActionHint가 읽는다) */
  hint?: string
}

export function Button({ variant = 'default', size = 'md', icon: Icon, loading, hint, className, children, type = 'button', ...rest }: ButtonProps) {
  const iconSize = size === 'sm' ? 14 : 15
  return (
    <button type={type} data-hint={hint} aria-busy={loading || undefined} {...rest}
      className={cx(s.btn, variant !== 'default' && s[variant], size !== 'md' && s[size], loading && s.loading, className)}>
      {loading ? <LoaderCircle size={iconSize} className={s.spin} /> : Icon && <Icon size={iconSize} />}
      {children}
    </button>
  )
}

export interface IconButtonProps extends Base {
  icon: LucideIcon
  /** 접근성 이름이자 호버 안내. '제목|설명' 형식 가능. 반드시 넣는다 */
  label: string
  size?: 'sm' | 'md'
  bordered?: boolean
  active?: boolean
}

export function IconButton({ icon: Icon, label, size = 'md', bordered, active, className, type = 'button', ...rest }: IconButtonProps) {
  return (
    <button type={type} aria-label={label.split('|')[0]} aria-pressed={active} data-hint={label} {...rest}
      className={cx(s.iconBtn, size === 'sm' && s.sm, bordered && s.bordered, active && s.active, className)}>
      <Icon size={size === 'sm' ? 15 : 17} />
    </button>
  )
}
